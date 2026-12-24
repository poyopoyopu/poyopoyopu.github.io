// 音声ガイド。ページに <button data-guide>▶ 音声ガイド</button> と <script src="guide/guide.js" defer></script> を置くだけで動く。
// 音声(all.m4a、全章を1本につないだもの)と章の目次(manifest.json)は、ボタンを押すまで読み込まない。
// 1本の <audio> で鳴らすので、iPhoneで画面を消しても次の章へ続けて流れ、ロック画面から一時停止・章送りもできる。
// ほかの台本を使うときは <script src="guide/guide.js" data-base="guide-future/" data-title="…"> のように、音声のフォルダと名前を指定する。
// ページから章を鳴らすときは audioGuide.play(章の番号)。章が変わると document に "gd-chapter" イベント(detail.k=章の番号)が出る。
(() => {
  const SC = document.currentScript;
  const BASE = SC.dataset.base ? new URL(SC.dataset.base, location.href).href : new URL(".", SC.src).href;   // 音声と目次のフォルダ
  const TITLE = SC.dataset.title || "お台場・有明 過去・現在・未来";
  const SPEEDS = [1, 1.25, 1.5, 0.8];
  const css = `
#gd-bar{position:fixed;left:0;right:0;bottom:0;z-index:50;background:rgba(4,12,22,.96);border-top:1px solid rgba(95,225,255,.55);
 color:#fff;font:15px/1.4 "Zen Kaku Gothic New","Hiragino Sans","Noto Sans JP",sans-serif;padding:8px max(3vw,10px) calc(8px + env(safe-area-inset-bottom));
 box-shadow:0 -8px 30px rgba(0,0,0,.45)}
#gd-bar[hidden]{display:none}
#gd-bar .gd-in{max-width:760px;margin:0 auto}
#gd-bar .gd-row{display:flex;align-items:center;gap:6px}
#gd-bar button{font:inherit;font-weight:700;min-width:44px;min-height:44px;border-radius:12px;border:1px solid rgba(95,225,255,.6);background:#0d2c46;color:#fff;cursor:pointer;padding:0 10px}
#gd-bar button:focus-visible{outline:3px solid #ff3d6e;outline-offset:2px}
#gd-bar #gd-play{background:#5fe1ff;color:#04101a;border-color:#5fe1ff;min-width:56px}
#gd-bar .gd-now{flex:1;min-width:0}
#gd-bar .gd-t{white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font-weight:700}
#gd-bar .gd-s{font-size:12.5px;color:#9fb7c9;white-space:nowrap}
#gd-bar .gd-prog{height:4px;background:rgba(255,255,255,.12);border-radius:2px;margin-top:4px;overflow:hidden}
#gd-bar .gd-prog i{display:block;height:100%;width:0;background:#5fe1ff}
#gd-list{list-style:none;margin:0 0 8px;padding:0;max-height:min(52vh,420px);overflow:auto;border-bottom:1px solid rgba(255,255,255,.12)}
#gd-list[hidden]{display:none}
#gd-list li{display:flex;align-items:center;gap:8px;padding:4px 0;border-top:1px solid rgba(255,255,255,.08)}
#gd-list li.on .gd-ct{color:#5fe1ff}
#gd-list li.on .gd-ct::before{content:"♪ ";}
#gd-list .gd-ct{flex:1;min-width:0}
#gd-list .gd-ct small{color:#9fb7c9;margin-left:.5em;font-weight:400}
#gd-list a{color:#9fd8ff;font-size:13.5px;white-space:nowrap;min-height:44px;display:inline-flex;align-items:center;padding:0 6px}
#gd-bar .gd-err{color:#ffb3c4;font-size:13px;margin-top:4px}
body.gd-open{padding-bottom:calc(76px + env(safe-area-inset-bottom))}
/* 3D版・かんたん版の下に固定された表示を、ガイドの帯の上へ逃がす */
body.gd-open .hud,body.gd-open .ld,body.gd-open .rail,body.gd-open .mapbtn{translate:0 calc(-66px - env(safe-area-inset-bottom))}
body.gd-open .mappanel,body.gd-open #sheet{bottom:calc(66px + env(safe-area-inset-bottom))}
[data-guide].gd-busy{opacity:.7}`;

  let audio, man, bar, cur = -1, only = -1, stopped = -1, loading = null, closed = false, want = -1;
  const $ = (s) => bar.querySelector(s);
  const fmt = (t) => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, "0")}`;
  const chAt = (t) => { let k = 0; while (k + 1 < man.chapters.length && man.chapters[k + 1].start <= t + 0.05) k++; return k; };
  const label = (c) => (c.id === "00" || /^[①-⑳]/.test(c.title) ? c.title : `${c.id} ${c.title}`);

  function setup() {
    document.head.insertAdjacentHTML("beforeend", `<style>${css}</style>`);
    document.body.insertAdjacentHTML("beforeend", `
<div id="gd-bar" role="region" aria-label="音声ガイド" hidden><div class="gd-in">
 <ol id="gd-list" hidden></ol>
 <div class="gd-row">
  <button id="gd-play" type="button" aria-label="再生">▶</button>
  <div class="gd-now"><div class="gd-t" id="gd-t">音声ガイド</div><div class="gd-s" id="gd-s">読み込み中…</div><div class="gd-prog"><i id="gd-prog"></i></div></div>
  <button id="gd-prev" type="button" aria-label="前の章">⏮</button>
  <button id="gd-next" type="button" aria-label="次の章">⏭</button>
  <button id="gd-menu" type="button" aria-label="章の一覧" aria-expanded="false">章</button>
  <button id="gd-speed" type="button" aria-label="速さ">1倍</button>
  <button id="gd-close" type="button" aria-label="音声ガイドを閉じる">✕</button>
 </div>
 <div class="gd-err" id="gd-err" hidden></div>
</div></div>`);
    bar = document.getElementById("gd-bar");
    audio = new Audio();
    audio.preload = "none";
    audio.setAttribute("playsinline", "");
    audio.addEventListener("timeupdate", tick);
    audio.addEventListener("play", () => { stopped = -1; $("#gd-play").textContent = "⏸"; $("#gd-play").setAttribute("aria-label", "一時停止"); });
    audio.addEventListener("pause", () => { $("#gd-play").textContent = "▶"; $("#gd-play").setAttribute("aria-label", "再生"); });
    audio.addEventListener("ended", () => { only = -1; $("#gd-s").textContent = "ご案内は以上です"; });
    audio.addEventListener("error", () => fail("音声を読み込めませんでした。通信を確かめて、もう一度押してください。"));
    $("#gd-play").addEventListener("click", () => {
      if (audio.paused) { if (audio.ended) { audio.currentTime = 0; only = -1; } audio.play().catch(() => {}); } else audio.pause();
    });
    $("#gd-prev").addEventListener("click", () => man && cur >= 0 && jump(Math.max(0, (audio.currentTime - man.chapters[cur].start > 3 ? cur : cur - 1))));
    $("#gd-next").addEventListener("click", () => { if (man && cur + 1 < man.chapters.length) jump(cur + 1); });
    $("#gd-menu").addEventListener("click", () => {
      const l = $("#gd-list"); l.hidden = !l.hidden; $("#gd-menu").setAttribute("aria-expanded", String(!l.hidden));
    });
    $("#gd-speed").addEventListener("click", () => {
      const s = SPEEDS[(SPEEDS.indexOf(audio.playbackRate) + 1) % SPEEDS.length];
      audio.playbackRate = s; $("#gd-speed").textContent = `${s}倍`;
    });
    $("#gd-close").addEventListener("click", () => {
      audio.pause(); bar.hidden = true; document.body.classList.remove("gd-open"); closed = true;
    });
    if ("mediaSession" in navigator) {
      const ms = navigator.mediaSession;
      ms.setActionHandler("play", () => audio.play());
      ms.setActionHandler("pause", () => audio.pause());
      try { ms.setActionHandler("previoustrack", () => man && jump(Math.max(0, cur - 1))); } catch {}
      try { ms.setActionHandler("nexttrack", () => man && cur + 1 < man.chapters.length && jump(cur + 1)); } catch {}
      try { ms.setActionHandler("seekbackward", () => { audio.currentTime = Math.max(0, audio.currentTime - 10); }); } catch {}
      try { ms.setActionHandler("seekforward", () => { audio.currentTime += 10; }); } catch {}
    }
  }

  function fail(msg) { const e = $("#gd-err"); e.textContent = msg; e.hidden = false; }

  async function loadManifest() {
    const r = await fetch(BASE + "manifest.json", { cache: "no-cache" });
    if (!r.ok) throw new Error(r.status);
    man = await r.json();
    const list = $("#gd-list");
    list.innerHTML = man.chapters.map((c, k) => {
      const here = c.anchor === "top" || document.getElementById(c.anchor);
      return `<li data-k="${k}"><span class="gd-ct">${label(c)}<small>${fmt(c.dur)}</small></span>` +
        (here && c.anchor !== "top" ? `<a href="#${c.anchor}">画面へ</a>` : "") +
        `<button type="button" data-k="${k}" aria-label="${label(c)}だけ聞く">▶ この章</button></li>`;
    }).join("");
    list.addEventListener("click", (e) => {
      const b = e.target.closest("button[data-k]");
      if (b) { const k = +b.dataset.k; jump(k, true); }
    });
    $("#gd-s").textContent = `全${man.chapters.length}章・${fmt(man.total)}`;
  }

  function jump(k, single = false) {
    only = single ? k : -1;
    audio.currentTime = man.chapters[k].start;
    mark(k);
    audio.play().catch(() => {});
  }

  function mark(k) {
    if (k === cur) return;
    cur = k;
    const c = man.chapters[k];
    $("#gd-t").textContent = label(c);
    bar.querySelectorAll("#gd-list li").forEach((li) => li.classList.toggle("on", +li.dataset.k === k));
    if ("mediaSession" in navigator) {
      navigator.mediaSession.metadata = new MediaMetadata({ title: `音声ガイド ${label(c)}`, artist: TITLE });
    }
    document.dispatchEvent(new CustomEvent("gd-chapter", { detail: { k } }));
  }

  function tick() {
    if (!man || want >= 0 || audio.seeking) return;
    const t = audio.currentTime, k = chAt(t), c = man.chapters[k];
    if (only >= 0 && k !== only) {            // 章だけ聞くときは、その章の終わりで止める
      const o = man.chapters[only];
      // 章の終わりの無音(1.2秒)の中に戻す。次の章の頭に入ると、表示が次の章に切り替わってしまう
      stopped = only; only = -1; audio.pause(); audio.currentTime = o.start + o.dur - 0.4; return;
    }
    mark(k);
    if (audio.paused && stopped === k) { $("#gd-s").textContent = "この章はおわり(▶で次の章へ)"; return; }
    $("#gd-s").textContent = `${fmt(Math.max(0, t - c.start))} / ${fmt(c.dur)}${only >= 0 ? "(この章だけ)" : `・全体 ${fmt(t)} / ${fmt(man.total)}`}`;
    $("#gd-prog").style.width = `${Math.min(100, ((t - c.start) / c.dur) * 100)}%`;
  }

  // k を指定すると、その章から鳴らす(続けて流しているときは続けたまま、止まっているときはその章だけ)
  async function open(btn, k = -1) {
    if (!bar) setup();
    bar.hidden = false; document.body.classList.add("gd-open"); closed = false;
    if (k >= 0) {
      const single = audio.paused || only >= 0;
      if (man) { jump(k, single); return; }
      // 目次がまだなら、押した瞬間に音を出さずに鳴らし始めて(iPhoneの決まり)、目次が来たらその章へ飛んで音を出す
      want = k; only = single ? k : -1;
      if (!audio.src) audio.src = BASE + "all.m4a";
      audio.muted = true; audio.play().catch(() => {});
    } else if (!audio.src) {
      // iPhoneは、押した瞬間に再生を始めないと後から鳴らせないので、目次を待たずに頭から流し始める
      audio.src = BASE + "all.m4a";
      audio.play().catch(() => {});
    } else { only = -1; if (audio.paused) audio.play().catch(() => {}); }   // ボタンからは、ここから最後まで続けて流す
    if (!man) {
      btn?.classList.add("gd-busy");
      try {
        await (loading ??= loadManifest());
        if (want >= 0) {
          const go = () => { const w = want; if (w < 0) return; audio.currentTime = man.chapters[w].start; want = -1; audio.muted = false; mark(w); };
          audio.readyState >= 1 ? go() : audio.addEventListener("loadedmetadata", go, { once: true });
        }
        else mark(chAt(audio.currentTime));
      }
      catch { loading = null; want = -1; audio.muted = false; fail("目次を読み込めませんでした。もう一度押してください。"); }
      btn?.classList.remove("gd-busy");
    }
  }

  // ボタンが後から足されるページ(未来版など)でも効くように、ページ全体で押されたのを拾う
  document.addEventListener("click", (e) => { const b = e.target.closest?.("[data-guide]"); if (b) open(b); });
  window.audioGuide = {
    play: (k) => open(null, k),
    get closed() { return closed; },      // ✕で閉じたあと(ページ側はこのとき勝手に鳴らさない)
    get chapter() { return cur; },
    // いま鳴らしている章(k)と、その章の中の秒数(t)。まだ鳴らす用意ができていないときは null(未来版のツアーが、話に合わせてカメラを動かすのに使う)
    get now() { return !audio || !man || want >= 0 || cur < 0 ? null : { k: cur, t: audio.currentTime - man.chapters[cur].start, dur: man.chapters[cur].dur, paused: audio.paused }; },
    pause() { if (!audio) return; want = -1; audio.pause(); audio.muted = false; },
  };
})();
