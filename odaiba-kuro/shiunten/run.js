// ゆりかもめ自動試運転テスト(公開ページは変えない。読むだけ)
// 使い方: node run.js --out 出力先 [--part 0/4] [--eras 1996.5,2026.9] [--page ../test.html] [--three three@0.160.0の展開先]
// ページを手元で開き、開く時だけ測定用の窓口を差し込む。線路の全線を上り・下りとも走らせ、画面に描かれる形そのものを測る。
// 長さの単位: ページの1 = 10m。結果は part*.json に書き、report.js で一覧にする。
const {chromium}=require('playwright'),fs=require('fs'),path=require('path'),http=require('http');
const A={};process.argv.slice(2).forEach((a,i,v)=>{if(a.startsWith('--'))A[a.slice(2)]=v[i+1]});
const OUT=path.resolve(A.out||'out'),PAGE=path.resolve(__dirname,A.page||'../test.html'),ROOT=path.resolve(__dirname,'../..'),THREE_DIR=A.three||path.join(__dirname,'node_modules/three');
const [PI,PN]=(A.part||'0/1').split('/').map(Number),ERAS=(A.eras||'1996.5,2003.5,2010.5,2021.6,2026.9,2035.5').split(',').map(Number),S0=+(A.from||0),S1=+(A.to||1e9);
fs.mkdirSync(OUT,{recursive:true});
const MIME={'.html':'text/html; charset=utf-8','.js':'text/javascript','.json':'application/json','.png':'image/png','.jpg':'image/jpeg','.wasm':'application/wasm'};
const srv=http.createServer((q,s)=>{const p=path.join(ROOT,decodeURIComponent(q.url.split('?')[0]));if(!p.startsWith(ROOT)){s.writeHead(403);return s.end()}fs.readFile(p,(e,b)=>{if(e){s.writeHead(404);return s.end()}s.writeHead(200,{'content-type':MIME[path.extname(p)]||'application/octet-stream','content-length':b.length});s.end(b)})});
const sub=(t,a,b)=>{const n=t.split(a).length-1;if(n!==1)throw new Error('差し込む場所が'+n+'か所: '+a.slice(0,60));return t.replace(a,()=>b)};
const patch=t=>{
 t=sub(t,"import {OrbitControls} from 'three/addons/controls/OrbitControls.js';","import {OrbitControls} from 'three/addons/controls/OrbitControls.js';{const f=THREE.Object3D.prototype.add;THREE.Object3D.prototype.add=function(...o){const l=(new Error().stack.split('\\n').slice(2).map(s=>s.match(/test\\.html[^:]*:(\\d+):/)||s.match(/:(\\d+):\\d+\\)?$/)).filter(Boolean).map(m=>+m[1]));o.forEach(q=>{if(q&&!q.__ln)q.__ln=l.slice(0,3)});return f.apply(this,o)}}");
 t=sub(t,"function dropCPU(o){","function dropCPU(o){return;");
 t=sub(t,"const NT=4,NC=6,bm=","window.__R={at,rail,RL,uAri};const NT=4,NC=6,bm=");
 t=sub(t,"const M=new THREE.Matrix4(),Q2=new","__R.TRN=TRN;const M=new THREE.Matrix4(),Q2=new");
 t=sub(t,"FOGSYNC(false);comp.render();L2.render(scene,cam);LABOV(t);requestAnimationFrame(frame)}","FOGSYNC(false);if(!window.__NR){comp.render();L2.render(scene,cam)}LABOV(t);if(!window.__STOP)requestAnimationFrame(frame)}");
 t=sub(t,"\nframe();cv.classList","\nwindow.__X={THREE,scene,cam,R,comp,S,DAY,RST,frame,water};\nframe();cv.classList");
 return t};
const log=m=>console.log(`[${PI}/${PN}] ${((Date.now()-T0)/1000).toFixed(0)}s ${m}`);const T0=Date.now();
(async()=>{
 await new Promise(r=>srv.listen(0,r));const port=srv.address().port;
 const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']}),p=await b.newPage({viewport:{width:640,height:400}});const errs=[];
 p.on('pageerror',e=>errs.push(e.message.slice(0,300)));p.on('console',m=>{if(m.type()==='error'&&!/Failed to load resource/.test(m.text()))errs.push(m.text().slice(0,300))});
 await p.route(u=>u.hostname!=='localhost',r=>{const m=new URL(r.request().url()).pathname.match(/three@0\.160\.0\/(.*)/),f=m&&path.join(THREE_DIR,m[1]);return f&&fs.existsSync(f)?r.fulfill({path:f,headers:{'access-control-allow-origin':'*'},contentType:f.endsWith('.wasm')?'application/wasm':'text/javascript'}):r.abort()});
 await p.route('**/odaiba-kuro/test.html*',r=>r.fulfill({body:patch(fs.readFileSync(PAGE,'utf8')),contentType:'text/html; charset=utf-8'}));
 await p.addInitScript(()=>{window.__NR=true});
 await p.goto(`http://localhost:${port}/odaiba-kuro/test.html?x=1`,{waitUntil:'domcontentloaded'});
 await p.waitForFunction(()=>window.CAB&&CAB.start&&window.__R&&window.__X,null,{timeout:90000});
 await p.evaluate(()=>{const c=i=>document.getElementById(i).click();const q=document.getElementById('lskip');q&&q.click();c('mapbtn');c('mapyuri');c('mapcab');c('cabhide');const b=document.getElementById('mapday');if(/昼にする/.test(b.textContent))b.click()});
 await p.waitForFunction(()=>window.TRK176CUT&&TRK176CUT.BRIDR&&window.BRIDC&&window.ROAD181&&window.LOD2G&&window.LOD2D,null,{timeout:120000});
 await p.waitForTimeout(4000);await p.evaluate(()=>{window.__STOP=true;return new Promise(r=>setTimeout(r,1500))});/* 予約ずみの1コマが後から動いて電車を出し直すので、止まるのを待つ */await p.addScriptTag({path:path.join(__dirname,'probe.js')});
 log('ページの準備ができた');
 if(A.shots){const L=JSON.parse(fs.readFileSync(A.shots,'utf8')).filter((q,i)=>i%PN===PI);let cy=null;for(const q of L.sort((a,b)=>a.yr-b.yr)){if(cy!==q.yr){cy=q.yr;await p.evaluate(y=>{PROBE.era(y);PROBE.unfocus()},cy)}const u=await p.evaluate(q=>PROBE.shots(q),q);u.forEach((v,i)=>fs.writeFileSync(path.join(OUT,`s${q.id}_${i}.jpg`),Buffer.from(v.split(',')[1],'base64')))}log('写真'+L.length);await b.close();srv.close();return}
 const res={part:PI,errs,eras:{},meta:await p.evaluate(()=>PROBE.meta())};
 if(PI===0)res.line=await p.evaluate(()=>PROBE.line());
 const RL=res.meta.RL,a=Math.max(S0,RL*PI/PN),z=Math.min(S1,RL*(PI+1)/PN);
 for(const y of ERAS){
  const E=res.eras[y]={};await p.evaluate(y=>PROBE.era(y),y);
  if(PI===0)E.ride=await p.evaluate(y=>PROBE.ride(y),y);
  if(A.js){const o=await p.evaluate(fs.readFileSync(A.js,'utf8'));(o.pics||[]).forEach((u,i)=>fs.writeFileSync(path.join(OUT,'pic'+i+'.jpg'),Buffer.from(u.split(',')[1],'base64')));delete o.pics;o.errs=errs;console.log(JSON.stringify(o));process.exit(0)}const end=Math.min(z,await p.evaluate(y=>PROBE.end(y),y));E.hit=[];E.deck=[];E.road=[];E.pil=[];E.ys=[];E.t=[0,0,0];
  for(let s=a;s<end;s+=10){const r=await p.evaluate(([s,e,y])=>PROBE.seg(s,e,y),[s,Math.min(end,s+10),y]);E.hit.push(...r.hit);E.deck.push(...r.deck);E.road.push(...r.road);E.pil.push(...r.pil);E.ys.push(...r.ys);r.t.forEach((v,i)=>E.t[i]+=v)}
  if(PI===0&&y>2023)E.roots=await p.evaluate(()=>PROBE.roots().map(r=>[...r,...PROBE.nearS(r[1],r[3])]));
  log(`${y}年 接触${E.hit.length} 床${E.deck.length} 道${E.road.length} 時間${E.t.map(v=>(v/1000).toFixed(0))}`);
  fs.writeFileSync(path.join(OUT,`part${PI}.json`),JSON.stringify(res))}
 await b.close();srv.close();log('終わり')})().catch(e=>{console.error('失敗',e);process.exit(1)});
