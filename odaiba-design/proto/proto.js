/* デザイン試作用（本番には出さない） */
(function(){
  var root=document.documentElement;
  // 全体予測の色（混雑度の色）を CSS 変数 --lv に写す
  function syncLv(){
    var b=document.getElementById("overall-badge");
    if(b&&b.style.background){root.style.setProperty("--lv",b.style.backgroundColor||b.style.background);}
  }
  var b=document.getElementById("overall-badge");
  if(b){new MutationObserver(syncLv).observe(b,{attributes:true,attributeFilter:["style"]});syncLv();}
  // C案：日本時間の時刻で 夕焼け / 夜景 を切り替える（試作では手動でも切替可）
  if(root.classList.contains("pt-shift")){
    function jstHour(){var d=new Date(Date.now()+9*3600e3);return d.getUTCHours()+d.getUTCMinutes()/60;}
    function auto(){var h=jstHour();return (h>=5&&h<17)?"sunset":"night";}
    var mode="auto";
    function apply(){root.setAttribute("data-phase",mode==="auto"?auto():mode);
      [].forEach.call(document.querySelectorAll("#pt-switch button"),function(x){x.classList.toggle("on",x.dataset.m===mode);});}
    var sw=document.createElement("div");sw.id="pt-switch";
    sw.innerHTML='<button data-m="auto">自動</button><button data-m="sunset">夕焼け</button><button data-m="night">夜景</button>';
    sw.addEventListener("click",function(e){var m=e.target&&e.target.dataset&&e.target.dataset.m;if(m){mode=m;apply();}});
    document.body.appendChild(sw);apply();setInterval(apply,60000);
  }
  // 試作の目印
  var tag=document.createElement("div");tag.id="pt-tag";tag.textContent="デザイン試作（本番ではありません）";
  document.body.appendChild(tag);
})();
/* D案：開いた瞬間の一言＋スクロールで夕焼け→夜景 */
(function(){
  var root=document.documentElement;
  if(!root.classList.contains("pt-scroll"))return;
  var ms=document.getElementById("main-screen");if(!ms)return;
  var hero=document.createElement("section");hero.id="pt-hero";
  hero.innerHTML='<div class="h-q rise d1" id="pt-h-q">お台場・有明は</div>'
    +'<div class="h-word rise d2" id="pt-h-word"></div>'
    +'<div class="h-peak rise d3" id="pt-h-peak"></div>'
    +'<div class="h-sub rise d3" id="pt-h-sub"></div>'
    +'<div class="h-wx rise d3" id="pt-h-wx"></div>'
    +'<div class="h-chart rise d4" id="pt-h-chart"><div class="h-chart-t">時間ごとの混み方</div></div>'
    +'<a class="h-more" href="#overall-card" style="text-decoration:none">この日の予定を見る<span>↓</span></a>';
  var hdr=document.getElementById("header");
  ms.insertBefore(hero,hdr?hdr.nextSibling:ms.firstChild); // 上の帯（日付送り・メニュー）の下に一言
  var tg=document.getElementById("pt-tag");if(tg){tg.classList.add("pt-tag-static");ms.insertBefore(tg,ms.firstChild);}
  // 景色の絵は文字の後ろに置かず、区切りとして流れの中に置く（夕焼け＝一言の下、夜景＝いちばん下）
  function scene(cls,src){var d=document.createElement("div");d.className="pt-scene "+cls;d.setAttribute("aria-hidden","true");
    d.innerHTML='<img src="'+src+'" alt="" width="900" height="540" loading="lazy" decoding="async">';return d;}
  hero.appendChild(scene("pt-dusk","proto/bg-sunset.webp"));
  document.body.appendChild(scene("pt-night","proto/bg-night.webp"));
  var chart=hero.querySelector("#pt-h-chart");
  ["area-tabs","area-note","hourly-box"].forEach(function(id){var e=document.getElementById(id);if(e)chart.appendChild(e);});
  var tip=document.createElement("div");tip.id="pt-tip";tip.setAttribute("aria-live","polite");
  var hbx=document.getElementById("hourly-bars");if(hbx){hbx.parentNode.insertBefore(tip,hbx);
    hbx.addEventListener("click",function(e){var b=e.target.closest&&e.target.closest(".hb");if(b)tip.textContent=b.getAttribute("title")||"";});}
  function fit(){var w=document.getElementById("pt-h-word");if(!w||!w.textContent)return;
    w.style.fontSize="100px";var need=w.scrollWidth,room=w.parentNode.clientWidth-44;
    w.style.fontSize=Math.max(36,Math.min(96,Math.floor(100*room/Math.max(need,1)*0.97)))+"px";}
  addEventListener("resize",fit);
  function txt(id){var e=document.getElementById(id);return e?e.textContent.trim():"";}
  function fill(){ // 一言はページ自身が出した文言をそのまま写す（新しい数字は作らない）
    var td=document.getElementById("date-today");var isT=td&&td.style.display!=="none";
    document.getElementById("pt-h-q").textContent=(isT?"今日":"この日")+"のお台場・有明は";
    document.getElementById("pt-h-word").textContent=txt("overall-badge");fit();
    if(tip)tip.textContent="";
    document.getElementById("pt-h-peak").textContent=txt("hourly-peak");
    document.getElementById("pt-h-sub").textContent=txt("overall-action");
    var t=txt("w-temp");document.getElementById("pt-h-wx").textContent=(t&&t.indexOf("--")<0)?[txt("w-emoji"),t,txt("w-desc"),txt("w-minmax")].join("  "):"";
  }
  ["overall-badge","hourly-peak","date-label","date-today","overall-action","w-temp","w-desc"].forEach(function(id){var e=document.getElementById(id);
    if(e)new MutationObserver(fill).observe(e,{childList:true,subtree:true,characterData:true,attributes:true,attributeFilter:["style"]});});
  // 時間帯の説明文の言い回しを直す（今のサイトの文言「〜重なるで人が集中」をそのまま出さない）
  var hn=document.getElementById("hourly-note");
  function fixNote(){if(!hn)return;var t=hn.textContent,u=t.replace(/来場・退場が重なるで人が集中する/g,"来場と退場が重なって人が集中する")
      .replace(/開場前の集中で人が集中する/g,"開場前に人が集中する").replace(/終演後の集中で人が集中する/g,"終演後に人が集中する")
      .replace(/終演後は駅・駐車場が集中します/g,"終演後は駅と駐車場が混み合います");
    if(u!==t)hn.textContent=u;}
  if(hn){new MutationObserver(fixNote).observe(hn,{childList:true,subtree:true,characterData:true});fixNote();}
  fill();
  // 本文に見出しを差し込み、章立てにする（中身はそのまま）
  function sec(beforeId,t,d){var b=document.getElementById(beforeId);if(!b||!b.parentNode)return;
    var h=document.createElement("div");h.className="pt-sec";h.innerHTML='<div class="s-t"></div>'+(d?'<div class="s-d"></div>':'');
    h.querySelector(".s-t").textContent=t;if(d)h.querySelector(".s-d").textContent=d;b.parentNode.insertBefore(h,b);}
  sec("overall-card","おもな予定","全体の予測は、これらの公演・イベントの時間と規模から出しています。");
  sec("act-box","車と駐車場","");
  sec("area-info","お台場・有明の案内","");
  var hd=document.getElementById("content");if(hd){hd.firstElementChild&&hd.firstElementChild.classList.contains("pt-sec")&&(hd.firstElementChild.style.marginTop="8px");}
  if("IntersectionObserver" in window){var io=new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting){e.target.classList.add("pt-on");io.unobserve(e.target);}});},{threshold:.15});
    [].forEach.call(document.querySelectorAll(".pt-sec"),function(x){io.observe(x);});}
  else{[].forEach.call(document.querySelectorAll(".pt-sec"),function(x){x.classList.add("pt-on");});}
  // スクロール量→夜の濃さ（ヒーローの下端から「会場別」見出しまでで 0→1）
  var ticking=false;
  function onScroll(){if(ticking)return;ticking=true;requestAnimationFrame(function(){ticking=false;
    var start=hero.offsetHeight*0.35,end=(document.getElementById("venues-head")||hero).getBoundingClientRect().top+scrollY-innerHeight*0.6;
    var p=Math.min(1,Math.max(0,(scrollY-start)/Math.max(1,end-start)));root.style.setProperty("--p",p.toFixed(3));});}
  addEventListener("scroll",onScroll,{passive:true});addEventListener("resize",onScroll);onScroll();
  // 時間帯グラフ：見えたら棒を左から順に伸ばす
  var hb=document.getElementById("hourly-box");
  function stagger(){[].forEach.call(document.querySelectorAll("#hourly-bars .hb-fill"),function(f,i){f.style.transitionDelay=(i*0.025)+"s";});}
  if(hb&&"IntersectionObserver" in window){
    new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting){stagger();hb.classList.add("pt-in");}});},{threshold:.35}).observe(hb);
    var bars=document.getElementById("hourly-bars");if(bars)new MutationObserver(function(){stagger();}).observe(bars,{childList:true});
  }else if(hb){hb.classList.add("pt-in");}
})();
