// 教科書の読み上げ(試作)。章ページに <script type="module" src="yomiage.js"></script> を足すだけで動く。
// 声は chibi-tts(ブラウザ内で合成。文章はどこにも送らない)。合成した音声を1本の音声ファイルにして
// <audio> で鳴らすので、iPhoneの画面を消しても鳴り続け、ロック画面から一時停止もできる。
{
const RUNTIME = "https://cdn.jsdelivr.net/npm/chibi-runtime@0.1.0/js/tts.mjs";
const GAP = 0.45;        // 文と文の間(秒)
const H_GAP = 0.9;       // 見出しのあと
const THINK = 3.0;       // 例題を読んでから答えまでの間(考える時間)
const SPEEDS = [0.8, 1, 1.25, 1.5];

// ---------- 本文から「読む順の文」を作る ----------
const clean = (s) => s
  .replace(/[→⇒←]/g, "、")
  .replace(/[()（）]/g, "、")
  .replace(/[—–]/g, "")
  .replace(/\s+/g, " ")
  .replace(/\s*、\s*/g, "、")
  .replace(/、+/g, "、")
  .replace(/、([。！？])/g, "$1")
  .replace(/^、|、$/g, "")
  .trim();

function textOf(el, { skip = "" } = {}) {
  const c = el.cloneNode(true);
  c.querySelectorAll(".arr" + (skip ? "," + skip : "")).forEach((x) => x.remove());
  c.querySelectorAll("br").forEach((x) => x.replaceWith("、"));
  return clean(c.textContent);
}
const end = (s) => (/[。！？]$/.test(s) ? s : s + "。");

function collect(main) {
  const segs = [];
  const add = (el, text, gap = GAP) => { if (text) segs.push({ el, text: end(text), gap }); };
  const SKIP = ".book,.cta,.src,.pager,.topnav,.tl,.ticks,.bar,svg,details summary,#yomi-bar";

  function walk(el) {
    if (el.matches(SKIP)) return;
    if (el.matches(".plate")) { add(el, textOf(el.querySelector("h1") || el), H_GAP); return; }
    if (el.matches("h2,h3")) {
      const no = el.querySelector(".no")?.textContent.trim();
      const t = textOf(el, { skip: ".no" });
      add(el, no ? `${no}、${t}` : t, H_GAP); return;
    }
    if (el.matches(".chain")) {
      add(el, [...el.children].filter((s) => !s.matches(".arr")).map((s) => textOf(s)).join("、そして、")); return;
    }
    if (el.matches(".vs")) {
      for (const d of el.children) {
        const h = d.querySelector(".h");
        add(d, h ? `${textOf(h)}。${textOf(d, { skip: ".h" })}` : textOf(d));
      }
      return;
    }
    if (el.matches("table")) {
      const rows = [...el.rows];
      const head = [...rows[0].cells].map((c) => textOf(c));
      for (const r of rows.slice(1)) {
        const cells = [...r.cells];
        const parts = cells.slice(1).map((c, k) => {
          const v = textOf(c);
          return v ? `${head[k + 1]}は${v}` : "";
        }).filter(Boolean);
        add(r, `${textOf(cells[0])}。${parts.join("、")}`);
      }
      return;
    }
    if (el.matches(".q")) {
      const lbl = el.querySelector(".lbl");
      const qs = [...el.children].filter((c) => c.matches("p:not(.lbl)")).map((p) => textOf(p)).join("。");
      add(el, `${lbl ? textOf(lbl) + "。" : ""}${qs}`, THINK);
      const ans = el.querySelector("details");
      if (ans) add(ans, "答え。" + textOf(ans, { skip: "summary" }));
      return;
    }
    if (el.matches(".okng")) {
      for (const d of el.children) add(d, (d.matches(".n") ? "まちがい。" : d.matches(".o") ? "ただしくは。" : "") + textOf(d));
      return;
    }
    if (el.matches("ul,ol")) { for (const li of el.children) add(li, textOf(li)); return; }
    if (el.matches("p,li,.cap")) { add(el, textOf(el)); return; }
    if (el.children.length) { for (const c of el.children) walk(c); return; }
    add(el, textOf(el));
  }
  for (const c of main.children) walk(c);
  return segs;
}

// ---------- 画面(下に出るプレーヤー) ----------
const css = `
#yomi-bar{position:fixed;left:0;right:0;bottom:0;z-index:50;background:#fff;border-top:3px solid #1b1f4a;
  padding:10px 12px calc(10px + env(safe-area-inset-bottom));font:15px/1.4 system-ui,sans-serif;color:#1b1f4a;
  box-shadow:0 -4px 16px rgba(0,0,0,.08)}
#yomi-bar .row{max-width:720px;margin:0 auto;display:flex;gap:8px;align-items:center;flex-wrap:wrap}
#yomi-bar button,#yomi-bar select{font:inherit;min-height:44px;border:2px solid #1b1f4a;border-radius:12px;background:#fff;color:#1b1f4a;padding:0 12px}
#yomi-bar #yomi-main{background:#2552c9;border-color:#2552c9;color:#fff;font-weight:700;flex:1 1 160px}
#yomi-bar .msg{flex:1 1 100%;max-width:720px;margin:0 auto 6px;font-size:13px;color:#555;display:flex;gap:8px;align-items:center}
#yomi-bar .prog{flex:1;height:6px;background:#e5e8f5;border-radius:3px;overflow:hidden}
#yomi-bar .prog i{display:block;height:100%;width:0;background:#2552c9}
.yomi-now{outline:3px solid #f2b705;outline-offset:3px;border-radius:6px;background:rgba(242,183,5,.12)}.plate.yomi-now{background:revert-layer}
body{padding-bottom:140px}
@media (prefers-color-scheme:dark){#yomi-bar{background:#14162b;color:#eef;border-color:#eef}
  #yomi-bar button,#yomi-bar select{background:#14162b;color:#eef;border-color:#eef}#yomi-bar .msg{color:#aab}}`;

const main = document.querySelector("main") || document.body;
const segs = collect(main);
const key = "yomi:" + location.pathname;
const store = { get() { try { return JSON.parse(localStorage.getItem(key)) || {}; } catch { return {}; } },
                set(v) { try { localStorage.setItem(key, JSON.stringify({ ...store.get(), ...v })); } catch {} } };
const saved = store.get();

document.head.insertAdjacentHTML("beforeend", `<style>${css}</style>`);
document.body.insertAdjacentHTML("beforeend", `
<div id="yomi-bar" role="region" aria-label="この章を聞く">
  <div class="msg"><span id="yomi-msg">この章を声で聞けます(${segs.length}文)</span><span class="prog"><i id="yomi-prog"></i></span><span id="yomi-time"></span></div>
  <div class="row">
    <button id="yomi-main">▶ この章を聞く</button>
    <button id="yomi-back" aria-label="10秒もどる">↺10</button>
    <button id="yomi-top" aria-label="最初から">⏮</button>
    <select id="yomi-speed" aria-label="速さ">${SPEEDS.map((s) => `<option value="${s}"${s === (saved.speed ?? 1) ? " selected" : ""}>${s}倍</option>`).join("")}</select>
    <select id="yomi-voice" aria-label="声"><option value="yamato">yamato</option><option value="mio">mio</option></select>
  </div>
</div>`);
const $ = (id) => document.getElementById(id);
if (saved.voice) $("yomi-voice").value = saved.voice;

const audio = new Audio();
audio.preload = "auto";
audio.setAttribute("playsinline", "");
let starts = [], built = null, building = null, now = -1;

const fmt = (t) => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, "0")}`;
const SILENT = "data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAIA+AAACABAAZGF0YQAAAAA=";

// ---------- 合成して1本の音声にする ----------
async function build(voice) {
  const msg = $("yomi-msg"), bar = $("yomi-prog");
  msg.textContent = "声を読み込み中(初回 約10MB)…";
  const { load } = await import(RUNTIME);
  const speaker = await load("chibi-tts", { progress: (f) => { bar.style.width = `${Math.round(f * 100)}%`; } });
  const rate = speaker.sampleRate, chunks = [], st = [];
  let total = 0;
  const t0 = performance.now();
  for (let k = 0; k < segs.length; k++) {
    msg.textContent = `章を声にしています ${k + 1}/${segs.length}`;
    bar.style.width = `${Math.round(((k + 1) / segs.length) * 100)}%`;
    await new Promise((r) => setTimeout(r, 0));          // 画面が固まらないように1文ごとに休む
    st.push(total / rate);
    try {
      const { audio: a } = speaker.speak(segs[k].text, { voice });
      chunks.push(a); total += a.length;
    } catch { /* 読めない文は飛ばす */ }
    const g = new Float32Array(Math.round(segs[k].gap * rate));
    chunks.push(g); total += g.length;
  }
  const secs = (performance.now() - t0) / 1000;
  msg.textContent = `準備OK(合成 ${secs.toFixed(1)}秒 / 章の長さ ${fmt(total / rate)})`;
  starts = st;
  return URL.createObjectURL(wav(chunks, total, rate));
}

function wav(chunks, n, rate) {
  const buf = new ArrayBuffer(44 + n * 2), v = new DataView(buf);
  const w = (o, s) => [...s].forEach((c, i) => v.setUint8(o + i, c.charCodeAt(0)));
  w(0, "RIFF"); v.setUint32(4, 36 + n * 2, true); w(8, "WAVE"); w(12, "fmt ");
  v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
  v.setUint32(24, rate, true); v.setUint32(28, rate * 2, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true);
  w(36, "data"); v.setUint32(40, n * 2, true);
  let o = 44;
  for (const c of chunks) for (let i = 0; i < c.length; i++, o += 2) v.setInt16(o, Math.max(-1, Math.min(1, c[i])) * 32767, true);
  return new Blob([buf], { type: "audio/wav" });
}

async function ensure() {
  const voice = $("yomi-voice").value;
  if (built?.voice === voice) return;
  if (!building || building.voice !== voice) {
    building = { voice, p: build(voice).then((url) => {
      if (built) URL.revokeObjectURL(built.url);
      built = { voice, url };
      const pos = saved.voice === voice ? saved.pos : 0;
      audio.src = url;
      audio.playbackRate = Number($("yomi-speed").value);
      if (pos > 0) audio.currentTime = pos;
    }) };
  }
  await building.p;
}

// ---------- 再生の操作 ----------
function mark(k) {
  if (k === now) return;
  segs[now]?.el.classList.remove("yomi-now");
  now = k;
  const el = segs[k]?.el;
  if (!el) return;
  el.classList.add("yomi-now");
  if (!document.hidden) el.scrollIntoView({ block: "center", behavior: matchMedia("(prefers-reduced-motion:reduce)").matches ? "auto" : "smooth" });
}

audio.addEventListener("timeupdate", () => {
  const t = audio.currentTime;
  let k = 0;
  while (k + 1 < starts.length && starts[k + 1] <= t) k++;
  mark(k);
  if (audio.duration) {
    $("yomi-prog").style.width = `${(t / audio.duration) * 100}%`;
    $("yomi-time").textContent = `${fmt(t)} / ${fmt(audio.duration)}`;
  }
  store.set({ pos: t, voice: built?.voice });
});
audio.addEventListener("play", () => { $("yomi-main").textContent = "⏸ 一時停止"; });
audio.addEventListener("pause", () => { $("yomi-main").textContent = "▶ 続きを聞く"; });
audio.addEventListener("ended", () => {
  if (!built || audio.src.startsWith("data:")) return; $("yomi-main").textContent = "▶ もう一度聞く"; store.set({ pos: 0 }); });

$("yomi-main").addEventListener("click", async () => {
  if (built && !audio.paused) { audio.pause(); return; }
  if (!built || built.voice !== $("yomi-voice").value) {
    // iPhoneはタップの瞬間に一度鳴らしておかないと、あとから再生できないので無音を鳴らしておく
    audio.src = SILENT; audio.play().catch(() => {});
    $("yomi-main").disabled = true; $("yomi-main").textContent = "準備中…";
    try { await ensure(); }
    catch (e) { $("yomi-msg").textContent = `読み込みに失敗: ${e.message}`; $("yomi-main").disabled = false; return; }
    $("yomi-main").disabled = false;
  }
  audio.play().catch(() => { $("yomi-main").textContent = "▶ 再生"; });
});
$("yomi-back").addEventListener("click", () => { audio.currentTime = Math.max(0, audio.currentTime - 10); });
$("yomi-top").addEventListener("click", () => { audio.currentTime = 0; });
$("yomi-speed").addEventListener("change", (e) => { audio.playbackRate = Number(e.target.value); store.set({ speed: Number(e.target.value) }); });
$("yomi-voice").addEventListener("change", (e) => {
  store.set({ voice: e.target.value, pos: 0 }); saved.pos = 0; saved.voice = e.target.value;
  audio.pause(); $("yomi-main").textContent = "▶ この声で聞く";
});

// ロック画面のコントロール
if ("mediaSession" in navigator) {
  navigator.mediaSession.metadata = new MediaMetadata({
    title: document.querySelector("h1")?.textContent.trim() || document.title,
    artist: "運行管理ドリル 教科書",
  });
  navigator.mediaSession.setActionHandler("play", () => audio.play());
  navigator.mediaSession.setActionHandler("pause", () => audio.pause());
  navigator.mediaSession.setActionHandler("seekbackward", () => { audio.currentTime = Math.max(0, audio.currentTime - 10); });
  navigator.mediaSession.setActionHandler("seekforward", () => { audio.currentTime += 10; });
}

// 確認用: ?yomi=text で、読み上げる文の一覧をコンソールに出す
if (new URLSearchParams(location.search).get("yomi") === "text") console.log(segs.map((s) => s.text).join("\n"));
window.__yomiSegs = segs;
}
