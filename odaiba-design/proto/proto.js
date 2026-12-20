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
