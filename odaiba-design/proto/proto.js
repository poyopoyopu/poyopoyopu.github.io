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
    if(u!==t)hn.textContent=u;wrapPh(hn);}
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

/* D案：短くまとめる（12/21・2回目の通し直し）
   会場は混む順に上位3つだけ見せて残りは「ほかの会場も見る」、長い読み物は畳む。中身とリンクは消さない。
   薄い文字はAA（4.5:1）に届くまで明るくする。 */
(function(){
  var root=document.documentElement;
  if(!root.classList.contains("pt-scroll"))return;
  var RANK={"非常に混雑":4,"混雑":3,"やや混雑":2,"普通":1,"空き":0};
  function fold(nodes,title,cls){if(!nodes.length||!nodes[0].parentNode)return null;
    var d=document.createElement("details");d.className="pt-fold"+(cls?" "+cls:"");
    var sm=document.createElement("summary");sm.textContent=title;d.appendChild(sm);
    nodes[0].parentNode.insertBefore(d,nodes[0]);nodes.forEach(function(n){d.appendChild(n);});return d;}
  // 会場：混む順に並べて上位3つ
  var list=document.getElementById("venues-list"),btn=null,open=false,busy=false;
  function rank(card){var r=card.querySelector(".venue-row .venue-right .badge");return r&&RANK[r.textContent.trim()]!=null?RANK[r.textContent.trim()]:-1;}
  function arrange(){if(!list||busy)return;busy=true;
    var cards=[].filter.call(list.children,function(c){return c.classList.contains("venue-card");});
    cards.map(function(c,i){return {c:c,r:rank(c),i:i};}).sort(function(a,b){return b.r-a.r||a.i-b.i;})
      .forEach(function(o,k){o.c.style.order=k;o.c.classList.toggle("pt-hide",!open&&k>=3);});
    [].forEach.call(list.children,function(c){if(!c.classList.contains("venue-card")){c.style.order=900;c.classList.toggle("pt-hide",!open);}});
    var rest=Math.max(0,cards.length-3);
    if(!btn){btn=document.createElement("button");btn.type="button";btn.id="pt-more-venues";
      btn.addEventListener("click",function(){open=!open;arrange();});list.parentNode.insertBefore(btn,list.nextSibling);}
    btn.style.display=rest?"":"none";btn.textContent=open?"閉じる ▴":"ほかの会場も見る（"+rest+"）▾";
    phAll();setTimeout(function(){busy=false;},0);}
  if(list){new MutationObserver(function(){setTimeout(arrange,0);}).observe(list,{childList:true});arrange();}
  // 根拠は畳む
  var why=document.getElementById("why-box");if(why)fold([why],"この予測の根拠");
  var sp=document.getElementById("split-box");if(sp)fold([sp],"駅・歩道と会場周辺の内訳");
  // 読み物：展示の案内はそれぞれ、今後2週間はまとめて、情報源も畳む
  var ai=document.getElementById("area-info");
  if(ai){
    [].slice.call(ai.querySelectorAll(":scope > .ai-body:not(#upcoming-list)")).forEach(function(b){var h=b.querySelector("h2");fold([b],h?h.textContent:"案内");});
    var kids=[].slice.call(ai.children),h2=kids.filter(function(k){return k.tagName==="H2"&&/今後2週間/.test(k.textContent);})[0];
    if(h2){var grp=[],i=kids.indexOf(h2)+1;
      for(;i<kids.length;i++){var k=kids[i];if(k.tagName==="DETAILS"||k.classList.contains("ai-src"))break;grp.push(k);}
      var mb=document.getElementById("up-more");if(mb)grp.push(mb);
      var d=fold(grp,h2.textContent);h2.style.display="none";}
    var src=ai.querySelector(":scope > .ai-src");if(src)fold([src],"このページの情報源");
  }
  // 足もと：調査した情報源の一覧を畳む
  var ft=document.getElementById("footer");
  if(ft){var ns=[],n=ft.firstChild;while(n&&!(n.nodeType===3&&/OdaibaCrowdForecast/.test(n.textContent))){ns.push(n);n=n.nextSibling;}
    if(ns.length)fold(ns,"調査した情報源");}
  // 薄い文字をAAまで明るくする（背景は濃い紺〜紫。文字色だけを見て判定）
  function lum(r,g,b){return [r,g,b].map(function(v){v/=255;return v<=.03928?v/12.92:Math.pow((v+.055)/1.055,2.4);}).reduce(function(a,v,i){return a+v*[.2126,.7152,.0722][i];},0);}
  var BG=lum(28,18,52);
  function fixContrast(){var all=document.querySelectorAll("#main-screen *, body > div");
    for(var i=0;i<all.length;i++){var e=all[i];if(!e.firstChild||e.closest("#pt-tag"))continue;
      var hasText=false;for(var c=e.firstChild;c;c=c.nextSibling){if(c.nodeType===3&&c.textContent.trim()){hasText=true;break;}}
      if(!hasText)continue;var cs=getComputedStyle(e);var m=cs.color.match(/[\d.]+/g);if(!m)continue;
      var a=m[3]!=null?+m[3]:1,op=+cs.opacity;var r=+m[0],g=+m[1],b=+m[2];
      var k=a*op;r=r*k+28*(1-k);g=g*k+18*(1-k);b=b*k+52*(1-k);
      var L=lum(r,g,b),cr=(Math.max(L,BG)+.05)/(Math.min(L,BG)+.05);
      if(cr<4.5){e.style.setProperty("color","#c4bddc","important");if(op<1)e.style.setProperty("opacity","1","important");}}}
  var t=null;function later(){clearTimeout(t);t=setTimeout(fixContrast,250);}
  new MutationObserver(later).observe(document.getElementById("main-screen")||document.body,{childList:true,subtree:true});
  later();
})();
/* E案：明るい天気アプリ風（12/21）。数字や言葉はページ自身が出したものだけを写す（新しい数字は作らない）。 */
(function(){
  var root=document.documentElement;if(!root.classList.contains("pt-e"))return;
  var ms=document.getElementById("main-screen"),ct=document.getElementById("content");if(!ms||!ct)return;
  var tg=document.getElementById("pt-tag");if(tg)ct.insertBefore(tg,ct.firstChild);
  // 上のバーはタイトルだけ（固定）。メニューと日付送りはカードの上へ
  var hd=document.getElementById("header");
  if(hd){var nav=document.createElement("div");nav.id="e-nav";[".theme-btns",".date-nav","#today-btn-wrap"].forEach(function(q){var e=hd.querySelector(q);if(e)nav.appendChild(e);});hd.parentNode.insertBefore(nav,hd.nextSibling);}
  [].forEach.call(document.querySelectorAll("body>div"),function(d){if(!d.id&&/^\s*本サイトは個人が趣味/.test(d.textContent))d.id="e-disc";});
  // 文節で折る：ことばの切れ目ごとに折れない塊にする（助詞・かな・記号は前の語につなぐ）
  var SEG=window.Intl&&Intl.Segmenter?new Intl.Segmenter("ja",{granularity:"word"}):null;
  var RX=/[\u30a0-\u30fa\u30fc-\u30ff\uff66-\uff9f]+|[\u3400-\u9fff\u3005\u3006]+[\u3041-\u309f]*|[\u3041-\u309f]+|[A-Za-z0-9\uff10-\uff19\uff21-\uff5a]+(?:[.\-_@'’&][A-Za-z0-9]+)*|\s+|[^]/gu;
  function segs(t){var a=t.match(RX)||[];for(var i=0;i<a.length-1;i++){var m=a[i].match(/^(.*(?:[^\u3041-\u309f]|[にをはがでともへの])|)([おご])$/);if(m&&/^[\u3400-\u9fff]/.test(a[i+1])){a[i+1]=m[2]+a[i+1];a[i]=m[1];}}return a.filter(function(x){return x!=="";});}
  function phr(t){var out=[];segs(t).forEach(function(s){
      if(out.length&&!/^\s+$/.test(out[out.length-1])&&(/^[\u3041-\u309f\u30fc、。・，．,.!！?？）)」』”’〜～ー:：%％\/／+]+$|^[頃所]$/.test(s)||/[（(「『“‘]$/.test(out[out.length-1])||/^[0-9０-９\u3400-\u9fff]/.test(s)&&/[0-9０-９:：〜～\/／.,，]$/.test(out[out.length-1])&&!/[0-9０-９:：][〜～]$/.test(out[out.length-1])||/^[0-9０-９]/.test(s)&&/[\u3400-\u9fff]$/.test(out[out.length-1])))out[out.length-1]+=s;else out.push(s);});return out;}
  function wrapPh(el){if(!el)return;var fx=/flex|grid/.test(getComputedStyle(el).display);var tn=[].filter.call(el.childNodes,function(n){return n.nodeType===3&&n.nodeValue.trim();});
    tn.forEach(function(n){var v=n.nodeValue.replace(/(?:\p{Extended_Pictographic}|[\u{1F1E6}-\u{1F1FF}])\uFE0F?\u200D?|\uFE0F/gu,"");if(v!==n.nodeValue){n.nodeValue=v.replace(/^\s+/,"");}var ps=phr(n.nodeValue);if(!ps||ps.length<2)return;var f=document.createDocumentFragment();ps.forEach(function(s){if(/^\s+$/.test(s)){f.appendChild(document.createTextNode(s));return;}var sp=document.createElement("span");sp.className="e-ph";sp.textContent=s;f.appendChild(sp);});if(fx){var w=document.createElement("span");w.className="e-phw";w.appendChild(f);f=w;}n.parentNode.replaceChild(f,n);});}
  function phAll(){["e-peak","e-sub","hourly-note","area-note","road-sub","road-title"].forEach(function(id){wrapPh(document.getElementById(id));});
    [].forEach.call(document.querySelectorAll("html.pt-e .overall-comment,html.pt-e .venue-name,html.pt-e .venue-sub,html.pt-e .vm-name,html.pt-e .event-name,html.pt-e .event-time,html.pt-e #act-head,html.pt-e #act-head>b,html.pt-e #act-reason,html.pt-e .act-row>div,html.pt-e details>summary,html.pt-e #parking-cta-sub,html.pt-e #travel-sub,html.pt-e #bus-sub,html.pt-e #hotel-sub,html.pt-e .up-e,html.pt-e .up-e>b,html.pt-e #footer,html.pt-e #footer>span,#e-disc,html.pt-e .why-item .why-t,html.pt-e .why-item .why-v"),wrapPh);}
  // 細い線のアイコン（ピンク1色・作り起こし）
  var P='<svg viewBox="0 0 32 32" fill="none" stroke="#c9354d" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">';
  var IC={
    arena:P+'<ellipse cx="16" cy="12" rx="12" ry="5"/><path d="M4 12v8c0 2.8 5.4 5 12 5s12-2.2 12-5v-8"/><path d="M10 16.5v7M16 17v8M22 16.5v7"/></svg>',
    music:P+'<path d="M12 23V7l13-3v16"/><circle cx="9" cy="23" r="3"/><circle cx="22" cy="20" r="3"/></svg>',
    stage:P+'<path d="M4 9h24v4a3 3 0 0 0 0 6v4H4v-4a3 3 0 0 0 0-6z"/><path d="M12 9v14" stroke-dasharray="2 2"/></svg>',
    shop:P+'<path d="M7 11h18l-1.5 15h-15z"/><path d="M12 11V9a4 4 0 0 1 8 0v2"/></svg>',
    park:P+'<path d="M16 27v-8"/><path d="M16 5c-5 0-8 4-8 8s3 6 8 6 8-2 8-6-3-8-8-8z"/><path d="M11 27h10"/></svg>',
    water:P+'<path d="M16 5c4 6 8 10 8 14a8 8 0 0 1-16 0c0-4 4-8 8-14z"/><path d="M12 19a4 4 0 0 0 4 4"/></svg>',
    hall:P+'<path d="M5 27V12l11-6 11 6v15z"/><path d="M10 27v-8h12v8M5 27h22"/></svg>',
    pin:P+'<path d="M16 28s-8-8-8-14a8 8 0 0 1 16 0c0 6-8 14-8 14z"/><circle cx="16" cy="14" r="3"/></svg>',
    crowd:P+'<circle cx="11" cy="11" r="3.5"/><circle cx="21" cy="11" r="3.5"/><path d="M4 25c0-4 3-7 7-7s7 3 7 7M14 25c0-4 3-7 7-7s7 3 7 7"/></svg>'};
  var EM={"🏟️":"arena","🏆":"arena","🎤":"music","🎵":"music","🎸":"music","🎭":"stage","🎪":"stage","🛍️":"shop","🌳":"park","🏖️":"park","🌊":"park","🏃":"park","⛲":"water","💧":"water","🏢":"hall","🏛️":"hall","🔬":"hall"};
  var RANK={"非常に混雑":4,"混雑":3,"やや混雑":2,"普通":1,"空き":0};
  function tone(el){var t=el.textContent.trim();el.classList.remove("e-hot","e-calm");if(RANK[t]>=3||/かなり/.test(t))el.classList.add("e-hot");else if(RANK[t]!=null&&RANK[t]<=1)el.classList.add("e-calm");}
  // 1日のカード
  var card=document.createElement("section");card.id="e-day";card.className="e-card";
  card.innerHTML='<div class="e-top"><div class="e-main"><div class="e-q" id="e-q"></div><div class="e-word" id="e-word"></div><div class="e-peak" id="e-peak"></div></div>'
    +'<div class="e-side">'+IC.crowd+'<div class="e-dnum" id="e-dnum"></div><div class="e-dw" id="e-dw"></div></div></div>'
    +'<div class="e-sub" id="e-sub"></div><div class="e-wx" id="e-wx"></div>'
    +'<button type="button" class="e-toggle" id="e-tg" aria-expanded="false">時間ごとの混み方<span>▾</span></button><div id="e-hours"><div id="e-rows"></div></div>';
  ct.insertBefore(card,ct.firstChild);
  if(tg)ct.insertBefore(tg,card);
  var hours=card.querySelector("#e-hours");
  ["area-tabs","area-note"].forEach(function(id){var e=document.getElementById(id);if(e)hours.insertBefore(e,hours.firstChild===null?null:card.querySelector("#e-rows"));});
  var hb=document.getElementById("hourly-box");if(hb)hours.appendChild(hb);
  card.querySelector("#e-tg").addEventListener("click",function(){var o=card.classList.toggle("open");this.setAttribute("aria-expanded",o);this.querySelector("span").textContent=o?"▴":"▾";});
  function txt(id){var e=document.getElementById(id);return e?e.textContent.trim():"";}
  function fit(){var w=document.getElementById("e-word");if(!w.textContent)return;w.style.fontSize="100px";
    var room=w.parentNode.clientWidth,need=w.scrollWidth;w.style.fontSize=Math.max(30,Math.min(60,Math.floor(100*room/Math.max(need,1)*.97)))+"px";}
  function fill(){var td=document.getElementById("date-today");var isT=td&&td.style.display!=="none";
    document.getElementById("e-q").textContent=(isT?"今日":"この日")+"のお台場・有明は";
    document.getElementById("e-word").textContent=txt("overall-badge");fit();
    document.getElementById("e-peak").textContent=txt("hourly-peak");
    document.getElementById("e-sub").textContent=txt("overall-action");
    var dl=txt("date-label"),m=dl.match(/(\d+)日[（(](.)[）)]/);document.getElementById("e-dnum").textContent=m?m[1]:"";document.getElementById("e-dw").textContent=m?m[2]+"曜":"";
    var t=txt("w-temp");document.getElementById("e-wx").textContent=(t&&t.indexOf("--")<0)?["天気",t,txt("w-desc"),txt("w-minmax")].join("  "):"";
    rows();phAll();}
  function rows(){var box=document.getElementById("e-rows");var bars=document.querySelectorAll("#hourly-bars .hb");var h="";
    [].forEach.call(bars,function(b){var m=(b.getAttribute("title")||"").match(/^(\d+)時\s*(.*)$/);if(!m)return;var lv=m[2],r=RANK[lv];
      h+='<div class="e-row'+(b.classList.contains("hb-now")?' now':'')+'"><span class="e-time">'+("0"+m[1]).slice(-2)+':00</span><span class="e-meter"><i style="width:'+((r==null?0:r+1)*25)+'%"></i></span><span class="e-lv">'+lv+'</span></div>';});
    box.innerHTML=h;}
  ["overall-badge","hourly-peak","date-label","date-today","overall-action","w-temp","w-desc","hourly-bars"].forEach(function(id){var e=document.getElementById(id);
    if(e)new MutationObserver(fill).observe(e,{childList:true,subtree:true,characterData:true,attributes:true,attributeFilter:["style"]});});
  addEventListener("resize",fit);fill();
  // 時間帯の説明文の言い回し（試作の表示だけ）
  var hn=document.getElementById("hourly-note");
  function fixNote(){if(!hn)return;var t=hn.textContent,u=t.replace(/来場・退場が重なるで人が集中する/g,"来場と退場が重なって人が集中する").replace(/開場前の集中で人が集中する/g,"開場前に人が集中する").replace(/終演後の集中で人が集中する/g,"終演後に人が集中する").replace(/終演後は駅・駐車場が集中します/g,"終演後は駅と駐車場が混み合います");if(u!==t)hn.textContent=u;wrapPh(hn);}
  if(hn){new MutationObserver(fixNote).observe(hn,{childList:true,subtree:true,characterData:true});fixNote();}
  // 畳み
  function fold(nodes,title){nodes=nodes.filter(Boolean);if(!nodes.length||!nodes[0].parentNode)return null;var d=document.createElement("details");d.className="e-fold e-card";
    var s=document.createElement("summary");s.textContent=title;d.appendChild(s);nodes[0].parentNode.insertBefore(d,nodes[0]);nodes.forEach(function(n){d.appendChild(n);});return d;}
  fold([document.getElementById("act-box"),document.getElementById("road-box")],"車と駐車場");
  fold([document.getElementById("split-box")],"駅・歩道と会場周辺の内訳");
  fold([document.getElementById("why-box")],"この予測の根拠");
  var ai=document.getElementById("area-info");
  if(ai){[].slice.call(ai.querySelectorAll(":scope > .ai-body:not(#upcoming-list)")).forEach(function(b){var h=b.querySelector("h2");var d=fold([b],h?h.textContent:"案内");if(d&&h)h.style.display="none";});
    var kids=[].slice.call(ai.children),h2=kids.filter(function(k){return k.tagName==="H2"&&/今後2週間/.test(k.textContent);})[0];
    if(h2){var g=[],i=kids.indexOf(h2)+1;for(;i<kids.length;i++){var k=kids[i];if(k.tagName==="DETAILS"||k.classList.contains("ai-src"))break;g.push(k);}
      var mb=document.getElementById("up-more");if(mb)g.push(mb);fold(g,h2.textContent);h2.style.display="none";}
    var src=ai.querySelector(":scope > .ai-src");if(src)fold([src],"このページの情報源");
    [].forEach.call(ai.querySelectorAll("details.e-fold"),function(d){d.classList.remove("e-card");});}
  var ft=document.getElementById("footer");
  if(ft){var ns=[],n=ft.firstChild;while(n&&!(n.nodeType===3&&/OdaibaCrowdForecast/.test(n.textContent))){ns.push(n);n=n.nextSibling;}var fd=fold(ns,"調査した情報源");if(fd)fd.classList.remove("e-card");}
  // 会場カード：アイコンを線画に、札をピンクに、押すと予定が開く、混む順に上位3つ
  var list=document.getElementById("venues-list"),more=null,open=false,busy=false;
  function dress(){if(!list||busy)return;busy=true;
    [].forEach.call(list.querySelectorAll(".venue-icon"),function(ic){if(ic.dataset.e)return;var k=EM[ic.textContent.trim()]||"pin";ic.innerHTML=IC[k];ic.dataset.e=1;});
    [].forEach.call(document.querySelectorAll(".badge,.vm-badge,.split-badge,#road-badge,.up-lv"),tone);
    var cards=[].filter.call(list.children,function(c){return c.classList.contains("venue-card");});
    cards.forEach(function(c){if(c.dataset.e)return;c.dataset.e=1;var right=c.querySelector(".venue-row .venue-right");
      var hasEv=c.querySelector(".events-list,[data-sid]");
      var b=document.createElement("button");b.type="button";b.className="e-vbtn";b.textContent="予定 ▾";if(!hasEv)b.textContent="詳しく ▾";
      b.addEventListener("click",function(ev){ev.stopPropagation();var o=c.classList.toggle("e-open");b.textContent=(hasEv?"予定 ":"詳しく ")+(o?"▴":"▾");});
      if(right)right.appendChild(b);
      var lk=document.createElement("div");lk.className="e-vlinks";
      [].forEach.call(c.querySelectorAll(".venue-row .venue-right a"),function(a){var x=a.cloneNode(true);x.removeAttribute("style");x.textContent=/公式/.test(a.textContent)?"公式サイト ↗":a.textContent;lk.appendChild(x);});
      var sb=c.querySelector(".venue-row .sch-btn");if(sb){var y=document.createElement("button");y.type="button";y.textContent="会場の予定一覧";y.addEventListener("click",function(ev){ev.stopPropagation();sb.click();});lk.appendChild(y);}
      c.appendChild(lk);
      var nm=c.querySelector(".venue-row .venue-name"),bd=c.querySelector(".venue-row .venue-right .badge");
      if(nm&&bd){var mt=document.createElement("div");mt.className="e-vmeta";mt.appendChild(bd);var cp=nm.querySelector(".cap-inline");if(cp)mt.appendChild(cp);nm.parentNode.insertBefore(mt,nm.nextSibling);}});
    function rk(c){var r=c.querySelector(".venue-row .badge");var t=r?r.textContent.trim():"";return RANK[t]!=null?RANK[t]:-1;}
    cards.map(function(c,i){return{c:c,r:rk(c),i:i};}).sort(function(a,b){return b.r-a.r||a.i-b.i;}).forEach(function(o,k){o.c.style.order=k;o.c.classList.toggle("e-hide",!open&&k>=3);});
    [].forEach.call(list.children,function(c){if(!c.classList.contains("venue-card")){c.style.order=900;c.classList.toggle("e-hide",!open);}});
    var rest=Math.max(0,cards.length-3);
    if(!more){more=document.createElement("button");more.type="button";more.id="e-more";more.addEventListener("click",function(){open=!open;dress();});list.parentNode.insertBefore(more,list.nextSibling);}
    more.style.display=rest?"":"none";more.textContent=open?"閉じる ▴":"ほかの会場も見る（"+rest+"）▾";
    phAll();setTimeout(function(){busy=false;},0);}
  if(list){new MutationObserver(function(){setTimeout(dress,0);}).observe(list,{childList:true});dress();}
  var rb=document.getElementById("road-badge");if(rb)new MutationObserver(function(){tone(rb);}).observe(rb,{childList:true,characterData:true,subtree:true});
  // 絵文字は使わない（文字から外す。アイコンはピンクの線画だけ）
  var EMO=/(?:\p{Extended_Pictographic}|[\u{1F1E6}-\u{1F1FF}])\uFE0F?\u200D?|\uFE0F|[▸•]/gu, keep=/𝕏/;
  function strip(rootEl){var w=document.createTreeWalker(rootEl,NodeFilter.SHOW_TEXT),n,ch=[];while(n=w.nextNode()){if(n.parentNode&&/^(SCRIPT|STYLE)$/.test(n.parentNode.tagName))continue;
      var t=n.nodeValue;if(EMO.test(t)){EMO.lastIndex=0;var u=t.replace(EMO,"").replace(/^\s+/,n.previousSibling?" ":"");if(u!==t)ch.push([n,u]);}EMO.lastIndex=0;}
    ch.forEach(function(x){x[0].nodeValue=x[1];});}
  var st=null;function later(){clearTimeout(st);st=setTimeout(function(){strip(ms);var bt=document.querySelector("body>div[style*='border-top']");if(bt)strip(bt);},120);}
  new MutationObserver(later).observe(ms,{childList:true,subtree:true,characterData:true});later();
})();
