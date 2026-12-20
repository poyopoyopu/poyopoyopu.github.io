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
  hero.innerHTML='<div class="h-brand rise d1">OdaibaCrowdForecast</div>'
    +'<div class="h-date rise d1" id="pt-h-date"></div>'
    +'<div class="h-q rise d2">今日のお台場・有明は</div>'
    +'<div class="h-word rise d2" id="pt-h-word"></div>'
    +'<div class="h-peak rise d3" id="pt-h-peak"></div>'
    +'<div class="h-sub rise d4" id="pt-h-sub"></div>'
    +'<a class="h-more" href="#header" style="text-decoration:none">時間ごとの混み方<span>↓</span></a>';
  ms.insertBefore(hero,ms.firstChild);
  ["pt-city","pt-lights"].forEach(function(id){var d=document.createElement("div");d.id=id;document.body.appendChild(d);});
  function txt(id){var e=document.getElementById(id);return e?e.textContent.trim():"";}
  function fill(){ // 一言はページ自身が出した文言をそのまま写す（新しい数字は作らない）
    document.getElementById("pt-h-date").textContent=txt("date-label");
    document.getElementById("pt-h-word").textContent=txt("overall-badge");
    document.getElementById("pt-h-peak").textContent=txt("hourly-peak");
    document.getElementById("pt-h-sub").textContent=txt("overall-action");
  }
  ["overall-badge","hourly-peak","date-label","overall-action"].forEach(function(id){var e=document.getElementById(id);
    if(e)new MutationObserver(fill).observe(e,{childList:true,subtree:true,characterData:true});});
  fill();
  // スクロール量→夜の濃さ（ヒーローの下端から「会場別」見出しまでで 0→1）
  var ticking=false;
  function onScroll(){if(ticking)return;ticking=true;requestAnimationFrame(function(){ticking=false;
    var start=hero.offsetHeight*0.35,end=(document.getElementById("venues-head")||hero).getBoundingClientRect().top+scrollY-innerHeight*0.6;
    var p=Math.min(1,Math.max(0,(scrollY-start)/Math.max(1,end-start)));root.style.setProperty("--p",p.toFixed(3));});}
  addEventListener("scroll",onScroll,{passive:true});addEventListener("resize",onScroll);onScroll();
  // 時間帯グラフ：見えたら棒を左から順に伸ばす
  var hb=document.getElementById("hourly-box");
  function stagger(){[].forEach.call(document.querySelectorAll("#hourly-bars .hb-fill"),function(f,i){f.style.transitionDelay=(i*0.045)+"s";});}
  if(hb&&"IntersectionObserver" in window){
    new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting){stagger();hb.classList.add("pt-in");}});},{threshold:.35}).observe(hb);
    var bars=document.getElementById("hourly-bars");if(bars)new MutationObserver(function(){stagger();}).observe(bars,{childList:true});
  }else if(hb){hb.classList.add("pt-in");}
})();
