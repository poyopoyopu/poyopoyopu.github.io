// 音声ガイドを作る。script.md の章ごとに chibi-tts(声 yamato)で読み上げ、ch/NN.m4a にする。
// 台本が変わった章だけ作り直し(manifest.json の hash で判定)、全章をつないだ all.m4a と manifest.json を書き直す。
//
// 使い方(このフォルダで。Node 22 以上と ffmpeg が要る):
//   npm i --no-save chibi-runtime@0.1.0   (または CHIBI_TTS=…/chibi-runtime/js/tts.mjs を指定)
//   node build.mjs            変わった章だけ作る
//   node build.mjs --all      全部作り直す
//   node build.mjs --yomi     音声は作らず、各文の読み(音素)を出す。読み間違いの確認用
//   GUIDE_DIR=../guide-future node build.mjs   未来版(future.html)の音声を作る
//
// ページ側は manifest.json と all.m4a だけを読む(再生ボタンを押したときに)。
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { execFileSync } from "node:child_process";
import { fileURLToPath, pathToFileURL } from "node:url";

// GUIDE_DIR を付けると、ほかのフォルダの台本で作る(例: GUIDE_DIR=../guide-future node build.mjs で未来版)
const DIR = process.env.GUIDE_DIR ? path.resolve(process.env.GUIDE_DIR) : path.dirname(fileURLToPath(import.meta.url));
const VOICE = "yamato";
const BITRATE = "40k";
const GAP = 0.45;      // 文と文の間(秒)
const LINE_GAP = 0.7;  // 行(段落)の終わり
const END_GAP = 1.2;   // 章の終わり
const LEAD = 0.3;      // 章の頭
const VERSION = 1;     // 作り方を変えたら上げる(全章作り直しになる)

const args = process.argv.slice(2);
const ALL = args.includes("--all");
const YOMI = args.includes("--yomi");

// ---------- 台本を読む ----------
function readScript() {
  const src = fs.readFileSync(path.join(DIR, "script.md"), "utf8").replace(/<!--[\s\S]*?-->/g, "");
  const chs = [];
  for (const block of src.split(/^## /m).slice(1)) {
    const [head, ...rest] = block.split("\n");
    const m = head.match(/^(\d\d)\s+(.+?)\s*\{#([\w-]+)\}\s*$/);
    if (!m) throw new Error("見出しの形が違う: " + head);
    const lines = rest.map((s) => s.trim()).filter(Boolean);
    chs.push({ id: m[1], title: m[2], anchor: m[3], lines });
  }
  return chs;
}
const sentences = (line) => line.match(/[^。！？]+[。！？]?/g).map((s) => s.trim()).filter(Boolean);
const hashOf = (ch) => crypto.createHash("sha256").update(JSON.stringify([VERSION, VOICE, BITRATE, ch.lines])).digest("hex").slice(0, 16);

const chapters = readScript();
const ttsPath = process.env.CHIBI_TTS
  ? pathToFileURL(path.resolve(process.env.CHIBI_TTS)).href
  : "chibi-runtime/tts";
const { load, limitPeak } = await import(ttsPath);
let speaker;
const getSpeaker = async () => (speaker ??= await load("chibi-tts", { cache: false }));

// ---------- 読みの確認 ----------
if (YOMI) {
  const s = await getSpeaker();
  for (const ch of chapters) {
    console.log(`\n## ${ch.id} ${ch.title}`);
    for (const line of ch.lines) for (const t of sentences(line)) {
      const r = s.speak(t, { voice: VOICE });
      const yomi = r.phonemes.map((p) => p.text.replace(/<\w+>/g, "").replace(/\b([a-zA-Z]+)[LHF]\b/g, "$1").replace(/\s+/g, " ").trim()).join(" / ");
      console.log(`${t}\n   → ${yomi}`);
    }
  }
  process.exit(0);
}

// ---------- 章ごとに作る ----------
const old = (() => { try { return JSON.parse(fs.readFileSync(path.join(DIR, "manifest.json"), "utf8")); } catch { return { chapters: [] }; } })();
fs.mkdirSync(path.join(DIR, "ch"), { recursive: true });
const tmp = fs.mkdtempSync(path.join(DIR, ".tmp-"));

function writeWav(file, samples, rate) {
  const n = samples.length, buf = Buffer.alloc(44 + n * 2);
  buf.write("RIFF", 0); buf.writeUInt32LE(36 + n * 2, 4); buf.write("WAVE", 8); buf.write("fmt ", 12);
  buf.writeUInt32LE(16, 16); buf.writeUInt16LE(1, 20); buf.writeUInt16LE(1, 22);
  buf.writeUInt32LE(rate, 24); buf.writeUInt32LE(rate * 2, 28); buf.writeUInt16LE(2, 32); buf.writeUInt16LE(16, 34);
  buf.write("data", 36); buf.writeUInt32LE(n * 2, 40);
  for (let i = 0; i < n; i++) buf.writeInt16LE(Math.round(Math.max(-1, Math.min(1, samples[i])) * 32767), 44 + i * 2);
  fs.writeFileSync(file, buf);
}
const ff = (...a) => execFileSync("ffmpeg", ["-hide_banner", "-loglevel", "error", "-y", ...a]);
const dur = (f) => Number(execFileSync("ffprobe", ["-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", f]).toString().trim());

try {
  for (const ch of chapters) {
    ch.hash = hashOf(ch);
    const out = path.join(DIR, "ch", `${ch.id}.m4a`);
    const prev = old.chapters.find((c) => c.id === ch.id);
    if (!ALL && prev?.hash === ch.hash && fs.existsSync(out)) { console.log(`${ch.id} ${ch.title}: そのまま`); continue; }
    const s = await getSpeaker();
    const rate = s.sampleRate, parts = [new Float32Array(Math.round(LEAD * rate))];
    ch.lines.forEach((line, li) => {
      const ss = sentences(line);
      ss.forEach((t, k) => {
        parts.push(s.speak(t, { voice: VOICE }).audio);
        const last = k === ss.length - 1;
        const g = !last ? GAP : li === ch.lines.length - 1 ? END_GAP : LINE_GAP;
        parts.push(new Float32Array(Math.round(g * rate)));
      });
    });
    const all = new Float32Array(parts.reduce((n, p) => n + p.length, 0));
    let o = 0; for (const p of parts) { all.set(p, o); o += p.length; }
    limitPeak(all);
    const wav = path.join(tmp, `${ch.id}.wav`);
    writeWav(wav, all, rate);
    ff("-i", wav, "-c:a", "aac", "-b:a", BITRATE, "-ac", "1", "-movflags", "+faststart", out);
    console.log(`${ch.id} ${ch.title}: 作った(${(all.length / rate).toFixed(1)}秒)`);
  }

  // ---------- 全章をつなぐ ----------
  const list = path.join(tmp, "list.txt");
  fs.writeFileSync(list, chapters.map((c) => `file '${path.join(DIR, "ch", c.id + ".m4a")}'`).join("\n"));
  ff("-f", "concat", "-safe", "0", "-i", list, "-c", "copy", "-movflags", "+faststart", path.join(DIR, "all.m4a"));
  let t = 0;
  const manifest = {
    voice: VOICE,
    file: "all.m4a",
    chapters: chapters.map((c) => {
      const d = dur(path.join(DIR, "ch", c.id + ".m4a"));
      const e = { id: c.id, title: c.title, anchor: c.anchor, start: +t.toFixed(2), dur: +d.toFixed(2), hash: c.hash };
      t += d; return e;
    }),
  };
  manifest.total = +t.toFixed(2);
  manifest.bytes = fs.statSync(path.join(DIR, "all.m4a")).size;
  fs.writeFileSync(path.join(DIR, "manifest.json"), JSON.stringify(manifest, null, 1) + "\n");
  console.log(`all.m4a: ${Math.floor(t / 60)}分${Math.round(t % 60)}秒、${(manifest.bytes / 1e6).toFixed(2)}MB`);
} finally {
  fs.rmSync(tmp, { recursive: true, force: true });
}
