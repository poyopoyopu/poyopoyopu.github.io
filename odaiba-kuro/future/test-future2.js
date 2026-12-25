// お台場、未来の街: 作り込んだ今の街(odaiba-kuro)の上に、未来の案①②③を重ねる
// 座標はメートル(x=東、z=南)。kuroの単位(10m)へは FG を0.1倍にして合わせる
import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
const T=THREE,V=(x,y,z)=>new T.Vector3(x,y,z),PI=Math.PI;
let seed=11;const rnd=()=>(seed=seed*16807%2147483647)/2147483647,rr=(a,b)=>a+(b-a)*rnd();
const C=h=>new T.Color(h);
// 色つきの部品をまとめて1つの形に(部品ごとに頂点の色を持たせる)
const mergeC=parts=>{const ni=parts.some(([g])=>!g.index);return mergeGeometries(parts.map(([g,c])=>{g=ni&&g.index?g.toNonIndexed():g;const n=g.attributes.position.count,a=new Float32Array(n*3),cc=C(c);for(let i=0;i<n;i++){a[i*3]=cc.r;a[i*3+1]=cc.g;a[i*3+2]=cc.b}g.setAttribute('color',new T.BufferAttribute(a,3));if(!g.attributes.uv)g.setAttribute('uv',new T.BufferAttribute(new Float32Array(n*2),2));return g}));}
const sm=t=>{t=Math.min(1,Math.max(0,t));return t*t*(3-2*t)};
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const wait=f=>new Promise(r=>{const k=()=>{const v=f();if(v)r(v);else setTimeout(k,120)};k()});
const FUT=await wait(()=>window.FUT);
const cam=FUT.cam,MAP=FUT.MAP,DAY=FUT.DAY,ctl=MAP.ctl;
const MOB=matchMedia('(pointer:coarse)').matches;
const [D,roofBuf]=await Promise.all([fetch('future/data.json?v=2').then(r=>{if(!r.ok)throw new Error('data '+r.status);return r.json()}),fetch('future/roof.bin?v=1').then(r=>{if(!r.ok)throw new Error('roof '+r.status);return r.arrayBuffer()})]);
const FG=new T.Group();FG.name='future';FG.scale.setScalar(.1);FUT.scene.add(FG);
const scene=FG;// 以下の scene.add はすべて未来のグループに入る
const U={night:{value:0},time:{value:0},solar:{value:0},ry:{value:0}};
// 地面の高さ: kuroの地形(DEM)があればそれ、なければkuroの陸の板(4.5m)
function groundY(x,z){const d=FUT.demH(x/10,z/10);return d!=null&&isFinite(d)?Math.max(.5,d*10):4.5}
// 金属・ガラスの映り込み(空のグラデーションから作る)
/* v119: 昼の映り込みを本物のガラスの超高層に近づける。これまでは空の色のなめらかな段階だけで、ガラスが鏡のようにのっぺり見えた。
   地平線の上に遠くの街並み(霞んだ青灰色のビルの列)、空にやわらかい雲、下は地面。1枚の絵を最初に作るだけなので、動かしても重くならない */
const ENV=(()=>{const W=1024,H=512,cv=document.createElement('canvas');cv.width=W;cv.height=H;const g=cv.getContext('2d');if(!g)return ENV0();
 const sk=g.createLinearGradient(0,0,0,H/2);sk.addColorStop(0,'#6f9cc6');sk.addColorStop(.55,'#a9c4db');sk.addColorStop(.9,'#dce6ee');sk.addColorStop(1,'#e8eef2');g.fillStyle=sk;g.fillRect(0,0,W,H/2);
 let s=4242;const r=()=>(s=s*16807%2147483647)/2147483647;
 for(let i=0;i<70;i++){const cy=H*(.18+.28*Math.pow(r(),.7)),cx=r()*W,w=20+r()*70,h=w*(.22+.18*r());for(let k=0;k<6;k++){const x=cx+(r()-.5)*w,y=cy+(r()-.5)*h*.6,rr=w*(.25+.3*r());
  const gr=g.createRadialGradient(x,y,0,x,y,rr);gr.addColorStop(0,'rgba(255,255,255,'+(.18+.2*r()).toFixed(2)+')');gr.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=gr;g.save();g.translate(x,y);g.scale(1,h/w*1.6);g.translate(-x,-y);g.fillRect(x-rr,y-rr,rr*2,rr*2);g.restore()}}
 const gd=g.createLinearGradient(0,H/2,0,H);gd.addColorStop(0,'#7d858c');gd.addColorStop(.1,'#5c6268');gd.addColorStop(1,'#3a3e42');g.fillStyle=gd;g.fillRect(0,H/2,W,H/2);
 for(const[lay,hm,c0,c1]of[[0,.05,[150,164,176],[176,188,198]],[1,.085,[110,124,136],[150,160,170]]])for(let x=0;x<W;){const w=3+r()*(lay?16:10),hh=H*hm*(.15+Math.pow(r(),2.2)*(r()<.06?1.6:1));
  const k=r(),cc=c0.map((v,j)=>Math.round(v+(c1[j]-v)*k));g.fillStyle='rgb('+cc+')';g.fillRect(x,H/2-hh,w+.6,hh+1);x+=w*(lay?.9:1.1)}
 g.fillStyle='rgba(220,230,238,.35)';g.fillRect(0,H/2-H*.012,W,H*.012);
 const tx=new T.CanvasTexture(cv);tx.mapping=T.EquirectangularReflectionMapping;tx.colorSpace=T.SRGBColorSpace;
 const pm=new T.PMREMGenerator(FUT.R);const rt=pm.fromEquirectangular(tx);pm.dispose();tx.dispose();return rt.texture})();
function ENV0(){const es=new T.Scene();const g=new T.SphereGeometry(50,32,16);const c=[],p=g.attributes.position;
 const top=C('#7fa6c8'),hor=C('#e6edf2'),bot=C('#4d5359'),tc=new T.Color();
 for(let i=0;i<p.count;i++){const y=p.getY(i)/50;if(y>0)tc.copy(hor).lerp(top,Math.pow(y,.6));else tc.copy(hor).lerp(bot,Math.min(1,-y*3));c.push(tc.r,tc.g,tc.b)}
 g.setAttribute('color',new T.Float32BufferAttribute(c,3));es.add(new T.Mesh(g,new T.MeshBasicMaterial({vertexColors:true,side:T.BackSide})));
 const pm=new T.PMREMGenerator(FUT.R);const rt=pm.fromScene(es,.02);pm.dispose();return rt.texture}
// 夜の映り込み: 暗い空、地平線は街明かりでぼんやり明るく、その下に窓の明かりの点。ガラスの超高層が夜の街を映す
const ENVN=(()=>{const W=1024,H=512,cv=document.createElement('canvas');cv.width=W;cv.height=H;const g=cv.getContext('2d');if(!g)return ENV;
 const sk=g.createLinearGradient(0,0,0,H/2);sk.addColorStop(0,'#03060d');sk.addColorStop(.7,'#0d1220');sk.addColorStop(.93,'#2a2633');sk.addColorStop(1,'#463b44');g.fillStyle=sk;g.fillRect(0,0,W,H/2);
 const gr=g.createLinearGradient(0,H/2,0,H);gr.addColorStop(0,'#1a1820');gr.addColorStop(.12,'#0c0d12');gr.addColorStop(1,'#050607');g.fillStyle=gr;g.fillRect(0,H/2,W,H/2);
 let s=777;const r=()=>(s=s*16807%2147483647)/2147483647;const col=['#ffd9a0','#ffe8c4','#e8f0ff','#fff4dc','#ffb070'];
 for(let i=0;i<2600;i++){const y=H/2+2+Math.pow(r(),2.2)*H*.36,x=r()*W;g.fillStyle=col[(r()*col.length)|0];g.globalAlpha=.35+.65*r()*(1-(y-H/2)/(H*.45));g.fillRect(x,y,1+(r()<.15),1)}
 /* v124: 夜のガラスには、まわりのビルの影と灯った窓も映る。地平線の上に、暗いビルの並び(2列、遠い列は霞んで明るめ)と、ところどころ灯る窓 */
 g.globalAlpha=1;for(const[hm,c0,wa]of[[.075,'#1a1a24',.35],[.045,'#0a0b11',.75]]){let x=0;while(x<W){const w=6+r()*26,h=H*hm*(.25+r()*r()*1.1);g.fillStyle=c0;g.fillRect(x,H/2-h,w,h+1);
  for(let yy=H/2-h+2;yy<H/2-1;yy+=2)for(let xx=x+1;xx<x+w-1;xx+=2)if(r()<.16){g.fillStyle=col[(r()*col.length)|0];g.globalAlpha=wa*(.4+.6*r());g.fillRect(xx,yy,1,1)}g.globalAlpha=1;x+=w+r()*5}}
 g.globalAlpha=1;const tx=new T.CanvasTexture(cv);tx.mapping=T.EquirectangularReflectionMapping;tx.colorSpace=T.SRGBColorSpace;
 const pm=new T.PMREMGenerator(FUT.R);const rt=pm.fromEquirectangular(tx);pm.dispose();tx.dispose();return rt.texture})();
/* ---------- 共通の材料 ---------- */
const M={
 white:new T.MeshStandardMaterial({color:C('#eef1f3'),roughness:.45}),
 steel:new T.MeshStandardMaterial({color:C('#c9ccce'),roughness:.4,metalness:.6}),
 glass:new T.MeshStandardMaterial({color:C('#4f6676'),roughness:.06,metalness:.7}),
 dark:new T.MeshStandardMaterial({color:C('#22282e'),roughness:.4}),
 conc:new T.MeshStandardMaterial({color:C('#b9b8b1'),roughness:.9}),
 blue:new T.MeshStandardMaterial({color:C('#2a64b8'),roughness:.5}),
};
// v114: 光る物も遠くほど霞む(本物の夜景と同じく、霞の中では遠くの灯りが弱まる)。足し合わせの光なので霞の色には寄せず、明るさだけ落とす。光源は霞を通りやすいので建物より少し弱めに
const glow=(c,o)=>{const m=new T.MeshBasicMaterial({color:c,transparent:true,opacity:o*.75,blending:T.AdditiveBlending,depthWrite:false,fog:true});m.customProgramCacheKey=()=>'glowF';
 m.onBeforeCompile=s=>{s.fragmentShader=s.fragmentShader.replace('#include <fog_fragment>','#ifdef USE_FOG\n#ifdef FOG_EXP2\nfloat fgF=1.-exp(-fogDensity*fogDensity*vFogDepth*vFogDepth);\n#else\nfloat fgF=smoothstep(fogNear,fogFar,vFogDepth);\n#endif\ngl_FragColor.rgb*=1.-fgF*.8;\n#endif')};return m};
const BX=new T.BoxGeometry(1,1,1);
function box(w,h,d,mat,x,y,z,ry,par){const m=new T.Mesh(BX,mat);m.scale.set(w,h,d);m.position.set(x,y,z);m.rotation.y=ry||0;(par||scene).add(m);return m}
// 夜の光の粒(大きさはメートル。kuroの0.1倍の世界なので0.1を掛ける)
/* v146: 光の像(ホログラム)にも空気の霞みをかける。遠くの街と同じように、遠いほど薄く・空の色に寄る(本物の夜景の光と同じ) */
const FOGV='\n#include <fog_pars_vertex>\n',FOGVS='\n#ifdef USE_FOG\n vFogDepth=-mv.z;\n#endif\n',
 FOGP='\n#include <fog_pars_fragment>\nfloat fogK(){\n#if defined(USE_FOG)&&defined(FOG_EXP2)\n return 1.-exp(-fogDensity*fogDensity*vFogDepth*vFogDepth);\n#else\n return 0.;\n#endif\n}\nvec3 fogC(){\n#ifdef USE_FOG\n return fogColor;\n#else\n return vec3(.6);\n#endif\n}\n',
 fogU=u=>Object.assign(T.UniformsUtils.merge([T.UniformsLib.fog]),u);
const dotTex=(()=>{const c=document.createElement('canvas');c.width=c.height=64;const g=c.getContext('2d'),r=g.createRadialGradient(32,32,0,32,32,32);r.addColorStop(0,'rgba(255,255,255,1)');r.addColorStop(.25,'rgba(255,255,255,.6)');r.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=r;g.fillRect(0,0,64,64);return new T.CanvasTexture(c)})();
// 航空障害灯の赤い灯(建て替えのビルとSFの塔で共通)。40回/分でいっしょに点滅
const AVI=new T.ShaderMaterial({uniforms:{uN:U.night,uT:U.time,uS:{value:dotTex}},transparent:true,depthWrite:false,blending:T.AdditiveBlending,
 vertexShader:`uniform float uT;varying float vA;void main(){vec4 mv=modelViewMatrix*vec4(position,1.);float ph=fract(uT*.667);vA=smoothstep(0.,.16,ph)*(1.-smoothstep(.26,.6,ph));gl_PointSize=clamp(2200./-mv.z,2.,8.);gl_Position=projectionMatrix*mv;}`,
 fragmentShader:`uniform sampler2D uS;uniform float uN;varying float vA;void main(){float a=texture2D(uS,gl_PointCoord).a*vA*(.1+uN*.5);gl_FragColor=vec4(vec3(1.,.1,.06)*a,1.);}`});
function lights(pts,col,size,att){const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pts,3));
 const m=new T.PointsMaterial({color:col,size:att===false?size:size*.1,map:dotTex,transparent:true,opacity:0,depthWrite:false,blending:T.AdditiveBlending,sizeAttenuation:att!==false,fog:false});const p=new T.Points(g,m);p.frustumCulled=false;scene.add(p);return p}
const NIGHT=[];// 夜だけ灯るもの

/* ---------- ゆりかもめの線(光の道の下敷き。位置はOpenStreetMap、高さはPLATEAUの高架) ---------- */
const yPts=D.yuri.map(([x,y,z])=>V(x,y,z));
const yCurve=new T.CatmullRomCurve3(yPts,false,'centripetal');const yLen=yCurve.getLength();

/* ---------- PALETTE RIDE のルート(①のレベル4で台数が増える。ルートは公式地図より) ---------- */
const prPts=D.prRoute.map(([x,z])=>V(x,groundY(x,z)+.2,z));
const prCurve=new T.CatmullRomCurve3(prPts,true,'centripetal');const prLen=prCurve.getLength();
/* 街なかの路線(①のレベル4で増える分、想像): 台場・青海の循環と、青海〜有明の循環。PLATEAUの道路の形の真ん中をたどり、車線の左側(左側通行)を走る。東京テレポート・台場・お台場海浜公園・テレコムセンター・青海・東京ビッグサイト・有明・有明テニスの森の近くを通る */
const CB=['A','B'].map(k=>{const a=D.cbus[k],P=[];for(let i=0;i<a.length;i+=3)P.push(V(a[i],a[i+1]+.05,a[i+2]));const c=new T.CatmullRomCurve3(P,true);return{c,len:c.getLength()}});
// e-Palette(PALETTE RIDEの車): 全長4.95m・幅2.08m・高さ2.65m、床の高さ0.37m、左側に大きなスライドドア(開口幅1.28m)、丸目のライト(トヨタ公表の諸元と報道の写真による)。前が+z
const ePal=(()=>{const n=12,W=2.08,Lh=2.475,RB=(w,h,d,r)=>new RoundedBoxGeometry(w,h,d,2,r);
 const bodyG=mergeC([[RB(W,.82,4.95,.14).translate(0,.66,0),'#eceeed'],[RB(W,.48,4.95,.16).translate(0,2.41,0),'#eceeed'],
  [RB(W-.06,.5,4.9,.1).translate(0,.42,0),'#3a3f44'],// 足まわりの濃いグレーの帯
  ...[[1,1],[1,-1],[-1,1],[-1,-1]].map(([a,b])=>[new T.BoxGeometry(.14,1.2,.16).translate(a*(W/2-.05),1.66,b*(Lh-.1)),'#eceeed']),
  [new T.BoxGeometry(.1,1.2,.12).translate(-(W/2-.03),1.66,.2),'#eceeed'],[new T.BoxGeometry(.1,1.2,.12).translate(W/2-.03,1.66,-.9),'#eceeed'],
  ...[[1,1],[1,-1],[-1,1],[-1,-1]].map(([a,b])=>[new T.CylinderGeometry(.37,.37,.26,18).rotateZ(PI/2).translate(a*.94,.37,b*1.95),'#16181b']),
  ...[[1,1],[1,-1],[-1,1],[-1,-1]].map(([a,b])=>[new T.CylinderGeometry(.2,.2,.24,14).rotateZ(PI/2).translate(a*.97,.37,b*1.95),'#9aa1a8']),
  [new T.BoxGeometry(.36,.14,.3).translate(0,2.72,Lh-.45),'#1d2124'],// 屋根の前のセンサー
  [new T.BoxGeometry(1.5,.5,.03).translate(0,.78,Lh+.005),'#22272c'],[new T.BoxGeometry(1.5,.5,.03).translate(0,.78,-Lh-.005),'#22272c']]);// 前後の黒いパネル
 const body=new T.InstancedMesh(bodyG,new T.MeshStandardMaterial({vertexColors:true,roughness:.35,metalness:.05}),n);
 // 窓: 四方を回るガラス。左側(+x)のスライドドアは床近くまでガラス
 const glG=mergeGeometries([RB(W-.04,1.18,4.9,.08).translate(0,1.66,0),new T.BoxGeometry(.04,.82,1.28).toNonIndexed().translate(W/2-.005,.9,.55)]);
 const gl=new T.InstancedMesh(glG,new T.MeshStandardMaterial({color:C('#18232b'),roughness:.08,metalness:.5,emissive:0xbfe3ff,emissiveIntensity:0}),n);
 // 丸目のライト(前は白、後ろは赤)と、前の上の行き先表示
 const lG=mergeC([...[-1,1].map(a=>[new T.CircleGeometry(.15,18).translate(a*.62,.8,Lh+.03),'#f4f8ff']),...[-1,1].map(a=>[new T.CircleGeometry(.15,18).rotateY(PI).translate(a*.62,.8,-Lh-.03),'#ff2a1e']),
  [new T.PlaneGeometry(1.1,.14).translate(0,2.3,Lh+.03),'#7fdcff']]);
 const lt=new T.InstancedMesh(lG,new T.MeshBasicMaterial({vertexColors:true}),n);
 for(const m of[body,gl,lt]){m.frustumCulled=false;m.count=0;scene.add(m)}body.castShadow=true;return{n,parts:[body,gl,lt],glM:gl.material}})();
/* v121: 色の明るさで材質を分ける共通の材質。白い部分は艶のある塗装(金属ではない)、とても濃い部分は映り込みの強いガラス、中間の灰色は金属。空飛ぶクルマの機体、超高層の入口に使う */
function pmat(){const m=new T.MeshStandardMaterial({vertexColors:true,roughness:.25,metalness:.45});m.customProgramCacheKey=()=>'evtol';
 m.onBeforeCompile=s=>{s.fragmentShader=s.fragmentShader.replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
  {float lu=dot(vColor.rgb,vec3(.3,.59,.11));float pt=smoothstep(.5,.7,lu),gl=1.-smoothstep(.04,.1,lu);
   roughnessFactor=mix(mix(.35,.28,pt),.04,gl);}`).replace('#include <metalnessmap_fragment>',`#include <metalnessmap_fragment>
  {float lu=dot(vColor.rgb,vec3(.3,.59,.11));float pt=smoothstep(.5,.7,lu),gl=1.-smoothstep(.04,.1,lu);
   metalnessFactor=mix(mix(.6,.04,pt),.55,gl);}`).replace('#include <common>','#include <common>\nuniform float uNight;').replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
  /* v123: 夜はガラスの奥にあたたかい室内の灯り(入口のロビー、機体の客室) */
  {float lu=dot(vColor.rgb,vec3(.3,.59,.11));float gl=1.-smoothstep(.04,.1,lu);totalEmissiveRadiance+=uNight*gl*vec3(1.,.82,.6)*.22;}`);s.uniforms.uNight=U.night};return m}

/* ---------- 未来の項目 ---------- */
const ITEMS=[];
function item(o){const g=new T.Group();g.visible=false;scene.add(g);const it=Object.assign({g,k:0,ord:ITEMS.filter(i=>i.p===o.p).length},o);ITEMS.push(it);return it}
const vw=(x,y,z,dx,dy,dz)=>[[x+dx,y+dy,z+dz],[x,y,z]];
// SFの建物の材料(夜に光の筋)
function sfMat(col){const m=new T.MeshStandardMaterial({color:C(col||'#cfdbe3'),roughness:.18,metalness:.55});m.extensions={derivatives:true};
 m.onBeforeCompile=s=>{s.uniforms.uNight=U.night;s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vWP;').replace('#include <project_vertex>','#include <project_vertex>\n\n#ifdef USE_INSTANCING\nvWP=(modelMatrix*instanceMatrix*vec4(transformed,1.)).xyz;\n#else\nvWP=(modelMatrix*vec4(transformed,1.)).xyz;\n#endif\n');
  s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vWP;uniform float uNight;').replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
  float ln=smoothstep(.9,1.,fract(vWP.y/12.));float lf=clamp(fwidth(vWP.y/12.)*5.-.3,0.,1.);
  diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.1,.16,.2),ln*.6);
  totalEmissiveRadiance+=mix(ln,.12,lf)*vec3(.35,.85,1.)*uNight*1.4;`)};return m}
const SFM=sfMat(),SFM2=sfMat('#b7c6d2');
function twist(w,h,tw,taper,seg){const g=new T.BoxGeometry(w,h,w,1,seg||48,1);g.translate(0,h/2,0);const p=g.attributes.position;
 for(let i=0;i<p.count;i++){const y=p.getY(i),t=y/h,a=tw*t,s=1-taper*t,x=p.getX(i)*s,z=p.getZ(i)*s;p.setXYZ(i,x*Math.cos(a)-z*Math.sin(a),y,x*Math.sin(a)+z*Math.cos(a))}
 g.computeVertexNormals();return g}
const SF=D.sf.map(([b,x,z,fp,h,base])=>({b,x,z,y:Math.max(base,groundY(x,z))}));
const siteOf=b=>SF.find(s=>s.b===b);

/* ① 本物の計画(東京ベイeSGプロジェクト Version2.0 ほか) */
const bus=item({p:1,y:2035,name:'自動運転バス レベル4',fact:'台場・有明では2025年1月から自動運転バスがレベル2で通年運行中。都は2035年にレベル4の普及を目標にしている。ここでは今のPALETTE RIDEのルートに加えて、台場・青海・有明の一般道を走る路線を描いた(路線は想像)',lab:V(0,0,0),view:vw(400,0,250,-700,520,700)});
bus.tick=()=>{};
/* 街なかの路線のバス停(想像の位置): 駅の近くの、走る向きの左の歩道に。都内でよく見る形(屋根・背中のガラス・ベンチ・丸い標識の柱) */
(()=>{const S=[[172,312],[-415,457],[253,10],[473,588],[311,1384],[-264,957],[1391,-24],[1568,-504],[1157,-1125]],Bx=(x,y,z)=>new T.BoxGeometry(x,y,z),parts=[
 [Bx(4.2,.08,1.7).translate(0,2.55,-.15),'#d9dde0'],[Bx(4.2,.12,.06).translate(0,2.5,.7),'#5c6670'],
 [Bx(.09,2.5,.09).translate(-1.95,1.25,-.8),'#5c6670'],[Bx(.09,2.5,.09).translate(1.95,1.25,-.8),'#5c6670'],
 [Bx(3.8,1.9,.03).translate(0,1.3,-.85),'#9fb3bf'],[Bx(1.9,.06,.4).translate(-.6,.48,-.6),'#8a7a66'],[Bx(1.9,.4,.05).translate(-.6,.3,-.42),'#5c6670'],
 [new T.CylinderGeometry(.045,.045,2.6,8).translate(2.6,1.3,.55),'#6d7780'],[new T.CylinderGeometry(.3,.3,.04,20).rotateX(PI/2).translate(2.6,2.45,.55),'#e8ecee'],
 [Bx(.34,.6,.06).translate(2.6,1.75,.55),'#f2f4f5'],[Bx(.42,.9,.25).translate(1.25,.45,-.65),'#2f3a44']];
 const m=new T.InstancedMesh(mergeC(parts),new T.MeshStandardMaterial({vertexColors:true,roughness:.55,metalness:.35}),S.length*2);const o=new T.Object3D();let n=0;const WP=[];
 /* 夜: 本物の都内のバス停と同じく、屋根の下の照明と丸い標識が灯る */
 const ng=new T.InstancedMesh(mergeC([[new T.PlaneGeometry(3.6,.9).rotateX(PI/2).translate(0,2.46,-.2),'#fff3dc'],[new T.CircleGeometry(.28,18).translate(2.6,2.45,.58),'#ffffff'],[new T.CircleGeometry(.28,18).rotateY(PI).translate(2.6,2.45,.52),'#ffffff'],[new T.PlaneGeometry(.3,.56).translate(2.6,1.75,.59),'#fff8ea']]),
  new T.MeshBasicMaterial({vertexColors:true,transparent:true,opacity:0,blending:T.AdditiveBlending,depthWrite:false,side:T.DoubleSide}),S.length*2);NIGHT.push([ng,.75]);
 for(const r of CB){r.stops=[];const a=r.c.getSpacedPoints(800);for(const[sx,sz]of S){let bi=-1,bd=1e9;a.forEach((p,i)=>{const d=(p.x-sx)**2+(p.z-sz)**2;if(d<bd){bd=d;bi=i}});if(bd>160*160)continue;r.stops.push(bi/800);
  const p=a[bi],q=a[(bi+1)%a.length],dx=q.x-p.x,dz=q.z-p.z,l=Math.hypot(dx,dz)||1,lx=dz/l,lz=-dx/l;
  o.position.set(p.x+lx*4.2,p.y+.15,p.z+lz*4.2);o.rotation.set(0,Math.atan2(lx,lz)+PI,0);o.updateMatrix();ng.setMatrixAt(n,o.matrix);m.setMatrixAt(n++,o.matrix);
  /* バスを待つ人(0〜3人): 屋根の下や横に立って、道路の方を向く */
  const k=Math.floor(rnd()*4),dx2=dx/l,dz2=dz/l;for(let j=0;j<k;j++){const t2=rr(-2.2,3.2),w2=rr(3.2,3.9);WP.push([p.x+lx*w2+dx2*t2,p.y+.15,p.z+lz*w2+dz2*t2,Math.atan2(-lx,-lz)+rr(-.5,.5)])}}}
 m.count=n;bus.g.add(m);ng.count=n;ng.frustumCulled=false;bus.g.add(ng);
 if(WP.length){const pg=mergeC([[new T.SphereGeometry(.11,10,8).scale(1,1.12,1.05).translate(0,1.6,0),'#c9a184'],[new T.CapsuleGeometry(.17,.38,3,8).scale(1,1,.68).translate(0,1.18,0),'#ffffff'],
   [new T.CapsuleGeometry(.045,.5,2,6).translate(-.2,1.12,0),'#ffffff'],[new T.CapsuleGeometry(.045,.5,2,6).translate(.2,1.12,0),'#ffffff'],[new T.CapsuleGeometry(.07,.66,2,6).translate(-.085,.47,0),'#23262c'],[new T.CapsuleGeometry(.07,.66,2,6).translate(.085,.47,0),'#23262c']]);
  const pm=new T.MeshStandardMaterial({roughness:.85,vertexColors:true});pm.customProgramCacheKey=()=>'crowd';
  pm.onBeforeCompile=s=>{s.vertexShader=s.vertexShader.replace('#include <color_vertex>','#include <color_vertex>\n#if defined(USE_INSTANCING_COLOR)&&defined(USE_COLOR)\nvColor.xyz=color.xyz*mix(vec3(1.),instanceColor.xyz,step(.99,color.r*color.g*color.b));\n#endif')};
  const PAL=['#2b2f36','#3c4a5c','#e8e4dc','#7a2f2f','#2f5a46','#c9b28a','#1d1d22','#5b6f8a'].map(C),wp=new T.InstancedMesh(pg,pm,WP.length);
  WP.forEach(([x,y,z,r],i)=>{o.position.set(x,y,z);o.rotation.set(0,r,0);o.updateMatrix();wp.setMatrixAt(i,o.matrix);wp.setColorAt(i,PAL[i%PAL.length])});bus.g.add(wp)}})();
const vp={x:2250,z:-430};vp.y=groundY(vp.x,vp.z);
const evtol=item({p:1,y:2030,name:'空飛ぶクルマ',fact:'都は2030年に街なかでの商用運航を目指す。2026年2月、SkyDriveの3人乗り「SD-05」が、ビッグサイト東棟の屋外臨時駐車場につくった仮設の離着陸場(20m四方)から海の上を飛んだ。ここはその場所。翼のある機体(Joby・Archerの型)と、羽田・都心へ向かう道すじは想定',lab:V(vp.x,vp.y+60,vp.z),view:vw(vp.x,8,vp.z,-120,70,150)});
const crafts=[];
/* v130: 機体の部品を、同じ材料ごとに1つにまとめて描く(見た目は同じ・軽くする)。keepは別に動かす部品 */
function bakeG(c,keep){const by=new Map(),SHF=new Map();for(const o of [...c.children]){if(!o.isMesh||o.isInstancedMesh||o===keep||Array.isArray(o.material))continue;o.updateMatrix();const gg=o.geometry.clone();gg.applyMatrix4(o.matrix);for(const k of Object.keys(gg.attributes))if(!['position','normal','uv'].includes(k))gg.deleteAttribute(k);if(!by.has(o.material))by.set(o.material,[]);SHF.set(o.material,(SHF.get(o.material)||0)|(o.castShadow?1:0)|(o.receiveShadow?2:0));by.get(o.material).push(gg);c.remove(o)}
 for(const[m,gs]of by){const mg=mergeGeometries(gs);const sh=SHF.get(m)||0;const mk=gg=>{const q=new T.Mesh(gg,m);q.castShadow=!!(sh&1);q.receiveShadow=!!(sh&2);c.add(q)};if(mg)mk(mg);else gs.forEach(mk)}}
(()=>{const g=evtol.g,wm=M.white,dm=M.dark;
 // 離着陸場: 20m四方の板、白い枠と円、四隅の灯り。横にトレーラーハウスの待合所(約12×7×3m)
 box(22,.5,22,new T.MeshStandardMaterial({color:C('#3c4248'),roughness:.8}),vp.x,vp.y+.25,vp.z,0,g);
 for(const[w,d,x,z]of[[20,.5,0,9.6],[20,.5,0,-9.6],[.5,20,9.6,0],[.5,20,-9.6,0]])box(w,.08,d,wm,vp.x+x,vp.y+.55,vp.z+z,0,g);
 const ci=new T.Mesh(new T.RingGeometry(5.6,6.1,48).rotateX(-PI/2),new T.MeshStandardMaterial({color:0xf2f2ee,roughness:.6}));ci.position.set(vp.x,vp.y+.56,vp.z);g.add(ci);
 const cl=new T.Mesh(new T.RingGeometry(1.2,1.6,24).rotateX(-PI/2),new T.MeshStandardMaterial({color:0x2fb890,roughness:.6}));cl.position.set(vp.x,vp.y+.57,vp.z);g.add(cl);
 const pl=[];for(const[x,z]of[[10.5,10.5],[-10.5,10.5],[10.5,-10.5],[-10.5,-10.5],[0,10.5],[0,-10.5],[10.5,0],[-10.5,0]])pl.push(vp.x+x,vp.y+.8,vp.z+z);{const lp=lights(pl,0x55ff9a,3);g.add(lp);NIGHT.push([lp,1])}
 const tr=new T.Group();{/* 待合所: 工事現場などで見るユニットハウスを4つつないだ形。角波の鋼板の壁、アルミの窓、ドアと踏み台、エアコンの室外機 */
  const B=(w,h,d,x,y,z,c)=>[new T.BoxGeometry(w,h,d).translate(x,y,z),c],pp=[B(12,2.8,7,0,1.75,0,'#e8e5dc'),B(12.06,.28,7.06,0,.36,0,'#4b4f53'),B(12.2,.18,7.2,0,3.24,0,'#d6d3ca'),B(.06,2.8,7.08,0,1.75,0,'#cfccc3'),B(12.08,2.8,.06,0,1.75,0,'#cfccc3')];
  for(let x=-5.88;x<6;x+=.24)for(const z of[3.515,-3.515])pp.push(B(.05,2.7,.03,x,1.75,z,'#f1eee6'));
  for(let z=-3.38;z<3.5;z+=.24)for(const x of[6.015,-6.015])pp.push(B(.03,2.7,.05,x,1.75,z,'#f1eee6'));
  for(const x of[-4.4,-1.6,1.4])pp.push(B(1.8,1.2,.06,x,2.05,3.53,'#b8bbbe'),B(1.66,1.06,.06,x,2.05,3.55,'#2a3640'),B(.04,1.06,.04,x,2.05,3.58,'#b8bbbe'));
  pp.push(B(.06,1.2,1.8,6.04,2.05,-1.2,'#b8bbbe'),B(.06,1.06,1.66,6.06,2.05,-1.2,'#2a3640'));
  pp.push(B(.96,2.06,.06,4,1.53,3.53,'#a9adb0'),B(.06,.06,.04,3.65,1.5,3.58,'#3a3d40'),B(1.3,.12,.5,4,3.02,3.78,'#d6d3ca'),B(1.2,.18,.7,4,.31,3.9,'#8a8d90'),B(1.2,.18,.4,4,.13,4.42,'#8a8d90'));
  pp.push(B(.82,.62,.3,-3,.55,-3.75,'#e4e4e0'),B(.5,.5,.02,-3.08,.55,-3.91,'#6f7275'),B(.05,1.4,.05,-2.4,1.2,-3.6,'#d0d0cc'));
  const um=new T.Mesh(mergeC(pp),new T.MeshStandardMaterial({vertexColors:true,roughness:.55,metalness:.2}));um.castShadow=um.receiveShadow=true;tr.add(um)}
 tr.position.set(vp.x+21,vp.y,vp.z+2);g.add(tr);
 const pole=new T.Mesh(new T.CylinderGeometry(.08,.1,6,6),M.steel);pole.position.set(vp.x-14,vp.y+3,vp.z-12);g.add(pole);
 /* 吹き流し: 本物と同じく、柱の側が太い口(輪の枠つき)で先へ細くなり、だいだいと白の5つの帯。風下へ少し垂れる */
 const SK=[];for(let i=0;i<5;i++){const r0=.45-i*.05,r1=.45-(i+1)*.05;SK.push([new T.CylinderGeometry(r1,r0,.48,12,1,true).rotateZ(-PI/2).translate(i*.48+.24,-i*i*.012,0),i&1?'#f4f4f0':'#ff6a14'])}
 SK.push([new T.TorusGeometry(.45,.025,4,16).rotateY(PI/2),'#9aa0a5']);
 const sock=new T.Mesh(mergeC(SK),new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.8}));sock.position.set(vp.x-14,vp.y+5.6,vp.z-12);g.add(sock);
 // SD-05: 3人乗り、ドームのように曲がった枠に12個のローター、ローターこみで全長約11.5m・全幅約11.3m・高さ約3m(万博のモックアップ、dronelife 2025/4)、パノラマ窓、そり型の脚
 const rotM=new T.MeshBasicMaterial({color:0x2a3238,transparent:true,opacity:.28,depthWrite:false,side:T.DoubleSide});
 let BDM=null;
 const mkSD=()=>{const c=new T.Group();
  const body=new T.Mesh(new T.SphereGeometry(1,24,16),wm);body.scale.set(1.25,1.15,2.5);body.position.y=1.55;c.add(body);
  const tail=new T.Mesh(new T.ConeGeometry(.75,2.2,16).rotateX(-PI/2),wm);tail.position.set(0,1.75,-2.7);c.add(tail);
  const cab=new T.Mesh(new T.SphereGeometry(1,20,12,0,PI*2,0,PI*.62),M.glass);cab.scale.set(1.2,1.05,1.75);cab.position.set(0,1.75,.65);cab.rotation.x=.35;c.add(cab);
  const band=new T.Mesh(new T.TorusGeometry(1,.06,6,40),BDM||(BDM=new T.MeshStandardMaterial({color:C('#2b6cff'),roughness:.4})));band.scale.set(1.26,2.5,1);band.rotation.x=PI/2;band.position.y=1.25;c.add(band);
  // 枠: 楕円の輪(外)と、屋根から輪へ下りる4本の弧
  const ring=new T.Mesh(new T.TorusGeometry(1,.09,6,64),dm);ring.scale.set(4.6,4.7,1);ring.rotation.x=PI/2;ring.position.y=2.75;c.add(ring);
  for(let k=0;k<4;k++){const an=k*PI/2+PI/4,ca=Math.cos(an),sa=Math.sin(an);const cv=new T.QuadraticBezierCurve3(V(ca*.5,2.95,sa*.5),V(ca*2.7,3.45,sa*2.75),V(ca*4.6,2.75,sa*4.7));c.add(new T.Mesh(new T.TubeGeometry(cv,10,.08,5),dm))}
  const P12=[];for(let i=0;i<12;i++){const an=(i+.5)/12*PI*2;P12.push([Math.cos(an)*4.6,Math.sin(an)*4.7])}
  const disc=new T.InstancedMesh(new T.CircleGeometry(1.05,20).rotateX(-PI/2),rotM,12),mot=new T.InstancedMesh(new T.CylinderGeometry(.16,.16,.35,8),dm,12);const Mx=new T.Matrix4();
  P12.forEach(([x,z],i)=>{Mx.makeTranslation(x,3.05,z);disc.setMatrixAt(i,Mx);Mx.makeTranslation(x,2.85,z);mot.setMatrixAt(i,Mx)});c.add(disc,mot);
  for(const s of[-1,1]){const sk=new T.Mesh(BX,dm);sk.scale.set(.1,.1,3.2);sk.position.set(s*1,.08,0);c.add(sk);for(const z of[-1,1]){const st=new T.Mesh(BX,dm);st.scale.set(.07,.75,.07);st.position.set(s*.95,.45,z);st.rotation.z=s*.25;c.add(st)}}
  const nl=new T.Mesh(new T.SphereGeometry(.18,8,6),new T.MeshBasicMaterial({color:0xff3030}));nl.position.set(0,2.75,-3.6);c.add(nl);bakeG(c,nl);
  c.traverse(o=>{if(o.isMesh&&!o.isInstancedMesh)o.castShadow=true});g.add(c);return{c,nl}};
 // 翼のある機体(Joby S4・Archer Midnightの型): 高い翼、6つのプロペラ、V字の尾翼。全長約7m、幅約12m
 const mkW=()=>{const c=new T.Group();const fu=new T.Mesh(new T.SphereGeometry(1,20,12),wm);fu.scale.set(.85,.8,3.6);fu.position.y=1.4;c.add(fu);
  const ws=new T.Mesh(new T.SphereGeometry(1,16,8,0,PI*2,0,PI*.5),M.glass);ws.scale.set(.75,.55,1.4);ws.position.set(0,1.55,1.5);ws.rotation.x=.5;c.add(ws);
  const wing=new T.Mesh(BX,wm);wing.scale.set(11.6,.14,1.25);wing.position.set(0,2.15,.4);c.add(wing);
  for(const s of[-1,1]){const vt=new T.Mesh(BX,wm);vt.scale.set(.1,1.4,.9);vt.position.set(s*.9,2.2,-3.1);vt.rotation.z=s*.75;c.add(vt);
   const vtp=new T.Mesh(new T.CircleGeometry(.7,16),rotM);vtp.position.set(s*1.45,2.75,-2.5);c.add(vtp)}
  for(const x of[-5.4,-2.6,2.6,5.4]){const na=new T.Mesh(new T.CylinderGeometry(.18,.22,1.4,8).rotateX(PI/2),dm);na.position.set(x,2.15,1.2);c.add(na);
   const p=new T.Mesh(new T.CircleGeometry(1.15,20),rotM);p.position.set(x,2.15,1.95);c.add(p)}
  const nl=new T.Mesh(new T.SphereGeometry(.16,8,6),new T.MeshBasicMaterial({color:0xff3030}));nl.position.set(0,1.0,0);c.add(nl);bakeG(c,nl);
  c.traverse(o=>{if(o.isMesh)o.castShadow=true});g.add(c);return{c,nl}};
 const R=(x,y,z)=>V(x,y,z),py=vp.y;
 // SD-05: 2026年2月の実験と同じく、離着陸場から上がって海の上を回る(高さは実験より少し高め)
 const hop=new T.CatmullRomCurve3([R(vp.x,py+1,vp.z),R(vp.x,py+25,vp.z),R(2420,py+40,-560),R(2640,py+45,-380),R(2560,py+40,-140),R(2380,py+30,-260),R(vp.x+5,py+25,vp.z+5),R(vp.x,py+1,vp.z)],true,'catmullrom',.3);
 // 翼の機体: 都心・羽田の方へ向かう道すじ(想定)
 const far=[new T.CatmullRomCurve3([R(vp.x,py+2,vp.z),R(vp.x+30,py+120,vp.z),R(1500,320,-1600),R(600,380,-4200),R(1900,340,-2300),R(vp.x+80,py+140,vp.z-60)],true,'catmullrom',.2),
  new T.CatmullRomCurve3([R(vp.x,py+2,vp.z),R(vp.x-30,py+120,vp.z+40),R(800,300,1200),R(-1800,350,3800),R(-300,330,1900),R(vp.x-60,py+150,vp.z+60)],true,'catmullrom',.2)];
 for(let i=0;i<2;i++){const o=mkSD();o.cv=hop;o.ph=i*.5;o.sp=.018;o.lvl=true;crafts.push(o)}
 for(let i=0;i<2;i++){const o=mkW();o.cv=far[i];o.ph=i*.4;o.sp=.0045;crafts.push(o)}
 const P=V(0,0,0),Q2=V(0,0,0),Q3=V(0,0,0);for(const o of crafts)o.len=o.cv.getLength();
 /* v133: 翼のある機体は、曲がるとき内側へ傾く(②の群れと同じ計算、25°まで) */
 evtol.tick=t=>{for(const o of crafts){const u=(t*o.sp+o.ph)%1;o.cv.getPointAt(u,P);o.cv.getPointAt((u+.004)%1,Q2);o.c.position.copy(P);Q2.y=P.y;if(Q2.distanceToSquared(P)>.01){o.c.lookAt(Q2);
  if(!o.lvl){o.cv.getPointAt((u+.008)%1,Q3);const ax=Q2.x-P.x,az=Q2.z-P.z,bx=Q3.x-Q2.x,bz=Q3.z-Q2.z,la=Math.hypot(ax,az)||1,lb=Math.hypot(bx,bz)||1,dt=(ax*bz-az*bx)/(la*lb),sp=o.sp*o.len,ds=.004*o.len;o.c.rotateZ(Math.max(-.44,Math.min(.44,Math.atan(sp*sp*dt/(9.8*ds))))*Math.min(1,Math.max(0,(la/ds-.3)/.4)))}}o.nl.visible=Math.sin(t*6+o.ph*9)>.3}}})();
const solar=item({p:1,y:2035,name:'次世代ソーラー',fact:'eSGは2035年に次世代型ソーラーセルを街なかへ広げる目標。軽くて曲がるフィルム型のペロブスカイト太陽電池を想定し、屋根に薄いシートを直接貼った姿にした(色と幅は国内メーカーのフィルム型の写真が目安)。どの屋根に載るかは発表がないので想像',lab:V(400,120,-200),view:vw(500,0,-300,-450,700,450)});
solar.noScale=true;
// 屋根のソーラー: 大きめの屋根(今の街の建物の上面)にパネルを敷く。どの屋根かは想像
(()=>{const A=new Int16Array(roofBuf),pos=new Float32Array(A.length);for(let i=0;i<A.length;i++)pos[i]=A[i]/5+(i%3===1?.45:0);
 const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(pos,3));g.computeVertexNormals();g.computeBoundingSphere();
 /* v152: 次世代型ソーラー(ペロブスカイト)らしく。シリコンの青いパネルと枠をやめ、フィルム型(幅約1mの薄いシートを屋根に直接貼る、架台なし)の黒に近い焦げ茶。
   シートの中は細い帯状のセルが直列に並ぶので、ごく細い筋。継ぎ目は細い明るい線。積水化学のフィルム型(幅1m)の公開写真の見た目を目安にした */
 const m=new T.MeshStandardMaterial({color:C('#2b2421'),roughness:.28,metalness:.35,side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2});m.customProgramCacheKey=()=>'solar';
 m.onBeforeCompile=s=>{s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vSW;').replace('#include <begin_vertex>','#include <begin_vertex>\nvSW=position;');
  s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vSW;').replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
  {vec2 q=vSW.xz/vec2(1.05,18.);vec2 f=abs(fract(q)-.5);float w=max(fwidth(q.x),fwidth(q.y)*18.);float sm=mix(smoothstep(.465,.49,f.x),.12,clamp(w*3.-.4,0.,1.));
   float st=mix(smoothstep(.42,.5,abs(fract(q.x*14.)-.5)),0.,clamp(fwidth(q.x)*28.-.5,0.,1.));
   vec2 id=floor(q);float hp=fract(sin(dot(id,vec2(12.9898,78.233)))*43758.5453);
   diffuseColor.rgb=mix(diffuseColor.rgb*(1.-st*.18)*(.9+.16*hp),vec3(.62,.6,.58),sm*.8);roughnessFactor=mix(roughnessFactor,.5,sm);
   /* 本物の屋上と同じく、点検用の通路(コンクリート)を数列ごとに空ける */
   float wk=max(step(9.,mod(id.x,10.)),step(.92,fract(q.y)));float dirt=fract(sin(dot(floor(vSW.xz*.7),vec2(7.1,3.7)))*9631.7);
   diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.5,.49,.47)*(.85+.25*dirt),wk);metalnessFactor=mix(metalnessFactor,0.,wk);roughnessFactor=mix(roughnessFactor,.92,wk);}`)};
 const mesh=new T.Mesh(g,m);mesh.receiveShadow=true;solar.g.add(mesh)})();
// 臨海地下鉄: 都の事業計画案(2022年11月)。東京・新銀座・新築地・勝どき・晴海・豊洲市場・有明・東京ビッグサイトの7駅(仮称)、約6.1km。晴海からは環状2号線ぞい
const ST=[['晴海',265,-2425],['豊洲市場',800,-1740],['有明・東京ビッグサイト',1480,-600]];
const MR=[[60,-3700],[72,-3206],[0,-2950],[100,-2700],[200,-2520],[265,-2425],[330,-2330],[590,-1880],[800,-1740],[1000,-1450],[1200,-1100],[1380,-800],[1480,-600],[1500,-560]];
const metro=item({p:1,y:2040,name:'臨海地下鉄',fact:'東京〜有明・東京ビッグサイト 約6.1km・7駅(東京・新銀座・新築地・勝どき・晴海・豊洲市場・有明・東京ビッグサイト、駅名はすべて仮称)。都は2040年までの開業を目指す。地下を走るので地上に線で示した。晴海から先は環状2号線にそう計画で、線と駅の細かい位置は推定',lab:V(700,90,-1850),view:vw(800,0,-1700,-1500,1700,900)});
(()=>{const g=metro.g;const c=new T.CatmullRomCurve3(MR.map(([x,z])=>V(x,0,z)),false,'centripetal');const n=300,P=[];for(let i=0;i<=n;i++){const p=c.getPointAt(i/n);p.y=Math.max(3,groundY(p.x,p.z))+3;P.push(p)}
 const tube=new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(P),n,4,6,false),glow(0x3fe0b0,.55));g.add(tube);
 const dash=new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(P),n,1.6,6,false),glow(0xffffff,.5));g.add(dash);
 // 駅の出入口: 東京の地下鉄でよく見る形(ガラスの上屋の下に下り階段、横にエレベーターの塔、駅名の看板の柱)。寸法は都営・東京メトロの出入口の目安、デザインと色は未発表なので想定
 const mrs=[],SFONT='"Hiragino Sans","Hiragino Kaku Gothic ProN","Noto Sans JP","Yu Gothic",sans-serif',mfM=new T.MeshStandardMaterial({vertexColors:true,metalness:.6,roughness:.4}),lmM=new T.MeshBasicMaterial({color:C('#fff1d6')}),mtk=[];
 for(const[nm,x,z]of ST){const y=groundY(x,z);let bi=0,bd=1e9;MR.forEach(([mx,mz],i)=>{const d=Math.hypot(mx-x,mz-z);if(d<bd){bd=d;bi=i}});const q0=MR[Math.max(0,bi-1)],q1=MR[Math.min(MR.length-1,bi+1)];const ry=Math.atan2(q1[0]-q0[0],q1[1]-q0[1]);
  const e=new T.Group();box(12,.25,6.5,M.conc,0,.12,0,0,e);box(7.6,.06,2.4,M.dark,-.6,.27,.4,0,e);// 床と、下り階段の口
  for(const sx of[-4.45,3.25])box(.08,.9,2.4,M.steel,sx,.75,.4,0,e);// 手すり
  box(.12,2.6,4.6,M.glass,-4.9,1.55,0,0,e);box(.12,2.6,4.6,M.glass,4.3,1.55,0,0,e);box(9.3,2.6,.12,M.glass,-.3,1.55,-2.3,0,e);// ガラスの壁(3方)
  box(10.4,.32,5.6,M.steel,-.3,3.02,.2,0,e);box(9.4,.04,.35,lmM,-.3,2.84,.2,0,e);// 屋根と、裏の照明の帯
  box(2.4,3.8,2.4,M.glass,6.6,1.9,-.4,0,e);box(2.7,.3,2.7,M.steel,6.6,3.95,-.4,0,e);box(2.6,4.2,.08,M.steel,6.6,2.1,.82,0,e);// エレベーターの塔
  /* ガラスの壁の縦の枠(約1.15mごと) */
  {const mp=[];for(let k=0;k<=4;k++){const zz=-2.3+k*1.15;mp.push([new T.BoxGeometry(.07,2.6,.07).translate(-4.9,1.55,zz),'#9aa1a6'],[new T.BoxGeometry(.07,2.6,.07).translate(4.3,1.55,zz),'#9aa1a6'])}
   for(let k=0;k<=8;k++)mp.push([new T.BoxGeometry(.07,2.6,.07).translate(-4.95+k*1.16,1.55,-2.3),'#9aa1a6']);mp.push([new T.BoxGeometry(9.4,.07,.07).translate(-.3,.28,-2.3),'#9aa1a6']);
   e.add(new T.Mesh(mergeC(mp),mfM))}
  /* 駅の看板: 東京の地下鉄と同じく、柱の上に内側から光る白い箱。線の印(丸)と「地下鉄」、駅名(仮称)。印の色は未発表なので想定 */
  box(.22,3.2,.22,M.steel,-6,1.6,2.6,0,e);{const cv=document.createElement('canvas');cv.width=128;cv.height=320;const x2=cv.getContext('2d');
   if(x2){x2.fillStyle='#f3f4f1';x2.fillRect(0,0,128,320);x2.strokeStyle='#1fa982';x2.lineWidth=11;x2.beginPath();x2.arc(64,62,38,0,PI*2);x2.stroke();
    x2.fillStyle='#1c2730';x2.textAlign='center';x2.font='bold 24px '+SFONT;x2.fillText('地下鉄',64,140);const nn=nm.length>4?nm.split('・')[0]:nm;
    x2.font='bold '+(nn.length>3?26:32)+'px '+SFONT;[...nn].forEach((ch,k)=>x2.fillText(ch,64,184+k*(nn.length>3?30:36)))}
   const tx=new T.CanvasTexture(cv);tx.colorSpace=T.SRGBColorSpace;const fm=new T.MeshStandardMaterial({map:tx,emissiveMap:tx,emissive:C('#ffffff'),emissiveIntensity:.55,roughness:.4});
   const sg=new T.Mesh(new T.BoxGeometry(.9,2.25,.3),[M.steel,M.steel,M.steel,M.steel,fm,fm]);sg.position.set(-6,4.3,2.6);e.add(sg)}
  bakeG(e);/* v134: 出入口の部品を材料ごとにまとめて描く(軽くする) */e.position.set(x,y,z);e.rotation.y=ry;g.add(e);
  const r=new T.Mesh(new T.TorusGeometry(22,.7,6,48),glow(0x3fe0b0,.45));r.rotation.x=PI/2;r.position.set(x,y+.6,z);g.add(r);mrs.push(r);
  // 乗り降りの人: 出入口の前と、周りの歩道(陸の上だけ)を行き来する
  const fx=Math.sin(ry),fz=Math.cos(ry),ex=x+fx*5-Math.cos(ry)*.6,ez=z+fz*5+Math.sin(ry)*.6,land=(px,pz)=>{const d=FUT.demH(px/10,pz/10);return d!=null&&isFinite(d)};
  if(land(ex,ez))mtk.push(crowd(g,26,p=>{let px=ex,pz=ez;for(let k=0;k<6;k++){const a=rnd()*PI*2,d=12+rnd()*30;const qx=ex+Math.cos(a)*d,qz=ez+Math.sin(a)*d;if(land(qx,qz)){px=qx;pz=qz;break}}
   const yy=Math.max(y,groundY(px,pz))+.27;return rnd()<.5?[ex,ez,px,pz,yy]:[px,pz,ex,ez,yy]}))}
 metro.extra=[...ST.map(([nm,x,z])=>[nm+'駅(推定)',V(x,groundY(x,z)+30,z)]),['勝どき・新築地・新銀座・東京へ',V(40,60,-2990)]];
 metro.tick=t=>{const nk=U.night.value;/* 昼は地図の線として控えめに、夜はくっきり */tube.material.opacity=.75*(.22+.33*nk);for(const r of mrs)r.material.opacity=.75*(.2+.25*nk);dash.material.opacity=(.3+.25*Math.sin(t*3))*(.5+.5*nk);for(const f of mtk)f(t)}})();
const H2={x:3050,z:3650};H2.y=4.5;
const h2=item({p:1,y:2028,name:'グリーン水素の工場',fact:'都は中央防波堤の外側の埋立地で、太陽光の電気で水から水素をつくる施設(メガワット級)を計画し、2025年6月に東京電力ホールディングスを事業者に選んだ。動き出す時期はまだ発表されていない。海の森公園とは別の場所。2035年には臨海部へ水素をパイプラインで送る目標。施設の形・細かい位置・パイプの道すじは想定',lab:V(H2.x,H2.y+70,H2.z),view:vw(H2.x,0,H2.z,-550,420,-650)});
(()=>{const g=h2.g,pm=new T.MeshStandardMaterial({color:C('#1b2a52'),roughness:.25,metalness:.4});
 /* 太陽光パネルの面: 本物の野立てと同じく、1枚ずつのアルミ枠とセルの線、枚ごとのわずかな色むら */
 pm.customProgramCacheKey=()=>'h2pv';pm.onBeforeCompile=s=>{s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vPW;').replace('#include <project_vertex>','#include <project_vertex>\nvPW=(modelMatrix*instanceMatrix*vec4(transformed,1.)).xyz;');
  s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vPW;').replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
  {vec2 q=vec2(vPW.x/1.13,vPW.z/1.8);vec2 f=abs(fract(q)-.5);float w=max(fwidth(q.x),fwidth(q.y));float fr=mix(smoothstep(.44,.49,max(f.x,f.y)),.2,clamp(w*2.-.3,0.,1.));
   vec2 id=floor(q);float h=fract(sin(dot(id,vec2(12.99,78.23)))*43758.55);float cl=mix(smoothstep(.45,.5,abs(fract(q.y*6.)-.5)),0.,clamp(w*12.-.5,0.,1.));
   diffuseColor.rgb=mix(diffuseColor.rgb*(.9+.18*h)*(1.-cl*.3),vec3(.74,.76,.78),fr);metalnessFactor=mix(metalnessFactor,.8,fr);roughnessFactor=mix(roughnessFactor,.4,fr);}`)};
 /* 敷地の外周のフェンス(高さ約2.4m、3mごとの支柱と金網)。危険物を扱う工場なので敷地を囲む(配置は想像) */
 {const X0=H2.x-212,X1=H2.x+102,Z0=H2.z-72,Z1=H2.z+46,PT=[];for(const[ax,az,bx,bz]of[[X0,Z0,X1,Z0],[X1,Z0,X1,Z1],[X1,Z1,X0,Z1],[X0,Z1,X0,Z0]]){const L=Math.hypot(bx-ax,bz-az),n=Math.ceil(L/3);for(let i=0;i<n;i++)PT.push([ax+(bx-ax)*i/n,az+(bz-az)*i/n])}
  const pst=new T.InstancedMesh(new T.CylinderGeometry(.04,.04,2.4,5).translate(0,1.2,0),new T.MeshStandardMaterial({color:C('#8d9296'),roughness:.5,metalness:.6}),PT.length),Mf=new T.Matrix4();
  PT.forEach(([x,z],i)=>pst.setMatrixAt(i,Mf.makeTranslation(x,H2.y,z)));g.add(pst);
  const nm=new T.MeshStandardMaterial({color:C('#a4a9ad'),roughness:.6,metalness:.5,transparent:true,opacity:.28,side:T.DoubleSide,depthWrite:false});
  for(const[cx,cz,w,r]of[[(X0+X1)/2,Z0,X1-X0,0],[(X0+X1)/2,Z1,X1-X0,0],[X0,(Z0+Z1)/2,Z1-Z0,PI/2],[X1,(Z0+Z1)/2,Z1-Z0,PI/2]]){const p=new T.Mesh(new T.PlaneGeometry(w,2.2),nm);p.position.set(cx,H2.y+1.2,cz);p.rotation.y=r;g.add(p)}}
 const pg=new T.InstancedMesh(BX,pm,12),Mx=new T.Matrix4(),qq=new T.Quaternion().setFromAxisAngle(V(1,0,0),-.32);let k=0;
 for(let a=0;a<2;a++)for(let i=0;i<6;i++)pg.setMatrixAt(k++,Mx.compose(V(H2.x-150+a*115,H2.y+1.6,H2.z-60+i*14),qq,V(105,.4,8)));
 pg.castShadow=true;g.add(pg);
 box(48,9,18,M.white,H2.x+70,H2.y+4.5,H2.z-30,0,g);box(48.5,.6,18.5,M.steel,H2.x+70,H2.y+9.2,H2.z-30,0,g);
 {const m6=new T.MeshStandardMaterial({color:C('#e9edf0'),roughness:.5});for(let i=0;i<6;i++)box(12,3,2.6,m6,H2.x+52+i*7,H2.y+1.5,H2.z-8,PI/2,g);}
 // 水素の貯蔵タンク: 両端が丸い横置きの円筒を、2つの鞍の台で受ける。上に安全弁の細い管
 const tg=mergeC([[new T.CylinderGeometry(2.2,2.2,14,20).rotateZ(PI/2),'#f1f2f0'],[new T.SphereGeometry(2.2,20,12).scale(.45,1,1).translate(7,0,0),'#f1f2f0'],[new T.SphereGeometry(2.2,20,12).scale(.45,1,1).translate(-7,0,0),'#f1f2f0'],
  [new T.BoxGeometry(.8,1.6,4).translate(-4.5,-1.9,0),'#8e969d'],[new T.BoxGeometry(.8,1.6,4).translate(4.5,-1.9,0),'#8e969d'],[new T.CylinderGeometry(.08,.08,1.4,6).translate(0,2.8,0),'#c9ccce'],[new T.BoxGeometry(14,.12,.12).translate(0,-.4,2.25),'#2f6fb0']]);
 const tkm=new T.MeshStandardMaterial({vertexColors:true,roughness:.45,metalness:.2});
 for(let i=0;i<4;i++){const t=new T.Mesh(tg,tkm);t.position.set(H2.x+70,H2.y+3,H2.z+18+i*6);t.castShadow=true;g.add(t)}
 /* 水素を運ぶトレーラー: 本物の高圧水素トレーラーと同じく、白いトラクターが引く台車に、細長いボンベ(長さ約11m)を束ねて鉄の枠で積む。タンクのそばに1台止まっている(配置は想像) */
 {const L=[[new T.BoxGeometry(2.4,2.9,2.3).translate(1.15,1.95,0),'#f3f4f2'],[new T.BoxGeometry(.08,1.1,2.1).translate(2.36,2.55,0),'#26313a'],[new T.BoxGeometry(.6,.4,2.3).translate(2.2,.7,0),'#3a3f44'],
   [new T.BoxGeometry(13.6,.35,1.1).translate(-6.2,1.05,0),'#2b2e31'],[new T.BoxGeometry(11.6,2.5,.12).translate(-7,2.6,1.2),'#9aa1a6'],[new T.BoxGeometry(11.6,2.5,.12).translate(-7,2.6,-1.2),'#9aa1a6'],
   [new T.BoxGeometry(.25,2.7,2.5).translate(-1.2,2.6,0),'#9aa1a6'],[new T.BoxGeometry(.6,2.7,2.5).translate(-12.9,2.6,0),'#7d858b']];
  for(let a=0;a<4;a++)for(let b=0;b<4;b++)L.push([new T.CylinderGeometry(.27,.27,11,10).rotateZ(PI/2).translate(-7,1.6+a*.6,-.9+b*.6),'#e3e5e2']);
  for(const[x,z]of[[1.6,1.05],[1.6,-1.05],[-.4,1.05],[-.4,-1.05],[-9.6,1.05],[-9.6,-1.05],[-10.9,1.05],[-10.9,-1.05],[-12.2,1.05],[-12.2,-1.05]])L.push([new T.CylinderGeometry(.5,.5,.3,12).rotateX(PI/2).translate(x,.5,z),'#1c1d1f']);
  const tr=new T.Mesh(mergeC(L),new T.MeshStandardMaterial({vertexColors:true,roughness:.45,metalness:.35}));tr.position.set(H2.x+40,H2.y,H2.z+30);tr.castShadow=true;g.add(tr)}
 // 建物の細部: 上の換気ガラリの帯、正面のシャッター3つ、屋上の室外機
 box(48.3,1.4,18.3,new T.MeshStandardMaterial({color:C('#c4cace'),roughness:.6}),H2.x+70,H2.y+7.2,H2.z-30,0,g);
 {const m3=new T.MeshStandardMaterial({color:C('#9aa3ab'),roughness:.5,metalness:.3});for(let i=0;i<3;i++)box(4.6,5.2,.2,m3,H2.x+52+i*14,H2.y+2.6,H2.z-39.05,0,g);}
 for(let i=0;i<5;i++)box(3.2,1.6,2.4,M.steel,H2.x+54+i*8,H2.y+10.3,H2.z-26,0,g);
 // 水を分ける装置のコンテナの上に冷却ファン、コンテナとタンクのあいだに配管の棚
 {const m7=new T.MeshStandardMaterial({color:C('#5c656d'),roughness:.6});for(let i=0;i<6;i++)box(2.2,.6,2,m7,H2.x+52+i*7,H2.y+3.3,H2.z-8,0,g);}
 for(const x of[44,56,68,80,92])box(.3,4.6,.3,M.steel,H2.x+x,H2.y+2.3,H2.z+4,0,g);
 box(50,.25,1.6,M.steel,H2.x+68,H2.y+4.6,H2.z+4,0,g);
 for(const[dz,c]of[[-.4,'#d7d9da'],[.4,'#2f6fb0']]){const p=new T.Mesh(new T.CylinderGeometry(.18,.18,50,8).rotateZ(PI/2),new T.MeshStandardMaterial({color:C(c),roughness:.4,metalness:.4}));p.position.set(H2.x+68,H2.y+5,H2.z+4+dz);g.add(p)}
 const pipe=[];for(const p of[[H2.x+70,H2.z-40],[2900,2950],[2600,1900],[2200,900],[1700,200],[1400,-100]])pipe.push(V(p[0],Math.max(3,groundY(p[0],p[1]))+2,p[1]));
 /* パイプの道すじは地図の線として: 地下鉄の線と同じく、昼は控えめ、夜はくっきり */
 const pp=new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pipe),120,2.5,6,false),glow(0x7fd0ff,.5));g.add(pp);
 bakeG(g,pp);/* v134: 工場の部品を材料ごとにまとめて描く */
 const tk0=h2.tick;h2.tick=t=>{if(tk0)tk0(t);pp.material.opacity=.75*(.18+.32*U.night.value)}})();
// 泳げる海: お台場海浜公園の砂浜の前に、浮きのロープで囲った遊泳区域。泳ぐ人・浮き輪、砂浜にパラソル・タオル・監視台
const SWS=(()=>{const land=(x,z)=>{const d=FUT.demH(x/10,z/10);return d!=null&&isFinite(d)},S=[];
 for(let z=-305;z<=-135;z+=5){let x=-80;while(x<240&&!land(x,z))x+=1;S.push([x<240?x:null,z])}
 const ok=S.filter(p=>p[0]!=null);if(ok.length<10)return null;
 for(let i=0;i<S.length;i++)if(S[i][0]==null){const n=ok.reduce((a,b)=>Math.abs(b[1]-S[i][1])<Math.abs(a[1]-S[i][1])?b:a);S[i][0]=n[0]}
 for(let k=0;k<2;k++)for(let i=1;i<S.length-1;i++)S[i][0]=(S[i-1][0]+S[i][0]*2+S[i+1][0])/4;return S})();
const SW=SWS?{x:SWS[(SWS.length/2)|0][0]-35,z:-220}:{x:-110,z:-245};
const swim=item({p:1,y:2050,name:'泳げる海',fact:'eSGは2050年に「泳げる水辺」を掲げる。お台場海浜公園では港区が夏に海水浴の催し「お台場プラージュ」を開き、遊泳区域にはエイなどを防ぐネットを張っている。ここでは砂浜の前を浮きのロープで囲った。区域の広さ・形は発表がないので想定',lab:V(SW.x,40,SW.z),view:vw(SW.x,0,SW.z,-300,200,-120)});
(()=>{if(!SWS)return;const g=swim.g,WY=-.2,N=SWS.length,o=new T.Object3D();
 // 浮きのロープ: 両端は砂浜の杭。区域は岸から最大約60m
 const F=SWS.map(([x,z],i)=>{const u=i/(N-1);return V(x+2-60*Math.pow(Math.sin(PI*u),.4),WY+.12,z)});
 F[0].x=SWS[0][0]+3;F[N-1].x=SWS[N-1][0]+3;const fc=new T.CatmullRomCurve3(F),L=fc.getLength();
 g.add(new T.Mesh(new T.TubeGeometry(fc,160,.03,4,false),new T.MeshStandardMaterial({color:C('#d8d2b8'),roughness:.8})));
 const nf=Math.floor(L/1.2),fl=new T.InstancedMesh(new T.CapsuleGeometry(.13,.3,2,8).rotateX(PI/2),new T.MeshStandardMaterial({color:C('#ffffff'),roughness:.5}),nf);
 const FO=[],cO=C('#ef6a1e'),cW=C('#efeee8');
 for(let i=0;i<nf;i++){const u=(i+.5)/nf,p=fc.getPointAt(u),d=fc.getTangentAt(u);if(groundY(p.x,p.z)>1.2&&FUT.demH(p.x/10,p.z/10)!=null)p.y=-50;FO.push([p,Math.atan2(d.x,d.z)]);fl.setColorAt(i,(i>>2)&1?cW:cO)}
 g.add(fl);const nb=Math.floor(L/22),bu=new T.InstancedMesh(new T.SphereGeometry(.42,12,8),new T.MeshStandardMaterial({color:C('#f2b21c'),roughness:.45}),nb),BO=[];
 for(let i=0;i<nb;i++){const p=fc.getPointAt((i+.5)/nb);BO.push(p)}g.add(bu);
 for(const k of[0,N-1]){const s=new T.Mesh(new T.CylinderGeometry(.06,.06,1.2,6),M.white);s.position.set(F[k].x,groundY(F[k].x,F[k].z)+.6,F[k].z);g.add(s)}
 // 区域の中の点(岸から2〜55m)
 const inA=()=>{const i=1+Math.floor(rnd()*(N-2)),u=i/(N-1),w=.08+rnd()*.84,sx=SWS[i][0];return [sx-2-(58*Math.pow(Math.sin(PI*u),.4)-2)*w,SWS[i][1]+rr(-2.5,2.5)]};
 // 泳ぐ人: 頭・水泳帽(色は人ごと)・水面すれすれの肩。まわりに小さな波の輪。1割は浮き輪
 const sg=mergeC([[new T.SphereGeometry(.11,10,8).translate(0,.06,0),'#c9a184'],[new T.SphereGeometry(.118,10,6,0,PI*2,0,PI*.42).translate(0,.068,0),'#ffffff'],
  [new T.CapsuleGeometry(.1,.26,2,6).rotateZ(PI/2).scale(1,1,.7).translate(0,-.13,0),'#c9a184']]);
 const sm2=new T.MeshStandardMaterial({roughness:.7,vertexColors:true});sm2.customProgramCacheKey=()=>'crowd';
 sm2.onBeforeCompile=s=>{s.vertexShader=s.vertexShader.replace('#include <color_vertex>','#include <color_vertex>\n#if defined(USE_INSTANCING_COLOR)&&defined(USE_COLOR)\nvColor.xyz=color.xyz*mix(vec3(1.),instanceColor.xyz,step(.99,color.r*color.g*color.b));\n#endif')};
 const NS=MOB?60:90,sw=new T.InstancedMesh(sg,sm2,NS),rp=new T.InstancedMesh(new T.RingGeometry(.26,.36,18).rotateX(-PI/2),new T.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:.14,depthWrite:false}),NS);
 const NR=Math.round(NS*.1),tb=new T.InstancedMesh(new T.TorusGeometry(.36,.11,8,18).rotateX(PI/2),new T.MeshStandardMaterial({color:C('#ffffff'),roughness:.4}),NR);
 const CAP=['#f4f4f2','#1c2a44','#d8342c','#f2c21c','#2f7fd0','#1d1d22','#e86aa0'].map(C),TUB=['#ff5a3c','#2fa0e6','#f6d21e','#ffffff','#3cc47a'].map(C),SP=[];
 for(let i=0;i<NS;i++){const [x,z]=inA();SP.push({x,z,a:rnd()*PI*2,r:.3+rnd()*1.2,s:.05+rnd()*.12,h:rnd()*PI*2,ry:rnd()*PI*2});sw.setColorAt(i,CAP[(rnd()*CAP.length)|0])}
 for(let i=0;i<NR;i++)tb.setColorAt(i,TUB[i%TUB.length]);g.add(sw,rp,tb);
 // 砂浜: 水ぎわから4〜24m陸側に、パラソル・タオル・監視台。歩く人
 const sand=w=>{const i=Math.floor(rnd()*N),[sx,z]=SWS[i];const x=sx+4+w*20;return [x,z+rr(-2.5,2.5)]};
 const NU=MOB?20:30,pc=new T.InstancedMesh(new T.ConeGeometry(1.15,.42,8,1,true).translate(0,2.15,0),new T.MeshStandardMaterial({color:C('#ffffff'),roughness:.8,side:T.DoubleSide}),NU),
  pp=new T.InstancedMesh(new T.CylinderGeometry(.025,.025,2.2,5).translate(0,1.1,0),M.white,NU),tw=new T.InstancedMesh(new T.BoxGeometry(.9,.03,1.8),new T.MeshStandardMaterial({color:C('#ffffff'),roughness:.95}),NU*2);
 const UC=['#f3efe6','#1f3a5f','#2c8c8a','#e7b43a','#c8503c','#f3efe6','#55647a'].map(C),TC=['#e9e4d8','#3f72b8','#d9584a','#f0c95a','#6fb7a8','#ffffff','#2d2f38'].map(C);
 for(let i=0;i<NU;i++){const [x,z]=sand(rnd()*.8),y=groundY(x,z);o.position.set(x,y,z);o.rotation.set((rnd()-.5)*.15,0,(rnd()-.5)*.15);o.updateMatrix();pc.setMatrixAt(i,o.matrix);pp.setMatrixAt(i,o.matrix);pc.setColorAt(i,UC[(rnd()*UC.length)|0]);
  for(let k=0;k<2;k++){o.position.set(x+rr(-1.4,1.4),y+.02,z+rr(-1.2,1.2));o.rotation.set(0,rnd()*PI,0);o.updateMatrix();tw.setMatrixAt(i*2+k,o.matrix);tw.setColorAt(i*2+k,TC[(rnd()*TC.length)|0])}}
 g.add(pc,pp,tw);
 // 監視台: 白い4本脚の高い椅子(座面約2m)、日よけ、旗の竿に赤と黄の旗
 const lg=mergeC([...[[-.5,-.5],[.5,-.5],[-.5,.5],[.5,.5]].map(([a,b])=>[new T.BoxGeometry(.08,2,.08).translate(a*.9,1,b*.9),'#f2f2ee']),[new T.BoxGeometry(1,.08,1).translate(0,2,0),'#f2f2ee'],
  [new T.BoxGeometry(.9,.7,.06).translate(0,2.4,-.45),'#f2f2ee'],[new T.BoxGeometry(.08,.08,1).rotateX(.9).translate(-.42,1,.6),'#f2f2ee'],[new T.BoxGeometry(.08,.08,1).rotateX(.9).translate(.42,1,.6),'#f2f2ee'],
  [new T.CylinderGeometry(.025,.025,1.6,5).translate(0,3,-.3),'#dddddd'],[new T.ConeGeometry(.9,.35,8).translate(0,3.9,-.3),'#d8342c'],
  [new T.CylinderGeometry(.03,.03,4.2,5).translate(.9,2.1,.6),'#dddddd'],[new T.BoxGeometry(.03,.35,.6).translate(.9,3.9,.9),'#d8342c'],[new T.BoxGeometry(.03,.35,.6).translate(.9,3.55,.9),'#f2c21c']]);
 const lgm=new T.MeshStandardMaterial({roughness:.6,vertexColors:true});
 for(const u of[.3,.72]){const i=Math.round(u*(N-1)),x=SWS[i][0]+6,z=SWS[i][1],m=new T.Mesh(lg,lgm);m.position.set(x,groundY(x,z),z);m.rotation.y=-PI/2;m.castShadow=true;g.add(m)}
 const ctk=crowd(g,MOB?30:50,()=>{const [ax,az]=sand(rnd()),[bx,bz]=sand(rnd());return [ax,az,bx,bz,Math.max(groundY(ax,az),groundY(bx,bz))+.05]});
 let fr=0;swim.tick=t=>{ctk(t);/* 本物の海水浴場と同じく、泳げるのは昼だけ。夜は泳ぐ人・浮き輪・パラソル・タオルを片づける(浮きのロープと監視台は残す) */
  const day=U.night.value<.5;sw.visible=rp.visible=tb.visible=pc.visible=pp.visible=tw.visible=day;if(MOB&&(fr++&1))return;
  for(let i=0;i<FO.length;i++){const [p,a]=FO[i];o.position.set(p.x,p.y+.03*Math.sin(t*1.3+i*.45),p.z);o.rotation.set(0,a,.08*Math.sin(t*1.1+i*.3));o.updateMatrix();fl.setMatrixAt(i,o.matrix)}fl.instanceMatrix.needsUpdate=true;
  for(let i=0;i<BO.length;i++){const p=BO[i];o.position.set(p.x,WY+.18+.06*Math.sin(t*1.2+i),p.z);o.rotation.set(0,0,0);o.updateMatrix();bu.setMatrixAt(i,o.matrix)}bu.instanceMatrix.needsUpdate=true;
  if(day)for(let i=0;i<NS;i++){const s=SP[i],a=s.a+t*s.s,x=s.x+Math.cos(a)*s.r,z=s.z+Math.sin(a)*s.r,y=WY+.03*Math.sin(t*1.6+s.h);
   o.position.set(x,y,z);o.rotation.set(0,s.ry+Math.sin(t*.3+s.h)*.6,0);o.updateMatrix();sw.setMatrixAt(i,o.matrix);
   o.position.y=WY+.01;o.scale.setScalar(1+.35*((t*.5+s.h)%1));o.rotation.set(0,0,0);o.updateMatrix();rp.setMatrixAt(i,o.matrix);o.scale.setScalar(1);
   if(i<NR){o.position.set(x,y+.05,z);o.updateMatrix();tb.setMatrixAt(i,o.matrix)}}
  sw.instanceMatrix.needsUpdate=rp.instanceMatrix.needsUpdate=tb.instanceMatrix.needsUpdate=true}})();

/* ② 想像のSF都市(年も中身も想像) */
const lroad=item({p:2,y:2055,name:'光の道',fact:'夜、ゆりかもめの高架の両側の縁に細い光の線が灯り、街をつないで走る(想像)。昼は見えない',lab:yCurve.getPointAt(.62).clone().add(V(0,40,0)),view:vw(600,30,300,-700,350,700)});
(()=>{/* 宙に浮く管はやめて、本物の高架のライトアップと同じく、ゆりかもめの高架の両側の縁(桁の外側)にそって細い光の線。昼は見えず、夜だけ灯る */
 const n=900,tg=V(0,0,0);for(const sd of[-4.6,4.6]){const P=[];for(let i=0;i<=n;i++){const u=i/n,p=yCurve.getPointAt(u);yCurve.getTangentAt(u,tg);const l=Math.hypot(tg.x,tg.z)||1;P.push(V(p.x+tg.z/l*sd,p.y-.9,p.z-tg.x/l*sd))}
  const c=new T.CatmullRomCurve3(P),l1=new T.Mesh(new T.TubeGeometry(c,n,.14,4,false),glow(0x8fe0ff,.85)),l2=new T.Mesh(new T.TubeGeometry(c,n,.7,4,false),glow(0x62d8ff,.12));lroad.g.add(l1,l2);NIGHT.push([l1,.85*.75],[l2,.12*.75])}})();
// v96: 輪の都市と合体させて、有明の南東、防波堤の内側の角へ(中防北水路・北の水路のブイの列・中央防波堤の岸壁の前をよけた位置、航空写真と東京都港湾局の東側水域の資料で確かめた。位置は推定)
const FD={x:3400,z:770};
/* v116: 水ぎわの白い泡。本物の岸壁や浮き桟橋のまわりと同じく、水に接するところに細い泡の筋と、とぎれとぎれの白い波立ちがゆっくり寄せては引く。
   夜は街の灯りが当たる分だけ淡く見える。遠くでは細かい模様をならして、ちらつかないようにする */
function foamRing(g,x,z,rc,w,dir,a0,al){const r0=dir>0?rc:rc-w,r1=dir>0?rc+w:rc;const seg=Math.min(360,Math.max(48,Math.round((al||PI*2)*rc/4)));
 const ge=new T.RingGeometry(r0,r1,seg,2,a0||0,al||PI*2).rotateX(PI/2);
 const m=new T.MeshBasicMaterial({color:0xffffff,transparent:true,depthWrite:false,side:T.DoubleSide});m.customProgramCacheKey=()=>'foam';
 m.onBeforeCompile=s=>{s.uniforms.uT=U.time;s.uniforms.uNight=U.night;s.uniforms.uRW={value:new T.Vector3(rc,w,dir)};
  s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec2 vFo;').replace('#include <begin_vertex>','#include <begin_vertex>\nvFo=vec2(length(position.xz),atan(position.z,position.x));');
  s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec2 vFo;uniform float uT,uNight;uniform vec3 uRW;float fh(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}float fn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(fh(i),fh(i+vec2(1,0)),f.x),mix(fh(i+vec2(0,1)),fh(i+1.),f.x),f.y);}')
  .replace('#include <color_fragment>',`#include <color_fragment>
  {float sA=vFo.y*uRW.x;float sw=(vFo.x-uRW.x)*uRW.z/uRW.y;sw-=.18*(.5+.5*sin(uT*.7+sA*.045))*smoothstep(0.,.3,sw);
   float n=fn(vec2(sA*.32+uT*.15,sw*3.-uT*.25))*.65+fn(vec2(sA*1.1-uT*.2,sw*7.))*.35;
   float edge=(1.-smoothstep(0.,.12,sw))*(.55+.45*n);float brk=pow(max(0.,1.-sw),1.6)*smoothstep(.42,.72,n);
   float a=clamp(max(edge*.7,brk*.55),0.,1.)*step(0.,sw)*step(sw,1.);
   float aa=clamp(max(fwidth(sw),fwidth(sA*.32))*2.-.3,0.,1.);a=mix(a,.12*(1.-step(1.,sw)),aa);
   diffuseColor.rgb=vec3(.9,.95,.97)*mix(1.,.22,uNight);diffuseColor.a*=a;}`)};
 const mh=new T.Mesh(ge,m);mh.position.set(x,.06,z);mh.renderOrder=2;g.add(mh);return mh}
const fdome=item({p:2,y:2060,name:'海上都市',fact:'有明の南東の海に浮かぶ、2つで1つの街(想像。船の通り道とふ頭の前をよけた位置で、場所は推定)。まん中は直径約410mの浮かぶ街で、細い骨組みのガラスのドームの中は遊園地(観覧車・ジェットコースター・メリーゴーラウンドなど)。上空を全長約250mのホログラムのくじらが泳ぐ。そのまわりを直径約780mの輪の街がぐるりと囲み、外側は段々の庭のテラス、内側の壁はひと続きの画面で映像作品が動く。輪の南が切れて船の出入口になり、有明とはガラスのチューブの橋で結ぶ。夜はドームの中と輪の段が暖かく灯る',lab:V(FD.x,205,FD.z),view:vw(FD.x,40,FD.z,-420,300,780)});
(()=>{const g=fdome.g,X=FD.x,Z=FD.z,RL=178,WL=3.6,AC=.6;
 const cd=(x,z)=>{const r=Math.hypot(x,z),a=Math.atan2(z,x);return Math.min(Math.abs(r-122),Math.abs(r*Math.sin(a-AC)))};// 水路までの距離(丸い水路と、まっすぐ横切る水路)
 const hgt=(x,z)=>{const r=Math.hypot(x,z),a=Math.atan2(z,x);let h=4.4+15*Math.exp(-Math.pow(r/90,2))+3.2*Math.sin(a*3+r*.035)*Math.min(1,r/60)*(1-ss2(140,175,r));
  /* v176: 乗り物の広場のまわりは平らにならす(前は丘の斜面に台座が半分埋まり、反対側は2m以上の段になっていて歩けなかった) */
  for(const q of PZ){const d=Math.hypot(x-q[0],z-q[1]);if(d<q[2]+9)h+=(q[3]-h)*(1-ss2(q[2]+1,q[2]+9,d))}
  return WL-1.2+(h-WL+1.2)*ss2(4,10,cd(x,z))};
 const PZ=[],XP=fdome.pk={};for(const[u,v,R]of[[0,56,19],[0,-60,17],[70,25,12],[-70,-25,9],[-60,30,11]]){const x=u*Math.cos(AC)-v*Math.sin(AC),z=u*Math.sin(AC)+v*Math.cos(AC);PZ.push([x,z,R,hgt(x,z)])}
 function ss2(a,b,x){const t=Math.min(1,Math.max(0,(x-a)/(b-a)));return t*t*(3-2*t)}
 // 地面: 丘と水路を1枚の面で。水ぎわは砂の色
 /* 芝・林の濃い緑・土の色を、なめらかな模様でまだらに(規則的な縞にしない) */
 const hJ=(x,y)=>{const v=Math.sin(x*127.1+y*311.7)*43758.5453;return v-Math.floor(v)},vnJ=(x,y)=>{const i=Math.floor(x),j=Math.floor(y);let fx=x-i,fy=y-j;fx=fx*fx*(3-2*fx);fy=fy*fy*(3-2*fy);
  const a=hJ(i,j),b=hJ(i+1,j),c=hJ(i,j+1),d=hJ(i+1,j+1);return a+(b-a)*fx+(c-a)*fy+(a-b-c+d)*fx*fy};
 const NR=44,NA=120,pos=[],col=[],idx=[],cG=[C('#6e9a4e'),C('#5d8a45'),C('#3f6b38')],cS=C('#d9ccaa'),cD=C('#7a6a4c');const cc=new T.Color();
 for(let i=0;i<=NR;i++)for(let j=0;j<=NA;j++){const r=RL*i/NR,a=j/NA*PI*2,x=Math.cos(a)*r,z=Math.sin(a)*r,h=hgt(x,z);pos.push(X+x,h,Z+z);
  {const n=vnJ(x*.05,z*.05)*.65+vnJ(x*.19,z*.19)*.35;cc.copy(cG[1]).lerp(cG[2],ss2(.45,.7,n)).lerp(cG[0],ss2(.55,.3,n)*.6).lerp(cD,ss2(.22,.12,n)*.5)}cc.lerp(cS,1-ss2(WL-.2,WL+.9,h));col.push(cc.r,cc.g,cc.b)}
 for(let i=0;i<NR;i++)for(let j=0;j<NA;j++){const q=i*(NA+1)+j;idx.push(q,q+1,q+NA+1,q+1,q+NA+2,q+NA+1)}
 const GH=new Float32Array((NR+1)*(NA+1));for(let i=0;i<GH.length;i++)GH[i]=pos[i*3+1];
 const gy=(x,z)=>{const fi=Math.min(NR-.001,Math.hypot(x,z)/RL*NR);let a=Math.atan2(z,x);if(a<0)a+=PI*2;const fj=Math.min(NA-.001,a/(PI*2)*NA),i=fi|0,j=fj|0,u=fi-i,v=fj-j,q=i*(NA+1)+j,a0=GH[q],b=GH[q+NA+1],c=GH[q+1],d=GH[q+NA+2];return u+v<1?a0+u*(b-a0)+v*(c-a0):d+(1-u)*(c-d)+(1-v)*(b-d)};
 /* v176: 園内の道。屋台の前の道(水路の両側と丸い道)、乗り物への道、自動運転車の道(中心から99m、幅約5m) */
 const LR=99,onP=(x,z)=>{const r=Math.hypot(x,z),pu=x*Math.cos(AC)+z*Math.sin(AC),pv=-x*Math.sin(AC)+z*Math.cos(AC);if(cd(x,z)<9.5)return true;
  return Math.abs(r-LR)<2.6||Math.abs(r-107)<4||(r<107&&Math.abs(Math.abs(pv)-18.2)<4.1)||(Math.abs(pu)<2.6&&pv<40&&pv>-58)||((Math.abs(pu-60)<1.9||Math.abs(pu+75)<1.9)&&Math.abs(pv)<18)||PZ.some(q=>Math.hypot(x-q[0],z-q[1])<q[2]+.6)};
 const tg=new T.BufferGeometry();tg.setAttribute('position',new T.Float32BufferAttribute(pos,3));tg.setAttribute('color',new T.Float32BufferAttribute(col,3));tg.setIndex(idx);tg.computeVertexNormals();
 const land=new T.Mesh(tg,new T.MeshStandardMaterial({vertexColors:true,roughness:.95,side:T.DoubleSide}));land.receiveShadow=true;g.add(land);
 /* v149: 夜の遊園地の地面: 本物の夜の遊園地と同じく、水路ぞいの道と丸い道に街灯の暖かい光だまり(約8mごと)、乗り物のまわりもほんのり明るい */
 {const lmM=land.material;lmM.customProgramCacheKey=()=>'fdland';lmM.onBeforeCompile=s=>{s.uniforms.uNight=U.night;
  s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec2 vLq;').replace('#include <begin_vertex>',`#include <begin_vertex>\nvLq=position.xz-vec2(${X.toFixed(1)},${Z.toFixed(1)});`);
  s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec2 vLq;uniform float uNight;float lh(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}float ln(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(lh(i),lh(i+vec2(1,0)),f.x),mix(lh(i+vec2(0,1)),lh(i+1.),f.x),f.y);}').replace('#include <color_fragment>',`#include <color_fragment>
  {/* v176: 石だたみの道と、自動運転車の道、芝の細かいむら。遠くでは細かい模様を消してちらつかせない */
   float r=length(vLq),pu=vLq.x*${Math.cos(AC).toFixed(4)}+vLq.y*${Math.sin(AC).toFixed(4)},pv=-vLq.x*${Math.sin(AC).toFixed(4)}+vLq.y*${Math.cos(AC).toFixed(4)};
   float d=max(abs(abs(pv)-18.2)-4.,r-107.);d=min(d,abs(r-107.)-3.9);d=min(d,max(abs(pu)-2.5,abs(pv+9.)-49.));d=min(d,max(min(abs(pu-60.),abs(pu+75.))-1.8,abs(pv)-18.));
   for(int i=0;i<3;i++){float a=1.7*float(i+1),c=cos(a),s=sin(a);d=min(d,max(abs(vLq.y*c-vLq.x*s)-1.7,abs(vLq.x*c+vLq.y*s-126.)-19.));}
   float cdw=min(abs(r-122.),abs(pv)),w=max(fwidth(r),.02),fx=max(fwidth(vLq.x),fwidth(vLq.y));float bk=smoothstep(8.6,9.4,cdw);
   float nr=1.-smoothstep(.06,.25,fx);float g=ln(vLq*7.)*.5+ln(vLq*23.)*.5;diffuseColor.rgb*=1.+(g-.5)*.55*nr+(ln(vLq*.9)-.5)*.22;
   vec2 q=vec2(pu,pv)/vec2(.6,.3);q.x+=.5*mod(floor(q.y),2.);vec2 f=abs(fract(q)-.5);vec2 aw=fwidth(q);float jt=max(smoothstep(.5-.03-aw.x,.5,f.x),smoothstep(.5-.05-aw.y,.5,f.y))*nr;
   vec3 pc=vec3(.56,.49,.385)*(1.+(lh(floor(q))-.5)*.22*nr+(ln(vLq*.6)-.5)*.14)*(1.-.32*jt);
   float pm=(1.-smoothstep(-w,w,d))*bk;diffuseColor.rgb=mix(diffuseColor.rgb,pc,pm);
   float ed=(1.-smoothstep(.0,w+.02,abs(d+.12)-.12))*bk;diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.62,.6,.55),ed*.7);
   float dl=abs(r-99.)-2.4;vec3 lc=vec3(.17,.18,.19)*(1.+(ln(vLq*31.)-.5)*.35*nr);lc=mix(lc,vec3(.8),1.-smoothstep(.05,.05+w,abs(dl+.25)));
   diffuseColor.rgb=mix(diffuseColor.rgb,lc,(1.-smoothstep(-w,w,dl))*bk);}`).replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
  {float r=length(vLq),pv=abs(vLq.x*${(-Math.sin(AC)).toFixed(4)}+vLq.y*${Math.cos(AC).toFixed(4)}),pu=vLq.x*${Math.cos(AC).toFixed(4)}+vLq.y*${Math.sin(AC).toFixed(4)};
   float pth=exp(-pow((pv-17.)/4.5,2.))*step(r,106.)*(.55+.45*cos(pu*.785))+exp(-pow((r-106.)/4.,2.))*(.55+.45*cos(atan(vLq.y,vLq.x)*80.));
   float glo=.25*exp(-r/120.);totalEmissiveRadiance+=vec3(1.,.66,.36)*uNight*(pth*.32+glo*.12);}`)}}
 const wat=new T.Mesh(new T.CircleGeometry(RL,96).rotateX(-PI/2),new T.MeshStandardMaterial({color:C('#2f7484'),roughness:.08,metalness:.35}));wat.position.set(X,WL,Z);g.add(wat);
 // 縁: 砂浜が海へ下りる。その下に白い浮き(輪の形)
 const bch=new T.Mesh(new T.CylinderGeometry(RL+1,RL+30,WL+1.6,120,1,true),new T.MeshStandardMaterial({color:C('#ddd0ae'),roughness:.95,side:T.DoubleSide}));bch.position.set(X,(WL+1.6)/2-1.4,Z);g.add(bch);
 const flo=new T.Mesh(new T.TorusGeometry(RL+30,3.2,10,120).rotateX(PI/2),new T.MeshStandardMaterial({color:C('#eef1f2'),roughness:.4}));flo.scale.y=.6;flo.position.set(X,-.6,Z);g.add(flo);
 foamRing(g,X,Z,RL+33.1,2.6,1);// v116: 浮きのまわりの水ぎわの泡
 /* v101: 家のかわりに遊園地(想像)。水路でわけた4つの島に、観覧車・ジェットコースター・メリーゴーラウンド・空中ブランコ。水路ぞいの道に屋台と電球の飾り。夜は乗り物が灯る */
 const lr=(s=>()=>(s=s*16807%2147483647)/2147483647)(20601),lrr=(a,b)=>a+(b-a)*lr();
 const DX=Math.cos(AC),DZ=Math.sin(AC),NX=-DZ,NZ=DX,at=(u,v)=>[u*DX+v*NX,u*DZ+v*NZ];// u=まっすぐな水路ぞい、v=水路から横へ
 const Mx=new T.Matrix4(),Q=new T.Quaternion(),E=new T.Euler(),P=V(0,0,0),S=V(1,1,1),spots=[],RD=[],PK=[];
 const pw=new T.MeshStandardMaterial({color:C('#f3f4f1'),roughness:.38,metalness:.35}),pv=new T.MeshStandardMaterial({color:C('#d6cfbf'),roughness:.92});
 pv.customProgramCacheKey=()=>'fdplaza';pv.onBeforeCompile=s=>{s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec2 vPz;').replace('#include <begin_vertex>','#include <begin_vertex>\nvPz=position.xz;');
  s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec2 vPz;float ph(vec2 p){return fract(sin(dot(p,vec2(12.9,78.2)))*4375.5);}').replace('#include <color_fragment>',`#include <color_fragment>
  {vec2 q=mat2(.825,-.565,.565,.825)*vPz/.8;vec2 f=abs(fract(q)-.5),aw=fwidth(q);float nr=1.-smoothstep(.06,.25,max(aw.x,aw.y));float j=max(smoothstep(.47-aw.x,.5,f.x),smoothstep(.47-aw.y,.5,f.y));diffuseColor.rgb*=(1.+(ph(floor(q))-.5)*.16*nr)*(1.-.3*j*nr);}`)};
 const cMat=()=>{const m=new T.MeshStandardMaterial({roughness:.6,metalness:.1,vertexColors:true});m.customProgramCacheKey=()=>'crowd';
  m.onBeforeCompile=s=>{s.vertexShader=s.vertexShader.replace('#include <color_vertex>','#include <color_vertex>\n#if defined(USE_INSTANCING_COLOR)&&defined(USE_COLOR)\nvColor.xyz=color.xyz*mix(vec3(1.),instanceColor.xyz,step(.99,color.r*color.g*color.b));\n#endif')};return m};
 const PAL=['#e2574c','#f0b445','#36a39c','#4a78c2','#e98aa8','#8cbf62','#f08a3c'].map(c=>C(c));
 const beam=(p,q,r,s)=>{const d=q.clone().sub(p),L=d.length(),c=new T.CylinderGeometry(r,r,L,s||5,1);c.translate(0,L/2,0);c.applyQuaternion(new T.Quaternion().setFromUnitVectors(V(0,1,0),d.multiplyScalar(1/L)));return c.translate(p.x,p.y,p.z)};
 const bulbs=(pts,col,size,o)=>{const bg=new T.BufferGeometry();bg.setAttribute('position',new T.Float32BufferAttribute(pts,3));
  const p=new T.Points(bg,new T.PointsMaterial({color:col,size,map:dotTex,transparent:true,opacity:0,depthWrite:false,blending:T.AdditiveBlending,sizeAttenuation:true,fog:false}));NIGHT.push([p,o||.9]);return p};
 // 乗り物の足もとの石の広場(丘の上でも平らに)
 const PZG=[],plaza=(u,v,r)=>{const[x,z]=at(u,v),h=hgt(x,z)+.3;PZG.push(new T.CylinderGeometry(r,r+.8,7,40).translate(X+x,h-3.5,Z+z));spots.push([x,z,r+5]);RD.push([x,z,r]);return[X+x,h,Z+z]};
 /* 観覧車: 直径約52m、32台のゴンドラ。v154: 1周約10分に(ふちの速さ約0.27m/秒。ロンドン・アイが公表する毎秒約26cmと同じくらい、乗り降りは回ったまま)。前の約5分は本物より倍速かった。夜はふちと骨が色を変えて灯る */
 {const[x0,y0,z0]=plaza(0,56,19),WR=26,HB=y0+WR+4.6,th=Math.atan2(NX,NZ),wg=new T.Group();wg.position.set(x0,HB,z0);wg.rotation.y=th;g.add(wg);
  const SP=[],RP=[],mkW=K=>{const W=[];SP.length=RP.length=0;
  for(const zz of[-1.8,1.8]){W.push(new T.TorusGeometry(WR+.8,.42*K,6,128).translate(0,0,zz),new T.TorusGeometry(WR-1.5,.26*K,5,128).translate(0,0,zz));
   for(let i=0;i<32;i++){const a=i/32*PI*2,c=new T.CylinderGeometry(.13*Math.sqrt(K),.13*Math.sqrt(K),WR,4).translate(0,WR/2+.8,0).rotateZ(a-PI/2);W.push(c.clone().translate(0,0,zz*1.6));
    for(let k=2;k<=10;k++){const rr2=WR*k/10;SP.push(Math.cos(a)*rr2,Math.sin(a)*rr2,zz*1.6*(1-k/10)+zz*k/10)}}
   for(let i=0;i<128;i++){const a=i/128*PI*2;RP.push(Math.cos(a)*(WR+.8),Math.sin(a)*(WR+.8),zz)}}
  for(let i=0;i<64;i++){const a=i/64*PI*2;W.push(new T.CylinderGeometry(.12,.12,3.6,4).rotateX(PI/2).translate(Math.cos(a)*(WR+.8),Math.sin(a)*(WR+.8),0))}
  W.push(new T.CylinderGeometry(1.5,1.5,7,16).rotateX(PI/2));return mergeGeometries(W)};
  const wh=new T.Mesh(mkW(1),pw);wh.castShadow=true;wg.add(wh);
  const rl=bulbs(RP,0xffffff,.32,1),sl=bulbs(SP,0xffffff,.24,.8);wh.add(rl,sl);
  const LG=[];for(const sx of[-1,1])for(const sz of[-1,1])LG.push(beam(V(sx*15,y0-HB,sz*6),V(sx*.6,0,sz*3.3),.55,6));
  LG.push(new T.BoxGeometry(34,.8,.8).translate(0,y0-HB+10,6.4),new T.BoxGeometry(34,.8,.8).translate(0,y0-HB+10,-6.4),new T.BoxGeometry(12,1,9).translate(0,y0-HB+.5,0),new T.BoxGeometry(12,.4,9.4).translate(0,y0-HB+4.2,0));
  const lgm=new T.Mesh(mergeGeometries(LG),pw);lgm.castShadow=true;wg.add(lgm);
  const gG=mergeC([[new RoundedBoxGeometry(2.1,2.2,2.1,2,.4).translate(0,-2.5,0),'#ffffff'],[new T.BoxGeometry(2.16,.8,2.16).translate(0,-2.2,0),'#34444e'],
   [new T.CylinderGeometry(.08,.08,1.5,4).translate(0,-.75,0),'#cfd3d6'],[new T.CylinderGeometry(.95,1.12,.32,12).translate(0,-1.32,0),'#e8e8e6']]);
  const NG=32,gm=new T.InstancedMesh(gG,cMat(),NG);for(let i=0;i<NG;i++)gm.setColorAt(i,PAL[i%PAL.length]);gm.castShadow=true;wg.add(gm);
  const gn=new T.InstancedMesh(new T.BoxGeometry(2.2,.75,2.2),glow(0xffd9a0,.0),NG);wg.add(gn);NIGHT.push([gn,.5]);
  const O=new T.Object3D();
  let wA=wh.geometry,wB;const w0=XP.wh={thin(v){/* 乗っている間は、窓のすぐ外の輪の骨を細くする */if(v&&!wB){wB=mkW(.2);wB.computeBoundingSphere()}wh.geometry=v?wB:wA;w0.dm=v?.1:1/* v187: 乗っている間は、窓のすぐ外の電飾を落とす。にじみが重なって、夜の外が真っ白だった */},x0,HB,z0,th,R:WR-.2,NG,wi:-1,wo:0,r0:0};
  PK.push(t=>{const r0=w0.r0=-(t+w0.wo)*PI*2/600;wh.rotation.z=r0;for(let i=0;i<NG;i++){const a=r0+i/NG*PI*2;O.position.set(Math.cos(a)*(WR-.2),Math.sin(a)*(WR-.2),0);O.scale.setScalar(i===w0.wi?1e-4:1);/* 自分が乗っている1台は、中が見えるゴンドラに替える */O.updateMatrix();gm.setMatrixAt(i,O.matrix);O.position.y-=2.2;O.updateMatrix();gn.setMatrixAt(i,O.matrix)}
   gm.instanceMatrix.needsUpdate=gn.instanceMatrix.needsUpdate=true;if(U.night.value>.05){const dm=w0.dm||1;rl.material.color.setHSL((t*.04)%1,.75,.62).multiplyScalar(dm);sl.material.color.setHSL((t*.04+.5)%1,.8,.6).multiplyScalar(dm)}})}
 /* v180: ジェットコースターを大型に作り替え(依頼「凄いやつに作り込んで」「未来なんだから非現実的でOK」)。1周約2.8km。光の発射台でドームの屋根を抜けて空へ、途中でレールが途切れて宙を飛び、空の宙返り、
    海へまっさかさま、海中のガラスのトンネル、水面を割ってドームへ戻り、丘・ひねり2連続・光のトンネルを通って駅へ(形も数字もすべて想像) */
 {plaza(0,-60,6);PZG.push(new T.CylinderGeometry(17,17.8,7,56).translate(X+PZ[1][0],PZ[1][3]+.29-3.5,Z+PZ[1][1]));
  /* 前のコースのまわりに木や店を置かない決まりは、ほかの木や店の並びを変えないよう、そのまま残す */
  {const o=new T.CatmullRomCurve3([...Array(72)].map((_,i)=>{const a=i/72*PI*2,[x,z]=at(44*Math.cos(a),-60+22*Math.sin(a)+6*Math.sin(3*a));return V(x,0,z)}),true,'catmullrom',.5).getSpacedPoints(30);for(let i=0;i<30;i++)spots.push([o[i].x,o[i].z,7])}
  /* コースの形: [u,v,高さ,傾きの決め方(0=カーブに合わせて傾ける 1=体にかかる力の向き 2=前の向きのまま持っていく),秒速,ここからの名前]。物理は気にしない(依頼「未来なんだから非現実的でOK」)。速さは点ごとに決める */
  const RT=(th,r,y,w=0)=>[r*Math.cos(th*PI/180),r*Math.sin(th*PI/180),y,w],yS=PZ[1][3]+1.9,CPu=[[11,-60,yS,0,3,'駅を出発'],[18,-60,yS+1.2,0,5],[25,-60.3,yS+2.6],[33,-63.5,yS+3.5],[37.5,-72,yS+3.5],[33.5,-80.5,yS+3.5],[24,-84,yS+4.6,0,7]];
  /* 光の発射台: 45度でまっすぐ、ドームの屋根を抜けて空へ */
  for(let i=1;i<=9;i++)CPu.push([24-i*22,-84,yS+4.6+i*21.6,0,[14,26,38,50,60,68,70,66,58][i-1],i===1?'光の発射台':i===4?'ドームを抜けて空へ':0]);
  /* レールが途切れて、宙を飛ぶ */
  const G0=CPu.length-1;CPu.push([-194,-84,226,0,50,'レールが無い!'],[-216,-84,242,0,44],[-240,-84,254,0,38],[-266,-84,259,0,36],[-292,-84,254,0,38],[-316,-84,242,0,43]);const G1=CPu.length;CPu.push([-338,-85,228,0,50,'空中のレールに着地']);
  /* 空の大きな曲がり */
  for(let i=0;i<=6;i++){const f=(i+.6)/6.6*PI*.94;CPu.push([-352-108*Math.sin(f),-197+112*Math.cos(f)*1,216-14*Math.sin(f)+i*1.5,0,56,i?0:'空を曲がる'])}
  CPu.push([-322,-309,214,0,54],[-296,-310,210,0,56],[-276,-310.5,208.5,1,56]);
  /* 空の宙返り: 高さ約80m */
  for(let i=0;i<=16;i++){const f=i/16*PI*2,k=1-.22*(1-Math.cos(f))/2;CPu.push([-246+Math.sin(f)*44*k+(f/PI-1)*8,-311-(f/PI-1)*5,208+40*(1-Math.cos(f)),2,56-15*(1-Math.cos(f))/2,i?0:'空の宙返り'])}
  CPu.push([-214,-317,208.5,1,56],[-190,-318,212,0,48],[-166,-317,220,0,40,'東京を見下ろす']);
  for(let i=0;i<=5;i++){const f=i/5*138*PI/180;CPu.push([-140+48*Math.sin(f),-268-48*Math.cos(f),226+i*2.4,0,34-i*2])}
  /* 海へまっさかさま */
  CPu.push([-124,-218,240,1,20],[-138,-205.4,238,2,18,'海へまっさかさま'],[-149,-195.5,229,2,22],[-155,-190,214,2,32],[-157.5,-187.8,190,2,48],[-158,-187.3,160,2,64],[-158,-187.3,125,2,76],[-158,-187.3,90,2,86],[-158,-187.3,60,2,90],[-159.5,-186,36,2,88],[-165,-181,16,2,80],[-175.5,-171.5,1,2,66,'海の中へ'],[-189,-158,-9.5,2,56],[-204,-140,-14,1,50]);
  for(const[th,y]of[[207,-15],[199,-15],[191,-13.5]])CPu.push([...RT(th,248,y),46]);
  CPu.push([-245,-17,-8,0,48],[-236,0,2,0,50,'水面を割って飛び出す'],[-223,17,15,0,48],[-207,34,27,0,44],[-189,51,33.5,0,40,'ドームの中へ'],[-170,66,31,0,38],[-152,78.5,20.5,0,36]);
  CPu.push([-131,94,11,0,33,'浮く丘'],[-121,108,14],[-109,119,20.5],[-95,128,24],[-81,131.5,20.3],[-67.5,134,14.6],[-55,136.2,11.9]);
  // ひねり2連続
  {const a0=107,a1=59,N=20;for(let i=0;i<=N;i++){const f=i/N*PI*4;CPu.push(RT(a0+(a1-a0)*i/N,148+5*Math.sin(f),16.5-5*Math.cos(f),1).concat(i?[]:[30,'ひねり2連続']))}}
  CPu.push(RT(54.5,152,11.3),RT(48.5,153.2,10.6),RT(42,152,10.4),RT(36,150,10.4),RT(29.5,148.5,10.4),RT(22,148,10.8),RT(14,148,14),RT(6,147,21.5),RT(-2,143,25.5),RT(-9,134,24.5),RT(-15,122,21.5),RT(-20.5,108,18.5));
  CPu.push([86,-41,18],[70,-41,18],[54,-39,19.5],[36,-38,21.5],[18,-38,22.3],[0,-38,22.5],[-18,-38,21.2],[-34,-38.3,19.6],[-44,-41.5,18.2],[-47.6,-49,16.4],[-44,-56.6,14.8],[-34,-60,14],[-22,-60,yS],[-6,-60,yS]);
  const cv=new T.CatmullRomCurve3(CPu.map(([u,v,y])=>{const[x,z]=at(u,v);return V(X+x,y,Z+z)}),true,'centripetal');cv.arcLengthDivisions=9000;
  const LT=cv.getLength(),M=Math.round(LT/.95),PT=cv.getSpacedPoints(M);PT.length=M;const ds=LT/M,TN=[],UP=[],WT=[],VT=[],nC=CPu.length,SE=[];
  /* つなぎ目の小さな折れをならす */for(let k=0;k<26;k++){const Q=PT.map((p,i)=>PT[(i+M-1)%M].clone().add(PT[(i+1)%M]).multiplyScalar(.25).addScaledVector(p,.5));for(let i=0;i<M;i++)PT[i].copy(Q[i])}
  {let v=30;for(const c of CPu){if(c[4])v=c[4];c.v=v}let lj=-1;for(let i=0;i<M;i++){TN.push(PT[(i+1)%M].clone().sub(PT[(i+M-1)%M]).normalize());const c=cv.getUtoTmapping(i/M)*nC,j=Math.floor(c)%nC,k=c-Math.floor(c),b=CPu[(j+1)%nC];WT.push((CPu[j][3]||0)*(1-k)+(b[3]||0)*k);const vv=j===nC-1?CPu[j].v:CPu[j].v+(b.v-CPu[j].v)*k;VT.push(Math.min(vv,Math.sqrt(.2+2*4*i*ds),Math.sqrt(.1+2*5*(LT-i*ds))));while(lj<j){lj++;CPu[lj].i=i;if(CPu[lj][5])SE.push([i,CPu[lj][5]])}}}
  /* 車の上の向き: 目標(カーブと速さから)へ、少しずつ寄せる。宙返りと急降下は、前の向きをそのまま運ぶ */
  {let A=TN.map((_,i)=>{const v2=Math.min(VT[i],34)**2,a=TN[(i+3)%M].clone().sub(TN[(i+M-3)%M]).multiplyScalar(v2/(6*ds)),w=Math.min(1,WT[i]);a.y=a.y*w+9.8;const h=Math.hypot(a.x,a.z),m=w>.02?1e9:9.8*1.7;if(h>m){a.x*=m/h;a.z*=m/h}return a});
   for(let k=0;k<30;k++)A=A.map((a,i)=>A[(i+M-1)%M].clone().add(A[(i+1)%M]).multiplyScalar(.25).addScaledVector(a,.5));
   const u=V(0,1,0);for(let i=0;i<M;i++){const t=TN[i];u.addScaledVector(t,-u.dot(t)).normalize();const a=A[i].addScaledVector(t,-A[i].dot(t)).normalize(),r=.30*Math.max(0,Math.min(1,2-WT[i]));if(r>0&&a.dot(u)>-.6){const g=Math.min(1,.12/Math.max(1e-4,a.angleTo(u)));u.lerp(a,Math.min(r,g)).normalize()}UP.push(u.clone())}}
  const I=n=>SE.find(q=>q[1]===n)[0],gA=CPu[G0].i,gB=CPu[G1].i,rad=p=>Math.hypot(p.x-X,p.z-Z),N0=i=>((i%M)+M)%M,uvO=p=>{const x=p.x-X,z=p.z-Z;return[x*DX+z*DZ,x*NX+z*NZ]},SD=TN.map((t,i)=>UP[i].clone().cross(t).normalize());
  /* 断面を道のりに沿って伸ばす: ox=左右 oy=上下のずれ */
  const sweep=(a,b,ox,oy,R,n)=>{const p=[],no=[],uv=[],ix=[],W=[],q=V(0,0,0);for(let i=a;i<=b;i++){const y=PT[N0(i)].y;if(i===a||i===b||y<85||i%(y>120?3:2)===0)W.push(i)}/* 空の高い所は区切りを粗く */const m=W.length-1;for(let i=0;i<=m;i++){const j=N0(W[i]);for(let k=0;k<=n;k++){const f=k/n*PI*2,c=Math.cos(f),s=Math.sin(f);q.copy(SD[j]).multiplyScalar(c).addScaledVector(UP[j],s);no.push(q.x,q.y,q.z);p.push(PT[j].x+SD[j].x*ox+UP[j].x*oy+q.x*R,PT[j].y+SD[j].y*ox+UP[j].y*oy+q.y*R,PT[j].z+SD[j].z*ox+UP[j].z*oy+q.z*R);uv.push((W[i]-a)/(b-a),k/n);if(i<m&&k<n){const e=i*(n+1)+k;ix.push(e,e+n+1,e+1,e+1,e+n+1,e+n+2)}}}
   const g0=new T.BufferGeometry();g0.setAttribute('position',new T.Float32BufferAttribute(p,3));g0.setAttribute('normal',new T.Float32BufferAttribute(no,3));g0.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g0.setIndex(ix);return g0};
  /* レールは、途切れる所(gA〜gB)だけ無い */const TA=gB,TZ=M+gA,has=i=>i<=gA||i>=gB;
  g.add(new T.Mesh(mergeGeometries([sweep(TA,TZ,.62,0,.12,5),sweep(TA,TZ,-.62,0,.12,5)]),new T.MeshStandardMaterial({color:C('#e6eaec'),roughness:.22,metalness:.85,side:T.DoubleSide})));
  const spM=new T.MeshStandardMaterial({color:C('#f1f4f6'),roughness:.3,metalness:.2,side:T.DoubleSide}),sp=new T.Mesh(sweep(TA,TZ,0,-.95,.42,7),spM);sp.castShadow=true;g.add(sp);
  /* 背骨の両わきを走る光の線: 右は水色、左は桃色 */[[.42,0x35e6ff],[-.42,0xff4fc3]].forEach(([o,c])=>g.add(new T.Mesh(sweep(TA,TZ,o,-.86,.07,3),new T.MeshBasicMaterial({color:c,side:T.DoubleSide}))));
  g.add(new T.Mesh(sweep(TA,TZ,0,-1.44,.12,3),flowMat(0x7fe8ff,.5,140)));
  /* まくら木(背骨からレールへ開く腕) */{const Q=[],m=new T.Matrix4();for(let i=0;i<M;i+=PT[i].y>85?4:2){if(!has(i))continue;m.makeBasis(SD[i],UP[i],TN[i]).setPosition(PT[i]);for(const k of[-1,1])Q.push(new T.BoxGeometry(.13,.72,.16).rotateZ(-k*.86).translate(k*.36,-.36,0).applyMatrix4(m))}const o=new T.Mesh(mergeGeometries(Q),new T.MeshStandardMaterial({color:C('#39434d'),roughness:.45,metalness:.5}));g.add(o)}
  /* 柱: 道・運河の橋・屋台通りをよけて立てる。高い所は足を開いた塔、逆さの所は外側から腕で支える */
  XP.posts=XP.posts||[];{const SG=[],put=(a,b,r)=>SG.push(beam(a,b,r,8)),bad=(x,z)=>{const r=Math.hypot(x,z);if(r>172)return true;const v=Math.abs(x*NX+z*NZ),u=Math.abs(x*DX+z*DZ);return Math.abs(r-LR)<3.6||Math.abs(r-107)<4.6||(r<107&&Math.abs(v-18.2)<4.8)||(u<3.4&&v<60)||false};
   const foot=(x,z)=>gy(x-X,z-Z)-.6,low=[];for(let i=0;i<M;i+=2)low.push(PT[i]);
   /* 柱が、下を通る自分のコースに当たらないか */const hit=(x,z,top,i)=>low.some((p,j)=>{const d=Math.abs(j*2-i);return Math.min(d,M-d)>7&&p.y<top+2.6&&p.y>top-200&&Math.hypot(p.x-x,p.z-z)<2.3});
   const S1=[-20,14];let last=-99;for(let i=0;i<M;i++){const p=PT[i],gx=p.x-X,gz=p.z-Z,[u,v]=uvO(p),h=p.y-gy(gx,gz);if(rad(p)>172||h>84||!has(i)||(Math.abs(v+60)<1.5&&u>S1[0]&&u<S1[1]))continue;const gap=h>40?17:h>12?14:11;if((i-last)*ds<gap||h<1.5)continue;
    if(UP[i].y>.42){if(bad(gx,gz)||hit(p.x,p.z,p.y,i))continue;const a=p.clone().addScaledVector(UP[i],-1.2);if(a.y-foot(p.x,p.z)<.8)continue;last=i;
     if(h>24){const w=2.2+h*.085,L=[];for(const k of[-1,1]){const fx=p.x+SD[i].x*k*w,fz=p.z+SD[i].z*k*w;L.push([fx,fz]);put(V(fx,foot(fx,fz),fz),V(a.x+SD[i].x*k*.25,a.y,a.z+SD[i].z*k*.25),.36);XP.posts.push([fx-X,fz-Z,.7])}
      for(let y=12;y<h-7;y+=11){const q=k=>{const f=y/(h),c=foot(L[k][0],L[k][1]);return V(L[k][0]+(a.x-L[k][0])*f,c+(a.y-c)*f,L[k][1]+(a.z-L[k][1])*f)};put(q(0),q(1),.16)}}
     else{put(V(a.x,foot(a.x,a.z),a.z),a,.34);XP.posts.push([a.x-X,a.z-Z,.65])}}
    else{const o=V(-UP[i].x,0,-UP[i].z);if(o.length()<.45)o.copy(SD[i]).setY(0).multiplyScalar(gx*SD[i].x+gz*SD[i].z>0?1:-1);o.normalize();const a=p.clone().addScaledVector(UP[i],-1.2);let ok=false;for(const L of[4.2,5.6,7.2]){const c=V(a.x+o.x*L,a.y+(UP[i].y<0?1.6:0),a.z+o.z*L);if(bad(c.x-X,c.z-Z)||hit(c.x,c.z,c.y,i))continue;put(V(c.x,foot(c.x,c.z),c.z),c,.42);put(c,a,.26);XP.posts.push([c.x-X,c.z-Z,.75]);ok=true;break}if(ok)last=i}}
   const m=new T.Mesh(mergeGeometries(SG),pw);m.castShadow=true;g.add(m)}
  /* 低い所はくぐれない */for(let i=0;i<M;i+=2){const p=PT[i];if(rad(p)<176&&p.y-gy(p.x-X,p.z-Z)<3)XP.posts.push([p.x-X,p.z-Z,1.5])}
  const TL=PT.filter((p,i)=>i%5===0&&rad(p)<184&&p.y-gy(p.x-X,p.z-Z)<19).map(p=>[p.x-X,p.z-Z]);XP.trk=(x,z)=>TL.some(q=>Math.hypot(q[0]-x,q[1]-z)<6.2)||XP.posts.some(q=>Math.hypot(q[0]-x,q[1]-z)<2.2)||(()=>{const u=x*DX+z*DZ,v=x*NX+z*NZ;return u>-23&&u<17&&Math.abs(v+60)<8})();
  /* 夜: レールの両わきの灯り */{const a=[];for(let i=0;i<M;i+=PT[i].y>85?6:3)for(const k of[-1,1])if(has(i))a.push(PT[i].x+SD[i].x*k*.8-UP[i].x*.1,PT[i].y+SD[i].y*k*.8-UP[i].y*.1,PT[i].z+SD[i].z*k*.8-UP[i].z*.1);g.add(XP.lb2=bulbs(a,0xffd9a8,.13,.9))}
  let c0i;
  /* 光のトンネル: 暗い筒の中で、輪の灯りが奥へ流れる */
  let q0=-1,q1=-1;for(let i=(M*.5)|0;i<M;i++){const[u,v]=uvO(PT[i]),a=Math.atan2(v,u)*180/PI,r=Math.hypot(u,v);if(r>140&&r<160&&a<44&&a>21){if(q0<0)q0=i;q1=i}}
  g.add(new T.Mesh(sweep(q0,q1,0,1.05,3.5,20),new T.MeshStandardMaterial({color:C('#262d35'),roughness:.55,metalness:.3,side:T.DoubleSide})));
  /* 光の輪: 発射台(奥へ走る)・ドームの出入り口・宙を飛ぶ所の目印・空・海の中・光のトンネル */
  const GT=[];{const add=(i,R,oy,k)=>GT.push([N0(Math.round(i)),R,oy,k]),st=m=>Math.round(m/ds),L0=I('光の発射台'),D1=I('ドームを抜けて空へ'),S0=I('空中のレールに着地'),D0=I('海へまっさかさま'),U0=I('海の中へ'),U1=I('水面を割って飛び出す');
   for(let i=L0+4;i<gA;i+=st(i<D1?13:30))add(i,i<D1?3.6:4.6,.7,0);add(gA,3,.4,1);for(let k=1;k<=6;k++)add(gA+(gB-gA)*k/7,7+2*Math.sin(k/7*PI),1,1);add(gB,3,.4,1);
   for(let i=S0+st(60);i<D0;i+=st(72))add(i,4.2,.7,2);for(let i=D0+st(60);i<U0;i+=st(26))add(i,5.2,.9,0);for(let i=U0+st(6);i<U1-2;i+=st(15))add(i,4.12,1.2,3);
   let l=null;for(let i=0;i<M;i++){const r=rad(PT[i]),d=r<184?PT[i].y-(WL-.5+.5*Math.sqrt(184*184-r*r)):1;if(l!==null&&d>0!==l>0)for(const e of[-3,0,3])add(i+e,6.4,.8,1);l=d}
   for(let i=q0;i<=q1;i+=st(3.2))add(i,3.35,1.05,4)}
  const neo=new T.InstancedMesh(new T.TorusGeometry(1,.022,5,48),new T.MeshBasicMaterial({color:0xffffff}),GT.length),nc=new T.Color();{const m=new T.Matrix4();GT.forEach(([i,R,oy],k)=>{m.makeBasis(SD[i].clone().multiplyScalar(R),UP[i].clone().multiplyScalar(R),TN[i].clone().multiplyScalar(R)).setPosition(PT[i].clone().addScaledVector(UP[i],oy));neo.setMatrixAt(k,m);neo.setColorAt(k,nc.set(0xffffff))})}neo.frustumCulled=false;g.add(neo);
  /* 海の中のガラスのトンネル: 筒の内側に、上からの光のすじ・ゆれる水面の光・魚の群れ・泡を描く */
  {let a=I('海の中へ'),b=I('水面を割って飛び出す');while(PT[a].y>-.6)a++;while(PT[b].y>-.6)b--;c0i=[a,b];
   let a2=a,b2=b;while(PT[a2].y<4.5)a2--;while(PT[b2].y<5)b2++;/* 筒の口は水の上へ出す */
   g.add(new T.Mesh(sweep(a2,b2,0,1.2,4.2,28),new T.ShaderMaterial({side:T.FrontSide,uniforms:{uT:U.time,uN:U.night,uL:{value:(b2-a2)*ds}},vertexShader:'varying vec2 vU;void main(){vU=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:`uniform float uT,uN,uL;varying vec2 vU;float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
     void main(){float s=vU.x*uL,a=vU.y*6.28318,up=sin(a),t=mod(uT,600.);float dy=mix(1.,.42,uN);
      vec3 c=mix(vec3(.004,.045,.10),vec3(.02,.36,.52),smoothstep(-1.,1.,up))*dy;
      float w=abs(sin(s*.55+n(vec2(s*.4,a*2.+t*.5))*5.+t*.7)*sin(a*5.+n(vec2(s*.3-t*.3,a*3.))*5.));c+=vec3(.35,.85,.9)*pow(1.-w,7.)*.5*smoothstep(.1,.9,up)*dy;
      float ry=pow(n(vec2(s*.22+cos(a)*1.2,t*.12)),3.)*smoothstep(-.7,.9,up);c+=vec3(.2,.6,.65)*ry*.7*dy;
      for(int k=0;k<4;k++){float fk=float(k),dir=k==1||k==3?-1.:1.,sz=2.5+fk*1.5;vec2 q=vec2(s/sz-dir*t*(.7+fk*.33),a*4.2/sz*1.9+fk*3.7);vec2 id=floor(q);float r=h(id+fk*17.);if(r>.16+.5*step(.56,n(id*.31+fk*9.+vec2(0.,.5))))continue;vec2 f=fract(q)-.5;f+=vec2(h(id+3.)-.5,h(id+7.)-.5)*.42;f.x*=dir;f.y+=.018*sin(f.x*14.-t*9.+r*40.);
       float b=length(vec2(f.x*3.1,f.y*(f.x>0.?8.6:9.6)));float tx2=-.115-f.x,tl=max(abs(f.y)-tx2*.62,max(-tx2,tx2-.10+abs(f.y)*-.5));float m=max(1.-smoothstep(.44,.50,b),1.-smoothstep(0.,.008,tl));
       vec3 fc=r<.05?vec3(1.,.52,.18):r<.10?vec3(1.,.85,.3):r<.30?vec3(.45,.95,1.):vec3(.72,.84,.9);fc*=(.42+.75*smoothstep(.10,-.10,f.y*-1.))*mix(.95,.75,uN);c=mix(c,fc,m*(.95-fk*.14));c*=1.-m*step(length(f-vec2(.10,.010)),.009);}
      vec2 q=vec2(s*1.3,a*3.-t*.9);vec2 id=floor(q);float r=h(id+91.);if(r<.2){float d=length(fract(q)-.5-vec2(sin(t*2.+r*50.)*.1,0.));c+=vec3(.7,.95,1.)*(smoothstep(.12,.09,d)-smoothstep(.085,.05,d)*.8)*.5;}
      vec2 g2=floor(vec2(s*5.,a*13.));c+=vec3(.3,1.,.85)*step(.985,h(g2))*(.5+.5*sin(t*2.+h(g2+5.)*30.))*(.25+uN*.9)*smoothstep(.5,.1,length(fract(vec2(s*5.,a*13.))-.5));
      gl_FragColor=vec4(c,1.);
      #include <colorspace_fragment>
     }`})))}
  const HM=Math.round(Math.max(...PT.map(p=>p.y))/10)*10,VM=Math.round(Math.max(...VT)*3.6/10)*10;XP.coT=`空へ飛び出し、海の中をくぐる。1周約${(LT/1000).toFixed(1)}km`;
  /* 駅: 両側のホーム、弓なりの屋根、看板 */
  {const s=new T.Group();s.position.set(X+at(0,-60)[0],PZ[1][3],Z+at(0,-60)[1]);s.rotation.y=-AC;g.add(s);const q=[],B=(x,y,z,w,h,d,c)=>q.push([new T.BoxGeometry(w,h,d).translate(x,y,z),c]);
   B(-4,.3,3.1,32,4,3.9,'#d9d3c6');B(-4,.3,-2.7,32,4,3.1,'#d9d3c6');for(const k of[1.24,-1.24])B(-4,2.32,k,32,.05,.16,'#f0b445');
   for(let i=0;i<5;i++)B(0,2.1-i*.42,5.3+i*.42,7,.42,.46,'#cfc6b4');/* 階段 */
   for(let x=-19;x<=11;x+=6)for(const z of[4.6,-3.9]){q.push([new T.CylinderGeometry(.13,.13,4.5,10).translate(x,4.5,z),'#f3f4f1'])}
   for(const[z,a,b]of[[4.9,-20,-4],[4.9,4,12],[-4.1,-20,12]]){B((a+b)/2,3.35,z,b-a,.06,.06,'#f3f4f1');B((a+b)/2,2.85,z,b-a,.04,.04,'#f3f4f1');for(let x=a;x<=b;x+=2)B(x,2.85,z,.05,1.05,.05,'#f3f4f1')}
   for(let x=-16;x<10;x+=5.6)B(x,6.35,.35,2.6,.05,.3,'#fff3d6');
   const m=new T.Mesh(mergeC(q),new T.MeshStandardMaterial({vertexColors:true,roughness:.6}));m.castShadow=m.receiveShadow=true;s.add(m);
   const rf=new T.Mesh(mergeC([[new T.CylinderGeometry(9,9,35,28,1,true,-.62,1.24).rotateZ(PI/2).rotateX(-PI/2).translate(-4,-.6,.35),'#d63d35'],[new T.CylinderGeometry(8.86,8.86,34.8,28,1,true,-.62,1.24).rotateZ(PI/2).rotateX(-PI/2).translate(-4,-.6,.35),'#f3f4f1']]),new T.MeshStandardMaterial({vertexColors:true,roughness:.45,side:T.DoubleSide}));rf.castShadow=true;s.add(rf);XP.rf=rf;
   const cv2=document.createElement('canvas');cv2.width=1024;cv2.height=192;const x=cv2.getContext('2d');x.fillStyle='#14191f';x.fillRect(0,0,1024,192);x.strokeStyle='#ffd166';x.lineWidth=8;x.strokeRect(10,10,1004,172);x.fillStyle='#fff';x.textAlign='center';x.font='900 88px "Hiragino Sans","Noto Sans JP",sans-serif';x.fillText('ジェットコースター',512,104);x.fillStyle='#7fe8ff';x.font='700 38px "Hiragino Sans","Noto Sans JP",sans-serif';x.fillText(`高さ約${HM}m　最高 時速約${VM}km　空と海をゆく`,512,160);const tx=new T.CanvasTexture(cv2);tx.colorSpace=T.SRGBColorSpace;tx.anisotropy=4;
   s.add(new T.Mesh(new T.PlaneGeometry(9.6,1.8).translate(0,6.75,5.75),new T.MeshStandardMaterial({map:tx,emissiveMap:tx,emissive:0xffffff,emissiveIntensity:.45,roughness:.6})),new T.Mesh(new T.BoxGeometry(9.9,2.1,.14).translate(0,6.75,5.66),pw));
   for(let u=-19;u<=11;u+=2)for(const v of[-57.6,-55.9,-62,-63.6]){if(Math.abs(u)<4&&v>-58)continue;XP.posts.push([...at(u,v),1.5])}XP.posts.push([...at(0,-57.2),2.2],[...at(-3,-57.2),2],[...at(3,-57.2),2])}
  /* 車両: 6両。近くで見る細かい形は、園内に降りたときに出す */
  const cG=mergeC([[new RoundedBoxGeometry(1.7,.9,2.5,2,.3).translate(0,.75,0),'#ffffff'],[new T.BoxGeometry(1.3,.5,.5).translate(0,1.25,-.5),'#2a2d33'],[new T.BoxGeometry(1.3,.5,.5).translate(0,1.25,.6),'#2a2d33'],
   [new T.CylinderGeometry(.18,.18,1.5,6).rotateZ(PI/2).translate(0,.25,.8),'#3a3f45'],[new T.CylinderGeometry(.18,.18,1.5,6).rotateZ(PI/2).translate(0,.25,-.8),'#3a3f45']]);
  const NC=6,cm=new T.InstancedMesh(cG,cMat(),NC);for(let i=0;i<NC;i++)cm.setColorAt(i,C(i?['#2f6fd0','#36a39c'][i&1]:'#f0b445'));cm.castShadow=true;cm.frustumCulled=false;g.add(cm);
  const c0=XP.co={cm,p:V(0,0,0),q:new T.Quaternion(),v:0,s:0,wait:4,ride:null,seat:false,LT,go(){hd=0;c0.v=0;c0.wait=2.5},at:f=>{hd=f*LT}};
  /* 今どの見どころか */SE.push([q0-40,'光のトンネル'],[q1+4,'園内を横切る'],[M-120,'駅へ戻る']);SE.sort((a,b)=>a[0]-b[0]);c0.nm=()=>{const i=Math.floor(hd/ds);let n='';for(const q of SE)if(q[0]<=i)n=q[1];return n};
  /* 水しぶき: 海へ飛び込むときと、飛び出すとき */
  const NS=MOB?220:320,sP=new Float32Array(NS*3).fill(-999),sV=new Float32Array(NS*3),sL=new Float32Array(NS),sG=new T.BufferGeometry();sG.setAttribute('position',new T.BufferAttribute(sP,3));const spr=new T.Points(sG,new T.PointsMaterial({color:0xeaf6fb,size:.55,map:dotTex,transparent:true,opacity:.62,depthWrite:false,sizeAttenuation:true}));spr.frustumCulled=false;spr.visible=false;g.add(spr);let sn=0,sA=0;
  const Bs=V(0,0,0),Bt=V(0,0,0),Bu=V(0,0,0),BM=new T.Matrix4(),Z0=new T.Matrix4().makeScale(1e-4,1e-4,1e-4);let hd=0,lt=null;
  const smp=d=>{const f=((d/ds)%M+M)%M,i=f|0,k=f-i,j=(i+1)%M;c0.i=i;Bt.lerpVectors(TN[i],TN[j],k).normalize();Bu.lerpVectors(UP[i],UP[j],k).addScaledVector(Bt,-Bu.dot(Bt)).normalize();Bs.crossVectors(Bu,Bt).normalize();BM.makeBasis(Bs,Bu,Bt).setPosition(PT[i].x+(PT[j].x-PT[i].x)*k,PT[i].y+(PT[j].y-PT[i].y)*k,PT[i].z+(PT[j].z-PT[i].z)*k);return f};
  PK.push(t=>{const dt=lt==null?0:Math.min(.1,t-lt);lt=t;
   if(c0.wait>0){c0.wait-=dt;c0.v=0}else{const f=hd/ds,i=Math.min(M-1,f|0),k=f-i,v=VT[i]+(VT[(i+1)%M]-VT[i])*(i===M-1?0:k);c0.v=Math.max(.35,v);hd+=c0.v*dt;if(hd>=LT-.15){hd=0;c0.wait=9;c0.v=0}}c0.s=hd;
   for(let i=0;i<NC;i++){smp(hd-i*2.75);cm.setMatrixAt(i,BM);if(c0.ride)c0.ride.setMatrixAt(i,i===0&&c0.seat?Z0:BM);if(!i){c0.p.setFromMatrixPosition(BM);c0.q.setFromRotationMatrix(BM)}}cm.instanceMatrix.needsUpdate=true;if(c0.ride)c0.ride.instanceMatrix.needsUpdate=true;
   const ih=hd/ds;GT.forEach(([i,,,k],e)=>{const u=((e*.13-t*(k===0?2.6:1.1))%1+1)%1;if(k===0)nc.setHSL(.52,1,.42+.5*Math.pow(u,5));else if(k===1)nc.setHSL(.86+.1*Math.sin(t*2+e),1,.55+.2*u);else if(k===2)nc.setHSL((e*.07+t*.06)%1,.95,.6);else if(k===3)nc.setHSL(.47+.06*u,1,.45+.35*u);else nc.setHSL(((e*.045-t*.55)%1+1)%1,.95,.5);neo.setColorAt(e,nc)});neo.instanceColor.needsUpdate=true;
   const wI=Math.abs(ih-c0i[0])<12?c0i[0]:Math.abs(ih-c0i[1])<14?c0i[1]:-1,on=wI>=0;if(on||sA>0){spr.visible=true;sA=on?3:sA-dt;if(on){const n=Math.min(60,Math.round(dt*(MOB?420:640)));for(let e=0;e<n;e++){const a=sn=(sn+1)%NS,f=Math.random()*PI*2,o=1.5+Math.random()*3,h=3+Math.random()*9;sP[a*3]=PT[wI].x+Math.cos(f)*o;sP[a*3+1]=.1;sP[a*3+2]=PT[wI].z+Math.sin(f)*o;sV[a*3]=Math.cos(f)*h+TN[wI].x*5;sV[a*3+1]=8+Math.random()*15;sV[a*3+2]=Math.sin(f)*h+TN[wI].z*5;sL[a]=1}}
    for(let a=0;a<NS;a++)if(sL[a]>0){sV[a*3+1]-=9.8*dt;sP[a*3]+=sV[a*3]*dt;sP[a*3+1]+=sV[a*3+1]*dt;sP[a*3+2]+=sV[a*3+2]*dt;if(sP[a*3+1]<-.2){sL[a]=0;sP[a*3+1]=-999}}sG.attributes.position.needsUpdate=true}else if(spr.visible)spr.visible=false})}
 /* メリーゴーラウンド: 直径約17m、2段の屋根と白い馬24頭。ゆっくり回り、馬が上下する。夜は屋根のふちの電球が灯る */
 {const[x0,y0,z0]=plaza(70,25,12),mg=new T.Group();mg.position.set(x0,y0,z0);g.add(mg);const rot=new T.Group();mg.add(rot);
  const cn=new T.ConeGeometry(9.6,3.6,24,1,true).toNonIndexed(),cc2=[],ca=cn.attributes.position;for(let i=0;i<ca.count;i++){const f=Math.floor(i/6)%2;const c=f?C('#f6efe0'):C('#d9534f');cc2.push(c.r,c.g,c.b)}
  cn.setAttribute('color',new T.Float32BufferAttribute(cc2,3));cn.translate(0,6.9,0);
  rot.add(new T.Mesh(cn,new T.MeshStandardMaterial({vertexColors:true,roughness:.6,side:T.DoubleSide})));
  rot.add(new T.Mesh(mergeC([[new T.CylinderGeometry(8.6,8.8,.7,40).translate(0,.35,0),'#efe6d2'],[new T.CylinderGeometry(9.7,9.7,1,40,1,true).translate(0,4.6,0),'#d4a94a'],[new T.CylinderGeometry(1.5,1.5,5.2,16).translate(0,3.2,0),'#f3e7c9'],
   [new T.SphereGeometry(.6,10,8).translate(0,9.1,0),'#d4a94a'],[new T.CylinderGeometry(.05,.05,1.2,4).translate(0,9.8,0),'#d4a94a']]),new T.MeshStandardMaterial({vertexColors:true,roughness:.45,metalness:.25,side:T.DoubleSide})));
  const hG=mergeC([[new T.CapsuleGeometry(.36,1.1,3,8).rotateX(PI/2).translate(0,1.5,0),'#f7f5ef'],[new T.CapsuleGeometry(.17,.5,2,6).rotateX(-.6).translate(0,2.05,.62),'#f7f5ef'],[new T.CapsuleGeometry(.15,.35,2,6).rotateX(PI/2).translate(0,2.35,.9),'#f7f5ef'],
   ...[[.2,.5],[-.2,.5],[.2,-.5],[-.2,-.5]].map(([x,z])=>[new T.CylinderGeometry(.07,.05,.8,4).translate(x,.9,z),'#f7f5ef']),[new T.BoxGeometry(.5,.12,.6).translate(0,1.92,-.05),'#ffffff'],[new T.CylinderGeometry(.05,.05,4.4,5).translate(0,2.4,0),'#d4a94a']]);
  const NHs=24,hm2=new T.InstancedMesh(hG,cMat(),NHs);for(let i=0;i<NHs;i++)hm2.setColorAt(i,PAL[i%PAL.length]);rot.add(hm2);XP.horse=hm2;
  const BP=[];for(let i=0;i<64;i++){const a=i/64*PI*2;BP.push(Math.cos(a)*9.75,4.15,Math.sin(a)*9.75)}for(let i=0;i<24;i++){const a=i/24*PI*2;for(let k=1;k<=5;k++)BP.push(Math.cos(a)*9.6*k/6,8.7-3.6*k/6,Math.sin(a)*9.6*k/6)}
  rot.add(bulbs(BP,0xffd590,.16,1));const O=new T.Object3D();
  XP.me5={x0,y0,z0};
  PK.push(t=>{rot.rotation.y=-t*.45;/* v177: 馬が後ろ向きに進んでいたので、頭の向きへ回す */for(let i=0;i<NHs;i++){const a=i/NHs*PI*2,r=i&1?4.2:6.6;O.position.set(Math.cos(a)*r,Math.sin(t*1.6+i*1.3)*.35,Math.sin(a)*r);O.rotation.y=-a;O.updateMatrix();hm2.setMatrixAt(i,O.matrix)}hm2.instanceMatrix.needsUpdate=true})}
 plaza(-70,-25,9);/* v181: 落ちる塔は外した(依頼「これは要らないかな　1000の塔があるし」)。小さな広場だけ残す */
 /* 空中ブランコ: まん中の柱(高さ約14m)のかさが回り、24の座席が外へふくらむ。かさは少し傾いて波のように揺れる */
 {const[x0,y0,z0]=plaza(-60,30,11),sw=new T.Group();sw.position.set(x0,y0,z0);g.add(sw);
  sw.add(new T.Mesh(mergeC([[new T.CylinderGeometry(.9,1.3,14,12).translate(0,7,0),'#f3f4f1'],[new T.CylinderGeometry(3.4,3.8,1.2,20).translate(0,.6,0),'#cfd3d6']]),new T.MeshStandardMaterial({vertexColors:true,roughness:.4,metalness:.3})));
  const tl=new T.Group();tl.position.y=14;sw.add(tl);const sp2=new T.Group();tl.add(sp2);
  const ag=Math.PI*.22,CL=7,SG2=[[new T.ConeGeometry(6.6,2.4,24).translate(0,1.2,0),'#36a39c'],[new T.CylinderGeometry(6.6,6.6,.6,24,1,true).translate(0,-.3,0),'#f6efe0']],BP=[];
  for(let i=0;i<24;i++){const a=i/24*PI*2,ca=Math.cos(a),sa=Math.sin(a),p0=V(ca*6.2,-.5,sa*6.2),p1=V(ca*(6.2+CL*Math.sin(ag)),-.5-CL*Math.cos(ag),sa*(6.2+CL*Math.sin(ag)));
   SG2.push([beam(p0,p1,.04,3),'#c9ccce'],[new T.BoxGeometry(.7,.12,.6).translate(p1.x,p1.y,p1.z),i%3?'#f0b445':'#e2574c']);BP.push(ca*6.6,-.55,sa*6.6)}
  XP.sw={sp2,ag,CL};sp2.add(XP.sw.m=new T.Mesh(mergeC(SG2),new T.MeshStandardMaterial({vertexColors:true,roughness:.5,metalness:.2,side:T.DoubleSide})));sp2.add(bulbs(BP,0xfff0c8,.18,1));
  PK.push(t=>{sp2.rotation.y=-t*.9;tl.rotation.set(Math.sin(t*.35)*.12,0,Math.cos(t*.35)*.12)})}
 /* v133: 遊具の台座5つを1つにまとめて描く */{const m=new T.Mesh(mergeGeometries(PZG),pv);m.receiveShadow=true;g.add(m)}
 /* 水路ぞいの道: 屋台(しま模様の日よけ)と、街灯のあいだに張った電球の飾り。歩く人 */
 {const SL=[],FS=[],LP=[];
  for(const v of[-17,17])for(let u=-98;u<=98;u+=4){const[x,z]=at(u,v),r=Math.hypot(x,z);if(r>106||Math.abs(r-122)<16)continue;if(spots.some(([sx,sz,sr])=>Math.hypot(sx-x,sz-z)<sr-2))continue;
   if(((u%12)+12)%12===2&&lr()<.8)SL.push([x,z,Math.atan2(NX*Math.sign(v),NZ*Math.sign(v))]);if(((u%8)+8)%8===6)LP.push([x,hgt(x,z),z])}
  for(let a=0;a<PI*2;a+=PI*2/60){const r=106,x=Math.cos(a)*r,z=Math.sin(a)*r;if(Math.abs(Math.sin(a-AC))*r<16||spots.some(([sx,sz,sr])=>Math.hypot(sx-x,sz-z)<sr))continue;LP.push([x,hgt(x,z),z]);if(lr()<.35)SL.push([x,z,-a+PI/2])}
  const kG=mergeC([[new T.BoxGeometry(3.2,2.4,2.4).translate(0,1.2,0),'#f1ede4'],[new T.BoxGeometry(3.3,.18,1.1).translate(0,1.05,1.4),'#c79a62'],...[0,1,2,3,4,5].map(k=>[new T.BoxGeometry(.6,.1,1.5).rotateX(.35).translate(-1.5+k*.6,2.55,1.55),k%2?'#f6f3ea':'#ffffff']),
   [new T.BoxGeometry(3.4,.25,2.6).translate(0,2.55,0),'#e7e2d6']]);
  const km=new T.InstancedMesh(kG,cMat(),SL.length);SL.forEach(([x,z,ry],i)=>{Mx.compose(P.set(X+x,hgt(x,z)-.05,Z+z),Q.setFromEuler(E.set(0,ry,0)),S.set(1,1,1));km.setMatrixAt(i,Mx);km.setColorAt(i,PAL[(lr()*PAL.length)|0]);FS.push(X+x+Math.sin(ry)*1.8,hgt(x,z)+2,Z+z+Math.cos(ry)*1.8)});km.castShadow=true;g.add(km);SL.forEach(([x,z])=>spots.push([x,z,5]));
  const lp=new T.InstancedMesh(new T.CylinderGeometry(.09,.12,5,5).translate(0,2.5,0),pw,LP.length),LB=[];LP.forEach(([x,y,z],i)=>{Mx.makeTranslation(X+x,y,Z+z);lp.setMatrixAt(i,Mx)});g.add(lp);
  for(let i=0;i+1<LP.length;i++){const[a,b]=[LP[i],LP[i+1]],d=Math.hypot(b[0]-a[0],b[2]-a[2]);if(d>14)continue;const n=Math.ceil(d/1.1);for(let k=0;k<=n;k++){const f=k/n;LB.push(X+a[0]+(b[0]-a[0])*f,a[1]+4.8+(b[1]-a[1])*f-1.3*4*f*(1-f),Z+a[2]+(b[2]-a[2])*f)}}
  g.add(XP.lb=bulbs(LB,0xffd9a0,.13,.95),XP.fs=bulbs(FS,0xffe6b8,.5,.8));
  Object.assign(XP,{SL,LP,km,lp});
  const ptk=crowd(g,MOB?70:150,()=>{for(let k=0;k<8&&lr()<.6;k++){const v=(lr()<.5?-1:1)*lrr(19.4,22.2),u0=lrr(-90,90),u1=u0+lrr(-30,30);const[ax,az]=at(u0,v),[bx,bz]=at(u1,v);if(Math.hypot(ax,az)>104||Math.hypot(bx,bz)>104)continue;return[X+ax,Z+az,X+bx,Z+bz,(x,z)=>gy(x-X,z-Z)+.02]}
   const s=RD[(lr()*RD.length)|0],a=lr()*PI*2,r0=Math.max(2,s[2]-3),r1=s[2]-.6;const ax=s[0]+Math.cos(a)*r1,az=s[1]+Math.sin(a)*r1,bx=s[0]+Math.cos(a+.4)*r0,bz=s[1]+Math.sin(a+.4)*r0;return[X+ax,Z+az,X+bx,Z+bz,hgt(s[0],s[1])+.35]});PK.push(ptk)}
 // 木
 /* 木: 幹と、3つ重ねた丸い葉のかたまり(丸い球だけの木はやめる)。葉の色は木ごとに変える */
 const tG=mergeC([[new T.CylinderGeometry(.16,.24,2.2,6).translate(0,-.2,0),'#6b5642'],[new T.IcosahedronGeometry(1,1).translate(0,1.55,0),'#ffffff'],[new T.IcosahedronGeometry(.72,1).translate(.55,1.15,.3),'#ffffff'],[new T.IcosahedronGeometry(.68,1).translate(-.45,1.3,-.4),'#ffffff']]);
 const tM=new T.MeshStandardMaterial({roughness:.9,vertexColors:true,flatShading:true});tM.customProgramCacheKey=()=>'crowd';
 tM.onBeforeCompile=s=>{s.vertexShader=s.vertexShader.replace('#include <color_vertex>','#include <color_vertex>\n#if defined(USE_INSTANCING_COLOR)&&defined(USE_COLOR)\nvColor.xyz=color.xyz*mix(vec3(1.),instanceColor.xyz,step(.99,color.r*color.g*color.b));\n#endif')};
 const NT=300,tr=new T.InstancedMesh(tG,tM,NT),TC=['#4d7a3e','#5f8a45','#3f6b3a','#6f9550','#86a356'].map(c=>C(c));let nt=0,tries=0;const TP=[];
 while(nt<NT&&tries++<5000){const a=rnd()*PI*2,r=rnd()*168,x=Math.cos(a)*r,z=Math.sin(a)*r;{const dd=cd(x,z);if(dd<7||(dd>11&&dd<23&&Math.hypot(x,z)<108))continue}if(spots.some(([sx,sz,sr])=>Math.hypot(sx-x,sz-z)<sr))continue;const s=rr(2,4.2),h=hgt(x,z);if(h<WL+.5)continue;
  const k=s*rr(.7,1);P.set(X+x,h+1.3*k-.15,Z+z);S.set(k,k*rr(.9,1.3),k);if(onP(x,z)||XP.trk(x,z))S.set(1e-4,1e-4,1e-4);else TP.push([x,z,.35+.2*k]);Mx.compose(P,Q.setFromEuler(E.set(0,rnd()*PI*2,0)),S);tr.setMatrixAt(nt,Mx);tr.setColorAt(nt,TC[(rnd()*5)|0]);nt++}Q.identity();
 tr.count=nt;tr.castShadow=true;g.add(tr);Object.assign(XP,{tr,TP});
 // 水路にかかる小さな白い橋
 const wm=new T.MeshStandardMaterial({color:C('#f3f4f2'),roughness:.4});
 /* v176: 前は太い管だった。歩いて渡れる板の橋(幅約3m)と手すりに。まっすぐな水路の両端は、自動運転車も通る幅約6mの橋 */
 const BRG=[],BR=[];for(const[r,a,w]of[[122,1.7,3],[122,3.4,3],[122,5.1,3],[60,AC,3],[-75,AC,3],[LR,AC,6],[-LR,AC,6]]){const c=Math.cos(a),q=Math.sin(a),ax=r>110?c:-q,az=r>110?q:c,b={x:c*r,z:q*r,ax,az,w,H:11.5};
  b.y0=gy(b.x-ax*b.H,b.z-az*b.H)+.04;b.y1=gy(b.x+ax*b.H,b.z+az*b.H)+.04;b.m=Math.max(b.y0,b.y1)+(w>5?1.5:2.4);b.y=t=>{const k=(t/b.H+1)/2;return(1-k)*(1-k)*b.y0+2*k*(1-k)*b.m+k*k*b.y1};BR.push(b);
  const pt=(t,o,h)=>V(X+b.x+ax*t-az*o,b.y(t)+h,Z+b.z+az*t+ax*o),N=14,add=(g0,cl)=>BRG.push([g0,cl]);
  for(let i=0;i<N;i++){const t0=-b.H+2*b.H*i/N,t1=-b.H+2*b.H*(i+1)/N,p=pt(t0,0,-.13),e=pt(t1,0,-.13),L=p.distanceTo(e),bx=(w0,h0,o,up,cl)=>{const q0=new T.BoxGeometry(w0,h0,L+.03).lookAt(e.clone().sub(p)),mm=pt((t0+t1)/2,o,up);mm.y=(pt(t0,o,up).y+pt(t1,o,up).y)/2;add(q0.translate(mm.x,mm.y,mm.z),cl)};
   bx(w-.1,.24,0,-.13,w>5?'#6b7075':'#b89a72');for(const k of[-1,1]){bx(.18,.42,k*w/2,-.1,'#f3f4f2');bx(.09,.07,k*w/2,1.05,'#f3f4f2');bx(.04,.04,k*w/2,.55,'#dfe3e4');const a0=pt(t0,k*w/2,0),a1=pt(t0,k*w/2,1.05);add(beam(a0,a1,.045,6),'#f3f4f2')}}}
 {const m=new T.Mesh(mergeC(BRG),new T.MeshStandardMaterial({vertexColors:true,roughness:.6}));m.receiveShadow=true;g.add(m)}
 const grd=(x,z)=>{let y=gy(x,z);for(const q of PZ)if(Math.hypot(x-q[0],z-q[1])<q[2])y=Math.max(y,q[3]+.3);for(const b of BR){const dx=x-b.x,dz=z-b.z,t=dx*b.ax+dz*b.az;if(Math.abs(t)<b.H&&Math.abs(dz*b.ax-dx*b.az)<b.w/2+.3)y=Math.max(y,b.y(t))}return y};
 Object.assign(XP,{X,Z,WL,RL,AC,at,cd,gy,grd,onP,PZ,BR,g,LR,pw,cMat,PAL,beam,bulbs});
 /* v176: 園内の自動運転車(依頼「ここに自動運転車は？」)。①の自動運転バスと同じ車体の2台が、丸い道を時速約10kmで回る。2か所で約15秒止まり、前に人(歩いているあなた)がいれば止まる。道と停留所は想像 */
 const cars=fdome.cars=[AC+.9,AC+.9+PI].map(a=>({a,v:0,w:0,m:new T.Matrix4()})),STP=[AC+.42,AC+PI-.42],Oc=new T.Object3D(),wr=a=>Math.atan2(Math.sin(a),Math.cos(a));let lc=null;
 const carT=t=>{const dt=lc==null?0:Math.min(.1,Math.max(0,t-lc));lc=t;cars.forEach((c,i)=>{let gap=1e9;const o=cars[1-i];let d=(wr(o.a-c.a)+PI*2)%(PI*2)*LR-6;gap=Math.min(gap,d);const W=XP.me;if(W){const r=Math.hypot(W[0],W[1]);if(Math.abs(r-LR)<2.3){const k=wr(Math.atan2(W[1],W[0])-c.a)*LR;if(k>0&&k<30)gap=Math.min(gap,k-4.2)}}
   if(c.w>0){c.w-=dt;c.v=0}else{for(const s0 of STP){const k=wr(s0-c.a)*LR;if(k>=0&&k<20&&c.ls!==s0){gap=Math.min(gap,k);if(k<.25){c.w=15;c.ls=s0}}}if(c.ls!=null&&Math.abs(wr(c.ls-c.a))*LR>3)c.ls=null;
    const vt=Math.min(2.8,Math.sqrt(Math.max(0,2*.8*(gap-.1))));c.v+=Math.max(-3*dt,Math.min(.7*dt,vt-c.v));if(c.v<.06&&gap>.15&&gap<1)c.v=.06;c.a+=Math.max(0,c.v)*dt/LR}
   const x=Math.cos(c.a)*LR,z=Math.sin(c.a)*LR,h=2/LR,x1=Math.cos(c.a+h)*LR,z1=Math.sin(c.a+h)*LR,x0=Math.cos(c.a-h)*LR,z0=Math.sin(c.a-h)*LR,y1=grd(x1,z1),y0=grd(x0,z0);Oc.position.set(X+x,(y0+y1)/2+.02,Z+z);Oc.lookAt(X+x+(x1-x0),Oc.position.y+(y1-y0),Z+z+(z1-z0));Oc.updateMatrix();c.m.copy(Oc.matrix)})};
 /* 丸い水路を行く小さな電動ボート(長さ約4.5m、白い船体・木の床・日よけの屋根)5艘。ゆっくり(約1m/秒)、右回りと左回り。人が2〜3人乗る(想像) */
 {const bL=[[new RoundedBoxGeometry(1.7,.62,4.5,2,.25).translate(0,.1,0),'#f2f2ee'],[new T.BoxGeometry(1.42,.06,3.8).translate(0,.42,0),'#9b7b58'],[new T.BoxGeometry(1.72,.08,4.4).translate(0,.4,0),'#2f6f8f'],
   [new T.BoxGeometry(1.6,.05,2.4).translate(0,1.95,-.3),'#e9e6dc'],...[[.72,.85],[-.72,.85],[.72,-1.45],[-.72,-1.45]].map(([x,z])=>[new T.CylinderGeometry(.025,.025,1.5,5).translate(x,1.2,z),'#c9ccce']),
   [new T.BoxGeometry(1.3,.35,.4).translate(0,.62,-1.6),'#3c4248'],[new T.BoxGeometry(1.3,.35,.4).translate(0,.62,.2),'#3c4248']];
  for(const[x,z,c]of[[-.35,-1.6,'#3d5a7a'],[.35,.2,'#b5654a'],[-.3,.2,'#e0d6c2']]){bL.push([new T.CylinderGeometry(.17,.15,.62,6).translate(x,1.05,z),c],[new T.SphereGeometry(.12,8,6).translate(x,1.48,z),'#c99a7a'])}
  const NB=5,bt=new T.InstancedMesh(mergeC(bL),new T.MeshStandardMaterial({vertexColors:true,roughness:.5,metalness:.1}),NB),Ob=new T.Object3D();bt.frustumCulled=false;g.add(bt);
  const BA=[...Array(NB)].map((_,i)=>[i*1.26+.3,i&1?1:-1]);
  Object.assign(XP,{carT,STP,cx:0});fdome.tick=t=>{carT(t+XP.cx);BA.forEach(([a0,d],i)=>{const a=a0+d*t*.0082,r=122+d*1.6;Ob.position.set(X+Math.cos(a)*r,WL-.2+Math.sin(t*1.3+i)*.04,Z+Math.sin(a)*r);Ob.rotation.set(0,-a+(d>0?0:PI),Math.sin(t*.9+i*2)*.02);Ob.updateMatrix();bt.setMatrixAt(i,Ob.matrix)});bt.instanceMatrix.needsUpdate=true}}
 // 細い骨組みのガラスのドーム(ひし形の細い線)。昼は空を映し、夜は内側が暖かく灯る
 const DR=RL+6,DY=.5;const dg=new T.SphereGeometry(DR,72,28,0,PI*2,0,PI/2);
 /* v99: 中の街が見えにくかったので、ガラスを澄ませる(色と映り込みを弱め、ほぼ透明に。骨組みの線も細く薄く) */
 const dm=new T.Mesh(dg,new T.MeshStandardMaterial({color:C('#eaf6ff'),roughness:.02,metalness:.5,envMapIntensity:.7,transparent:true,opacity:.045,depthWrite:false}));dm.scale.y=DY;dm.position.set(X,WL-.5,Z);dm.renderOrder=2;g.add(dm);
 const fr=new T.Mesh(dg,new T.ShaderMaterial({uniforms:{uN:U.night},transparent:true,depthWrite:false,
  vertexShader:'varying vec2 vU;void main(){vU=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:`uniform float uN;varying vec2 vU;void main(){float rows=12.;vec2 p=vec2(vU.x*84.,(1.-vU.y)*rows*2.);float l=0.;
   for(int i=0;i<2;i++){float f=i==0?p.x+p.y:p.x-p.y;float w=fwidth(f);l=max(l,1.-smoothstep(0.,w*1.3,abs(fract(f)-.5)*2.-1.+w*1.3));}
   float hr=fract(p.y*.5);float wr=fwidth(p.y*.5);l=max(l,(1.-smoothstep(wr*.6,wr*1.6,min(hr,1.-hr)))*.8);l*=1.-smoothstep(.82,.97,vU.y);
   float dw=max(fwidth(p.x),fwidth(p.y));l*=mix(1.,.18,smoothstep(.12,.55,dw));vec3 c=mix(vec3(.95,.97,1.),vec3(1.,.8,.55),uN);gl_FragColor=vec4(c,l*(.2-uN*.11));}`}));fr.scale.y=DY;fr.position.copy(dm.position);fr.renderOrder=3;g.add(fr);
 const gl=new T.Mesh(dg,new T.ShaderMaterial({uniforms:{uN:U.night},transparent:true,depthWrite:false,blending:T.AdditiveBlending,side:T.BackSide,
  vertexShader:'varying float vY;void main(){vY=uv.y;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:'uniform float uN;varying float vY;void main(){gl_FragColor=vec4(vec3(1.,.72,.42)*uN*.16*(1.-vY)*(1.-vY),1.);}'}));gl.scale.set(.985,DY*.985,.985);gl.position.copy(dm.position);g.add(gl);
 const ring=new T.Mesh(new T.TorusGeometry(DR,.9,6,120).rotateX(PI/2),wm);ring.position.set(X,WL-.2,Z);g.add(ring);
 // 有明へ: ガラスのチューブの橋(白い輪の骨と細い柱)と、縁のチューブの駅
 /* v96: 輪の都市の壁を抜けて、有明の岸まで、北の水路の船の上を高く渡る(桁下は約55mでレインボーブリッジと同じくらい。船が下を通れる高さ、想像) */
 const c=new T.CatmullRomCurve3([V(X-DR+2,9,Z),V(X-110,22,Z-6),V(X-330,44,Z-30),V(2900,56,700),V(2650,58,620),V(2450,42,550),V(2340,20,515),V(2270,9,495)]);
 g.add(new T.Mesh(new T.TubeGeometry(c,80,4.2,14,false),new T.MeshStandardMaterial({color:C('#cfe8f4'),roughness:.04,metalness:.9,transparent:true,opacity:.28,depthWrite:false,envMapIntensity:1.5})));
 g.add(new T.Mesh(new T.TubeGeometry(c,160,.3,3,false).translate(0,-3.6,0),flowMat(0x9fe6ff,.6,6)));
 const COL=[],NRb=44,rb=new T.InstancedMesh(new T.TorusGeometry(4.4,.28,4,20),wm,NRb),tn=V(0,0,0),o=new T.Object3D();
 for(let i=0;i<NRb;i++){const u=(i+.5)/NRb;c.getPointAt(u,o.position);c.getTangentAt(u,tn);o.lookAt(o.position.clone().add(tn));o.updateMatrix();rb.setMatrixAt(i,o.matrix);
  if(i%4===2){const p=o.position;const hh=p.y-4.4;COL.push(new T.CylinderGeometry(.6,1.1,hh+2,8).translate(p.x,hh/2-1,p.z))}}
 g.add(rb);if(COL.length)g.add(new T.Mesh(mergeGeometries(COL),wm));/* v127: チューブの柱を1回で描く */
 const st=new T.Mesh(new T.SphereGeometry(13,24,12,0,PI*2,0,PI/2),dm.material);st.scale.y=.7;st.position.set(X-DR-2,WL,Z);g.add(st);
 const stf=new T.Mesh(new T.SphereGeometry(13.1,24,12,0,PI*2,0,PI/2),fr.material);stf.scale.y=.7;stf.position.copy(st.position);g.add(stf);
 /* ホログラムのくじら(想像): ドームのてっぺんの映写の輪から、全長約250mの青く透けたザトウクジラの像を空に映す(v102で約2.5倍に)。
    海上都市の上(高さ約190m、半径約150mの円)をゆっくり回って泳ぎ(1周約1分45秒)、体と尾びれを上下にうねらせ、回る向きに体を少し曲げる。
    昼は青く透ける光の像(白くならないよう、色を重ねる描き方)、夜は縁が光り、体の中を光の線が尾へ流れ、後ろに光の粒の尾を引く。色は頭の水色から体の青、尾の紫へ
    v146: 泳ぎ方を本物のザトウクジラに合わせた。本物は尾びれを約4秒に1回打ち、尾の振れ幅(上下)は体長の約2割、1回打つごとに体長くらい進む
    (Journal of Experimental Biology 2019「ヒゲクジラの泳ぎの大きさ比べ」)。250mの像は大きさに合わせてゆっくり(約14秒に1回・上下約40m)、1回打つごとに体長の約半分進む。
    前は尾を小さく速く振りながらほとんど進まず、その場でもがいて見えた。あわせて遠いほど空気に霞む(街の灯りと同じ)。昼は本物の映写の光と同じく少し薄く、夜はくっきり */
 {const WLn=100,NS=72,NA=32,pos=[],idx=[],WS=2.5,WRc=150,WH=190;
  const rad=u=>u<.3?11.2*Math.pow(Math.sin(u/.3*PI/2),.62):u<.9?1.3+9.9*(.5+.5*Math.cos(PI*(u-.3)/.6)):1.3-(u-.9)*6;
  for(let i=0;i<=NS;i++){const u=i/NS,r=rad(u),xx=WLn/2-u*WLn,yc=-1.2*Math.sin(PI*Math.min(1,u/.5))+(u<.12?1.2*(1-u/.12):0);
   for(let j=0;j<=NA;j++){const a=j/NA*PI*2,sa=Math.sin(a);pos.push(xx,yc+r*sa*(sa>0?.78:.92),r*Math.cos(a))}}
  for(let i=0;i<NS;i++)for(let j=0;j<NA;j++){const q=i*(NA+1)+j;idx.push(q,q+NA+1,q+1,q+1,q+NA+1,q+NA+2)}
  const bd=new T.BufferGeometry();bd.setAttribute('position',new T.Float32BufferAttribute(pos,3));bd.setIndex(idx);
  const blade=(pts,y)=>{const sh=new T.Shape();sh.moveTo(pts[0][0],pts[0][1]);for(let k=1;k<pts.length;k++)sh.lineTo(pts[k][0],pts[k][1]);const ge=new T.ShapeGeometry(sh,6).rotateX(PI/2);ge.translate(0,y||0,0);ge.deleteAttribute('uv');return ge};
  // 尾びれ(はば約75m、後ろの縁はぎざぎざ)、長い胸びれ(長さ約70m、前の縁にこぶ)、小さな背びれ
  const fk=blade([[-46,0],[-49.5,3.5],[-54,9],[-59,13.5],[-63.5,16],[-62.6,13.2],[-61.2,11.4],[-60.6,9],[-59.2,7.4],[-58.6,5],[-57.4,3.2],[-56.4,0],[-57.4,-3.2],[-58.6,-5],[-59.2,-7.4],[-60.6,-9],[-61.2,-11.4],[-62.6,-13.2],[-63.5,-16],[-59,-13.5],[-54,-9],[-49.5,-3.5]],-.3);
  const pf=s=>{const ge=blade([[0,0],[-3,1.5*s],[-9,9*s],[-17,20*s],[-21,27*s],[-19.5,28.4*s],[-17.4,26.6*s],[-15.6,24.8*s],[-13.4,21.8*s],[-11.6,19.6*s],[-9.2,15.6*s],[-6.8,12.4*s],[-4,8.4*s],[3,1.6*s]]);ge.rotateX(-.45*s).translate(18,-5.5,0);return ge};
  const df=new T.BufferGeometry().setFromPoints([V(-20,6.8,0),V(-26,10.2,0),V(-27.5,6,0),V(-20,6.8,0),V(-27.5,6,0),V(-24,5.6,0)]);
  const FN=[bd,fk,pf(1),pf(-1)].map(q=>{if(q.attributes.normal)q.deleteAttribute('normal');return q.toNonIndexed()});
  const wg2=mergeGeometries([...FN,df]);wg2.computeVertexNormals();
  const VS=`uniform float uT,uR;varying vec3 vN,vV,vP;${FOGV}void main(){vec3 p=position;float xn=clamp((50.-p.x)/100.,0.,1.);
    p.y+=8.*pow(xn,2.2)*sin(uT*.45-xn*3.2)-2.4*xn*sin(uT*.45)+1.2*(1.-xn)*sin(uT*.45+1.);p.z+=p.x*p.x/(2.*uR);vP=position;
    vec4 mv=modelViewMatrix*vec4(p,1.);vN=normalize(normalMatrix*normal);vV=-mv.xyz;gl_Position=projectionMatrix*mv;${FOGVS}}`;
  const UNI={uT:U.time,uN:U.night,uR:{value:WRc/WS}};
  // 本体: 色を重ねて描く(昼でも青く見える)
  const hm=new T.ShaderMaterial({uniforms:fogU(UNI),fog:true,transparent:true,depthWrite:false,side:T.DoubleSide,vertexShader:VS,
   fragmentShader:`uniform float uT,uN;varying vec3 vN,vV,vP;${FOGP}
    float ln(float f,float k){float w=fwidth(f);return 1.-min(abs(fract(f-.5)-.5)/max(w*k,1e-4),1.);}
    void main(){float xn=clamp((50.-vP.x)/100.,0.,1.),fr=pow(max(1.-abs(dot(normalize(vN),normalize(vV))),0.),1.7);
     vec3 c=mix(mix(vec3(.38,.95,1.),vec3(.16,.5,1.),smoothstep(.05,.5,xn)),vec3(.58,.38,1.),smoothstep(.5,.98,xn));
     float gr=max(ln(vP.x/3.4,1.1)*.55,ln(atan(vP.y,vP.z)/6.2832*28.,1.1)*.4);
     float gv=step(vP.y,-1.5)*ln(vP.z*.85,1.2)*.75*(1.-smoothstep(.12,.46,xn));
     float fw=pow(.5+.5*sin(vP.x*.32+uT*2.),8.),st=pow(.5+.5*sin(atan(vP.y,vP.z)*7.+vP.x*.08),14.);
     float sc=.8+.2*sin(vP.y*2.2-uT*4.);
     float bnd=0.;
     float fl=1.;/* v114: 1秒に約6回のちらつきと、ときどき走る乱れの帯をやめた(チカチカして見えるので) */
     float a=clamp(((.2+fr*.7+gr*.35+gv)*sc+fw*.3+st*fw*.4)*fl+bnd*.35,0.,1.)*mix(.5,.62,uN),fk=fogK();
     vec3 col=c*(.75+.5*fr)+vec3(.75,1.,1.)*(gr*.35+gv*.4+fw*.45+bnd*.3);gl_FragColor=vec4(mix(col*(1.-uN*.12),fogC(),fk*.55),a*(1.-fk*.7));}`});
  // 夜のかがやき: 縁と流れる光だけを足す
  const hg=new T.ShaderMaterial({uniforms:fogU(UNI),fog:true,transparent:true,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide,vertexShader:VS,
   fragmentShader:`uniform float uT,uN;varying vec3 vN,vV,vP;${FOGP}void main(){float xn=clamp((50.-vP.x)/100.,0.,1.),fr=pow(max(1.-abs(dot(normalize(vN),normalize(vV))),0.),2.4);
     vec3 c=mix(mix(vec3(.4,.95,1.),vec3(.2,.55,1.),smoothstep(.05,.5,xn)),vec3(.62,.4,1.),smoothstep(.5,.98,xn));
     float fw=pow(.5+.5*sin(vP.x*.32+uT*2.),8.);gl_FragColor=vec4(c*(fr*.55+fw*.14)*uN*(1.-fogK()*.85),1.);}`});
  const wg=new T.Group();wg.scale.setScalar(WS);const wm1=new T.Mesh(wg2,hm),wm2=new T.Mesh(wg2,hg);wm1.renderOrder=6;wm2.renderOrder=7;wg.add(wm1,wm2);wg.rotation.order='YXZ';g.add(wg);
  // 体の中をただよう光の粒
  const SPp=[];for(let i=0;i<700;i++){const u=lrr(.02,.92),r=rad(u)*Math.sqrt(lr())*.9,a=lr()*PI*2;SPp.push(WLn/2-u*WLn,Math.sin(a)*r*.8,Math.cos(a)*r)}
  const sb=new T.BufferGeometry();sb.setAttribute('position',new T.Float32BufferAttribute(SPp,3));
  wg.add(new T.Points(sb,new T.ShaderMaterial({uniforms:fogU({uT:U.time,uN:U.night,uR:UNI.uR,uS:{value:dotTex}}),fog:true,transparent:true,depthWrite:false,blending:T.AdditiveBlending,
   vertexShader:`uniform float uT,uR;varying float vA;${FOGV}void main(){vec3 p=position;float xn=clamp((50.-p.x)/100.,0.,1.);p.y+=8.*pow(xn,2.2)*sin(uT*.45-xn*3.2)-2.4*xn*sin(uT*.45)+1.2*(1.-xn)*sin(uT*.45+1.)+sin(uT*.7+p.x)*.6;p.z+=p.x*p.x/(2.*uR);
    vec4 mv=modelViewMatrix*vec4(p,1.);vA=.5+.5*sin(uT*2.3+p.x*1.7+p.z*3.1);gl_PointSize=clamp(1800./-mv.z,1.5,8.);gl_Position=projectionMatrix*mv;${FOGVS}}`,
   fragmentShader:`uniform sampler2D uS;uniform float uN;varying float vA;${FOGP}void main(){float a=texture2D(uS,gl_PointCoord).a*vA*(.35+.2*uN)*(1.-fogK()*.85);gl_FragColor=vec4(vec3(.42,.78,1.)*a,1.);}`})));
  // 後ろに引く光の粒の尾(泳いだ道すじに残り、だんだん薄れて下へ落ちる)
  {const N=MOB?700:1200,TP=[],TK=[];for(let i=0;i<N;i++){TP.push(lrr(-1,1),lrr(-1,1),lrr(-1,1));TK.push(Math.pow(lr(),1.4))}
   const tb=new T.BufferGeometry();tb.setAttribute('position',new T.Float32BufferAttribute(TP,3));tb.setAttribute('k',new T.Float32BufferAttribute(TK,1));
   const tp=new T.Points(tb,new T.ShaderMaterial({uniforms:fogU({uT:U.time,uN:U.night,uS:{value:dotTex},uC:{value:V(X,WH,Z)},uRc:{value:WRc}}),fog:true,transparent:true,depthWrite:false,
    vertexShader:`uniform float uT,uRc;uniform vec3 uC;attribute float k;varying float vA;varying vec3 vC;${FOGV}void main(){float kk=fract(k+uT*.02);
     float a=uT*.06-1.-kk*1.5;vec3 p=uC+vec3(cos(a)*uRc,5.*sin((uT-kk*30.)*.21)-kk*kk*45.,sin(a)*uRc)+position*(3.+kk*26.);
     vec4 mv=modelViewMatrix*vec4(p,1.);vA=(1.-kk)*(.55+.45*sin(uT*3.+position.x*40.));vC=mix(vec3(.55,.4,1.),vec3(.35,.85,1.),kk);gl_PointSize=clamp(2600./-mv.z,1.5,9.);gl_Position=projectionMatrix*mv;${FOGVS}}`,
    fragmentShader:`uniform sampler2D uS;uniform float uN;varying float vA;varying vec3 vC;${FOGP}void main(){float a=texture2D(uS,gl_PointCoord).a*vA*mix(.55,.5,uN)*(1.-fogK()*.8);gl_FragColor=vec4(vC*.9,a);}`}));
   tp.frustumCulled=false;g.add(tp)}
  // ドームのてっぺんの映写の輪と、くじらの泳ぐ円へ広がる淡い光の筒
  const TY=WL-.5+DR*DY;
  g.add(new T.Mesh(mergeC([[new T.CylinderGeometry(5.5,6.5,1.6,32).translate(0,.8,0),'#eef1f2'],[new T.CylinderGeometry(3.2,3.2,.6,24).translate(0,1.8,0),'#2a3138']]).translate(X,TY-.4,Z),new T.MeshStandardMaterial({vertexColors:true,roughness:.3,metalness:.5})));
  g.add(new T.Mesh(new T.CircleGeometry(3,24).rotateX(-PI/2).translate(X,TY+2.15,Z),glow(0x8fdcff,.9)));
  g.add(new T.Mesh(new T.CylinderGeometry(WRc+20,3,WH-TY,64,1,true).translate(X,(WH+TY)/2,Z),new T.ShaderMaterial({uniforms:{uT:U.time,uN:U.night},transparent:true,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide,
   vertexShader:'varying vec2 vU;void main(){vU=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
   fragmentShader:'uniform float uT,uN;varying vec2 vU;void main(){float s=.6+.4*sin(vU.y*60.-uT*3.);float a=(1.-vU.y)*vU.y*4.*.04*s*uN*(.6+.4*step(.5,fract(vU.x*48.)));gl_FragColor=vec4(vec3(.3,.7,1.)*a,1.);}'})));
  PK.push(t=>{const a=t*.06,dx=-Math.sin(a),dz=Math.cos(a);wg.position.set(X+Math.cos(a)*WRc,WH+5*Math.sin(t*.21),Z+Math.sin(a)*WRc);wg.rotation.set(-.1,Math.atan2(-dz,dx),.04*Math.cos(t*.21))})}
 {const t0=fdome.tick;fdome.tick=t=>{t0(t);for(const f of PK)f(t)}}
 if(window.REFL_HIDE)REFL_HIDE.push(fr,gl)})();
// 美しい超高層: 断面(丸・角の丸い四角・三つ葉)、上へ細くなる形、ゆるいねじれ、細く尖る頂部。縦の方立て(3.6m)と階(4.2m)を描き、夜は窓が灯る
function towerGeo(o){const h=o.h,r=o.r,sq=o.sq||2,lo=o.lobes||0,la=o.la||0,asp=o.asp||1,tw=o.tw||0,tp=o.taper||.3,cr=o.crown||.1,seg=o.seg||64,rows=o.rows||90;
 const pos=[],uv=[],idx=[];const pl=[];let per=0,pp=null;
 for(let i=0;i<=seg;i++){const th=i/seg*PI*2,c=Math.cos(th),s=Math.sin(th);let k=Math.pow(Math.pow(Math.abs(c),sq)+Math.pow(Math.abs(s),sq),-1/sq);k*=1+la*Math.cos(lo*th);
  const p=[c*k*r*asp,s*k*r];if(pp)per+=Math.hypot(p[0]-pp[0],p[1]-pp[1]);pp=p;pl.push(p)}
 const cols=Math.max(8,Math.round(per/3.6));
 for(let j=0;j<=rows;j++){const t=j/rows,y=t*h;let sc=(1-tp*Math.pow(t,o.tpe||1.4))*(1+.035*Math.sin(PI*t));
  if(t>1-cr){const q=Math.min(1,(t-(1-cr))/cr);sc*=Math.pow(Math.max(0,Math.cos(q*PI/2)),.75)}
  const a=tw*(t*t*(3-2*t)),ca=Math.cos(a),sa=Math.sin(a);
  for(let i=0;i<=seg;i++){const[x,z]=pl[i];const X=x*sc,Z=z*sc;pos.push(X*ca-Z*sa,y,X*sa+Z*ca);uv.push(i/seg*cols,y,t)}}
 for(let j=0;j<rows;j++)for(let i=0;i<seg;i++){const a=j*(seg+1)+i,b=a+seg+1;idx.push(a,b,a+1,a+1,b,b+1)}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('aT',new T.Float32BufferAttribute(uv,3));g.setIndex(idx);g.computeVertexNormals();g.userData.tw=o;return g}
function towerMat(tint,green,warm){const m=new T.MeshStandardMaterial({color:C(tint||'#5f7f93'),roughness:.07,metalness:.92,envMapIntensity:1.25});m.extensions={derivatives:true};m.customProgramCacheKey=()=>'tw'+(green?1:0)+(warm?1:0);
 m.onBeforeCompile=s=>{s.uniforms.uNight=U.night;s.uniforms.uTime=U.time;
  s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute vec3 aT;varying vec3 vT;varying float vModelX;').replace('#include <begin_vertex>','#include <begin_vertex>\nvT=aT;vModelX=modelMatrix[3].x+modelMatrix[3].z;');
  s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vT;varying float vModelX;uniform float uNight,uTime;float th1(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}')
  .replace('#include <normal_fragment_maps>','#include <normal_fragment_maps>\n{vec2 c2=floor(vec2(vT.x,vT.y/4.2));normal=normalize(normal+vec3(th1(c2)-.5,th1(c2+7.)-.5,0.)*.05);}')
  .replace('#include <lights_fragment_maps>',`#include <lights_fragment_maps>
  /* v120: 本物のガラスの超高層は、上の階には空が映り、下の階には向かいの街や地面が映って暗く見える。下から約150mまでの映り込みを少し暗く・灰色寄りに */
  #ifdef RE_IndirectSpecular
  radiance*=mix(vec3(.5,.52,.54),vec3(1.),smoothstep(8.,150.,vT.y));
  #endif`).replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
  {float fl=vT.y/4.2;float fx=fract(vT.x),fy=fract(fl);
   float aa=clamp(max(fwidth(vT.x),fwidth(fl))*3.-.4,0.,1.);
   float mul=smoothstep(.86,.95,abs(fx-.5)*2.);float fin=step(.5,1.-abs(mod(floor(vT.x)+.5,6.)-.5)/.5)*mul;
   float spd=1.-smoothstep(.12,.2,fy);
   float mE=mix(mul*.85,.14,aa),sE=mix(spd*(1.-mul)*.9,.18,aa),edge=mE;
   vec3 metal=vec3(.80,.84,.86),spc=vec3(.16,.19,.22);vec2 cell=floor(vec2(vT.x,fl));float pv=th1(cell*1.7+3.1);
   float gb=${green?'step(.82,fract(fl/7.))*(1.-step(.97,fract(fl/7.)))':'0.'};
   vec3 base=diffuseColor.rgb*mix(.75,1.15,vT.z)*(.92+.16*pv);
   float mfl=mod(floor(fl),21.);float mch=step(15.5,mfl)*step(mfl,17.5)*step(18.,floor(fl))*(1.-gb);
   diffuseColor.rgb=mix(mix(base,spc,sE),metal,mE)*mix(.65,1.,smoothstep(0.,26.,vT.y));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.20,.33,.17)*(.7+.6*th1(floor(vec2(vT.x*.5,fl)))),gb);
   metalnessFactor=mix(mix(metalnessFactor,.3,sE),.6,mE);metalnessFactor*=1.-gb;roughnessFactor=mix(mix(roughnessFactor,.22,sE),.32,mE);roughnessFactor=mix(roughnessFactor,.95,gb);
   /* 設備階: 本物の超高層と同じく、約20階ごとに2階分、窓のない空調・避難の階。横長のガラリ(細い羽板)で、夜も暗い */
   diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.36,.39,.41)*(.78+.4*mix(step(.45,fract(fl*7.)),.55,aa))*(1.-mul*.25),mch);metalnessFactor=mix(metalnessFactor,.45,mch);roughnessFactor=mix(roughnessFactor,.5,mch);
   /* v113: 夜の窓をリアルに。本物の超高層の夜景と同じく、1窓ずつバラバラではなく「同じ階の同じ会社(住まいは1戸)」の窓がまとまって灯る。
      明かりは天井から: 窓の上ほど明るい。ところどころブラインドが半分おりている。遠くからは階ごとの帯に見える */
   float zw=${warm?'3.':'9.'},zh=${warm?'1.':'2.'};vec2 zk=vec2(floor(vT.x/zw),floor(fl/zh));float zr=th1(zk*1.37+5.3);
   float zOn=step(${warm?'.45':'.5'},zr);float rr=th1(cell);
   float lit=mix(step(.94,rr),step(.1,rr),zOn)*(1.-spd)*(1.-mul)*(1.-gb)*(1.-mch);
   float bl=step(.72,th1(cell+11.))*smoothstep(.55,.6,fy)*(.55+.3*th1(cell+3.));
   float lv=lit*(.5+.35*th1(zk+2.)+.15*rr)*mix(.72,1.15,smoothstep(.15,.95,fy))*(1.-bl);
   vec3 wc=${warm?'mix(vec3(1.,.74,.48),vec3(1.,.88,.7),th1(cell+5.))':'mix(vec3(.96,.95,.9),vec3(1.,.86,.66),step(.8,th1(zk+9.)))'};
   float az=clamp(max(fwidth(vT.x/zw),fwidth(fl/zh))*3.-.4,0.,1.);float far=mix(zOn*.62+.05,.36,az)*(1.-mch)*(1.-gb);
   /* v157: 夜の光り方をSFらしく(依頼「タワーの光り方が気に食わない、もっとSFチックに」)。窓の灯りが白・灰のまだらの四角になって迷彩柄に見えていたので、
      窓はごく控えめにして暗いガラスの塔身に。縦の骨に沿う細い光の筋、約60mごとの細い光の輪、下から上へゆっくり昇る光の脈(約25秒で1回、塔ごとに少しずらす)で見せる。
      白飛びしないよう明るさは抑え、点滅はしない */
   totalEmissiveRadiance+=uNight*mix(lv,far*.55,aa)*wc*.16*(1.-smoothstep(.9,.97,vT.z));
   totalEmissiveRadiance+=(1.-uNight)*lit*(1.-aa)*vec3(.9,.95,1.)*.018;
   {float ph=fract(uTime*.04+th1(vec2(floor(vModelX*.01),3.)));float pz=vT.z-ph;float pls=exp(-pz*pz*160.)+.35*exp(-pz*pz*12.);
    float ln=mix(fin,.16*mul+.05,aa);
    float rf=fract(fl/14.);float ring=(1.-smoothstep(.0,.05,abs(rf-.5)*2.-.9))*step(2.,fl)*(1.-mch);ring=mix(ring,.08,clamp(fwidth(fl/14.)*8.-.5,0.,1.));
    vec3 cy=vec3(.45,.8,1.);
    totalEmissiveRadiance+=uNight*cy*(ln*(.22+.55*pls)+ring*(.18+.3*pls))*(1.-gb*.7);
    totalEmissiveRadiance+=uNight*cy*pls*.05*(1.-mul);}
   totalEmissiveRadiance+=uNight*smoothstep(.9,1.,vT.z)*vec3(.6,.85,1.)*.38;
   totalEmissiveRadiance+=uNight*gb*vec3(1.,.85,.55)*.12;}`)};return m}
const towerSites=[328,1180,1171,900].map(siteOf).filter(Boolean);
const sft=item({p:2,y:2065,name:'しなやかな超高層',fact:'青海ふ頭の倉庫や有明の低い建物のあった場所に建つ超高層(想像)。断面は丸・角の丸い四角・三つ葉で、上へゆるくねじれながら細くなる。外装はガラスと細い方立て、1棟は7階ごとに木を植えたテラス',lab:V(towerSites[0].x,560,towerSites[0].z),view:vw(1200,200,200,-1500,700,1600),sites:towerSites.map(s=>s.b)});
const SKY=[];
(()=>{const g=sft.g;const T4=[{h:480,r:30,lobes:3,la:.16,sq:2,tw:PI*.45,taper:.42,crown:.14,tint:'#6b8ea3'},{h:380,r:27,sq:4,tw:PI*.32,taper:.28,crown:.1,tint:'#7b8f9c',green:1},{h:330,r:20,sq:2,asp:1.5,tw:0,taper:.18,crown:.08,tint:'#55788c',twin:1},{h:420,r:28,lobes:4,la:.08,sq:2.6,tw:-PI*.3,taper:.36,crown:.13,tint:'#8199a6',warm:1}];
 towerSites.forEach((s,i)=>{const o=T4[i];const mt=towerMat(o.tint,o.green,o.warm);
  const add=(dx,dz,ry,hs)=>{const m=new T.Mesh(towerGeo(Object.assign({},o,{h:o.h*(hs||1)})),mt);m.position.set(s.x+dx,s.y,s.z+dz);m.rotation.y=ry;m.castShadow=m.receiveShadow=true;g.add(m);towerEntr(m,o.lobes||2,Math.min(1,Math.max(.6,o.r/30)));return m};
  if(o.twin){add(-34,0,.2,1);add(34,0,.2,.88);for(const y of[.42,.66]){box(44,9,12,M.glass,s.x,s.y+o.h*y,s.z,.2,g);
   /* 2つの塔をつなぐ空中の渡り廊下: 本物と同じく、上と下の白い床の帯と、約3mごとの縦の方立て */
   const L=[[new T.BoxGeometry(44.4,.7,12.4).translate(0,4.6,0),'#e6eaec'],[new T.BoxGeometry(44.4,1,12.4).translate(0,-4.7,0),'#e6eaec'],[new T.BoxGeometry(44.2,.18,12.2).translate(0,0,0),'#cfd5d9']];
   for(let x=-21;x<=21;x+=3)for(const z of[6.05,-6.05])L.push([new T.BoxGeometry(.14,9,.12).translate(x,0,z),'#b9c0c5']);
   const sb=new T.Mesh(mergeC(L),new T.MeshStandardMaterial({vertexColors:true,roughness:.35,metalness:.5}));sb.position.set(s.x,s.y+o.h*y,s.z);sb.rotation.y=.2;sb.castShadow=true;g.add(sb)}}
  else add(0,0,i*.7);
  SKY.push(new T.CylinderGeometry(.25,1.1,36,6).translate(s.x+(o.twin?-34:0),s.y+o.h+16,s.z))});
 /* v132: 頂部の細い針4本を1つにまとめて描く */g.add(new T.Mesh(mergeGeometries(SKY),M.steel));
 // 足もとの広場: 水盤と並木
 /* 本物の超高層の公開空地と同じく: 60cm角の石の舗装(1枚ずつ色むら、10mごとに濃い帯)、水盤は石の縁で囲み水面は少し下、外まわりに並木 */
 const pzM=new T.MeshStandardMaterial({color:C('#cbc6ba'),roughness:.85});pzM.customProgramCacheKey=()=>'sftpz';
 pzM.onBeforeCompile=sh=>{sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vPz;').replace('#include <project_vertex>','#include <project_vertex>\nvPz=(modelMatrix*vec4(transformed,1.)).xyz;');
  sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vPz;float hz(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}').replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
  {vec2 q=vPz.xz/.6;vec2 f=abs(fract(q)-.5)*2.;float w=fwidth(q.x)+fwidth(q.y);float jt=smoothstep(.9,.97,max(f.x,f.y))*(1.-clamp(w*1.5-.3,0.,1.));
   float bd=step(.88,fract(vPz.x/10.))+step(.88,fract(vPz.z/10.));diffuseColor.rgb*=(.9+.16*hz(floor(q)))*(1.-.22*min(bd,1.))*(1.-.18*jt);}`)};
 const cpM=new T.MeshStandardMaterial({color:C('#d9d4c9'),roughness:.7});
 const tG=mergeC([[new T.CylinderGeometry(.16,.24,3,6).translate(0,1.5,0),'#6b5642'],[new T.IcosahedronGeometry(1.8,1).translate(0,4.3,0),'#ffffff'],[new T.IcosahedronGeometry(1.3,1).translate(.9,3.6,.5),'#ffffff'],[new T.IcosahedronGeometry(1.2,1).translate(-.8,3.8,-.6),'#ffffff']]);
 const tM=new T.MeshStandardMaterial({roughness:.9,vertexColors:true,flatShading:true});tM.customProgramCacheKey=()=>'crowd';
 tM.onBeforeCompile=sh=>{sh.vertexShader=sh.vertexShader.replace('#include <color_vertex>','#include <color_vertex>\n#if defined(USE_INSTANCING_COLOR)&&defined(USE_COLOR)\nvColor.xyz=color.xyz*mix(vec3(1.),instanceColor.xyz,step(.99,color.r*color.g*color.b));\n#endif')};
 const BR=[],CB=[],SPATH=[],TCs=['#4d7a3e','#5f8a45','#3f6b3a','#6f9550','#7a8f4a'].map(C),NPT=36,trs=new T.InstancedMesh(tG,tM,NPT*towerSites.length),Mt=new T.Matrix4(),Qt=new T.Quaternion(),Et=new T.Euler();let ti=0;
 const PZ=[],WB=[],PZE=[],PZG=[];towerSites.forEach(s=>{PZ.push(new T.CircleGeometry(70,64).rotateX(-PI/2).translate(s.x,s.y+.15,s.z));
  WB.push(new T.RingGeometry(52.4,59.6,64).rotateX(-PI/2).translate(s.x,s.y+.1,s.z));
  /* v159: 広場が航空写真の上に円盤を貼っただけに見えていたので、本物の公開空地と同じく外まわりを縁石(高さ約30cm)と幅約3mの植え込みで区切る */
  PZE.push(new T.CylinderGeometry(70.4,70.6,.6,96,1,true).translate(s.x,s.y+.05,s.z),new T.RingGeometry(70,70.6,96).rotateX(-PI/2).translate(s.x,s.y+.36,s.z));PZG.push(new T.RingGeometry(66.8,70,96).rotateX(-PI/2).translate(s.x,s.y+.3,s.z));
  CB.push([s.x,s.y,s.z]);
  /* 水盤を渡る石の橋(幅6m): 入口の向きごとに1本。広場の外から橋を渡って入口へ歩く人 */
  for(const[dx,dz]of(ENT||[])){if(Math.hypot(dx-s.x,dz-s.z)>90)continue;const an=Math.atan2(dz-s.z,dx-s.x),ca=Math.cos(an),sa=Math.sin(an);BR.push([10.6,.32,6,s.x+ca*56,s.y+.22,s.z+sa*56,-an]);
   for(const sd of[-2.85,2.85])BR.push([10.6,.5,.3,s.x+ca*56-sa*sd,s.y+.6,s.z+sa*56+ca*sd,-an]);SPATH.push([s.x+ca*70,s.z+sa*70,dx,dz,s.y+.2,-sa,ca])}
  for(let k=0;k<NPT;k++){const a=k/NPT*PI*2+.05,k2=.85+rnd()*.35;Mt.compose(V(s.x+Math.cos(a)*65,s.y+.1,s.z+Math.sin(a)*65),Qt.setFromEuler(Et.set(0,rnd()*PI*2,0)),V(k2,k2,k2));trs.setMatrixAt(ti,Mt);trs.setColorAt(ti++,TCs[(rnd()*5)|0])}});
 trs.castShadow=true;g.add(trs);
 /* v132: 広場の石の床4つと水盤4つを、それぞれ1つにまとめて描く */{const p=new T.Mesh(mergeGeometries(PZ),pzM);p.receiveShadow=true;g.add(p,new T.Mesh(mergeGeometries(WB),new T.MeshStandardMaterial({color:C('#2f5b6c'),roughness:.05,metalness:.3})))}
 {const e=new T.Mesh(mergeGeometries(PZE.map(x=>x.index?x.toNonIndexed():x)),cpM);e.receiveShadow=true;g.add(e);
  const gm2=new T.MeshStandardMaterial({color:C('#5d7f45'),roughness:.95});gm2.customProgramCacheKey=()=>'pzg';gm2.onBeforeCompile=sh=>{sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vPg;').replace('#include <project_vertex>','#include <project_vertex>\nvPg=(modelMatrix*vec4(transformed,1.)).xyz;');
   sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vPg;').replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\n{float n=fract(sin(dot(floor(vPg.xz*.8),vec2(12.9898,78.233)))*43758.5453);diffuseColor.rgb*=.82+.3*n;}')};
  const gr=new T.Mesh(mergeGeometries(PZG),gm2);gr.receiveShadow=true;g.add(gr)}
 /* v125: 軽くする: 水盤の縁石(塔ごとに4つ)と石の橋(橋ごとに3つ)を、別々の部品から1つずつのまとめ描きに(見た目は同じ、描く回数が約50回減る) */
 {const o=new T.Object3D(),bm=new T.InstancedMesh(BX,cpM,BR.length);BR.forEach(([w,h,d,x,y,z,ry],i)=>{o.position.set(x,y,z);o.rotation.set(0,ry,0);o.scale.set(w,h,d);o.updateMatrix();bm.setMatrixAt(i,o.matrix)});g.add(bm);
  for(const[r0,r1]of[[51.8,52.4],[59.6,60.2]])for(const[ge,dy]of[[new T.CylinderGeometry(r1,r1,.45,64,1,true),.1],[new T.RingGeometry(r0,r1,64).rotateX(-PI/2),.33]]){const im=new T.InstancedMesh(ge,cpM,CB.length);
   CB.forEach(([x,y,z],i)=>{o.position.set(x,y+dy,z);o.rotation.set(0,0,0);o.scale.set(1,1,1);o.updateMatrix();im.setMatrixAt(i,o.matrix)});g.add(im)}}
 /* 広場の街灯: 本物の公開空地と同じく、高さ約4.5mの細い柱に丸い灯具。並木のあいだに約11mごと、夜だけ灯り足もとに丸い明るみ */
 {const NLP=18*towerSites.length,lg=mergeC([[new T.CylinderGeometry(.06,.09,4.5,6).translate(0,2.25,0),'#3c4246'],[new T.CylinderGeometry(.32,.22,.35,10).translate(0,4.6,0),'#3c4246']]),
   lp=new T.InstancedMesh(lg,new T.MeshStandardMaterial({vertexColors:true,roughness:.5,metalness:.5}),NLP),lh=new T.InstancedMesh(new T.CylinderGeometry(.28,.28,.08,10),glow(0xffe9c8,1),NLP),
   pl=new T.InstancedMesh(new T.PlaneGeometry(10,10).rotateX(-PI/2),glow(0xffe2b8,.3),NLP),o=new T.Object3D();pl.material.map=dotTex;let li=0;
  towerSites.forEach(s=>{for(let k=0;k<18;k++){const a=(k+.5)/18*PI*2+.05,x=s.x+Math.cos(a)*63,z=s.z+Math.sin(a)*63;o.position.set(x,s.y+.15,z);o.updateMatrix();lp.setMatrixAt(li,o.matrix);
   o.position.y=s.y+4.38;o.updateMatrix();lh.setMatrixAt(li,o.matrix);o.position.y=s.y+.2;o.updateMatrix();pl.setMatrixAt(li++,o.matrix)}});
  lp.castShadow=true;g.add(lp,lh,pl);NIGHT.push([lh,.75],[pl,.3*.75])}
 if(SPATH.length){const tk=crowd(g,MOB?40:80,()=>{const[ox,oz,dx,dz,y,nx,nz]=SPATH[(rnd()*SPATH.length)|0],w=rr(-1.8,1.8),w2=rr(-8,8),a=[ox+nx*w2,oz+nz*w2],b=[dx+nx*w*.6,dz+nz*w*.6];return rnd()<.55?[...a,...b,y]:[...b,...a,y]});sft.tick=t=>tk(t)}})();
const ringPts=[...towerSites.map(s=>V(s.x,0,s.z))];
const lanes=item({p:2,y:2070,name:'空中の道路',fact:'超高層どうしを高さ約200mの空中の道でつなぎ、小さな乗り物が走る',lab:V(1300,260,0),view:vw(1300,200,0,-900,350,900)});
let pods=null;
(()=>{const g=lanes.g;/* v118: 道が塔の端をかすめたり、ふたごの塔のすき間(約8m)を幅14mで抜けて壁に食いこんでいたので、塔のまん中を通す */const pts=[V(1044,200,722),V(1650,215,900),V(1500,190,-300),V(760,205,-800),V(690,210,-402),V(400,195,300)];
 const c=new T.CatmullRomCurve3(pts,true,'catmullrom',.5),NS=480,FR=[],up=V(0,1,0);lanes.curve=c;
 for(let i=0;i<=NS;i++){const u=i/NS,p=c.getPointAt(u%1),t=c.getTangentAt(u%1);const s=V(0,0,0).crossVectors(t,up).normalize();FR.push([p,s])}
 // 断面を曲線にそって押し出す(角ごとに頂点を分けて、面がくっきり見えるように)
 const ext=(prof,closed,uvx)=>{const P=[],N=[],UV=[],I=[];const m=closed?prof.length:prof.length-1;
  for(let k=0;k<m;k++){const a=prof[k],b=prof[(k+1)%prof.length];const base=P.length/3;
   for(let i=0;i<=NS;i++){const [p,s]=FR[i];for(const q of[a,b]){P.push(p.x+s.x*q[0],p.y+q[1],p.z+s.z*q[0]);UV.push(uvx?i/NS*uvx:i/NS,q===a?0:1)}
    if(i<NS){const j=base+i*2;I.push(j,j+2,j+1,j+1,j+2,j+3)}}}
  const ge=new T.BufferGeometry();ge.setAttribute('position',new T.Float32BufferAttribute(P,3));ge.setAttribute('uv',new T.Float32BufferAttribute(UV,2));ge.setIndex(I);ge.computeVertexNormals();return ge};
 // 道の床(幅14m・厚さ1.4m)と、下の箱桁(幅8m)。上は明るいグレーの舗装、横と下は白い鋼
 const dm=new T.MeshStandardMaterial({color:C('#e6ecef'),roughness:.5,metalness:.28});/* v121: 白い塗装の鋼らしく艶をおさえる */
 g.add(new T.Mesh(ext([[-7,0],[7,0],[7,-1.4],[4,-1.4],[4,-3.4],[-4,-3.4],[-4,-1.4],[-7,-1.4]],true),dm));
 /* 舗装: 本物の道路と同じく、白いペンキの外側線(実線)と中央の線(5m塗って5m空ける破線)、アスファルトの細かいむら。柱の上ごとに幅約45cmの鋼の伸縮継手(高架道路のつなぎ目) */
 const tpM=new T.MeshStandardMaterial({color:C('#5b6168'),roughness:.85});tpM.customProgramCacheKey=()=>'skyrd';const LEN=c.getLength();
 tpM.onBeforeCompile=sh=>{sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nvarying vec2 vRd;').replace('#include <begin_vertex>','#include <begin_vertex>\nvRd=uv;');
  sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nvarying vec2 vRd;float hr2(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}').replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
  {float x=mix(6.6,-6.6,vRd.y),l=vRd.x*${LEN.toFixed(1)};float ed=step(abs(abs(x)-6.),.08);float cn=step(abs(x),.08)*step(.5,fract(l/10.));
   float pt=max(ed,cn);diffuseColor.rgb*=.9+.14*hr2(floor(vec2(l,x)*3.));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.88,.88,.85),pt*.9);roughnessFactor=mix(roughnessFactor,.6,pt);
   float jd=abs(fract(vRd.x*24.+.5)-.5)*${(LEN/24).toFixed(1)};float jn=step(jd,.22)*step(abs(x),6.9);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.42,.44,.46)+.08*step(.5,fract(x*2.5)),jn);roughnessFactor=mix(roughnessFactor,.45,jn);metalnessFactor=mix(metalnessFactor,.7,jn);}`)};
 const top=new T.Mesh(ext([[6.6,.02],[-6.6,.02]],false),tpM);g.add(top);
 // ふちのガラスの手すり(高さ1.2m)と、その上の細い金属の笠木
 g.add(new T.Mesh(ext([[7,0],[7,1.2]],false),new T.MeshStandardMaterial({color:C('#cfefff'),roughness:.05,metalness:.3,transparent:true,opacity:.28,depthWrite:false,side:T.DoubleSide})));
 g.add(new T.Mesh(ext([[-7,1.2],[-7,0]],false),new T.MeshStandardMaterial({color:C('#cfefff'),roughness:.05,metalness:.3,transparent:true,opacity:.28,depthWrite:false,side:T.DoubleSide})));
 for(const x of[7,-7])g.add(new T.Mesh(ext([[x-.15,1.25],[x+.15,1.25]],false),M.steel));
 // 車線の光の線: 床の中ほどと両端。光の粒が流れる
 const lf=flowMat(0x62d8ff,.35,900);for(const x of[0,6])g.add(new T.Mesh(ext([[x+.12,.05],[x-.12,.05]],false,1),lf));
 g.add(new T.Mesh(ext([[-5.88,.05],[-6.12,.05]],false,1),lf));
 /* 照明柱: 本物の高架道路と同じく、ふちに高さ約10mの細い柱と道の上へ伸びる腕、LEDの灯具。両側に互い違い、片側約70mごと(全体で35mおき)。夜だけ灯り、路面に丸い明るみ */
 {const NL=Math.round(LEN/35),lg=mergeC([[new T.CylinderGeometry(.09,.13,10,6).translate(0,5,0),'#d9dde0'],[new T.BoxGeometry(2.4,.1,.1).translate(-1.2,9.95,0),'#d9dde0'],[new T.BoxGeometry(.9,.12,.32).translate(-2.3,9.9,0),'#8d949a']]);
  const lp=new T.InstancedMesh(lg,new T.MeshStandardMaterial({vertexColors:true,roughness:.4,metalness:.5}),NL),lh=new T.InstancedMesh(new T.BoxGeometry(.8,.04,.26),glow(0xfff1d8,1),NL),
   pl=new T.InstancedMesh(new T.PlaneGeometry(14,14).rotateX(-PI/2),glow(0xffe6c0,.3),NL),o=new T.Object3D(),P=V(0,0,0),Tg=V(0,0,0),Sd=V(0,0,0);
  pl.material.map=dotTex;
  for(let i=0;i<NL;i++){const u=(i+.5)/NL,sd=i&1?1:-1;c.getPointAt(u,P);c.getTangentAt(u,Tg);Sd.crossVectors(Tg,up).normalize();const ry=Math.atan2(-Sd.z,Sd.x);
   o.position.set(P.x+Sd.x*7*sd,P.y+.05,P.z+Sd.z*7*sd);o.rotation.set(0,sd>0?ry:ry+PI,0);o.updateMatrix();lp.setMatrixAt(i,o.matrix);
   o.position.y=P.y+9.82;o.translateX(-2.3);o.updateMatrix();lh.setMatrixAt(i,o.matrix);
   o.position.set(P.x+Sd.x*4.6*sd,P.y+.07,P.z+Sd.z*4.6*sd);o.updateMatrix();pl.setMatrixAt(i,o.matrix)}
  lp.castShadow=true;g.add(lp,lh,pl);NIGHT.push([lh,.75],[pl,.3*.75])}
 // 支柱: 下が太く上が細い白い柱と、桁を受ける腕(約140mごと)
 /* 高さ約200mの柱は、本物の高い橋脚(ミヨー橋など)と同じく下ほど太く(根元の直径約14m・上で約7m)、根元に低い基礎の台 */
 const cg=new T.CylinderGeometry(3.5,7,1,24),bg=new T.BoxGeometry(10,2.4,5),fg=new T.CylinderGeometry(10,11,2.4,24);
 /* v126: 軽くする: 柱・基礎・腕(24か所×3)を、それぞれ1つのまとめ描きに(見た目は同じ) */
 {const PL=[];for(let i=0;i<24;i++){const [p,s]=FR[Math.round(i/24*NS)],gy=groundY(p.x,p.z),h=p.y-3.4-gy;if(h<20)continue;PL.push([p,s,gy,h])}
  const col=new T.InstancedMesh(cg,SFM2,PL.length),ft=new T.InstancedMesh(fg,M.conc||SFM2,PL.length),br=new T.InstancedMesh(bg,dm,PL.length),o=new T.Object3D();
  PL.forEach(([p,s,gy,h],i)=>{o.position.set(p.x,gy+h/2,p.z);o.rotation.set(0,0,0);o.scale.set(1,h,1);o.updateMatrix();col.setMatrixAt(i,o.matrix);
   o.position.set(p.x,gy+.9,p.z);o.scale.set(1,1,1);o.updateMatrix();ft.setMatrixAt(i,o.matrix);
   o.position.set(p.x,p.y-4.6,p.z);o.rotation.y=Math.atan2(s.x,s.z)+PI/2;o.updateMatrix();br.setMatrixAt(i,o.matrix)});
  col.castShadow=true;ft.receiveShadow=true;g.add(col,ft,br)}
 // 小さな乗り物: 白い丸みのある箱に濃い窓の帯。2車線を逆向きに走る
 const n=MOB?28:40,pg=mergeC([[new RoundedBoxGeometry(2.3,1.5,4.6,3,.55).translate(0,1.05,0),'#f4f6f7'],[new RoundedBoxGeometry(2.36,.6,3.6,3,.25).translate(0,1.35,.15),'#1b2a36'],
  /* 車輪4つ(タイヤ径約0.66m・銀のホイール)と床下の黒い帯: 浮いて見えないように */
  ...[[1,1],[1,-1],[-1,1],[-1,-1]].flatMap(([a,b])=>[[new T.CylinderGeometry(.33,.33,.24,14).rotateZ(PI/2).translate(a*1.04,.33,b*1.5),'#1c1d1f'],[new T.CylinderGeometry(.2,.2,.02,10).rotateZ(PI/2).translate(a*1.17,.33,b*1.5),'#a7aeb5']]),
  [new T.BoxGeometry(2.1,.22,3.9).translate(0,.4,0),'#26292c']]);
 pods=new T.InstancedMesh(pg,new T.MeshStandardMaterial({vertexColors:true,roughness:.25,metalness:.2}),n);pods.frustumCulled=false;g.add(pods);
 /* 前の白いライトと後ろの赤いライトの帯は、それ自体が光る(昼も見え、夜は暗い中でくっきり) */
 const plt=new T.InstancedMesh(mergeC([[new T.BoxGeometry(1.6,.08,.04).translate(0,.75,2.31),'#e8f6ff'],[new T.BoxGeometry(1.6,.08,.04).translate(0,.75,-2.31),'#ff3a2a']]),new T.MeshBasicMaterial({vertexColors:true}),n);plt.frustumCulled=false;g.add(plt);
 const P=V(0,0,0),Q=V(0,0,0),o=new T.Object3D(),S=V(0,0,0);
 lanes.tick=t=>{for(let i=0;i<n;i++){const d=i&1?1:-1,u=((d>0?t*.008:-t*.008)+i/n+1e3)%1;c.getPointAt(u,P);c.getPointAt((u+d*.002+1)%1,Q);
  S.set(Q.x-P.x,0,Q.z-P.z).normalize();const off=-3.2;o.position.set(P.x-S.z*off,P.y+.05,P.z+S.x*off);o.lookAt(Q.x-S.z*off,Q.y+.05,Q.z+S.x*off);o.updateMatrix();pods.setMatrixAt(i,o.matrix);plt.setMatrixAt(i,o.matrix)}pods.instanceMatrix.needsUpdate=true;plt.instanceMatrix.needsUpdate=true}})();
const SP=siteOf(363)||{x:1623,z:911,y:3,b:-1};
const spire=item({p:2,y:2075,name:'1000mタワー',fact:'青海ふ頭の東の端に建つ、高さ1000mの塔(想像)。三つ葉の断面が上へ細くなり、ゆるくねじれる。展望台は3段(屋上は板張りの屋外デッキ)。外壁はねじれに沿う白い縦の骨、展望台の間に設備階',lab:V(SP.x,1060,SP.z),view:vw(SP.x,450,SP.z,-1700,250,1700),sites:[SP.b]});
(()=>{const g=spire.g,H=1000;const m=new T.Mesh(towerGeo({h:H,r:74,lobes:3,la:.3,sq:2,tw:PI*.35,taper:.86,tpe:1.15,crown:.16,seg:96,rows:160}),towerMat('#7d9db0'));m.position.set(SP.x,SP.y,SP.z);m.castShadow=true;g.add(m);
 /* v158: 足元(依頼「足元を変えれば?」)。塔は今のビッグサイトの展示棟のあいだに建つので、②では塔のまわりの展示棟を作り替えた設定にし、
    根元を2段の低層棟(基壇)で包む。本物の超高層と同じく、低層は商業・展示のフロアで外まわりはガラスの帯、屋上は庭(段の上に芝と植え込み、縁に手すり)。
    高さは下の段約16m・上の段約34mで、まわりの展示棟の屋根より上に出す(寸法は想像) */
 {const P=[],y0=SP.y;const ring=(r0,r1,y,c)=>P.push([new T.RingGeometry(r0,r1,96).rotateX(-PI/2).translate(0,y,0),c]);
  P.push([new T.CylinderGeometry(132,134,16,96,1,true).translate(0,8,0),'#d9dcdc'],[new T.CylinderGeometry(100,102,18,96,1,true).translate(0,25,0),'#d9dcdc']);
  ring(100,132,16.02,'#6f8f54');ring(129.5,132,16.06,'#cfd3d3');ring(0,100,34.02,'#6a8c4f');ring(96.5,100,34.06,'#cfd3d3');
  for(let k=0;k<12;k++){const a=k/12*PI*2;P.push([new T.BoxGeometry(14,.4,7).translate(0,16.25,0).rotateY(-a).translate(Math.cos(a)*116,0,Math.sin(a)*116),'#c9c3b5'])}
  const pg=new T.Mesh(mergeC(P),new T.MeshStandardMaterial({vertexColors:true,roughness:.85,side:T.DoubleSide}));pg.position.set(SP.x,y0,SP.z);pg.castShadow=pg.receiveShadow=true;g.add(pg);
  const gl=new T.Mesh(mergeGeometries([new T.CylinderGeometry(134.3,134.3,9,96,1,true).translate(0,6,0),new T.CylinderGeometry(102.3,102.3,12,96,1,true).translate(0,24,0)]),M.glass);gl.position.set(SP.x,y0,SP.z);g.add(gl);
  const hr=new T.Mesh(mergeGeometries([new T.TorusGeometry(131.4,.12,4,96).rotateX(PI/2).translate(0,17.2,0),new T.TorusGeometry(99.4,.12,4,96).rotateX(PI/2).translate(0,35.2,0)]),M.steel);hr.position.set(SP.x,y0,SP.z);g.add(hr)}
 const sh=(y)=>{const t=y/H;return 74*(1-.86*Math.pow(t,1.15))*(1+.035*Math.sin(PI*t))};
 /* 展望台のガラス: 本物の展望台と同じく、約3mごとの縦の方立てと、2つの階の床の帯。夜は中が暖かく灯る */
 const deckMat=r=>{const N=Math.round(PI*2*r/3),m=new T.MeshStandardMaterial({color:C('#22323d'),roughness:.06,metalness:.7,envMapIntensity:1.3});m.customProgramCacheKey=()=>'deck';
  m.onBeforeCompile=s=>{s.uniforms.uNight=U.night;s.uniforms.uDN={value:N};s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vDk;').replace('#include <begin_vertex>','#include <begin_vertex>\nvDk=position;');
   s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vDk;uniform float uNight,uDN;').replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
   {float q=atan(vDk.z,vDk.x)/6.2832*uDN;float w=fwidth(q);float mu=mix(smoothstep(.42,.47,abs(fract(q)-.5)),.12,clamp(w*2.-.3,0.,1.));
    float fl=max(step(vDk.y,-4.9),step(-.4,vDk.y)*step(vDk.y,.5));float fr=max(mu,fl);
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.78,.8,.82),fr);metalnessFactor=mix(metalnessFactor,.75,fr);roughnessFactor=mix(roughnessFactor,.35,fr);
    float lit=(1.-fr)*(.55+.45*fract(sin(floor(q)*12.9898)*43758.5));totalEmissiveRadiance+=lit*vec3(1.,.82,.6)*(.015+uNight*.55)*smoothstep(-4.9,-3.,vDk.y);}`)};return m};
 const WH=[],LV2=[],HR=[];/* v132: 展望台の白い縁・軒天・手すりの笠木・設備階のルーバーを、それぞれ1つにまとめて描く */
 for(const y of[350,620,880]){const r=sh(y)*1.45+6;const d=new T.Mesh(new T.CylinderGeometry(r,r*.86,12,64),deckMat(r));d.position.set(SP.x,SP.y+y,SP.z);g.add(d);
  WH.push(new T.CylinderGeometry(r+1.2,r+1.2,1.2,64).translate(SP.x,SP.y+y+6.4,SP.z));
  const e=new T.Mesh(new T.TorusGeometry(r+1.4,.6,6,96),glow(0x9fe3ff,.9));e.rotation.x=PI/2;e.position.set(SP.x,SP.y+y-6,SP.z);g.add(e);NIGHT.push([e,.9*.75])}
 /* v101: 塔の作り込み(実在の超高層・展望台の作りを手本に。形と寸法は想像)
    ・外壁: 三つ葉の山と谷に沿って、ねじれながら上がる縦の骨(白い金属の縦リブ、幅約1.8m)を12本。夜は6本に細い光の線
    ・設備階: 展望台の間に3か所、ガラスの代わりに横のルーバー(換気のよろい戸)の帯(高さ約12m)
    ・展望台: 屋上を板張りの屋外デッキにして、縁にガラスの手すり(高さ1.2m)と手すりの支柱、植え込み。下は白い軒天と、塔から斜めに支える骨(24本)、軒天の下向きの灯り
    ・航空障害灯: 展望台の縁と設備階に赤い灯(ほかの超高層と同じ点滅) */
 {const AV2=[],ga=m.geometry.attributes.position,SG=97,RW=160,DH=H/RW;
  const PT=(row,i,off)=>{const k=row*SG+(i%96);const x=ga.getX(k),y=ga.getY(k),z=ga.getZ(k),l=Math.hypot(x,z)||1;return V(SP.x+x+x/l*off,SP.y+y,SP.z+z+z/l*off)};
  spire.PT=PT;spire.sh=sh;// v165: エレベーターの道すじに使う
  // 縦の骨
  const FB=new T.MeshStandardMaterial({color:C('#e4e8ea'),roughness:.35,metalness:.55});
  const fins=[],lit=[];for(let f=0;f<12;f++){const i=Math.round(f*8),P=[];for(let row=0;row<=134;row+=2)P.push(PT(row,i,.9));const c=new T.CatmullRomCurve3(P);
   fins.push(new T.TubeGeometry(c,90,1.1,4,false));if(f%2===0)lit.push(new T.TubeGeometry(new T.CatmullRomCurve3(P.map(p=>{const d=V(p.x-SP.x,0,p.z-SP.z).normalize();return p.clone().addScaledVector(d,1.2)})),120,.3,3,false))}
  const fm=new T.Mesh(mergeGeometries(fins),FB);fm.castShadow=true;g.add(fm);
  const fl=new T.Mesh(mergeGeometries(lit),glow(0xc8ecff,.75));g.add(fl);NIGHT.push([fl,.75*.75]);
  // 設備階のルーバー
  const lc=document.createElement('canvas');lc.width=4;lc.height=64;{const x=lc.getContext('2d');for(let k=0;k<64;k++){const f=k%8;x.fillStyle=f<2?'#5b6166':f<3?'#d7dbde':'#9aa1a6';x.fillRect(0,k,4,1)}}
  const lt=new T.CanvasTexture(lc);lt.wrapS=lt.wrapT=T.RepeatWrapping;lt.repeat.set(1,3);lt.colorSpace=T.SRGBColorSpace;
  const LM=new T.MeshStandardMaterial({map:lt,roughness:.6,metalness:.4});
  for(const y of[180,490,760]){const r0=Math.round(y/DH),pos=[],uv=[],idx=[];
   for(let i=0;i<=96;i++)for(const[j,v]of[[r0,0],[r0+2,1]]){const p=PT(j,i,.45);pos.push(p.x-SP.x,p.y-SP.y,p.z-SP.z);uv.push(i/96*60,v)}
   for(let i=0;i<96;i++){const a=i*2;idx.push(a,a+1,a+2,a+2,a+1,a+3)}
   const bg=new T.BufferGeometry();bg.setAttribute('position',new T.Float32BufferAttribute(pos,3));bg.setAttribute('uv',new T.Float32BufferAttribute(uv,2));bg.setIndex(idx);bg.computeVertexNormals();
   LV2.push(bg.translate(SP.x,SP.y,SP.z));
   for(let k=0;k<6;k++){const p=PT(r0+2,k*16+8,1.5);AV2.push(p.x,p.y+.5,p.z)}}
  // 展望台の屋上デッキ・手すり・下の骨
  const wc=document.createElement('canvas');wc.width=64;wc.height=64;{const x=wc.getContext('2d');for(let k=0;k<8;k++){const v=150+((k*37)%40);x.fillStyle=`rgb(${v},${v*.78|0},${v*.58|0})`;x.fillRect(0,k*8,64,7);x.fillStyle='rgba(60,45,30,.6)';x.fillRect(0,k*8+7,64,1);x.fillRect((k*23)%64,k*8,1,7)}}
  const wt=new T.CanvasTexture(wc);wt.wrapS=wt.wrapT=T.RepeatWrapping;wt.colorSpace=T.SRGBColorSpace;
  const GL=new T.MeshStandardMaterial({color:C('#cfe6f0'),roughness:.05,metalness:.3,transparent:true,opacity:.28,depthWrite:false,side:T.DoubleSide});
  const NPo=3*200,po=new T.InstancedMesh(new T.CylinderGeometry(.03,.03,1.2,6),M.steel,NPo),NBr=3*24,br=new T.InstancedMesh(new T.BoxGeometry(1,1,1),FB,NBr),
   NDl=3*48,dl=new T.InstancedMesh(new T.CircleGeometry(.5,8).rotateX(PI/2),glow(0xfff0d8,1),NDl),NPl=3*36,pl=new T.InstancedMesh(mergeC([[new T.BoxGeometry(3.2,.55,1.4).translate(0,.275,0).toNonIndexed(),'#8a8f92'],[new T.BoxGeometry(3.3,.06,1.5).translate(0,.57,0).toNonIndexed(),'#a9774c'],[new T.BoxGeometry(3,.04,1.2).translate(0,.60,0).toNonIndexed(),'#4a3a2c'],...Array.from({length:26},(_,i)=>{const q=(i*.618)%1,z=((i*.414)%1-.5)*.8,h=.24+((i*.37)%1)*.2;return[new T.IcosahedronGeometry(h,1).scale(1,.8+((i*.53)%1)*.5,1).rotateY(i).translate((q-.5)*2.6,.72+((i*.29)%1)*.22,z),['#5d8a45','#4c7a3a','#6f9a52','#3f6b35'][i%4]]})/* v165: 近くで見るので、低い植え込みを小さな株の集まりに */]),new T.MeshStandardMaterial({vertexColors:true,roughness:.8,flatShading:true}),NPl);
  const o=new T.Object3D();let npo=0,nbr=0,ndl=0,npl=0;
  for(const y of[350,620,880]){const r=sh(y)*1.45+6,top=SP.y+y+7.0;
   const wd=new T.Mesh(new T.RingGeometry(sh(y)*.6,r-.4,96,1).rotateX(-PI/2),new T.MeshStandardMaterial({map:wt.clone(),roughness:.8}));wd.material.map.repeat.set(r*2/1.2,r*2/1.2);wd.material.map.anisotropy=8/* v165: デッキに立つので、板の幅を約80cmから約15cmに */;wd.material.map.needsUpdate=true;wd.position.set(SP.x,top+.04,SP.z);wd.receiveShadow=true;g.add(wd);
   const gr=new T.Mesh(new T.CylinderGeometry(r+.6,r+.6,1.15,96,1,true),GL);gr.position.set(SP.x,top+.6,SP.z);gr.renderOrder=2;g.add(gr);
   HR.push(new T.TorusGeometry(r+.6,.035,6,180).rotateX(PI/2).translate(SP.x,top+1.2,SP.z));
   const np=Math.min(200,Math.round(PI*2*r/2.2));for(let k=0;k<np;k++){const a=k/np*PI*2;o.position.set(SP.x+Math.cos(a)*(r+.6),top+.6,SP.z+Math.sin(a)*(r+.6));o.rotation.set(0,0,0);o.scale.set(1,1,1);o.updateMatrix();po.setMatrixAt(npo++,o.matrix)}
   for(let k=0;k<12;k++){const a=(k+.5)/12*PI*2;o.position.set(SP.x+Math.cos(a)*(r-3.5),top,SP.z+Math.sin(a)*(r-3.5));o.rotation.set(0,-a+PI/2,0);o.updateMatrix();pl.setMatrixAt(npl++,o.matrix)}
   // 軒天(白)と下向きの灯り
   WH.push(new T.RingGeometry(sh(y)*.6,r-.5,96,1).rotateX(PI/2).translate(SP.x,SP.y+y-6.05,SP.z));
   for(let k=0;k<48;k++){const a=k/48*PI*2,rr3=r-3-(k%2)*6;o.position.set(SP.x+Math.cos(a)*rr3,SP.y+y-6.15,SP.z+Math.sin(a)*rr3);o.rotation.set(0,0,0);o.updateMatrix();dl.setMatrixAt(ndl++,o.matrix)}
   // 塔の壁から軒天の縁へ斜めに支える骨
   const rb=Math.max(0,Math.round((y-34)/DH));for(let k=0;k<24;k++){const i=Math.round(k*4),a0=PT(rb,i,0),dir=V(a0.x-SP.x,0,a0.z-SP.z).normalize(),b0=V(SP.x+dir.x*(r-1.5),SP.y+y-6.4,SP.z+dir.z*(r-1.5));
    o.position.copy(a0).lerp(b0,.5);o.lookAt(b0);o.scale.set(1.1,1.6,a0.distanceTo(b0));o.updateMatrix();br.setMatrixAt(nbr++,o.matrix);o.scale.set(1,1,1)}
   for(let k=0;k<8;k++){const a=k/8*PI*2;AV2.push(SP.x+Math.cos(a)*(r+1),top+1.6,SP.z+Math.sin(a)*(r+1))}}
  po.count=npo;br.count=nbr;dl.count=ndl;pl.count=npl;br.castShadow=true;g.add(po,br,dl,pl);NIGHT.push([dl,.75]);
  g.add(new T.Mesh(mergeGeometries(WH),M.white),new T.Mesh(mergeGeometries(LV2),LM),new T.Mesh(mergeGeometries(HR),M.steel));
  {const ag=new T.BufferGeometry();ag.setAttribute('position',new T.Float32BufferAttribute(AV2,3));
   const ap=new T.Points(ag,new T.ShaderMaterial({uniforms:{uN:U.night,uT:U.time,uS:{value:dotTex}},transparent:true,depthWrite:false,blending:T.AdditiveBlending,
    vertexShader:`uniform float uT;varying float vA;void main(){vec4 mv=modelViewMatrix*vec4(position,1.);float ph=fract(uT*.667);vA=smoothstep(0.,.16,ph)*(1.-smoothstep(.26,.6,ph));gl_PointSize=clamp(2200./-mv.z,2.,8.);gl_Position=projectionMatrix*mv;}`,
    fragmentShader:`uniform sampler2D uS;uniform float uN;varying float vA;void main(){float a=texture2D(uS,gl_PointCoord).a*vA*(.1+uN*.5);gl_FragColor=vec4(vec3(1.,.1,.06)*a,1.);}`}));ap.frustumCulled=false;g.add(ap)}}
 const ant=new T.Mesh(new T.CylinderGeometry(.5,2.2,90,8),M.steel);ant.position.set(SP.x,SP.y+H+30,SP.z);g.add(ant);
 const tip=new T.Mesh(new T.SphereGeometry(2.2,12,8),glow(0xffffff,1));tip.position.set(SP.x,SP.y+H+76,SP.z);g.add(tip);
 const pz=new T.Mesh(new T.CircleGeometry(150,64).rotateX(-PI/2),new T.MeshStandardMaterial({color:C('#cfc9bd'),roughness:.9}));pz.position.set(SP.x,SP.y+.15,SP.z);pz.receiveShadow=true;g.add(pz);
 /* 広場の外まわりの街灯: 超高層の広場と同じ形(高さ約4.5m)、約15mごと。夜だけ灯る */
 {const NLP=60,lg=mergeC([[new T.CylinderGeometry(.06,.09,4.5,6).translate(0,2.25,0),'#3c4246'],[new T.CylinderGeometry(.32,.22,.35,10).translate(0,4.6,0),'#3c4246']]),
   lp=new T.InstancedMesh(lg,new T.MeshStandardMaterial({vertexColors:true,roughness:.5,metalness:.5}),NLP),lh=new T.InstancedMesh(new T.CylinderGeometry(.28,.28,.08,10),glow(0xffe9c8,1),NLP),
   pl=new T.InstancedMesh(new T.PlaneGeometry(10,10).rotateX(-PI/2),glow(0xffe2b8,.3),NLP),o=new T.Object3D();pl.material.map=dotTex;
  for(let k=0;k<NLP;k++){const a=k/NLP*PI*2,x=SP.x+Math.cos(a)*146,z=SP.z+Math.sin(a)*146;o.position.set(x,SP.y+.15,z);o.updateMatrix();lp.setMatrixAt(k,o.matrix);
   o.position.y=SP.y+4.38;o.updateMatrix();lh.setMatrixAt(k,o.matrix);o.position.y=SP.y+.2;o.updateMatrix();pl.setMatrixAt(k,o.matrix)}
  lp.castShadow=true;g.add(lp,lh,pl);NIGHT.push([lh,.75],[pl,.3*.75])}
 /* 塔の足もとの広場も石畳(60×30cmを互い違い、色むらと目地、円に沿う濃い帯) */
 {const pm=pz.material;pm.customProgramCacheKey=()=>'sppz';pm.onBeforeCompile=s=>{s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vZW;').replace('#include <project_vertex>','#include <project_vertex>\nvZW=(modelMatrix*vec4(transformed,1.)).xyz;');
  s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vZW;').replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
  {vec2 q=vZW.xz/vec2(.6,.3);q.x+=.5*mod(floor(q.y),2.);vec2 id=floor(q),f=abs(fract(q)-.5);float w=max(fwidth(q.x),fwidth(q.y));
   float jt=mix(smoothstep(.44,.49,max(f.x*.5,f.y)),.15,clamp(w*1.5-.3,0.,1.));float h=fract(sin(dot(id,vec2(12.99,78.23)))*43758.55);
   float r=length(vZW.xz-vec2(${SP.x.toFixed(1)},${SP.z.toFixed(1)}));float bd=step(.85,fract(r/15.));
   vec3 c=mix(vec3(.76,.74,.7),vec3(.44,.44,.45),bd)*(.9+.16*h);diffuseColor.rgb=mix(c,c*.7,jt);roughnessFactor=mix(.8,.95,jt);}`)}}
 const SPD=[];
 /* 足もとの入口: 本物の超高層と同じく、3つの葉のくぼみごとに、ガラスの風除室と方立て、張り出したひさし(奥行約10m)と細い柱2本 */
 {const pa=m.geometry.attributes.position,mp=new Map();for(let i=0;i<pa.count;i++){if(pa.getY(i)>1)continue;const x=pa.getX(i),z=pa.getZ(i),r=Math.hypot(x,z);if(r<1)continue;const a=Math.round(((Math.atan2(z,x)/(PI*2)+1)%1)*3600);mp.set(a,Math.max(mp.get(a)||0,r))}
  const ar=[...mp].sort((p,q)=>p[0]-q[0]),NA=ar.length,vs=[];for(let k=0;k<NA;k++){const a=ar[(k+NA-1)%NA][1],b=ar[k][1],c2=ar[(k+1)%NA][1];if(b<=a&&b<c2)vs.push([b,ar[k][0]/3600*NA-.5])}vs.sort((p,q)=>p[0]-q[0]);
  const L=[[new T.BoxGeometry(18,6.5,.3).translate(0,3.25,.4),'#1d2b33'],[new T.BoxGeometry(22,.7,11).translate(0,7.6,5),'#e9ecee'],[new T.BoxGeometry(21,.08,10).translate(0,7.21,5),'#cfd6da'],
   [new T.CylinderGeometry(.35,.35,7.3,10).translate(-9.5,3.65,9.8),'#d9dde0'],[new T.CylinderGeometry(.35,.35,7.3,10).translate(9.5,3.65,9.8),'#d9dde0'],[new T.BoxGeometry(6,4,6).translate(0,2,3.6),'#24343e']];
  for(let i=0;i<=9;i++)L.push([new T.BoxGeometry(.14,6.5,.36).translate(-9+i*2,3.25,.42),'#b9c0c5']);L.push([new T.BoxGeometry(18,.25,.36).translate(0,6.4,.42),'#b9c0c5']);
  const eg=mergeC(L),em=pmat();
  const E3=vs.slice(0,3),ei3=new T.InstancedMesh(eg,em,E3.length),o3=new T.Object3D();ei3.castShadow=true;g.add(ei3);/* v161: 入口3つを1回で描く */
  E3.forEach(([r0,k],ii)=>{const a=(k+.5)/NA*PI*2;o3.position.set(SP.x+Math.cos(a)*(r0-.6),SP.y+.15,SP.z+Math.sin(a)*(r0-.6));o3.rotation.y=PI/2-a;o3.updateMatrix();ei3.setMatrixAt(ii,o3.matrix);SPD.push([a,r0])})}
 /* 足もとの広場を歩く人: 広場の外の縁から3つの入口へ、入口から外へ。行き先はばらばら */
 const sck=crowd(g,MOB?50:100,()=>{const[a,r0]=SPD[(rnd()*SPD.length)|0],ao=a+rr(-.3,.3),ro=rr(110,145),w=rr(-4,4),A=[SP.x+Math.cos(ao)*ro,SP.z+Math.sin(ao)*ro],B=[SP.x+Math.cos(a)*(r0+3)-Math.sin(a)*w,SP.z+Math.sin(a)*(r0+3)+Math.cos(a)*w];return rnd()<.55?[...A,...B,SP.y+.2]:[...B,...A,SP.y+.2]});
 spire.tick=t=>{sck(t);const f=t%1.5,k=f<.04?f/.04:Math.max(0,1-(f-.04)/.22),nk=U.night.value;tip.visible=k>.01;tip.scale.setScalar(.7+.7*k);tip.material.opacity=k*(1-.55*nk)}/* 頂部の高光度航空障害灯: 白い閃光(約40回/分、赤い灯と同じ1.5秒ごと)。v153: パッと出て消えるのをやめ、一瞬で灯って約0.2秒でふっと消える。夜は昼より暗くする(本物の高光度灯も夜は光度を下げる) */})();
/* v118: 空中の道路が超高層・1000mタワーに入るところに出入口。これまでは道がガラスの壁にそのまま刺さって見えた。
   本物の高架道路のトンネルの坑口のように、白い金属の枠(柱と梁、厚さ約2.4m)と外へ張り出すひさし、枠の内側の上に灯り(夜)。
   位置は道の線と建物の面が交わる点を計算で出す。部品は枠とひさしで1つ、灯りで1つの、2回の描画だけ */
(()=>{const c=lanes.curve;if(!c)return;
 /* v143: 軽くする: 出入口の位置(道の線と建物の面が交わる点)は、前は開くたびに計算していた(読み込みで約0.3秒)。同じ答えになるので、計算済みの値を使う */
 const hits=[[1070.8991,204.4725,735.3821,-0.8908,-0.0166,-0.454],[1021.6202,203.6518,711.4175,0.9063,0.0137,0.4224],[768.7819,208.7803,-798.687,-0.9872,0.0248,-0.1577],[720.098,210.267,-794.9212,0.91,-0.0368,-0.413],[696.2832,214.1747,-424.0601,-0.2435,-0.0068,0.9699],[684.2875,213.8321,-385.9148,0.3523,0.0107,-0.9358],[1560.901,218.0261,958.0416,0.9996,0.0236,-0.0147],[1657.8682,218.731,878.5429,-0.3033,0.0135,0.9528]].map(a=>[V(a[0],a[1],a[2]),V(a[3],a[4],a[5])]);
 if(!hits.length)return;
 const fg=mergeC([[new T.BoxGeometry(1.4,14.2,2.6).translate(8.4,2.9,0),'#e8ecee'],[new T.BoxGeometry(1.4,14.2,2.6).translate(-8.4,2.9,0),'#e8ecee'],
  [new T.BoxGeometry(18.2,2.2,2.6).translate(0,10.9,0),'#e8ecee'],[new T.BoxGeometry(18.2,1.4,2.6).translate(0,-4.5,0),'#e8ecee'],
  [new T.BoxGeometry(20,.45,7).translate(0,12.2,-4.2),'#dfe4e7'],[new T.BoxGeometry(20,.12,6.6).translate(0,11.93,-4.2),'#9aa3aa'],
  [new T.BoxGeometry(15.4,.5,.6).translate(0,9.6,.9),'#2b3238']]);
 const fm=new T.InstancedMesh(fg,new T.MeshStandardMaterial({vertexColors:true,roughness:.35,metalness:.5}),hits.length),
  lm=new T.InstancedMesh(new T.BoxGeometry(15,.14,.3).translate(0,9.3,1.05),glow(0xffe6c4,1),hits.length),o=new T.Object3D();
 hits.forEach(([h,d],i)=>{o.position.set(h.x-d.x*.9,h.y-4,h.z-d.z*.9);o.lookAt(o.position.x+d.x,o.position.y,o.position.z+d.z);o.updateMatrix();fm.setMatrixAt(i,o.matrix);lm.setMatrixAt(i,o.matrix)});
 fm.castShadow=true;lanes.g.add(fm,lm);NIGHT.push([lm,.75])})();
const holo=item({p:2,y:2080,name:'光の輪',fact:'空飛ぶクルマの空の道に浮かぶ、細い輪のゲート(想像)。白い2本の輪を斜めの細い骨でつなぎ、ゆっくり回る。機体が通り抜けるたびに輪の中に光の波紋が広がり、夜は縁を光が走って海に映る。輪の上には赤い航空障害灯。北の海の上に3つ連なる門と、台場の上空・有明の上空に1つずつ',lab:V(-100,620,-150),view:vw(-100,300,-150,-1700,250,1700)});
/* ②をもっとSFに: 超高層を増やす・ガラスのチューブとリニア・海の輪の都市・浮かぶ島・光の看板・空飛ぶクルマの群れ */
// 超高層をさらに3棟(青海の南・有明の東・台場の西の、低い建物があった場所)
(()=>{const more=[[845,{h:340,r:24,lobes:3,la:.2,tw:-PI*.5,taper:.4,crown:.15,tint:'#6d8aa0'}],[41,{h:300,r:26,sq:3.2,tw:PI*.25,taper:.3,crown:.1,tint:'#7a93a3',green:1}],[539,{h:290,r:21,sq:2,asp:1.3,tw:PI*.6,taper:.45,crown:.18,tint:'#5f8296',warm:1}]];
 for(const[b,o]of more){const s=siteOf(b);if(!s)continue;const m=new T.Mesh(towerGeo(o),towerMat(o.tint,o.green,o.warm));m.position.set(s.x,s.y,s.z);m.rotation.y=b*.37;m.castShadow=m.receiveShadow=true;sft.g.add(m);towerEntr(m,o.lobes||2,Math.min(1,Math.max(.6,o.r/30)));sft.sites.push(b);towerSites.push(s)}
 if(ENTM&&ENTM.length){const ei=new T.InstancedMesh(ENG,ENM,ENTM.length);ENTM.forEach((x,i)=>ei.setMatrixAt(i,x));ei.castShadow=true;sft.g.add(ei)}
 /* 航空障害灯: 本物の東京の超高層と同じく、屋上の縁に赤い灯。夜、街の古いビルの灯と同じ間隔(約1.5秒)でいっしょに点滅 */
 {const ag=new T.BufferGeometry();ag.setAttribute('position',new T.Float32BufferAttribute(AVL,3));
  const ap=new T.Points(ag,new T.ShaderMaterial({uniforms:{uN:U.night,uT:U.time,uS:{value:dotTex}},transparent:true,depthWrite:false,blending:T.AdditiveBlending,
   vertexShader:`uniform float uT;varying float vA;void main(){vec4 mv=modelViewMatrix*vec4(position,1.);float ph=fract(uT*.667);vA=smoothstep(0.,.16,ph)*(1.-smoothstep(.26,.6,ph));gl_PointSize=clamp(2200./-mv.z,2.,8.);gl_Position=projectionMatrix*mv;}`,
   fragmentShader:`uniform sampler2D uS;uniform float uN;varying float vA;void main(){float a=texture2D(uS,gl_PointCoord).a*vA*(.1+uN*.5);gl_FragColor=vec4(vec3(1.,.1,.06)*a,1.);}`}));ap.frustumCulled=false;sft.g.add(ap)}})();
/* 超高層の足もとの入口(1000mタワーと同じ形を、塔の太さに合わせて縮める): 断面のくぼみ、なければ等間隔の向きに、ガラスの風除室・方立て・ひさし・柱2本 */
var ENG,ENM,AVL,ENT,ENTM;/* v126: 入口は塔ごとの部品をやめ、全部の塔でまとめて1回で描く */
function towerEntr(m,cnt,sc){
 /* 屋上の航空障害灯の位置: 塔のいちばん上の縁の4方向(あとでまとめて赤く点滅させる) */
 {m.updateMatrix();const pa=m.geometry.attributes.position;let ym=0;for(let i=0;i<pa.count;i++)ym=Math.max(ym,pa.getY(i));const best=[[0,null],[0,null],[0,null],[0,null]];
  for(let i=0;i<pa.count;i++){const y=pa.getY(i);if(y<ym*.985)continue;const x=pa.getX(i),z=pa.getZ(i),r=Math.hypot(x,z),q=Math.round(((Math.atan2(z,x)/(PI*2)+1)%1)*4)%4;if(r>best[q][0])best[q]=[r,V(x,y+1,z)]}
  for(const[,v]of best)if(v){v.applyMatrix4(m.matrix);(AVL=AVL||[]).push(v.x,v.y,v.z)}}if(!ENG){const L=[[new T.BoxGeometry(18,6.5,.3).translate(0,3.25,.4),'#1d2b33'],[new T.BoxGeometry(22,.7,11).translate(0,7.6,5),'#e9ecee'],[new T.BoxGeometry(21,.08,10).translate(0,7.21,5),'#cfd6da'],
   [new T.CylinderGeometry(.35,.35,7.3,10).translate(-9.5,3.65,9.8),'#d9dde0'],[new T.CylinderGeometry(.35,.35,7.3,10).translate(9.5,3.65,9.8),'#d9dde0'],[new T.BoxGeometry(6,4,6).translate(0,2,3.6),'#24343e']];
  for(let i=0;i<=9;i++)L.push([new T.BoxGeometry(.14,6.5,.36).translate(-9+i*2,3.25,.42),'#b9c0c5']);L.push([new T.BoxGeometry(18,.25,.36).translate(0,6.4,.42),'#b9c0c5']);
  ENG=mergeC(L);ENM=pmat()}
 const pa=m.geometry.attributes.position,mp=new Map();for(let i=0;i<pa.count;i++){if(pa.getY(i)>1)continue;const x=pa.getX(i),z=pa.getZ(i),r=Math.hypot(x,z);if(r<1)continue;const a=Math.round(((Math.atan2(z,x)/(PI*2)+1)%1)*3600);mp.set(a,Math.max(mp.get(a)||0,r))}
 const ar=[...mp].sort((p,q)=>p[0]-q[0]),NA=ar.length;if(!NA)return;let vs=[],rmn=1e9,rmx=0;for(const[,r]of ar){rmn=Math.min(rmn,r);rmx=Math.max(rmx,r)}
 if(rmx-rmn>1){const cand=[];for(let k=0;k<NA;k++){const a=ar[(k+NA-1)%NA][1],b=ar[k][1],c2=ar[(k+1)%NA][1];if(b<=a&&b<c2)cand.push([b,ar[k][0]/3600*PI*2])}cand.sort((p,q)=>p[0]-q[0]);
  for(const c of cand){if(vs.length>=cnt)break;if(vs.every(v=>{const d=Math.abs(((v[1]-c[1])%(PI*2)+PI*3)%(PI*2)-PI);return d>.6}))vs.push(c)}}
 if(vs.length<cnt){vs=[];for(let k=0;k<cnt;k++){const t=Math.round(((k/cnt)%1)*NA);vs.push([ar[t][1],ar[t][0]/3600*PI*2])}}
 for(const[r0,a]of vs){const e=new T.Object3D();e.position.set(Math.cos(a)*(r0-.6*sc),.15,Math.sin(a)*(r0-.6*sc));e.rotation.y=PI/2-a;e.scale.setScalar(sc);e.updateMatrix();(ENTM=ENTM||[]).push(new T.Matrix4().multiplyMatrices(m.matrix,e.matrix));const dv=V(Math.cos(a)*r0,0,Math.sin(a)*r0).applyMatrix4(m.matrix);(ENT=ENT||[]).push([dv.x,dv.z])}}
// 光の材料: 線にそって光の粒が流れる(チューブの芯・輪の縁)
/* v156: 光の流れる輪・線にも遠いほど霞む空気(前は霧の外で、遠くでも同じ明るさのまま浮いて見えた) */
function flowMat(col,sp,n){return new T.ShaderMaterial({uniforms:fogU({uT:U.time,uN:U.night,uC:{value:new T.Color(col)}}),transparent:true,depthWrite:false,blending:T.AdditiveBlending,fog:true,
 vertexShader:'varying vec2 vU;'+FOGV+'void main(){vU=uv;vec4 mv=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*mv;'+FOGVS+'}',
 fragmentShader:`uniform float uT,uN;uniform vec3 uC;varying vec2 vU;${FOGP}void main(){float f=fract(vU.x*${(n||40).toFixed(1)}-uT*${(sp||.6).toFixed(3)});float p=smoothstep(.0,.08,f)*(1.-smoothstep(.12,.5,f));gl_FragColor=vec4(uC*(.25+p*1.4)*(.1+uN*1.)*(1.-fogK()*.9),1.);}`})}
// ガラスのチューブ(空中リニア): 超高層・1000mタワーを結ぶ(v95: 輪の都市は沖へ移したのでつながない)
// v95: クルーズターミナル・青海ふ頭の前と東京西航路(青海の西岸ぞい)にかかっていたので、東京港の外の沖(中央防波堤のさらに南、位置は推定)へ移す
const RC={x:FD.x,z:FD.z,R:320};// v96: 遠すぎたので浮かぶ街を囲む形で合体させる(浮かぶ街の縁は半径約208m、輪の内側の水ぎわは半径約294m)
const tubes=item({p:2,y:2068,name:'ガラスのチューブ',fact:'超高層どうしを高さ200〜350mの透明なチューブで結び、その中をリニアのカプセルが走る(想像)',lab:V(1000,330,200),view:vw(1100,250,100,-900,250,1000)});
(()=>{const g=tubes.g;const N=towerSites.map(s=>s);const node=(i,y)=>{const s=N[i];return V(s.x,y,s.z)};
 const E=[[node(0,260),V(SP.x,350,SP.z)],[node(0,260),node(2,220)],[node(2,220),node(1,240)],[node(2,230),node(3,250)],[node(3,250),V(SP.x,350,SP.z)]];
 const ix=b=>towerSites.findIndex(s=>s.b===b);if(ix(845)>=0)E.push([node(3,240),node(ix(845),230)]);if(ix(539)>=0){E.push([node(0,250),node(ix(539),210)])}
 if(ix(41)>=0)E.push([V(SP.x,340,SP.z),node(ix(41),220)]);
 const gm=new T.MeshStandardMaterial({color:C('#d9f2ff'),roughness:.05,metalness:.2,transparent:true,opacity:.2,depthWrite:false,side:T.DoubleSide});
 const fm=flowMat(0x7fe8ff,.5,60.),rm=new T.MeshStandardMaterial({color:C('#e8eef2'),roughness:.3,metalness:.6});
 const TG=[[],[],[]],cvs=[];for(const[a,b]of E){const m=a.clone().lerp(b,.5);m.y-=a.distanceTo(b)*.035;const c=new T.CatmullRomCurve3([a,a.clone().lerp(m,.5).setY((a.y+m.y)/2),m,b.clone().lerp(m,.5).setY((b.y+m.y)/2),b]);cvs.push(c);
  const L=Math.max(20,Math.round(c.getLength()/12));TG[0].push(new T.TubeGeometry(c,L,5,14,false));TG[1].push(new T.TubeGeometry(c,L,.7,5,false));
  /* 本物のガラスの連絡通路と同じく、下に鉄骨の背骨(トラスの下弦)を通す */
  {const kp=c.getSpacedPoints(L).map(p=>p.clone().setY(p.y-5.4));TG[2].push(new T.TubeGeometry(new T.CatmullRomCurve3(kp),L,.45,6,false))}}
 /* v127: 軽くする: 8本のチューブのガラス・光の芯・背骨を、材料ごとに1つの形にまとめて3回で描く(見た目は同じ) */
 [gm,fm,rm].forEach((mt,k)=>g.add(new T.Mesh(mergeGeometries(TG[k]),mt)));
 /* ガラスを支える細い骨(約9mごと)と、60mごとの太い輪。1つの束で描いて軽く */
 let ribLod=()=>{};
 {const RB=[];for(const c of cvs){const Lc=c.getLength(),nr=Math.max(2,Math.floor(Lc/9));for(let k=0;k<=nr;k++)RB.push([c,k/nr,k%7===0||k===nr])}
  const P1=V(0,0,0),P2=V(0,0,0),Oo=new T.Object3D();
  for(const[thick,geo]of[[0,new T.TorusGeometry(5.08,.09,3,18)],[1,new T.TorusGeometry(5.3,.35,4,18)]])/* v159: 細い骨の断面の面数を減らす(太さ18cm・35cmの骨は、近くでも断面の角の数は見分けられない) */{const L2=RB.filter(r=>r[2]==thick),im=new T.InstancedMesh(geo,rm,L2.length);
   L2.forEach(([c,u],i)=>{c.getPointAt(u,P1);c.getPointAt(Math.min(1,u+.002),P2);if(u>=.998)c.getPointAt(.996,P2).sub(P1).negate().add(P1);Oo.position.copy(P1);Oo.lookAt(P2);Oo.updateMatrix();im.setMatrixAt(i,Oo.matrix)});g.add(im)}
  /* v143: 細い骨は、約400mより遠いチューブの分だけ面の少ない同じ輪にする(太さ18cmの輪はその距離では見分けがつかない) */
  {const im=g.children[g.children.length-2],lo=new T.InstancedMesh(new T.TorusGeometry(5.08,.09,3,16),rm,im.count);lo.count=0;im.computeBoundingSphere();lo.boundingSphere=im.boundingSphere.clone();g.add(lo);
   const L2=RB.filter(r=>r[2]==0),MT=cvs.map(()=>[]),SPt=cvs.map(c=>c.getSpacedPoints(12)),far=cvs.map(()=>-1),M=new T.Matrix4();
   L2.forEach(([c],i)=>{im.getMatrixAt(i,M);MT[cvs.indexOf(c)].push(M.clone())});
   ribLod=()=>{const cx=cam.position.x*10,cy=cam.position.y*10,cz=cam.position.z*10;let ch=false;
    for(let k=0;k<cvs.length;k++){let d=1e9;for(const p of SPt[k])d=Math.min(d,Math.hypot(p.x-cx,p.y-cy,p.z-cz));const f=d>400?1:0;if(f!==far[k]){far[k]=f;ch=true}}
    if(!ch)return;let a=0,b=0;for(let k=0;k<cvs.length;k++)for(const m of MT[k])far[k]?lo.setMatrixAt(b++,m):im.setMatrixAt(a++,m);
    im.count=a;lo.count=b;im.instanceMatrix.needsUpdate=lo.instanceMatrix.needsUpdate=true}}}
 const n=cvs.length*2,cap=new T.InstancedMesh(new T.SphereGeometry(1,12,8).scale(1.9,1.9,6.5),new T.MeshStandardMaterial({color:C('#ffffff'),roughness:.15,metalness:.5,emissive:0x9fe8ff,emissiveIntensity:.35}),n);g.add(cap);
 const o=new T.Object3D(),P=V(0,0,0),Q=V(0,0,0);
 tubes.tick=t=>{ribLod();cap.material.emissiveIntensity=.04+.4*U.night.value;for(let i=0;i<n;i++){const c=cvs[i>>1];let u=(t*.05/Math.max(.3,c.getLength()/1000)+i*.37)%2;if(u>1)u=2-u;u=Math.min(.999,Math.max(.001,u));c.getPointAt(u,P);c.getPointAt(Math.min(1,u+.002),Q);o.position.copy(P);o.lookAt(Q);o.updateMatrix();cap.setMatrixAt(i,o.matrix)}cap.instanceMatrix.needsUpdate=true}})();
// 海に浮かぶ輪の都市: 東京港の外の沖に、高さが波のように変わる輪。外側は段々の緑のテラス、内側はガラスの壁
// 湖のオーロラの映像の色の計算
const AUR_FS=`
uniform vec2 uRes;
uniform float uTime, uSeed, uHor, uFl;
uniform float uBurst, uBurstX, uBurstAge;
uniform float uGreen, uRed, uPurple, uRays, uRain;
uniform vec3 uZ;
uniform sampler2D uDisp;
uniform float uQ;

float hash(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
float n1(float x,float s){ float i=floor(x), f=fract(x); f=f*f*(3.-2.*f); return mix(hash(vec2(i,s)),hash(vec2(i+1.,s)),f); }
float n2(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y); }
float fb2(vec2 p){ return n2(p)*.55+n2(p*2.1+3.1)*.28+n2(p*4.3+7.7)*.17; }

/* 虹のオーロラ用: 色相hの色(0〜1) */
vec3 rainbow(float h){ return clamp(abs(mod(h*6.+vec3(0.,4.,2.),6.)-3.)-1.,0.,1.); }

float disp(float x){ return texture2D(uDisp,vec2(clamp((x+8.)/16.,0.,1.),.5)).r*12.-6.; }

float curtainZ(float x,float k,float z0){
  float s=uSeed*3.7+k*17.;
  float slope=(hash(vec2(k,uSeed))-.5)*1.1;
  float fold=.8+.5*hash(vec2(k+3.,uSeed));
  return z0+slope*x
    +2.4*(n1(x*.3+uTime*.016,s)-.5)
    +fold*sin(x*1.35+2.4*n1(x*.4-uTime*.03,s+2.)*3.14-uTime*.33)*(.55+.45*n1(x*.21,s+4.))   // ひだ(横へ流れる)
    +.35*(n1(x*3.6+uTime*.12,s+9.)-.5)
    +disp(x)*(1.-k*.25);
}

/* 幕を1回貫くごとの光。幕を斜めに見るほど明るい(ひだの折り返しが光る) */
vec3 hitGlow(vec3 rd,float s,float x,float k,float z0){
  float h=rd.y*s, hh=h-1.;
  if(hh<-.3 || hh>3.6) return vec3(0.);
  float topf=1.-smoothstep(2.3,3.5,hh);
  float e=.02, dzx=(curtainZ(x+e,k,z0)-curtainZ(x-e,k,z0))/(2.*e);
  float cosi=abs(rd.z-dzx*rd.x)/sqrt(1.+dzx*dzx);
  float L=min(1./max(cosi,.14),4.5);
  float hp=max(hh,0.);
  float flame=1.+uBurst*.5*sin(hh*7.-uTime*6.+x*2.);                              // 爆発中は光が上へ駆け上がる
  float pg=(smoothstep(-.05,.06,hh)*(exp(-hp*2.)+.7*exp(-hp*12.)) + .12*smoothstep(-.3,0.,hh)*step(hh,0.))*flame;
  float pr=smoothstep(.5,1.6,hh)*exp(-(hh-1.6)*.8)*uRed*(.45+uBurst*1.2);
  float pp=smoothstep(-.03,0.,hh)*(1.-smoothstep(0.,.12,hh))*uPurple*(.25+uBurst*1.6);
  // 虹のオーロラ: 裾の色が、幕に沿って横へ流れる虹になる(高さでも少しずつ色がずれる。爆発中は色が速くめぐる)
  vec3 gc=vec3(.18,1.,.48);
  if(uRain>0.){ float hu=fract(x*.2+k*.29+hh*.06-uTime*(.035+uBurst*.15)); gc=mix(gc,rainbow(hu)*.88+.14,uRain); }
  vec3 c=gc*pg*uGreen+vec3(1.,.13,.28)*pr+vec3(.7,.25,1.)*pp;
  float sp=.6+uBurst*2.;
  float r1=n1(x*7.+uTime*(.9*sp)+k*31.,uSeed+k);                // 光の筋は幕に沿って横へ走る
  float r2=n1(x*24.-uTime*(1.6*sp)+k*7.,uSeed+k+.5);
  float r3=n1(x*61.+uTime*(3.*sp),uSeed+k+.9);
  float rays=mix(1.,.12+1.2*r1*r1+.45*r2+.25*r3,uRays);
  float ptc=.2+1.1*n1(x*.35-uTime*.22,uSeed+k*3.);           // 明るい塊が横へ流れる
  float cell=floor(x*1.6);                                       // ところどころ脈打つ
  float pul=.75+.25*sin(uTime*(1.2+hash(vec2(cell,k))*2.5)+hash(vec2(cell,k+9.))*6.28);
  float bw=1.4+uBurstAge*2.2;
  float b=1.+uBurst*3.2*exp(-(x-uBurstX)*(x-uBurstX)/(bw*bw));
  return c*rays*ptc*pul*b*L*topf*(1.-k*.2)/(1.+s*.04);
}
/* 視線に沿って進み、幕を貫くたび(ひだがあれば何回も)光を足す */
vec3 curtain(vec3 rd,float k,float z0,float NS){
  vec3 acc=vec3(0.);
  float s0=max(max(.5,(z0-3.2)/rd.z),.7/rd.y), s1=min((z0+3.8)/rd.z,4.6/rd.y);   // 幕が見えうる高さの範囲だけ調べる
  if(s1<=s0) return acc;
  float jit=hash(gl_FragCoord.xy*.7+k)*.9;                   // 刻みを画素ごとにずらして、ギザギザを目立たなくする
  float sPrev=s0, fPrev=rd.z*s0-curtainZ(rd.x*s0,k,z0);
  for(int i=1;i<=26;i++){
    if(float(i)>NS) break;
    float t=min(1.,(float(i)-jit+.45)/NS);
    float sc=mix(s0,s1,t);
    float f=rd.z*sc-curtainZ(rd.x*sc,k,z0);
    if(f*fPrev<0.){
      float sr=sPrev+(sc-sPrev)*fPrev/(fPrev-f);
      acc+=hitGlow(rd,sr,rd.x*sr,k,z0);
    }
    sPrev=sc; fPrev=f;
  }
  return acc;
}
vec3 aurora(vec3 rd,float N){
  if(rd.y<.002||rd.z<.05) return vec3(0.);
  vec3 a=curtain(rd,0.,uZ.x,N)+curtain(rd,1.,uZ.y,N)+curtain(rd,2.,uZ.z,N);
  return a*.42;
}

float ridge(float x){ return uHor+.05+.075*fb2(vec2(x*2.2+uSeed*7.,uSeed))-.02*n1(x*11.+uSeed*3.,uSeed+2.); }
float forest(float x,float y){         // 針葉樹(トウヒ)の並び(1=木の中)。枝が段になって垂れる形
  float yr=y-uHor;
  if(yr>.13) return 0.;
  float m=step(yr,.008+.005*n1(x*50.,uSeed));
  for(int j=-2;j<=2;j++){
    float w=.017, ci=floor(x/w)+float(j);
    float hs=hash(vec2(ci,uSeed*5.));
    if(hs<.12) continue;
    float cxp=(ci+.5+(hash(vec2(ci,uSeed*9.))-.5)*.7)*w;
    float hgt=.028+.09*pow(hash(vec2(ci,uSeed*13.)),1.5);
    if(yr>hgt) continue;
    float u=abs(x-cxp);
    float trunk=hgt*.07;
    if(yr<trunk){ if(u<hgt*.012+.0006) m=1.; continue; }
    float tierH=hgt*.105;
    float tier=1.-fract((yr-trunk)/tierH);              // 段の下ほど枝が広い
    float rel=(hgt-yr)/(hgt-trunk);
    float half_=(hgt-yr)*.21*(.55+.6*tier*tier)+.0006;
    half_*=1.+.25*(hash(vec2(ci,floor((yr-trunk)/tierH)))-.5);
    if(rel<.08) half_=(hgt-yr)*.12+.0004;               // てっぺんの細い芯
    if(u<half_) m=1.;
  }
  return m;
}

vec3 sky(vec3 rd,vec2 p,float N){
  float e=rd.y;
  vec3 c=mix(vec3(.018,.035,.06),vec3(.004,.008,.022),smoothstep(0.,.7,e));
  c+=vec3(.03,.05,.06)*exp(-max(e,0.)*14.);
  // 天の川
  float mwd=p.y-uHor-.35-(p.x)*.55;
  float mw=exp(-mwd*mwd/.025)*(.4+.8*fb2(p*7.+uSeed));
  c+=vec3(.05,.06,.08)*mw*.35;
  // 星
  vec2 sp=p*uRes.y/(3.2*uQ+1.);
  for(int l=0;l<2;l++){
    vec2 g=sp*(l==0?1.:.55); vec2 ci=floor(g); float h=hash(ci+uSeed+float(l)*7.);
    float th=l==0?.86-mw*.12:.965;
    if(h>th){
      vec2 o=vec2(hash(ci+1.3),hash(ci+2.7))*.8+.1;
      float d=length(fract(g)-o);
      float br=pow((h-th)/(1.-th),2.2)*(l==0?.7:1.6);
      float tw=.75+.25*sin(uTime*(2.+h*6.)+h*40.);
      c+=vec3(.85,.9,1.)*br*tw*smoothstep(.22,0.,d)*(1.-exp(-e*30.));
    }
  }
  vec3 a=aurora(rd,N);
  c+=a;
  c+=vec3(.0,.02,.012)*clamp(a.g*.6,0.,1.);    // オーロラで空も少し明るむ
  return c;
}

vec3 scene(vec2 p,float N,out float glow){
  vec3 rd=normalize(vec3(p.x,p.y-uHor,uFl));
  glow=0.;
  if(forest(p.x,p.y)>.5) return vec3(.002,.003,.006);      // 木はまっ黒なシルエット
  float rg=ridge(p.x);
  if(p.y<rg){
    // 山: 雪をかぶった斜面が、オーロラの光をうっすら受ける(木より明るくして、木が見えるように)
    float k=(rg-p.y);
    vec3 m=vec3(.03,.045,.06)+vec3(.03,.075,.05)*exp(-k*60.)*(.7+uBurst);
    m+=vec3(.04,.05,.06)*fb2(vec2(p.x*30.,p.y*60.))*exp(-k*12.);
    m+=vec3(.01,.03,.02)*(.6+uBurst);
    return m;
  }
  return sky(rd,p,N);
}

void main(){
  vec2 p=(gl_FragCoord.xy-.5*uRes)/uRes.y;
  vec3 col; float g;
  if(p.y<uHor){
    // 湖: 上下を反転した景色を、さざ波で揺らして映す
    float dy=uHor-p.y;
    float rip=(n2(vec2(p.x*90.,p.y*420.+uTime*.8))-.5)*.006*(.3+dy*6.);
    vec2 q=vec2(p.x+rip,2.*uHor-p.y+rip*.3);
    col=scene(q,9.,g)*vec3(.5,.6,.68);
    col*=1.-smoothstep(.0,.35,dy)*.55;
    col+=vec3(.01,.015,.02)*smoothstep(.003,.0,dy);
  } else {
    col=scene(p,24.,g);
  }
  // 写真らしい階調
  col=1.-exp(-col*1.6);
  col=pow(col,vec3(.92));
  float v=length(p*vec2(.8,1.));
  col*=1.-.35*smoothstep(.35,.95,v);
  col+=(hash(gl_FragCoord.xy+fract(uTime*7.))-.5)*.018;
  gl_FragColor=vec4(col,1.);
}
`;
// 劇場と輪の壁に映す映像作品3本(光の玉の時計・湖のオーロラ・ガラスの建築)を、その場で動かす。
// 元のページの描画のしくみを移して、画面の外の小さなキャンバスで動かす。指でなぞる所は自動の筆跡で代わりにする。見えている時だけ、1秒に15〜30回だけ描く
const LIVE=(()=>{const FPS=MOB?18:30;
 const mul=a=>()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
 const mkc=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c};
 const ctex=c=>{const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.generateMipmaps=false;t.minFilter=T.LinearFilter;return t};
 // ---- 映像1: 光の玉が糸を伝って流れ落ちる時計(横幅が0〜59分、毎秒一滴が落ちる) ----
 function bead(W,H,gap){const cv=mkc(W,H),ctx=cv.getContext('2d');
  const PAL=[[0,95],[.05,38],[.11,352],[.24,318],[.38,272],[.55,226],[.78,194],[.92,166],[1,132]];
  const hueAt=x=>{x=Math.min(1,Math.max(0,x));for(let i=1;i<PAL.length;i++)if(x<=PAL[i][0]){const a=PAL[i-1],b=PAL[i],f=(x-a[0])/(b[0]-a[0]);return a[1]+(b[1]-a[1])*f}return 132};
  let hueV=0,hueT=0,hueDrawn=-9,seed=20261128,strands=[],sparks=[],bokeh=[];
  const gcv=mkc(160,64),gx=gcv.getContext('2d'),gAmp=[];{const r=mul(77);let v=.7;for(let i=0;i<160;i++){v+=(r()-.5)*.5;v=Math.min(1.25,Math.max(.25,v));gAmp.push(v)}}
  const sprites=[];for(let k=0;k<12;k++){const c=mkc(64,64),x=c.getContext('2d'),g=x.createRadialGradient(32,32,0,32,32,32),h=k*30;g.addColorStop(0,`hsla(${h},60%,92%,1)`);g.addColorStop(.18,`hsla(${h},100%,66%,.95)`);g.addColorStop(.5,`hsla(${h},100%,52%,.28)`);g.addColorStop(1,`hsla(${h},100%,50%,0)`);x.fillStyle=g;x.fillRect(0,0,64,64);sprites.push(c)}
  const envY=f=>{let u=Math.min(1,Math.max(0,f/.3));u=u*u*(3-2*u);return(.26+.74*u)*(.7+.3*f)};
  function pick(){const r=mul(seed);strands=[];const NS=Math.round(W/gap);
   for(let i=0;i<NS;i++){const z=Math.pow(r(),1.6),x=(i+.5+(r()-.5)*.9)/NS*W,p=(3.6+z*5.8+r()*1.6)*(z<.3?1.7:1),pk=[];for(let k=0;k<3;k++)pk.push({ph:r()*2000,len:40+r()*150,v:(18+r()*95)*(.55+.9*z)});
    strands.push({x,z,p,y0:r()*p,pk,boost:0,by:0,bw:.8+z*1.5,bh:1.15+z*2.1,a:.42+z*.5+r()*.15,pil:r()<.13,tw:r()*6.28,twf:1.2+r()*3.5})}
   strands.sort((a,b)=>a.z-b.z);const r2=mul(seed+31);sparks=[];for(let i=0,n=Math.round(W*H/1500);i<n;i++){const z=r2();sparks.push({x:r2()*W,y:r2()*H,vy:4+r2()*26*(.4+z),tw:r2()*6.28,twf:.8+r2()*3.4,a:.5+r2()*.5,sz:.9+z*1.9,hd:(r2()-.5)*50,l:60+Math.round(r2()*26)})}
   const r3=mul(seed+9);bokeh=[];for(let i=0,n=Math.round(W*H/4000);i<n;i++){const z=Math.pow(r3(),2.2);bokeh.push({x:r3()*W,y:r3()*H,z,r:1.3+z*5.2,vy:5+r3()*34*(.5+z),tw:r3()*6.28,twf:.6+r3()*2.2,hd:(r3()-.5)*70,st:r3()<.2?1.7:1,a:.6+r3()*.4})}}
  function recolor(){const hs=hueV*360;for(const s of strands){const h=((hueAt(s.x/W)+hs)%360+360)%360;s.cLo=`hsl(${h|0},100%,${(52+s.z*8)|0}%)`;s.cHi=`hsl(${h|0},85%,${(78+s.z*8)|0}%)`;
    const g=ctx.createLinearGradient(0,0,0,H),c0=`hsla(${h|0},100%,60%,`;g.addColorStop(0,c0+'0)');g.addColorStop(.3,c0+'.07)');g.addColorStop(.7,c0+'.2)');g.addColorStop(1,c0+'.4)');s.lg=g;
    if(s.pil){const g2=ctx.createLinearGradient(0,0,0,H),c1=`hsla(${h|0},100%,58%,`;g2.addColorStop(0,c1+'0)');g2.addColorStop(.35,c1+'.02)');g2.addColorStop(.65,c1+'.1)');g2.addColorStop(1,c1+'.38)');s.lgP=g2}}
   for(const o of sparks){const hh=((hueAt(o.x/W)+o.hd+hs)%360+360)%360;o.c=`hsl(${hh|0},100%,${o.l}%)`}
   gx.clearRect(0,0,160,64);for(let i=0;i<160;i++){const h=((hueAt(i/159)+hs)%360+360)%360,a=gAmp[i],g=gx.createLinearGradient(0,0,0,64),c=`hsla(${h|0},100%,56%,`;g.addColorStop(0,c+'0)');g.addColorStop(.45,c+(.04*a).toFixed(3)+')');g.addColorStop(.75,c+(.2*a).toFixed(3)+')');g.addColorStop(1,c+(.62*a).toFixed(3)+')');gx.fillStyle=g;gx.fillRect(i,0,1,64)}
   hueDrawn=hueV}
  pick();recolor();let tAcc=0,hueNext=20,sw=null,swNext=4;
  return{cv,tex:ctex(cv),name:['映像1','光の玉の時計'],col:[.16,.1,.22],step(T,dt){tAcc+=dt;
   if(tAcc>hueNext){hueNext=tAcc+20;hueT+=(Math.random()-.4)*.07}hueV+=(hueT-hueV)*(1-Math.exp(-dt*1.6));if(Math.abs(hueV-hueDrawn)>.0012)recolor();
   // 自動でなぞる: ときどき指が横に滑り、触れた糸に光が走る
   swNext-=dt;if(swNext<0&&!sw){sw={x0:Math.random()*W,x1:Math.random()*W,y:H*(.25+Math.random()*.5),t:0};swNext=5+Math.random()*6}
   if(sw){sw.t+=dt/1.4;const tx=sw.x0+(sw.x1-sw.x0)*Math.min(1,sw.t);for(const s of strands){const d=Math.abs(s.x-tx);if(d<46){const b=1-d/46;if(b>s.boost){s.boost=b;s.by=sw.y}}}if(sw.t>=1)sw=null}
   ctx.setTransform(1,0,0,1,0,0);ctx.globalCompositeOperation='source-over';ctx.globalAlpha=1;ctx.fillStyle='#02020a';ctx.fillRect(0,0,W,H);ctx.globalCompositeOperation='lighter';
   ctx.globalAlpha=.85+.15*Math.sin(T*.5);ctx.drawImage(gcv,0,H*.46,W,H*.54);
   const d=new Date(),sec=d.getSeconds(),ms=d.getMilliseconds(),mf=(d.getMinutes()+(sec+ms/1000)/60)/60,xm=W*(.04+.92*mf),tot=H+260,heads=[0,0,0];
   for(const s of strands){const mD=Math.abs(s.x-xm),isMin=mD<7,mk=isMin?1-mD/7:0;
    ctx.globalAlpha=Math.min(1,.55+s.z*.45+mk*1.2);ctx.fillStyle=s.lg;ctx.fillRect(s.x-(.3+s.z*.35),0,.6+s.z*.7,H);
    if(s.pil){ctx.globalAlpha=1;ctx.fillStyle=s.lgP;ctx.fillRect(s.x-(2.5+s.z*5),0,5+s.z*10,H)}
    for(let k=0;k<3;k++){const q=s.pk[k];heads[k]=((q.ph+q.v*T*(1+s.boost*1.5))%tot)-60}
    s.boost*=Math.exp(-dt*1.1);if(s.boost<.01)s.boost=0;let cur='';
    for(let y=s.y0,b=0;y<=H+s.bh;y+=s.p,b++){const e=envY(y/H);let pl=0;
     for(let k=0;k<3;k++){const q=s.pk[k],dy=heads[k]-y;if(dy>=0){if(dy<q.len*2.6)pl+=Math.exp(-dy/q.len*2.4)}else if(dy>-9){const u=dy/5;pl+=Math.exp(-u*u)}}
     if(s.boost>0){const db=(y-s.by)/90;pl+=s.boost*Math.exp(-db*db)}if(isMin)pl+=.5+mk*.8;
     const al=(s.a*.8+pl*.95)*e*(.7+.3*Math.sin(T*s.twf+b*1.7+s.tw));if(al<.015)continue;
     const st=pl>.5?s.cHi:s.cLo;if(st!==cur){ctx.fillStyle=st;cur=st}ctx.globalAlpha=al>1?1:al;const gw=pl>.5?s.bw*1.25:s.bw;ctx.fillRect(s.x-gw*.5,y-s.bh*.5,gw,s.bh)}}
   for(const o of sparks){o.y+=o.vy*dt;if(o.y>H+4){o.y=-3;o.x=Math.random()*W}const al=o.a*(.45+.55*Math.sin(T*o.twf+o.tw))*(.4+.6*envY(o.y/H));if(al<.05)continue;ctx.globalAlpha=al>1?1:al;ctx.fillStyle=o.c;ctx.fillRect(o.x-o.sz*.5,o.y-o.sz*.65,o.sz,o.sz*1.3)}
   for(const o of bokeh){o.y+=o.vy*dt;if(o.y>H+14){o.y=-10;o.x=Math.random()*W}const al=o.a*(.55+.45*Math.sin(T*o.twf+o.tw))*(.35+.65*envY(o.y/H)),h=((hueAt(o.x/W)+o.hd+hueV*360)%360+360)%360,sp=sprites[Math.round(h/30)%12],rr2=o.r*2.5;ctx.globalAlpha=al>1?1:al;ctx.drawImage(sp,o.x-rr2,o.y-rr2*o.st,rr2*2,rr2*2*o.st)}
   const xs=W*(.04+.92*(sec/60)),land=H*.93,hs=((hueAt(xs/W)+hueV*360)%360+360)%360;
   if(ms<820){const u=ms/820,yy=land*Math.pow(u,1.7);ctx.globalAlpha=.9;const tl=ctx.createLinearGradient(0,yy-70,0,yy);tl.addColorStop(0,`hsla(${hs|0},100%,70%,0)`);tl.addColorStop(1,`hsla(${hs|0},90%,85%,.9)`);ctx.fillStyle=tl;ctx.fillRect(xs-1.1,yy-70,2.2,70);ctx.globalAlpha=1;ctx.drawImage(sprites[Math.round(hs/30)%12],xs-16,yy-16,32,32)}
   else{const u2=Math.min(1,(ms-820)/1280);ctx.globalAlpha=Math.pow(1-u2,2)*.9;ctx.strokeStyle=`hsl(${hs|0},90%,70%)`;ctx.lineWidth=1.3;ctx.beginPath();ctx.ellipse(xs,land,5+u2*95,1.5+u2*17,0,0,6.2832);ctx.stroke()}
   ctx.globalAlpha=1;this.tex.needsUpdate=true}}}
 // ---- 映像3: 左右対称のガラスの建築が虹の帯の中を流れ、押さえた線から時間が流れ出す(スリットスキャン) ----
 function glassArc(iw,ih){const TAU=PI*2,PERIOD=12,F=Math.min(iw,ih)*.95,view=mkc(iw,ih),vctx=view.getContext('2d'),layer=mkc(iw,ih),lctx=layer.getContext('2d'),scratch=mkc(iw,ih),sctx=scratch.getContext('2d'),small=mkc(Math.round(iw/4),Math.round(ih/4)),smctx=small.getContext('2d'),tape=mkc(iw,ih),tctx=tape.getContext('2d');
  const hash=n=>{n=Math.imul(n^61^(n>>>16),9);n^=n>>>4;n=Math.imul(n,0x27d4eb2d);n^=n>>>15;return(n>>>0)/4294967296};
  const SPECTRA=[[[-.62,'#3a3cff'],[-.4,'#b43cff'],[-.26,'#ff3c9c'],[-.12,'#ff4a3a'],[-.03,'#ff8a1e'],[0,'#ffc83c'],[.04,'#a8f032'],[.12,'#3cff78'],[.24,'#3cd8ff'],[.4,'#3c6cff'],[.62,'#a03cff']],[[-.62,'#5a2cff'],[-.34,'#ff2cd8'],[-.12,'#ff5ab4'],[0,'#c8a0ff'],[.1,'#5afff0'],[.3,'#2c9cff'],[.62,'#8a2cff']],[[-.62,'#2a3cb4'],[-.34,'#c83c8c'],[-.14,'#ff6a4a'],[0,'#ffb450'],[.1,'#ffc04a'],[.3,'#e0507a'],[.62,'#3a3cc8']]];let specIdx=0;
  const bg=mkc(120,160),bgx=bg.getContext('2d');{const bw=120,bh=160,img=bgx.createImageData(bw,bh),r=mul(7),G=[],N=16;for(let i=0;i<N*N*4;i++)G.push(r());
   const vn=(x,y,o)=>{const xi=Math.floor(x),yi=Math.floor(y),xf=x-xi,yf=y-yi,g=(a,b)=>G[(((a%N)+N)%N+(((b%N)+N)%N)*N)*4+o],u=xf*xf*(3-2*xf),v=yf*yf*(3-2*yf);return(g(xi,yi)*(1-u)+g(xi+1,yi)*u)*(1-v)+(g(xi,yi+1)*(1-u)+g(xi+1,yi+1)*u)*v};
   for(let y=0;y<bh;y++)for(let x=0;x<bw;x++){let f=0,a=.5,fx=x/bw*4,fy=y/bh*4*bh/bw;for(let o=0;o<4;o++){f+=vn(fx,fy,o)*a;fx*=2.03;fy*=2.03;a*=.5}f=Math.max(0,f-.46)*2.4;const t=y/bh,i=(y*bw+x)*4;img.data[i]=8+f*(t<.55?120:40);img.data[i+1]=6+f*(t<.55?40:70);img.data[i+2]=28+f*(t<.55?90:150);img.data[i+3]=255}bgx.putImageData(img,0,0)}
  function makeSystem(nx,ny,seed){const r=mul(seed),P=[];for(let i=0;i<96;i++){const t=r();let p;
    if(t<.2)p={k:1,x:.01+Math.pow(r(),2)*.3,y:.02+r()*.1,w:.02+r()*.06,h:.4+r()*1.4,d:.2+r()*.6};
    else if(t<.66)p={k:2,x:.04+Math.pow(r(),2)*2,y:.03+Math.pow(r(),1.8)*1.1,w:.12+r()*.9,h:.06+r()*.35,n:2+(r()*5|0),d:.3+r()*1.2};
    else p={k:0,x:.05+Math.pow(r(),1.7)*2.4,y:.04+Math.pow(r(),1.6)*1.5,w:.1+r()*1.1,h:.08+r()*.8,d:r()<.5?0:.2+r()*.8};
    p.z0=r();p.a=.18+r()*.42;p.fl=r()*TAU;P.push(p)}
   const rays=[];for(let i=0;i<14;i++)rays.push({a:r()*PI/2*.95+.02,l:.4+r()*.6,fl:r()*TAU});const dust=[];for(let i=0;i<70;i++)dust.push({a:r()*PI/2,r0:r(),s:.5+r()*1.5,fl:r()*TAU});return{nx,ny,P,rays,dust,off:r()}}
  let S=makeSystem(.5,.56,20260925);
  function drawSystem(ph){const vx=S.nx*iw,vy=S.ny*ih;lctx.globalCompositeOperation='source-over';lctx.globalAlpha=1;lctx.fillStyle='#000';lctx.fillRect(0,0,iw,ih);lctx.globalCompositeOperation='lighter';const NEAR=.55,FAR=9,cyc=ph/TAU;
   const quad=(x0,y0,x1,y1,mode)=>{for(let sx=-1;sx<=1;sx+=2)for(let sy=-1;sy<=1;sy+=2){const ax=vx+sx*x0,bx=vx+sx*x1,ay=vy+sy*y0,by=vy+sy*y1,L=Math.min(ax,bx),Tp=Math.min(ay,by),w=Math.abs(bx-ax),h=Math.abs(by-ay);if(L>iw||Tp>ih||L+w<0||Tp+h<0)continue;mode===0?lctx.strokeRect(L,Tp,w,h):lctx.fillRect(L,Tp,w,h)}};
   const edge=(xa,ya,xb,yb)=>{for(let sx=-1;sx<=1;sx+=2)for(let sy=-1;sy<=1;sy+=2){lctx.moveTo(vx+sx*xa,vy+sy*ya);lctx.lineTo(vx+sx*xb,vy+sy*yb)}};
   for(const p of S.P){const f=((p.z0+cyc+S.off)%1+1)%1,z=FAR-(FAR-NEAR)*f,fade=Math.min(1,f/.2)*Math.min(1,(1-f)/.12);if(fade<=0)continue;const k=F/z,x0=p.x*k,y0=p.y*k,x1=(p.x+p.w)*k,y1=(p.y+p.h)*k,a=p.a*fade*(.72+.28*Math.sin(ph*3+p.fl))*Math.min(1,1.4/z+.2);
    lctx.lineWidth=Math.max(.6,k*.01);
    if(p.d>0){const k2=F/(z+p.d),X0=p.x*k2,Y0=p.y*k2,X1=(p.x+p.w)*k2,Y1=(p.y+p.h)*k2;lctx.strokeStyle=`rgba(255,255,255,${a*.45})`;quad(X0,Y0,X1,Y1,0);lctx.beginPath();edge(x0,y0,X0,Y0);edge(x1,y0,X1,Y0);edge(x0,y1,X0,Y1);edge(x1,y1,X1,Y1);lctx.stroke();lctx.fillStyle=`rgba(255,255,255,${a*.05})`;quad(X0,Y0,X1,Y1,1)}
    lctx.strokeStyle=`rgba(255,255,255,${a*.85})`;lctx.fillStyle=`rgba(255,255,255,${a*(p.k===0?.05:.07)})`;quad(x0,y0,x1,y1,1);quad(x0,y0,x1,y1,0);
    if(p.k===2){lctx.fillStyle=`rgba(255,255,255,${a*.5})`;const hh=Math.max(.6,(y1-y0)*.035);for(let j=1;j<=p.n;j++){const yy=y0+(y1-y0)*j/(p.n+1);quad(x0,yy,x1,yy+hh,1)}}
    if(p.k===1){lctx.fillStyle=`rgba(255,255,255,${a*.3})`;quad(x0+(x1-x0)*.4,y0,x0+(x1-x0)*.6,y1,1)}}
   let g=lctx.createLinearGradient(vx-iw*.02,0,vx+iw*.02,0);g.addColorStop(0,'rgba(255,255,255,0)');g.addColorStop(.5,'rgba(255,255,255,.2)');g.addColorStop(1,'rgba(255,255,255,0)');lctx.fillStyle=g;lctx.fillRect(vx-iw*.02,0,iw*.04,ih);lctx.fillStyle='rgba(255,255,255,.55)';lctx.fillRect(vx-.6,0,1.2,ih);
   g=lctx.createLinearGradient(0,vy-ih*.02,0,vy+ih*.02);g.addColorStop(0,'rgba(255,255,255,0)');g.addColorStop(.5,'rgba(255,255,255,.18)');g.addColorStop(1,'rgba(255,255,255,0)');lctx.fillStyle=g;lctx.fillRect(0,vy-ih*.02,iw,ih*.04);
   lctx.lineWidth=1;for(const R2 of S.rays){const a=.08+.1*Math.sin(ph*2+R2.fl),L=Math.max(iw,ih)*1.3*R2.l;lctx.strokeStyle=`rgba(255,255,255,${a})`;lctx.beginPath();for(let sx=-1;sx<=1;sx+=2)for(let sy=-1;sy<=1;sy+=2){lctx.moveTo(vx,vy);lctx.lineTo(vx+sx*Math.cos(R2.a)*L,vy+sy*Math.sin(R2.a)*L)}lctx.stroke()}
   for(const d of S.dust){const f=(d.r0+cyc*2)%1,rr2=Math.pow(f,2.2)*Math.max(iw,ih)*.9,a=Math.min(1,f*4)*(1-f)*(.6+.4*Math.sin(ph*5+d.fl)),s=Math.max(1,d.s*(.5+f*2));lctx.fillStyle=`rgba(255,255,255,${a})`;for(let sx=-1;sx<=1;sx+=2)for(let sy=-1;sy<=1;sy+=2)lctx.fillRect(vx+sx*Math.cos(d.a)*rr2-s/2,vy+sy*Math.sin(d.a)*rr2-s/2,s,s)}}
  function glitch(ph){const vx=S.nx*iw,vy=S.ny*ih;sctx.globalCompositeOperation='copy';sctx.drawImage(layer,0,0);sctx.globalCompositeOperation='source-over';lctx.globalCompositeOperation='lighter';const sd=(S.off*1e6|0)+Math.floor(ph/TAU*PERIOD*7)*131;
   for(let i=0;i<3;i++){const dy=hash(sd+i*7)*ih*.45,hh=ih*(.02+hash(sd+i*7+1)*.14),a=.12+hash(sd+i*7+2)*.22;lctx.globalAlpha=a;for(const s of[-1,1]){const y=vy+s*dy;if(y<0||y>=ih)continue;lctx.drawImage(scratch,0,Math.floor(y),iw,1,0,s>0?y:y-hh,iw,hh)}
    const dx=hash(sd+i*7+3)*iw*.45,ww=iw*(.02+hash(sd+i*7+4)*.2);lctx.globalAlpha=a*.8;for(const s of[-1,1]){const x=vx+s*dx;if(x<0||x>=iw)continue;lctx.drawImage(scratch,Math.floor(x),0,1,ih,s>0?x:x-ww,0,ww,ih)}}lctx.globalAlpha=1}
  function colorize(){const vy=S.ny*ih,sp=SPECTRA[specIdx];sctx.globalCompositeOperation='copy';sctx.drawImage(layer,0,0);const g=lctx.createLinearGradient(0,vy-ih*.62,0,vy+ih*.62);sp.forEach(([d,c])=>g.addColorStop(Math.min(1,Math.max(0,(d+.62)/1.24)),c));
   lctx.globalCompositeOperation='multiply';lctx.fillStyle=g;lctx.fillRect(0,0,iw,ih);lctx.globalCompositeOperation='lighter';lctx.globalAlpha=.07;lctx.drawImage(scratch,0,0);lctx.globalAlpha=1}
  function pushV(xp,dir,s){xp=Math.round(xp);if(xp<0||xp>=iw)return;const x0=dir>0?xp:0,w=dir>0?iw-xp:xp+1;if(w<=s)return;sctx.globalCompositeOperation='copy';sctx.drawImage(tape,0,0);tctx.save();tctx.beginPath();tctx.rect(x0,0,w,ih);tctx.clip();tctx.globalCompositeOperation='copy';tctx.drawImage(scratch,x0,0,w,ih,x0+dir*s,0,w,ih);tctx.globalCompositeOperation='source-over';tctx.drawImage(view,xp,0,1,ih,dir>0?xp:xp-s+1,0,s,ih);tctx.restore()}
  function pushH(yp,dir,s){yp=Math.round(yp);if(yp<0||yp>=ih)return;const y0=dir>0?yp:0,h=dir>0?ih-yp:yp+1;if(h<=s)return;sctx.globalCompositeOperation='copy';sctx.drawImage(tape,0,0);tctx.save();tctx.beginPath();tctx.rect(0,y0,iw,h);tctx.clip();tctx.globalCompositeOperation='copy';tctx.drawImage(scratch,0,y0,iw,h,0,y0+dir*s,iw,h);tctx.globalCompositeOperation='source-over';tctx.drawImage(view,0,yp,iw,1,0,dir>0?yp:yp-s+1,iw,s);tctx.restore()}
  // 自動で押さえる指: ときどき1本、中央から離れた所を数秒押さえてゆっくり動く。帯がたまったら静かに消して、建築を建て直す
  let clock=0,sl=null,slNext=3,fill=0,fadeT=0;
  return{cv:view,tex:ctex(view),name:['映像3','ガラスの建築'],col:[.2,.1,.24],step(T,dt){clock+=dt;const ph=(clock/PERIOD)*TAU%TAU;
   vctx.globalCompositeOperation='source-over';vctx.globalAlpha=1;vctx.drawImage(bg,0,0,iw,ih);drawSystem(ph);glitch(ph);colorize();vctx.globalCompositeOperation='lighten';vctx.drawImage(layer,0,0);
   smctx.globalCompositeOperation='copy';smctx.drawImage(view,0,0,small.width,small.height);vctx.globalCompositeOperation='lighter';vctx.globalAlpha=.16;vctx.drawImage(small,0,0,iw,ih);vctx.globalAlpha=1;vctx.globalCompositeOperation='source-over';
   slNext-=dt;if(!sl&&slNext<0&&fadeT<=0){const v=Math.random()<.6;sl={o:v?'v':'h',p:v?iw*(.5+(Math.random()<.5?-1:1)*(.08+Math.random()*.3)):ih*(.56+(Math.random()<.5?-1:1)*(.08+Math.random()*.3)),dp:(Math.random()-.5)*30,life:2+Math.random()*2.5};slNext=4+Math.random()*4}
   if(sl){sl.life-=dt;sl.p+=sl.dp*dt;const L=sl.o==='v'?iw:ih,c=sl.o==='v'?S.nx*iw:S.ny*ih,d=sl.p-c,s=Math.max(1,Math.round(L*.32*dt));
    const P=[[c+d,d>=0?1:-1],[c-d,d>=0?-1:1]];P.forEach(([p,dir])=>sl.o==='v'?pushV(p,dir,s):pushH(p,dir,s));fill+=dt;if(sl.life<0)sl=null}
   if(fill>14&&!sl&&fadeT<=0){fadeT=1.5;fill=0}
   if(fadeT>0){fadeT-=dt;tctx.globalCompositeOperation='destination-out';tctx.fillStyle='rgba(0,0,0,.08)';tctx.fillRect(0,0,iw,ih);tctx.globalCompositeOperation='source-over';if(fadeT<=0){tctx.clearRect(0,0,iw,ih);specIdx=(specIdx+1)%3;S=makeSystem(.5,.56,(Math.random()*1e9)|0)}}
   vctx.drawImage(tape,0,0);if(sl){vctx.globalCompositeOperation='lighter';vctx.fillStyle='rgba(255,255,255,.5)';const c=sl.o==='v'?S.nx*iw:S.ny*ih,d=sl.p-c;for(const p of[c+d,c-d])sl.o==='v'?vctx.fillRect(p-.75,0,1.5,ih):vctx.fillRect(0,p-.75,iw,1.5);vctx.globalCompositeOperation='source-over'}
   this.tex.needsUpdate=true}}}
 // ---- 映像2: 湖に映る虹のオーロラ(元の色の計算をそのまま、画面の外で描く) ----
 function aur(w,h){const rt=new T.WebGLRenderTarget(w,h,{depthBuffer:false,generateMipmaps:false,minFilter:T.LinearFilter});
  const NB=64,dU=new Float32Array(NB),dV=new Float32Array(NB),db=new Uint8Array(NB*4),dt2=new T.DataTexture(db,NB,1);dt2.minFilter=dt2.magFilter=T.LinearFilter;dt2.needsUpdate=true;
  const KINDS=[{green:1.05,red:.12,purple:.2,rays:.9,z:[3.6,6.5,11],rain:1},{green:1,red:.3,purple:.35,rays:.9,z:[3.6,6.5,11]},{green:1.15,red:1.2,purple:.9,rays:1,z:[3.2,5.2,8.5]}];
  const un={uRes:{value:new T.Vector2(w,h)},uTime:{value:0},uSeed:{value:Math.random()*50},uHor:{value:-.22},uFl:{value:.62},uBurst:{value:0},uBurstX:{value:0},uBurstAge:{value:0},uGreen:{value:1},uRed:{value:0},uPurple:{value:0},uRays:{value:1},uRain:{value:0},uZ:{value:new T.Vector3(3.6,6.5,11)},uDisp:{value:dt2},uQ:{value:.7}};
  const setK=k=>{un.uGreen.value=k.green;un.uRed.value=k.red;un.uPurple.value=k.purple;un.uRays.value=k.rays;un.uRain.value=k.rain||0;un.uZ.value.set(...k.z.map(z=>z*(.9+Math.random()*.2)));un.uSeed.value=Math.random()*50};setK(KINDS[0]);
  const mat=new T.ShaderMaterial({uniforms:un,depthTest:false,depthWrite:false,vertexShader:'void main(){gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:AUR_FS});
  const sc=new T.Scene(),cm=new T.OrthographicCamera(-1,1,1,-1,0,1),q=new T.Mesh(new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,3,-1,0,-1,3,0],3)),mat);q.frustumCulled=false;sc.add(q);
  const cl=(v,a,b)=>v<a?a:v>b?b:v;let clock=0,nextAuto=6,drag=null,dragNext=3,kn=0,kindT=0;
  // 自動の指: ときどき空をなぞってオーロラの裾を寄せ、ときどき軽く叩いて光を弾けさせる
  const pull=(px,py)=>{const rd=[px,py-un.uHor.value,un.uFl.value];if(rd[1]<=.02)return;const zf=cl(rd[2]/rd[1],1.6,16),wx=rd[0]/rd[2]*zf,b=(wx+8)/16*(NB-1);for(let i=0;i<NB;i++){const g=Math.exp(-(i-b)*(i-b)/3.2);dU[i]+=((zf-un.uZ.value.x)-dU[i])*.35*g;dV[i]*=1-.5*g}};
  return{tex:rt.texture,lin:true,name:['映像2','湖のオーロラ'],col:[.06,.2,.16],step(Tm,dt){clock+=dt;kindT+=dt;if(kindT>40){kindT=0;kn=(kn+1)%KINDS.length;setK(KINDS[kn]);dU.fill(0);dV.fill(0)}
   dragNext-=dt;if(!drag&&dragNext<0){drag={x0:(Math.random()-.5)*.6,x1:(Math.random()-.5)*.6,y:-.05+Math.random()*.25,t:0};dragNext=6+Math.random()*6}
   if(drag){drag.t+=dt/1.6;pull(drag.x0+(drag.x1-drag.x0)*Math.min(1,drag.t),drag.y);if(drag.t>=1)drag=null}
   for(let s=0;s<3;s++){const hh=dt/3;for(let i=0;i<NB;i++){const l=dU[i>0?i-1:i],r=dU[i<NB-1?i+1:i];dV[i]+=(26*(l+r-2*dU[i])-.9*dV[i]-.12*dU[i])*hh}for(let i=0;i<NB;i++)dU[i]+=dV[i]*hh}
   for(let i=0;i<NB;i++){db[i*4]=cl((dU[i]+6)/12,0,1)*255;db[i*4+3]=255}dt2.needsUpdate=true;
   un.uBurstAge.value+=dt;un.uBurst.value*=Math.pow(.82,dt);nextAuto-=dt;if(nextAuto<0){nextAuto=12+Math.random()*14;un.uBurstX.value=(Math.random()-.5)*4;un.uBurstAge.value=0;un.uBurst.value=Math.max(un.uBurst.value,.5+Math.random()*.3)}
   un.uTime.value=clock;const R=FUT.R,prev=R.getRenderTarget(),xr=R.xr.enabled;R.xr.enabled=false;R.setRenderTarget(rt);R.render(sc,cm);R.setRenderTarget(prev);R.xr.enabled=xr}}}
 const W2=[bead(360,480,MOB?5.4:4.2),aur(MOB?240:300,MOB?320:400),glassArc(360,480)];
 // 輪の都市の壁用の横長(4:1)。壁一面に1つの作品を映す
 const WW=MOB?768:1024,WH=WW/4,W3=[bead(WW,WH,MOB?5.6:5),aur(MOB?640:800,MOB?160:200),glassArc(WW,WH)];W3.forEach((w,i)=>{w.col=W2[i].col;w.name=W2[i].name});
 const all=[...W2,...W3],last=all.map(()=>-1);
 // 見える所で使うときだけ描く(同じ時刻に2回は描かない)
 const use=(i,t)=>{const w=all[i];if(last[i]>=0&&t-last[i]<1/FPS)return w;const dt=last[i]<0?1/FPS:Math.min(.1,t-last[i]);last[i]=t;try{w.step(t,dt)}catch(e){console.error('live art',e);w.step=()=>{}}return w};
 return{W:W2,WIDE:W3,use,now:-1,SEG:24}})();

const ring=item({p:2,y:2072,sub:1,name:'海に浮かぶ輪の都市',fact:'有明の南東の海で、浮かぶ街をぐるりと囲む直径約780mの輪の形の街(想像。2つで1つの海上都市。船の通り道とふ頭の前をよけた位置で、場所は推定)。外側は海から内へ段々に上がる庭のテラス、内側のガラスの壁の奥はひと続きのLEDの画面で、壁一面に映像作品5本が1つずつ動いて映る(30秒ごとに次の作品へ)。輪の上端はゆるい波の形で、南が切れて船の出入口になり、中の入り江には浅瀬・桟橋・船、まん中の浮かぶ街へ細い橋が3本かかる。夜は段ごとに暖かい明かり',lab:V(RC.x,135,RC.z-345),view:vw(RC.x,30,RC.z,-420,300,780)});
(()=>{const g=ring.g,R=RC.R,GAP=.5,AC=1.75,A0=AC+GAP,A1=AC-GAP+PI*2,seg=200;
 const ss=(e0,e1,x)=>{const t=Math.min(1,Math.max(0,(x-e0)/(e1-e0)));return t*t*(3-2*t)};
 const F=a=>ss(0,.45,a-A0)*ss(0,.45,A1-a);// 切れ目に向かって低く細くなる
 const H=a=>(46+40*(.5+.5*Math.cos(a+PI/2))+6*Math.sin(a*5))*Math.pow(F(a),.6);// 上端はゆるい波、北がいちばん高い
 // 断面(輪の中心線からの外向きの距離, 高さの割合, 種類): g=ガラスの段の壁 p=植え込み w=白い上端 i=内側のガラスの壁 s=水ぎわの遊歩道
 const PR=[[78,0,'g'],[78,.07,'p'],[66,.07,'g'],[66,.22,'p'],[54,.22,'g'],[54,.38,'p'],[42,.38,'g'],[42,.54,'p'],[30,.54,'g'],[30,.7,'p'],[18,.7,'g'],[18,.85,'p'],[7,.85,'g'],[7,1,'w'],[-4,1,'i'],[-16,.03,'s'],[-26,.03,'s'],[-26,0,'x']];
 const B={};const bk=k=>B[k]||(B[k]={p:[],t:[],i:[]});
 const pt=(a,d,h)=>{const f=F(a),r=R+d*(.4+.6*f),y=h*H(a)+.6;return[RC.x+Math.cos(a)*r,y,RC.z+Math.sin(a)*r]};
 // 内側の壁の作品の並び: 1枚の幅=壁の高さ×0.75(縦長の絵がつぶれない)
 const UC=[0];for(let i=1;i<=seg;i++){const a=A0+(A1-A0)*(i-.5)/seg;UC.push(UC[i-1]+(A1-A0)/seg*(R-10)/(Math.max(28,H(a))*.78))}
 for(let k=0;k<PR.length-1;k++){const[d0,h0,ty]=PR[k],[d1,h1]=PR[k+1];if(ty==='x')continue;const b=bk(ty),base=b.p.length/3;
  for(let i=0;i<=seg;i++){const a=A0+(A1-A0)*i/seg;for(const[d,h]of[[d0,h0],[d1,h1]]){const p=pt(a,d,h);b.p.push(...p);ty==='i'?b.t.push(UC[i],p[1],(h-.03)/.97):b.t.push(a*(R+d),p[1],k)}}
  for(let i=0;i<seg;i++){const q=base+i*2;b.i.push(q,q+1,q+2,q+1,q+3,q+2)}}
 const geo=b=>{const gg=new T.BufferGeometry();gg.setAttribute('position',new T.Float32BufferAttribute(b.p,3));gg.setAttribute('aT',new T.Float32BufferAttribute(b.t,3));gg.setIndex(b.i);gg.computeVertexNormals();return gg};
 // ガラスの壁: 2.4mごとの細い白い方立てと、4mごとの階の線。夜は部屋ごとに暖かい明かり
 const gm=new T.MeshStandardMaterial({color:C('#58788c'),roughness:.06,metalness:.75,envMapIntensity:1.2,side:T.DoubleSide});gm.extensions={derivatives:true};gm.customProgramCacheKey=()=>'ringg';
 gm.onBeforeCompile=s=>{s.uniforms.uNight=U.night;
  s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute vec3 aT;varying vec3 vT;').replace('#include <begin_vertex>','#include <begin_vertex>\nvT=aT;');
  s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vT;uniform float uNight;float rh(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}')
  .replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
  {vec2 q=vec2(vT.x/2.4,vT.y/4.);vec2 f=abs(fract(q)-.5)*2.;float w=max(fwidth(q.x),fwidth(q.y));float fade=1.-clamp(w*1.6-.4,0.,1.);
   float fin=smoothstep(.86,.96,f.x)*fade,flo=smoothstep(.9,.97,f.y)*fade;float frame=max(fin,flo*.8);
   diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.93,.95,.96),frame*.85);
   float on=step(.38,rh(floor(q)+vT.z*7.));float on2=step(.3,rh(floor(q)+vT.z*7.));totalEmissiveRadiance+=mix(vec3(1.,.64,.36),vec3(1.,.85,.68),rh(floor(q)*2.7))*on2*(1.-frame)*uNight*.95*(.55+.45*rh(floor(q)*1.3));}`)};
 // 内側の壁はガラスの奥の、ひと続きのLEDの画面。映像作品1つを壁一面に映す(横長4:1の絵を、継ぎ目が出ないよう左右反転しながら並べる)
 const reps=Math.max(1,Math.round(UC[seg]/7.6)),uSpan={value:UC[seg]/reps},uLT={value:LIVE.WIDE[0].tex},uLD={value:0},uLOn={value:0};
 const fm=new T.MeshStandardMaterial({color:C('#10161c'),roughness:.35,metalness:.3,envMapIntensity:.35,side:T.DoubleSide});fm.customProgramCacheKey=()=>'ringlive';
 fm.onBeforeCompile=s=>{s.uniforms.uNight=U.night;s.uniforms.uL=uLT;s.uniforms.uLD=uLD;s.uniforms.uLOn=uLOn;s.uniforms.uSpan=uSpan;
  s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute vec3 aT;varying vec3 vT;').replace('#include <begin_vertex>','#include <begin_vertex>\nvT=aT;');
  s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vT;uniform float uNight,uLD,uLOn,uSpan;uniform sampler2D uL;')
  .replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
  {float u=vT.x/uSpan,fu=fract(u);if(mod(floor(u),2.)>.5)fu=1.-fu;float y=clamp(vT.z,0.,1.);
   vec3 a=texture(uL,vec2(.003+fu*.994,.01+y*.98)).rgb;if(uLD>.5)a=pow(a,vec3(2.2))*(uLD>1.5?.68:1.);
   float edge=smoothstep(0.,.012,y)*smoothstep(1.,.988,y);
   float fr=1.-smoothstep(.004,.01,min(y,1.-y));
   diffuseColor.rgb=mix(diffuseColor.rgb*.35,vec3(.9,.92,.94),fr);
   /* v188: 夜は明るい所を頭打ちにする。前は白い絵の時に周りまで真っ白になった(依頼) */vec3 e=a*1.55*mix(.75,.6,uNight);{float pk=max(e.r,max(e.g,e.b)),cp=pk<.25?pk:.25+.22*(1.-exp(-(pk-.25)/.22));e*=mix(1.,cp/max(pk,1e-4),min(1.,uNight/.6));}totalEmissiveRadiance+=e*edge*uLOn;}`)};
 const wm=new T.MeshStandardMaterial({color:C('#f1f3f2'),roughness:.35,metalness:.1,side:T.DoubleSide});
 const pm=new T.MeshStandardMaterial({color:C('#56744a'),roughness:.95,side:T.DoubleSide});
 /* 植え込みの面: 芝・低木の茂み・土の見える所がまだらに混ざる(のっぺりした一色にしない) */
 pm.customProgramCacheKey=()=>'ringp';pm.onBeforeCompile=s=>{s.uniforms.uNight=U.night;s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vPg;').replace('#include <project_vertex>','#include <project_vertex>\nvPg=(modelMatrix*vec4(transformed,1.)).xyz;');
  s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vPg;uniform float uNight;float hg(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}float ng(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hg(i),hg(i+vec2(1,0)),f.x),mix(hg(i+vec2(0,1)),hg(i+vec2(1,1)),f.x),f.y);}')
  .replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
  {vec2 q=vPg.xz;float n=ng(q*.08)*.6+ng(q*.3)*.3+ng(q*1.3)*.1;float sh=smoothstep(.5,.62,n);float soil=smoothstep(.2,.12,n);
   vec3 lawn=vec3(.36,.5,.25),shrub=vec3(.18,.3,.15)*(.8+.4*ng(q*2.1)),dirt=vec3(.36,.3,.22);
   diffuseColor.rgb=mix(mix(lawn,shrub,sh),dirt,soil*.7)*(.9+.2*ng(q*.6));
   /* v149: 夜は屋上庭園の足もと灯・木のライトアップのような暖かい光だまり */
   totalEmissiveRadiance+=vec3(1.,.7,.42)*uNight*.16*smoothstep(.62,.86,ng(q*.11+3.7));}`)};
 const sm2=new T.MeshStandardMaterial({color:C('#d8d2c4'),roughness:.8,side:T.DoubleSide});
 for(const[k,m]of[['g',gm],['i',fm],['p',pm],['w',wm],['s',sm2]])if(B[k]){const ms=new T.Mesh(geo(B[k]),m);ms.castShadow=k!=='s';ms.receiveShadow=true;g.add(ms)}
 /* v149: 水面に映る光。本物の夜のベイエリアの写真と同じく、明るい画面や窓の光は水面に縦に長くのびて、さざ波で細かく途切れて映る。
    内側の入り江: 壁の映像作品を、壁と水面の鏡の関係(見る高さの角度)で計算して、そのまま揺らいだ色で映す。ドームの足もとには暖かい光。
    外側: 段の窓と縁の灯りが水面に暖かく映る。水面は1枚の輪で描く(1回の描画) */
 {const RW=R-16,ri=212,ro=R-26,o1=R+78,o2=R+165,P=[],A=[],I=[];
  const ring2=(r0,r1,fl)=>{const b=P.length/3;for(let i=0;i<=seg;i++){const a=A0+(A1-A0)*i/seg;for(const r of[r0,r1]){P.push(Math.cos(a)*r,0,Math.sin(a)*r);A.push(UC[i],Math.max(28,H(a)),fl)}}
   for(let i=0;i<seg;i++){const q=b+i*2;I.push(q,q+1,q+2,q+1,q+3,q+2)}};ring2(ri,ro,0);ring2(o1,o2,1);
  const rg=new T.BufferGeometry();rg.setAttribute('position',new T.Float32BufferAttribute(P,3));rg.setAttribute('aW',new T.Float32BufferAttribute(A,3));rg.setIndex(I);
  const rf=new T.Mesh(rg,new T.ShaderMaterial({uniforms:fogU({uT:U.time,uN:U.night,uL:uLT,uLD:uLD,uLOn:uLOn,uSpan:uSpan}),fog:true,transparent:true,depthWrite:false,blending:T.AdditiveBlending,
   vertexShader:`attribute vec3 aW;varying vec3 vW,vP;${FOGV}void main(){vW=aW;vP=position;vec4 mv=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*mv;${FOGVS}}`,
   fragmentShader:`uniform float uT,uN,uLD,uLOn,uSpan;uniform sampler2D uL;varying vec3 vW,vP;${FOGP}
    void main(){vec3 wp=vP+vec3(${RC.x.toFixed(1)},.4,${RC.z.toFixed(1)});vec3 dv=cameraPosition-wp;float hd=max(length(dv.xz),1.),tn=max(dv.y,.5)/hd,cs=dv.y/length(dv);
     float F=.02+.98*pow(1.-clamp(cs,0.,1.),5.);float r=length(vP.xz),an=atan(vP.z,vP.x);
     float rip=sin(r*1.9+sin(an*410.)*1.6-uT*1.7)*.5+sin(r*.73-an*230.+uT*1.1)*.5;float brk=smoothstep(-.35,.6,rip);vec3 col=vec3(0.);
     if(vW.z<.5){float sd=${RW.toFixed(1)}-r,y=sd*tn/vW.y;
      if(y<1.){float u=vW.x/uSpan+rip*.004,fu=fract(u);if(mod(floor(u),2.)>.5)fu=1.-fu;vec3 a=texture(uL,vec2(.003+fu*.994,.01+clamp(y+rip*.03,0.,1.)*.98),2.).rgb;if(uLD>.5)a=pow(a,vec3(2.2))*(uLD>1.5?.68:1.);
       vec3 e=a*1.55*mix(.75,.6,uN);{float pk=max(e.r,max(e.g,e.b)),cp=pk<.25?pk:.25+.22*(1.-exp(-(pk-.25)/.22));e*=mix(1.,cp/max(pk,1e-4),min(1.,uN/.6));}col+=e*uLOn*mix(1.,.6,uN)*(.22+1.2*F)*brk*smoothstep(1.,.85,y)*mix(.35,1.,uN);}
      col+=vec3(1.,.7,.42)*uN*.3*exp(-(r-${ri.toFixed(1)})/16.)*(.5+.5*brk);}
     else{float sd=r-${o1.toFixed(1)};col+=vec3(1.,.68,.4)*uN*(.12+.9*F)*exp(-sd/30.)*brk*(.55+.45*sin(an*260.));}
     gl_FragColor=vec4(col*(1.-fogK()*.85),1.);}`}));
  rf.position.set(RC.x,.4,RC.z);rf.renderOrder=1;g.add(rf);if(window.REFL_HIDE)REFL_HIDE.push(rf)}
 // 段の縁の明かり(夜に暖かく灯る細い線)
 const lm=new T.ShaderMaterial({uniforms:{uN:U.night},transparent:true,depthWrite:false,blending:T.AdditiveBlending,vertexShader:'void main(){gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'uniform float uN;void main(){gl_FragColor=vec4(vec3(1.,.78,.5)*(.04+uN*1.3),1.);}'});
 for(const[d,h]of[[66,.22],[42,.54],[18,.85],[7,1],[-26,.03]]){const P=[];for(let i=0;i<=120;i++){const a=A0+(A1-A0)*i/120;const p=pt(a,d,h);P.push(V(p[0],p[1]+.5,p[2]))}g.add(new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(P),240,.45,4,false),lm))}
 /* 段の縁の手すり: 本物の屋上庭園やテラスと同じく、高さ約1.1mのガラスの手すりと、上に細い金属の笠木 */
 {const gp=[],gi=[],rp=[],ri=[];for(const[[d0,h0]]of PR.map((r,i)=>[r,PR[i+1]]).filter(([r,n])=>n&&r[2]==='p')){const b0=gp.length/3,b1=rp.length/3;
   for(let i=0;i<=seg;i++){const a=A0+(A1-A0)*i/seg,p=pt(a,d0-.3,h0);gp.push(p[0],p[1],p[2],p[0],p[1]+1.05,p[2]);rp.push(p[0],p[1]+1.02,p[2],p[0],p[1]+1.12,p[2])}
   for(let i=0;i<seg;i++){const q=b0+i*2,r2=b1+i*2;gi.push(q,q+1,q+2,q+1,q+3,q+2);ri.push(r2,r2+1,r2+2,r2+1,r2+3,r2+2)}}
  const mk=(P,I,m)=>{const gg=new T.BufferGeometry();gg.setAttribute('position',new T.Float32BufferAttribute(P,3));gg.setIndex(I);gg.computeVertexNormals();g.add(new T.Mesh(gg,m))};
  mk(gp,gi,new T.MeshStandardMaterial({color:C('#cfe0e6'),roughness:.05,metalness:.2,transparent:true,opacity:.22,side:T.DoubleSide,depthWrite:false}));
  mk(rp,ri,new T.MeshStandardMaterial({color:C('#c7ccd0'),roughness:.35,metalness:.7,side:T.DoubleSide}))}
 // 植え込みの木(丸い低木と木)
 const NT=640,tg=new T.IcosahedronGeometry(1,1),tr=new T.InstancedMesh(tg,new T.MeshStandardMaterial({color:C('#ffffff'),roughness:.9}),NT);const Mx=new T.Matrix4(),Q=new T.Quaternion(),Sc=V(1,1,1),Pp=V(0,0,0),TC=['#4d7a3e','#5f8a45','#3f6b3a','#6f9550','#7a8f4a'].map(c=>C(c));
 const pl=PR.map((r,i)=>[r,PR[i+1]]).filter(([r,n])=>n&&r[2]==='p');
 for(let i=0;i<NT;i++){const[[d0,h0],[d1]]=pl[Math.floor(rnd()*pl.length)];const a=A0+.25+(A1-A0-.5)*rnd();const d=d1+(d0-d1)*(.2+.6*rnd());const p=pt(a,d,h0);const s=1.1+rnd()*1.6;Pp.set(p[0],p[1]+s*.55,p[2]);Sc.set(s*(1+rnd()*.6),s*(.6+rnd()*.3),s*(1+rnd()*.6));Mx.compose(Pp,Q,Sc);tr.setMatrixAt(i,Mx);tr.setColorAt(i,TC[Math.floor(rnd()*TC.length)])}
 tr.castShadow=true;g.add(tr);
 /* 低木だけでなく、幹のある木も段の奥寄りに(屋上庭園の高木と同じく、高さ約5〜8m) */
 {const tG=mergeC([[new T.CylinderGeometry(.18,.28,3.4,6).translate(0,1.7,0),'#6b5642'],[new T.IcosahedronGeometry(1.9,1).translate(0,4.4,0),'#ffffff'],[new T.IcosahedronGeometry(1.4,1).translate(1,3.7,.5),'#ffffff'],[new T.IcosahedronGeometry(1.3,1).translate(-.8,3.9,-.7),'#ffffff']]);
  const tM=new T.MeshStandardMaterial({roughness:.9,vertexColors:true,flatShading:true});tM.customProgramCacheKey=()=>'crowd';
  tM.onBeforeCompile=s=>{s.vertexShader=s.vertexShader.replace('#include <color_vertex>','#include <color_vertex>\n#if defined(USE_INSTANCING_COLOR)&&defined(USE_COLOR)\nvColor.xyz=color.xyz*mix(vec3(1.),instanceColor.xyz,step(.99,color.r*color.g*color.b));\n#endif')};
  const N2=MOB?120:220,t2=new T.InstancedMesh(tG,tM,N2),E2=new T.Euler();for(let i=0;i<N2;i++){const[[d0,h0],[d1]]=pl[Math.floor(rnd()*pl.length)];const a=A0+.3+(A1-A0-.6)*rnd();const d=d1+(d0-d1)*(.15+.35*rnd());const p=pt(a,d,h0);const k=.75+rnd()*.6;
   Pp.set(p[0],p[1]-.1,p[2]);Sc.set(k,k*(.9+rnd()*.3),k);Mx.compose(Pp,Q.setFromEuler(E2.set(0,rnd()*PI*2,0)),Sc);t2.setMatrixAt(i,Mx);t2.setColorAt(i,TC[Math.floor(rnd()*TC.length)])}
  Q.identity();t2.castShadow=true;g.add(t2)}
 // 入り江: 内側の浅瀬(水ぎわは淡い青緑に透ける)と砂浜
 const R0=R-26;const sh=new T.Mesh(new T.RingGeometry(R0-70,R0,128,1,A0,A1-A0).rotateX(PI/2),new T.ShaderMaterial({uniforms:{uN:U.night},transparent:true,depthWrite:false,side:T.DoubleSide,
  vertexShader:`varying float vR;void main(){vR=length(position.xy);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:`uniform float uN;varying float vR;void main(){float k=smoothstep(${(R0-70).toFixed(1)},${R0.toFixed(1)},vR);gl_FragColor=vec4(mix(vec3(.1,.45,.5),vec3(.55,.85,.8),k*k),(.05+.45*k*k)*(1.-uN*.6));}`}));
 sh.position.set(RC.x,.35,RC.z);g.add(sh);
 foamRing(g,RC.x,RC.z,R+78.2,3,1,A0,A1-A0);foamRing(g,RC.x,RC.z,R0-.3,3,-1,A0,A1-A0);// v116: 外側の壁の足もとと、入り江の砂浜に寄せる泡
 // v96: まん中は浮かぶ街(縁の浮きは半径約208m)。輪の内側の遊歩道から浮かぶ街の砂浜へ、細い橋を3本(長さ約80m、まん中で約14mの高さ)
 for(let k=0;k<3;k++){const a=AC+PI+(k-1)*2.0;const p0=V(RC.x+Math.cos(a)*212,3.4,RC.z+Math.sin(a)*212),p1=V(RC.x+Math.cos(a)*(R0-2),2,RC.z+Math.sin(a)*(R0-2)),m=p0.clone().lerp(p1,.5);m.y=14;
  const c=new T.QuadraticBezierCurve3(p0,m,p1);g.add(new T.Mesh(new T.TubeGeometry(c,32,1.3,6),wm));g.add(new T.Mesh(new T.TubeGeometry(c,32,.25,3).translate(0,1.3,0),lm))}
 // 桟橋と、入り江を行き来する白い船
 {const PI2=[],Mp=new T.Matrix4(),Qp=new T.Quaternion(),PD=[],PR=[],bg=(w,h,d,x,y,z,ry)=>new T.BoxGeometry(w,h,d).rotateY(ry).translate(x,y,z);for(let k=0;k<5;k++){const a=A0+.5+k*(A1-A0-1)/4;const r1=R0-34;const mx=RC.x+Math.cos(a)*(R0+r1)/2,mz=RC.z+Math.sin(a)*(R0+r1)/2;PD.push(bg(3,.6,34,mx,1.1,mz,-a+PI/2));
  /* 本物の桟橋と同じく、下に杭(約4mごと、左右2本)と、両側に細い手すり */
  const ux=Math.cos(a),uz=Math.sin(a),vx=-uz,vz=ux;for(let j=-4;j<=4;j++)for(const sd of[-1.2,1.2])PI2.push([mx+ux*j*4+vx*sd,mz+uz*j*4+vz*sd]);
  for(const sd of[-1.45,1.45])PR.push(bg(.06,.9,34,mx+vx*sd,1.85,mz+vz*sd,-a+PI/2))}
 /* v131: 桟橋5本の床と手すりを1つずつにまとめて描く */g.add(new T.Mesh(mergeGeometries(PD),wm),new T.Mesh(mergeGeometries(PR),M.steel));
 const pil=new T.InstancedMesh(new T.CylinderGeometry(.22,.22,4,8).translate(0,-.9,0),new T.MeshStandardMaterial({color:C('#6f6a60'),roughness:.9}),PI2.length);PI2.forEach(([x,z],i)=>pil.setMatrixAt(i,Mp.makeTranslation(x,0,z)));g.add(pil)}
 /* 船: 本物の小さな旅客船の形(先の尖った船体、紺の帯、白い甲板、窓の黒い船室) */
 const hull=new T.BoxGeometry(4.4,1.6,15,1,1,6);{const p=hull.attributes.position;for(let i=0;i<p.count;i++){const z=p.getZ(i),y=p.getY(i),t=Math.max(0,(z-2)/5.5);p.setX(i,p.getX(i)*(1-.92*t*t)*(y<0?.82:1));if(y<0)p.setY(i,y+.25*t)}hull.computeVertexNormals();hull.translate(0,.8,0)}
 const btG=mergeC([[hull,'#f4f5f3'],[new T.BoxGeometry(4.46,.28,10).translate(0,.62,-1.6),'#1f3550'],[new T.BoxGeometry(3.4,1.9,6.5).translate(0,2.55,-1.8),'#f2f3f1'],[new T.BoxGeometry(3.46,.8,6.2).translate(0,2.8,-1.8),'#1d2a33'],[new T.BoxGeometry(3.6,.12,7).translate(0,3.55,-1.8),'#e3e5e3'],[new T.CylinderGeometry(.05,.06,1.6,6).translate(0,4.4,-.6),'#c9ccce']]);
 const NB=9,bt=new T.InstancedMesh(btG,new T.MeshStandardMaterial({vertexColors:true,roughness:.4,metalness:.15}),NB);bt.castShadow=true;g.add(bt);
 /* 船の後ろの白い航跡(真ん中の泡の筋と、斜めに開く2本の波)。夜は航海灯(左舷が赤・右舷が緑・マストの白)と、船室の窓が灯る */
 const wkT=(()=>{const c=document.createElement('canvas');c.width=64;c.height=256;const x=c.getContext('2d'),im=x.createImageData(64,256);
  for(let j=0;j<256;j++){const d=j/255,fd=Math.pow(1-d,1.6);for(let i=0;i<64;i++){const u=(i-31.5)/31.5,eL=.12+.8*d,n=Math.sin(i*1.7+j*.9)*Math.sin(j*.37+i*.5);
   const ctr=Math.exp(-Math.pow(u/(.14+.25*d),2))*(.75+.25*n),ed=Math.exp(-Math.pow((Math.abs(u)-eL)/.05,2))*.7;const a=Math.min(1,(ctr+ed)*fd);const k=(j*64+i)*4;im.data[k]=im.data[k+1]=im.data[k+2]=255;im.data[k+3]=a*200}}
  x.putImageData(im,0,0);const t=new T.CanvasTexture(c);t.flipY=false;t.colorSpace=T.SRGBColorSpace;return t})();
 const wk=new T.InstancedMesh(new T.PlaneGeometry(14,34).rotateX(-PI/2).translate(0,.06,-24),new T.MeshBasicMaterial({map:wkT,transparent:true,depthWrite:false,color:0xf4f8fa,opacity:.8}),NB);wk.frustumCulled=false;g.add(wk);
 const nl=new T.InstancedMesh(mergeC([[new T.BoxGeometry(.15,.15,.15).translate(1.8,3.7,-.4),'#ff2a1a'],[new T.BoxGeometry(.15,.15,.15).translate(-1.8,3.7,-.4),'#22ff6a'],[new T.BoxGeometry(.18,.18,.18).translate(0,5.2,-.6),'#ffffff'],
  [new T.BoxGeometry(3.5,.55,6.25).translate(0,2.8,-1.8),'#ffcf8a']]),new T.MeshBasicMaterial({vertexColors:true,transparent:true,opacity:0,blending:T.AdditiveBlending,depthWrite:false}),NB);nl.frustumCulled=false;g.add(nl);NIGHT.push([nl,.9]);const BT=[...Array(NB)].map(()=>[232+rnd()*30,rnd()*PI*2,(rnd()<.5?-1:1)*(.008+rnd()*.01)]);
 /* v180: ART PLAYGROUND の MOLTEN PLUSH と EVERY BLOOM(どちらもおっちゃんの作品)も、元の計算のままその場で動かして映す。初めて輪が見えてから読み込み、準備ができるまでは前からの3本を回す */
 const WX=[];let wq=-1,w0=-1,wW=null;const wl=[()=>LIVE.WIDE[1]&&4,()=>WX[0],()=>5,()=>WX[1],()=>3];
 const loadW=()=>{WX.on=1;import('./wall-art.js?v=180').then(m=>{const R=FUT.R,W=MOB?768:1024,H=W/4;for(const k of['molten','bloom'])WX.push(m.wall(T,R,k,W,H,MOB))}).catch(e=>console.error('wall art',e))};
 const o=new T.Object3D();let at=-9;ring.tick=t=>{{if(!WX.on)loadW();for(const w of WX)w.prep();const P=30;if(w0<0||t-w0>=P||t<w0){w0=t;for(let k=0;k<5;k++){wq=(wq+1)%5;const w=wl[wq]();if(typeof w==='number'||(w&&w.ok)){wW=w;break}}}const e=t-w0,w=typeof wW==='number'?LIVE.use(wW,t):wW.use(t);ring.wall=w;uLD.value=w.kind==='molten'?2:w.lin?1:0;ring.next=()=>{w0=-1};uLT.value=w.tex;uLOn.value=Math.min(sm(e/1.5),sm((P-e)/1.5))}BT.forEach(([r,a0,w],i)=>{const a=a0+t*w;o.position.set(RC.x+Math.cos(a)*r,-.15,RC.z+Math.sin(a)*r);o.rotation.set(0,-a+(w>0?0:PI),0);o.scale.set(1,1,1);o.updateMatrix();bt.setMatrixAt(i,o.matrix);wk.setMatrixAt(i,o.matrix);nl.setMatrixAt(i,o.matrix)});bt.instanceMatrix.needsUpdate=wk.instanceMatrix.needsUpdate=nl.instanceMatrix.needsUpdate=true};
})();
// 空に浮かぶ島: 白い逆円錐の底と、上に庭と小さな塔。ゆっくり上下する
const isle=item({p:2,y:2078,name:'空に浮かぶ島',fact:'高さ300〜450mに浮かぶ、庭のある島(想像)。底から淡い光を落とし、ゆっくり上下する',lab:V(250,520,-350),view:vw(300,380,-300,-700,120,700)});
(()=>{const g=isle.g,IS=[];let IGL=null,IGR=null,IPD=null,ICN=null,ITW=null;const hI=(x,y)=>{const v=Math.sin(x*127.1+y*311.7)*43758.5453;return v-Math.floor(v)},vnI=(x,y)=>{const i=Math.floor(x),j=Math.floor(y);let fx=x-i,fy=y-j;fx=fx*fx*(3-2*fx);fy=fy*fy*(3-2*fy);const a=hI(i,j),b=hI(i+1,j),c=hI(i,j+1),d=hI(i+1,j+1);return a+(b-a)*fx+(c-a)*fy+(a-b-c+d)*fx*fy};const wm=new T.MeshStandardMaterial({color:C('#eef3f6'),roughness:.25,metalness:.35});
 /* 白い外装の雨だれ汚れ: 本物の白い建物と同じく、縦の筋と下ほど少しくすむ */
 wm.customProgramCacheKey=()=>'isleW';wm.onBeforeCompile=s=>{s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vWq;').replace('#include <project_vertex>','#include <project_vertex>\nvWq=(modelMatrix*vec4(transformed,1.)).xyz;');
  s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vWq;float hq(float x){return fract(sin(x*78.233)*43758.5453);}').replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
  {float c=floor((vWq.x*.71+vWq.z*.7)*.9);float a=hq(c),b=hq(c+31.);float st=step(.55,a)*(.5+.5*b)*smoothstep(0.,1.,fract(vWq.y*.02+b));
   diffuseColor.rgb*=1.-.1*st-.04*hq(floor(vWq.y*.5)+c);roughnessFactor=min(1.,roughnessFactor+.25*st);}`)};
 // 木: 幹と、3つ重ねた丸い葉のかたまり。葉の色は木ごとに少し変える
 const treeG=mergeC([[new T.CylinderGeometry(.35,.5,5,6).translate(0,2.5,0),'#6b5642'],[new T.IcosahedronGeometry(3.2,1).translate(0,6.6,0),'#ffffff'],[new T.IcosahedronGeometry(2.4,1).translate(1.6,5.4,.8),'#ffffff'],[new T.IcosahedronGeometry(2.2,1).translate(-1.3,5.8,-1.1),'#ffffff']]);
 const treeM=new T.MeshStandardMaterial({roughness:.9,vertexColors:true,flatShading:true});treeM.customProgramCacheKey=()=>'crowd';
 treeM.onBeforeCompile=s=>{s.vertexShader=s.vertexShader.replace('#include <color_vertex>','#include <color_vertex>\n#if defined(USE_INSTANCING_COLOR)&&defined(USE_COLOR)\nvColor.xyz=color.xyz*mix(vec3(1.),instanceColor.xyz,step(.99,color.r*color.g*color.b));\n#endif')};
 const TRC=['#4f7d3c','#5c8a42','#3f6b36','#6e9548','#7a9a4a','#4a7444'].map(C);
 const wfM=new T.ShaderMaterial({uniforms:fogU({uT:U.time,uN:U.night}),fog:true,transparent:true,depthWrite:false,side:T.DoubleSide,
  vertexShader:'varying vec2 vU;'+FOGV+'void main(){vU=uv;vec4 mv=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*mv;'+FOGVS+'}',
  fragmentShader:'uniform float uT,uN;varying vec2 vU;'+FOGP+'float h(float x){return fract(sin(x*91.7)*437.5);}void main(){float x=vU.x,y=vU.y;float st=0.;for(int i=0;i<3;i++){float c=floor(x*9.+float(i)*3.1);st+=.5+.5*sin((y*18.+uT*(2.2+h(c)))+h(c)*6.28);}st/=3.;float ed=smoothstep(0.,.25,x)*smoothstep(1.,.75,x);float fade=smoothstep(0.,.55,y);float a=ed*fade*(.25+.45*st);vec3 c=mix(vec3(.85,.93,1.),vec3(.55,.75,1.),uN);float fk=fogK();gl_FragColor=vec4(mix(c*(1.-uN*.5),fogC(),fk),a*(1.-uN*.4)*(1.-fk*.6));}'});
 for(const[x,y,z,r]of[[250,420,-350,70],[-700,330,900,52],[1250,460,350,58],[2000,360,-700,44]]){const e=new T.Group();
  const top=new T.Mesh(new T.CylinderGeometry(r,r*.97,5,64),wm);top.position.y=-3.5;e.add(top);
  // 上の地面: ゆるい丘と池、池から縁へ流れる小川。草の色にむら、水ぎわは砂
  const pa0=r*.3,PX=Math.cos(pa0)*r*.42,PZ=Math.sin(pa0)*r*.42,PR=r*.16,ED=Math.atan2(PZ,PX);
  const hgt=(x,z)=>{const d=Math.hypot(x,z),a=Math.atan2(z,x),dp=Math.hypot(x-PX,z-PZ);let h=1+r*.09*Math.exp(-Math.pow(Math.hypot(x+r*.25,z+r*.1)/(r*.38),2))+.8*Math.sin(a*3+d*.12)*Math.min(1,d/(r*.3));
   h*=1-sm((d-r*.8)/(r*.16));const cr=Math.abs(Math.sin(a-ED))*d,cl=(d>Math.hypot(PX,PZ)&&Math.cos(a-ED)>0)?sm(1-cr/3.5):0;return Math.min(h,Math.max(-.6,h-(1-sm((dp-PR)/4))*3-cl*2))};
  const NR=26,NA=96,ps=[],cs=[],ix=[],gA=C('#668f49'),gB=C('#4a763c'),gC=C('#86955a'),gD=C('#7a6a4c'),sd=C('#d6c9a4'),wt=C('#2f6170'),cc=new T.Color();
  for(let i=0;i<=NR;i++)for(let j=0;j<=NA;j++){const rr2=r*.985*i/NR,a=j/NA*PI*2,x=Math.cos(a)*rr2,z=Math.sin(a)*rr2,h=hgt(x,z);ps.push(x,h,z);
   {const n1=vnI(x*.06+r,z*.06),n2=vnI(x*.19,z*.19+r),n3=vnI(x*.5+7,z*.5);cc.copy(gA).lerp(gB,sm((n1-.3)/.45)).lerp(gC,sm((n2-.62)/.2)*.7).multiplyScalar(.9+.2*n3);if(n2<.2&&h>.3)cc.lerp(gD,sm((.2-n2)/.12)*.75)}if(h<.25)cc.lerp(sd,sm((.25-h)/.4));if(h<-.3)cc.copy(wt);cs.push(cc.r,cc.g,cc.b)}
  for(let i=0;i<NR;i++)for(let j=0;j<NA;j++){const a=i*(NA+1)+j,b=a+NA+1;ix.push(a,b,a+1,a+1,b,b+1)}
  const gg=new T.BufferGeometry();gg.setAttribute('position',new T.Float32BufferAttribute(ps,3));gg.setAttribute('color',new T.Float32BufferAttribute(cs,3));gg.setIndex(ix);gg.computeVertexNormals();
  const gr=new T.Mesh(gg,IGR||(IGR=new T.MeshStandardMaterial({vertexColors:true,roughness:.95})));gr.receiveShadow=true;e.add(gr);
  const pd=new T.Mesh(new T.CircleGeometry(PR+1,40).rotateX(-PI/2),IPD||(IPD=new T.MeshStandardMaterial({color:C('#3c7484'),roughness:.08,metalness:.3})));pd.position.set(PX,-.35,PZ);e.add(pd);
  // 縁から落ちる細い滝と、下でほどける霧
  const fh=r*.9,fw=new T.Mesh(new T.PlaneGeometry(3.2,fh,1,1),wfM);fw.position.set(Math.cos(ED)*(r+.9),-fh/2,Math.sin(ED)*(r+.9));fw.rotation.y=-ED+PI/2;e.add(fw);
  const cn=new T.Mesh(new T.ConeGeometry(r*.97,r*1.7,64,1,true).rotateX(PI),ICN||(ICN=towerMat('#9bb6c6')));cn.position.y=-5-r*.85;e.add(cn);
  const cg=cn.geometry,pa=cg.attributes.position,at=[];for(let i=0;i<pa.count;i++){const x2=pa.getX(i),y2=pa.getY(i),z2=pa.getZ(i);at.push(Math.atan2(z2,x2)*r/3.6,y2+r*.85,(y2+r*.85)/(r*1.7))}cg.setAttribute('aT',new T.Float32BufferAttribute(at,3));
  /* 縁の柵: 本物の屋上庭園・展望台と同じく、地面のきわに高さ1.2mのガラスの柵と金属の笠木、約2mごとの支柱 */
  {const ey=hgt(r*.985,0);const gl=new T.Mesh(new T.CylinderGeometry(r*.985,r*.985,1.2,96,1,true),IGL||(IGL=new T.MeshStandardMaterial({color:C('#cfefff'),roughness:.05,metalness:.3,transparent:true,opacity:.25,depthWrite:false,side:T.DoubleSide})));gl.position.y=ey+.6;e.add(gl);
   /* v162: 柵の笠木と支柱は同じ材料なので1つの形にまとめて1回で描く(島ごとに2回→1回、見た目は同じ) */
   const RG=[new T.TorusGeometry(r*.985,.07,4,96).rotateX(PI/2).translate(0,ey+1.22,0).toNonIndexed()],NP=Math.round(PI*2*r/2),bx0=new T.BoxGeometry(.06,1.2,.06).toNonIndexed();
   for(let k=0;k<NP;k++){const a=k/NP*PI*2;RG.push(bx0.clone().rotateY(-a).translate(Math.cos(a)*r*.985,ey+.6,Math.sin(a)*r*.985))}
   RG.forEach(x=>x.deleteAttribute('uv'));e.add(new T.Mesh(mergeGeometries(RG),M.steel))}
  const rim=new T.Mesh(new T.TorusGeometry(r+.6,.9,6,96),flowMat(0x9fe8ff,.2,50.));rim.rotation.x=PI/2;rim.position.y=-3;e.add(rim);
  const beam=new T.Mesh(new T.ConeGeometry(r*.5,y*.9,32,1,true),glow(0x9fe8ff,.06));beam.position.y=-5-r*1.7-y*.45+r*.85;e.add(beam);NIGHT.push([beam,.06*.75]);
  /* v128: 小さな塔3棟を1つにまとめて描く(軽くする) */
  {const TW=[];for(let k=0;k<3;k++){const a=k*2.1+r,d=r*.45;TW.push(towerGeo({h:28+k*14,r:5+k,tw:PI*.4,taper:.4,crown:.25,seg:24,rows:20}).translate(Math.cos(a)*d,0,Math.sin(a)*d))}e.add(new T.Mesh(mergeGeometries(TW),ITW||(ITW=towerMat('#7d9db0',0,1))))}
  const NT=MOB?36:64,tr=new T.InstancedMesh(treeG,treeM,NT),o2=new T.Object3D();for(let k=0;k<NT;k++){let x=0,z=0;for(let q=0;q<8;q++){const a=rnd()*PI*2,d=(.12+rnd()*.72)*r;x=Math.cos(a)*d;z=Math.sin(a)*d;if(hgt(x,z)>.4&&Math.hypot(x-PX,z-PZ)>PR+3)break}
   o2.position.set(x,hgt(x,z)-.2,z);o2.rotation.y=rnd()*PI*2;o2.scale.setScalar(.7+rnd()*.7);o2.updateMatrix();tr.setMatrixAt(k,o2.matrix);tr.setColorAt(k,TRC[(rnd()*TRC.length)|0])}tr.castShadow=true;e.add(tr);
  e.position.set(x,y,z);e.traverse(o=>{if(o.isMesh&&o.material!==rim.material)o.castShadow=true});g.add(e);IS.push([e,y,rnd()*6])}
 isle.noScale=true;isle.tick=t=>{const k=isle.k,ke=k*k*(3-2*k);for(const[e,y,ph]of IS){e.scale.setScalar(Math.max(.02,ke));e.position.y=y*(.3+.7*ke)+Math.sin(t*.25+ph)*5;e.rotation.y=t*.01+ph}}})();
// 光の看板: 超高層のまわりを、ビルの曲面にそって浮かぶ薄い光の膜(②の想像)。枠や箱はなく、奥の街が透けて見える。
// 縁と文字が光り、細い走査線と、ゆっくり横切る光の筋。中身が変わるときは、細かい光のかけらがふわっと組み上がる
const holoS=item({p:2,y:2066,name:'光の看板',fact:'超高層のまわりに、ビルの曲面にそって浮かぶ光の膜の看板(想像、幅約64m・高さ36m)。奥が透けて見える。お台場の時刻、光る球の劇場でいま上映中の映像、空飛ぶクルマの発着、1000mタワーの案内などを出す。表示の中身は想像',lab:V(700,330,-800),view:vw(800,200,-600,-600,120,700)});
(()=>{const g=holoS.g,CAMP=V(-1700,0,2700),FONT='"Hiragino Sans","Hiragino Kaku Gothic ProN","Noto Sans JP","Yu Gothic",sans-serif',uK={value:0};
 const VS='varying vec2 vU;void main(){vU=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}';
 const FS=`uniform sampler2D map;uniform float uN,uT,uA,uK;uniform vec3 uC;varying vec2 vU;
float h1(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
void main(){vec4 tx=texture2D(map,vU);
 float ex=smoothstep(0.,.06,vU.x)*smoothstep(1.,.94,vU.x);// 左右の端は空気に溶ける
 float scan=.82+.18*sin(vU.y*520.-uT*5.);
 float th=h1(floor(vU*vec2(64.,36.)))*.45+(1.-vU.y)*.55;float r=uA*uK*1.15;float m=smoothstep(th-.06,th,r);float front=smoothstep(th-.16,th-.06,r)-m;
 float sw=exp(-(((vU.x+vU.y*.35-fract(uT*.07)*1.8+.4)*7.)*((vU.x+vU.y*.35-fract(uT*.07)*1.8+.4)*7.)));
 vec3 tint=mix(vec3(.03,.11,.2),vec3(.01,.04,.09),uN);
 float bgA=(.2+.2*(1.-uN))*ex+.05*sw*ex;
 vec3 col=mix(tint,tx.rgb*(1.15+uN*.5),tx.a)*scan+uC*sw*.18*ex+uC*front*1.4;
 float a=max(bgA,tx.a*ex)*m+front*.6*ex;
 gl_FragColor=vec4(col,clamp(a,0.,1.));
 #include <colorspace_fragment>
}`;
 const S=[];
 /* v143: 6枚の看板は同じ1枚の下書き用キャンバスに順に描き、描いたらすぐGPUへ送る(手元のキャンバス6枚分 約12MBを1枚分に)。見た目は同じ */
 const SCV=document.createElement('canvas');SCV.width=1024;SCV.height=576;const SCX=SCV.getContext('2d');
 const mk=(site,hy,acc,draw)=>{const cv=SCV,x=SCX;const tex=new T.CanvasTexture(cv);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;
  const uA={value:0};const m=new T.ShaderMaterial({uniforms:{map:{value:tex},uN:U.night,uT:U.time,uA,uK,uC:{value:C(acc)}},vertexShader:VS,fragmentShader:FS,transparent:true,depthWrite:false,side:T.FrontSide,toneMapped:false});
  const n=V(CAMP.x-site.x,0,CAMP.z-site.z).normalize(),phi=Math.atan2(n.x,n.z),R=site.b===1171?84:62,L=64/R;
  const geo=new T.CylinderGeometry(R,R,36,32,1,true,phi-L/2,L);const scr=new T.Mesh(geo,m);scr.position.set(site.x,site.y+hy,site.z);scr.renderOrder=5;g.add(scr);
  const mid=V(site.x+n.x*R,site.y+hy,site.z+n.z*R);
  const s={x,tex,draw,uA,mid,n,acc,last:''};S.push(s);return s};
 // 共通の地: 塗りつぶさず透明のまま、上下に端の消える光の線、四隅の細いかぎ、小さなラベル
 const bg=(x,acc,lab)=>{const W=1024,H=576;x.clearRect(0,0,W,H);
  for(const y of[64,536]){const gr=x.createLinearGradient(40,0,W-40,0);gr.addColorStop(0,'rgba(255,255,255,0)');gr.addColorStop(.5,acc);gr.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=gr;x.fillRect(40,y,W-80,3)}
  x.strokeStyle=acc;x.lineWidth=3;for(const[cx,cy,dx,dy]of[[60,90,1,1],[964,90,-1,1],[60,510,1,-1],[964,510,-1,-1]]){x.beginPath();x.moveTo(cx,cy+dy*26);x.lineTo(cx,cy);x.lineTo(cx+dx*26,cy);x.stroke()}
  x.font=`600 34px ${FONT}`;x.textAlign='center';x.textBaseline='alphabetic';x.fillStyle='rgba(235,248,255,.85)';x.shadowColor=acc;x.shadowBlur=12;x.fillText(lab.split('').join(' '),512,46);x.shadowBlur=0};
 const txt=(x,s,px,X,Y,col,al,glow,wt)=>{x.font=`${wt||'bold'} ${px}px ${FONT}`;x.textAlign=al||'left';x.textBaseline='alphabetic';x.shadowColor=glow||'rgba(120,220,255,.9)';x.shadowBlur=px*.3;x.fillStyle=col||'#ffffff';x.fillText(s,X,Y);x.shadowBlur=px*.08;x.fillText(s,X,Y);x.shadowBlur=0};
 const WD='日月火水木金土',two=v=>String(v).padStart(2,'0');
 const ss=towerSites.slice(),pick=[0,2,3,4,6,1].map(i=>ss[i]).filter(Boolean);
 const CY='rgba(120,225,255,1)',PK='rgba(255,130,225,1)',GN='rgba(110,255,200,1)';
 // 1 時計(細い文字で大きく、秒の光の点が回る)
 if(pick[0])mk(pick[0],96,'#78e1ff',(x,d,t,o)=>{const k=two(d.getHours())+':'+two(d.getMinutes());if(k===o.last)return false;o.last=k;
  bg(x,CY,'お台場の時刻');txt(x,k,230,512,368,'#f4fbff','center',CY,'300');txt(x,`${d.getMonth()+1}月${d.getDate()}日(${WD[d.getDay()]})`,54,512,462,'#bfeaff','center',CY,'500');return true});
 // 2 劇場の上映(球の映像と同じ18秒ごとの入れ替わりに合わせる)
 const SCN=[['地球','雲の流れる青い地球'],['月','クレーターの見える月'],['光の波','緑と紫のオーロラ'],['夕焼け','海に沈む夕日']],SCC=['#7cc4ff','#ecece4','#7dffc4','#ffb07a'];
 if(pick[1])mk(pick[1],104,'#ff82e1',(x,d,t,o)=>{const m=d.getHours()*60+d.getMinutes(),k=String(m);if(k===o.last)return false;o.last=k;
  const nx=(Math.floor(m/30)+1)*30,hh=Math.floor(nx/60)%24,mm=nx%30?'30':'00',op=nx-30,f=v=>String(v).padStart(2,'0');
  bg(x,PK,'光る球の劇場');txt(x,'次の公演',50,512,190,'#ffe3f6','center',PK,'500');
  txt(x,hh+':'+mm,170,512,370,'#ffffff','center',PK,'300');txt(x,'開場 '+Math.floor(op/60)%24+':'+f(op%60)+'   360度の光の球の中へ',42,512,460,'#f6eaff','center',PK,'500');return true});
 // 3 空飛ぶクルマの発着(行き先と、次の便まで何分)
 if(pick[2])mk(pick[2],92,'#6effc8',(x,d,t,o)=>{const m=d.getMinutes(),k=String(m);if(k===o.last)return false;o.last=k;
  bg(x,GN,'空飛ぶクルマ 発着');const R=[['羽田空港',12,10],['東京駅',8,6],['有明',3,4],['幕張',15,15]];
  R.forEach(([to,min,every],i)=>{const y=180+i*96;const gr=x.createLinearGradient(80,0,944,0);gr.addColorStop(0,'rgba(110,255,200,0)');gr.addColorStop(.5,'rgba(110,255,200,.35)');gr.addColorStop(1,'rgba(110,255,200,0)');x.fillStyle=gr;x.fillRect(80,y+20,864,2);
   txt(x,to,56,90,y,'#ffffff','left',GN,'500');txt(x,min+'分',46,470,y,'#c8fbe8','left',GN,'400');
   const nx=(every-m%every)%every||every;txt(x,'あと'+nx+'分',50,934,y,nx<=2?'#ffe98a':'#9dffd9','right',GN,'500')});return true});
 // 4 1000mタワーの案内(矢印はタワーの方を向く)
 if(pick[3]){const s=mk(pick[3],100,'#8fd3ff',null);const n=s.n,r=V(n.z,0,-n.x),to=V(SP.x-s.mid.x,0,SP.z-s.mid.z),left=r.dot(to)<0;
  s.draw=(x,d,t,o)=>{if(o.last)return false;o.last='1';bg(x,CY,'1000mタワー');txt(x,'展望台 880m',110,512,270,'#ffffff','center',CY,'300');txt(x,'東京湾と富士山を一望',52,512,360,'#cfeaff','center',CY,'500');
   x.save();x.translate(512,450);if(left)x.scale(-1,1);x.strokeStyle='#bfeaff';x.lineWidth=5;x.shadowColor=CY;x.shadowBlur=18;x.beginPath();x.moveTo(-160,0);x.lineTo(150,0);x.moveTo(110,-36);x.lineTo(152,0);x.lineTo(110,36);x.stroke();x.restore();return true}}
 // 5 ようこそ(透ける夕日の絵)
 if(pick[4])mk(pick[4],86,'#ffb489',(x,d,t,o)=>{if(o.last)return false;o.last='1';const W=1024,H=576;x.clearRect(0,0,W,H);
  const gr=x.createRadialGradient(700,340,20,700,340,520);gr.addColorStop(0,'rgba(255,190,120,.75)');gr.addColorStop(.35,'rgba(255,120,110,.35)');gr.addColorStop(1,'rgba(80,60,160,0)');x.fillStyle=gr;x.fillRect(0,0,W,H);
  x.fillStyle='#fff0cf';x.shadowColor='rgba(255,170,110,1)';x.shadowBlur=40;x.beginPath();x.arc(700,340,58,0,7);x.fill();x.shadowBlur=0;
  for(let i=0;i<8;i++){x.fillStyle=`rgba(255,220,170,${.55-i*.06})`;x.fillRect(700-70+i*7,410+i*16,140-i*14,4)}
  txt(x,'ようこそ',112,80,220,'#ffffff','left','rgba(255,150,120,1)','300');txt(x,'お台場へ',112,80,350,'#ffffff','left','rgba(255,150,120,1)','300');return true});
 // 6 空に浮かぶ島への案内
 if(pick[5])mk(pick[5],110,'#8cffb4',(x,d,t,o)=>{if(o.last)return false;o.last='1';bg(x,GN,'空に浮かぶ島');txt(x,'高さ400mの庭へ',96,512,270,'#ffffff','center',GN,'300');
  txt(x,'リフトで約2分',58,512,370,'#d6ffe4','center',GN,'500');txt(x,'夜は星空の展望デッキ',50,512,450,'#b8f5cf','center',GN,'500');return true});
 if(S[0]){const P=S[0].mid,n=S[0].n;holoS.view=[[P.x+n.x*120,P.y+6,P.z+n.z*120],[P.x,P.y,P.z]];holoS.lab=V(P.x,P.y+40,P.z)}
 // 中身が変わったら組み上げ直す(約1.2秒)。②を開いたとき・③で現れるときも、同じ動きで現れる
 holoS.noScale=true;let lt=-9,lf=null;const run=t=>{const d=new Date();for(const s of S){if(!s.x||!s.draw)continue;try{if(s.draw(s.x,d,t,s)){s.tex.needsUpdate=true;s.uA.value=0;FUT.R.initTexture(s.tex)}}catch(e){s.draw=null}}};
 holoS.tick=t=>{const dt=lf==null?0:Math.min(.1,t-lf);lf=t;uK.value=holoS.k;for(const s of S)if(s.uA.value<1)s.uA.value=Math.min(1,s.uA.value+dt/1.2);if(t-lt<.5)return;lt=t;run(t)};run(0)})();
// 空飛ぶクルマの群れ: 高さの違う光の道を、たくさんの機体が流れる
const swarm=item({p:2,y:2062,name:'空飛ぶクルマの群れ',fact:'高さ120〜320mの見えない空の道を、たくさんの空飛ぶクルマが流れる(想像)。機体は今の空飛ぶクルマ(SkyDrive SD-05 は全幅約11m・最高時速100km、EHang EH216-S は巡航時速100km)と同じくらいの大きさで、時速約100〜130kmで飛ぶ。塗り分けは運航会社ごと',lab:V(600,300,1100),view:vw(700,200,600,-800,150,900)});
/* v99: 北の海の道を80m上げる(光の輪3つも高さ約220mに。乗れる空飛ぶクルマがビルの上の高めの道で輪をくぐれるように) */
(()=>{const g=swarm.g;const L=[[[-900,240,-1200],[200,220,-700],[1300,250,-900],[2300,270,-400],[1900,240,600],[700,210,900],[-500,230,300]],
  [[-200,260,1800],[800,240,1200],[1700,280,500],[1500,300,-1500],[300,260,-1900],[-1000,250,-300]],
  [[RC.x,140,RC.z],[2300,170,1900],[1200,220,1500],[300,180,1200],[900,200,500],[2400,170,300]],
  [[1623,330,911],[2400,320,0],[2000,300,-1500],[800,320,-600],[-400,300,600],[600,330,1600]]].map(p=>new T.CatmullRomCurve3(p.map(a=>V(...a)),true,'catmullrom',.4));
 const per=[40,34,22,30],n=per.reduce((a,b)=>a+b,0);
 // 機体: 全長約7.5m・幅約8.5mの4つのダクト付きファン(SkyDrive SD-05やEHangのような街なか用の大きさ)。白い胴、濃い色のガラスの窓、ファンの輪、そり型の脚
 const SG=(r,w,h)=>new T.SphereGeometry(1,r,w).scale(...h),Bx=(x,y,z)=>new T.BoxGeometry(x,y,z);
 const parts=[[SG(18,10,[1.35,1.05,3]),'#f2f5f7'],[SG(16,8,[1.12,.72,1.45]).translate(0,.42,1.25),'#1b2a38'],[SG(12,6,[.5,.5,1.4]).translate(0,.15,-2.7),'#f2f5f7'],
  [Bx(7.4,.16,.34).translate(0,.62,1.9),'#c9d0d6'],[Bx(7.4,.16,.34).translate(0,.62,-1.6),'#c9d0d6']];
 for(const sx of[-1,1])for(const sz of[1.9,-1.6]){parts.push([new T.TorusGeometry(1.45,.13,6,22).rotateX(PI/2).translate(sx*3.6,.66,sz),'#e4e9ed']);parts.push([new T.CylinderGeometry(.18,.18,.3,8).translate(sx*3.6,.66,sz),'#2a3036'])}
 for(const sx of[-.95,.95]){parts.push([Bx(.12,.1,3.6).translate(sx,-1.25,.1),'#8d969e']);for(const sz of[1.1,-.9])parts.push([Bx(.08,.7,.08).translate(sx*.9,-.9,sz),'#8d969e'])}
 const bM=pmat();const body=new T.InstancedMesh(mergeC(parts),bM,n);g.add(body);
 /* v143: 軽くする: カメラから400m以上の機体は、同じ形・同じ色で面の数を減らした機体で描く(その距離では機体は約40画素で、違いは見えない) */
 const pLo=[[SG(10,6,[1.35,1.05,3]),'#f2f5f7'],[SG(8,5,[1.12,.72,1.45]).translate(0,.42,1.25),'#1b2a38'],[SG(6,4,[.5,.5,1.4]).translate(0,.15,-2.7),'#f2f5f7'],
  [Bx(7.4,.16,.34).translate(0,.62,1.9),'#c9d0d6'],[Bx(7.4,.16,.34).translate(0,.62,-1.6),'#c9d0d6']];
 for(const sx of[-1,1])for(const sz of[1.9,-1.6]){pLo.push([new T.TorusGeometry(1.45,.13,3,12).rotateX(PI/2).translate(sx*3.6,.66,sz),'#e4e9ed']);pLo.push([new T.CylinderGeometry(.18,.18,.3,5).translate(sx*3.6,.66,sz),'#2a3036'])}
 for(const sx of[-.95,.95]){pLo.push([Bx(.12,.1,3.6).translate(sx,-1.25,.1),'#8d969e']);for(const sz of[1.1,-.9])pLo.push([Bx(.08,.7,.08).translate(sx*.9,-.9,sz),'#8d969e'])}
 const bodyLo=new T.InstancedMesh(mergeC(pLo),bM,n);bodyLo.frustumCulled=body.frustumCulled=false;bodyLo.count=0;g.add(bodyLo);{const w=C('#ffffff');for(let i=0;i<n;i++){body.setColorAt(i,w);bodyLo.setColorAt(i,w)}}
 /* 回っているファンは本物と同じく羽根が見えず、うっすら透けた円に見える */
 const FO=[[-1,1.9],[-1,-1.6],[1,1.9],[1,-1.6]].map(([sx,sz])=>new T.Matrix4().makeTranslation(sx*3.6,.64,sz)),fans=new T.InstancedMesh(new T.CircleGeometry(1.32,20).rotateX(-PI/2),new T.MeshBasicMaterial({color:0x2a3238,transparent:true,opacity:.3,depthWrite:false,side:T.DoubleSide}),n*4),Mf=new T.Matrix4();g.add(fans);
 // 灯りは飛行機と同じ決まり: 左に赤、右に緑、後ろに白、上に赤い衝突防止灯(点滅)
 const lp=new Float32Array(n*12),lg=new T.BufferGeometry();lg.setAttribute('position',new T.BufferAttribute(lp,3));const lc=new Float32Array(n*12);for(let i=0;i<n;i++){lc.set([1,.15,.12],i*12);lc.set([.15,1,.35],i*12+3);lc.set([1,1,.95],i*12+6)}lg.setAttribute('color',new T.BufferAttribute(lc,3));
 const pts=new T.Points(lg,new T.PointsMaterial({size:.5,map:dotTex,vertexColors:true,transparent:true,opacity:.9,depthWrite:false,blending:T.AdditiveBlending,fog:false}));pts.frustumCulled=false;g.add(pts);
 /* v146: 本物の空飛ぶクルマに合わせる。
    大きさ: 機体は SD-05(ローターこみで全長約11.5m・全幅約11.3m)と同じくらいに約1.45倍(前は約7.5m で小さすぎた)。
    速さ: SD-05 は最高で時速100km、EHang EH216-S は巡航 時速100km・最高130km(前は時速110〜190kmで速すぎた)。道ごとに時速約100〜130km。
    並び: 前はベルトコンベアのように等間隔で、作り物っぽかった。本物の交通のように間隔をばらばらに。
    色: 全部同じ白だったのを、運航会社ごとの塗り分け(白が多め、銀、紺、青緑、赤)に */
 const SPV=[34,36,30,28],SPD=k=>SPV[k]/L[k].getLength();swarm.SPD=SPD;
 const lane=[];per.forEach((c,k)=>{for(let i=0;i<c;i++)lane.push([k,(i+(rnd()-.5)*.75)/c,(rnd()-.5)*18,(rnd()-.5)*10])});
 const LIV=lane.map(()=>{const r=rnd();return C(r<.55?'#ffffff':r<.75?'#d9dde2':r<.86?'#46526a':r<.94?'#7fb3b6':'#d0584c')});
 const o=new T.Object3D(),P=V(0,0,0),Q=V(0,0,0),S=V(0,0,0),R2=V(0,0,0),S2=V(0,0,0),LV=V(0,0,0),LEN=L.map(c=>c.getLength());
 /* v129: 本物の飛行機と同じく、曲がるときは内側へ傾く(傾きは速さと曲がり方から計算、乗り心地のため25°まで) */
 const LO=[[3.8,.6,0],[-3.8,.6,0],[0,0,-3.9],[0,.9,0]];o.scale.setScalar(1.45);
 swarm.noScale=true;swarm.tick=t=>{const nv=Math.round(n*swarm.k);let nN=0,nF=0;const cx=cam.position.x*10,cy=cam.position.y*10,cz=cam.position.z*10;fans.count=nv*4;lg.setDrawRange(0,nv*4);lane.forEach(([k,u0,ox,oy],i)=>{if(i>=nv)return;const c=L[k];const u=(t*SPD(k)+u0+1)%1;c.getPointAt(u,P);c.getPointAt((u+.002)%1,Q);S.subVectors(Q,P).normalize();
  o.position.set(P.x-S.z*ox,P.y+oy,P.z+S.x*ox);o.lookAt(o.position.x+S.x,o.position.y+S.y,o.position.z+S.z);
  {c.getPointAt((u+.004)%1,R2);S2.subVectors(R2,Q).normalize();const sp=SPV[k],ds=.002*LEN[k],dt=S.x*S2.z-S.z*S2.x;o.rotateZ(Math.max(-.44,Math.min(.44,Math.atan(sp*sp*dt/(9.8*ds)))))}o.updateMatrix();if(Math.hypot(o.position.x-cx,o.position.y-cy,o.position.z-cz)>400){bodyLo.setColorAt(nF,LIV[i]);bodyLo.setMatrixAt(nF++,o.matrix)}else{body.setColorAt(nN,LIV[i]);body.setMatrixAt(nN++,o.matrix)}for(let f=0;f<4;f++){Mf.multiplyMatrices(o.matrix,FO[f]);fans.setMatrixAt(i*4+f,Mf)}
  const j=i*12;for(let q=0;q<4;q++){LV.fromArray(LO[q]).applyMatrix4(o.matrix);lp[j+q*3]=LV.x;lp[j+q*3+1]=LV.y;lp[j+q*3+2]=LV.z}const f=(t*.9+i*.137)%1,st=f<.05||(f>.12&&f<.17)?1:0;lc[j+9]=st;lc[j+10]=lc[j+11]=st*.12});
  body.count=nN;bodyLo.count=nF;body.instanceMatrix.needsUpdate=true;bodyLo.instanceMatrix.needsUpdate=true;if(body.instanceColor)body.instanceColor.needsUpdate=true;if(bodyLo.instanceColor)bodyLo.instanceColor.needsUpdate=true;fans.instanceMatrix.needsUpdate=true;lg.attributes.position.needsUpdate=true;lg.attributes.color.needsUpdate=true};swarm.L=L;swarm.lane=lane;swarm.bG=body.geometry;swarm.bM=bM;swarm.fG=fans.geometry;swarm.fM=fans.material})();
// 光の輪: 空飛ぶクルマの空の道に浮かぶ細い輪のゲート。機体が通り抜けると輪の中に光の波紋。北の海の上に3つ連なり、台場と有明の上空に1つずつ
(()=>{const L=swarm.L,lane=swarm.lane,SPD=swarm.SPD;
 const GS=[[0,.10,40],[0,.13,40],[0,.16,40],[3,.60,64],[1,.10,46]];
 const wm=new T.MeshStandardMaterial({color:C('#eef3f6'),roughness:.18,metalness:.75}),sm2=new T.MeshStandardMaterial({color:C('#c9d3da'),roughness:.3,metalness:.8});
 const disc=`uniform float uT,uN,uAge,uK,uR;uniform vec2 uHit;uniform vec3 uC;varying vec2 vP;
void main(){float r=length(vP)/uR;if(r>1.)discard;float d=length(vP-uHit);
 float rip=exp(-(((d-uAge*48.)/5.)*((d-uAge*48.)/5.)))*exp(-uAge*1.5)+exp(-(((d-uAge*30.)/3.)*((d-uAge*30.)/3.)))*exp(-uAge*2.2)*.6;
 float ang=atan(vP.y,vP.x),edge=smoothstep(.72,1.,r);float sh=.55+.45*sin(r*34.-uT*1.6+ang*5.);
 float a=(edge*edge*.22*sh+rip*.85*smoothstep(1.,.85,r))*(.22+uN*.95)*uK;gl_FragColor=vec4(uC*a,1.);}`;
 const G=[],o=V(0,0,0),Q=V(0,0,0);let first=null;
 GS.forEach(([k,u,R],gi)=>{const c=L[k],P=c.getPointAt(u),S=c.getTangentAt(u);const gg=new T.Group();gg.position.copy(P);gg.lookAt(Q.copy(P).add(S));holo.g.add(gg);
  const rot=new T.Group();gg.add(rot);
  rot.add(new T.Mesh(new T.TorusGeometry(R,1.25,10,144),wm));rot.add(new T.Mesh(new T.TorusGeometry(R-6,.5,8,144),sm2));
  // 斜めの細い骨(48本)で外と内の輪をつなぐ。少しずつねじれて、編んだ帯に見える
  const NB=48,sp=new T.InstancedMesh(new T.CylinderGeometry(.22,.22,1,5),sm2,NB*2),ob=new T.Object3D();
  for(let i=0;i<NB*2;i++){const a0=i/NB*PI*(i<NB?2:2)+(i<NB?0:PI/NB),s2=i<NB?1:-1,a1=a0+s2*.11,A=V(Math.cos(a0)*(R-6),Math.sin(a0)*(R-6),i<NB?1.2:-1.2),B=V(Math.cos(a1)*R,Math.sin(a1)*R,0);
   ob.position.copy(A).lerp(B,.5);ob.scale.set(1,A.distanceTo(B),1);ob.quaternion.setFromUnitVectors(V(0,1,0),B.clone().sub(A).normalize());ob.updateMatrix();sp.setMatrixAt(i,ob.matrix)}rot.add(sp);
  const fl=new T.Mesh(new T.TorusGeometry(R-3,.38,5,180),flowMat(gi%2?0xffb0e6:0x8fefff,.18,18+gi*3));rot.add(fl);
  const un={uT:U.time,uN:U.night,uAge:{value:9},uK:{value:0},uR:{value:R-6.5},uHit:{value:new T.Vector2()},uC:{value:C(gi===3?'#ffd6f4':'#cfefff')}};
  const dm=new T.Mesh(new T.CircleGeometry(R-6.5,72),new T.ShaderMaterial({uniforms:un,transparent:true,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide,
   vertexShader:'varying vec2 vP;void main(){vP=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:disc}));gg.add(dm);
  // 輪のまわりを回る光の粒と、てっぺんの赤い航空障害灯
  const NP=MOB?110:200,pp=new Float32Array((NP+1)*3),pc=new Float32Array((NP+1)*3),pa=[];
  for(let i=0;i<NP;i++){const a=rnd()*PI*2,r=R+(rnd()-.3)*7,z=(rnd()-.5)*5,w=(rnd()<.5?1:-1)*(.03+rnd()*.06),cc=rnd()<.7?[.6,.92,1]:[1,.7,.92];pa.push([a,r,z,w]);pc.set(cc,i*3)}
  pp.set([0,R+1.8,0],NP*3);pc.set([1,.12,.08],NP*3);
  const pg=new T.BufferGeometry();pg.setAttribute('position',new T.BufferAttribute(pp,3));pg.setAttribute('color',new T.BufferAttribute(pc,3));
  const pts=new T.Points(pg,new T.PointsMaterial({size:.9,map:dotTex,vertexColors:true,transparent:true,opacity:.9,depthWrite:false,blending:T.AdditiveBlending,fog:false}));pts.frustumCulled=false;gg.add(pts);NIGHT.push([pts,.9]);
  G.push({k,u,R,gg,rot,un,pa,pp,pc,pg,NP,sp:SPD(k),ids:lane.map((l,i)=>l[0]===k?i:-1).filter(i=>i>=0)});
  if(!first)first={P,S}});
 // 3つ連なる門の手前から、門のトンネルをのぞく視点
 {const{P,S}=first;holo.lab=V(P.x,P.y+70,P.z);const f=V(-S.x,0,-S.z).normalize();holo.view=[[P.x+f.x*260-f.z*120,P.y+45,P.z+f.z*260+f.x*120],[P.x-f.x*60,P.y,P.z-f.z*60]]}
 holo.noScale=true;
 holo.tick=t=>{const K=holo.k;for(const g of G){g.gg.scale.setScalar(Math.max(.001,K));g.rot.rotation.z=t*.025*(g.k===3?-1:1);g.un.uK.value=K;
   // いちばん最近この門を通った機体から、波紋の経過時間と通った位置を出す
   let best=9,bi=-1;for(const i of g.ids){const u=(t*g.sp+lane[i][1])%1,d=((u-g.u)%1+1)%1/g.sp;if(d<best){best=d;bi=i}}
   g.un.uAge.value=best;if(bi>=0)g.un.uHit.value.set(-lane[bi][2],lane[bi][3]);
   for(let i=0;i<g.NP;i++){const p=g.pa[i],a=p[0]+t*p[3];g.pp[i*3]=Math.cos(a)*p[1];g.pp[i*3+1]=Math.sin(a)*p[1];g.pp[i*3+2]=p[2]}
   const f=(t*.75+g.k*.3)%1,on=f<.08?1:.05;g.pc[g.NP*3]=on;g.pc[g.NP*3+1]=on*.12;g.pc[g.NP*3+2]=on*.08;
   g.pg.attributes.position.needsUpdate=true;g.pg.attributes.color.needsUpdate=true}}})();

// ラスベガスのスフィアと同じ寸法の、外側全体がLEDの劇場(②の想像)。高さ約112m・幅約157m
const SPH={x:-141,z:350,r:78.5};SPH.y=groundY(SPH.x,SPH.z);
const sphS=D.sph.slice();
const sphere=item({p:2,y:2058,name:'光る球の劇場',fact:'ラスベガスのスフィアと同じ大きさ(高さ約112m・幅約157m)の劇場(想像)。フジテレビ本社ビルの跡に建つ。外側全体が約120万個のLEDの画面で、映像作品3本が実際に動いて映り、24秒ごとに入れ替わる。夜は周りの地面と海にも光が映る',lab:V(SPH.x,SPH.y+150,SPH.z),view:vw(SPH.x,60,SPH.z,-420,120,-520),sites:sphS});
const sphCol=new T.Color(.4,.6,1);
(()=>{const g=sphere.g,cy=SPH.y+33.5,R=SPH.r;
 const cut=Math.acos((SPH.y+5.5-cy)/R);
 const uA={value:LIVE.W[0].tex},uB={value:LIVE.W[1].tex},uDA={value:0},uDB={value:0},uCA={value:C('#000')},uCB={value:C('#000')},uMix={value:0},uOn={value:0};
 const m=new T.MeshStandardMaterial({color:C('#16191c'),roughness:.55,metalness:.35,envMapIntensity:.6});m.extensions={derivatives:true};m.customProgramCacheKey=()=>'sphere';
 m.onBeforeCompile=s=>{s.uniforms.uNight=U.night;s.uniforms.uT=U.time;s.uniforms.uA=uA;s.uniforms.uB=uB;s.uniforms.uDA=uDA;s.uniforms.uDB=uDB;s.uniforms.uCA=uCA;s.uniforms.uCB=uCB;s.uniforms.uMix=uMix;s.uniforms.uOn=uOn;
  s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vO;').replace('#include <begin_vertex>','#include <begin_vertex>\nvO=position;');
  s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>
varying vec3 vO;uniform float uNight,uT,uMix,uOn,uDA,uDB;uniform vec3 uCA,uCB;uniform sampler2D uA,uB;
float hs3(vec3 p){return fract(sin(dot(p,vec3(127.1,311.7,74.7)))*43758.5453);}
float vn3(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(mix(hs3(i),hs3(i+vec3(1,0,0)),f.x),mix(hs3(i+vec3(0,1,0)),hs3(i+vec3(1,1,0)),f.x),f.y),mix(mix(hs3(i+vec3(0,0,1)),hs3(i+vec3(1,0,1)),f.x),mix(hs3(i+vec3(0,1,1)),hs3(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fb3(vec3 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*vn3(p);p=p*2.03+vec3(1.7,9.2,3.1);a*=.5;}return s;}
vec3 ry(vec3 d,float a){float c=cos(a),s=sin(a);return vec3(c*d.x+s*d.z,d.y,-s*d.x+c*d.z);}
vec3 scn(int k,vec3 d,float t){
 if(k==0){vec3 e=ry(d,t*.05);float l=fb3(e*2.2);float cl=fb3(ry(d,t*.075)*3.1+vec3(0.,t*.01,0.));
  vec3 oc=mix(vec3(.01,.06,.22),vec3(.03,.2,.45),smoothstep(.3,.5,l));vec3 ld=mix(vec3(.1,.32,.08),vec3(.5,.42,.25),smoothstep(.55,.7,l));
  vec3 c=mix(oc,ld,smoothstep(.5,.53,l));c=mix(c,vec3(.9,.92,.95),smoothstep(.55,.75,cl)*.85);
  c=mix(c,vec3(.92,.95,1.),smoothstep(.82,.92,abs(d.y)));return c*1.15;}
 if(k==1){vec3 e=ry(d,t*.03);float f=fb3(e*3.);float cr=0.;for(int i=0;i<3;i++){vec3 q=e*(4.+float(i)*3.);vec3 c0=floor(q)+.5;float r=hs3(c0);cr+=smoothstep(.35,.3,length(fract(q)-.5))*step(.62,r)*(.5+.5*r);}
  float g=.42+.5*f-.18*cr;return vec3(g,g*.98,g*.95)*1.05;}
 if(k==2){float a=atan(d.z,d.x);float y=d.y;
  float b1=exp(-(((y-.25-.12*sin(a*3.+t*.25))*7.)*((y-.25-.12*sin(a*3.+t*.25))*7.))),b2=exp(-(((y-.05-.1*sin(a*5.-t*.18))*9.)*((y-.05-.1*sin(a*5.-t*.18))*9.)));
  vec3 c=vec3(.0,.015,.05)+vec3(.05,1.,.55)*b1*(.6+.4*sin(a*11.+t*.6))+vec3(.55,.25,1.)*b2*(.6+.4*sin(a*7.-t*.5));
  return c+vec3(1.)*step(.997,hs3(floor(d*160.)))*.6;}
 float y=d.y;vec3 sky=mix(vec3(1.,.42,.12),vec3(.98,.75,.45),smoothstep(-.2,.15,y));sky=mix(sky,vec3(.25,.2,.55),smoothstep(.15,.6,y));sky=mix(sky,vec3(.02,.03,.12),smoothstep(.6,1.,y));
 vec3 sd=normalize(vec3(cos(t*.02),.05,sin(t*.02)));float sun=smoothstep(.985,.995,dot(d,sd));return sky+vec3(1.,.9,.7)*sun;}`)
  .replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
  {vec3 d=normalize(vO);float t=uT;float ph=t/18.;int k=int(mod(floor(ph),4.));float fr=fract(ph);
   vec3 c=vec3(0.);if(uOn<1.){c=scn(k,d,t);if(fr>.85){int k2=int(mod(floor(ph)+1.,4.));c=mix(c,scn(k2,d,t),smoothstep(.85,1.,fr));}}
   if(uOn>0.){float lo=atan(d.z,d.x)/6.2832*6.+.5,la=asin(clamp(d.y,-1.,1.));vec2 au=vec2(abs(fract(lo*.5)*2.-1.),clamp((la+.37)/1.6,0.,1.));
    float top=smoothstep(.62,.95,d.y);vec3 ta=texture(uA,au).rgb,tb=texture(uB,au).rgb;if(uDA>.5)ta=pow(ta,vec3(2.2));if(uDB>.5)tb=pow(tb,vec3(2.2));vec3 ca=mix(ta,uCA,top),cb=mix(tb,uCB,top);
    vec3 ar=mix(ca,cb,uMix);c=mix(c,ar*1.1,uOn);}
   float lat=asin(clamp(d.y,-1.,1.))*${R.toFixed(1)},lon=atan(d.z,d.x)*${R.toFixed(1)}*sqrt(max(1.-d.y*d.y,.02));
   vec2 q=vec2(lon,lat)/.6;vec2 f=fract(q)-.5;float w=max(fwidth(q.x),fwidth(q.y));
   float puck=mix(smoothstep(.36,.2,length(f)),.55,clamp(w*1.5-.2,0.,1.));
   float br=mix(.75,.8,uNight)*mix(.55,1.,puck);
   diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*.6,puck);
   vec3 e=c*br;{float pk=max(e.r,max(e.g,e.b)),cp=pk<.25?pk:.25+.22*(1.-exp(-(pk-.25)/.22));e*=mix(1.,cp/max(pk,1e-4),min(1.,uNight/.6));}totalEmissiveRadiance+=e;}`)};
 const sp=new T.Mesh(new T.SphereGeometry(R,128,72,0,PI*2,0,cut),m);sp.position.set(SPH.x,cy,SPH.z);sp.castShadow=true;g.add(sp);
 // 土台: 低い黒い基壇と、ぐるりの入口(暖かい光のガラス)、まわりの広場
 const rb=Math.sqrt(R*R-Math.pow(SPH.y+5.5-cy,2));
 const base=new T.Mesh(new T.CylinderGeometry(rb+.5,rb-3,5.5,96,1,true),new T.MeshStandardMaterial({color:C('#22262a'),roughness:.35,metalness:.5,emissive:C('#ffc98a'),emissiveIntensity:0}));base.position.set(SPH.x,SPH.y+2.75,SPH.z);g.add(base);
 const bm=base.material;bm.onBeforeCompile=s=>{s.uniforms.uNight=U.night;s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec2 vU2;').replace('#include <begin_vertex>','#include <begin_vertex>\nvU2=uv;');s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nuniform float uNight;varying vec2 vU2;').replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
  totalEmissiveRadiance+=vec3(1.,.78,.5)*(.25+uNight*1.1)*step(.25,vU2.y)*step(vU2.y,.85)*step(.12,fract(vU2.x*96.));`)};bm.customProgramCacheKey=()=>'sphbase';
 const pz=new T.Mesh(new T.CircleGeometry(rb+34,72).rotateX(-PI/2),new T.MeshStandardMaterial({color:C('#bdb8ae'),roughness:.85}));pz.position.set(SPH.x,SPH.y+.12,SPH.z);pz.receiveShadow=true;g.add(pz);
 /* 広場の石畳: 本物の広場と同じく、60×30cmの石を互い違いに敷き、石ごとの色むらと目地。円に沿って濃い石の帯 */
 {const pm=pz.material;pm.customProgramCacheKey=()=>'sphpz';pm.onBeforeCompile=s=>{s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vZW;').replace('#include <project_vertex>','#include <project_vertex>\nvZW=(modelMatrix*vec4(transformed,1.)).xyz;');
  s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vZW;').replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
  {vec2 q=vZW.xz/vec2(.6,.3);q.x+=.5*mod(floor(q.y),2.);vec2 id=floor(q),f=abs(fract(q)-.5);float w=max(fwidth(q.x),fwidth(q.y));
   float jt=mix(smoothstep(.44,.49,max(f.x*.5,f.y)*1.),.15,clamp(w*1.5-.3,0.,1.));float h=fract(sin(dot(id,vec2(12.99,78.23)))*43758.55);
   float r=length(vZW.xz-vec2(${SPH.x.toFixed(1)},${SPH.z.toFixed(1)}));float bd=step(.82,fract(r/12.));
   vec3 c=mix(vec3(.74,.72,.68),vec3(.42,.42,.43),bd)*(.9+.16*h);diffuseColor.rgb=mix(c,c*.7,jt);roughnessFactor=mix(.8,.95,jt);}`)}}
 /* 広場の外側の植え込み: コンクリートの植えますと木(約12m間隔)。足もとに車止め */
 {const NT=Math.round((rb+26)*PI*2/12),pt=[],Ob2=new T.Object3D();for(let i=0;i<NT;i++){const a=i/NT*PI*2;if(Math.abs(Math.sin(a*4))<.18)continue;pt.push(a)}
  const tg=mergeC([[new T.BoxGeometry(3,.55,3).translate(0,.27,0),'#b9b5ad'],[new T.BoxGeometry(2.6,.06,2.6).translate(0,.53,0),'#4d3b2c'],[new T.CylinderGeometry(.14,.2,3.2,6).translate(0,2.1,0),'#6b5642'],
   [new T.IcosahedronGeometry(2.2,1).scale(1,.85,1).translate(0,4.6,0),'#4d7a3a'],[new T.IcosahedronGeometry(1.6,1).translate(.9,4.,.5),'#5b8742'],[new T.IcosahedronGeometry(1.5,1).translate(-.8,4.2,-.6),'#45703a']]);
  const im=new T.InstancedMesh(tg,new T.MeshStandardMaterial({vertexColors:true,roughness:.85,flatShading:true}),pt.length);
  pt.forEach((a,i)=>{Ob2.position.set(SPH.x+Math.cos(a)*(rb+26),SPH.y+.12,SPH.z+Math.sin(a)*(rb+26));Ob2.rotation.set(0,a*3.7,0);Ob2.updateMatrix();im.setMatrixAt(i,Ob2.matrix)});im.castShadow=true;g.add(im);
  /* 植え込みのあいだの街灯(高さ約4.5m、超高層の広場と同じ形)。夜だけ灯る */
  {const la=[];for(let i=0;i<NT;i+=2){const a=(i+.5)/NT*PI*2;if(Math.abs(Math.sin(a*4))<.22)continue;la.push(a)}
   const lg=mergeC([[new T.CylinderGeometry(.06,.09,4.5,6).translate(0,2.25,0),'#3c4246'],[new T.CylinderGeometry(.32,.22,.35,10).translate(0,4.6,0),'#3c4246']]),
    lp=new T.InstancedMesh(lg,new T.MeshStandardMaterial({vertexColors:true,roughness:.5,metalness:.5}),la.length),lh=new T.InstancedMesh(new T.CylinderGeometry(.28,.28,.08,10),glow(0xffe9c8,1),la.length),
    pl=new T.InstancedMesh(new T.PlaneGeometry(10,10).rotateX(-PI/2),glow(0xffe2b8,.3),la.length);pl.material.map=dotTex;
   la.forEach((a,k)=>{const x=SPH.x+Math.cos(a)*(rb+26),z=SPH.z+Math.sin(a)*(rb+26);Ob2.rotation.set(0,0,0);Ob2.position.set(x,SPH.y+.12,z);Ob2.updateMatrix();lp.setMatrixAt(k,Ob2.matrix);
    Ob2.position.y=SPH.y+4.35;Ob2.updateMatrix();lh.setMatrixAt(k,Ob2.matrix);Ob2.position.y=SPH.y+.17;Ob2.updateMatrix();pl.setMatrixAt(k,Ob2.matrix)});
   lp.castShadow=true;g.add(lp,lh,pl);NIGHT.push([lh,.75],[pl,.3*.75])}
  const NBo=Math.round((rb+33)*PI*2/2.5),bo=new T.InstancedMesh(new T.CylinderGeometry(.1,.1,.85,8).translate(0,.42,0),new T.MeshStandardMaterial({color:C('#8b9094'),roughness:.4,metalness:.7}),NBo);
  for(let i=0;i<NBo;i++){const a=i/NBo*PI*2;Ob2.position.set(SPH.x+Math.cos(a)*(rb+33),SPH.y+.12,SPH.z+Math.sin(a)*(rb+33));Ob2.rotation.set(0,0,0);Ob2.updateMatrix();bo.setMatrixAt(i,Ob2.matrix)}g.add(bo)}
 // 夜に周りの地面と海へ落ちる光(画面の色に合わせて変わる)
 const gm=new T.ShaderMaterial({uniforms:{uC:{value:sphCol},uN:U.night,uR:{value:rb}},transparent:true,depthWrite:false,blending:T.AdditiveBlending,
  vertexShader:'varying vec2 vP;void main(){vP=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:'uniform vec3 uC;uniform float uN,uR;varying vec2 vP;void main(){float r=length(vP);float a=smoothstep(uR-4.,uR+2.,r)*exp(-(r-uR)/70.);gl_FragColor=vec4(uC*a*(.08+uN*.55),1.);}'});
 const gd=new T.Mesh(new T.CircleGeometry(rb+260,72),gm);gd.rotation.x=-PI/2;gd.position.set(SPH.x,SPH.y+.3,SPH.z);g.add(gd);
 const wm=new T.ShaderMaterial({uniforms:{uC:{value:sphCol},uN:U.night,uT:U.time},transparent:true,depthWrite:false,blending:T.AdditiveBlending,
  vertexShader:'varying vec2 vU;void main(){vU=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:'uniform vec3 uC;uniform float uN,uT;varying vec2 vU;void main(){vec2 p=vU-.5;float a=exp(-p.x*p.x*22.)*smoothstep(.5,.05,abs(p.y))*(.55+.45*sin(vU.y*140.+sin(vU.x*30.)*2.-uT*1.3));gl_FragColor=vec4(uC*a*uN*.5,1.);}'});
 const wr=new T.Mesh(new T.PlaneGeometry(170,520),wm);wr.rotation.x=-PI/2;wr.position.set(SPH.x-20,.35,SPH.z-600);wr.rotation.z=.12;g.add(wr);
 const K=[[.35,.55,1.],[.7,.7,.72],[.2,.8,.6],[1.,.55,.3]];const A=new T.Color(),B2=new T.Color();
 // 映像作品3本を、その場で動かして映す。24秒ごとに次の作品へ、最後の3秒でゆっくり入れ替わる
 const setW=(u,d,cc,i)=>{const w=LIVE.W[i];u.value=w.tex;d.value=w.lin?1:0;cc.value.setRGB(...w.col)};
 sphere.tick=t=>{const ph=t/LIVE.SEG,cur=Math.floor(ph)%3,nx=(cur+1)%3,f=ph%1,fd=(f*LIVE.SEG-(LIVE.SEG-3))/3;
  LIVE.use(cur,t);setW(uA,uDA,uCA,cur);uMix.value=0;if(fd>0){LIVE.use(nx,t);setW(uB,uDB,uCB,nx);uMix.value=sm(fd)}
  uOn.value=Math.min(1,uOn.value+.05);LIVE.now=uMix.value>.5?nx:cur;sphCol.copy(uCA.value).lerp(uCB.value,uMix.value).multiplyScalar(2.2)}})();
// SFの建物が建つ場所の今の建物は、建つ年に消す


// 航空障害灯: 60m以上の未来の塔には、頂部の手前と(150m以上は)中ほどに赤い灯。全部いっしょに点滅(東京の夜景と同じ)
(()=>{function ring(o,t,out){const h=o.h,r=o.r,sq=o.sq||2,lo=o.lobes||0,la=o.la||0,asp=o.asp||1,tw=o.tw||0,tp=o.taper||.3;
  const sc=(1-tp*Math.pow(t,o.tpe||1.4))*(1+.035*Math.sin(PI*t)),a=tw*(t*t*(3-2*t)),ca=Math.cos(a),sa=Math.sin(a);
  const ths=lo?[...Array(lo)].map((_,k)=>k*2*PI/lo):[PI/4,3*PI/4,5*PI/4,7*PI/4];
  for(const th of ths){const c=Math.cos(th),s=Math.sin(th);let k=Math.pow(Math.pow(Math.abs(c),sq)+Math.pow(Math.abs(s),sq),-1/sq);k*=1+la*Math.cos(lo*th);
   const X=c*k*r*asp*sc*1.04+c*.8,Z=s*k*r*sc*1.04+s*.8;out.push([X*ca-Z*sa,t*h,X*sa+Z*ca])}}
 for(const it of ITEMS){if(it.p!==2)continue;const pts=[];
  it.g.updateMatrixWorld(true);const inv=new T.Matrix4().copy(it.g.matrixWorld).invert(),mm=new T.Matrix4(),v=V(0,0,0);
  it.g.traverse(m=>{const o=m.isMesh&&m.geometry.userData.tw;if(!o||o.h<60)return;mm.multiplyMatrices(inv,m.matrixWorld);const L=[];
   ring(o,1-(o.crown||.1),L);if(o.h>=150)ring(o,.5,L);for(const p of L){v.set(...p).applyMatrix4(mm);pts.push(v.x,v.y,v.z)}});
  if(!pts.length)continue;const gg=new T.BufferGeometry();gg.setAttribute('position',new T.Float32BufferAttribute(pts,3));
  const pm=new T.Points(gg,AVI);pm.frustumCulled=false;it.g.add(pm)}})();
/* 人の流れ: 駅の出入口と、光る球の劇場の広場を歩く人(身長約1.7m)。駅は乗り降りの人が出入口と周りの歩道を行き来し、劇場は開演前に広場から入口へ集まる */
function crowd(g,n,pick){
 // 人の形: 頭・首・胴(上着の色は人ごと)・腕・脚(濃い色)・靴。身長約1.7m
 const geo=mergeC([[new T.SphereGeometry(.11,10,8).scale(1,1.12,1.05).translate(0,1.6,0),'#c9a184'],[new T.SphereGeometry(.12,10,6,0,PI*2,0,1.65).rotateX(-.5).translate(0,1.615,-.008),'#2b2320'],[new T.CylinderGeometry(.05,.05,.1,6).translate(0,1.47,0),'#c9a184'],
  [new T.CapsuleGeometry(.17,.38,3,8).scale(1,1,.68).translate(0,1.18,0),'#ffffff'],[new T.CapsuleGeometry(.045,.5,2,6).translate(-.22,1.12,0),'#ffffff'],[new T.CapsuleGeometry(.045,.5,2,6).translate(.22,1.12,0),'#ffffff'],
  [new T.CapsuleGeometry(.07,.66,2,6).translate(-.085,.47,0),'#23262c'],[new T.CapsuleGeometry(.07,.66,2,6).translate(.085,.47,0),'#23262c'],
  [new T.BoxGeometry(.1,.07,.24).translate(-.085,.035,.04),'#141518'],[new T.BoxGeometry(.1,.07,.24).translate(.085,.035,.04),'#141518']]);
 const pm=new T.MeshStandardMaterial({roughness:.85,vertexColors:true});pm.customProgramCacheKey=()=>'crowd';
 // 人ごとの色は上着(白い部品)だけに掛ける。顔と脚の色はそのまま
 pm.onBeforeCompile=s=>{s.vertexShader=s.vertexShader.replace('#include <color_vertex>','#include <color_vertex>\n#if defined(USE_INSTANCING_COLOR)&&defined(USE_COLOR)\nvColor.xyz=color.xyz*mix(vec3(1.),instanceColor.xyz,step(.99,color.r*color.g*color.b));\n#endif')};
 /* v143: 軽くする: 群れ全体がカメラから120m以上離れているときは、同じ形・同じ色で面の数を減らした人に差し替える(その距離では人は約20画素で、違いは見えない) */
 const geoLo=crowd.lo||(crowd.lo=mergeC([[new T.SphereGeometry(.11,6,4).scale(1,1.12,1.05).translate(0,1.6,0),'#c9a184'],[new T.SphereGeometry(.12,6,3,0,PI*2,0,1.65).rotateX(-.5).translate(0,1.615,-.008),'#2b2320'],[new T.CylinderGeometry(.05,.05,.1,4,1,true).translate(0,1.47,0),'#c9a184'],
  [new T.CapsuleGeometry(.17,.38,1,5).scale(1,1,.68).translate(0,1.18,0),'#ffffff'],[new T.CapsuleGeometry(.045,.5,1,3).translate(-.22,1.12,0),'#ffffff'],[new T.CapsuleGeometry(.045,.5,1,3).translate(.22,1.12,0),'#ffffff'],
  [new T.CapsuleGeometry(.07,.66,1,4).translate(-.085,.47,0),'#23262c'],[new T.CapsuleGeometry(.07,.66,1,4).translate(.085,.47,0),'#23262c'],
  [new T.BoxGeometry(.1,.07,.24).translate(-.085,.035,.04),'#141518'],[new T.BoxGeometry(.1,.07,.24).translate(.085,.035,.04),'#141518']]));
 const im=new T.InstancedMesh(geo,pm,n);im.castShadow=false;im.userData.rh=1;/* v143: 水面の映り込みでは描かない(今の街の人・木と同じ。波でぼけて見えない) */let lo=false;
 const PAL=['#2b2f36','#3c4a5c','#e8e4dc','#7a2f2f','#2f5a46','#c9b28a','#1d1d22','#5b6f8a','#d9d4cb','#8a5a3c'].map(c=>C(c));const P=[];
 for(let i=0;i<n;i++){im.setColorAt(i,PAL[Math.floor(rnd()*PAL.length)]);const p={u:rnd(),s:(1.1+rnd()*.5)};p.r=pick(p);P.push(p)}
 const o=new T.Object3D();let lt=null;g.add(im);
 return t=>{const dt=lt==null?0:Math.min(.1,t-lt);lt=t;let x0=1e9,x1=-1e9,z0=1e9,z1=-1e9,yy=0;for(let i=0;i<n;i++){const p=P[i],[ax,az,bx,bz,yf]=p.r,L=Math.hypot(bx-ax,bz-az)||1;p.u+=dt*p.s/L;if(p.u>=1){p.u=0;p.r=pick(p)}
  const k=p.u,y=typeof yf==='function'?yf(ax+(bx-ax)*k,az+(bz-az)*k):yf;o.position.set(ax+(bx-ax)*k,y+Math.abs(Math.sin((t*p.s+i)*6))*.05,az+(bz-az)*k);o.rotation.y=Math.atan2(bx-ax,bz-az);o.updateMatrix();im.setMatrixAt(i,o.matrix);
  if(o.position.x<x0)x0=o.position.x;if(o.position.x>x1)x1=o.position.x;if(o.position.z<z0)z0=o.position.z;if(o.position.z>z1)z1=o.position.z;yy=o.position.y}im.instanceMatrix.needsUpdate=true;
  const cx=cam.position.x*10,cy=cam.position.y*10,cz=cam.position.z*10,far=Math.hypot(Math.max(x0-cx,0,cx-x1),Math.max(z0-cz,0,cz-z1),cy-yy)>120;if(far!==lo){lo=far;im.geometry=lo?geoLo:geo}}}
// 劇場の広場: 外の輪から入口(球の足もと)へ歩く。少しは帰る人
(()=>{const rb=Math.sqrt(SPH.r*SPH.r-Math.pow(5.5-33.5,2));
 const tk=crowd(sphere.g,220,p=>{const a=rnd()*PI*2,a2=a+(rnd()-.5)*.5,r0=rb+10+rnd()*14,r1=rb+2.5;const out=rnd()<.25;
  const A=[SPH.x+Math.cos(a)*r0,SPH.z+Math.sin(a)*r0],B=[SPH.x+Math.cos(a2)*r1,SPH.z+Math.sin(a2)*r1];return out?[B[0],B[1],A[0],A[1],SPH.y+.15]:[A[0],A[1],B[0],B[1],SPH.y+.15]});
 const st0=sphere.tick;sphere.tick=t=>{st0(t);tk(t)}})();
// 超高層の足もと: ガラスの吹き抜けのロビー(高さ約9m)と、張り出した庇。夜はロビーが暖かく灯る(実在の超高層の低層部の造りにならう)
(()=>{const lm=new T.MeshStandardMaterial({color:C('#5d7080'),roughness:.08,metalness:.6,emissive:C('#ffd29a'),emissiveIntensity:1});lm.customProgramCacheKey=()=>'lobby';
 lm.onBeforeCompile=s=>{s.uniforms.uNight=U.night;s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nuniform float uNight;').replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\ntotalEmissiveRadiance*=.04+uNight*.9;')};
 /* v131: 軽くする: ロビーと庇を、塔ごとではなく1つにまとめて描く(見た目は同じ) */
 for(const it of[sft,spire]){const LB=[],CP=[];for(const ms of[...it.g.children])if(ms.isMesh&&ms.geometry.userData.tw){const o=ms.geometry.userData.tw;const R=o.r*(1+(o.la||0))*Math.max(1,o.asp||1)*((o.sq||2)>2.5?1.25:1.08)+3;
  LB.push(new T.CylinderGeometry(R,R,9,48,1,true).translate(ms.position.x,ms.position.y+4.5,ms.position.z));
  CP.push(new T.CylinderGeometry(R+5,R+5,.6,48).translate(ms.position.x,ms.position.y+9.3,ms.position.z))}
  if(LB.length){it.g.add(new T.Mesh(mergeGeometries(LB),lm));it.g.add(new T.Mesh(mergeGeometries(CP),M.steel))}}})();
/* v97→v104: 空いたクルーズターミナルに未来の大型客船(想像)。岸壁の位置は都の航空写真(2023年春)の桟橋の西の面(約430m、先のドルフィンまで)。
   v104で今の客船の延長(箱の甲板・窓の帯)をやめ、三胴船(真ん中の船体+左右の細い船体)に。上はひとつながりのガラスの殻で、白い斜めの骨、屋根は太陽光、背に3枚の翼の帆。
   全長約400m・幅約81m(想像)。実在の大きな三胴船は全長約127m(Benchijigua Express、2005年)。ふだんは着岸、ときどき帆を上げて南へ出港し、また戻って向きを変えて着く(約16分で一回り) */
const cship=item({p:2,y:2050,noScale:true,name:'未来の大型客船',fact:'クルーズターミナルの岸壁に着く、未来の大型客船(想像)。真ん中の細長い船体の左右に、もう1本ずつ細い船体を翼のような梁でつないだ三胴船(トリマラン)。上はひとつながりのガラスの殻で包み、白い斜めの骨が走る。全長約400m・幅約81m。実在の大きな三胴船は全長約127mのフェリー(2005年就航)なので、その3倍ほどの想像の船。煙突はなく、水素と電池で静かに走る。殻の屋根は太陽光パネル、背中に翼の形の帆が3枚。ふだんは岸壁に着いていて、ときどき帆を上げて南へ出港し、しばらくすると戻ってくる。夜はガラスの中の明かり、喫水線の水色の光、航海灯(左が赤・右が緑・マストと船尾が白)',lab:V(-430,95,1470),view:vw(-430,30,1470,-620,170,240)});
(()=>{const g=cship.g,s=new T.Group();g.add(s);let sd=97;const rn=()=>(sd=sd*16807%2147483647)/2147483647;
 const qA=[-552.8,1294.9],qB=[-350.9,1599.7],QL=Math.hypot(qB[0]-qA[0],qB[1]-qA[1]),Ux=(qB[0]-qA[0])/QL,Uz=(qB[1]-qA[1])/QL,Nx=-Uz,Nz=Ux,MX=(qA[0]+qB[0])/2+Ux*20,MZ=(qA[1]+qB[1])/2+Uz*20;
 // v104: 作り直し。今の客船の延長ではなく、三胴船(トリマラン: 細長い本体の両わきに小さな船体)。上は流線形の一枚のガラスの殻、白い骨が斜めに流れる。
 // 本物の大型の三胴船は全長約127mの高速フェリーまで(オーストラリアの造船所が2005年に建造)。この全長約400mは想像
 const HL=200,Q0=44;
 const ss=(t,n)=>Math.sign(t)*Math.pow(Math.abs(t),2/n);
 // 断面を並べて船の形を作る(sec(x)→[半幅,下のy,上のy,上の丸さ,下の丸さ])
 const loft=(x0,x1,ns,na,sec,zc)=>{const P=[],I=[];for(let i=0;i<=ns;i++){const x=x0+(x1-x0)*(.5-.5*Math.cos(PI*i/ns)),[w,y0,y1,nt,nb]=sec(x),yc=(y0+y1)/2,hh=(y1-y0)/2;
   for(let j=0;j<=na;j++){const a=j/na*PI*2,c=Math.cos(a),sn=Math.sin(a);P.push(x,yc+hh*ss(sn,sn>0?nt:nb),(zc||0)+w*ss(c,sn>0?nt:nb))}}
  for(let i=0;i<ns;i++)for(let j=0;j<na;j++){const q=i*(na+1)+j;I.push(q,q+na+1,q+1,q+1,q+na+1,q+na+2)}
  for(const[i,sg]of[[0,-1],[ns,1]]){const b=P.length/3,[w,y0,y1]=sec(x0+(x1-x0)*(i?1:0));P.push(i?x1:x0,(y0+y1)/2,zc||0);
   for(let j=0;j<=na;j++){const k=(i*(na+1)+j)*3;P.push(P[k],P[k+1],P[k+2])}
   for(let j=0;j<na;j++)sg>0?I.push(b,b+2+j,b+1+j):I.push(b,b+1+j,b+2+j)}
  const e=new T.BufferGeometry();e.setAttribute('position',new T.Float32BufferAttribute(P,3));e.setIndex(I);e.computeVertexNormals();return e};
 const sm2=(a,b,x)=>{const t=Math.min(1,Math.max(0,(x-a)/(b-a)));return t*t*(3-2*t)};
 // 本体の船体: 細く、船首は波を切る鋭い形(先が少し下がる)
 const hullW=x=>x<-185?14+3*sm2(-200,-185,x):x<50?17:17*Math.pow(Math.max(0,1-Math.pow((x-50)/150,2.2)),.62)+.3;
 const deckY=x=>16+3.5*sm2(60,190,x)-2.5*sm2(185,200,x);
 const hullG=loft(-200,200,72,28,x=>[hullW(x),-7+4*sm2(120,200,x),deckY(x),5,2.6]);
 // 両わきの小さな船体と、本体をつなぐ翼の形の橋
 const amaW=x=>4.6*Math.pow(Math.max(0,1-Math.pow(Math.abs(x+55)/105,2.4)),.55)+.2;
 const amaG=[-1,1].map(sg=>loft(-160,50,40,16,x=>[amaW(x),-5,8+2*sm2(0,50,x),4,2.4],sg*36));
 const wingS=new T.Shape();wingS.moveTo(-22,0);wingS.bezierCurveTo(-18,3.2,8,3.6,20,.8);wingS.lineTo(20,-.6);wingS.bezierCurveTo(8,-2.2,-18,-2,-22,0);
 const wingG=[-120,-35,25].map(x=>{const e=new T.ExtrudeGeometry(wingS,{depth:72,bevelEnabled:false,curveSegments:8});e.translate(x,9,-36);return e});
 // 船の材料: 白い船体、水ぎわの下は紺。水ぎわと甲板の縁に細い光の線(夜に灯る)
 const hullM=new T.MeshStandardMaterial({color:C('#ffffff'),roughness:.32,metalness:.2});hullM.extensions={derivatives:true};hullM.customProgramCacheKey=()=>'shipH';
 hullM.onBeforeCompile=sh=>{sh.uniforms.uNight=U.night;sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vL;').replace('#include <begin_vertex>','#include <begin_vertex>\nvL=position;');
  sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vL;uniform float uNight;').replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
   {float y=vL.y;float bt=1.-smoothstep(.9,1.3,y);diffuseColor.rgb=mix(vec3(.93,.95,.96),vec3(.07,.13,.22),bt);
    float wl=smoothstep(1.7,2.,y)*(1.-smoothstep(2.4,2.7,y));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.55,.62,.68),wl);metalnessFactor=mix(metalnessFactor,.8,wl);roughnessFactor=mix(roughnessFactor,.15,wl);
    totalEmissiveRadiance+=uNight*wl*vec3(.35,.8,1.)*.75;}`)};
 // 上のガラスの殻: 後ろから前へ背の高さが流れるように変わる一枚の形(高さは水面から最大約72m)
 const topY=x=>{const u=(x+192)/350;return 22+36*sm2(0,.3,u)-38*Math.pow(sm2(.36,1,u),1.15)};
 const shW=x=>{const u=(x+192)/350;return 19+5*sm2(0,.15,u)-5*Math.pow(sm2(.6,1,u),1.4)-13*Math.pow(sm2(.85,1,u),2)};
 const shellG=loft(-192,158,80,40,x=>[shW(x),13,topY(x),2.3,9]);
 const skinM=new T.MeshStandardMaterial({color:C('#ffffff'),roughness:.1,metalness:.75,envMapIntensity:1.2});skinM.extensions={derivatives:true};skinM.customProgramCacheKey=()=>'shipS';
 skinM.onBeforeCompile=sh=>{sh.uniforms.uNight=U.night;sh.uniforms.uT=U.time;
  sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vL,vNo;').replace('#include <begin_vertex>','#include <begin_vertex>\nvL=position;vNo=normal;');
  sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vL,vNo;uniform float uNight,uT;float hs(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}').replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
   {vec3 L=vL;float up=smoothstep(.62,.8,normalize(vNo).y);
    /* 白い骨: 後ろへ流れる斜めの線(船首のまわりは骨を消して操舵室の黒いガラス) */
    float f=(L.x+L.y*1.25-abs(L.z)*.35)/17.,d=abs(fract(f-.5)-.5),fw=fwidth(f);float rib=(1.-smoothstep(.045,.045+fw*1.5,d))*(1.-smoothstep(105.,125.,L.x));
    float fl=L.y/3.4,fy=fract(fl),slab=smoothstep(.0,.08,fy)*(1.-smoothstep(.16,.24,fy))*(1.-clamp(fwidth(fl)*2.-.5,0.,1.));
    vec3 glass=vec3(.13,.21,.29)*(1.+slab*.35);
    /* 屋根の太陽光パネル */
    vec2 sc=vec2(L.x/2.2,L.z/1.6);vec2 sg=abs(fract(sc)-.5);float grid=1.-smoothstep(.44,.48,max(sg.x,sg.y));vec3 sol=mix(vec3(.5,.55,.6),vec3(.06,.1,.2),grid);
    vec3 col=mix(mix(glass,sol,up),vec3(.94,.96,.97),rib);diffuseColor.rgb=col;
    metalnessFactor=mix(mix(.75,.5,up),.2,rib);roughnessFactor=mix(mix(.08,.22,up),.35,rib);
    vec2 cell=floor(vec2(L.x/2.8,fl));float rr=hs(cell),lit=step(.5,rr)*(1.-rib)*(1.-up)*(1.-slab)*(1.-smoothstep(100.,120.,L.x));
    totalEmissiveRadiance+=uNight*(lit*mix(vec3(1.,.8,.56),vec3(.9,.95,1.),step(.85,rr))*(.12+rr*.18)+rib*vec3(.4,.85,1.)*.2*(1.-up)+up*grid*vec3(.2,.4,.8)*.04);
    totalEmissiveRadiance+=(1.-uNight)*lit*.015;}`)};
 const hull=new T.Mesh(mergeGeometries([hullG,...amaG,...wingG.map(e=>{e.deleteAttribute('uv');return e.toNonIndexed()}).map(e=>e)].map(e=>e.index?e.toNonIndexed():e)),hullM);hull.castShadow=true;s.add(hull);
 const shell=new T.Mesh(shellG,skinM);shell.castShadow=true;s.add(shell);
 // 船尾の木の甲板(殻の後ろの低い所)
 const wood=new T.MeshStandardMaterial({color:C('#b08a62'),roughness:.8}),grn=new T.MeshStandardMaterial({color:C('#4f7a46'),roughness:.9}),wht=new T.MeshStandardMaterial({color:C('#eef1f3'),roughness:.35,metalness:.15});
 box(9,.4,26,wood,-196,16.2,0,0,s);box(.4,1.1,27,wht,-200.2,16.9,0,0,s);for(const z of[-9,9])box(3,2.2,3,grn,-195,17.4,z,0,s);
 // たためる硬い帆3枚: 翼の形の断面、上へ細く後ろへ流れる。表面は太陽光パネル、前の縁は白(着岸中は低く、出港すると高さ約58mまで上がる)
 const foil=new T.Shape();foil.moveTo(-9,0);foil.bezierCurveTo(-9,2.6,-3,3,13,0);foil.bezierCurveTo(-3,-3,-9,-2.6,-9,0);
 const fe=new T.ExtrudeGeometry(foil,{depth:1,bevelEnabled:false,curveSegments:10});fe.rotateX(-PI/2);
 {const p=fe.attributes.position;for(let i=0;i<p.count;i++){const y=p.getY(i),k=1-.45*y;p.setX(i,-4+(p.getX(i)+4)*k-7*y);p.setZ(i,p.getZ(i)*k)}fe.deleteAttribute('uv');fe.computeVertexNormals()}
 const le=new T.CylinderGeometry(.9,.9,1,8).translate(0,.5,0);{const p=le.attributes.position;for(let i=0;i<p.count;i++){const y=p.getY(i),k=1-.45*y;p.setX(i,-4+(-8.6+4)*k-7*y+p.getX(i)*k);p.setZ(i,p.getZ(i)*k)}le.deleteAttribute('uv');le.computeVertexNormals()}
 const sailG=mergeC([[fe,'#1f3655'],[le,'#f2f4f5']]),sailM=new T.MeshStandardMaterial({vertexColors:true,roughness:.2,metalness:.55}),SL=[];
 for(const x of[-120,-55,10]){const sg=new T.Group();sg.position.set(x,topY(x)-1.5,0);const b=new T.Mesh(sailG,sailM);b.castShadow=true;const cap=new T.Mesh(new T.SphereGeometry(1.2,10,6),wht);sg.add(b,cap);s.add(sg);SL.push([sg,b,cap])}
 // 航海灯: マストの白(船首の上)、左舷の赤・右舷の緑、船尾の白
 const nx=135,ny=topY(nx),nav=new T.Mesh(mergeC([[new T.BoxGeometry(1.4,1.4,1.4).translate(nx,ny+9,0),'#ffffff'],[new T.BoxGeometry(1.2,1.2,1.2).translate(nx-8,ny-4,-shW(nx-8)-.6),'#ff2a1a'],[new T.BoxGeometry(1.2,1.2,1.2).translate(nx-8,ny-4,shW(nx-8)+.6),'#22ff6a'],[new T.BoxGeometry(1.4,1.4,1.4).translate(-201,19,0),'#ffffff']]),
  new T.MeshBasicMaterial({vertexColors:true,transparent:true,opacity:0,blending:T.AdditiveBlending,depthWrite:false}));s.add(nav);NIGHT.push([nav,1]);
 box(.8,9,.8,M.steel,nx,ny+4.5,0,0,s);
 // 走るときの白い航跡
 const wkT=(()=>{const c=document.createElement('canvas');c.width=64;c.height=256;const x=c.getContext('2d'),im=x.createImageData(64,256);
  for(let j=0;j<256;j++){const d=j/255,fd=Math.pow(1-d,1.4);for(let i=0;i<64;i++){const u=(i-31.5)/31.5,eL=.25+.7*d,n=Math.sin(i*1.7+j*.9)*Math.sin(j*.37+i*.5);
   const ctr=Math.exp(-Math.pow(u/(.2+.25*d),2))*(.75+.25*n),ed=Math.exp(-Math.pow((Math.abs(u)-eL)/.05,2))*.6;const a=Math.min(1,(ctr+ed)*fd);const k=(j*64+i)*4;im.data[k]=im.data[k+1]=im.data[k+2]=255;im.data[k+3]=a*200}}
  x.putImageData(im,0,0);const t=new T.CanvasTexture(c);t.flipY=false;t.colorSpace=T.SRGBColorSpace;return t})();
 const wkM=new T.MeshBasicMaterial({map:wkT,transparent:true,depthWrite:false,color:0xf4f8fa,opacity:0});
 const wk=new T.Mesh(new T.PlaneGeometry(130,620).rotateX(-PI/2).rotateY(PI/2).translate(-HL-300,.12,0),wkM);wk.frustumCulled=false;s.add(wk);
 // 動き(秒): 0〜240 着岸、240〜300 岸を離れる、300〜540 南へ出港、540〜580 見えない、580〜820 南から戻る、820〜880 向きを変える、880〜940 岸に寄せる
 const CY=960,Q1=230,V0=7.5,ez=x=>x*x*(3-2*x),pOut=s=>s<40?V0*s*s/80:V0*20+V0*(s-40);
 const place=(p,q,a)=>{s.position.set(MX+Ux*p+Nx*q,0,MZ+Uz*p+Nz*q);s.rotation.y=-Math.atan2(Uz,Ux)+a};
 let lt=null,lpp=0,spd=0;// 向きを変える時に船尾が桟橋にかからないよう、岸から約230m離れた所で回る
 cship.tick=t=>{const c=((t%CY)+CY)%CY;let p=0,q=Q0,a=0,sl=0;
  if(c<240){}else if(c<300){q=Q0+(Q1-Q0)*ez((c-240)/60);sl=ez((c-250)/50)}
  else if(c<540){q=Q1;p=pOut(c-300);sl=1}else if(c<580){p=1e4}
  else if(c<820){q=Q1;p=pOut(820-c);a=PI;sl=1}else if(c<880){q=Q1;a=PI*(1-ez((c-820)/60));sl=1-ez((c-830)/50)}
  else if(c<940)q=Q1+(Q0-Q1)*ez((c-880)/60);
  s.visible=p<1640;place(Math.min(p,1640),q,a);
  const P=s.position,pc=Math.min(p,1640);if(lt!==null){const dt=t-lt;if(dt>0)spd+=(Math.min(Math.abs(pc-lpp)/dt,V0)-spd)*Math.min(1,dt*2)}lt=t;lpp=pc;wkM.opacity=.8*Math.min(1,spd/V0);
  const h=20+38*sl;for(const[sg,b,cap]of SL){b.scale.y=h;cap.position.y=h+.3;sg.rotation.y=.25*sl}
  cship.lab.set(P.x,95,P.z)}
})();
// v103→v105: 光の桜(②・想像)。ホログラムの桜の大木。v106でレインボーブリッジの内側、橋の北約300mの開けた海へ移した(位置は推定)。
// お台場の噴水ショー「東京アクアシンフォニー」(2026年3月から)の真ん中の「桜噴水」と同じ、都の花ソメイヨシノがモチーフ。幹が低い所で太い枝に分かれ、横に大きく広がる傘の形。
// 昼はうす紅に透けて見えるよう色を重ねる描き方、夜は明るさを抑えて枝と花房の形を見せる。約40秒ごとに根元から枝先へ光がのぼる。
// 花びらは風下へ舞って海に落ち、引き潮の向き(南、橋のほう)へ帯になって流れる花いかだに。水面には木の映り込み(波でゆれる)
const SKW=(()=>{const x=.3,z=1,l=Math.hypot(x,z);return{x:x/l,z:z/l}})();// 花びらと花いかだが流れる向き(南やや東、推定)
const SKB={x:-700,z:-1150};// 木の根元: 芝浦ふ頭の沖、レインボーブリッジの北約300mの海の上(推定、北緯35.640度・東経139.768度あたり)
const sakura=item({p:2,y:2064,name:'光の桜',fact:'レインボーブリッジのすぐ内側、芝浦ふ頭の沖の開けた海に浮かべる、ホログラムの桜の大木(想像)。お台場の噴水ショー「東京アクアシンフォニー」の真ん中の「桜噴水」と同じ、都の花ソメイヨシノがモチーフで、高さ約170m・枝の広がり約260m。昼はうす紅に透け、約40秒ごとに根元から枝先へ光がのぼる。花びらは風に舞って海に落ち、引き潮に乗って帯のような花いかだになって橋のほうへ流れる。水面には木が映ってゆらめく',
 lab:V(SKB.x,196,SKB.z),view:vw(SKB.x,70,SKB.z,330,100,-420)});
(()=>{const g=new T.Group();g.position.set(SKB.x,0,SKB.z);g.scale.setScalar(1.2);sakura.g.add(g);
 let sd=20640;const rn=()=>(sd=(sd*16807)%2147483647)/2147483647,rb=(a,b)=>a+(b-a)*rn();
 const uPx={value:800},uW={value:-1},uB={value:0},UNI={uT:U.time,uN:U.night,uW,uB,uPx};
 // 枝の骨組み(ソメイヨシノ: 幹は低く分かれ、太い枝が斜め上へ、先は横へ広がって少し垂れる)
 const LEN=[27,48,36,26,18,12,7],EL=[PI/2,.8,.68,.45,.22,.04,-.12],RAD=[7,4.4,2.8,1.8,1.1,.7,.4,.18],NCH=[4,3,3,2,2,2,0],SPR=[0,.7,.6,.55,.5,.7];
 const P=[],NN=[],DA=[],IX=[],SEG=[];let vc=0,maxD=0;
 const tube=(pts,rs,ds,nr)=>{const n=pts.length;let pn=null;
  for(let i=0;i<n;i++){const tg=(i<n-1?pts[i+1].clone().sub(pts[i]):pts[i].clone().sub(pts[i-1])).normalize();
   const a=pn?pn.clone().sub(tg.clone().multiplyScalar(pn.dot(tg))).normalize():(Math.abs(tg.y)<.9?V(0,1,0):V(1,0,0)).cross(tg).normalize();pn=a;const b=tg.clone().cross(a);
   for(let j=0;j<=nr;j++){const an=j/nr*PI*2,c=Math.cos(an),s=Math.sin(an),nx=a.x*c+b.x*s,ny=a.y*c+b.y*s,nz=a.z*c+b.z*s;
    P.push(pts[i].x+nx*rs[i],pts[i].y+ny*rs[i],pts[i].z+nz*rs[i]);NN.push(nx,ny,nz);DA.push(ds[i])}}
  for(let i=0;i<n-1;i++)for(let j=0;j<nr;j++){const q=vc+i*(nr+1)+j;IX.push(q,q+nr+1,q+1,q+1,q+nr+1,q+nr+2)}vc+=n*(nr+1)};
 const br=(p,az,el,d,dist)=>{const len=LEN[d]*rb(.84,1.12),ce=Math.cos(el),dir=V(ce*Math.cos(az),Math.sin(el),ce*Math.sin(az));
  const p1=p.clone().addScaledVector(dir,len);if(d>=3)p1.y-=len*rb(.03,.12);
  const sdv=V(-Math.sin(az),0,Math.cos(az)),c=p.clone().lerp(p1,.5).addScaledVector(sdv,len*rb(-.2,.2)).add(V(0,d?len*rb(.02,.13):0,0));
  const ns=d<2?6:4,pts=[],rs=[],ds=[];
  for(let i=0;i<=ns;i++){const t=i/ns,u=1-t;pts.push(V(u*u*p.x+2*u*t*c.x+t*t*p1.x,u*u*p.y+2*u*t*c.y+t*t*p1.y,u*u*p.z+2*u*t*c.z+t*t*p1.z));
   rs.push(RAD[d]+(RAD[d+1]-RAD[d])*t+(d===0?3.5*Math.pow(1-t,6):0));ds.push(dist+len*t)}
  tube(pts,rs,ds,d<2?8:d<4?5:d<6?4:3);SEG.push({pts,d,dist,len});maxD=Math.max(maxD,dist+len);
  const n=NCH[d];if(!n)return;
  for(let i=0;i<n;i++){const na=d===0?az+i/n*PI*2+rb(-.25,.25):az+(i-(n-1)/2)*SPR[d]+rb(-.2,.2);
   const ne=EL[d+1]+rb(-.14,.14)+(d<=2&&i===(n>>1)?.3:0)+(d>=2?.7*Math.max(0,1-Math.hypot(p1.x,p1.z)/110):0);br(p1.clone().addScaledVector(dir,-RAD[d+1]*.6),na,ne,d+1,dist+len)}
  if(d===0)for(let i=0;i<3;i++)br(p1.clone(),az+i*2.09+rb(-.3,.3),1.18+rb(-.08,.08),2,dist+len)};// 樹冠のまん中を埋める、上へ伸びる枝
 br(V(0,0,0),rb(0,PI*2),PI/2-.03,0,0);
 // 根: 水面の上を横に這う短い根(光の筋)
 for(let i=0;i<7;i++){const az=i/7*PI*2+rb(-.2,.2),L=rb(14,22),p0=V(Math.cos(az)*5,2.2,Math.sin(az)*5),p1=V(Math.cos(az)*(5+L),1.2,Math.sin(az)*(5+L)),pts=[],rs=[],ds=[];
  for(let k=0;k<=3;k++){const t=k/3;pts.push(p0.clone().lerp(p1,t).add(V(0,1.6*Math.sin(t*PI),0)));rs.push(2.8-2.2*t);ds.push(0)}tube(pts,rs,ds,5)}
 let top=0,wid=0;for(let i=0;i<P.length;i+=3){top=Math.max(top,P[i+1]);wid=Math.max(wid,Math.hypot(P[i],P[i+2]))}
 for(let i=0;i<DA.length;i++)DA[i]/=maxD;
 const bg=new T.BufferGeometry();bg.setAttribute('position',new T.Float32BufferAttribute(P,3));bg.setAttribute('normal',new T.Float32BufferAttribute(NN,3));bg.setAttribute('aD',new T.Float32BufferAttribute(DA,1));bg.setIndex(IX);
 const SW='float h=smoothstep(30.,140.,p.y);p.x+=sin(uT*.55+p.z*.03)*1.1*h;p.z+=cos(uT*.47+p.x*.03)*.9*h;';
 const BVS=`uniform float uT;attribute float aD;varying vec3 vN,vV;varying float vD,vY;${FOGV}void main(){vec3 p=position;${SW}vD=aD;vY=position.y;
  vec4 mv=modelViewMatrix*vec4(p,1.);vN=normalize(normalMatrix*normal);vV=-mv.xyz;gl_Position=projectionMatrix*mv;${FOGVS}}`;
 /* v146: 遠いほど空気に霞む(街の灯りと同じ) */
 // 枝の本体: 色を重ねて描く(昼も紅紫に見える)。根元から枝先へ流れる光、のぼる光の波、横の走査線
 const bm=new T.ShaderMaterial({uniforms:fogU(UNI),fog:true,transparent:true,depthWrite:false,side:T.DoubleSide,vertexShader:BVS,
  fragmentShader:`uniform float uT,uN,uW;varying vec3 vN,vV;varying float vD,vY;${FOGP}
   void main(){float fr=pow(max(1.-abs(dot(normalize(vN),normalize(vV))),0.),1.5);vec3 c=mix(vec3(.55,.28,.86),vec3(1.,.42,.7),smoothstep(.1,.9,vD));
    float fw=pow(.5+.5*sin(vD*36.-uT*2.4),10.),wf=exp(-pow((vD-uW)*8.,2.)),sc=.85+.15*sin(vY*1.6-uT*3.);
    float a=clamp((.3+fr*.6)*sc+fw*.3+wf*.45,0.,1.)*mix(.58,.62,uN),fk=fogK();
    gl_FragColor=vec4(mix((c*(.8+.5*fr)+vec3(1.,.86,.95)*(fw*.35+wf*.5))*(1.-uN*.45)*mix(1.,mix(.38,1.,smoothstep(8.,60.,length(vV))),uN),fogC(),fk*.55),a*(1.-fk*.7));}`});
 const bgm=new T.ShaderMaterial({uniforms:fogU(UNI),fog:true,transparent:true,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide,vertexShader:BVS,
  fragmentShader:`uniform float uT,uN,uW;varying vec3 vN,vV;varying float vD,vY;${FOGP}void main(){float fr=pow(max(1.-abs(dot(normalize(vN),normalize(vV))),0.),2.2);
   vec3 c=mix(vec3(.6,.35,1.),vec3(1.,.45,.75),vD);float fw=pow(.5+.5*sin(vD*36.-uT*2.4),10.),wf=exp(-pow((vD-uW)*8.,2.));gl_FragColor=vec4(c*(fr*.22+fw*.1+wf*.16)*uN*mix(.38,1.,smoothstep(8.,60.,length(vV)))*(1.-fogK()*.85),1.);}`});
 const m1=new T.Mesh(bg,bm),m2=new T.Mesh(bg,bgm);m1.renderOrder=6;m2.renderOrder=7;m1.userData.rh=m2.userData.rh=1;/* v169: 水面には下の「花の房のかたまりと幹」が映るので、枝は映り込みで描かない。花の点が省かれて、裸の枝だけが映っていた */g.add(m1,m2);
 // 花: 枝先のまわりに5枚花びらの点を房にして置く
 const NB=MOB?4200:7600,BP=[],BR=[],BD=[],BC=[];const pool=[];for(const s of SEG)if(s.d>=2)pool.push([s,(s.d===2?1.5:Math.min(s.d-2,3)*Math.min(s.d-2,3))*s.len]);
 let tw=0;for(const q of pool)tw+=q[1];
 while(BP.length<NB*3){let r=rn()*tw,s=pool[0][0];for(const q of pool){r-=q[1];if(r<=0){s=q[0];break}}
  const t=Math.pow(rn(),.6),k=Math.min(s.pts.length-1,Math.floor(t*(s.pts.length-1))),b=s.pts[k],rr=(s.d>=5?7:s.d===4?6.5:s.d===3?6:11)*(.25+.75*Math.cbrt(rn()));
  const u=rn()*2-1,a=rn()*PI*2,sq=Math.sqrt(1-u*u),x=b.x+Math.cos(a)*sq*rr,y=b.y+u*rr*1.05+2.5,z=b.z+Math.sin(a)*sq*rr;if(y<34)continue;
  BP.push(x,y,z);BR.push(rn());BD.push((s.dist+s.len*t)/maxD);BC.push(Math.pow(rn(),.8))}
 const fb=new T.BufferGeometry();fb.setAttribute('position',new T.Float32BufferAttribute(BP,3));fb.setAttribute('aR',new T.Float32BufferAttribute(BR,1));fb.setAttribute('aD',new T.Float32BufferAttribute(BD,1));fb.setAttribute('aC',new T.Float32BufferAttribute(BC,1));
 const FL=`float sh(vec2 c,float rot){float r=length(c)*2.,an=atan(c.y,c.x)+rot,pe=.6+.4*pow(abs(cos(an*2.5)),.6);return smoothstep(pe,pe-.16,r);}`;
 const fm=new T.ShaderMaterial({uniforms:fogU(UNI),fog:true,transparent:true,depthWrite:false,
  vertexShader:`uniform float uT,uW,uPx,uN;attribute float aR,aD,aC;varying vec3 vC;varying float vA,vR;${FOGV}void main(){vec3 p=position;${SW}p.y+=sin(uT*.8+aR*6.)*.5;
   float wf=exp(-pow((aD-uW)*7.,2.));vec4 mv=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*mv;
   gl_PointSize=clamp((3.6+2.4*aR)*(1.+.25*wf)*.1*projectionMatrix[1][1]*uPx*.5/max(-mv.z,1.),1.,18.);
   vC=aC<.12?vec3(1.,.93,.96):mix(vec3(1.,.76,.87),vec3(.98,.42,.66),aC);float sp=step(.975,aR)*(.5+.5*sin(uT*3.+aR*90.));vC=mix(vC,vec3(1.,.92,.97),wf*.5)*(mix(1.,.5,uN)+wf*mix(.25,.12,uN)+sp*uN*.9)*mix(1.,mix(.62,1.,smoothstep(8.,60.,-mv.z)),uN);
   vA=(.75+.25*sin(uT*2.+aR*40.))*(1.+wf*.25);vR=aR*6.2832;${FOGVS}}`,
  fragmentShader:`uniform float uN;varying vec3 vC;varying float vA,vR;${FL}${FOGP}void main(){vec2 c=gl_PointCoord-.5;float s=sh(c,vR);if(s<.02)discard;float r=length(c)*2.,fk=fogK();
   gl_FragColor=vec4(mix(vC*mix(.78,1.,smoothstep(0.,.35,r)),fogC(),fk*.5),clamp(s*vA*mix(.6,.55,uN)*(1.-fk*.7),0.,1.));}`});
 const fp=new T.Points(fb,fm);fp.renderOrder=8;g.add(fp);
 // 夜: 花の房のまわりの淡い光
 {const GP=[];for(const s of SEG)if(s.d===5){const b=s.pts[s.pts.length-1];GP.push(b.x,b.y+3,b.z)}
  const gb=new T.BufferGeometry();gb.setAttribute('position',new T.Float32BufferAttribute(GP,3));
  const gp=new T.Points(gb,new T.ShaderMaterial({uniforms:{...UNI,uS:{value:dotTex}},transparent:true,depthWrite:false,blending:T.AdditiveBlending,
   vertexShader:`uniform float uPx;varying float vNr;void main(){vec4 mv=modelViewMatrix*vec4(position,1.);vNr=mix(.15,1.,smoothstep(8.,60.,-mv.z));/* v187: 船で近くを通ると光が重なって白く飛んでいた */gl_Position=projectionMatrix*mv;gl_PointSize=clamp(4.*projectionMatrix[1][1]*uPx*.5/max(-mv.z,1.),2.,90.);}`,
   fragmentShader:'uniform sampler2D uS;uniform float uN,uB;varying float vNr;void main(){float a=texture2D(uS,gl_PointCoord).a*uN*(.22+.25*uB)*vNr;gl_FragColor=vec4(vec3(1.,.45,.72)*a,1.);}'}));
  gp.renderOrder=5}
 // 舞う花びら: 花の位置から浜のほうへ流れて落ちる(くるくる回り、裏返る)
 const PET=`varying vec3 vC;varying float vA,vR,vF;void main(){vec2 c=gl_PointCoord-.5;float cs=cos(vR),sn=sin(vR);c=vec2(c.x*cs-c.y*sn,c.x*sn+c.y*cs);c.x/=max(vF,.25);
   float e=dot(c/vec2(.2,.42),c/vec2(.2,.42));if(e>1.||(c.y>.3&&abs(c.x)<.05))discard;gl_FragColor=vec4(vC*mix(1.,.85,c.y+.5),vA*(1.-e*e*.5));}`;
 {const N=MOB?700:1300,SP=[],K=[],R=[];for(let i=0;i<N;i++){const j=Math.floor(rn()*(BP.length/3))*3;SP.push(BP[j],BP[j+1],BP[j+2]);K.push(rn());R.push(rn())}
  const pb=new T.BufferGeometry();pb.setAttribute('position',new T.Float32BufferAttribute(SP,3));pb.setAttribute('aK',new T.Float32BufferAttribute(K,1));pb.setAttribute('aR',new T.Float32BufferAttribute(R,1));
  const pm=new T.ShaderMaterial({uniforms:{...UNI,uWd:{value:new T.Vector2(SKW.x,SKW.z)}},transparent:true,depthWrite:false,
   vertexShader:`uniform float uT,uPx,uN,uB;uniform vec2 uWd;attribute float aK,aR;varying vec3 vC;varying float vA,vR,vF;void main(){float L=17.+7.*aR,lf=fract(uT/L+aK);vec3 p=position;
    float y=p.y-(p.y-1.)*(lf*.62+lf*lf*.38);vec2 d=uWd*lf*(80.+60.*aR)+vec2(sin(uT*1.3+aR*20.),cos(uT*1.1+aR*13.))*5.*lf;p.xz+=d;p.y=y+sin(uT*2.+aR*30.)*1.2*(1.-lf);
    vec4 mv=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*mv;gl_PointSize=clamp(3.4*.1*projectionMatrix[1][1]*uPx*.5/max(-mv.z,1.),1.,18.);
    vA=smoothstep(0.,.05,lf)*(1.-smoothstep(.88,1.,lf))*(.45+.45*uB)*mix(.75,.7,uN);vR=uT*(1.2+2.*aR)+aR*20.;vF=abs(cos(uT*(.9+aR)+aR*7.));vC=mix(vec3(1.,.55,.76),vec3(1.,.84,.92),aR)*(1.-uN*.42);}`,
   fragmentShader:PET});
  const pp=new T.Points(pb,pm);pp.frustumCulled=false;pp.renderOrder=9;g.add(pp)}
 // 花いかだ: 水面に落ちた花びらが浜のほうへゆっくり流れ、薄れて消える
 {const N=MOB?450:900,SP=[],K=[],R=[];for(let i=0;i<N;i++){const ln=Math.floor(rn()*6),off=(ln-2.5)*22+rb(-5,5)*(1+rn()),al=rb(-20,20);SP.push(SKW.x*al-SKW.z*off,.6,SKW.z*al+SKW.x*off);K.push(rn());R.push(rn())}
  const rb2=new T.BufferGeometry();rb2.setAttribute('position',new T.Float32BufferAttribute(SP,3));rb2.setAttribute('aK',new T.Float32BufferAttribute(K,1));rb2.setAttribute('aR',new T.Float32BufferAttribute(R,1));
  const rm=new T.ShaderMaterial({uniforms:{...UNI,uWd:{value:new T.Vector2(SKW.x,SKW.z)}},transparent:true,depthWrite:false,
   vertexShader:`uniform float uT,uPx,uN;uniform vec2 uWd;attribute float aK,aR;varying vec3 vC;varying float vA,vR,vF;void main(){float lf=fract(uT/150.+aK);vec3 p=position;
    p.xz+=uWd*(25.+lf*230.)+vec2(-uWd.y,uWd.x)*(sin(lf*5.+aK*3.)*6.+(aR-.5)*lf*14.);p.y+=sin(uT*1.4+aR*20.)*.25;
    vec4 mv=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*mv;gl_PointSize=clamp(2.8*.1*projectionMatrix[1][1]*uPx*.5/max(-mv.z,1.),1.,14.);
    vA=smoothstep(0.,.08,lf)*(1.-smoothstep(.7,1.,lf))*mix(.55,.8,uN);vR=aR*30.+uT*.1;vF=.35+.65*aR;vC=mix(vec3(1.,.6,.8),vec3(1.,.88,.94),aR)*(1.-uN*.45);}`,
   fragmentShader:PET});
  const rp=new T.Points(rb2,rm);rp.frustumCulled=false;rp.renderOrder=4;g.add(rp)}
 // 水面の映り込み: 水面の点から見た反射の向きに、花の房のかたまり(だ円体)と幹があるかを調べて色をのせる。波で向きをゆらし、筋に切れる
 const RF={uC:{value:V()},uE:{value:V()},uR:{value:V()},uTr:{value:40}};
 {let mn=V(1e9,1e9,1e9),mx=V(-1e9,-1e9,-1e9);for(let i=0;i<BP.length;i+=3){mn.min(V(BP[i],BP[i+1],BP[i+2]));mx.max(V(BP[i],BP[i+1],BP[i+2]))}
  RF.uE.value.copy(mn).add(mx).multiplyScalar(.5);RF.uR.value.copy(mx).sub(mn).multiplyScalar(.45);RF.uTr.value=mn.y+6}
 {const fm2=new T.ShaderMaterial({uniforms:{...UNI,...RF},transparent:true,depthWrite:false,
   vertexShader:'varying vec3 vP;void main(){vP=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
   fragmentShader:`uniform float uT,uN,uTr;uniform vec3 uC,uE,uR;varying vec3 vP;void main(){vec3 P=vP,d=normalize(P-uC);d.y=-d.y;
    float w1=sin(P.x*.09+uT*1.3)+sin(P.z*.13-uT*1.1)+sin((P.x+P.z)*.21+uT*1.7)*.5;d.xz+=vec2(w1*.02,cos(P.z*.08+uT*.9)*.02);d=normalize(d);
    vec3 o=(P-uE)/uR,v=d/uR;float A=dot(v,v),B=dot(o,v),C=dot(o,o)-1.,D=B*B-A*C,can=0.;vec3 H=P;
    if(D>0.){float sq=sqrt(D),t0=(-B-sq)/A,t1=(-B+sq)/A;if(t1>0.){t0=max(t0,0.);can=smoothstep(0.,1.3,(t1-t0)*sqrt(A));H=P+d*(t0+t1)*.5;}}
    float n=.55+.45*sin(H.x*.13+sin(H.y*.11)*2.)*sin(H.z*.12+H.y*.07);
    vec2 dv=d.xz;float tq=-dot(P.xz,dv)/max(dot(dv,dv),1e-5),ds=length(P.xz+dv*tq),yh=P.y+d.y*tq,tr=(tq>0.&&yh<uTr)?smoothstep(7.,2.5,ds):0.;
    float br=.6+.4*sin(P.z*.35+w1*2.+uT*.6)*sin(P.x*.31-uT*.5),fd=smoothstep(235.,110.,length(P.xz));
    vec3 col=vec3(1.,.58,.78)*can*n+vec3(.7,.42,.88)*tr;float a=clamp((can*n*.55+tr*.35)*br*fd,0.,1.)*mix(.3,.36,uN);
    gl_FragColor=vec4(col*(1.-uN*.45),a);}`});
  const rf=new T.Mesh(new T.CircleGeometry(235,72).rotateX(-PI/2).translate(0,.42,0),fm2);rf.renderOrder=2;g.add(rf)}
 // 映写の台: 海に浮かぶ丸い台と、根元の光の輪、水面に広がる光の波紋
 g.add(new T.Mesh(mergeC([[new T.CylinderGeometry(15,16,2.4,40).translate(0,.4,0),'#e8ecef'],[new T.CylinderGeometry(12.5,12.5,.4,40).translate(0,1.75,0),'#3a3f46']]),new T.MeshStandardMaterial({vertexColors:true,roughness:.35,metalness:.35})));
 g.add(new T.Mesh(new T.RingGeometry(10.5,12,48).rotateX(-PI/2).translate(0,2,0),glow(0xff8cc0,.35)));
 {const rm=new T.ShaderMaterial({uniforms:UNI,transparent:true,depthWrite:false,
   vertexShader:'varying vec2 vP;void main(){vP=position.xz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
   fragmentShader:'uniform float uT,uN;varying vec2 vP;void main(){float r=length(vP);float w=pow(.5+.5*sin(r*.16-uT*1.2),14.);float a=w*smoothstep(130.,25.,r)*smoothstep(14.,22.,r)*mix(.14,.18,uN);gl_FragColor=vec4(mix(vec3(1.,.45,.72),vec3(.8,.55,1.),smoothstep(20.,120.,r))*(1.-uN*.4),a);}'});
  const rd=new T.Mesh(new T.CircleGeometry(130,64).rotateX(-PI/2).translate(0,.45,0),rm);rd.renderOrder=3;g.add(rd)}
 sakura.tick=t=>{uPx.value=FUT.R.domElement.height||800;RF.uC.value.copy(cam.position);g.worldToLocal(RF.uC.value);const ph=(t%40)/40;uW.value=ph*1.5-.15;uB.value=Math.exp(-Math.pow((ph-.78)*4,2))};

})();

// v107: 水上タクシーの駅(②・想像)。日の出ふ頭と竹芝ふ頭の沖の海に浮かぶ丸い桟橋と、電動の水中翼船の水上タクシー。
// 船はスウェーデンで2023年から走る電動の水中翼船(全長約12m・30人乗り・約25ノット)を参考にした大きさと動き。
// 桟橋のそばはゆっくり船体を水につけて走り、沖では翼で船体を水面から持ち上げて静かに速く走る(引き波が小さい)。
// 行き先は日の出・竹芝・晴海・お台場(レインボーブリッジの下をくぐる)。道すじは上から見た地図で水の上だけを通るように引いた(推定)
const WTS={x:-1140,z:-2215};
const wtaxi=item({p:2,y:2040,name:'水上タクシーの駅',fact:'日の出ふ頭と竹芝ふ頭の沖に浮かぶ、水上タクシーの丸い駅(想像)。屋根は太陽光パネルで、船は止まっている間に充電する。船は電動の水中翼船で、全長約12m・30人乗り(スウェーデンで2023年から走る船を参考)。桟橋のそばは船体を水につけてゆっくり、沖に出ると水の中の翼で船体を持ち上げ、時速約45kmで静かに走る。浮いて走るので引き波が小さく、揺れも少ない。行き先は日の出・竹芝・晴海と、レインボーブリッジの下をくぐってお台場まで',
 lab:V(WTS.x,40,WTS.z),view:vw(WTS.x,4,WTS.z-60,260,95,330)});
(()=>{const g=new T.Group();wtaxi.g.add(g);
 const R=[[[-1140,-2215],[-1428,-2051],[-1500,-2010]],[[-1140,-2215],[-1246,-2398],[-1290,-2478]],[[-1140,-2215],[-866,-2274],[-690,-2293]],
  [[-1140,-2215],[-848,-1826],[-560,-1380],[-478,-1090],[-530,-800],[-600,-560],[-582,-410],[-500,-312],[-400,-238],[-322,-150],[-284,-50],[-264,14],[-247.5,49.4]]];/* v165: お台場行きは、前は最後に台場公園の松林の陸を突き抜けていた。橋の下→第三台場の南を回る→今ある水上バスの桟橋の先、と海だけを通る道に */
 // 駅: 浮かぶ丸い台、木の床、ガラスの待合室、太陽光の屋根、細い柱、船が着く指
 const st=new T.Group();st.position.set(WTS.x,0,WTS.z);g.add(st);foamRing(st,0,0,33.2,1.8,1);
 const dir=R.map(r=>Math.atan2(r[1][1]-r[0][1],r[1][0]-r[0][0]));
 const parts=[[new T.CylinderGeometry(32,33,2.2,56).translate(0,-.2,0),'#d9dde0'],[new T.CylinderGeometry(31.4,31.4,.3,56,1,false).translate(0,1.05,0),'#9a7a58'],
  [new T.CylinderGeometry(12.5,12.5,.35,40).translate(0,1.1,0),'#c9ced2'],[new T.CylinderGeometry(26.5,27.5,.7,56).translate(0,8.2,0),'#22384a'],
  [new T.TorusGeometry(27.2,.45,6,64).rotateX(PI/2).translate(0,8.2,0),'#f2f4f5'],[new T.CylinderGeometry(4,4,1.2,24).translate(0,8.9,0),'#f2f4f5']];
 for(let i=0;i<10;i++){const a=i/10*PI*2+.3;parts.push([new T.CylinderGeometry(.32,.38,7.1,8).translate(Math.cos(a)*22,4.7,Math.sin(a)*22),'#eef0f1'])}
 dir.forEach((a,i)=>{const fg=new T.BoxGeometry(16,1.3,3.4).translate(39,.15,0).rotateY(-a);parts.push([fg,'#d3d7da']);
  const dk=new T.BoxGeometry(15.6,.2,3).translate(39,.88,0).rotateY(-a);parts.push([dk,'#977756']);
  for(const s of[-1,1]){const cp=new T.CylinderGeometry(.35,.35,1.4,8).translate(44,1.6,s*1.3).rotateY(-a);parts.push([cp,'#3c4650'])}});
 // 屋根の太陽光パネルの継ぎ目(上から見たときの細い線)
 for(let i=0;i<24;i++){const a=i/24*PI*2;parts.push([new T.BoxGeometry(14,.08,.18).translate(19.5,8.58,0).rotateY(a),'#5d7387'])}
 const sm=new T.Mesh(mergeC(parts),new T.MeshStandardMaterial({vertexColors:true,roughness:.55,metalness:.2}));sm.castShadow=true;sm.receiveShadow=true;st.add(sm);
 const hall=new T.Mesh(new T.CylinderGeometry(11,11,4.6,40,1,true).translate(0,3.6,0),new T.MeshStandardMaterial({color:C('#2c4a58'),roughness:.08,metalness:.6,transparent:true,opacity:.82,side:T.DoubleSide}));st.add(hall);
 // 夜: 待合室の暖かい明かり、屋根の縁の細い光、床の足もと灯
 {const hl=new T.Mesh(new T.CylinderGeometry(10.8,10.8,4,40,1,true).translate(0,3.5,0),glow(0xffcf9a,0));hl.material.side=T.DoubleSide;st.add(hl);NIGHT.push([hl,.3]);
  const rl=new T.Mesh(new T.TorusGeometry(27.2,.55,6,64).rotateX(PI/2).translate(0,7.75,0),glow(0x9fe6ff,0));st.add(rl);NIGHT.push([rl,.35]);
  const fl=new T.Mesh(new T.TorusGeometry(31.6,.25,4,64).rotateX(PI/2).translate(0,1.3,0),glow(0xffe2b8,0));st.add(fl);NIGHT.push([fl,.4])}
 // 水上タクシー(電動の水中翼船): 白い船体、黒いガラスの客室、水色の帯、船尾の翼の支柱
 const hullG=(()=>{const b=new T.BoxGeometry(12,1.7,3.6,24,4,6),p=b.attributes.position;
  for(let i=0;i<p.count;i++){let x=p.getX(i),y=p.getY(i),z=p.getZ(i);const u=(x+6)/12,yy=(y+.85)/1.7;
   let w=u>.6?Math.sqrt(Math.max(1-(u-.6)/.4,0)):1;w=Math.max(w,.04);w*=.55+.45*Math.min(yy*1.6,1);
   const lift=u>.7?(u-.7)*2.2*(1-yy):0;p.setXYZ(i,x,y+.85+lift,z*w)}b.computeVertexNormals();return b})();
 const cabG=(()=>{const b=new T.BoxGeometry(6.4,1.5,3,12,3,4),p=b.attributes.position;
  for(let i=0;i<p.count;i++){let x=p.getX(i),y=p.getY(i),z=p.getZ(i);const top=y>0,u=(x+3.2)/6.4;if(top){z*=.82;x-=u*1.1-.2}z*=u>.75?1-(u-.75)*1.3:1;p.setXYZ(i,x,y,z)}b.computeVertexNormals();return b.translate(.4,2.45,0)})();
 const boatG=mergeC([[hullG,'#f4f6f7'],[new T.BoxGeometry(9.5,.22,3.66).translate(-.6,1.15,0),'#3bb8d8'],[cabG,'#16242e'],
  [new T.BoxGeometry(.3,2.2,.3).translate(-4.6,-.9,0),'#2b333a'],[new T.BoxGeometry(.25,2,.25).translate(2.6,-.8,-1.2),'#2b333a'],[new T.BoxGeometry(.25,2,.25).translate(2.6,-.8,1.2),'#2b333a']]);
 const bm=new T.MeshStandardMaterial({vertexColors:true,roughness:.3,metalness:.25});
 // 引き波: 船の後ろのV字(ゆっくりの時は広く白く、浮いて走る時は細く短い)
 const wkM=new T.ShaderMaterial({uniforms:{uT:U.time,uN:U.night},transparent:true,depthWrite:false,
  vertexShader:'attribute float aS;varying vec2 vU;varying float vS;void main(){vU=uv;vS=aS;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:`uniform float uT,uN;varying vec2 vU;varying float vS;void main(){float x=vU.x,y=abs(vU.y-.5)*2.;float v=abs(y-x*.9);
   float arm=smoothstep(.12,0.,v)*(1.-x),core=smoothstep(.25,0.,y)*smoothstep(.5,0.,x),n=.6+.4*sin(x*40.-uT*6.+y*9.);
   float a=(arm*.55+core*.6)*n*smoothstep(0.,.04,x)*vS;gl_FragColor=vec4(vec3(.93,.96,.97)*(1.-uN*.55),a*.75);}`});
 const BT=[];
 const mk=(ri,ph)=>{const pts=R[ri].map(([x,z])=>V(x,0,z)),a0=dir[ri];pts[0]=V(WTS.x+Math.cos(a0)*54.5,0,WTS.z+Math.sin(a0)*54.5);/* v165: 47m→54.5m。船の後ろ半分が桟橋に重なっていた */
  const cv=new T.CatmullRomCurve3(pts,false,'centripetal'),L=cv.getLength();
  const b=new T.Group(),hm=new T.Mesh(boatG,bm);hm.castShadow=true;b.add(hm);
  const wg=new T.PlaneGeometry(1,1).rotateX(-PI/2).translate(.5,0,0),as=new Float32Array(4).fill(1);wg.setAttribute('aS',new T.BufferAttribute(as,1));
  const wk=new T.Mesh(wg,wkM);wk.renderOrder=3;
  const ws=new T.Group();ws.rotation.y=PI;ws.position.set(-5.5,.15,0);ws.add(wk);b.add(ws);
  // 夜: 航海灯(左赤・右緑・後ろ白)と客室の明かり
  const nl=new T.Mesh(mergeC([[new T.BoxGeometry(.3,.3,.3).translate(2.2,1.9,-1.75),'#ff3a2a'],[new T.BoxGeometry(.3,.3,.3).translate(2.2,1.9,1.75),'#2aff70'],[new T.BoxGeometry(.3,.3,.3).translate(-5.8,1.6,0),'#ffffff'],
   [new T.BoxGeometry(5.6,.7,3.06).translate(.3,2.5,0),'#ffd9a8']]),new T.MeshBasicMaterial({vertexColors:true,transparent:true,opacity:0,blending:T.AdditiveBlending,depthWrite:false}));b.add(nl);NIGHT.push([nl,.55]);
  g.add(b);BT.push({cv,L,b,hm,wk,ws,ph,ri,nl})};wtaxi.EXT=()=>mergeC([[hullG,'#f4f6f7'],[(()=>{const b=new T.BoxGeometry(11.7,.22,3.66,24,1,1),q=b.attributes.position;for(let i=0;i<q.count;i++){const u=(q.getX(i)+5.95)/12;q.setZ(i,q.getZ(i)*Math.max(.05,u>.6?Math.sqrt(Math.max(1-(u-.6)/.4,0)):1))}return b.translate(-.1,1.15,0)})(),'#3bb8d8'],[new T.BoxGeometry(.3,2.2,.3).translate(-4.6,-.9,0),'#2b333a'],[new T.BoxGeometry(.25,2,.25).translate(2.6,-.8,-1.2),'#2b333a'],[new T.BoxGeometry(.25,2,.25).translate(2.6,-.8,1.2),'#2b333a']]);// v165: 客室なしの船体(乗る船だけ、中の見える客室を載せる)

 mk(0,0);mk(1,.3);mk(2,.62);mk(3,.12);mk(3,.6);
 /* v148: 速さと傾きを本物の電動水中翼船に合わせた(Candela P-12)。
    前は桟橋そばの時速約11kmから時速45kmへ一瞬で切り替わり、曲がっても傾かなかった。
    ・加速: 本物は最高速まで約16秒(Candelaの発表)→ 加速・減速は毎秒約0.8m/秒ずつ、なめらかに
    ・浮く速さ: 約16ノット(時速約30km)で翼の力が船体を水から持ち上げる(Candelaの発表)。浮いた船体は水面から約70cm(Electrekの試乗記)
    ・曲がるとき: 水中翼船は飛行機のように内側へ傾いて曲がる。傾きは最大30度まで(Power & Motoryacht)。ここでは速さと道の曲がり具合から計算
    ・止まる時間: 本物は1回の乗り降りが2分以内。ここでは約45秒
    ・浮く前は船首が少し上がり(約2度)、浮いたら水平 */
 const VS=3,VF=12.5,SL=40,AC=.8,DW=45,DT=.1;
 const vUp=s=>{const s1=(VS*VS)/(2*AC);if(s<s1)return Math.sqrt(2*AC*Math.max(s,0));if(s<s1+SL)return VS;return Math.min(VF,Math.sqrt(VS*VS+2*AC*(s-s1-SL)))};
 const prof=L=>{const S=[0],Vv=[0];let s=0,v=0;while(s<L-.05&&S.length<4000){v=Math.max(.35,Math.min(vUp(s),vUp(L-s)));s=Math.min(L,s+v*DT);S.push(s);Vv.push(Math.min(vUp(s),vUp(L-s)))}S.push(L);Vv.push(0);return{S,Vv,M:(S.length-1)*DT}};
 for(const o of BT){const P=prof(o.L);o.S=P.S;o.Vv=P.Vv;o.M=P.M}
 const run=(o,tt)=>{const f=Math.min(tt/DT,o.S.length-1),i=Math.floor(f),j=Math.min(i+1,o.S.length-1),w=f-i;return[o.S[i]+(o.S[j]-o.S[i])*w,o.Vv[i]+(o.Vv[j]-o.Vv[i])*w]};
 const tg=V(),ps=V(),t2=V();
 for(const o of BT)o.b.rotation.order='YXZ';
 wtaxi.BT=BT;wtaxi.DW=DW;wtaxi.tick=t=>{for(const o of BT){const M=o.M,CY=2*(M+DW);let q=(t+(o.x||0)+o.ph*CY)%CY,s,v,back=false;
   if(q<DW){s=0;v=0}else if(q<DW+M){[s,v]=run(o,q-DW)}else if(q<2*DW+M){s=o.L;v=0;back=true}else{[s,v]=run(o,q-2*DW-M);s=o.L-s;back=true}
   const u=Math.min(Math.max(s/o.L,0),1);o.cv.getPointAt(u,ps);o.cv.getTangentAt(u,tg);if(back&&v>0)tg.negate();else if(v===0&&q>=DW+M)tg.negate();
   /* 曲がり具合: 6m先の向きとの差から(内側へ傾く角度 = 速さの2乗×曲がり具合÷重力、最大30度) */
   let roll=0;if(v>0){const du=6/o.L,u2=back?Math.max(u-du,0):Math.min(u+du,1);o.cv.getTangentAt(u2,t2);if(back)t2.negate();
    const cr=(tg.x*t2.z-tg.z*t2.x)/6;roll=Math.max(-.52,Math.min(.52,Math.atan(v*v*cr/9.8)))}
   const lift=Math.min(Math.max((v-7.2)/2,0),1),ls=lift*lift*(3-2*lift);o.rl=(o.rl||0)+(roll*ls-(o.rl||0))*.08;
   o.wt=DW-(q<DW?q:q-DW-M);o.v=v;o.s=s;o.ls=ls;o.st=q<DW?0:q<DW+M?1:q<2*DW+M?2:3;o.b.position.set(ps.x-tg.z*7*ls,-.75+1.45*ls+Math.sin(t*1.3+o.ph*9)*.06*(1-ls),ps.z+tg.x*7*ls);/* v165: 沖では右側に寄って走る(お台場行きと戻りの船が、同じ線の上で重なっていた) */
   /* v165: 着いたあと、その場でゆっくり向きを変える(前は着いた瞬間に180度反転していた) */const qd=q<DW?q:v===0&&q>=DW+M&&q<2*DW+M?q-DW-M:-1,qk=qd<0?1:Math.min(Math.max((qd-3)/11,0),1),tn=qk*qk*(3-2*qk);o.tn=tn;
   o.b.rotation.set(o.rl,-Math.atan2(tg.z,tg.x)+PI*(1-tn),(1-ls)*Math.sin(t*1.1+o.ph*5)*.012);
   o.hm.rotation.z=v>0?.035*Math.min(v/VS,1)*(1-ls):0;
   const wl=v<=0?0:(ls>.5?10+8*ls:12+v*6),ww=v<=0?0:(ls>.5?3:4+v*1.4);o.ws.scale.set(Math.max(wl,.01),1,Math.max(ww,.01));o.ws.position.y=.15-(-.75+1.45*ls);o.ws.visible=v>0}};
})();
/* v135: 水上タクシーの駅のまわりのユリカモメ(東京都の鳥、冬に東京湾へ来る)。全長約40cm・白い体に赤いくちばし(サントリーの愛鳥活動 野鳥図鑑)、背と翼は淡い灰色で翼の先が黒い(キヤノン バードブランチの写真)。
   翼を広げて約90cm(推定)。半分は駅のまわりをゆっくり旋回(時速約30km、推定)し、曲がるときは内側へ傾く。残りは水面に浮かんで波にゆれる。全部で1回の描きにまとめる */
(()=>{const gr=(s=>()=>(s=s*16807%2147483647)/2147483647)(40417),grr=(a,b)=>a+(b-a)*gr();const NF=MOB?14:22,NS=MOB?8:14,N=NF+NS;
 const W=(x0,x1,c0,c1)=>{const gg=new T.BufferGeometry();gg.setAttribute('position',new T.Float32BufferAttribute([x0,0,.06,x1,0,-.02,x0,0,-.1],3));gg.computeVertexNormals();return[gg,c0]};
 const P=[[new T.SphereGeometry(1,8,6).scale(.055,.05,.2),'#f4f6f7'],[new T.SphereGeometry(.045,8,6).translate(0,.035,.18),'#f6f7f8'],[new T.ConeGeometry(.012,.05,5).rotateX(PI/2).translate(0,.03,.245),'#c8342c'],
  [new T.ConeGeometry(.03,.09,4).rotateX(-PI/2).scale(1.4,.35,1).translate(0,.005,-.22),'#e8ebed'],[new T.SphereGeometry(.012,5,4).translate(.03,.05,.19),'#3a3d40'],[new T.SphereGeometry(.012,5,4).translate(-.03,.05,.19),'#3a3d40']];
 for(const sg of[1,-1]){P.push(W(sg*.04,sg*.32,'#c9d0d6'),W(sg*.3,sg*.46,'#2a2d31'))}
 const geo=mergeC(P.map(([gg,c])=>{const q=gg.index?gg.toNonIndexed():gg;q.deleteAttribute('uv');return[q,c]}));
 const aF=new Float32Array(N);for(let i=0;i<NF;i++)aF[i]=1;geo.setAttribute('aF',new T.InstancedBufferAttribute(aF,1));
 const mt=new T.MeshStandardMaterial({vertexColors:true,roughness:.75,side:T.DoubleSide});mt.customProgramCacheKey=()=>'gull';
 mt.onBeforeCompile=sh=>{sh.uniforms.uTime=U.time;sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nattribute float aF;uniform float uTime;')
  .replace('#include <begin_vertex>',`#include <begin_vertex>
  {float ph=float(gl_InstanceID)*1.7;float gl=smoothstep(-.2,.4,sin(uTime*.35+ph*1.7));
   float ax=abs(position.x),w=max(ax-.045,0.);float fl=sin(uTime*16.+ph)*(1.-gl)+.18*gl;transformed.y+=aF*w*fl*.9-aF*w*w*.6;transformed.x*=1.-aF*.12*abs(fl)*step(.045,ax);}`)};
 const im=new T.InstancedMesh(geo,mt,N);im.frustumCulled=false;wtaxi.g.add(im);
 const GL=[];for(let i=0;i<N;i++){const fly=i<NF,r=fly?grr(25,110):grr(18,70),a=gr()*PI*2;GL.push({fly,r,a,h:fly?grr(6,32):0,w:(gr()<.5?1:-1)*(8.3/r)*grr(.85,1.15),ph:gr()*10,cx:WTS.x+grr(-30,30),cz:WTS.z+grr(-30,30),yaw:gr()*PI*2})}
 const o=new T.Object3D(),sc=1;
 const tk0=wtaxi.tick;wtaxi.tick=t=>{if(tk0)tk0(t);for(let i=0;i<N;i++){const b=GL[i];
   if(b.fly){const a=b.a+b.w*t,r=b.r*(1+.12*Math.sin(t*.07+b.ph));o.position.set(b.cx+Math.cos(a)*r,b.h+3*Math.sin(t*.23+b.ph),b.cz+Math.sin(a)*r);
    o.rotation.set(0,0,0);o.rotation.y=-a+(b.w>0?0:PI);const v=Math.abs(b.w)*r;o.rotateZ(Math.sign(b.w)*Math.min(.44,Math.atan(v*v/(9.8*r))));o.rotateX(-.05)}
   else{o.position.set(b.cx+Math.cos(b.a)*b.r+Math.sin(t*.03+b.ph)*2,.06+Math.sin(t*1.3+b.ph)*.05,b.cz+Math.sin(b.a)*b.r);o.rotation.set(Math.sin(t*1.1+b.ph)*.05,b.yaw+Math.sin(t*.05+b.ph)*.4,Math.sin(t*1.3+b.ph*2)*.06)}
   o.scale.setScalar(sc);o.updateMatrix();im.setMatrixAt(i,o.matrix)}im.instanceMatrix.needsUpdate=true}})();

// v107→v108: ドローンショーの台船(②・想像)。台場の島の西の海に浮かぶ大きな台船から、夜にドローンが空に絵を描く。v145で本物の大きさ・見え方に合わせて作り直し(下のドローンの所に出典)。
// お台場では東京アクアシンフォニーと組んだドローンショーが800〜1000機ほどで行われている(実在)。それを毎晩の定番にした想像。
// 昼は台船の上の充電台に並んで止まっている。夜は約2分半ごとに 離陸→光の幕→富士山と朝日→レインボーブリッジ→ユリカモメ→花火→着陸。
const DRB={x:-1211,z:24};
const drone=item({p:2,y:2040,name:'ドローンショーの台船',fact:'台場の島の西の海に浮かぶ、ドローンショー用の大きな台船(想像)。長さ約120mの甲板に充電台が並び、昼は約900機のドローンが止まって休んでいる。夜は約2分半ごとに飛び立ち、水面から約50〜230mの空に幅約240mの光の線で、富士山と朝日、レインボーブリッジ、羽ばたくユリカモメ、2回ひらく花火を描いて、また台船に戻る。光は海にも映る。お台場ではいまも東京アクアシンフォニーと組んだ800〜1000機ほどのドローンショーが行われていて、それを毎晩見られるようにした姿',
 lab:V(DRB.x,40,DRB.z),view:vw(DRB.x,130,DRB.z,620,-40,160)});
(()=>{const g=new T.Group();g.position.set(DRB.x,0,DRB.z);drone.g.add(g);
 // 見る人のいる台場(潮風公園のあたり)のほうを向く
 const n=(()=>{const x=-300-DRB.x,z=250-DRB.z,l=Math.hypot(x,z);return{x:x/l,z:z/l}})(),tx=n.z,tz=-n.x; // tは見る人から見て右向き
 g.rotation.y=-Math.atan2(tz,tx); // ローカルxが絵の横向き、ローカルzが見る人のほう
 // 台船(約120m×40m): 紺の船体、灰色の甲板、充電台の格子、端に操作室とアンテナ、手すり
 const parts=[[new T.BoxGeometry(120,3.6,40).translate(0,.5,0),'#2a3440'],[new T.BoxGeometry(119.4,.25,39.4).translate(0,2.4,0),'#7d848a'],
  [new T.BoxGeometry(6,4,9).translate(-55,4.5,0),'#e6e8ea'],[new T.BoxGeometry(5.4,1,9.1).translate(-55,5.2,0),'#1d2a33'],[new T.CylinderGeometry(.14,.18,11,6).translate(-56.5,11.5,2.5),'#c9ced2'],
  [new T.BoxGeometry(120.2,.6,.3).translate(0,1.9,20.1),'#e3c247'],[new T.BoxGeometry(120.2,.6,.3).translate(0,1.9,-20.1),'#e3c247']];
 for(let i=0;i<27;i++)parts.push([new T.BoxGeometry(.14,.04,37).translate(-50+i*4.2,2.55,0),'#4c555c']);
 for(let j=0;j<9;j++)parts.push([new T.BoxGeometry(110,.04,.14).translate(3,2.55,-17+j*4.25),'#4c555c']);
 for(let i=0;i<31;i++)for(const s of[-1,1])parts.push([new T.CylinderGeometry(.06,.06,1.1,4).translate(-59+i*3.93,3.1,s*19.8),'#c4c8cb']);
 parts.push([new T.BoxGeometry(120,.08,.08).translate(0,3.65,19.8),'#c4c8cb'],[new T.BoxGeometry(120,.08,.08).translate(0,3.65,-19.8),'#c4c8cb']);
 const bg=new T.Mesh(mergeC(parts),new T.MeshStandardMaterial({vertexColors:true,roughness:.7,metalness:.15}));bg.castShadow=true;bg.receiveShadow=true;g.add(bg);
 {const L=[[new T.SphereGeometry(.4,8,6).translate(-56.5,17.2,2.5),'#ff3020'],[new T.BoxGeometry(4,.5,.2).translate(-55,6,-4.55),'#ffd9a8']];
  for(const x of[-59.6,0,59.6])for(const s of[-1,1])L.push([new T.SphereGeometry(.25,6,4).translate(x,2.2,s*19.6),'#ffe6b0']);
  const nl=new T.Mesh(mergeC(L),new T.MeshBasicMaterial({vertexColors:true,transparent:true,opacity:0,blending:T.AdditiveBlending,depthWrite:false}));g.add(nl);NIGHT.push([nl,.55])}
 /* v145: ドローンショーを作り直し。本物の目安に合わせる:
    ・機数と大きさ: 1000機で高さ約200m・幅約200m、2Dの絵は奥行き15〜30m、絵(アニメーション)は10〜20個(event21のドローンショー運営ページの目安表)。高さは30〜120mあたりを飛ぶ例も(Intelの案内)。
      お台場の実際のショーは800〜1000機ほど。ここでは900機(iPhoneは600機)で、絵は幅約240m・水面から約50〜230mの高さ。
    ・見え方: 1機ずつが小さな光の粒で、まわりがにじむ(写真や映像でよく見る見え方)。遠いほど霞む。絵は線画のようにひと目で分かる形にして、海面に光が縦にゆれて映る。
    ・動き: 絵から絵へは全機がほぼ一斉にまっすぐ動き、移る間は少し暗い。ホバリング中のわずかな揺れだけ残す */
 const N=MOB?600:900,sp=Math.sqrt(104*34/N),cols=Math.floor(104/sp)+1,rows=Math.ceil(N/cols),R0=[],S=[[],[],[],[]],K=[[],[],[],[]],W=[],SD=[],FC=[];
 const CN=Math.ceil(Math.sqrt(N)),order=A=>{A.sort((a,b)=>a[0]-b[0]);const O=[];for(let i=0;i<A.length;i+=CN)O.push(...A.slice(i,i+CN).sort((a,b)=>a[1]-b[1]));return O};
 {const D=[];for(let i=0;i<N;i++){const c=i%cols,r=Math.floor(i/cols);D.push([-52+c*sp,-(rows-1)*sp/2+r*sp])}for(const[x,z]of order(D))R0.push(x,3.05,z)}
 let sd=7;const rn=()=>(sd=sd*16807%2147483647)/2147483647;
 const BASE=50;
 // 線の部品: p=点の列、c=色、w=羽の先からの近さ(カモメの羽ばたき用)、o=花火の中心
 const L=(p,c,o)=>({p,c,o}),arc=(cx,cy,r,a0,a1,n)=>{const P=[];for(let i=0;i<=n;i++){const a=a0+(a1-a0)*i/n;P.push([cx+Math.cos(a)*r,cy+Math.sin(a)*r])}return P},
  fn=(x0,x1,n,f)=>{const P=[];for(let i=0;i<=n;i++){const x=x0+(x1-x0)*i/n;P.push([x,f(x)])}return P};
 // 線の長さに合わせて、全部でちょうどN機になる間隔で並べる
 const lay=(st)=>{const Ls=st.map(s=>{let l=0;for(let i=1;i<s.p.length;i++)l+=Math.hypot(s.p[i][0]-s.p[i-1][0],s.p[i][1]-s.p[i-1][1]);return l});
  const cnt=g=>Ls.reduce((n,l)=>n+(l<g*.5?1:Math.floor((l-g*.5)/g)+1),0);let lo=.2,hi=40;for(let it=0;it<30;it++){const m=(lo+hi)/2;if(cnt(m)>=N)lo=m;else hi=m}const g=Math.max(lo,2.3);
  const A=[];st.forEach((s,k)=>{const l=Ls[k];if(l<g*.5){A.push([s.p[0][0],s.p[0][1],s]);return}let nx=g*.5,t0=0;for(let i=1;i<s.p.length;i++){const a=s.p[i-1],b=s.p[i],sl=Math.hypot(b[0]-a[0],b[1]-a[1]);
   while(nx<=t0+sl+1e-6&&sl>0){const u=(nx-t0)/sl;A.push([a[0]+(b[0]-a[0])*u,a[1]+(b[1]-a[1])*u,s]);nx+=g}t0+=sl}});
  let e=A.length-N;for(let j=0;e>0&&j<A.length;j+=Math.max(1,Math.floor(A.length/(e+1)))){A.splice(j,1);e--}A.length=Math.min(A.length,N);
  // 線に使わない機体は灯りを消して、絵の少し後ろに並んで待つ(本物のショーも、その絵で使わない機体は消灯して待機する)
  const m=N-A.length,cw=Math.ceil(Math.sqrt(m*2.2));for(let i=0;i<m;i++){const x=-105+210*((i%cw)+.5)/cw,y=40+120*(Math.floor(i/cw)+.5)/Math.ceil(m/cw);A.push([x,y,{c:[0,0,0],o:[x,y],dk:1}])}
  return order(A)};
 // 1) 富士山と朝日(線画)。山の輪郭、頂上のくぼみ、雪の線、朝日の輪、水平線とさざ波
 const fy=x=>{const a=Math.abs(x);return a<14?96+1.5*Math.sin(x*.7):8+88*Math.pow(Math.max(0,1-(a-14)/92),1.65)};
 const sx=y=>{let lo=14,hi=106;for(let i=0;i<30;i++){const m=(lo+hi)/2;if(fy(m)>y)lo=m;else hi=m}return lo};
 const Cm=[.55,.68,.95],Cs=[.92,.93,.95],Cu=[1,.55,.28],Cw=[.32,.5,.9];
 const P1=[L(fn(-106,106,90,fy),Cm),
  L(fn(-sx(66),sx(66),40,x=>{const k=Math.abs(x);return 66+Math.max(0,8*Math.cos(x*.42))*(1-k/40)}),Cs),L([[-sx(78),78],[sx(78),78]],Cs),L([[-sx(88),88],[sx(88),88]],Cs),
  L(arc(66,128,20,0,PI*2,40),Cu),L(arc(66,128,12,0,PI*2,28),[1,.62,.32]),L(arc(66,128,5,0,PI*2,14),[1,.72,.4]),
  L([[-118,2],[118,2]],Cw),L(fn(-96,-6,30,x=>-8+2*Math.sin(x*.16)),Cw),L(fn(10,100,30,x=>-14+2*Math.sin(x*.16+1)),Cw)];
 // 2) レインボーブリッジ(線画)。2本の主塔、主ケーブル、側径間、2段の橋げた、ハンガー、塔の上の赤い灯り
 const cab=x=>Math.abs(x)<=55?26+66*Math.pow(x/55,2):92-70*Math.pow((Math.abs(x)-55)/57,.75);
 const Cb=[.88,.9,.95],Cd=[1,.86,.66];
 const P2=[L(fn(-112,112,60,cab),Cb),L([[-118,22],[118,22]],Cd),L([[-118,16],[118,16]],Cd)];
 for(const s of[-1,1]){for(const d of[-4,4])P2.push(L([[s*55+d,0],[s*55+d,96]],Cb));for(const y of[38,62,90])P2.push(L([[s*55-4,y],[s*55+4,y]],Cb));P2.push(L(arc(s*55,99,1.2,0,PI*2,8),[1,.2,.12]))}
 for(let x=-44;x<=44;x+=11)P2.push(L([[x,22],[x,cab(x)]],[.7,.74,.82]));
 // 3) ユリカモメ(正面、羽を広げて羽ばたく)。白い体、羽の先は黒っぽく、くちばしと脚は赤
 const Cg=[.9,.91,.93],Ct=[.22,.22,.26],Cr=[1,.3,.2];
 const P3=[L(arc(0,80,1,0,PI*2,24).map(([x,y])=>[x*9,80+(y-80)*14]),Cg),L(arc(0,101,7,0,PI*2,20),Cg),L(arc(-2.6,102,.8,0,PI*2,5),Ct),L(arc(2.6,102,.8,0,PI*2,5),Ct),
  L([[-2,97],[0,92],[2,97]],Cr),L([[-3,66],[-3,58]],Cr),L([[3,66],[3,58]],Cr)];
 for(const s of[-1,1]){const up=fn(8,104,40,x=>90+22*Math.sin(Math.min(1,(x-8)/50)*PI*.5)-34*Math.pow(Math.max(0,(x-58)/46),1.5)),lo=fn(8,104,40,x=>84+10*Math.sin(Math.min(1,(x-8)/56)*PI*.5)-30*Math.pow(Math.max(0,(x-64)/40),1.3));
  const sp2=(P,c)=>P3.push(L(P.map(([x,y])=>[s*x,y]),c));sp2(up.filter(q=>q[0]<=86),Cg);sp2(up.filter(q=>q[0]>=84),Ct);sp2(lo.filter(q=>q[0]<=84),[.72,.76,.84]);sp2(lo.filter(q=>q[0]>=82),Ct);
  for(let k=0;k<3;k++)sp2(fn(28+k*16,38+k*16,4,x=>90+22*Math.sin(Math.min(1,(x-8)/50)*PI*.5)-6),[.7,.73,.8])}
 // 4) 花火: まん中の大きな金色の菊と桜色の芯、左右に青と紫の小さな花火。光の筋が中心から外へ
 const P4=[],burst=(cx,cy,n,r0,r1,c,a0=0)=>{for(let k=0;k<n;k++){const a=a0+k/n*PI*2;P4.push(L([[cx+Math.cos(a)*r0,cy+Math.sin(a)*r0],[cx+Math.cos(a)*r1,cy+Math.sin(a)*r1]],c,[cx,cy]))}};
 burst(0,112,30,14,62,[1,.76,.36]);burst(0,112,14,3,24,[1,.5,.66],.11);burst(-84,52,16,5,30,[.4,.82,.92]);burst(86,62,16,5,32,[.78,.5,.96],.1);
 const sets=[P1,P2,P3,P4].map(lay);
 for(let i=0;i<N;i++){SD.push(rn());
  for(let k=0;k<4;k++){const q=sets[k][i],s=q[2];S[k].push(q[0],BASE+q[1],s.dk?-30:k===3?(rn()-.5)*6:0);K[k].push(...s.c)}
  {const q=sets[2][i];W.push(Math.max(0,(Math.abs(q[0])-8)/96)*(Math.abs(q[0])>8&&q[1]>70?1:0))}
  {const o=sets[3][i][2].o;FC.push(o[0],BASE+o[1],0)}}
 const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(R0,3));
 S.forEach((a,k)=>geo.setAttribute('aS'+k,new T.Float32BufferAttribute(a,3)));K.forEach((a,k)=>geo.setAttribute('aK'+k,new T.Float32BufferAttribute(a,3)));
 geo.setAttribute('aW',new T.Float32BufferAttribute(W,1));geo.setAttribute('aD',new T.Float32BufferAttribute(SD,1));geo.setAttribute('aFC',new T.Float32BufferAttribute(FC,3));
 geo.boundingSphere=new T.Sphere(new T.Vector3(0,140,0),260);
 // 値の名前は uMx など(uF は霧あわせで書きかえられるので使わない)
 const uA={value:0},uB={value:0},uMx={value:0},uX={value:1},uL={value:0},uFd={value:1},uBn={value:0},uPx2={value:800};
 const VS=`uniform float uT,uA,uB,uMx,uX,uL,uFd,uBn,uPx;attribute vec3 aS0,aS1,aS2,aS3,aK0,aK1,aK2,aK3,aFC;attribute float aW,aD;varying vec3 vC;varying float vL;
#include <fog_pars_vertex>
   vec3 P(float i){if(i<.5)return position;if(i<1.5)return vec3(position.x*2.1,48.+(position.z+18.)*2.4,0.);if(i<2.5)return aS0;if(i<3.5)return aS1;
    if(i<4.5){vec3 p=aS2;float f=sin(uT*1.7);p.y+=f*20.*pow(aW,1.2);p.x*=1.-.05*abs(f)*aW;return p;}
    vec3 p=aFC+(aS3-aFC)*uX;p.y-=12.*uX*uX*uX;return p;}
   vec3 K(float i){if(i<1.5)return vec3(.9,.86,.78);if(i<2.5)return aK0;if(i<3.5)return aK1;if(i<4.5)return aK2;return mix(aK3,aK3.yzx,uBn);}
   void main(){float f=smoothstep(0.,1.,clamp(uMx*1.08-aD*.08,0.,1.));vec3 a=P(uA),b=P(uB),p=mix(a,b,f);float air=step(.5,max(uA,uB));
    p+=vec3(sin(uT*.4+aD*40.),sin(uT*.5+aD*23.),0.)*.12*air;
    vec4 wp=modelMatrix*vec4(p,1.);float dd;
#ifdef REFL
    float h=max(wp.y,.001),cy=max(cameraPosition.y,.001);vec3 M=vec3(wp.x,-h,wp.z);dd=distance(cameraPosition,M);wp.xyz=cameraPosition+(M-cameraPosition)*(cy/(cy+h));wp.y=.015;
    wp.x+=sin(uT*.6+wp.z*1.3)*.025;
#endif
    vec4 mv=viewMatrix*wp;gl_Position=projectionMatrix*mv;
#ifndef REFL
    dd=-mv.z;
#endif
    float px=.6*projectionMatrix[1][1]*uPx*.5/max(dd,.1);gl_PointSize=clamp(px,3.,26.);
    vC=mix(K(uA),K(uB),f);vL=uL*uFd*(1.-.28*sin(f*3.1416)*step(.5,min(uA,uB)))*clamp(px/3.,.35,1.);
#ifdef USE_FOG
    vFogDepth=dd;
#endif
   }`;
 const FS=`varying vec3 vC;varying float vL;
#include <fog_pars_fragment>
   void main(){vec2 q=gl_PointCoord-.5;
#ifdef REFL
    q.x*=2.4;q.y*=.7;
#endif
    float d=length(q)*2.,core=1.-smoothstep(.1,.28,d),a=(core+exp(-d*d*6.)*.5)*(1.-smoothstep(.75,1.,d));if(a<.01)discard;
    vec3 c=mix(vC,vec3(1.),core*.5)*a*vL;
#ifdef REFL
    c*=.3;
#endif
#ifdef USE_FOG
    c*=1.-(1.-exp(-fogDensity*fogDensity*vFogDepth*vFogDepth))*.8;
#endif
    gl_FragColor=vec4(c,1.);}`;
 const mk=refl=>new T.ShaderMaterial({uniforms:T.UniformsUtils.merge([T.UniformsLib.fog,{}]),defines:refl?{REFL:1}:{},fog:true,transparent:true,depthWrite:false,blending:T.AdditiveBlending,vertexShader:VS,fragmentShader:FS});
 const mats=[mk(0),mk(1)];for(const m of mats)Object.assign(m.uniforms,{uT:U.time,uA,uB,uMx,uX,uL,uFd,uBn,uPx:uPx2});
 const pts=new T.Points(geo,mats[0]);pts.frustumCulled=false;pts.renderOrder=4;g.add(pts);
 const rpts=new T.Points(geo,mats[1]);rpts.frustumCulled=false;rpts.renderOrder=3;g.add(rpts);
 // 時間割(150秒): 離陸して光の幕→富士山と朝日→レインボーブリッジ→ユリカモメ→花火(2回)→光の幕→着陸→甲板で休む
 const TL=[[0,0,1,12],[12,1,2,7],[40,2,3,7],[66,3,4,7],[94,4,5,6],[124,5,1,7],[132,1,0,12],[144,0,0,1]];
 drone.tick=t=>{uPx2.value=FUT.R.domElement.height||800;const nt=U.night.value;
  const on=nt>=.5;pts.visible=on;rpts.visible=on;if(!on){uA.value=0;uB.value=0;uMx.value=0;uL.value=0;return}
  const q=t%150;let s=TL[0];for(const e of TL)if(q>=e[0])s=e;
  uA.value=s[1];uB.value=s[2];uMx.value=Math.min(1,(q-s[0])/s[3]);
  // 花火: まん中に集まってから2回ひらく(ひらいて垂れながら暗くなり、また集まる。2回目は色が変わる)
  uX.value=1;uFd.value=1;
  if(s[2]===5){const b=q-94;if(b<6){uX.value=.04;uBn.value=0}else{const c=((b-6)%12)/12;uBn.value=b>=18?1:0;
    uX.value=c<.85?.04+.96*(1-Math.pow(1-Math.min(1,c/.28),3)):.04+.96*(1-sm((c-.85)/.15));uFd.value=c<.5?1:c<.85?1-.82*sm((c-.5)/.35):.18+.82*sm((c-.85)/.15)}}
  else if(s[1]===5)uX.value=.04;
  // 甲板で休んでいるときは灯りを弱く、離陸はゆっくり明るく
  const air=s[1]>0||s[2]>0;uL.value=sm((nt-.5)*4)*(air?(s[1]===0?Math.min(1,uMx.value*2):1)*.9:.22);
 };
})();

/* v137: ②の街なかを走る自動運転の小さな車(ロボタクシー、想像)。手本は前後の区別がない箱形の無人タクシー(全長3.63m・4人が向かい合わせ、motor1.comの記事)。幅と高さ約1.9mは推定。
   台場・青海〜有明の循環の道(①のバスと同じ、PLATEAUの道路の真ん中をたどる左側の車線)を、街なかの速さ(時速約30〜36km)で同じ向きに流れる。全部が同じ速さで加減速するので追突しない。
   白い車体と大きなガラス、四隅のセンサー、進む向きの端は白い灯りの帯、後ろの端は赤。夜はガラスの中がほんのり灯る。3回の描きにまとめる */
const rtaxi=item({p:2,y:2099,sub:1,name:'自動運転の車',fact:'想像'});
(()=>{const r=CB[1],N=MOB?22:40,L=3.63,W=1.9,H=1.9,Lh=L/2,RB=(w,h,d,rd)=>new RoundedBoxGeometry(w,h,d,2,rd);
 const bG=mergeC([[RB(W,.62,L,.18).translate(0,.62,0),'#eef0f1'],[RB(W+.01,.22,L+.01,.1).translate(0,1.88,0),'#eef0f1'],[RB(W-.08,.34,L-.1,.12).translate(0,.36,0),'#2c3135'],
  ...[[1,1],[1,-1],[-1,1],[-1,-1]].map(([a,b])=>[new T.CylinderGeometry(.36,.36,.24,16).rotateZ(PI/2).translate(a*(W/2-.13),.36,b*(Lh-.62)),'#15171a']),
  ...[[1,1],[1,-1],[-1,1],[-1,-1]].map(([a,b])=>[new T.CylinderGeometry(.21,.21,.25,12).rotateZ(PI/2).translate(a*(W/2-.12),.36,b*(Lh-.62)),'#a7adb3']),
  ...[[1,1],[1,-1],[-1,1],[-1,-1]].map(([a,b])=>[new T.CylinderGeometry(.09,.11,.26,10).translate(a*(W/2-.14),2.1,b*(Lh-.16)),'#2a2f33'])]);
 const body=new T.InstancedMesh(bG,new T.MeshStandardMaterial({vertexColors:true,roughness:.3,metalness:.05}),N);
 const gl=new T.InstancedMesh(RB(W-.05,.86,L-.06,.14).translate(0,1.36,0),new T.MeshStandardMaterial({color:C('#16212a'),roughness:.06,metalness:.6,emissive:C('#ffd9a8'),emissiveIntensity:0}),N);
 gl.material.onBeforeCompile=s=>{s.uniforms.uNight=U.night;s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nuniform float uNight;').replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\ntotalEmissiveRadiance=emissive*.16*uNight;')};gl.material.customProgramCacheKey=()=>'rtaxi';
 const lG=mergeC([[new T.PlaneGeometry(1.5,.07).translate(0,1.0,Lh+.012),'#f2f7ff'],[new T.PlaneGeometry(1.5,.07).rotateY(PI).translate(0,1.0,-Lh-.012),'#ff2e22'],
  ...[-1,1].map(a=>[new T.PlaneGeometry(.22,.07).rotateY(PI).translate(a*.72,.82,-Lh-.012),'#ff2e22'])]);
 const lt=new T.InstancedMesh(lG,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide}),N);
 /* v139: 夜は前の路面に、ライトの明るみ(長さ約8m) */const hp=new T.InstancedMesh(new T.PlaneGeometry(3.2,8).rotateX(-PI/2).translate(0,.12,Lh+4.3),glow(0xfff0d8,.35),N);hp.material.map=dotTex;NIGHT.push([hp,.35*.75]);
 const AL=[body,gl,lt,hp];for(const m of AL){m.frustumCulled=false;m.userData.rh=1;rtaxi.g.add(m)}body.castShadow=true;
 // 道の上の位置(1周の割合)。すき間は最低でも約30mあけて、ばらばらに並べる
 const lr=(s=>()=>(s=s*16807%2147483647)/2147483647)(77031),gp=[];let acc=0;for(let i=0;i<N;i++){const g=30+lr()*lr()*400;gp.push(g);acc+=g}
 const U0=[];let cu=0;for(const g of gp){U0.push(cu/acc);cu+=g}
 const ob=new T.Object3D();
 rtaxi.tick=t=>{const s=9*t+20*Math.sin(t*.05);for(let i=0;i<N;i++){const u=((s/r.len+U0[i])%1+1)%1;placeAlong(r.c,r.len,u,0,ob);for(const m of AL)m.setMatrixAt(i,ob.matrix)}for(const m of AL)m.instanceMatrix.needsUpdate=true}})();
/* v138: お台場海浜公園の入り江に錨を下ろす屋形船(今の東京湾の夜の名物が、未来も続く想像)。全長約20m(ウィキペディア「屋形船」: 全長20m前後・定員15〜100名)、幅約4.8mは推定。
   白い船体に紺の帯、木の枠の長い窓の部屋、平らな屋根に手すりのある屋上デッキ(乗合屋形船の「全船スカイデッキ付」の案内)、軒に赤い提灯の列(東京の観光公式サイト: 夜には提灯が灯る)。
   場所は航空写真で水面を確かめた入り江の中(位置は推定)。錨泊の船は風に向かってそろうので、向きはほぼ同じでゆっくり振れる。波でわずかに揺れる。3回の描きにまとめる */
const yakata=item({p:2,y:2099,sub:1,name:'屋形船',fact:'想像'});
(()=>{const P=[[-450,-150],[-380,-90],[-470,-40],[-400,20],[-320,-30],[-480,70]],N=P.length,HW=2.4;
 const sh=new T.Shape();/* 船首が+z(押し出しを上へ回すとyが-zになるので、形は船首を-yに描く) */sh.moveTo(-HW,10);sh.lineTo(HW,10);sh.lineTo(HW,-5);sh.quadraticCurveTo(HW,-9,0,-10.2);sh.quadraticCurveTo(-HW,-9,-HW,-5);sh.lineTo(-HW,10);
 const hull=(h,y,s)=>new T.ExtrudeGeometry(sh,{depth:h,bevelEnabled:false,curveSegments:6}).rotateX(-PI/2).scale(s,1,s).translate(0,y,0);
 const parts=[[hull(1.25,-.35,1),'#eef0ee'],[hull(.16,.12,1.012),'#203a5c'],[hull(.08,.9,1.006),'#c9cfd4'],
  [new T.BoxGeometry(4.3,.32,15.6).translate(0,1.06,-1.2),'#4a3426'],[new T.BoxGeometry(4.3,.38,15.6).translate(0,3.05,-1.2),'#4a3426'],
  [new T.BoxGeometry(4.7,.14,16.4).translate(0,3.3,-1.2),'#e9e6df'],[new T.BoxGeometry(4.36,.5,.3).translate(0,3.0,6.7),'#4a3426']];
 for(let z=-8.9;z<=6.6;z+=1.12)for(const s of[1,-1])parts.push([new T.BoxGeometry(.06,1.6,.09).translate(s*2.17,2.03,z-.1),'#3b2a1f']);
 for(const s of[1,-1]){parts.push([new T.BoxGeometry(.05,.05,15.8).translate(s*2.25,4.2,-1.2),'#c9ccd0']);for(let z=-9;z<=6.6;z+=1.6)parts.push([new T.BoxGeometry(.05,.9,.05).translate(s*2.25,3.8,z),'#c9ccd0'])}
 parts.push([new T.BoxGeometry(4.5,.05,.05).translate(0,4.2,-9.1),'#c9ccd0'],[new T.BoxGeometry(4.5,.05,.05).translate(0,4.2,6.7),'#c9ccd0']);
 const body=new T.InstancedMesh(mergeC(parts.map(([g,c])=>[g.index?g.toNonIndexed():g,c])),new T.MeshStandardMaterial({vertexColors:true,roughness:.55}),N);
 // 窓: 昼は濃いガラス、夜は障子ごしの暖かい明かり
 const win=new T.InstancedMesh(new T.BoxGeometry(4.28,1.6,15.4).translate(0,2.03,-1.2),new T.MeshStandardMaterial({color:C('#2a2e31'),roughness:.15,metalness:.3,emissive:C('#ffcf8f'),emissiveIntensity:0}),N);
 win.material.onBeforeCompile=s=>{s.uniforms.uNight=U.night;s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nuniform float uNight;').replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\ntotalEmissiveRadiance=emissive*.85*uNight;')};win.material.customProgramCacheKey=()=>'yakw';
 // 提灯: 軒の下に約1.1mごと。昼は赤い紙、夜は内から灯る
 const LG=[];for(let z=-9.2;z<=6.4;z+=1.12)for(const s of[1,-1])LG.push(new T.SphereGeometry(.2,10,8).scale(1,1.3,1).translate(s*2.42,2.62,z-.1));
 const lan=new T.InstancedMesh(mergeGeometries(LG),new T.MeshStandardMaterial({color:C('#c8281e'),roughness:.7,emissive:C('#ff5a28'),emissiveIntensity:0}),N);
 lan.material.onBeforeCompile=s=>{s.uniforms.uNight=U.night;s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nuniform float uNight;').replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\ntotalEmissiveRadiance=emissive*(.15+1.6*uNight);')};lan.material.customProgramCacheKey=()=>'yakl';
 /* 夜は窓と提灯の明かりが、まわりの水面をほんのり照らす */const wp=new T.InstancedMesh(new T.PlaneGeometry(13,30).rotateX(-PI/2).translate(0,.06,-.6),glow(0xffb478,.3),N);wp.material.map=dotTex;NIGHT.push([wp,.3*.75]);
 const AY=[body,win,lan,wp];for(const m of AY){m.frustumCulled=false;yakata.g.add(m)}body.castShadow=true;
 const o=new T.Object3D(),H0=P.map((_,i)=>.35+(i*.37%1-.5)*.25);
 yakata.tick=t=>{const wd=.35+.12*Math.sin(t*.011);for(let i=0;i<N;i++){const[x,z]=P[i];o.position.set(x,.02+Math.sin(t*.9+i*1.7)*.05,z);o.rotation.set(Math.sin(t*.7+i*2.3)*.012,wd+H0[i]+Math.sin(t*.03+i)*.05,Math.sin(t*.83+i)*.018);o.updateMatrix();for(const m of AY)m.setMatrixAt(i,o.matrix)}for(const m of AY)m.instanceMatrix.needsUpdate=true}})();
/* 青海コンテナふ頭(青海の西岸、南北約1570m・5バース)に、②では自動化した港として停泊中のコンテナ船とガントリークレーン。
   クレーンの揚程約49.6m・アウトリーチ約43.4m(青海A0の公共ターミナル)。脚の間隔・A形の高さ・船の大きさは推定。岸壁の線は航空写真から */
const cport=item({p:2,y:2099,sub:1,name:'コンテナ港',fact:'想像'});
(()=>{let sd=90211;const R=()=>(sd=(sd*16807)%2147483647)/2147483647;
 const Ux=.5357,Uz=.8444,Nx=-.8444,Nz=.5357,QX=-12.7,QZ=1650,E=s=>s<900?-6:-6-(s-900)*.03,TH=Math.atan2(-.5357,-.8444);
 const W=(s,q)=>[QX+Ux*s+Nx*q,QZ+Uz*s+Nz*q],gy=(x,z)=>Math.max(3,groundY(x,z));
 const PT=[],P=[];// PT: 静的な部品 [geometry,color,発光]
 const add=(g,c,e=0,m=null)=>{g=g.index?g.toNonIndexed():g;if(m)g.applyMatrix4(m);PT.push([g,c,e])};
 const bx=(w,h,d,x,y,z)=>new T.BoxGeometry(w,h,d).translate(x,y,z);
 const up=V(0,1,0),ux=V(1,0,0),bm=(a,b,w,h=w)=>{const A=V(...a),B=V(...b),L=A.distanceTo(B),m=new T.Matrix4(),d=B.clone().sub(A).normalize();m.lookAt(A,B,Math.abs(d.y)>.95?ux:up);m.setPosition(A.clone().add(B).multiplyScalar(.5));return new T.BoxGeometry(w,h,L).applyMatrix4(m)};
 const band=(a,b,w,n,c1,c2,M)=>{for(let i=0;i<n;i++){const f0=i/n,f1=(i+1)/n,l=(f,k)=>a[k]+(b[k]-a[k])*f;add(bm([l(f0,0),l(f0,1),l(f0,2)],[l(f1,0),l(f1,1),l(f1,2)],w),i%2?c2:c1,0,M)}};
 const WH='#dfe3e6',RD='#d04a2e',WT='#f3f3f1';
 // ---- クレーン本体(ローカル: xは海側、zは岸壁ぞい、原点は海側レールの上)
 const crane=(M,raised)=>{for(const x of[0,-30]){add(bx(2.6,2.4,22,x,1.2,0),'#6f7479',0,M);for(const z of[-8.5,8.5])add(bx(1.8,50,1.8,x,26,z),WH,0,M);add(bx(1.8,1.8,18.8,x,52,0),WH,0,M)}
  for(const z of[-8.5,8.5]){add(bm([0,13,z],[-30,13,z],1.2,1.4),WH,0,M);add(bm([0,14,z],[-30,50.5,z],.8),WH,0,M)}
  for(const z of[-4.2,4.2])add(bx(48,3,1.6,-22,53,z),WH,0,M);for(const x of[-44,-30,-15,0])add(bx(1,1,8.4,x,51.8,0),WH,0,M);
  add(bx(10,4.6,11,-39,56.8,0),'#e9ebe9',0,M);add(bx(10.2,.4,11.2,-39,59.3,0),'#9aa1a6',0,M);
  for(const z of[-1,1]){band([0,54.5,8.5*z],[-6,80,3.2*z],1.2,7,RD,WT,M);band([-30,54.5,8.5*z],[-6,80,3.2*z],1.2,7,RD,WT,M)}
  add(bx(1.4,1.4,7.8,-6,80,0),RD,0,M);
  if(!raised){for(const z of[-4.2,4.2]){add(bx(37,3,1.6,20.5,53,z),WH,0,M);band([39,53,z],[47,53,z],1.7,2,RD,WT,M);
    for(const x of[22,45])add(bm([-6,80,z*.76],[x,54.5,z],.45),'#bfc4c8',0,M);add(bm([-6,80,z*.76],[-44,54.5,z],.45),'#bfc4c8',0,M)}
   for(const x of[10,25,40,46.6])add(bx(1,1,8.4,x,51.8,0),WH,0,M)}
  else{const a=1.36,tx=2+45*Math.cos(a),ty=53+45*Math.sin(a);for(const z of[-4.2,4.2]){band([2,53,z],[tx,ty,z],1.6,6,WH,WH,M);band([2+30*Math.cos(a),53+30*Math.sin(a),z],[tx,ty,z],1.7,3,RD,WT,M);add(bm([-6,80,z*.76],[tx-.6,ty-1,z],.4),'#bfc4c8',0,M)}
   add(bx(1.2,1.2,8.4,tx,ty,0),RD,0,M)}};
 const CR=[[560,1],[620,1],[760,1],[900.8,0],[964.8,0],[1028.8,0],[1240,1],[1300,1]],CF=[];
 const o=new T.Object3D();
 for(const[s,r]of CR){const q=E(s)-3,[x,z]=W(s,q),g=gy(x,z);o.position.set(x,g,z);o.rotation.set(0,TH,0);o.updateMatrix();const M=o.matrix.clone();crane(M,r);CF.push({s,q,g,M,r})}
 // ---- 停泊中のコンテナ船(全長約300m・幅約40m・甲板の上に最大6段、推定)。ローカル: zが船首、xが海側
 const SS=1000,SQ=E(SS)+23,[sx,sz]=W(SS,SQ),SR=TH+.03;o.position.set(sx,0,sz);o.rotation.set(0,SR,0);o.updateMatrix();const SM=o.matrix.clone();
 const B=20,bow=t=>[(1-t)*(1-t)*B+2*t*(1-t)*B,(1-t)*(1-t)*-95+2*t*(1-t)*-140+t*t*-150];
 const hw=z=>{if(z<=95)return B;for(let i=0;i<=60;i++){const[xx,yy]=bow(i/60);if(-yy>=z)return xx}return 0};
 const sh=new T.Shape();sh.moveTo(-B*.94,150);sh.lineTo(B*.94,150);sh.lineTo(B,138);sh.lineTo(B,-95);sh.quadraticCurveTo(B,-140,0,-150);sh.quadraticCurveTo(-B,-140,-B,-95);sh.lineTo(-B,138);sh.lineTo(-B*.94,150);
 const hull=(d,y,k=1)=>new T.ExtrudeGeometry(sh,{depth:d,bevelEnabled:false,curveSegments:10}).rotateX(-PI/2).scale(k,1,k).translate(0,y,0);
 add(hull(3.8,-3),'#7d2a24',0,SM);add(hull(9.2,.8),'#24364a',0,SM);add(hull(.12,10,.985),'#5d655f',0,SM);
 {const fs=new T.Shape(),pts=[];for(let i=0;i<=12;i++){const[xx,yy]=bow(.35+.65*i/12);pts.push([xx,yy])}fs.moveTo(-pts[0][0],pts[0][1]);for(const[xx,yy]of pts.slice().reverse())fs.lineTo(-xx,yy);for(const[xx,yy]of pts)fs.lineTo(xx,yy);
  add(new T.ExtrudeGeometry(fs,{depth:4,bevelEnabled:false}).rotateX(-PI/2).translate(0,10,0),'#24364a',0,SM)}
 // 船橋と居住区・煙突・マスト
 add(bx(28,30,14,0,25,-66),'#eceeed',0,SM);add(bx(41,3.2,6,0,41.6,-65),'#eceeed',0,SM);add(bx(40.8,1.5,.1,0,41.8,-61.97),'#2b3237',1,SM);
 for(let k=0;k<10;k++)for(let i=-5;i<=5;i++){const lit=R()<.45?.4+.6*R():0;add(bx(1.2,1.1,.12,i*2.4,12.6+k*2.8,-58.96),'#2b3237',lit,SM)}
 for(const sx2 of[-14.03,14.03])for(let k=0;k<10;k++)for(let i=0;i<4;i++){const lit=R()<.35?.4+.6*R():0;add(bx(.12,1.1,1.2,sx2,12.6+k*2.8,-61+i*-3),'#2b3237',lit,SM)}
 add(bx(10,38,8,0,29,-80),'#24364a',0,SM);add(bx(10.1,4,8.1,0,40,-80),'#c9cdd1',0,SM);add(bx(10.2,2,8.2,0,47.2,-80),'#1b1d1f',0,SM);
 add(bx(.6,18,.6,0,23,136),WT,0,SM);add(bx(.5,8,.5,0,47,-65),WT,0,SM);add(bx(5,.3,.3,0,49,-65),WT,0,SM);
 // ハッチの蓋と、甲板のコンテナ(40フィート、幅2.44m・高さ2.59m)。外側の列とへさき側は低め、ところどころ空き
 const CC=['#2c5f8f','#3f7c4b','#b8503a','#c45a2a','#8c2f63','#c2ae7d','#7c8287','#d9dadb','#284a7a','#9b3b33','#5e6b74','#c9822f','#2c5f8f','#8c2f63'];
 const BZ=[];for(let k=0;k<14;k++)BZ.push(112-12.8*k);BZ.push(-92,-104.8,-117.6);const HS={};
 for(const bz of BZ){const hwz=Math.min(hw(bz+6.2),hw(bz-6.2));add(bx(Math.min(37.6,hwz*2-1.6),.8,12.4,0,10.4,bz),'#4f5a55',0,SM);
  const base=bz>90?3:bz<-80?4:5+(R()<.4?1:0);
  for(let r=0;r<16;r++){const xr=-18.75+2.5*r;if(Math.abs(xr)+1.25>hwz-.4)continue;let n=base-((r==0||r==15)?1+(R()<.5?1:0):0)-(R()<.15?2:0);if(R()<.06)n=0;n=Math.max(0,Math.min(6,n));HS[bz+'_'+r]=n;
   for(let k=0;k<n;k++)add(bx(2.4,2.55,12.1,xr,10.8+1.3+k*2.6,bz),CC[(R()*CC.length)|0],0,SM)}}
 // 係留ロープ(船首・船尾・スプリング)
 for(const[a,b]of[[138,168],[118,96],[-128,-160],[-100,-76]]){const la=new T.Vector3(-19.4,10.6,a).applyMatrix4(SM),lb=new T.Vector3(-24.5,0,b).applyMatrix4(SM);lb.y=gy(lb.x,lb.z)+.4;
  const g=bm([la.x,la.y,la.z],[lb.x,lb.y,lb.z],.28);add(g,'#d8d2c0',0)}
 // ---- まとめて1つのメッシュ(夜は窓が灯る)
 const geo=mergeC(PT.map(([g,c])=>[g,c]));{let n=0;const ae=new Float32Array(geo.attributes.position.count);for(const[g,,e]of PT){const k=g.attributes.position.count;if(e)ae.fill(e,n,n+k);n+=k}geo.setAttribute('aE',new T.BufferAttribute(ae,1))}
 const sm=new T.MeshStandardMaterial({vertexColors:true,roughness:.62,metalness:.25});
 sm.onBeforeCompile=s=>{s.uniforms.uNight=U.night;s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute float aE;varying float vE;').replace('#include <begin_vertex>','#include <begin_vertex>\nvE=aE;');
  s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nuniform float uNight;varying float vE;').replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\ntotalEmissiveRadiance+=vec3(1.,.82,.58)*vE*.9*uNight;')};sm.customProgramCacheKey=()=>'cport';
 const st=new T.Mesh(geo,sm);st.castShadow=st.receiveShadow=true;st.frustumCulled=false;cport.g.add(st);
 // ---- 動く部分: トロリー・運転室・ワイヤー・スプレッダー・コンテナ・自動運転の台車(AGV)。3基ぶんを1回で描く
 const MP=[];const mp=(g,c,k)=>{g=g.index?g.toNonIndexed():g;const n=g.attributes.position.count;g.setAttribute('aPt',new T.BufferAttribute(new Float32Array(n).fill(k),1));MP.push([g,c])};
 mp(bx(6,2.6,8,0,49.8,0),'#c9cdd1',0);mp(bx(3,2.6,2.6,1.5,47.2,3.6),'#3a4248',0);mp(bx(3.05,.9,2.65,1.5,47.4,3.6),'#9fb3c0',0);
 for(const z of[-2.4,2.4])mp(bx(.22,1,.22,0,-.5,z),'#4a4e52',1);mp(bx(2.5,.8,12.3,0,0,0),'#e2b62a',2);mp(bx(2.44,2.59,12.19,0,0,0),'#ffffff',3);
 mp(bx(3.1,1.4,15,0,0,0),'#5a5f63',4);mp(bx(3.15,.25,15.05,0,.6,0),'#d9b22e',4);
 const mg=mergeC(MP),NW=3,iS=new T.InstancedBufferAttribute(new Float32Array(NW*4),4),iC=new T.InstancedBufferAttribute(new Float32Array(NW*3).fill(1),3);
 mg.setAttribute('iS',iS);mg.setAttribute('iC',iC);mg.setAttribute('iL',new T.InstancedBufferAttribute(new Float32Array([-10,-15,-20]),1));
 const mm=new T.MeshStandardMaterial({vertexColors:true,roughness:.6,metalness:.25});
 mm.onBeforeCompile=s=>{s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute float aPt,iL;attribute vec4 iS;attribute vec3 iC;')
  .replace('#include <color_vertex>','#include <color_vertex>\nif(aPt>2.5&&aPt<3.5)vColor.rgb=iC;')
  .replace('#include <begin_vertex>',`#include <begin_vertex>
  if(aPt<.5)transformed.x+=iS.x;
  else if(aPt<1.5){transformed.x+=iS.x;transformed.y=48.5+transformed.y*(48.5-iS.y-.4);}
  else if(aPt<2.5){transformed+=vec3(iS.x,iS.y,0.);}
  else if(aPt<3.5){if(iS.z<.5)transformed+=vec3(iS.x,iS.y-1.7,0.);else if(iS.z<1.5)transformed+=vec3(iL,2.7,iS.w);else transformed*=0.;}
  else{if(iS.w>9000.)transformed*=0.;else transformed+=vec3(iL,.7,iS.w);}`)};mm.customProgramCacheKey=()=>'cportM';
 const mv=new T.InstancedMesh(mg,mm,NW);mv.frustumCulled=false;cport.g.add(mv);
 const WK=CF.filter(c=>!c.r);WK.forEach((c,i)=>mv.setMatrixAt(i,c.M));mv.instanceMatrix.needsUpdate=true;
 // 各クレーンの真下の船の列(海側レールからの距離)と、そこに積まれた段数
 for(const c of WK){const bz=SS-c.s,key=BZ.reduce((a,b)=>Math.abs(b-bz)<Math.abs(a-bz)?b:a);c.rows=[];for(let r=0;r<16;r++){const n=HS[key+'_'+r];if(n>0)c.rows.push([SQ-.03*(c.s-SS)-18.75+2.5*r-c.q,10.8+n*2.6+.4-c.g])}}
 // ---- 灯り: クレーン上の赤い航空障害灯(街と同じく一斉に点滅)と、夜の白い投光器
 const RP=[],WP=[],LP=[],tw=(M,x,y,z)=>{const v=V(x,y,z).applyMatrix4(M);return[v.x,v.y,v.z]};
 for(const c of CF){RP.push(tw(c.M,-6,81.2,0));if(c.r){const a=1.36;RP.push(tw(c.M,2+45*Math.cos(a),54.5+45*Math.sin(a),0))}
  if(!c.r)for(const x of[8,22,36,44,-40])WP.push([...tw(c.M,x,50.9,0),1]);else WP.push([...tw(c.M,-15,50.9,0),.55]);WP.push([...tw(c.M,-30,40,9.4),.6]);LP.push(c)}
 for(const[x,y,z]of[[0,32.5,136],[0,24,-150],[0,50,-65]])WP.push([...tw(SM,x,y,z),.7]);
 const pts=(A,col,blink,K,mx,br)=>{const p=new Float32Array(A.length*3),w=new Float32Array(A.length);A.forEach((a,i)=>{p.set(a.slice(0,3),i*3);w[i]=a[3]??1});const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(p,3));g.setAttribute('aW',new T.BufferAttribute(w,1));
  const m=new T.Points(g,new T.ShaderMaterial({uniforms:{uN:U.night,uT:U.time,uS:{value:dotTex}},transparent:true,depthWrite:false,blending:T.AdditiveBlending,
   vertexShader:`attribute float aW;uniform float uT;varying float vA;void main(){vec4 mv=modelViewMatrix*vec4(position,1.);float ph=fract(uT*.667);vA=aW*${blink?'smoothstep(0.,.16,ph)*(1.-smoothstep(.26,.6,ph))':'1.'};gl_PointSize=clamp(${K}./-mv.z,1.5,${mx}.);gl_Position=projectionMatrix*mv;}`,
   fragmentShader:`uniform sampler2D uS;uniform float uN;varying float vA;void main(){float a=texture2D(uS,gl_PointCoord).a*vA*(${br});gl_FragColor=vec4(vec3(${col})*a,1.);}`}));m.frustumCulled=false;cport.g.add(m)};
 pts(RP,'1.,.1,.06',1,2200,8,'.1+uN*.5');pts(WP,'1.,.9,.75',0,1800,7,'uN*.85');
 // 夜は岸壁の上がクレーンの投光器でほんのり明るい
 const pl=new T.InstancedMesh(new T.PlaneGeometry(46,40).rotateX(-PI/2),glow(0xffe2b8,.32),LP.length);pl.material.map=dotTex;NIGHT.push([pl,.32*.75]);
 LP.forEach((c,i)=>{o.position.copy(V(-12,.15,0).applyMatrix4(c.M));o.rotation.set(0,TH,0);o.scale.setScalar(c.r?.7:1);o.updateMatrix();pl.setMatrixAt(i,o.matrix)});pl.frustumCulled=false;cport.g.add(pl);
 // ---- 荷役の動き(1回約110秒): 船の列の上へ→降ろしてつかむ→上げる→岸壁へ→AGVに載せる→AGVが運び去る(3基で別の車線)
 const CCl=CC.map(c=>C(c)),ez=x=>{x=Math.min(1,Math.max(0,x));return x*x*(3-2*x)},lin=(a,b,f)=>a+(b-a)*ez(f),TOP=46,AGT=1.4+2.59+.4,CY=110;
 cport.tick=t=>{WK.forEach((c,i)=>{const tt=t+i*37.3,k=Math.floor(tt/CY),u=tt-k*CY,h=Math.abs(Math.sin(k*12.9898+i*78.233)*43758.5453)%1,[xr,yr]=c.rows[(h*c.rows.length)|0]||[20,20];
   const LX=[-10,-15,-20][i];let x=LX,y=TOP,m=2,a=9999;
   if(u<14)x=lin(LX,xr,u/14);else if(u<30){x=xr;y=lin(TOP,yr,(u-14)/16)}else if(u<34){x=xr;y=yr;m=u>32?0:2}else if(u<50){x=xr;y=lin(yr,TOP,(u-34)/16);m=0}
   else if(u<64){x=lin(xr,LX,(u-50)/14);m=0}else if(u<80){y=lin(TOP,AGT,(u-64)/16);m=0}else if(u<98){y=u<82?AGT:lin(AGT,TOP,(u-82)/16);m=1}else m=u<104?1:2;
   if(u>=40&&u<104)a=u<60?lin(-110,0,(u-40)/20):u<84?0:lin(0,110,(u-84)/20);if(m==1&&a>9000)m=2;
   iS.setXYZW(i,x,y,m,a);const cc=CCl[(h*97|0)%CC.length];iC.setXYZ(i,cc.r,cc.g,cc.b)});iS.needsUpdate=iC.needsUpdate=true}})();
/* v141: 超高層の屋上の空飛ぶクルマの発着場(バーティポート)2か所と、その間を行き来する2機(想像)。
   印と灯りはオーストラリア航空安全局の発着場の手引き(欧州EASAの案にならう)どおり: 機体の大きさD(約10m)に対し、
   離着陸の場所(FATO)は1.5D四方で縁に白い破線と白い灯(5m以内ごと)、接地の場所(TLOF)は縁が白い線で緑の灯(3m以内ごと)、
   中に黄色の接地の輪、まん中は「H」ではない識別の印(青地に白いV)。屋上から約3m上げた鋼の甲板と、縁の落下防止ネット、吹き流し */
const vport=item({p:2,y:2099,sub:1,name:'屋上の発着場',fact:'想像'});vport.noScale=true;
(()=>{const RNv=D.rn||[],pick=b=>RNv.find(r=>r[0]===b);const PB=[pick(370),pick(245)];if(!PB[0]||!PB[1]||!swarm.bG)return;
 const PD=PB.map(([b,x,z,w,d,ang,base,H])=>({x,z,y:base+H+3.2,a:-ang}));
 const parts=[],DK=21,F=15,TL=10;
 const Bx=(x,y,z)=>new T.BoxGeometry(x,y,z);
 // 甲板(灰色の滑り止め塗装)と下の梁・柱、縁の落下防止ネット(外へ斜めに張り出す網)と支え
 parts.push([Bx(DK,.5,DK).translate(0,-.25,0),'#5d6266']);
 for(const s of[-1,1]){parts.push([Bx(DK,.8,.5).translate(0,-.9,s*DK*.42),'#7c8287']);parts.push([Bx(.5,.8,DK).translate(s*DK*.42,-.9,0),'#7c8287'])}
 for(const sx of[-1,1])for(const sz of[-1,1])parts.push([Bx(.6,3,.6).translate(sx*DK*.38,-1.7,sz*DK*.38),'#8a9095']);
 for(let k=0;k<4;k++){const net=Bx(DK+3,.06,1.6).translate(0,0,.8).rotateX(.12).translate(0,-.25,DK/2).rotateY(k*PI/2);parts.push([net,'#3c4146'])}
 // 印: 白い破線(FATO)、緑の円(TLOF)と白い縁、黄色の接地の輪、青地に白いV
 const flat=(g,y)=>g.rotateX(-PI/2).translate(0,y,0);
 for(let k=0;k<4;k++)for(let i=0;i<5;i++){const u=-F/2+.75+i*(F-1.5)/4;parts.push([Bx(1.5,.03,.3).translate(u,.02,F/2).rotateY(k*PI/2),'#eef0ee'])}
 parts.push([flat(new T.CircleGeometry(TL/2,40),.03),'#2f6a48']);
 parts.push([flat(new T.RingGeometry(TL/2-.3,TL/2,40),.04),'#eef0ee']);
 parts.push([flat(new T.RingGeometry(2.4,2.95,36),.045),'#e3b52c']);
 parts.push([flat(new T.CircleGeometry(1.95,28),.045),'#1f4f8f']);
 for(const s of[-1,1])parts.push([Bx(.32,.03,2.6).rotateY(-s*.42).translate(s*.52,.06,.05),'#eef0ee']);
 // 甲板の角の吹き流し(オレンジと白の帯、風下へたなびく)
 parts.push([new T.CylinderGeometry(.06,.08,4.5,6).translate(-DK/2+.6,2.1,-DK/2+.6),'#d8dcdf']);
 for(let i=0;i<5;i++){const r0=.42-i*.05,r1=.42-(i+1)*.05;parts.push([new T.CylinderGeometry(r1,r0,.7,10,1,true).rotateZ(PI/2).rotateY(.3).translate(-DK/2+.6+.35+i*.66,4.1-i*.07,-DK/2+.6+i*.2),i%2?'#f2f2ee':'#e2672a'])}
 const pg=[];PD.forEach(p=>{const M=new T.Matrix4().makeRotationY(p.a).setPosition(p.x,p.y,p.z);pg.push(mergeC(parts.map(([g,c])=>[g.clone(),c])).applyMatrix4(M))});
 const dm=new T.MeshStandardMaterial({vertexColors:true,roughness:.85,metalness:.05,side:T.DoubleSide});dm.customProgramCacheKey=()=>'vportD';
 const deck=new T.Mesh(mergeGeometries(pg),dm);deck.castShadow=deck.receiveShadow=true;deck.frustumCulled=false;vport.g.add(deck);
 // 機体2機(群れと同じ形)と、回っているときだけ見えるファンの円
 const NC=2,body=new T.InstancedMesh(swarm.bG,swarm.bM,NC),fans=new T.InstancedMesh(swarm.fG,swarm.fM,NC*4);{const w=C('#ffffff');for(let i=0;i<NC;i++)body.setColorAt(i,w)}body.frustumCulled=fans.frustumCulled=false;body.castShadow=true;vport.g.add(body);vport.g.add(fans);
 const FO=[[-1,1.9],[-1,-1.6],[1,1.9],[1,-1.6]].map(([sx,sz])=>new T.Matrix4().makeTranslation(sx*3.6,.64,sz)),Mf=new T.Matrix4(),Z=new T.Matrix4().makeScale(0,0,0);
 // 灯り: 甲板の白(FATO)と緑(TLOF)は消えない灯、機体は左赤・右緑・後ろ白・上の赤い点滅と、降りるときの下向きの着陸灯
 const SL=[];PD.forEach(p=>{const c=Math.cos(p.a),s=Math.sin(p.a),w=(u,v)=>[p.x+u*c+v*s,p.y+.15,p.z-u*s+v*c];
  for(let k=0;k<4;k++)for(let i=0;i<4;i++){const u=-F/2+i*F/4,q=[[u,-F/2],[F/2,u],[-u,F/2],[-F/2,-u]][k];SL.push([...w(q[0],q[1]),.95,.95,.9])}
  for(let i=0;i<12;i++){const a=i/12*PI*2;SL.push([...w(Math.cos(a)*(TL/2+.2),Math.sin(a)*(TL/2+.2)),.15,1,.35])}});
 const NS=SL.length,NL=NC*5,lp=new Float32Array((NS+NL)*3),lc=new Float32Array((NS+NL)*3);SL.forEach((a,i)=>{lp.set(a.slice(0,3),i*3);lc.set(a.slice(3),i*3)});
 const lg=new T.BufferGeometry();lg.setAttribute('position',new T.BufferAttribute(lp,3));lg.setAttribute('color',new T.BufferAttribute(lc,3));
 const lm=new T.ShaderMaterial({uniforms:{uN:U.night,uS:{value:dotTex}},transparent:true,depthWrite:false,blending:T.AdditiveBlending,
  vertexShader:'attribute vec3 color;varying vec3 vC;void main(){vC=color;vec4 mv=modelViewMatrix*vec4(position,1.);gl_PointSize=clamp(1500./-mv.z,1.5,7.);gl_Position=projectionMatrix*mv;}',
  fragmentShader:'uniform sampler2D uS;uniform float uN;varying vec3 vC;void main(){float a=texture2D(uS,gl_PointCoord).a*(.2+uN*.9);gl_FragColor=vec4(vC*a,1.);}'});
 const pts=new T.Points(lg,lm);pts.frustumCulled=false;vport.g.add(pts);
 // 夜の甲板のほのかな明るみ(縁の灯と、近くの着陸灯の照り返し)
 const gl2=new T.InstancedMesh(new T.PlaneGeometry(1,1).rotateX(-PI/2),glow(0xdfe8e0,.2),2+NC);gl2.material.map=dotTex;NIGHT.push([gl2,.2*.75]);gl2.frustumCulled=false;vport.g.add(gl2);
 const o=new T.Object3D();PD.forEach((p,i)=>{o.position.set(p.x,p.y+.1,p.z);o.rotation.set(0,p.a,0);o.scale.set(26,1,26);o.updateMatrix();gl2.setMatrixAt(i,o.matrix)});
 // 飛び方(1機1往復240秒、2機は120秒ずらす): 甲板で待つ→ファンが回り出す→真上に約26m上がりながら向きを変える→
 // 加速しながら上って巡航(高さ約250mと約220m、すれ違う2機は進む向きの右側に寄る。途中のガラスのチューブの下を通る)→減速して目的地の真上→ゆっくり降りる
 const A=PD[0],B=PD[1],dx=B.x-A.x,dz=B.z-A.z,yAB=Math.atan2(dx,dz),yBA=Math.atan2(-dx,-dz),ez=x=>{x=Math.min(1,Math.max(0,x));return x*x*(3-2*x)},ez5=x=>{x=Math.min(1,Math.max(0,x));return x*x*x*(x*(x*6-15)+10)};
 const HC=[250,220],LV=V(0,0,0),LO=[[3.8,.6,0],[-3.8,.6,0],[0,0,-3.9],[0,.9,0],[0,-1.4,2]],lpos=V(0,0,0);
 const fly=(P,Q,f,hc,yaw0,yaw1,out)=>{const hY0=P.y+1.3,hY1=Q.y+1.3;let x,y,z,yaw=yaw1,pit=0;
  if(f<9){x=P.x;z=P.z;y=hY0+26*ez(f/9);const k=ez((f-3)/6);yaw=yaw0+((yaw1-yaw0+PI*3)%(PI*2)-PI)*k}
  else if(f<51){const p=(f-9)/42,s=ez5(p),b=Math.sin(PI*s),ddx=Q.x-P.x,ddz=Q.z-P.z,L=Math.hypot(ddx,ddz),rx=-ddz/L,rz=ddx/L;
   x=P.x+ddx*s+rx*b*28;z=P.z+ddz*s+rz*b*28;const y0=hY0+26+(hY1-hY0)*s;y=y0+(hc-y0)*ez(b/.7);
   const s2=ez5(Math.min(1,p+.01)),b2=Math.sin(PI*s2);yaw=Math.atan2(ddx+rx*(b2-b)*28/(s2-s+1e-6),ddz+rz*(b2-b)*28/(s2-s+1e-6));pit=.09*Math.sin(2*PI*p)}
  else{x=Q.x;z=Q.z;y=hY1+26*(1-ez((f-51)/9))}
  out.position.set(x,y,z);out.rotation.set(0,yaw,0);out.rotateX(pit);return y-(f<30?hY0:hY1)};
 vport.tick=t=>{for(let i=0;i<NC;i++){const u=((t+i*120)%240+240)%240;let spin=0,alt=0;
   if(u<20){o.position.set(A.x,A.y+1.3,A.z);o.rotation.set(0,yBA,0);spin=u>14}
   else if(u<80){alt=fly(A,B,u-20,HC[i],yBA,yAB,o);spin=1}
   else if(u<140){o.position.set(B.x,B.y+1.3,B.z);o.rotation.set(0,yAB,0);spin=u<86||u>134}
   else if(u<200){alt=fly(B,A,u-140,HC[i],yAB,yBA,o);spin=1}
   else{o.position.set(A.x,A.y+1.3,A.z);o.rotation.set(0,yBA,0);spin=u<206}
   o.scale.set(1,1,1);o.updateMatrix();body.setMatrixAt(i,o.matrix);for(let f=0;f<4;f++){if(spin){Mf.multiplyMatrices(o.matrix,FO[f]);fans.setMatrixAt(i*4+f,Mf)}else fans.setMatrixAt(i*4+f,Z)}
   const j=(NS+i*5)*3,fl=(u>=20&&u<80)||(u>=140&&u<200);for(let q=0;q<5;q++){LV.fromArray(LO[q]).applyMatrix4(o.matrix);lp[j+q*3]=LV.x;lp[j+q*3+1]=LV.y;lp[j+q*3+2]=LV.z}
   const ph=(t*.9+i*.37)%1,st=fl&&(ph<.05||(ph>.12&&ph<.17))?1:0,ld=fl&&alt<60?1:0;
   lc.set([spin?1:0,spin?.15:0,spin?.12:0,spin?.15:0,spin?1:0,spin?.35:0,spin?1:0,spin?1:0,spin?.95:0,st,st*.12,st*.12,ld,ld*.97,ld*.9],j);
   // 着陸灯の甲板への照り返し(低いときだけ)
   const near=fl&&alt<40?1-alt/40:0,pd=(u<110)?(u<50?A:B):(u<170?B:A);o.position.set(pd.x,pd.y+.12,pd.z);o.rotation.set(0,0,0);o.scale.set(18*near+.001,1,18*near+.001);o.updateMatrix();gl2.setMatrixAt(2+i,o.matrix)}
  body.instanceMatrix.needsUpdate=fans.instanceMatrix.needsUpdate=gl2.instanceMatrix.needsUpdate=true;lg.attributes.position.needsUpdate=lg.attributes.color.needsUpdate=true};
 vport.PD=PD})();
/* v142: お台場海浜公園の浜の後ろの遊歩道と、デックス前〜潮風公園の護岸ぞいの遊歩道に街灯(約27mごと、高さ約4.5mの細い柱、電球色)。
   位置は都の航空写真(2023年春)で砂浜の陸側の縁と護岸の線を読み取り、護岸からは約7m陸側。柱の形・色は想像 */
const plamp=item({p:2,y:2099,sub:1,name:'水辺の街灯',fact:'想像'});
(()=>{const A=[-80,-543,-58,-526,-41,-507,-25,-485,-8,-464,9,-443,26,-422,42,-400,58,-379,74,-357,90,-335,105,-313,120,-291,135,-268,147,-245,151,-219,148,-193,140,-168,127,-146,107,-128,87,-110,67,-92,46,-75,24,-60,2,-45,-22,-32,-46,-20,-70,-8,-94,5,-117,18,-141,31,-183,60,-199,84,-220,103,-244,115,-267,128,-290,143,-309,163,-333,179,-360,191,-388,190,-438,202,-444,230,-462,249,-480,269,-498,290,-527,295,-549,311,-572,326,-596,338],n=A.length/2,o=new T.Object3D();
 const pg=mergeC([[new T.CylinderGeometry(.06,.09,4.5,6).translate(0,2.25,0),'#3b4045'],[new T.BoxGeometry(.5,.12,.22).translate(.18,4.5,0),'#2f3438'],[new T.CylinderGeometry(.16,.16,.3,6).translate(0,.15,0),'#3b4045']]);
 const pm=new T.MeshStandardMaterial({vertexColors:true,roughness:.5,metalness:.6});pm.customProgramCacheKey=()=>'plamp';
 const poles=new T.InstancedMesh(pg,pm,n),pool=new T.InstancedMesh(new T.PlaneGeometry(1,1).rotateX(-PI/2),glow(0xffd9a6,.34),n);pool.material.map=dotTex;NIGHT.push([pool,.34*.75]);
 const lp=new Float32Array(n*3);
 for(let i=0;i<n;i++){const x=A[i*2],z=A[i*2+1],y=groundY(x,z),j=Math.min(n-1,i+1),k=Math.max(0,i-1),a=Math.atan2(A[j*2+1]-A[k*2+1],A[j*2]-A[k*2]);
  o.position.set(x,y,z);o.rotation.set(0,-a+PI/2,0);o.scale.set(1,1,1);o.updateMatrix();poles.setMatrixAt(i,o.matrix);
  const hx=x+Math.cos(-a+PI/2)*.3,hz=z-Math.sin(-a+PI/2)*.3;lp.set([hx,y+4.38,hz],i*3);
  o.position.set(x,y+.12,z);o.rotation.set(0,0,0);o.scale.set(16,1,16);o.updateMatrix();pool.setMatrixAt(i,o.matrix)}
 poles.frustumCulled=pool.frustumCulled=false;poles.castShadow=true;plamp.g.add(poles);plamp.g.add(pool);
 const lg=new T.BufferGeometry();lg.setAttribute('position',new T.BufferAttribute(lp,3));
 const pt=new T.Points(lg,new T.ShaderMaterial({uniforms:{uN:U.night,uS:{value:dotTex}},transparent:true,depthWrite:false,blending:T.AdditiveBlending,
  vertexShader:'void main(){vec4 mv=modelViewMatrix*vec4(position,1.);gl_PointSize=clamp(900./-mv.z,1.2,6.);gl_Position=projectionMatrix*mv;}',
  fragmentShader:'uniform sampler2D uS;uniform float uN;void main(){float a=texture2D(uS,gl_PointCoord).a*uN*.95;gl_FragColor=vec4(vec3(1.,.82,.6)*a,1.);}'}));pt.frustumCulled=false;plamp.g.add(pt)})();
// 古い建物の建て替え(②・③): 今の街で建った年が古い建物から順に、新しいビルに建て替わる。年・高さ・形は想像
// D.rn: [建物番号, x, z, 長辺, 短辺, 向き, 地面の高さ, 新しい高さ, 建て替えの年, 色, 敷地のゆとり]
// 置き場所は、PLATEAUの道路と残る建物から決めた街区の内側(道路から約4m後退、向きは近くの道路にそろえる、ほかの建物とは重ならない)
const RN=(D.rn||[]).slice();
/* 大江戸温泉物語の跡地(青海、約3ha): 2021年に閉館して更地になり都へ返された。使い道は未定。②③では区画の形に合わせた想像の街区を建てる */
const OE=D.oe;
if(OE){const c=Math.cos(OE.a),s=Math.sin(OE.a);OE.b.forEach(([u,v,w,d,H,ci],k)=>{const x=OE.x+u*c-v*s,z=OE.z+u*s+v*c;RN.push([60000+k,x,z,w,d,OE.a,groundY(x,z),H,OE.yr+k*.6,ci,0])})}
const renew=item({p:2,y:2030,name:'古いビルの建て替え',fact:'今の街の建物のうち、建った年が古いものから順に、新しいビルに建て替わる(想像)。芝浦の古い倉庫やビルから始まり、2060〜70年代には台場・青海・有明の1990年代の建物も建て替わる。形はガラスの超高層、低い店の階と屋上の庭、段々に緑のある中低層。屋上にはソーラーか庭。年・高さ・形は想像で、ビッグサイトなど大きな名所は残す',lab:V(-1950,200,-200),view:vw(-1900,40,-150,900,520,950)});
renew.noScale=true;
(()=>{
 // 角の丸い四角の断面(1×1)。tiers=[[下,上,大きさ]...]で段々にする
 function prism(tiers,rc0){const ring=[],rc=rc0||.13,ns=rc0>.3?6:3;for(let q=0;q<4;q++){const cx=(q===0||q===3)?.5-rc:-.5+rc,cz=q<2?.5-rc:-.5+rc,a0=q*PI/2;for(let i=0;i<=ns;i++){const a=a0+i/ns*PI/2;ring.push([cx+Math.cos(a)*rc,cz+Math.sin(a)*rc,Math.cos(a),Math.sin(a)])}}
  ring.push(ring[0]);let L=[0];for(let i=1;i<ring.length;i++)L.push(L[i-1]+Math.hypot(ring[i][0]-ring[i-1][0],ring[i][1]-ring[i-1][1]));const tot=L[L.length-1];
  const pos=[],nor=[],ap=[],idx=[];let v=0;
  for(const[y0,y1,s]of tiers){const b=v;for(let i=0;i<ring.length;i++){const[x,z,nx,nz]=ring[i];for(const y of[y0,y1]){pos.push(x*s,y,z*s);nor.push(nx,0,nz);ap.push(L[i]/tot,0,s)}v+=2}
   for(let i=0;i<ring.length-1;i++){const a=b+i*2;idx.push(a,a+1,a+2,a+2,a+1,a+3)}
   const c=v;pos.push(0,y1,0);nor.push(0,1,0);ap.push(0,1,s);v++;for(let i=0;i<ring.length;i++){const[x,z]=ring[i];pos.push(x*s,y1,z*s);nor.push(0,1,0);ap.push(0,1,s);v++}
   for(let i=0;i<ring.length-1;i++)idx.push(c,c+2+i,c+1+i)}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('normal',new T.Float32BufferAttribute(nor,3));g.setAttribute('aP',new T.Float32BufferAttribute(ap,3));g.setIndex(idx);return g}
 const gStep=prism([[0,.64,1],[.64,.88,.8],[.88,.965,.6],[.965,1,.42]]),gPlain=prism([[0,.97,1],[.97,1,.93]]),gTer=prism([[0,.4,1],[.4,.72,.9],[.72,1,.8]]),gRound=prism([[0,.93,1],[.93,1,.86]],.5),gTaper=prism([[0,.5,1],[.5,.7,.93],[.7,.84,.85],[.84,.94,.74],[.94,1,.58]],.3);
 const mat=new T.MeshStandardMaterial({color:0xffffff,roughness:.08,metalness:.9,envMapIntensity:1.2});mat.extensions={derivatives:true};mat.customProgramCacheKey=()=>'renew';
 mat.onBeforeCompile=s=>{s.uniforms.uRY=U.ry;s.uniforms.uNight=U.night;s.uniforms.uTime=U.time;s.uniforms.uSol=U.solar;
  s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute vec3 aP;attribute vec4 aR;uniform float uRY;varying vec3 vT;varying vec4 vR;varying float vG,vTop,vRoof,vRT;varying vec4 vRL;')
  .replace('#include <begin_vertex>',`#include <begin_vertex>
  vec3 isc=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));
  float g=smoothstep(aR.x-.3,aR.x+1.7,uRY);vG=g;transformed.y=min(transformed.y,g);if(g<.004)transformed=vec3(0.);
  float per=2.*(isc.x+isc.z)*aP.z*.92;float colw=3.+fract(aR.y*7.13)*1.6;vT=vec3(aP.x*per/colw,transformed.y*isc.y,transformed.y);vR=aR;vTop=g*isc.y;vRoof=aP.y;vRT=aP.y*step(.999,position.y);vRL=vec4(position.xz*isc.xz,isc.xz*aP.z*.5);`);
  s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nuniform float uNight,uTime,uSol;varying vec3 vT;varying vec4 vR;varying float vG,vTop,vRoof,vRT;varying vec4 vRL;float bx(vec2 p,vec2 c,vec2 h){vec2 d=abs(p-c)-h;return step(max(d.x,d.y),0.);}float rh(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}')
  .replace('#include <lights_fragment_maps>',`#include <lights_fragment_maps>
  /* v122: 超高層と同じく、壁の下の方は向かいの建物や道が映るので映り込みを少し暗く(屋根はそのまま空が映る) */
  #ifdef RE_IndirectSpecular
  radiance*=mix(mix(vec3(.6,.62,.63),vec3(1.),smoothstep(4.,90.,vT.y)),vec3(1.),step(.5,vRoof));
  #endif`).replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
  {float kind=vR.w;float sd=vR.y;
   if(vRoof>.5){vec2 q=vWP.xz;float gr=vR.z;
    vec2 sq=q/vec2(2.2,1.3);vec2 f=abs(fract(sq)-.5);float fr=smoothstep(.42,.48,max(f.x,f.y));
    vec3 roof=vec3(.62,.62,.6);vec3 sol=mix(vec3(.09,.15,.3),vec3(.75,.77,.8),fr);vec3 grn=vec3(.2,.34,.17)*(.75+.5*rh(floor(q/3.)));
    float useSol=uSol*(1.-gr)*step(.5,rh(vec2(sd,7.)));
    diffuseColor.rgb=mix(mix(roof,sol,useSol),grn,gr);metalnessFactor=useSol*.6;roughnessFactor=mix(.9,.3,useSol);
    totalEmissiveRadiance+=uNight*gr*vec3(1.,.8,.5)*.06;
    // 超高層の屋上: 100m超は緊急離着陸場(H)、それ以外や屋上が狭いものは緊急救助用スペース(R)。東京消防庁の基準で緑の地に黄色の表示
    float mr=min(vRL.z,vRL.w),big=step(100.,vTop)*step(9.,mr);
    if(kind<.5&&vRT>.5&&vG>.99&&mr>5.5){float hf=mix(min(mr*.8,5.5),min(mr*.85,10.),big);vec2 p=vRL.xy/hf;vec2 ap=abs(p);
     if(max(ap.x,ap.y)<1.){float rr=length(p);float ring=step(.6,rr)*step(rr,.68);float brd=step(.93,max(ap.x,ap.y));
      float hl=max(max(bx(p,vec2(-.27,0.),vec2(.05,.38)),bx(p,vec2(.27,0.),vec2(.05,.38))),bx(p,vec2(0.),vec2(.27,.05)));
      vec2 rq=p-vec2(-.04,-.17);float rb=step(.11,length(rq))*step(length(rq),.2)*step(-.04,rq.x);
      float rl=max(max(bx(p,vec2(-.22,0.),vec2(.05,.38)),max(bx(p,vec2(-.13,-.37),vec2(.09,.04)),bx(p,vec2(-.13,.03),vec2(.09,.04)))),rb);
      vec2 dg=p-vec2(-.04,.07);float lg=step(abs(dg.x*.89-dg.y*.45),.045)*step(0.,dg.y)*step(dg.y,.31);rl=max(rl,lg);
      float yel=max(max(ring,brd*big),mix(rl,hl,big));
      diffuseColor.rgb=mix(vec3(.19,.34,.24),vec3(.93,.78,.16),yel);metalnessFactor=0.;roughnessFactor=.85;
      vec2 lq=abs(ap-vec2(1.));float lt=min(min(length(lq),length(vec2(ap.x,ap.y-1.))),length(vec2(ap.x-1.,ap.y)))*hf;
      totalEmissiveRadiance+=uNight*big*vec3(1.,.78,.2)*2.5*(1.-smoothstep(.25,.55,lt));}}}
   else{float fh=kind>.5&&kind<1.5?5.:4.2;float fl=vT.y/fh;float fx=fract(vT.x),fy=fract(fl);
    float aa=clamp(max(fwidth(vT.x),fwidth(fl))*3.-.4,0.,1.);
    float mul=smoothstep(.86,.95,abs(fx-.5)*2.);float spd=1.-smoothstep(.12,.22,fy);
    float rib=kind<.5?step(fract(sd*3.7),.33):0.;
    float spr=rib*(1.-smoothstep(.34,.4,fy));mul*=1.-rib*.7;spd=max(spd*(1.-rib),spr);
    float edge=mix(max(mul*.85,spd*.9),.32,aa);
    float gb=kind>1.5?step(.78,fract(fl/3.))*(1.-step(.97,fract(fl/3.))):0.;
    vec3 metal=kind>.5&&kind<1.5?vec3(.86,.83,.78):mix(vec3(.80,.84,.86),vec3(.9,.9,.88),rib);
    diffuseColor.rgb*=.92+.16*rh(floor(vec2(vT.x,fl))+sd*17.);
    diffuseColor.rgb=mix(diffuseColor.rgb,metal,edge);
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.17,.2,.23),spd*(1.-mul)*(1.-rib)*(1.-aa)*.75*(step(kind,.5)+step(1.5,kind)));
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.22,.36,.18)*(.7+.6*rh(floor(vec2(vT.x*.5,fl)))),gb);
    metalnessFactor=mix(metalnessFactor,.55,edge)*(1.-gb);roughnessFactor=mix(mix(roughnessFactor,.32,edge),.95,gb);
    vec2 cell=floor(vec2(vT.x,fl));float r=rh(cell+sd*31.);float thr=kind>.5&&kind<1.5?.25:.3+.45*fract(sd*5.3);float off=step(.5,fract(sd*9.1));
    /* v117: 超高層(v113)と同じく、夜の窓は「同じ階の同じ会社/1戸」でまとまって灯る。天井からの明かりで窓の上ほど明るく、ときどきブラインド */
    float zw=mix(3.,8.,off),zh=mix(1.,2.,off);vec2 zk=vec2(floor(vT.x/zw),floor(fl/zh))+sd*23.;float zOn=step(thr,rh(zk*1.37+5.3));
    float lit=mix(step(.94,r),step(.1,r),zOn)*(1.-spd)*(1.-mul)*(1.-gb);float bl=step(.72,rh(cell+11.+sd))*smoothstep(.55,.6,fy)*(.55+.3*rh(cell+3.));
    float lv=lit*(.45+.35*rh(zk+2.)+.15*r)*mix(.72,1.15,smoothstep(.15,.95,fy))*(1.-bl);
    vec3 wc=mix(mix(vec3(1.,.76,.5),vec3(1.,.88,.7),rh(cell+5.)),mix(vec3(.96,.95,.9),vec3(1.,.86,.66),step(.8,rh(zk+9.))),off);
    float az=clamp(max(fwidth(vT.x/zw),fwidth(fl/zh))*3.-.4,0.,1.);float far=mix(zOn*.6+.05,(1.-thr)*.6+.05,az)*(1.-gb);
    totalEmissiveRadiance+=uNight*mix(lv,far*.5,aa)*wc;
    totalEmissiveRadiance+=uNight*gb*vec3(1.,.85,.55)*.1;
    diffuseColor.rgb*=mix(.62,1.,smoothstep(0.,22.,vT.y));
    float lob=(1.-step(5.6,vT.y))*step(.3,vT.y);if(lob>.5){float lm=smoothstep(.9,.97,abs(fract(vT.x*.5)-.5)*2.);float sh=rh(floor(vec2(vT.x*.5,0.))+sd*5.);
     diffuseColor.rgb=mix(vec3(.07,.08,.09),metal*.8,lm);metalnessFactor=mix(.25,.55,lm);roughnessFactor=mix(.1,.35,lm);
     totalEmissiveRadiance+=(1.-lm)*step(.25,sh)*mix(vec3(1.,.86,.66),vec3(.92,.95,1.),step(.7,sh))*(.035+uNight*.6);}
    float crown=kind<.5?smoothstep(.972,.988,vT.z)*step(110.,vTop):0.;totalEmissiveRadiance+=uNight*crown*vec3(.85,.93,1.)*.9;}
   if(vG<.999){/* 建設中の上の3階ほど: 本物の現場と同じく、むき出しのコンクリートの床と柱、白っぽい養生シート。夜は作業灯 */
    float zt=vTop-vT.y;float band=1.-smoothstep(12.,13.,zt);float fl2=fract(vT.y/4.2);float slab=1.-smoothstep(.07,.11,fl2);
    float col=smoothstep(.9,.95,abs(fract(vT.x*.5)-.5)*2.);float sheet=step(.35,fract(sd*4.1))*step(4.2,zt);
    vec3 bc=mix(vec3(.15,.15,.14),vec3(.66,.65,.62)*(.9+.2*rh(floor(vec2(vT.x,vT.y/4.2)))),max(slab,col));
    vec2 gq=fract(vec2(vT.x*1.1,vT.y*.3));float sg=step(.95,max(gq.x,gq.y));vec3 sc=mix(vec3(.8,.82,.8),vec3(.62,.64,.62),sg)*(.93+.1*rh(floor(vec2(vT.x*1.1,vT.y*.3))+sd));
    bc=mix(bc,sc,sheet);diffuseColor.rgb=mix(diffuseColor.rgb,bc,band);metalnessFactor*=1.-band;roughnessFactor=mix(roughnessFactor,.92,band);
    float wl=slab*step(.55,rh(floor(vec2(vT.x*.7,vT.y/4.2))+sd*3.));
    totalEmissiveRadiance*=1.-band;totalEmissiveRadiance+=band*uNight*(wl*vec3(1.,.92,.75)*.8+(1.-max(slab,col))*mix(vec3(1.,.85,.6)*.07,vec3(.9,.92,.9)*.05,sheet));}}`)
  .replace('#include <common>','#include <common>\nvarying vec3 vWP;');
  s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vWP;').replace('#include <project_vertex>','#include <project_vertex>\nvWP=(modelMatrix*instanceMatrix*vec4(transformed,1.)).xyz;')};
 const TINT=['#557488','#8797a3','#9a8a70','#527f7a'].map(C),POD=C('#cdc4b5'),TER=C('#d9d6cf');
 const lists={s:[],p:[],t:[],r:[],q:[]};
 for(const[b,x,z,w,d,ang,base,H,yr,ci]of RN){const sd=(b*.6180339)%1;
  if(H>=55){const ph=Math.min(18,H*.18);lists.p.push({x,z,y:base,w:w*.94,d:d*.94,h:ph,ang,R:[yr,sd,.5<sd?1:0,1],c:POD});
   const tw=Math.min(w*.62,Math.max(22,H*.32)),td=Math.min(d*.66,tw);lists[H>110?(sd<.45?'q':'s'):(sd>.72?'r':'p')].push({x,z,y:base,w:tw,d:Math.max(14,td),h:H,ang,R:[yr,sd,0,0],c:TINT[ci]})}
  else lists.t.push({x,z,y:base,w:w*.9,d:d*.9,h:H,ang,R:[yr,sd,sd<.6?1:0,2],c:sd<.5?TER:TINT[ci]})}
 /* 工事中の仮囲い: 本物の建設現場と同じく、敷地を高さ3mの白い鋼板の塀で囲む。古いビルが消える少し前から、新しいビルができあがるまで */
 {const hg=new T.CylinderGeometry(Math.SQRT1_2,Math.SQRT1_2,1,4,1,true).rotateY(PI/4).translate(0,.5,0),n=RN.length,ay=new Float32Array(n);
  const hm=new T.MeshStandardMaterial({color:C('#eceeeb'),roughness:.75,side:T.DoubleSide});hm.customProgramCacheKey=()=>'hoard';
  hm.onBeforeCompile=sh=>{sh.uniforms.uRY=U.ry;sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nattribute float aY;uniform float uRY;varying float vHy;')
   .replace('#include <begin_vertex>','#include <begin_vertex>\nvHy=position.y;if(uRY<aY-.5||uRY>aY+1.85)transformed=vec3(0.);');
   sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nvarying float vHy;').replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\ndiffuseColor.rgb*=1.-.12*step(.93,vHy)-.08*step(vHy,.04);')};
  const hb=new T.InstancedMesh(hg,hm,n),Oh=new T.Object3D();
  RN.forEach(([b,x,z,w,d,ang,base,H,yr,ci,e],i)=>{const m=Math.max(1,Math.min(3,(e||0)));Oh.position.set(x,base,z);Oh.rotation.set(0,-ang,0);Oh.scale.set(w+2*m,3,d+2*m);Oh.updateMatrix();hb.setMatrixAt(i,Oh.matrix);ay[i]=yr});
  hg.setAttribute('aY',new T.InstancedBufferAttribute(ay,1));hb.frustumCulled=false;renew.g.add(hb)}

 /* 敷地: 建物のまわりの、道路の手前までの石張りの広場と、縁の植え込みの木。建ち上がってから現れる(本物の公開空地と同じく、歩道側に木を並べる) */
 {const n=RN.length,pg=new T.BoxGeometry(1,.4,1).translate(0,-.12,0),ay=new Float32Array(n);
  const pm=new T.MeshStandardMaterial({color:C('#c4beb2'),roughness:.88});pm.customProgramCacheKey=()=>'lotpave';
  pm.onBeforeCompile=sh=>{sh.uniforms.uRY=U.ry;sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nattribute float aY;uniform float uRY;varying vec3 vWq;')
   .replace('#include <begin_vertex>','#include <begin_vertex>\nif(uRY<aY+1.7)transformed=vec3(0.);').replace('#include <project_vertex>','#include <project_vertex>\nvWq=(modelMatrix*instanceMatrix*vec4(transformed,1.)).xyz;');
   sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vWq;').replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\nvec2 tq=fract(vWq.xz/1.2);float jt=step(.94,max(tq.x,tq.y));diffuseColor.rgb*=(.93+.1*fract(sin(dot(floor(vWq.xz/1.2),vec2(12.9,78.2)))*437.5))*(1.-.18*jt);')};
  const pv=new T.InstancedMesh(pg,pm,n),Op=new T.Object3D(),TL=[];seed=777;
  RN.forEach(([b,x,z,w,d,ang,base,H,yr,ci,e],i)=>{e=e||0;Op.position.set(x,base,z);Op.rotation.set(0,-ang,0);Op.scale.set(w+2*e,1,d+2*e);Op.updateMatrix();pv.setMatrixAt(i,Op.matrix);ay[i]=yr;
   if(e<3)return;const c=Math.cos(-ang),s=Math.sin(-ang),hw=w/2+e*.55,hd=d/2+e*.55,step=8.5;
   for(const[ax,L,u0,v0,du,dv]of[[0,2*hw,-hw,-hd,1,0],[0,2*hw,-hw,hd,1,0],[1,2*hd,-hw,-hd,0,1],[1,2*hd,hw,-hd,0,1]]){const k=Math.max(1,Math.floor(L/step));
    for(let j=0;j<=k;j++){if(TL.length>=1400)break;const t=j/k*L,u=u0+du*t,v=v0+dv*t;if(rnd()<.18)continue;TL.push([x+u*c+v*s,base,z-u*s+v*c,rr(2.4,3.4),yr])}}});
  pg.setAttribute('aY',new T.InstancedBufferAttribute(ay,1));pv.frustumCulled=false;pv.receiveShadow=true;renew.g.add(pv);
  if(TL.length){const tg=mergeC([[new T.CylinderGeometry(.13,.18,2.2,6).translate(0,1.1,0),'#5b4a3a'],[new T.IcosahedronGeometry(1,1).scale(1,1.15,1).translate(0,3.1,0),'#ffffff']]);
   const tm=new T.MeshStandardMaterial({vertexColors:true,roughness:.9});tm.customProgramCacheKey=()=>'lottree';const ty=new Float32Array(TL.length);
   tm.onBeforeCompile=sh=>{sh.uniforms.uRY=U.ry;sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nattribute float aY;uniform float uRY;')
    .replace('#include <begin_vertex>','#include <begin_vertex>\ntransformed*=smoothstep(aY+1.7,aY+3.,uRY);')};
   const tmesh=new T.InstancedMesh(tg,tm,TL.length),tc=new T.Color();
   TL.forEach(([x,y,z,r,yr],i)=>{Op.position.set(x,y,z);Op.rotation.set(0,rnd()*6.28,0);Op.scale.set(r*.5,r*.42,r*.5);Op.updateMatrix();tmesh.setMatrixAt(i,Op.matrix);tc.setHSL(rr(.24,.32),rr(.32,.48),rr(.24,.34));tmesh.setColorAt(i,tc);ty[i]=yr});
   tg.setAttribute('aY',new T.InstancedBufferAttribute(ty,1));tmesh.frustumCulled=false;tmesh.castShadow=true;renew.g.add(tmesh)}}

 /* 跡地の街区: 区画いっぱいの石張りの広場、駅側の芝生の広場と木立、外周の並木。建物ができあがってから現れる */
 if(OE){const c=Math.cos(OE.a),s=Math.sin(OE.a),W=(u,v)=>[OE.x+u*c-v*s,OE.z+u*s+v*c],g0=groundY(OE.x,OE.z),yr=OE.yr+OE.b.length*.6;
  const sm=(col,key,top)=>{const m=new T.MeshStandardMaterial({color:C(col),roughness:.9});m.customProgramCacheKey=()=>key;
   m.onBeforeCompile=sh=>{sh.uniforms.uRY=U.ry;sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nuniform float uRY;varying vec3 vWq;')
    .replace('#include <begin_vertex>','#include <begin_vertex>\nif(uRY<'+yr.toFixed(1)+'+1.7)transformed=vec3(0.);').replace('#include <project_vertex>','#include <project_vertex>\nvWq=(modelMatrix*vec4(transformed,1.)).xyz;');
    sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vWq;').replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\n'+(top?'diffuseColor.rgb*=.86+.22*fract(sin(dot(floor(vWq.xz/1.6),vec2(12.9,78.2)))*437.5);':'vec2 tq=fract(vWq.xz/1.2);diffuseColor.rgb*=(.93+.1*fract(sin(dot(floor(vWq.xz/1.2),vec2(12.9,78.2)))*437.5))*(1.-.18*step(.94,max(tq.x,tq.y)));'))};return m};
  const slab=new T.Mesh(new T.BoxGeometry(OE.w-2,.5,OE.d-2).translate(0,-.15,0),sm('#c9c3b7','oepave',0));slab.position.set(OE.x,g0,OE.z);slab.rotation.y=-OE.a;slab.receiveShadow=true;renew.g.add(slab);
  const[lu,lv,lw,ld]=OE.lawn,[lx,lz]=W(lu,lv);const lawn=new T.Mesh(new T.BoxGeometry(lw,.5,ld).translate(0,-.08,0),sm('#5f7f43','oelawn',1));lawn.position.set(lx,g0,lz);lawn.rotation.y=-OE.a;lawn.receiveShadow=true;renew.g.add(lawn);
  const TP=[],hw=OE.w/2-3.5,hd=OE.d/2-3.5;seed=9191;
  for(const[u0,v0,du,dv,L]of[[-hw,-hd,1,0,2*hw],[-hw,hd,1,0,2*hw],[-hw,-hd,0,1,2*hd],[hw,-hd,0,1,2*hd]]){const k=Math.floor(L/8);for(let j=0;j<=k;j++){const t=j/k*L;TP.push([u0+du*t,v0+dv*t])}}
  for(let u=lu-lw/2-4;u<=lu+lw/2+4;u+=9)for(const v of[lv-ld/2-5,lv+ld/2+5])TP.push([u+rr(-1,1),v+rr(-1,1)]);
  for(let k=0;k<14;k++)TP.push([lu+rr(-.45,.45)*lw,lv+rr(-.45,.45)*ld]);
  const tg=mergeC([[new T.CylinderGeometry(.15,.21,2.6,6).translate(0,1.3,0),'#5b4a3a'],[new T.IcosahedronGeometry(1,1).scale(1,1.15,1).translate(0,3.6,0),'#ffffff']]);
  const tm=new T.MeshStandardMaterial({vertexColors:true,roughness:.9});tm.customProgramCacheKey=()=>'oetree';
  tm.onBeforeCompile=sh=>{sh.uniforms.uRY=U.ry;sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nuniform float uRY;').replace('#include <begin_vertex>','#include <begin_vertex>\ntransformed*=smoothstep('+(yr+1.7).toFixed(1)+','+(yr+3.5).toFixed(1)+',uRY);')};
  const tmesh=new T.InstancedMesh(tg,tm,TP.length),tc=new T.Color(),Ot=new T.Object3D();
  TP.forEach(([u,v],i)=>{const[x,z]=W(u,v),r=rr(2.6,3.6);Ot.position.set(x,g0+.1,z);Ot.rotation.set(0,rnd()*6.28,0);Ot.scale.set(r*.55,r*.45,r*.55);Ot.updateMatrix();tmesh.setMatrixAt(i,Ot.matrix);tc.setHSL(rr(.24,.32),rr(.32,.48),rr(.24,.34));tmesh.setColorAt(i,tc)});
  tmesh.frustumCulled=false;tmesh.castShadow=true;renew.g.add(tmesh)}
 const O=new T.Object3D();
 for(const[key,geo]of[['s',gStep],['p',gPlain],['t',gTer],['r',gRound],['q',gTaper]]){const L=lists[key];if(!L.length)continue;
  const g=geo.clone(),aR=new Float32Array(L.length*4);const m=new T.InstancedMesh(g,mat,L.length);
  L.forEach((o,i)=>{O.position.set(o.x,o.y-.4,o.z);O.rotation.set(0,-o.ang,0);O.scale.set(o.w,o.h,o.d);O.updateMatrix();m.setMatrixAt(i,O.matrix);m.setColorAt(i,o.c);aR.set(o.R,i*4)});
  g.setAttribute('aR',new T.InstancedBufferAttribute(aR,4));m.frustumCulled=false;m.castShadow=false;m.receiveShadow=true;renew.g.add(m)}
 // 屋上の庭の木(庭のある屋根だけ。建ってから少しして現れる)
 {const TR=[];const put=(o,top,hw,hd,ex)=>{const c=Math.cos(-o.ang),s=Math.sin(-o.ang);let n=Math.min(9,Math.max(2,Math.round(hw*hd/90)));
   for(let k=0;k<n*3&&TR.length<480;k++){const u=(rnd()*2-1)*(hw-3),v=(rnd()*2-1)*(hd-3);if(ex&&Math.abs(u)<ex[0]+3&&Math.abs(v)<ex[1]+3)continue;
    TR.push([o.x+u*c+v*s,top,o.z-u*s+v*c,rr(2.2,3.6),o.R[0]]);if(--n<=0)break}};
  seed=4242;
  const tw=new Map();for(const o of[...lists.s,...lists.p,...lists.r,...lists.q])if(o.R[3]===0)tw.set(o.x+','+o.z,o);
  for(const o of lists.p)if(o.R[3]===1&&o.R[2]){const t=tw.get(o.x+','+o.z);put(o,o.y-.4+o.h,o.w*.93/2,o.d*.93/2,t?[t.w/2,t.d/2]:null)}
  for(const o of lists.t)if(o.R[2])put(o,o.y-.4+o.h,o.w*.8/2,o.d*.8/2,null);
  if(TR.length){const tg=new T.IcosahedronGeometry(1,1);tg.translate(0,.85,0);const tm=new T.MeshStandardMaterial({color:0xffffff,roughness:.9,metalness:0});tm.customProgramCacheKey=()=>'rtree';
   const ay=new Float32Array(TR.length);tm.onBeforeCompile=sh=>{sh.uniforms.uRY=U.ry;sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nattribute float aY;uniform float uRY;')
    .replace('#include <begin_vertex>','#include <begin_vertex>\nfloat gt=smoothstep(aY+1.4,aY+2.6,uRY);transformed*=gt;')};
   const tmesh=new T.InstancedMesh(tg,tm,TR.length),tc=new T.Color();
   TR.forEach(([x,y,z,r,yr],i)=>{O.position.set(x,y,z);O.rotation.set(0,rnd()*6.28,0);O.scale.set(r,r*rr(.8,1.15),r);O.updateMatrix();tmesh.setMatrixAt(i,O.matrix);tc.setHSL(rr(.24,.33),rr(.35,.5),rr(.2,.3));tmesh.setColorAt(i,tc);ay[i]=yr});
   tg.setAttribute('aY',new T.InstancedBufferAttribute(ay,1));tmesh.frustumCulled=false;renew.g.add(tmesh)}}
 /* 屋上の設備: 本物の中低層ビルと同じく、屋上の角にエレベーターの機械室(階段室)と、空調の室外機の列。庭のない屋上だけ */
 {const RQ=[];for(const o of lists.t)if(!o.R[2]){const hw=o.w*.4,hd=o.d*.4;if(hw<10||hd<6)continue;const c=Math.cos(-o.ang),s=Math.sin(-o.ang),f=o.R[1]<.5?1:-1,u=f*(hw-3.4),v=hd-2.8;
   RQ.push([o.x+u*c+v*s,o.y-.4+o.h,o.z-u*s+v*c,-o.ang+(f<0?PI:0),o.R[0]])}
  if(RQ.length){const Bx=(x,y,z)=>new T.BoxGeometry(x,y,z),hv=[];for(let k=0;k<3;k++){const x=-6.4-k*2.4;hv.push([Bx(1.9,1.4,1.1).translate(x,.7,.2),'#b8bbba'],[new T.CylinderGeometry(.42,.42,.04,14).translate(x,1.42,.2),'#2a2e31'],[Bx(1.9,.25,.08).translate(x,.4,-.38),'#8d9190'])}
   const qg=mergeC([[Bx(5.6,3.4,4).translate(0,1.7,0),'#c9c6be'],[Bx(1.,2.1,.06).translate(-1.2,1.05,-2.03),'#6d7276'],[Bx(5.7,.15,4.1).translate(0,3.45,0),'#a8a59e'],
    [Bx(.12,1.1,.12).translate(1.8,4.05,1.2),'#8a8f92'],...hv,[Bx(8.,.12,.12).translate(-8.8,.06,-.9),'#6f6b63']]);
   const qm=new T.MeshStandardMaterial({vertexColors:true,roughness:.85,metalness:.08});qm.customProgramCacheKey=()=>'rmech';
   qm.onBeforeCompile=sh=>{sh.uniforms.uRY=U.ry;sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nattribute float aY;uniform float uRY;')
    .replace('#include <begin_vertex>','#include <begin_vertex>\nfloat gt=step(aY+.8,uRY);transformed*=gt;')};
   const ay=new Float32Array(RQ.length),qmesh=new T.InstancedMesh(qg,qm,RQ.length);
   RQ.forEach(([x,y,z,r,yr],i)=>{O.position.set(x,y,z);O.rotation.set(0,r,0);O.scale.set(1,1,1);O.updateMatrix();qmesh.setMatrixAt(i,O.matrix);ay[i]=yr});
   qg.setAttribute('aY',new T.InstancedBufferAttribute(ay,1));qmesh.frustumCulled=false;qmesh.receiveShadow=true;renew.g.add(qmesh)}}
 // 建てている間のタワークレーン(黄色と白の柱と腕)と、高いビルの屋上の赤い航空障害灯(60m以上、夜に点滅)
 {const tall=[...lists.s,...lists.p,...lists.t,...lists.r,...lists.q].filter(o=>o.R[3]!==1&&o.h>=40);
  const cg=(()=>{const pos=[],aj=[],idx=[];const bx=(x0,x1,y0,y1,z0,z1,j)=>{const b=pos.length/3;for(const y of[y0,y1])for(const[x,z]of[[x0,z0],[x1,z0],[x1,z1],[x0,z1]]){pos.push(x,y,z);aj.push(j)}
    for(let i=0;i<4;i++){const a=b+i,c=b+(i+1)%4;idx.push(a,c,a+4,c,c+4,a+4)}idx.push(b+4,b+5,b+6,b+4,b+6,b+7)};
   bx(-1.1,1.1,0,1,-1.1,1.1,0);bx(-14,48,-.6,.8,-.9,.9,1);bx(-14,-6,-2.5,-.6,-1.8,1.8,1);bx(-.9,.9,.8,9,-.9,.9,1);
   const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('aJ',new T.Float32BufferAttribute(aj,1));g.setIndex(idx);g.computeVertexNormals();return g})();
  const n=tall.length,ci=new Float32Array(n*4),cm=new T.InstancedMesh(cg,new T.ShaderMaterial({fog:true,uniforms:T.UniformsUtils.merge([T.UniformsLib.fog,{}]),
   vertexShader:`#include <fog_pars_vertex>
attribute float aJ;attribute vec4 aC;uniform float uRY;varying float vJ,vY;varying vec3 vL,vV;void main(){float g=smoothstep(aC.x-.3,aC.x+1.7,uRY);vec3 p=position;float top=g*aC.y+14.;
    if(g<.002||g>.995){gl_Position=vec4(0.,0.,2.,1.);return;}if(aJ<.5)p.y*=top;else p.y+=top;vJ=aJ;vY=p.y;vL=vec3(p.x,aJ<.5?p.y:p.y-top,p.z);vec4 mvPosition=viewMatrix*modelMatrix*instanceMatrix*vec4(p,1.);vV=mvPosition.xyz;gl_Position=projectionMatrix*mvPosition;
#include <fog_vertex>
}`,
   fragmentShader:`#include <fog_pars_fragment>
uniform float uN;varying float vJ,vY;varying vec3 vL,vV;
/* 本物のタワークレーンと同じく、塔と腕は鉄骨の格子(すき間から向こうが見える)。色は塔も腕も黄色、後ろのおもりはコンクリートの灰色。日の当たり方で面の明るさを変える */
void main(){vec3 n=normalize(cross(dFdx(vV),dFdy(vV)));float sh=.55+.45*abs(dot(n,normalize(vec3(.35,.85,.4))));
 float cw=step(vL.x,-6.)*step(vL.y,-.55)*step(.5,vJ);
 float u,v,hw;if(vJ<.5){u=abs(vL.x)>1.05?vL.z:vL.x;v=vL.y;hw=1.1;}else{u=abs(vL.z)>.85?vL.y-.1:vL.z;v=vL.x;hw=.7;}
 float ch=step(hw-.18,abs(u));float dg=abs(fract((v+u)/(hw*2.))-.5)*2.;float d2=abs(fract((v-u)/(hw*2.))-.5)*2.;float bar=max(step(.88,max(dg,d2)),step(.9,abs(fract(v/(hw*2.))-.5)*2.));
 float lat=max(ch,bar);float px=fwidth(v);if(cw<.5&&vY>.9&&px<.35&&lat<.5)discard;
 vec3 c=mix(vec3(.93,.7,.1),vec3(.55,.55,.53),cw)*sh*(1.-uN*.8);gl_FragColor=vec4(c,1.);
#include <fog_fragment>
}`}),n);cm.material.uniforms.uRY=U.ry;cm.material.uniforms.uN=U.night;
  tall.forEach((o,i)=>{const a=-o.ang+(o.R[1]*6.28),c=Math.cos(-o.ang),s=Math.sin(-o.ang),ox=o.w*.5+5;O.position.set(o.x+c*ox,o.y,o.z-s*ox);O.rotation.set(0,a,0);O.scale.set(1,1,1);O.updateMatrix();cm.setMatrixAt(i,O.matrix);ci.set([o.R[0],o.h,0,0],i*4)});
  cg.setAttribute('aC',new T.InstancedBufferAttribute(ci,4));cm.frustumCulled=false;renew.g.add(cm);
  /* クレーンの赤い灯: 本物の高いタワークレーンと同じく、塔のてっぺんと腕の先に赤い灯。夜だけ、建物の灯と同じ間隔で点滅。クレーンが伸びるのに合わせて上がる */
  {const cp=[],cy=[],ch=[],co=[];tall.forEach(o=>{const a=-o.ang+(o.R[1]*6.28),c=Math.cos(-o.ang),s=Math.sin(-o.ang),ox=o.w*.5+5,bx=o.x+c*ox,bz=o.z-s*ox,ca=Math.cos(a),sa=Math.sin(a);
    for(const[lx,oy]of[[0,23.2],[48,15]]){cp.push(bx+lx*ca,o.y,bz-lx*sa);cy.push(o.R[0]);ch.push(o.h);co.push(oy)}});
   const kg=new T.BufferGeometry();kg.setAttribute('position',new T.Float32BufferAttribute(cp,3));kg.setAttribute('aY',new T.Float32BufferAttribute(cy,1));kg.setAttribute('aH',new T.Float32BufferAttribute(ch,1));kg.setAttribute('aO',new T.Float32BufferAttribute(co,1));
   const kp=new T.Points(kg,new T.ShaderMaterial({uniforms:{uRY:U.ry,uN:U.night,uT:U.time,uS:{value:dotTex}},transparent:true,depthWrite:false,blending:T.AdditiveBlending,
    vertexShader:`attribute float aY,aH,aO;uniform float uRY,uT;varying float vA;void main(){float g=smoothstep(aY-.3,aY+1.7,uRY);float on=step(.002,g)*step(g,.995);vec3 p=position;p.y+=g*aH+aO;
     vec4 mv=modelViewMatrix*vec4(p,1.);float ph=fract(uT*.667);vA=on*smoothstep(0.,.16,ph)*(1.-smoothstep(.26,.6,ph));gl_PointSize=on*clamp(2200./-mv.z,2.,9.);gl_Position=projectionMatrix*mv;}`,
    fragmentShader:`uniform sampler2D uS;uniform float uN;varying float vA;void main(){float a=texture2D(uS,gl_PointCoord).a*vA*(.08+uN*.45);gl_FragColor=vec4(vec3(1.,.1,.06)*a,1.);}`}));kp.frustumCulled=false;renew.g.add(kp)}
  // 航空障害灯: 60m以上は屋上の四隅に赤い灯(航空法51条)。東京の夜景と同じく全部いっしょに点滅させる
  const TS={s:.42,q:.58,r:.86,p:.93,t:.8};for(const k in lists)for(const o of lists[k])o.ts=TS[k];
  const hi=tall.filter(o=>o.h>=60),pp=new Float32Array(hi.length*12),py=new Float32Array(hi.length*4);
  hi.forEach((o,i)=>{const a=-o.ang,c=Math.cos(a),sn=Math.sin(a),hx=o.w*o.ts*.42,hz=o.d*o.ts*.42;[[1,1],[1,-1],[-1,1],[-1,-1]].forEach(([u,v],j)=>{const lx=u*hx,lz=v*hz;pp.set([o.x+lx*c+lz*sn,o.y+o.h+1.2,o.z-lx*sn+lz*c],(i*4+j)*3);py[i*4+j]=o.R[0]})});
  const ag=new T.BufferGeometry();ag.setAttribute('position',new T.BufferAttribute(pp,3));ag.setAttribute('aY',new T.BufferAttribute(py,1));
  const ap=new T.Points(ag,new T.ShaderMaterial({uniforms:{uRY:U.ry,uN:U.night,uT:U.time,uS:{value:dotTex}},transparent:true,depthWrite:false,blending:T.AdditiveBlending,
   vertexShader:`attribute float aY;uniform float uRY,uT;varying float vA;void main(){float on=step(aY+1.7,uRY);vec4 mv=modelViewMatrix*vec4(position,1.);float ph=fract(uT*.667);vA=on*smoothstep(0.,.16,ph)*(1.-smoothstep(.26,.6,ph));
    gl_PointSize=on*clamp(2200./-mv.z,2.,8.);gl_Position=projectionMatrix*mv;}`,
   fragmentShader:`uniform sampler2D uS;uniform float uN;varying float vA;void main(){float a=texture2D(uS,gl_PointCoord).a*vA*(.1+uN*.5);gl_FragColor=vec4(vec3(1.,.1,.06)*a,1.);}`}));
  ap.frustumCulled=false;renew.g.add(ap)}
 // 建て替えの順(古い年から)。消す今の建物の番号
 renew.order=RN.map(r=>[r[8],r[0]]).sort((a,b)=>a[0]-b[0]);
})();
// ソーラーの屋根のうち、建て替わる建物に載っていたものは、建て替えの年に消す
(()=>{const mesh=solar.g.children[0];if(!mesh||!RN.length)return;const p=mesh.geometry.attributes.position.array,n=p.length/9,ay=new Float32Array(p.length/3);
 const R=RN.map(([b,x,z,w,d,a,,,yr])=>({x,z,c:Math.cos(a),s:Math.sin(a),hw:w/2+3,hd:d/2+3,yr}));
 for(let t=0;t<n;t++){const cx=(p[t*9]+p[t*9+3]+p[t*9+6])/3,cz=(p[t*9+2]+p[t*9+5]+p[t*9+8])/3;let y=0;
  for(const r of R){const dx=cx-r.x,dz=cz-r.z;if(Math.abs(dx)>200||Math.abs(dz)>200)continue;const u=dx*r.c+dz*r.s,v=-dx*r.s+dz*r.c;if(Math.abs(u)<r.hw&&Math.abs(v)<r.hd){y=r.yr;break}}
  ay[t*3]=ay[t*3+1]=ay[t*3+2]=y}
 mesh.geometry.setAttribute('aRY',new T.BufferAttribute(ay,1));const m=mesh.material,ob=m.onBeforeCompile;
 m.onBeforeCompile=s=>{ob(s);s.uniforms.uRY=U.ry;s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute float aRY;uniform float uRY;').replace('#include <begin_vertex>','#include <begin_vertex>\nif(aRY>0.&&uRY>aRY-.3)transformed=vec3(0.);')}})();

/* ①: 大江戸温泉物語の跡地は、今も使い道が決まっていない更地。本物の空き地と同じく、白い仮囲いで囲っておく(③では建物が建つ少し前に消える) */
if(OE){const vac=item({p:1,y:2026,name:'大江戸温泉物語の跡地(計画未定)',fact:'青海の約3haの都有地。2021年9月に閉館して建物を取り壊し、都へ返された。都は2023年11月の都議会で「適切な処分に向けて検討」と答えたが、何を建てるか・いつかはまだ決まっていない(報道による)。①では更地のまま',lab:V(OE.x,40,OE.z),view:vw(OE.x,10,OE.z,-260,230,-300)});
 vac.noScale=true;const c=Math.cos(OE.a),s=Math.sin(OE.a),hw=OE.w/2-1.5,hd=OE.d/2-1.5,P=[[-hw,-hd],[hw,-hd],[hw,hd],[-hw,hd]];
 const fm=new T.MeshStandardMaterial({color:C('#eceeeb'),roughness:.75,side:T.DoubleSide});fm.customProgramCacheKey=()=>'oefence';
 fm.onBeforeCompile=sh=>{sh.uniforms.uRY=U.ry;sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nuniform float uRY;varying float vHy;').replace('#include <begin_vertex>','#include <begin_vertex>\nvHy=position.y;if(uRY>'+(OE.yr-.5).toFixed(1)+')transformed=vec3(0.);');
  sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nvarying float vHy;').replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\ndiffuseColor.rgb*=1.-.12*step(2.8,vHy)-.08*step(vHy,.1);')};
 for(let i=0;i<4;i++){const[a,b]=[P[i],P[(i+1)%4]],L=Math.hypot(b[0]-a[0],b[1]-a[1]),mu=(a[0]+b[0])/2,mv=(a[1]+b[1])/2,x=OE.x+mu*c-mv*s,z=OE.z+mu*s+mv*c;
  const f=new T.Mesh(new T.PlaneGeometry(L,3).translate(0,1.5,0),fm);f.position.set(x,groundY(x,z),z);f.rotation.y=-Math.atan2((b[1]-a[1])*c+(b[0]-a[0])*s,(b[0]-a[0])*c-(b[1]-a[1])*s);vac.g.add(f)}}
// 未来のタブだけの空: 昼の青いグラデーションと雲、夜の星と月と街明かりの空、昼夜を切り替えたときは数秒だけ夕焼け(朝焼け)になる
// 不透明の一番先に描く(建物より前に描いて上書きされる)。地平線ちかくは透明にして、kuroの霧と背景の色がそのまま見えるようにする(遠くの建物とつなぎ目が出ない)
const sky=(()=>{
 const L=c=>C(c);
 const u={uDay:{value:1},uK:{value:0},uT:U.time,uDusk:{value:0},uDir:{value:-1},
  uZD:{value:L('#5d8fc7')},uMD:{value:L('#a9c3dc')},uZN:{value:L('#03081a')},uGN:{value:L('#3a3340')},
  uSet:{value:L('#ff8a48')},uPink:{value:L('#d87a8a')},
  uSun:{value:V(-.45,.75,.35).normalize()},uMoon:{value:V(.25,.32,-.91).normalize()}};
 const m=new T.ShaderMaterial({uniforms:u,transparent:false,blending:T.CustomBlending,blendSrc:T.SrcAlphaFactor,blendDst:T.OneMinusSrcAlphaFactor,blendSrcAlpha:T.ZeroFactor,blendDstAlpha:T.OneFactor,depthWrite:false,depthTest:false,fog:false,toneMapped:false,side:T.BackSide,
  vertexShader:`varying vec3 vD;void main(){vD=normalize((modelMatrix*vec4(position,1.)).xyz-cameraPosition);vec4 p=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_Position=p.xyww;}`,
  fragmentShader:`uniform float uDay,uK,uT,uDusk,uDir;uniform vec3 uZD,uMD,uZN,uGN,uSet,uPink,uSun,uMoon;varying vec3 vD;
float h3(vec3 p){return fract(sin(dot(p,vec3(127.1,311.7,74.7)))*43758.5453);}
float h2(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float s=0.,a=.5;for(int i=0;i<${MOB?3:4};i++){s+=a*vn(p);p=p*2.03+vec2(1.7,9.2);a*=.5;}return s;}
void main(){vec3 d=normalize(vD);float h=d.y;if(h<-.01)discard;
 float day=uDay,ni=1.-day,dusk=uDusk;
 // 昼: 地平線は白っぽく、上ほど青い
 vec3 cd=mix(uMD,uZD,pow(smoothstep(0.,.9,h),.7));float sd=max(dot(d,uSun),0.);cd+=vec3(1.,.95,.85)*(pow(sd,200.)*.8+pow(sd,12.)*.12);
 // 夜: 東京の空は地平線が街明かりでぼんやり明るい
 vec3 cn=mix(uGN,uZN,smoothstep(0.,.32,h));
 vec3 c=mix(cn,cd,day);
 // 夕焼け: 夜にしたときは西(マイナスx)、昼にしたときは東の空が数秒だけ赤く染まる
 vec2 dx=normalize(d.xz+1e-4);float west=pow(max(dot(dx,normalize(vec2(uDir,.15))),0.),2.);
 float sg=dusk*(.35+.65*west)*exp(-h*5.);c=mix(c,mix(uPink,uSet,exp(-h*9.)),clamp(sg*1.1,0.,1.));
 // 星(明るい星だけ。街明かりで地平線ちかくは見えない)
 vec3 sp=d*220.;vec3 ci=floor(sp);float r=h3(ci);float st=0.;
 if(r>.9988){vec3 o=ci+.5+.35*(vec3(h3(ci+1.3),h3(ci+2.7),h3(ci+5.1))-.5);float dd=length(sp-o);st=(1.-smoothstep(.06,.2,dd))*(.4+.6*fract(r*97.))*(.75+.25*sin(uT*(1.5+r*3.)+r*40.));}
 c+=vec3(.9,.95,1.)*st*ni*smoothstep(.06,.3,h)*1.3;
 // 月(夕方から夜は東の低い空に出る)
 float md=acos(clamp(dot(d,uMoon),-1.,1.));float mo=1.-smoothstep(.0075,.0085,md);
 if(mo>0.&&ni>0.){vec3 mp=d-uMoon;float mar=fbm(mp.xz*900.+7.);c=mix(c,vec3(.95,.93,.86)*(.75+.25*smoothstep(.35,.7,mar)),mo*ni);}c+=vec3(.55,.6,.7)*exp(-md*30.)*.12*ni;
 // 雲(昼は白、夕方は下が赤く、夜は街明かりで鈍く照らされる)
 float cl=0.;if(h>.04&&h<.95){vec2 cu=d.xz/(h+.12)*1.6+vec2(uT*.006,uT*.002);cl=smoothstep(.52,.82,fbm(cu))*smoothstep(.04,.25,h)*(1.-smoothstep(.75,.95,h));}
 vec3 cc=mix(vec3(.13,.12,.15),vec3(.97,.97,.98),day);cc=mix(cc,mix(uSet,vec3(1.,.85,.75),.4),dusk*.6);c=mix(c,cc,cl*mix(.6,.85,day));
 float a=smoothstep(-.005,mix(.05,.35,day),h);a=max(a,clamp(sg,0.,1.)*smoothstep(-.005,.02,h));a=max(a,cl*.8*smoothstep(.04,.2,h));
 gl_FragColor=vec4(c,a*uK);
 #include <colorspace_fragment>
}`});
 const mesh=new T.Mesh(new T.SphereGeometry(4000,48,24),m);mesh.name='future-sky';mesh.frustumCulled=false;mesh.renderOrder=-1000;mesh.visible=false;FUT.scene.add(mesh);if(MOB&&window.REFL_HIDE)REFL_HIDE.push(mesh);
 // 未来のタブの夜だけ、kuroの海に月の光の道(波で揺れる細長いきらめき)を足す。kuroのファイルは変えず、読み込んだ後に水面の色の計算へ1行足すだけ
 const WA='uniform sampler2D tDiffuse;uniform float t,uDay;uniform vec3 uFogC;',WB='c=mix(c,dc,uDay);gl_FragColor=vec4(c,1.);';
 const WADD='c+=uFutK*vec3(.92,.9,.82)*(pow(max(dot(reflect(-V,normalize(vec3(-gx*.3,1.,-gz*.3))),uMoonD),0.),70.)*.5+pow(max(dot(R,uMoonD),0.),300.)*.7);';
 /* v136: 夜の海に映る街の灯りを、本物の東京湾の夜景と同じく縦に長くのびた光の帯に。波で水面が細かく傾くので、灯りの映り込みは手前へ向かって細長くのび、横すじに途切れてゆっくり揺れる。
    映り込みの絵を上下に少しずらして2回読み、明るいほうを残す(未来のタブの夜だけ。速いちらつきにならないよう、ゆっくり動かす) */
 const WR0='vec3 rf=texture2DProj(tDiffuse,uv).rgb;',WR1='{float nk=uFutK*(1.-uDay)*smoothstep(20.,70.,d);/* v169: 200mより近い水面では重ねない。すぐ近くの船や桜が三重に映っていた */if(nk>.01){float fa=1.-.6*near,r1=n(vec2(w.x*.04,d*.22-t*.25)),r2=n(vec2(w.z*.04+7.,d*.3+t*.2));vec4 u1=uv,u2=uv;u1.y+=(.012+.05*r1)*fa*uv.w;u2.y-=(.012+.05*r2)*fa*uv.w;vec3 s1=texture2DProj(tDiffuse,u1).rgb,s2=texture2DProj(tDiffuse,u2).rgb;float br=smoothstep(.25,.8,n(vec2(d*1.6-t*.35,w.x*.01)));rf=mix(rf,max(rf,max(s1,s2)*(.55+.35*br)),nk);}}';
 let wTry=0;const patchWater=()=>{wTry++;let w=null;FUT.scene.traverse(o=>{if(o.isReflector&&o.material&&o.material.fragmentShader)w=o});if(!w)return false;const m=w.material;
  if(!m.fragmentShader.includes(WA)||!m.fragmentShader.includes(WB)){wTry=99;return false}
  m.fragmentShader=m.fragmentShader.replace(WA,'uniform sampler2D tDiffuse;uniform float t,uDay,uFutK;uniform vec3 uFogC,uMoonD;').replace(WB,WADD+WB);if(m.fragmentShader.split(WR0).length===2)m.fragmentShader=m.fragmentShader.replace(WR0,WR0+WR1);
  m.uniforms.uFutK=u.uK;m.uniforms.uMoonD=u.uMoon;m.needsUpdate=true;wTry=99;return true};
 patchWater();
 let lt=null,du=9;
 return {mesh,u,tick(on,dt){if(wTry<60)patchWater();u.uK.value+=((on?1:0)-u.uK.value)*Math.min(1,dt*2.5);if(Math.abs((on?1:0)-u.uK.value)<.003)u.uK.value=on?1:0;
  mesh.visible=u.uK.value>0;u.uDay.value=DAY.value;if(DAY.t!==lt){if(lt!==null){du=0;u.uDir.value=DAY.t<.5?-1:1}lt=DAY.t}if(du<6){du+=dt;u.uDusk.value=sm(du/.35)*(1-sm((du-.6)/4.2))}else u.uDusk.value=0;mesh.position.copy(cam.position);}};
})();
// 今の時刻の太陽: 端末の日時から、お台場(北緯35.63・東経139.78)の太陽の方位と高さを計算(SunCalcと同じ式、外への通信なし)
// 光の向き(kuroの建物・地面・海のきらめき、未来の建物の光)と、空の太陽の位置、建物の影に使う
const SUN=(()=>{const rad=PI/180,LAT=35.63,LNG=139.78;
 const pos=dt=>{const d=dt/864e5-.5+2440588-2451545,M=rad*(357.5291+.98560028*d),Cc=rad*(1.9148*Math.sin(M)+.02*Math.sin(2*M)+.0003*Math.sin(3*M)),L=M+Cc+rad*102.9372+PI,e=rad*23.4397,
  dec=Math.asin(Math.sin(e)*Math.sin(L)),ra=Math.atan2(Math.sin(L)*Math.cos(e),Math.cos(L)),th=rad*(280.16+360.9856235*d)+rad*LNG,H=th-ra,phi=rad*LAT;
  return{alt:Math.asin(Math.sin(phi)*Math.sin(dec)+Math.cos(phi)*Math.cos(dec)*Math.cos(H)),az:Math.atan2(Math.sin(H),Math.cos(H)*Math.sin(phi)-Math.tan(dec)*Math.cos(phi))}};
 // 方位は南から西まわり。世界の向きは x=東、z=南
 const dir=(p,v)=>v.set(-Math.sin(p.az)*Math.cos(p.alt),Math.sin(p.alt),Math.cos(p.az)*Math.cos(p.alt));
 const SU=window.SUNU,FALL=V(-.4,.8,.3).normalize(),sd=FALL.clone(),tmp=V(0,0,0);let p=pos(Date.now()),last=-99,manual=false,chk=0;
 const db=$('#mapday');if(db)db.addEventListener('click',e=>{if(e.isTrusted)manual=true});
 // 影の地図: 太陽の向きから街を見下ろした深さの絵。太陽が動いた・見る場所が変わった・年や案が変わったときだけ描き直す(多くても0.7秒に1回)
 const SZ=MOB?1024:2048,rt=new T.WebGLRenderTarget(SZ,SZ,{depthBuffer:true});rt.depthTexture=new T.DepthTexture(SZ,SZ);rt.depthTexture.minFilter=rt.depthTexture.magFilter=T.NearestFilter;
 const sc=new T.OrthographicCamera(-1,1,1,-1,1,1400),VP=new T.Matrix4(),ctr=V(0,0,0),lastC=V(1e9,0,0),lastD=V(0,0,0);let lastS=0,lastT=-9,dirty=1,shK=0;
 const DUM=new T.DataTexture(new Uint8Array([255,255,255,255]),1,1);DUM.needsUpdate=true;
 if(SU){SU.uShM.value=rt.depthTexture;SU.uShT.value=1/SZ}
 if(/[?&](night|day)(&|=|$)/.test(location.search))manual=true;// ?night ?day で開いたときは自動で切り替えない
 const hide=[];const castable=o=>!(o.isPoints||o.isSprite||o.isLine||o.isReflector||o.name==='future-sky')&&!(o.material&&(Array.isArray(o.material)?false:(o.material.transparent||o.material.depthWrite===false||o.material.side===T.BackSide||o.material.blending!==T.NormalBlending)));
 const shadowPass=S=>{const R=FUT.R,scn=FUT.scene;
  sc.left=sc.bottom=-S;sc.right=sc.top=S;sc.updateProjectionMatrix();sc.position.copy(ctr).addScaledVector(sd,700);sc.up.set(0,1,0);if(Math.abs(sd.y)>.99)sc.up.set(0,0,-1);sc.lookAt(ctr);sc.updateMatrixWorld();
  hide.length=0;scn.traverseVisible(o=>{if((o.isMesh||o.isPoints||o.isLine||o.isSprite)&&!castable(o)){o.visible=false;hide.push(o)}});
  const prev=R.getRenderTarget(),ac=R.autoClear,xr=R.xr.enabled,bg=scn.background,ov=scn.overrideMaterial;R.xr.enabled=false;R.autoClear=true;scn.background=null;
  const on0=SU.uShOn.value;SU.uShM.value=DUM;SU.uShOn.value=0;// 描いている影の地図を自分で読まないように
  R.setRenderTarget(rt);R.clear(true,true,false);R.render(scn,sc);R.setRenderTarget(prev);SU.uShM.value=rt.depthTexture;SU.uShOn.value=on0;R.autoClear=ac;R.xr.enabled=xr;scn.background=bg;
  for(const o of hide)o.visible=true;
  VP.multiplyMatrices(sc.projectionMatrix,sc.matrixWorldInverse);SU.uShVP.value.copy(VP);
  // ずれ止め: 1画素の大きさと太陽の低さに合わせる
  const tx=2*S/SZ,al=Math.max(.09,Math.asin(Math.min(1,sd.y)));SU.uShB.value=tx*(1.2+.9/Math.tan(al))/1399};
 const tick=(dt,t)=>{if(!SU)return;
  if(t-last>1){last=t;p=pos(Date.now());
   // 「昼にする/夜にする」を押していない間は、日の出・日の入りで自動で切り替える
   if(!manual&&db&&++chk>=10){chk=0;const up=p.alt>-.5*rad;if((DAY.t>.5)!==up)db.click()}}
  const up=p.alt>-.5*rad;if(up)dir(p,tmp);else tmp.copy(FALL);if(tmp.y<.06){tmp.y=.06;tmp.normalize()}
  if(tmp.angleTo(sd)>.002){sd.copy(tmp);dirty=1}
  // 建物の明るさに使う向きは、朝夕でも真っ暗にならないよう少しだけ持ち上げる(影の向きは本物のまま)
  SU.uSunD.value.copy(sd);if(SU.uSunD.value.y<.35){SU.uSunD.value.y=.35;SU.uSunD.value.normalize()}
  if(sky&&sky.u)sky.u.uSun.value.copy(up?sd:V(-.45,.75,.35).normalize());
  // 未来の建物を照らすkuroの光も太陽の向きに(夜は元の月の向き)
  if(!tick.L){FUT.scene.traverse(o=>{if(o.isDirectionalLight&&!tick.L){tick.L=o;tick.P0=o.position.clone()}})}
  if(tick.L){if(DAY.value>.5)tick.L.position.copy(sd).multiplyScalar(110);else tick.L.position.copy(tick.P0)}
  // 影の強さは昼の明るさに合わせ、夜は消す
  shK+=((DAY.value>.02?1:0)-shK)*Math.min(1,dt*2);SU.uShOn.value=shK*DAY.value*sm((sd.y-.03)/.12);if(SU.uShOn.value<.01)return;
  const ct=MAP.ctl&&MAP.ctl.target?MAP.ctl.target:ctr,dist=cam.position.distanceTo(ct),S=Math.min(350,Math.max(25,dist*.75));
  if(ct.distanceTo(lastC)>S*.2||Math.abs(S-lastS)>lastS*.2)dirty=1;
  const yk=(FUT.S&&(FUT.S.override??FUT.S.year))||0;if(yk!==tick.y){tick.y=yk;dirty=1}
  /* v161: 動かしている間は影の地図を描き直さない(描き直しは街全体をもう1回描くので、iPhoneで動かしている最中に0.7秒ごとのカクつきになっていた)。止めて約0.35秒たったら描き直す */
  {const cp=cam.position;if(!tick.cp){tick.cp=cp.clone();tick.mv=t}if(cp.distanceToSquared(tick.cp)>1e-6){tick.cp.copy(cp);tick.mv=t}}
  if(dirty&&t-lastT>.7&&t-tick.mv>.35){dirty=0;lastT=t;ctr.copy(ct);lastC.copy(ct);lastS=S;try{shadowPass(S)}catch(e){console.error('shadow',e);SU.uShOn.value=0;tick.off=1}}};
 // 未来の建物(三次元の普通の材質)にも影: 太陽からの直接の光だけを影で弱める
 if(SU)SU.uVI={value:new T.Matrix4()};
 const SHS='uniform sampler2D uShM;uniform mat4 uShVP,uVI;uniform float uShOn,uShB,uShT;\nfloat futShd2(vec3 p){if(uShOn<.01)return 1.;vec4 c=uShVP*vec4(p,1.);vec3 q=c.xyz/c.w*.5+.5;float f=smoothstep(0.,.06,min(min(q.x,1.-q.x),min(q.y,1.-q.y)));if(f<=0.||q.z>=1.)return 1.;float z=q.z-uShB,s=0.;\n s+=step(z,texture2D(uShM,q.xy+vec2(-.5,-.5)*uShT).r);s+=step(z,texture2D(uShM,q.xy+vec2(.5,-.5)*uShT).r);s+=step(z,texture2D(uShM,q.xy+vec2(-.5,.5)*uShT).r);s+=step(z,texture2D(uShM,q.xy+vec2(.5,.5)*uShT).r);return mix(1.,s*.25,f);}\n';
 const inject=s=>{if(!s.fragmentShader.includes('#include <lights_fragment_end>')||!s.fragmentShader.includes('vViewPosition'))return;Object.assign(s.uniforms,{uShM:SU.uShM,uShVP:SU.uShVP,uVI:SU.uVI,uShOn:SU.uShOn,uShB:SU.uShB,uShT:SU.uShT});
  s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\n'+SHS).replace('#include <lights_fragment_end>','#include <lights_fragment_end>\n{float shd=mix(1.,futShd2((uVI*vec4(-vViewPosition,1.)).xyz),uShOn);reflectedLight.directDiffuse*=shd;reflectedLight.directSpecular*=shd;}')};
 const wrap=m=>{if(!m||m.__sh||m.transparent||!(m.isMeshStandardMaterial||m.isMeshLambertMaterial||m.isMeshPhongMaterial))return;m.__sh=1;const ob=m.onBeforeCompile,k0=m.customProgramCacheKey();
  m.onBeforeCompile=function(s,r){ob.call(this,s,r);try{inject(s)}catch(e){console.error('shadow inject',e)}};m.customProgramCacheKey=()=>k0+'|sh';m.needsUpdate=true};
 const wrapAll=()=>FUT.scene.traverse(o=>{if(o.isMesh)(Array.isArray(o.material)?o.material:[o.material]).forEach(wrap)});
 if(SU){wrapAll();let wa=0;const t0=tick,t1=(dt,t)=>{SU.uVI.value.copy(cam.matrixWorld);if(t-wa>5){wa=t;wrapAll()}t0(dt,t)};return{tick:(dt,t)=>{if(!t0.off)t1(dt,t)},mark:()=>{dirty=1},pos,dir}}
 return{tick:(dt,t)=>{if(!tick.off)tick(dt,t)},mark:()=>{dirty=1},pos,dir}})();

/* ---------- 画面(タブ・説明・ツアー) ---------- */
document.head.insertAdjacentHTML('beforeend',`<style>
:root{--ac:#ffffff}
main,nav.top,.hud,.rail,#mapbtn,#mapclose,#mappanel,.mapbtn{display:none!important}
#fsheet{position:fixed;left:0;right:0;bottom:0;z-index:9;border-radius:18px 18px 0 0;padding:8px 14px calc(env(safe-area-inset-bottom) + 10px);max-height:44vh;display:flex;flex-direction:column;background:rgba(6,14,24,.9);border:1px solid rgba(255,255,255,.12);color:#fff;font:15px/1.5 -apple-system,BlinkMacSystemFont,"Hiragino Sans","Hiragino Kaku Gothic ProN","Noto Sans JP",sans-serif;-webkit-tap-highlight-color:transparent}
#fsheet *{box-sizing:border-box;min-width:0}
#ftabs{display:flex;gap:6px;margin-bottom:2px;overflow-x:auto;scrollbar-width:none;padding-bottom:2px;flex:none}
#ftabs::-webkit-scrollbar{display:none}
#ftabs button{flex:1 0 auto;white-space:nowrap;appearance:none;border:1px solid rgba(255,255,255,.2);background:rgba(255,255,255,.06);color:#fff;font:inherit;font-weight:700;font-size:14px;padding:0 9px;min-height:42px;border-radius:999px}
#ftabs button.on{background:var(--ac);color:#0b1218;border-color:transparent}
.fbar{display:flex;align-items:center;gap:8px;flex:none}
#fgrab{appearance:none;border:0;background:none;color:#fff;font:inherit;flex:1;min-height:44px;display:flex;align-items:center;gap:10px;padding:4px 0;text-align:start}
#fgrab b{font-size:16px;flex:1}
#fgrab span{font-size:13px;opacity:.7}
#fguide{appearance:none;border:1px solid #ff3d6e;background:rgba(40,8,22,.65);color:#fff;font:inherit;font-size:14px;font-weight:700;padding:0 12px;min-height:40px;border-radius:999px;flex:none}
#ftour{appearance:none;border:1px solid var(--ac);background:rgba(255,255,255,.06);color:#fff;font:inherit;font-size:14px;font-weight:700;padding:0 14px;min-height:40px;border-radius:999px;flex:none}
#fsc{overflow-y:auto;-webkit-overflow-scrolling:touch;padding-bottom:4px}
#fsheet.min #fsc{display:none}
#fsc p{margin:2px 0 10px;font-size:14.5px;opacity:.92}
.fitems{display:grid;gap:6px;margin:0 0 10px}
.fit{appearance:none;display:grid;grid-template-columns:auto minmax(0,1fr);gap:2px 10px;text-align:start;border:1px solid rgba(255,255,255,.12);background:rgba(255,255,255,.06);color:#fff;font:inherit;border-radius:12px;padding:9px 12px;min-height:44px}
.fit .y{grid-row:span 2;align-self:center;font-weight:800;font-size:13px;color:var(--ac);min-width:3.4em}
.fit b{font-size:15px}
.fit small{font-size:13px;opacity:.75;line-height:1.4}
.fit.off{opacity:.35}
.fit.cur{border-color:var(--ac);background:rgba(95,225,255,.16);box-shadow:inset 0 0 0 1px var(--ac)}
.fyr{display:flex;align-items:baseline;gap:10px;margin:2px 0 4px}
.fyr b{font-size:40px;line-height:1.05;font-weight:800;color:var(--ac);font-variant-numeric:tabular-nums}
.fyr span{font-size:14px;opacity:.8}
.fsl{display:flex;gap:10px;align-items:center;margin-bottom:10px}
.fsl button{appearance:none;border:0;background:var(--ac);color:#111;font:inherit;font-weight:800;min-width:56px;min-height:44px;border-radius:12px}
.fsl input{flex:1;accent-color:var(--ac);height:44px}
.fsrc{font-size:12.5px;opacity:.7;margin:4px 0 6px}
.fsrc a{color:#cfe9ff}
.fnote{font-size:12.5px;opacity:.6;margin:6px 0 4px}
#flab{position:fixed;inset:0;pointer-events:none;z-index:7;overflow:hidden}
.flb{position:absolute;left:0;top:0;white-space:nowrap;font:700 12.5px/1.4 -apple-system,BlinkMacSystemFont,"Hiragino Sans","Noto Sans JP",sans-serif;padding:3px 9px;border-radius:999px;background:var(--ac);color:#0b1218;will-change:transform}
.flb::after{content:"";position:absolute;left:50%;bottom:-6px;width:1px;height:6px;background:currentColor;opacity:.6}
#fcap{position:fixed;left:12px;right:12px;top:calc(env(safe-area-inset-top) + 12px);z-index:10;border-radius:14px;padding:10px 14px;color:#fff;background:rgba(6,14,24,.9);border:1px solid rgba(255,255,255,.12);font:15px/1.5 -apple-system,BlinkMacSystemFont,"Hiragino Sans","Noto Sans JP",sans-serif}
#fcap .ch{display:flex;justify-content:space-between;align-items:center}#fcap small{opacity:.7;font-size:12px}#fcap b{display:block;font-size:16px;margin:2px 0;color:var(--ac)}#fcap p{margin:0;font-size:13px;line-height:1.5;opacity:.92}
#fcap button{appearance:none;border:1px solid rgba(255,255,255,.3);background:none;color:#fff;font:inherit;font-size:13px;border-radius:999px;padding:4px 12px;min-height:32px}
body.futour .mapclose{display:none!important}
/* v171: 右上のボタンは「昼夜・乗りもの・表示」の3つにまとめ、残りは押したときだけ下に開く。乗っている間は今までどおり */
#ftools{position:fixed;right:max(12px,env(safe-area-inset-right));top:calc(10px + env(safe-area-inset-top));z-index:8;display:flex;flex-direction:column;align-items:flex-end;gap:8px;pointer-events:none}#ftools .mapclose{pointer-events:auto}
#ftools .mapclose{position:static;min-height:38px}body.ridemode:not(.fwmode) #ftools #mapyuri,body.epmode #ftools #mapep{order:-1}body:is(.flymode,.fwmode) :is(#mapsta,#mapcab,#mapep),body.chmode #mapyuri,body.cabmode #ftools .mapclose:not(#mapcab):not(#cabgear),body.cabmode #fsheet,body.cabmode #kback,body.cabmode #flab{display:none!important}body.cabmode #ftools{flex-direction:row}body.cabmode #ftools .mapclose{padding:9px 13px}body.ridemode .fgrp{display:none!important}
body:not(.ridemode) #ftools:not(.r):not(.one) .gr,body:not(.ridemode) #ftools:not(.s) .gs,#ftools.one #fgr{display:none!important}
.fgrp::after{content:"";display:inline-block;width:6px;height:6px;margin:0 0 3px 8px;border:solid currentColor;border-width:0 2px 2px 0;transform:rotate(45deg)}.fgrp[aria-expanded=true]{background:#fff;color:#0b1218}.fgrp[aria-expanded=true]::after{transform:rotate(225deg);margin-bottom:-1px}
body:not(.ridemode) #ftools:not(.one) .gr,body:not(.ridemode) #ftools .gs:not(.on){background:rgba(20,44,66,.94);border-color:var(--ac)}
/* 音声の帯: 前後の章と章の一覧は、上の4つのタブと同じ働きなので出さない。流している間は「♪ 音声」も隠す */
#gd-bar #gd-prev,#gd-bar #gd-next,#gd-bar #gd-menu,body.gd-open #fguide{display:none!important}#gd-bar .gd-now .gd-s{overflow:hidden;text-overflow:ellipsis}
html body.mapmode #tbadge{top:calc(94px + env(safe-area-inset-top))!important;bottom:auto!important}html body.ridemode #tbadge{top:calc(164px + env(safe-area-inset-top))!important}
.fwgo[hidden],body.ridemode .fwgo,body:not(.fwmode) #fwoff,body.fwmode .mapyuri,body.fwmode #kback,body.fwmode:not(.fwname) #lab{display:none!important}
#fwoff{top:calc(102px + env(safe-area-inset-top))!important;background:rgba(157,255,106,.92);color:#06140a;border-color:#9dff6a}
#fwx{position:fixed;right:max(12px,env(safe-area-inset-right));top:calc(194px + env(safe-area-inset-top));z-index:8;display:flex;flex-direction:column;align-items:flex-end;gap:10px}#fwx .mapclose{position:static;display:block}#fwx .mapclose[hidden],body.fwdeck:not(.fwwalk) .mapspd{display:none!important}body:not(.fwmode) #fwx{display:none}
#fwcap{position:fixed;left:max(12px,env(safe-area-inset-left));top:calc(10px + env(safe-area-inset-top));z-index:9;max-width:calc(100vw - 184px);padding:8px 13px;border-radius:14px;background:rgba(6,14,24,.86);border:1px solid rgba(255,255,255,.16);color:#fff;font:14px/1.45 -apple-system,BlinkMacSystemFont,"Hiragino Sans","Noto Sans JP",sans-serif;pointer-events:none}
#fwstep{position:fixed;left:50%;transform:translateX(-50%);bottom:calc(26px + env(safe-area-inset-bottom));z-index:9;min-width:210px;min-height:64px;border-radius:999px;border:2px solid #9dff6a;background:rgba(6,14,24,.86);color:#fff;font:700 18px/1.2 -apple-system,BlinkMacSystemFont,"Hiragino Sans","Noto Sans JP",sans-serif;-webkit-user-select:none;user-select:none;-webkit-touch-callout:none;touch-action:none}#fwstep.on{background:#9dff6a;color:#06140a}body:not(.fwpark) #fwstep,body.fwseat #fwstep{display:none}body.fwpark:not(.fwfast) .mapspd{display:none!important}
#fwcap[hidden]{display:none}#fwcap b{display:block;font-size:16px}#fwcap span{display:block;font-variant-numeric:tabular-nums}#fwcap small{display:block;font-size:12px;opacity:.75;margin-top:2px}
/* v181: 乗る・歩く間の見やすさ。使わない下のメニューは隠し、右上=戻る・夜・名前、下=歩く・乗る に分ける。文字の上に何も重ねない */
body.fwmode #fsheet,body.fwmode:not(.fwname) #flab{display:none!important}
body.fwmode #ftools{display:flex!important;max-width:none}body.fwmode #ftools .mapclose{position:static!important}body.fwmode #ftools #fwoff{order:-1;background:rgba(6,14,24,.92);color:#b6ff8f;border-color:#9dff6a}
body.fwmode #fwx{--b:calc(max(16px,env(safe-area-inset-bottom)) + 4px);top:auto;right:auto;left:50%;transform:translateX(-50%);bottom:var(--b);flex-flow:row wrap-reverse;justify-content:center;align-items:center;width:max-content;max-width:calc(100vw - 24px);z-index:9}
body.fwpark:not(.fwseat) #fwx{bottom:calc(var(--b) + 76px)}#fwstep{bottom:calc(max(16px,env(safe-area-inset-bottom)) + 4px)}
#fwx .mapclose{min-height:48px;font-size:16px;padding:8px 20px;border-radius:999px;background:rgba(6,14,24,.92);border-color:rgba(255,255,255,.45)}#fwx .fwpri{background:#5fe1ff;color:#04121c;border-color:#5fe1ff}
body.fwmode.gd-open #fwx{bottom:calc(var(--b) + 76px)}body.gd-open #fwstep{bottom:calc(var(--b,20px) + 76px)}body.gd-open.fwpark:not(.fwseat) #fwx{bottom:calc(var(--b) + 152px)}
#fwcap{background:rgba(6,14,24,.92);max-width:calc(100vw - 152px)}#fwcap small{opacity:.85}
#fwfade{position:fixed;inset:0;z-index:6;background:#05080c;opacity:0;pointer-events:none;transition:opacity .35s}#fwfade.on{opacity:1}
@media (orientation:landscape) and (max-height:480px){#ftools{flex-flow:row wrap;justify-content:flex-end;max-width:560px}#ftools::before{content:"";order:1;flex-basis:100%}#ftools:not(.one) .gr,#ftools .gs{order:2}#fwx{top:calc(102px + env(safe-area-inset-top));right:calc(max(12px,env(safe-area-inset-right)) + 96px)}
 /* 横向き: 右上は1列に並べ、下は左に「歩く」右に「乗る」 */
 body.fwmode #ftools{flex-flow:row-reverse nowrap;gap:8px}body.fwmode #ftools::before{display:none}body.fwmode #ftools .mapclose{order:0;padding:8px 13px}
 body.fwmode #fwcap{max-width:min(320px,calc(100vw - 390px))}
 body.fwmode #fwx,body.fwpark:not(.fwseat) #fwx{left:auto;transform:none;right:max(14px,env(safe-area-inset-right));bottom:var(--b);max-width:calc(100vw - 270px);flex-flow:row-reverse wrap-reverse;justify-content:flex-start}
 #fwstep{left:max(14px,env(safe-area-inset-left));transform:none;min-width:200px;min-height:52px;font-size:17px}
 body.gd-open.fwmode #fwx,body.gd-open.fwpark:not(.fwseat) #fwx{bottom:calc(var(--b) + 76px)}
 /* 下のメニューは1列にして、景色を広く見せる */
 #fsheet{flex-flow:row wrap;align-items:center;column-gap:12px;padding:5px max(12px,env(safe-area-inset-right)) calc(env(safe-area-inset-bottom) + 5px) max(12px,env(safe-area-inset-left));max-height:62vh}#ftabs{flex:1 1 300px;margin:0}#fsheet .fbar{flex:none;margin:0}#fsh{display:none}#fsc{flex:1 1 100%;max-height:calc(62vh - 62px)}}
@media(min-width:760px) and (min-height:481px){#fsheet{left:auto;right:16px;bottom:16px;width:390px;border-radius:18px;max-height:calc(100vh - 280px)}#fcap{right:auto;width:440px}}
</style>`);
document.body.insertAdjacentHTML('beforeend',`<button class="mapclose fwgo" id="fwboat" type="button" hidden>水上タクシーに乗る</button><button class="mapclose fwgo" id="fwtower" type="button" hidden>1000mタワーに上がる</button><button class="mapclose fwgo" id="fwpark" type="button" hidden>遊園地に降りる</button><button id="fwstep" type="button">押している間 歩く</button><button class="mapclose" id="fwoff" type="button">降りる</button><div id="fwx"></div><div id="fwcap" hidden></div><div id="fwfade"></div><div id="flab"></div><div id="fcap" hidden aria-live="polite"></div>
<section id="fsheet" aria-label="未来の案"><nav id="ftabs" aria-label="案の切り替え"><button type="button" data-m="0" class="on">今の街</button><button type="button" data-m="1" aria-label="① 本物の計画">① 計画</button><button type="button" data-m="2">② SF都市</button><button type="button" data-m="3" aria-label="③ 時間で変化">③ 変化</button></nav>
<div class="fbar"><button type="button" id="fgrab"><b id="fsh">今の街</b><span id="fshs">たたむ</span></button><button type="button" id="ftour">▶ ツアー</button><button type="button" id="fguide" aria-label="この画面の音声ガイドを聞く">♪ 音声</button></div><div id="fsc"></div></section>`);

/* v171: 右上のボタンを1つの列に集める。ボタンそのものと働きは今までのまま */
{const box=document.createElement('div');box.id='ftools';document.body.append(box);
 const G=(id,c,t)=>{const b=document.createElement('button');b.className='mapclose fgrp';b.id=id;b.type='button';b.textContent=t;b.setAttribute('aria-expanded','false');b.onclick=()=>open(box.classList.contains(c)?'':c);return b};
 const gr=G('fgr','r','乗りもの'),gs=G('fgs','s','表示');
 const open=c=>{for(const[b,k]of[[gr,'r'],[gs,'s']]){box.classList.toggle(k,c===k);b.setAttribute('aria-expanded',String(c===k))}};
 const put=(id,c)=>{const b=$(id);if(!b)return;if(c)b.classList.add(c);box.append(b);if(c==='gr')b.addEventListener('click',()=>open(''))};
 put('#mapday');box.append(gr);['#mapyuri','#mapep','#fwboat','#fwtower','#fwpark'].forEach(i=>put(i,'gr'));box.append(gs);['#maplab','#mapward'].forEach(i=>put(i,'gs'));
 document.addEventListener('pointerdown',e=>{if(!box.contains(e.target))open('')},true);
 // 乗れるものが1つだけのときは、まとめずにそのまま出す
 const one=()=>{if(document.body.classList.contains('ridemode'))open('');else box.classList.toggle('one',document.body.classList.contains('chmode')&&$('#fwboat').hidden&&$('#fwtower').hidden&&$('#fwpark').hidden)};one();setInterval(one,300)}

/* ---------- 名札(項目だけ。名所の名前は右上の「表示」→「名前を出す」) ---------- */
const labelsEl=$('#flab');
const mkL=t=>{const d=document.createElement('div');d.className='flb';d.textContent=t;d.style.display='none';labelsEl.appendChild(d);return d};
const LABS=[];
for(const it of ITEMS){it.el=mkL(it.name);LABS.push({el:it.el,p:it.lab,show:()=>!it.sub&&it.k>.6,near:1e9,w:it.name.length*13+22});
 if(it.extra)for(const[n,p]of it.extra)LABS.push({el:mkL(n),p,show:()=>it.k>.6,near:4500,w:n.length*13+22})}

/* ---------- 案の切り替えと説明 ---------- */
const SRC=[['東京ベイeSGプロジェクト Version2.0(東京都、2025年3月)','https://www.tokyobayesg.metro.tokyo.lg.jp/esgproject/pdf/tokyo_bay_esg_project_version2.0.pdf'],
 ['都心部・臨海地域地下鉄(東京都)','https://www.metro.tokyo.lg.jp/documents/d/tosei/2024_0202_03'],
 ['臨海地下鉄の駅と所要時間(tabiris)','https://tabiris.com/railproject/archives/rinkai/'],
 ['臨海地下鉄 事業計画案(東京都、2022年11月)','https://www.metro.tokyo.lg.jp/tosei/hodohappyo/press/2022/11/25/documents/06.pdf'],
 ['グリーン水素製造施設の事業者決定(東京都、2025年6月)','https://www.metro.tokyo.lg.jp/information/press/2025/06/2025062013'],
 ['SD-05のビッグサイトでの飛行(Aviation Wire、2026年2月)','https://www.aviationwire.jp/?p=338682']];
const SF_SRC=[['②光る球の劇場の寸法(ラスベガスのSphere)','https://en.wikipedia.org/wiki/Sphere_(venue)'],['PLATEAU 3D都市モデル(国土交通省)','https://www.mlit.go.jp/plateau/']];
const MODES=[
 {name:'今の街',ac:'#ffffff',txt:'いま作り込んでいるお台場そのものです(PLATEAUの写真付きの建物、国土地理院の地形と航空写真、ゆりかもめ、アクアシンフォニーなど)。右上のボタンで名前・昼夜・ゆりかもめやイーパレットの乗車ができます。上のタブを押すと、この街から未来の案に変わります。',view:[[-2300,1150,2100],[150,0,-150]]},
 {name:'① 本物の計画どおりの未来',ac:'#3fe0b0',txt:'今の街はそのままに、東京都の「東京ベイeSGプロジェクト」と臨海地下鉄の計画にある中身を、決まっている場所に置いた案です。年は計画の目標年。場所が発表されていないものは「想定」と書いています。項目を押すとその場所へ飛びます。',view:[[-1500,1700,2000],[1000,0,-400]]},
 {name:'② 想像のSF都市',ac:'#62d8ff',txt:'今の街から始めて、倉庫や低い建物の跡にSFの建物が建った想像の姿です。今ある名所(ビッグサイト・テレコムセンターなど)は残し、フジテレビ本社ビルの跡には光る球の劇場が建ちます。超高層どうしをガラスのチューブが結び、空飛ぶクルマの群れが流れ、西の海には輪の都市、空には島が浮かびます。古いビルは新しいビルに建て替わります。夜にするといちばん映えます。',view:[[-1700,700,2700],[800,250,-100]]},
 {name:'③ 時間で変わる街',ac:'#ffc04a',txt:'スライダーで年を動かすと、今の街から①の計画が順に現れ、2055年ごろからは②の想像が加わります。SFの建物が建つ場所の今の建物は、その年に消えます。今の街の建物は、建った年が古いものから順に新しいビルへ建て替わっていきます(芝浦から始まり、2060年代には台場・青海・有明へ)。',view:[[-2400,1500,2400],[400,100,-200]]},
];
let mode=0,year=2026,playing=false;
const sheet=$('#fsheet'),sc=$('#fsc');
const link=([t,u])=>`<a href="${u}" target="_blank" rel="noopener">${t}</a>`;
function itemRow(it){return `<button type="button" class="fit" data-i="${ITEMS.indexOf(it)}"><span class="y">${it.y}${it.p===2?'?':''}</span><b>${it.name}</b><small>${it.fact}</small></button>`}
const PANELS=MODES.map((m,mi)=>{let h=`<p>${m.txt}</p>`;
 if(mi===3)h+=`<div class="fyr"><b class="yv">2026</b><span class="ys"></span></div><div class="fsl"><button type="button" class="play">再生</button><input class="yrr" type="range" min="2026" max="2080" step="1" value="2026" aria-label="年"></div>`;
 const list=ITEMS.filter(it=>!it.sub&&(mi===3||it.p===mi));
 if(list.length)h+=`<div class="fitems">${list.map(itemRow).join('')}</div>`;
 if(mi===1||mi===3)h+=`<div class="fsrc">計画の出典: ${SRC.map(link).join(' / ')}</div>`;
 if(mi===2||mi===3)h+=`<div class="fsrc">参考: ${SF_SRC.map(link).join(' / ')}</div>`;
 if(mi===2)h+=`<div class="fnote">②の年と中身はすべて想像です。</div>`;
 if(mi===1)h+=`<div class="fnote">次世代ソーラーは載る屋根が発表されていないので、大きめの屋根に置いた想像です。</div>`;
 const d=document.createElement('div');d.innerHTML=h;d.hidden=mi!==0;sc.appendChild(d);
 d.querySelectorAll('.fit').forEach(b=>b.onclick=()=>{if(tour)stopTour();const it=ITEMS[+b.dataset.i];if(mode===3&&year<it.y){year=it.y;syncYear()}fly(it.view)});
 return d});
const P3=PANELS[3],yrEl=P3.querySelector('.yrr');
yrEl.oninput=()=>{year=+yrEl.value;playing=false;syncYear()};P3.querySelector('.play').onclick=()=>{if(year>=2080)year=2026;playing=!playing;syncYear()};
function render(){const m=MODES[mode];document.documentElement.style.setProperty('--ac',m.ac);$('#fsh').textContent=m.name;
 PANELS.forEach((d,i)=>{if(d.hidden!==(i!==mode))d.hidden=i!==mode});sc.scrollTop=0;syncYear()}
function syncYear(){if(mode!==3)return;P3.querySelector('.yv').textContent=year;yrEl.value=year;P3.querySelector('.play').textContent=playing?'停止':'再生';
 P3.querySelector('.ys').textContent=year<=2026?'今':year<=2050?'計画の時代':'ここから想像';
 P3.querySelectorAll('.fit').forEach(b=>b.classList.toggle('off',ITEMS[+b.dataset.i].y>year))}
// カメラを動かす(見る位置はメートル、kuroの単位は10m)
const toU=a=>V(a[0]*.1,a[1]*.1,a[2]*.1);
function viewTo([p,t]){const t1=toU(t),p1=toU(p);if(innerWidth<innerHeight)p1.sub(t1).multiplyScalar(1.3).add(t1);return[p1,t1]}
let flyAnim=null;const FW=window.FWALK={on:null,off(){},step(){}};// v165: 1000mタワーに上がる・水上タクシーに乗る(中身はいちばん下)

function offRide(){if(FW.on){FW.off();return}if(window.EPR&&EPR.on){EPR.off();return}if(document.body.classList.contains('ridemode')){const b=$('#mapyuri');if(b)b.click()}}
function fly(v){offRide();const[p1,t1]=viewTo(v);flyAnim={p0:cam.position.clone(),t0:ctl.target.clone(),p1,t1,s:performance.now()}}
let modeT=0,rySw=2026;function setMode(i){if(tour)stopTour();mode=i;modeT=-1;rySw=2026;$$('#ftabs button').forEach(b=>b.classList.toggle('on',+b.dataset.m===i));if(i===3)year=2026;playing=i===3;render();fly(MODES[i].view)}
/* v159: 音声ガイド(guide-future/、台本4本)。v175: タブを押しただけでは鳴らさない(依頼「押すと再生始めるのは無しにして」)。
   ♪で今のタブの章を鳴らす。鳴らしている間に別のタブを押したら、止めて帯をしまう。章の終わりで▶を押すと次の章へ続き、章が変わると上のタブも合わせて切り替える(ツアー中は切り替えない) */
$$('#ftabs button').forEach(b=>b.onclick=()=>{const m=+b.dataset.m,ch=m!==mode;setMode(m);const bar=$('#gd-bar');if(ch&&bar&&!bar.hidden){audioGuide.pause();bar.hidden=true;document.body.classList.remove('gd-open')}});
$('#fguide').onclick=()=>{if(window.audioGuide)audioGuide.play(mode)};
document.addEventListener('gd-chapter',e=>{const k=e.detail.k;if($('#gd-bar').hidden)return;/* 用意ができる前に別のタブへ移った */if(tour&&tour.snd&&tour.ok&&k!==mode)stopTour(true);if(k>=0&&k<4&&k!==mode&&!tour&&!FW.on)setMode(k)});
$('#fgrab').onclick=()=>{sheet.classList.toggle('min');$('#fshs').textContent=sheet.classList.contains('min')?'ひらく':'たたむ'};
/* v181: 横向きのスマホは高さが足りないので、下の説明はたたんで始める(「ひらく」で読める) */
const lowV=matchMedia('(orientation:landscape) and (max-height:480px)'),fold=()=>{if(lowV.matches&&!sheet.classList.contains('min'))$('#fgrab').click()};fold();lowV.addEventListener('change',fold);

/* ---------- ツアー: 見どころをカメラが順に回る。画面に触ると止まる ---------- */
const tourB=$('#ftour'),cap=$('#fcap');
const nearV=(v,f)=>{const[p,t]=v;return[[t[0]+(p[0]-t[0])*f,t[1]+(p[1]-t[1])*f,t[2]+(p[2]-t[2])*f],t]};
const stopAt=(x,z,dy,o)=>{const y=groundY(x,z)+dy;return[[x+o[0],y+o[1],z+o[2]],[x,y,z]]};
const S0=[{name:'フジテレビの球体展望室',fact:'直径32mのチタンの球で、地上約100mの25階が展望室。建物は丹下健三の設計で、白い格子の骨組みが目印',view:[[-235,150,215],[-120,100,336]]},
 {name:'ダイバーシティ東京',fact:'2012年に開業した商業施設とオフィスの建物',view:stopAt(-10,540,25,[-230,170,-260])},
 {name:'日本科学未来館',fact:'2001年に開館した国の科学館。青海の南の端に建つ',view:stopAt(61,1188,20,[-220,160,-250])},
 {name:'TOYOTA ARENA TOKYO',fact:'2025年10月にMEGA WEBの跡地に開業したアリーナ。収容約10,000人',view:stopAt(619,366,15,[-230,170,-250])},
 {name:'東京ビッグサイト',fact:'逆三角形が4つ並ぶ会議棟が目印の国際展示場',view:stopAt(1620,10,30,[-300,200,-330])},
 {name:'有明アリーナ',fact:'東京2020大会でバレーボールの会場だったアリーナ',view:stopAt(1510,-936,20,[-240,170,-260])},
 {name:'レインボーブリッジ',fact:'1993年に開通。首都高速、一般道、ゆりかもめが同じ橋を通る',view:[[-700,160,-150],[-1165,60,-733]]}];
const byName=n=>ITEMS.find(i=>i.name===n);
function tourList(m){
 if(m===0)return S0.map(s=>({...s,v:s.view}));
 if(m===1)return ITEMS.filter(i=>i.p===1).sort((a,b)=>a.y-b.y).map(i=>({name:i.name,fact:i.fact,v:nearV(i.view,.62)}));
 if(m===2){const order=['光る球の劇場','光の桜','水上タクシーの駅','ドローンショーの台船','古いビルの建て替え','ガラスのチューブ','しなやかな超高層','1000mタワー','海上都市','空に浮かぶ島','空飛ぶクルマの群れ','光の看板','光の道','空中の道路','光の輪'];
  return order.map(byName).filter(Boolean).map(i=>({name:i.name,fact:i.fact,v:nearV(i.view,.62)}))}
 const pick=['グリーン水素の工場','空飛ぶクルマ','自動運転バス レベル4','次世代ソーラー','臨海地下鉄','泳げる海','古いビルの建て替え','光の道','光る球の劇場','光の桜','水上タクシーの駅','ドローンショーの台船','しなやかな超高層','ガラスのチューブ','海上都市','1000mタワー','光の輪'];
 return[{name:'2026年 今の街',fact:'ここから年を進めながら回ります',v:MODES[3].view,yr:2026},...pick.map(byName).filter(Boolean).map(i=>({name:i.name,fact:i.fact,v:nearV(i.view,.62),yr:i===renew?2054:i===fdome?2073:Math.min(2080,i.y+1)}))]}
/* v172: 音声ガイドに合わせて回るツアー(依頼「音声とツアーが合ってない」)。at=その章の中で話し始める秒数。
   guide-future/ch/ の音声の無音の区切り(行の間が約1.1秒、文の間が約0.85秒)を測って決めた。音声を作り直したら、ここも測り直す */
function tourSnd(m){const I=(at,n,o)=>{const i=byName(n);return{at,name:i.name,fact:i.fact,v:nearV(i.view,.62),...o}},W=(at,name,fact,v,o)=>({at,name,fact,v,...o});
 if(m===1)return[W(0,'① 本物の計画どおりの未来','東京都の計画にある中身を、決まっている場所に置いた案です。年は計画の目標年',MODES[1].view),
  I(9.7,'臨海地下鉄'),I(23.3,'自動運転バス レベル4'),I(33.8,'空飛ぶクルマ'),I(48.3,'次世代ソーラー'),I(55,'グリーン水素の工場'),I(61.6,'泳げる海'),
  W(66.1,'「想定」について','場所が発表されていないものは「想定」と書いています',MODES[1].view)];
 if(m===2)return[W(0,'② 想像のSF都市','ぜんぶ想像の未来です',MODES[2].view),
  I(3.9,'光る球の劇場'),I(12.4,'1000mタワー'),I(20.8,'ガラスのチューブ'),I(26.6,'空飛ぶクルマの群れ'),I(32.4,'空に浮かぶ島'),I(36.3,'海上都市'),I(43.8,'光の桜'),I(48.1,'未来の大型客船',{v:byName('未来の大型客船').view}),I(53.1,'ドローンショーの台船'),
  W(59.3,'② 想像のSF都市','夜にするといちばん映えます',MODES[2].view)];
 if(m===3)return[W(0,'2026年 今の街','ここから年を進めながら回ります',MODES[3].view,{yr:2026}),
  W(3.7,'①の計画が順に現れる','今の街に、東京都の計画にある中身が目標の年の順に加わります',MODES[1].view,{yr:2050,sw:6000}),
  W(10.8,'②の想像が加わる','2055年ごろから、SFの建物が建ち始めます',MODES[2].view,{yr:2056}),
  I(15.7,'古いビルの建て替え',{yr:2068,sw:11000}),
  W(28.8,'東京ビッグサイト','名所は残したままです',stopAt(1620,10,30,[330,190,300]),{yr:2070}),
  W(32.6,'③ 時間で変わる街','下のスライダーで年を動かせます',MODES[3].view,{yr:2080})];
 return null}
let tour=null;
function showCap(){const s=tour.list[tour.i];cap.innerHTML=`<div class="ch"><small>${tour.i+1} / ${tour.list.length}${s.yr?' ・ '+s.yr+'年':''}</small><button type="button" id="fcapX">止める</button></div><b>${s.name}</b><p>${s.fact}</p>`;$('#fcapX').onclick=()=>stopTour()}
function goStop(i){const s=tour.list[i];tour.i=i;const[p1,t1]=viewTo(s.v);
 tour.p0=cam.position.clone();tour.t0=ctl.target.clone();tour.p1=p1;tour.t1=t1;tour.s=-1;tour.y0=year;tour.y1=s.yr||year;showCap();tourCard()}
/* v163: ツアーが地点を移るたびに、下の一覧も同じ地点の年代カードへ移して目立たせる(依頼「ツアーとここを合わせてくれ」)。
   カードのない地点(今の街の名所、③の「2026年 今の街」)は、一覧を先頭に戻してどれも目立たせない */
function tourCard(){const P=PANELS[mode];if(!P)return;P.querySelectorAll('.fit.cur').forEach(b=>b.classList.remove('cur'));if(!tour)return;
 const it=byName(tour.list[tour.i].name),b=it&&P.querySelector(`.fit[data-i="${ITEMS.indexOf(it)}"]`);
 const go=y=>sc.scrollTo?sc.scrollTo({top:y,behavior:'smooth'}):(sc.scrollTop=y);if(!b){go(0);return}b.classList.add('cur');
 const top=sc.scrollTop+b.getBoundingClientRect().top-sc.getBoundingClientRect().top-sc.clientHeight*.3;go(Math.max(0,top))}
function startTour(){offRide();flyAnim=null;const AG=window.audioGuide,snd=!!AG&&!AG.closed&&!!AG.pause&&tourSnd(mode),list=snd||tourList(mode);if(!list.length)return;
 if(snd)AG.play(mode);else if(AG&&AG.pause)AG.pause();/* 今の街の音声は名所の話ではないので、名所めぐりの間は止める */
 tour={list,i:0,snd:!!snd,w0:performance.now(),min:!sheet.classList.contains('min')};
 if(tour.min){sheet.classList.add('min');$('#fshs').textContent='ひらく'}
 if(mode===3)playing=false;cap.hidden=false;tourB.textContent='■ 止める';document.body.classList.add('futour');goStop(0)}
function stopTour(keep){if(!tour)return;const t=tour;tour=null;if(t.snd&&!keep&&window.audioGuide)audioGuide.pause();tourCard();cap.hidden=true;tourB.textContent='▶ ツアー';document.body.classList.remove('futour');
 if(t.min){sheet.classList.remove('min');$('#fshs').textContent='たたむ'}syncYear()}
tourB.onclick=()=>tour?stopTour():startTour();
FUT.R.domElement.addEventListener('pointerdown',()=>{if(tour)stopTour();flyAnim=null});
// 話している場所へ移る。音声を止めている間は待ち、✕で閉じたら時間で進める。10秒たっても鳴らないときは、音声なしの全部の場所めぐりに切り替える
function tourSync(now){const a=audioGuide.now;if(audioGuide.closed){tour.snd=false;return true}
 if(a&&a.k===mode&&a.t>.2)tour.ok=true;
 if(!tour.ok){if(now-tour.w0>10000){audioGuide.pause();tour.snd=false;tour.list=tourList(mode);goStop(0)}return true}
 if(!a||a.k!==mode)return true;if(a.paused&&a.t>a.dur-.8){stopTour(true);return false}
 let i=0;while(i+1<tour.list.length&&tour.list[i+1].at-1<=a.t)i++;if(i!==tour.i)goStop(i);return true}
function tourStep(now,dt){if(tour.snd&&!tourSync(now))return;if(tour.s<0)tour.s=now;const FLY=tour.snd?2600:3200,HOLD=5200,e=now-tour.s,SW=tour.snd&&tour.list[tour.i].sw||FLY;
 if(mode===3&&e<SW&&e>=FLY){const y=Math.round(tour.y0+(tour.y1-tour.y0)*sm(e/SW));if(y!==year){year=y;syncYear()}}
 if(e<FLY){const k=sm(e/FLY);cam.position.lerpVectors(tour.p0,tour.p1,k);ctl.target.lerpVectors(tour.t0,tour.t1,k);
  if(mode===3){const y=Math.round(tour.y0+(tour.y1-tour.y0)*sm(e/SW));if(y!==year){year=y;syncYear()}}}
 else{if(mode===3&&e>=SW&&year!==tour.y1){year=tour.y1;syncYear()}
  const a=dt*.05,dx=cam.position.x-ctl.target.x,dz=cam.position.z-ctl.target.z,c=Math.cos(a),s=Math.sin(a);
  cam.position.x=ctl.target.x+dx*c-dz*s;cam.position.z=ctl.target.z+dx*s+dz*c;
  if(!tour.snd&&e>FLY+HOLD){if(tour.i+1<tour.list.length)goStop(tour.i+1);else stopTour()}}
 cam.lookAt(ctl.target)}

/* ---------- 今の建物を消す(SFの建物が建つ場所)。kuroの建物の年の表(寿命の終わり)を書き換える ---------- */
const ORIG=new Map();let texN=-1;const HID=new Map();
function texs(){const a=[];const t=FUT.getT&&FUT.getT(),b=FUT.getB&&FUT.getB();for(const m of[t,b])if(m&&m.uniforms&&m.uniforms.uB&&m.uniforms.uB.value&&m.uniforms.uB.value.image)a.push(m.uniforms.uB.value);return a}
function applyHide(bids,hid,txs){for(const tx of txs){const dta=tx.image.data;let o=ORIG.get(tx);if(!o)ORIG.set(tx,o=new Map());
 for(const b of bids){const i=b*4+1;if(!(i<dta.length))continue;if(!o.has(b))o.set(b,dta[i]);dta[i]=hid?1900:o.get(b)}tx.needsUpdate=true}}
function syncSites(){const txs=texs();const fresh=txs.length!==texN;texN=txs.length;
 for(const it of ITEMS){if(!it.sites||!it.sites.length)continue;const h=it.k>.3;if(fresh||HID.get(it)!==h){HID.set(it,h);applyHide(it.sites.filter(b=>b>=0),h,txs)}}}

// 建て替わる今の建物を消す(新しいビルが建ち始める年に)
let rnN=0,rnTx=-1;function syncRenew(){const txs=texs(),ry=U.ry.value,o=renew.order;let n=0;while(n<o.length&&ry>o[n][0]-.3)n++;
 if(txs.length!==rnTx){rnTx=txs.length;if(rnN)applyHide(o.slice(0,rnN).map(e=>e[1]),true,txs)}
 if(n>rnN)applyHide(o.slice(rnN,n).map(e=>e[1]),true,txs);else if(n<rnN)applyHide(o.slice(n,rnN).map(e=>e[1]),false,txs);rnN=n}
/* ---------- 金属の映り込み(昼は強く、夜は弱く) ---------- */
const MET=[];FG.traverse(o=>{for(const m of[].concat(o.material||[]))if(m&&m.isMeshStandardMaterial&&m.metalness>.25&&!MET.includes(m)){m.envMap=ENV;m.userData.ei=m.envMapIntensity;m.needsUpdate=true;MET.push(m)}});

/* ---------- 毎フレーム(kuroの描画の直前に呼ばれる) ---------- */
// 色の計算(シェーダー)を先に作っておき、タブを切り替えたときに止まらないようにする
{for(const it of ITEMS)it.g.visible=true;const fc=[];FG.traverse(o=>{if(o.frustumCulled){fc.push(o);o.frustumCulled=false}});
 sky.mesh.visible=true;try{FUT.R.compile(FUT.scene,cam)}catch(e){console.error('future compile',e)}for(const o of fc)o.frustumCulled=true;sky.mesh.visible=false;for(const it of ITEMS)it.g.visible=false}
const LODQ=[];
// v143: 形のデータは画面の部品(GPU)に送ったら、手元(JS)の写しを捨ててメモリを減らす(今の街が絵でしているのと同じやり方)。
// 動かす形(光の点・粒・あとから書き換える形)は残す。見た目は変わらない
{const dbg=window.FUTDBG,frz=a=>{if(a.version!==a.__v0||a.isInstancedBufferAttribute||a.isInterleavedBufferAttribute||a.usage!==T.StaticDrawUsage||!a.array)return;
  if(dbg){const arr=a.array;Object.defineProperty(a,'array',{get(){console.error('freed geo read');return arr},set(){},configurable:true});Object.defineProperty(a,'needsUpdate',{set(){console.error('freed geo update')},configurable:true})}else a.array=null};
 const continueFree=g=>{for(const a of[...Object.values(g.attributes),g.index])if(a&&a.onUploadCallback===T.BufferAttribute.prototype.onUploadCallback){a.__v0=a.version;a.onUpload(()=>{a.__up=1;if(a.__fr)frz(a)})}};LODQ.free=g=>{for(const a of[...Object.values(g.attributes),g.index])if(a&&a.__v0!==undefined){a.__fr=1;if(a.__up)frz(a)}/* まだ画面へ送っていない形は、送ったときに捨てる */};
 const seen=new WeakSet();FG.traverse(o=>{if(!o.isMesh)return;const g=o.geometry;if(!g||seen.has(g))return;seen.add(g);
  if(!g.boundingSphere)g.computeBoundingSphere();if(!g.boundingBox)g.computeBoundingBox();
  /* v182: 遠くで使う面の少ない形を作る物は、作り終わるまで手元の写しを残す(LODQ) */
  if(!/[?&]no(lod|lite)(&|=|$)/.test(location.search)&&!o.material.isShaderMaterial&&!o.material.map&&!Array.isArray(o.material)&&!g.groups.length&&o.geometry.attributes.position.count>40&&(g.index?g.index.count:g.attributes.position.count)/3*(o.isInstancedMesh?o.count:1)>=2500){LODQ.push(g);continueFree(g);return}
  for(const a of[...Object.values(g.attributes),g.index])if(a&&a.onUploadCallback===T.BufferAttribute.prototype.onUploadCallback){a.__v0=a.version;a.onUpload(function(){frz(this)})}})}
// 光の点(航空障害灯・機体の灯り・クレーンの灯り)は水面では波でぼけて見えないので、反射を描くときだけ隠して軽くする(kuroと同じやり方)
if(window.REFL_HIDE)FG.traverse(o=>{if(o.isPoints||o.userData.rh)REFL_HIDE.push(o)});
let yAcc=0,lastD=-1;const tmp=V(0,0,0),Pa=V(0,0,0),Pb=V(0,0,0),Ob=new T.Object3D(),camM=V(0,0,0);
/* 街なかのバス: 本物の路線バスと同じく、バス停で約18秒止まり、ゆっくり加速・減速して走る(最高 約22km/h) */
function busSch(r){if(r.sch)return r.sch;const v=6,ac=.9,D=18,L=r.len,st=(r.stops||[]).map(u=>u*L).sort((a,b)=>a-b),seg=[];let T0=0;
 if(!st.length){r.sch={T:L/v,seg:null};return r.sch}
 for(let k=0;k<st.length;k++){const s0=st[k],Lk=(k+1<st.length?st[k+1]:st[0]+L)-s0;let vp=v,ta=v/ac,tk;if(Lk<v*v/ac){vp=Math.sqrt(ac*Lk);ta=vp/ac;tk=2*ta}else tk=Lk/v+v/ac;
  seg.push({s0,Lk,vp,ta,tk,t0:T0});T0+=D+tk}r.sch={T:T0,seg,D,ac};return r.sch}
function busT(r){return busSch(r).T}
function busU(r,t){const S=busSch(r),L=r.len;if(!S.seg)return(t*6/L)%1;const tau=((t%S.T)+S.T)%S.T;let g=S.seg[S.seg.length-1];for(const q of S.seg)if(q.t0<=tau)g=q;else break;
 let tl=tau-g.t0-S.D,d=0;if(tl>0){const{vp,ta,tk,Lk}=g,a=S.ac;if(tl<ta)d=.5*a*tl*tl;else if(tl<tk-ta)d=.5*a*ta*ta+vp*(tl-ta);else{const tr=Math.max(0,tk-tl);d=Lk-.5*a*tr*tr}}
 return(((g.s0+d)/L)%1+1)%1}
function placeAlong(curve,len,u,off,ob){curve.getPointAt(u,Pa);curve.getPointAt(Math.min(1,u+2/len),Pb);const dx=Pb.x-Pa.x,dz=Pb.z-Pa.z,l=Math.hypot(dx,dz)||1;ob.position.set(Pa.x-dz/l*off,Pa.y,Pa.z+dx/l*off);ob.lookAt(Pb.x-dz/l*off,Pb.y,Pb.z+dx/l*off);ob.updateMatrix()}
const CARH=new T.Matrix4().makeScale(1e-4,1e-4,1e-4);
window.FUTF=(dtIn,tIn)=>{
 const now=performance.now(),dt=Math.max(0,Math.min(.05,dtIn||0));
 if(modeT<0)modeT=now;
 U.time.value+=dt;const t=U.time.value;
 const n=1-DAY.value;U.night.value=n*.7;
 if(DAY.value!==lastD){lastD=DAY.value;const dn=DAY.value>.5;for(const m of MET){m.envMap=dn?ENV:ENVN;m.envMapIntensity=m.userData.ei*(dn?.2+.8*DAY.value:1.1)}ePal.glM.emissiveIntensity=n*.6}
 if(tour)tourStep(now,dt);
 else if(flyAnim){const k=sm((now-flyAnim.s)/1400);cam.position.lerpVectors(flyAnim.p0,flyAnim.p1,k);ctl.target.lerpVectors(flyAnim.t0,flyAnim.t1,k);cam.lookAt(ctl.target);if(k>=1)flyAnim=null}
 if(mode===3&&playing&&!tour){yAcc+=dt;if(yAcc>.5){yAcc=0;year++;if(year>=2080){year=2080;playing=false}syncYear()}}
 const yr=mode===3?year+Math.min(1,yAcc/.5)*(playing?1:0):0;
 for(const it of ITEMS){let k=0;if(mode===it.p)k=now-modeT>it.ord*220?1:0;else if(mode===3)k=sm((yr-(it.y-3))/3);
  it.k+=(k-it.k)*Math.min(1,dt*3);if(Math.abs(k-it.k)<.002)it.k=k;
  const v=it.k>.01;it.g.visible=v;if(v&&!it.noScale)it.g.scale.y=Math.max(.001,it.k);if(it.tick&&v)it.tick(t)}
 U.solar.value=solar.k;
 // 建て替えの年(③はスライダーの年、②は開いたときに2026年から一気に進める)
 if(mode===2)rySw=Math.min(2081,rySw+dt*20);U.ry.value=mode===3?yr:mode===2?rySw:0;
 syncSites();syncRenew();sky.tick(mode!==0,dt);SUN.tick(dt,now/1000);
 // フジテレビ(kuroの手作りの建物と球体展望室)は、光る球の劇場が建つと消える
 if(sphere.k>.5){if(window.FUJI)FUJI.visible=false;if(window.FUJISPH)FUJISPH.visible=false}
 // 今の客船(kuro)は、未来の大型客船が同じ岸壁に着くと消える(②③)
 window.FSHIPK=cship.k;
 // 自動運転バス(①のレベル4で、今走っている分に10台足す)
 {const nb=Math.round(10*bus.k);for(let i=0;i<nb;i++){const r=CB[i<4?0:1],na=i<4?4:6,ii=i<4?i:i-4;const u=busU(r,t+(ii/na+(i<4?.03:.11))*busT(r));placeAlong(r.c,r.len,u,0,Ob);for(const m of ePal.parts)m.setMatrixAt(i,Ob.matrix);if(i===4)bus.lab.set(Ob.position.x,Ob.position.y+7,Ob.position.z)}
  const nc=fdome.k>.9?fdome.cars.length:0;for(let i=0;i<nc;i++)for(const m of ePal.parts)m.setMatrixAt(nb+i,fdome.cars[i].in?CARH:fdome.cars[i].m);/* 乗っている1台は、車内のある形に替える */
  for(const m of ePal.parts){m.count=nb+nc;m.instanceMatrix.needsUpdate=true}}
 if(FW.on)FW.step(dt);
 // 夜の光
 for(const[p,o,bl]of NIGHT){const a=o*sm((n-.25)/.4);p.material.opacity=bl?a*(Math.sin(t*3.1)>0?1:.15):a}
 // 名札
 const w=innerWidth,h=innerHeight,used=[];
 for(const L of LABS){camM.copy(cam.position).multiplyScalar(10);let on=!FUT.labOff&&L.show()&&camM.distanceTo(L.p)<L.near;let x=0,y=0;
  if(on){tmp.copy(L.p).multiplyScalar(.1).project(cam);x=(tmp.x*.5+.5)*w;y=(-tmp.y*.5+.5)*h;on=tmp.z<1&&x>-40&&x<w+40&&y>0&&y<h+30;}
  if(on){const r=[x-L.w/2,y-26,x+L.w/2,y];for(const u of used)if(r[0]<u[2]&&r[2]>u[0]&&r[1]<u[3]&&r[3]>u[1]){on=false;break}if(on)used.push(r)}
  if(!on){if(L.el.style.display!=='none')L.el.style.display='none';continue}
  L.el.style.display='';L.el.style.transform=`translate(${x}px,${y}px) translate(-50%,-100%)`}
};

/* ---------- はじめ: 地図モードにして、今の街から ---------- */
// v109: 「名前を消す」で未来の名札も消す(はじめは出しておき、ボタンで消す/出すに合わせる)
{const lb=$('#maplab');if(lb)lb.addEventListener('click',()=>{FUT.labOff=!MAP.lab})}
{const b=$('#mapbtn');if(b&&!MAP.on)b.click();FUT.S.override=2026.9;render();
 const v=viewTo(MODES[0].view);cam.position.copy(v[0]);ctl.target.copy(v[1]);ctl.update()}

/* ---------- v98: ②SF都市だけ「空飛ぶクルマに乗る」(①と今の街はゆりかもめ。v184: ③では乗るボタンを出さない) ----------
   1機に乗って、光の輪5つをくぐり、1000mタワーのまわりを高さ約850mまで回り上がって、海上都市の上を回って戻る(1周約15km、巡航は時速約100kmで約9分、想像) */
{const ybtn=$('#mapyuri'),sbtn=$('#mapspd');
 /* v99: 光の輪5つ(北の海3つ・台場の上・青海の南)の真ん中をくぐり、超高層・浮かぶ島・空中の道路・チューブから35m以上離れる高めの道に作り直す(高さ約220〜850m、1周約15km) */
 const FP=[[-760,290,-1180],[-560,258,-1050],[-300,226,-937],[-123,223,-836],[-4,221,-779],[115,220,-722],[245,221,-713],[375,222,-705],[510,235,-724],[610,255,-640],[570,280,-480],[420,300,-300],[310,305,-200],[198,307,-101],[86,309,-1],[-26,315,99],[-150,345,240],[-250,385,450],[-260,410,750],[-120,400,1080],[0,340,1450],[230,290,1640],[412,262,1537],[524,250,1436],[635,241,1336],[746,250,1236],[950,300,1130],[1200,370,1110],[1440,430,1130],[1500,460,1091],[1643,499,1130],[1779,538,1069],[1845,577,936],[1811,616,791],[1692,655,701],[1544,694,707],[1433,733,806],[1410,772,953],[1486,811,1081],[1626,850,1131],[1900,790,1131],[2400,610,1060],[2900,420,920],[3150,340,1000],[3420,300,1060],[3690,290,790],[3420,290,510],[3150,320,560],[2600,440,-150],[2200,460,-420],[1400,470,-1050],[400,430,-1260],[-200,380,-1360],[-650,330,-1340]];
 const curve=new T.CatmullRomCurve3(FP.map(a=>V(...a)),true,'centripetal');const LEN=curve.getLength();
 // 今どこを飛んでいるか: 目印にいちばん近い所を道の上で探しておく
 const LM=[[-700,-1150,'北の海'],[-123,-836,'光の輪(北の海)'],[600,-600,'超高層のそば'],[86,-1,'光の輪(台場の上)'],[-250,450,'台場の上'],[635,1336,'光の輪(青海の南)'],[1626,911,'1000mタワー'],[3400,770,'海上都市'],[1400,-1050,'有明の北の上空']];
 const NAMES=LM.map(([x,z,n])=>{let b=1e9,bu=0;for(let i=0;i<600;i++){const p=curve.getPointAt(i/600);const d=Math.hypot(p.x-x,p.z-z);if(d<b){b=d;bu=i/600}}return[Math.max(0,bu-.012),n]}).sort((a,b)=>a[0]-b[0]);
 // v112: 白く光りすぎてくじらと重なったので、線を細く(太さ約3m→約1m)・淡い水色に
 // 飛ぶ道(乗っている間だけ見える): 機体の少し下を通る細い光の線。進む向きに光の粒が流れる
 const rail=new T.Mesh(new T.TubeGeometry(curve,Math.round(LEN/6),.6,5,true),new T.ShaderMaterial({uniforms:{uT:U.time,uN:U.night,uU:{value:0},uL:{value:LEN}},transparent:true,depthWrite:false,
  vertexShader:'varying vec2 vU;void main(){vU=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:`uniform float uT,uN,uU,uL;varying vec2 vU;void main(){float d=fract(vU.x-uU)*uL;// 機体から先の道のり(m)
   float f=fract(vU.x*uL/40.-uT*.9);float p=smoothstep(.0,.1,f)*(1.-smoothstep(.15,.6,f));
   float a=(.16+p*.3)*mix(1.,.55,smoothstep(1500.,6000.,d))*smoothstep(6.,30.,d)*(1.-smoothstep(uL-30.,uL-6.,d));
   vec3 c=mix(vec3(.18,.55,.8),vec3(.35,.75,.95),p);gl_FragColor=vec4(c,a*(.75+uN*.25));}`}));
 rail.position.y=-4.5;rail.visible=false;rail.frustumCulled=false;rail.renderOrder=5;scene.add(rail);
 // 乗る機体: 白い卵形の胴、黒いガラスの窓、4つのダクト(輪の中にプロペラ)、夜は航法灯(左が赤・右が緑・後ろが白)
 const fc=new T.Group();fc.visible=false;scene.add(fc);
 {const wm=new T.MeshStandardMaterial({color:C('#f2f4f6'),roughness:.3,metalness:.3}),gm=new T.MeshStandardMaterial({color:C('#1b2530'),roughness:.08,metalness:.7}),dm=new T.MeshStandardMaterial({color:C('#59636d'),roughness:.4,metalness:.6});
  const b=new T.Mesh(new T.SphereGeometry(1,24,16),wm);b.scale.set(1.3,1.0,3.0);fc.add(b);
  const w=new T.Mesh(new T.SphereGeometry(1,20,12,0,PI*2,0,PI*.5),gm);w.scale.set(1.15,.85,1.6);w.position.set(0,.35,.9);fc.add(w);
  for(const[x,z]of[[-2.6,1.8],[2.6,1.8],[-2.6,-1.9],[2.6,-1.9]]){const r=new T.Mesh(new T.TorusGeometry(1.25,.16,8,24),wm);r.rotation.x=PI/2;r.position.set(x,.35,z);fc.add(r);
   const a=new T.Mesh(new T.BoxGeometry(Math.abs(x)-1,.18,.3),dm);a.position.set(x/2+(x>0?.5:-.5),.3,z);fc.add(a);
   const p=new T.Mesh(new T.BoxGeometry(2.3,.04,.22),dm);p.position.set(x,.38,z);p.userData.prop=1;fc.add(p)}
  const nl=new T.Mesh(mergeC([[new T.BoxGeometry(.3,.3,.3).translate(-3.9,.35,1.8),'#ff2a1a'],[new T.BoxGeometry(.3,.3,.3).translate(3.9,.35,1.8),'#22ff6a'],[new T.BoxGeometry(.3,.3,.3).translate(0,.4,-3),'#ffffff']]),
   new T.MeshBasicMaterial({vertexColors:true,transparent:true,opacity:0,blending:T.AdditiveBlending,depthWrite:false}));fc.add(nl);NIGHT.push([nl,1])}
 const props=fc.children.filter(o=>o.userData.prop);
 const FLY={on:false,u:0,ha:0},P=V(0,0,0),Q=V(0,0,0),tgt=V(0,0,0),prev=V(0,0,0),tmp=V(0,0,0),UP=V(0,1,0);let lt=0,spd=0,roll=0,hd0=null;
 const where=()=>{let n=NAMES[0][1];for(const[u,s]of NAMES)if(FLY.u>=u)n=s;return n};
 function on(){const R=window.RIDE;if(!R)return;window.ODB_PSTOP&&ODB_PSTOP();FLY.on=true;document.body.classList.add('flymode');FLY.u=0;FLY.t=0;spd=0;roll=0;hd0=null;
  FLY.rs=R.step;FLY.rr=R.re;R.step=()=>{};R.re=()=>{};R.on=true;R.alt=true;R.fast=false;window.RCU&&(RCU.value.w=0);fc.visible=true;rail.visible=true;
  curve.getPointAt(0,P);curve.getPointAt(.002,Q);tgt.copy(P).multiplyScalar(.1);prev.copy(tgt);tmp.subVectors(Q,P).setY(0).normalize();FLY.ha=Math.atan2(tmp.x,tmp.z);
  cam.position.copy(tgt).addScaledVector(tmp,-2.2).addScaledVector(UP,.7);ctl.target.copy(tgt);ctl.minDistance=.6;ctl.maxDistance=30;ctl.enablePan=false;cam.near=.2;cam.updateProjectionMatrix();ctl.update();
  ybtn.classList.add('on');ybtn.textContent='降りる';document.body.classList.add('ridemode');if(sbtn)sbtn.textContent='早送り';lt=performance.now();requestAnimationFrame(step)}
 function off(){if(!FLY.on)return;FLY.on=false;document.body.classList.remove('flymode');const R=window.RIDE;R.on=R.alt=false;R.step=FLY.rs;R.re=FLY.rr;fc.visible=false;rail.visible=false;
  ybtn.classList.remove('on');ybtn.textContent='空飛ぶクルマに乗る';document.body.classList.remove('ridemode');ctl.minDistance=6;ctl.maxDistance=900;ctl.enablePan=true;cam.near=1;cam.updateProjectionMatrix();
  tmp.subVectors(cam.position,ctl.target).setLength(40);cam.position.copy(ctl.target).add(tmp);ctl.update()}
 function step(now){if(!FLY.on)return;const R=window.RIDE;if(!R.on){FLY.on=false;document.body.classList.remove('flymode');fc.visible=false;rail.visible=false;R.alt=false;R.step=FLY.rs;R.re=FLY.rr;return}// 地図を閉じたときなど、もとの仕組みが降ろした
  requestAnimationFrame(step);const dt=Math.min(.05,(now-lt)/1000);lt=now;
  // 出発はゆっくり、あとは時速約100km(早送りは4倍)
  FLY.t+=dt;const v=28*(R.fast?4:1)*Math.min(1,.25+FLY.t/6);spd+=(v-spd)*Math.min(1,dt*1.5);FLY.u=(FLY.u+spd*dt/LEN)%1;rail.material.uniforms.uU.value=FLY.u;
  curve.getPointAt(FLY.u,P);curve.getPointAt((FLY.u+.003)%1,Q);fc.position.copy(P);
  tmp.subVectors(Q,P);const ang=Math.atan2(tmp.x,tmp.z),pitch=Math.atan2(tmp.y,Math.hypot(tmp.x,tmp.z));
  if(hd0==null)hd0=ang;let dh=Math.atan2(Math.sin(ang-hd0),Math.cos(ang-hd0));hd0=ang;roll+=(Math.max(-.45,Math.min(.45,-dh/Math.max(dt,.001)*.6))-roll)*Math.min(1,dt*2);
  fc.rotation.set(0,0,0);fc.rotateY(ang);fc.rotateX(-pitch*.6);fc.rotateZ(roll);for(const p of props)p.rotation.y+=dt*40;
  // カメラは機体の少し後ろ上。指で回した向きは保ったまま、機体の向きの変化だけ一緒に回す
  tgt.copy(P).multiplyScalar(.1);tgt.y+=.12;const k=1-Math.exp(-dt/.5);let da=Math.atan2(Math.sin(ang-FLY.ha),Math.cos(ang-FLY.ha))*k;FLY.ha+=da;
  tmp.subVectors(cam.position,prev).applyAxisAngle(UP,da);cam.position.copy(tgt).add(tmp);ctl.target.copy(tgt);prev.copy(tgt);
  const hn=$('#mhint'),tx=`空飛ぶクルマ　高さ約${Math.round(P.y/10)*10}m　${where()}のあたり(1本指で見回す・2本指で寄る)`;if(hn&&hn.textContent!==tx)hn.textContent=tx}
 // ②のときだけゆりかもめのボタンを横取りする(今の街と①ではもとのまま)
 document.addEventListener('click',e=>{if(!e.target.closest||!e.target.closest('#mapyuri'))return;
  if(FLY.on){e.stopPropagation();e.preventDefault();off();return}
  if(mode>=2&&!(window.RIDE&&RIDE.on)){if(mode===3||window.EPR&&EPR.on){e.stopPropagation();e.preventDefault();return}e.stopPropagation();e.preventDefault();on()}},true);
 setInterval(()=>{document.body.classList.toggle('chmode',mode===3);if(FLY.on||(window.RIDE&&RIDE.on)||!ybtn)return;const t=mode===2?'空飛ぶクルマに乗る':'ゆりかもめに乗る';if(ybtn.textContent!==t)ybtn.textContent=t},400)}

/* ---------- v165: 1000mタワーの展望台に上がる・水上タクシーに乗る(②と、③でそれが建ったあと) ----------
   塔: 今ある縦の骨のあいだを通るガラス張りのエレベーターで上がり、今ある3段の屋外デッキ(350・620・880m)に出る。
   船: 今走っているお台場行きの1そうに乗り、客室(または外)からレインボーブリッジの下を通る。
   エレベーター・客室のつくりは想像 */
/* v184: イーパレットに乗っている間は、計器が見えるように下の説明をたたむ(降りたら戻す) */{let ep=false,was=false;new MutationObserver(()=>{const e=document.body.classList.contains('epmode');if(e===ep)return;ep=e;const sh=$('#fsheet');if(e){was=!sh.classList.contains('min');if(was)$('#fgrab').click()}else if(was&&sh.classList.contains('min'))$('#fgrab').click()}).observe(document.body,{attributes:true,attributeFilter:['class']})}
$('#ftools').append($('#fwoff'),...['#mapepv','#mapspd','#mapsta','#mapcab','#cabgear'].map($).filter(Boolean));/* v181: 右上のボタンは、乗っている間も同じ列に並べる */
{const sbtn=$('#mapspd'),bBoat=$('#fwboat'),bTow=$('#fwtower'),bPark=$('#fwpark'),bOff=$('#fwoff'),box2=$('#fwx'),capF=$('#fwcap'),fade=$('#fwfade');
 const mkB=(t,f)=>{const b=document.createElement('button');b.className='mapclose';b.type='button';b.textContent=t;b.hidden=true;b.addEventListener('click',e=>{e.stopPropagation();f()});box2.append(b);return b};
 // 部品をひとつの形にまとめる道具(影は色に焼き込む)
 const kit=()=>{const VP=[],VC=[],K=new T.Color();
  const put=(g,c,k=1)=>{g=g.index?g.toNonIndexed():g;const p=g.attributes.position,n=g.attributes.normal;K.set(c);for(let i=0;i<p.count;i++){VP.push(p.getX(i),p.getY(i),p.getZ(i));const f=k*(.80+.16*n.getY(i)+.05*Math.abs(n.getX(i))-.04*n.getZ(i));VC.push(K.r*f,K.g*f,K.b*f)}};
  const bx=(x,y,z,w,h,d,c,k)=>put(new T.BoxGeometry(w,h,d).translate(x,y,z),c,k),rb=(x,y,z,w,h,d,r,c,rx=0)=>put(new RoundedBoxGeometry(w,h,d,2,r).rotateX(rx).translate(x,y,z),c),
   cy=(x,y,z,r,h,c)=>put(new T.CylinderGeometry(r,r,h,10).translate(x,y,z),c),pipe=(P,r,c)=>put(new T.TubeGeometry(new T.CatmullRomCurve3(P.map(a=>V(...a)),false,'catmullrom',.2),P.length*4,r,7),c);
  const man=(x,y,z,ry,top,pants,hair)=>{const m=new T.Matrix4().makeRotationY(ry).setPosition(x,y,z),q=(g,c)=>put(g.applyMatrix4(m),c),cp=(r,l,a,b,c,d,rx=0)=>q(new T.CapsuleGeometry(r,l,3,9).rotateX(rx).translate(a,b,c),d),h=-.40;
   q(new T.CapsuleGeometry(.155,.36,4,12).scale(1.15,1,.72).translate(0,1.14+h,0),top);q(new T.CylinderGeometry(.045,.05,.1,10).translate(0,1.47+h,0),0xd2a98c);
   q(new T.SphereGeometry(.10,14,12).scale(.9,1.14,1).translate(0,1.60+h,.01),0xd2a98c);q(new T.SphereGeometry(.108,14,10,0,PI*2,0,1.75).rotateX(-.45).scale(.95,1.12,1.04).translate(0,1.615+h,-.005),hair);
   for(const k of[-1,1]){cp(.07,.34,k*.09,.52,.20,pants,PI/2);cp(.055,.34,k*.09,.24,.42,pants);q(new T.BoxGeometry(.09,.07,.24).translate(k*.09,.035,.46),0x2a2a2c);cp(.042,.20,k*.21,1.18+h,.02,top,-.2);cp(.038,.20,k*.16,.98+h,.15,top,1.25)}};
  const mesh=()=>{const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(VP,3));g.setAttribute('color',new T.Float32BufferAttribute(VC,3));const m=new T.Mesh(g,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide}));m.frustumCulled=false;return m};
  return{put,bx,rb,cy,pipe,man,mesh}};
 const tint=(m,lo)=>{const d=DAY.value;m.color.setRGB(lo+(.98-lo)*d,lo-.04+(1.02-lo)*d,lo-.10+(1.08-lo)*d)};

 /* ----- 共通: 乗る・降りる・カメラ ----- */
 const UP=V(0,1,0),tg=V(0,0,0),pv=V(0,0,0),of=V(0,0,0),tq=new T.Quaternion();let ID=.03,hr=0,f0=0,rs0=0,ha=0,first=true,inn=true,wasOpen=false,lastH='';
 const lens=()=>{const w=innerWidth,h=innerHeight,a=w/h,I=FW.on&&inn;cam.fov=I?Math.min(80,2*Math.atan(Math.tan((a>1?80:58)*PI/360)/a)*180/PI):f0;cam.near=FW.on?(I?FW.on.nr:.1):1;cam.updateProjectionMatrix();
  const s=h*FUT.R.getPixelRatio()/(2*Math.tan(cam.fov*PI/360));for(const m of FUT.PTS)m.uniforms.uScale.value=s};
 const view=i=>{inn=i;ctl.minDistance=inn?ID:.6;ctl.maxDistance=inn?ID:14;ctl.rotateSpeed=(inn?-.55:1)*rs0;ctl.minPolarAngle=inn?.45:.2;ctl.maxPolarAngle=inn?2.35:1.5;first=true;lens()};
 const start=who=>{const R=window.RIDE;if(!R||R.on||FW.on||window.EPR&&EPR.on)return false;flyAnim=null;if(tour)stopTour();playing=false;syncYear();window.ODB_PSTOP&&ODB_PSTOP();f0=cam.fov;rs0=ctl.rotateSpeed;FW.on=who;FW.rs=R.step;FW.rr=R.re;R.step=()=>{};R.re=()=>{};R.on=true;R.alt=true;R.fast=false;ctl.enablePan=false;
  wasOpen=!sheet.classList.contains('min');if(wasOpen)$('#fgrab').click();sbtn.textContent='早送り';document.body.classList.add('ridemode','fwmode');capF.hidden=false;return true};
 FW.off=()=>{if(!FW.on)return;const w=FW.on,R=window.RIDE;FW.on=null;R.on=R.alt=false;R.step=FW.rs;R.re=FW.rr;window.RCU&&(RCU.value.w=0);for(const b of box2.children)b.hidden=true;
  document.body.classList.remove('ridemode','fwmode','fwname','fwdeck','fwwalk','fwpark');capF.hidden=true;fade.classList.remove('on');if(wasOpen&&!lowV.matches&&sheet.classList.contains('min'))$('#fgrab').click();
  ctl.minDistance=6;ctl.maxDistance=900;ctl.enablePan=true;ctl.rotateSpeed=rs0;ctl.minPolarAngle=0;ctl.maxPolarAngle=1.48;lens();
  of.subVectors(cam.position,ctl.target);of.y=Math.max(of.y,Math.hypot(of.x,of.z)*.45);of.setLength(w===WB?24:70);cam.position.copy(ctl.target).add(of);ctl.update();w.end()};
 /* 目の位置p(m)と、進む向きan。指で回した向きは保ったまま、向きの変化だけ一緒に回す。tiltは船の傾き */
 const look=(p,an,dt,tilt,dist=2,pit=.027)=>{let da=0;if(tilt&&tilt.full)an=ha=0;/* 車の中の向きで見回し、最後に車ごと傾ける(宙返り) */if(first)ha=an;else{da=Math.atan2(Math.sin(an-ha),Math.cos(an-ha))*(1-Math.exp(-dt*(hr||(window.RIDE.fast?8:3))));ha+=da}tg.copy(p).multiplyScalar(.1);
  if(first){const d=inn?ID:dist;of.set(-Math.sin(ha)*d,inn?d*pit:d*.2,-Math.cos(ha)*d);first=false}else of.subVectors(cam.position,pv).applyAxisAngle(UP,da);
  cam.position.copy(tg).add(of);ctl.target.copy(tg);pv.copy(tg);cam.lookAt(tg);if(tilt&&inn)cam.quaternion.premultiply(tilt);window.RCU&&RCU.value.set(cam.position.x,cam.position.y,cam.position.z,1);
  document.body.classList.toggle('fwname',!!MAP.lab)};
 const say=h=>{if(h!==lastH){lastH=h;capF.innerHTML=h}};
 FW.step=dt=>{FW.on.step(dt)};
 bOff.addEventListener('click',e=>{e.stopPropagation();FW.off()});addEventListener('resize',()=>{if(FW.on)setTimeout(lens,60)});
 setInterval(()=>{const f=(b,k)=>{const h=!!FW.on||!(k>.9);if(b.hidden!==h)b.hidden=h};f(bBoat,wtaxi.k);f(bTow,spire.k);f(bPark,fdome.k)},300);

 /* ----- 1000mタワー ----- */
 const TW={nr:.05};FW.ring=ring;{const COL=(()=>{// 外壁の縦の列のうち、骨(8列ごと)と支え(4列ごと)のあいだで、620mのところがいちばんお台場を向く列
   let b=2,bd=9;for(let i=2;i<96;i+=4){const p=spire.PT(99,i,0),a=Math.atan2(p.z-SP.z,p.x-SP.x),d=Math.abs(Math.atan2(Math.sin(a-Math.atan2(-SP.z,-SP.x)),Math.cos(a-Math.atan2(-SP.z,-SP.x))));if(d<bd){bd=d;b=i}}return b})();
  // 塔の形のデータは、画面に送ったあと捨てられる(軽くするため)ので、この列の位置と外向きを最初に控えておく
  const RH=1000/160,WL=[],WN=[];for(let r=0;r<=160;r++){const p=spire.PT(r,COL,0);WL.push(p);WN.push(V(p.x-SP.x,0,p.z-SP.z).normalize())}
  const EP=(h,off,o)=>{const f=Math.max(0,Math.min(159.99,h/RH)),r=Math.floor(f),k=f-r;o.lerpVectors(WL[r],WL[r+1],k);return o.addScaledVector(WN[r],off*(1-k)).addScaledVector(WN[r+1],off*k)};// h=塔の根元からの高さ
  const OF=3.1,BASE=34.1,DK=[350,620,880].map(h=>({h,f:h+7.06,r:spire.sh(h)*1.45+6}));
  const g=spire.g,p0=V(0,0,0),p1=V(0,0,0);const HA=h=>{EP(h,OF,p0);return Math.atan2(p0.x-SP.x,p0.z-SP.z)};
  // レール2本と、外壁への留め具(約12mごと)
  {const k=kit();for(const s of[-1,1]){const P=[];for(let h=BASE;h<=DK[2].f+3;h+=8){const a=HA(h);EP(h,1.5,p1);P.push(V(p1.x+Math.cos(a)*s*1.05,p1.y,p1.z-Math.sin(a)*s*1.05))}k.put(new T.TubeGeometry(new T.CatmullRomCurve3(P),P.length*2,.13,5),0xdfe4e6)}
   for(let h=BASE+6;h<DK[2].f;h+=12){const a=HA(h);EP(h,.8,p1);k.put(new T.BoxGeometry(2.3,.16,1.5).rotateY(a).translate(p1.x,p1.y,p1.z),0xc3cace)}const m=k.mesh();TW.rail=m;g.add(m)}
  // 展望台ごとの昇降路(床を通り抜ける箱)と、デッキに立つ乗り場。戸は左右に開く
  const HS=DK.map(d=>{const G=new T.Group(),a=HA(d.f);EP(d.f,OF,p0);G.position.copy(p0);G.rotation.y=a;const k=kit(),W0=1.72,D0=1.5,lean=(q,o)=>{EP(d.f+q,OF,p1);p1.sub(p0);o[0]=p1.x*Math.cos(a)-p1.z*Math.sin(a);o[1]=p1.x*Math.sin(a)+p1.z*Math.cos(a)};
   const sh2=(w,h,dd,x,y,z,c,f)=>{const b=new T.BoxGeometry(w,h,dd,1,2,1).translate(x,y,z),q=b.attributes.position,o=[0,0];for(let i=0;i<q.count;i++){lean(q.getY(i),o);q.setX(i,q.getX(i)+o[0]);q.setZ(i,q.getZ(i)+o[1])}k.put(b,c,f)};
   for(const s of[-1,1])sh2(.12,14.3,D0*2,s*W0,-7.15,0,0x4a5054);sh2(W0*2,14.3,.12,0,-7.15,D0,0x4a5054);sh2(W0*2,14.3,.12,0,-7.15,-D0,0x3b4044);// 床の下
   for(let y=-13;y<-.6;y+=2.4)sh2(2.2,.10,.05,0,y,D0-.10,0xfff0d0,1.25);// 昇降路の灯り
   for(const s of[-1,1]){k.bx(s*W0,1.7,0,.14,3.4,D0*2+.1,0xe6e9ea);k.bx(s*1.32,1.7,D0,.86,3.4,.14,0xe6e9ea)}k.bx(0,1.7,-D0,W0*2,3.4,.14,0xe6e9ea);k.bx(0,2.95,D0,1.9,.9,.14,0xe6e9ea);k.bx(0,2.52,D0+.09,1.9,.05,.05,0x3fc8e8,1.2);
   const m=k.mesh();m.frustumCulled=true;m.geometry.computeBoundingSphere();G.add(m);
   const dr=[-1,1].map(s=>{const q=kit();q.bx(0,1.25,0,.90,2.5,.05,0xb9c1c5);q.bx(s*-.36,1.25,.035,.04,2.3,.03,0x8b9398);const t=q.mesh();t.frustumCulled=true;t.geometry.computeBoundingSphere();t.position.set(s*.45,0,D0-.08);G.add(t);return t});
   // 札
   const cv=document.createElement('canvas');cv.width=512;cv.height=96;const x=cv.getContext('2d');x.fillStyle='#16242e';x.fillRect(0,0,512,96);x.fillStyle='#fff';x.font='700 50px "Hiragino Sans","Noto Sans JP",sans-serif';x.textAlign='center';x.fillText(`展望台　${d.h}m`,256,66);const tx=new T.CanvasTexture(cv);tx.colorSpace=T.SRGBColorSpace;
   const sg=new T.Mesh(new T.PlaneGeometry(1.8,.34).translate(0,2.98,D0+.08),new T.MeshBasicMaterial({map:tx}));G.add(sg);g.add(G);return{G,m,dr,sg,a}});
  // かご: 三方がガラスのわく、背中側に戸
  const CB2=new T.Group();CB2.visible=false;g.add(CB2);{const k=kit(),w=1.25,z0=-1.05,z1=1.15;k.bx(0,-.04,.05,w*2,.08,2.2,0x8d8a84);k.bx(0,2.5,.05,w*2,.10,2.2,0xe8eaea);
   for(const s of[-1,1]){k.bx(s*w,1.23,z1,.07,2.5,.07,0xcfd5d8);k.bx(s*w,1.23,z0,.10,2.5,.10,0xcfd5d8);k.bx(s*w,.10,.05,.05,.16,2.2,0xcfd5d8);k.bx(s*w,2.38,.05,.05,.12,2.2,0xcfd5d8);k.pipe([[s*(w-.09),1.02,z0+.1],[s*(w-.09),1.02,0],[s*(w-.09),1.02,z1-.12]],.02,0xb4b7b9)}
   k.bx(0,.02,z1,w*2,.05,.05,0xcfd5d8);k.bx(0,2.38,z1,w*2,.12,.05,0xcfd5d8);
   k.bx(0,1.23,z0,w*2,2.5,.05,0xdcdfe0);k.bx(0,1.1,z0+.03,.02,2.2,.03,0x7d868b);k.bx(.95,1.2,z0+.05,.16,.42,.03,0x23292d);k.bx(0,2.44,.05,1.6,.02,.05,0xffffff,1.25);TW.cm=k.mesh();CB2.add(TW.cm)}
  TW.mats=[TW.rail.material,TW.cm.material,...HS.flatMap(h=>[h.m.material,...h.dr.map(d=>d.material)])];
  // デッキの人(想像): 手すりと塔のあいだをゆっくり歩く。植え込みのある帯は通らない
  TW.crowd=crowd(g,MOB?30:48,()=>{const d=DK[(rnd()*3)|0],a=rnd()*PI*2,w=d.r-spire.sh(d.h)*1.3,ro=d.r-6-rnd()*Math.max(1,w*.35),a2=a+rr(-1,1)*Math.min(.5,14/ro),r2=d.r-6-rnd()*Math.max(1,w*.35);return[SP.x+Math.cos(a)*ro,SP.z+Math.sin(a)*ro,SP.x+Math.cos(a2)*r2,SP.z+Math.sin(a2)*r2,SP.y+d.f]});
  {const f=spire.tick;spire.tick=t=>{f(t);TW.crowd(t);for(const m of TW.mats)tint(m,.42)}}
  // 正面に見えるもの(②と計画の名札の位置から)
  const DIR=['北','北東','東','南東','南','南西','西','北西'],fw=V(0,0,0);
  const front=p=>{cam.getWorldDirection(fw);const a=Math.atan2(fw.x,fw.z);let b=null,bd=.16;for(const it of ITEMS){if(it===spire||it.sub||!(it.k>.6)||!it.lab)continue;const dx=it.lab.x-p.x,dz=it.lab.z-p.z,d=Math.hypot(dx,dz);if(d<150)continue;const e=Math.abs(Math.atan2(Math.sin(Math.atan2(dx,dz)-a),Math.cos(Math.atan2(dx,dz)-a)));if(e<bd){bd=e;b=[it.name,d]}}
   const c=DIR[Math.round((PI-a)/(PI/4)+8)%8];return`<span>${c}の方角${b?`　正面に ${b[0]}<br>(約${b[1]<1000?Math.round(b[1]/50)*50+'m':(b[1]/1000).toFixed(1)+'km'}先)`:''}</span>`};
  let st='',lv=0,to=0,h=0,v=0,q=0,ph=0,ph0=0,walk=false,rg=0;const eye=V(0,0,0),AN=a=>PI/2-a;// 塔のまわりの角度→カメラの向き
  const up=mkB('上の展望台へ',()=>go(lv+1)),dn=mkB('下の展望台へ',()=>go(lv-1)),wk=mkB('ぐるっと歩く',()=>{walk=!walk;wk.textContent=walk?'止まる':'ぐるっと歩く';document.body.classList.toggle('fwwalk',walk)});
  const btns=()=>{const d=st==='deck';up.hidden=!(d&&lv<2);dn.hidden=!(d&&lv>0);wk.hidden=!d;document.body.classList.toggle('fwdeck',d);if(!d&&walk){walk=false;wk.textContent='ぐるっと歩く';document.body.classList.remove('fwwalk')}};
  const go=n=>{if(st==='fade')return;const from=st===''?BASE:DK[lv].f;st='fade';btns();fade.classList.add('on');setTimeout(()=>{if(FW.on!==TW)return;lv=n;h=from;to=DK[n].f;v=0;st='cab';TW.nr=.05;CB2.visible=true;for(const s of HS)s.o=0;view(true);fade.classList.remove('on')},380)};
  TW.end=()=>{st='';walk=false;wk.textContent='ぐるっと歩く';CB2.visible=false;for(const s of HS)s.o=0;pose();fly(spire.view)};
  const pose=()=>{for(const s of HS)s.dr.forEach((d,i)=>{d.position.x=(i?1:-1)*(.45+.86*sm(s.o||0))})};
  TW.step=dt=>{if(spire.k<.5){FW.off();return}const D=dt*(window.RIDE.fast?4:1);
   if(st==='cab'){const s=Math.sign(to-h)||1,rem=Math.abs(to-h);v=Math.min(12,v+1.1*D,Math.sqrt(2*1.1*rem)+.05);h+=s*Math.min(rem,v*D);if(Math.abs(to-h)<.01){h=to;v=0;st='door';q=0}}
   else if(st==='door'){q+=D;HS[lv].o=Math.min(1,q/1.1);pose();if(q>1.3){st='out';q=0;EP(to,OF,p0);ph0=Math.atan2(p0.z-SP.z,p0.x-SP.x);rg=Math.hypot(p0.x-SP.x,p0.z-SP.z);ph=ph0;/* 植え込みの正面に出るときは、よけて立つ */const w=PI/6,m=((ph-w/2)/w)-Math.round((ph-w/2)/w),gap=2.9/DK[lv].r;if(Math.abs(m*w)<gap)ph=ph-m*w+(m<0?-gap:gap)}}
   else if(st==='out'){const r1=DK[lv].r-.7,L=r1-rg;q=Math.min(1,q+D/(1.2+L/4.2));if(q>=1){st='deck';HS[lv].o=0;pose();CB2.visible=false;btns()}}
   else if(st==='deck'&&walk)ph-=1.25*D/(DK[lv].r-.7);
   if(st==='cab'||st==='door'){EP(h,OF,p0);const a=HA(h);CB2.position.copy(p0);CB2.rotation.y=a;eye.copy(p0);eye.x+=Math.sin(a)*.25;eye.z+=Math.cos(a)*.25;eye.y+=1.6;look(eye,a,dt)}
   else if(st==='out'||st==='deck'){const r1=DK[lv].r-.7,k=st==='deck'?1:sm(q),r=rg+(r1-rg)*k,a=st==='deck'?ph:ph0+(ph-ph0)*sm(Math.min(1,k*1.6));eye.set(SP.x+Math.cos(a)*r,SP.y+DK[lv].f+1.6+(st==='out'||walk?Math.abs(Math.sin(U.time.value*5.2))*.025:0),SP.z+Math.sin(a)*r);look(eye,AN(a),dt)}
   if(st==='fade')return;
   if((st==='out'||st==='deck')!==(TW.nr>.06)){TW.nr=TW.nr>.06?.05:.1;lens()}/* 遠くまで見えるので、手前の描き始めをできるだけ離す(遠くの海と陸がちらつかない) */
   say(st==='deck'?`<b>${DK[lv].h}mの展望台</b>${front(eye)}<small>塔もデッキも想像・1本指で見回す</small>`:st==='cab'?`<b>${to>h?'上へ':'下へ'}　${DK[lv].h}mの展望台</b><span>高さ ${Math.round(h)}m・時速${Math.round(v*3.6)}km</span><small>エレベーターは想像・1本指で見回す</small>`:`<b>${DK[lv].h}mの展望台</b><span>デッキに出ます</span><small>1本指で見回す</small>`)};
  bTow.addEventListener('click',e=>{e.stopPropagation();if(!start(TW))return;st='';lv=0;say('<b>1000mタワー</b><span>エレベーターに乗ります</span>');go(0)});TW.st=()=>({st,lv,h,v,ph,q});TW.dk=DK}

 /* ----- v176: 海上都市の遊園地に降りて歩く(依頼「遊園地も降り立って見たい」) -----
    近くで見る細かい形(葉のある木・屋台の中・馬・街灯・ベンチ・足もとの草)は、初めて降りるときに作り、降りている間だけ出す。上から見るときの重さは増えない */
 const PW={nr:.012};{const K=fdome.pk,{X,Z,at,cd,grd,gy,onP,PZ,BR,AC}=K,DX=Math.cos(AC),DZ=Math.sin(AC),stepB=$('#fwstep');
  let D=null,far=[],grass=null,gx=1e9,gz=1e9;const hs=(a,b)=>{const v=Math.sin(a*127.1+b*311.7)*43758.5453;return v-Math.floor(v)};
  const canvas=(w,h,f)=>{const c=document.createElement('canvas');c.width=w;c.height=h;f(c.getContext('2d'));const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return t};
  const glowN=(m,k)=>{m.onBeforeCompile=s=>{s.uniforms.uNight=U.night;s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nuniform float uNight;').replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>\ntotalEmissiveRadiance+=diffuseColor.rgb*uNight*${k.toFixed(2)};`)};m.customProgramCacheKey=()=>'pkglow'+k;return m};
  const build=()=>{D=new T.Group();D.visible=false;D.near=[];K.g.add(D);let sd=5381;const rn=()=>(sd=sd*16807%2147483647)/2147483647,rg2=(a,b)=>a+(b-a)*rn();
   const inst=(geo,mat,src,n)=>{geo.computeBoundingSphere();const m=new T.InstancedMesh(geo,mat,n||src.count);if(src){m.instanceMatrix=src.instanceMatrix;if(src.instanceColor)m.instanceColor=src.instanceColor}m.castShadow=true;m.receiveShadow=true;D.add(m);return m};
   // 木: 幹と枝、葉の束(抜き型の板を約130枚)
   const leafT=canvas(256,256,x=>{for(let i=0;i<150;i++){const a=rn()*PI*2,r=Math.sqrt(rn())*104,px=128+Math.cos(a)*r,py=128+Math.sin(a)*r,l=175+rn()*80|0;x.save();x.translate(px,py);x.rotate(rn()*PI*2);x.fillStyle=`rgb(${l-12},${l},${l-34})`;x.beginPath();x.moveTo(0,-15);x.quadraticCurveTo(9,-3,0,15);x.quadraticCurveTo(-9,-3,0,-15);x.fill();x.strokeStyle='rgba(60,80,40,.35)';x.lineWidth=1;x.beginPath();x.moveTo(0,-13);x.lineTo(0,13);x.stroke();x.restore()}});
   {const P=[],N=[],UV=[],CO=[],q=new T.Quaternion(),e=new T.Euler(),v=V(0,0,0);for(const[cx,cy,cz,R,n]of[[0,1.55,0,1,58],[.55,1.15,.3,.72,36],[-.45,1.3,-.4,.68,36]])for(let i=0;i<n;i++){const y=1-2*(i+.5)/n,a=i*2.39996,rr0=Math.sqrt(1-y*y),dx=Math.cos(a)*rr0,dz=Math.sin(a)*rr0,rd=R*(i%4===0?.55:rg2(.8,1)),sz=rg2(.30,.42)*(.7+.3*R),px=cx+dx*rd,py=cy+y*rd,pz=cz+dz*rd;q.setFromEuler(e.set(rn()*PI,rn()*PI*2,rn()*PI));const sh=(.52+.34*(y*.5+.5)+.14*(py/2.5))*(i%4===0?.62:1);
     for(const[a1,b1]of[[-1,-1],[1,-1],[1,1],[-1,-1],[1,1],[-1,1]]){v.set(a1*sz,b1*sz,0).applyQuaternion(q);P.push(px+v.x,py+v.y,pz+v.z);N.push(dx,y*.8+.35,dz);UV.push(a1*.5+.5,b1*.5+.5);CO.push(sh,sh,sh)}}
    const lg=new T.BufferGeometry();[['position',P,3],['normal',N,3],['uv',UV,2],['color',CO,3]].forEach(([k,a,n])=>lg.setAttribute(k,new T.Float32BufferAttribute(a,n)));lg.normalizeNormals();
    const lm=new T.MeshStandardMaterial({map:leafT,alphaTest:.42,side:T.DoubleSide,roughness:.85,vertexColors:true});
    /* 裏から見た葉も表と同じ明るさに(葉は光を通す) */lm.onBeforeCompile=s=>{s.fragmentShader=s.fragmentShader.replace('#include <normal_fragment_begin>','vec3 normal=normalize(vNormal);vec3 nonPerturbedNormal=normal;')};lm.customProgramCacheKey=()=>'pkleaf';
    const l=inst(lg,lm,K.tr);l.count=K.tr.count;
    const tk=[[new T.CylinderGeometry(.075,.13,2.1,9).translate(0,-.25,0),'#6e5a47'],[new T.CylinderGeometry(.13,.24,.35,9).translate(0,-1.2,0),'#66523f']];for(const[a,b]of[[V(0,.35,0),V(.55,1.2,.3)],[V(0,.3,0),V(-.45,1.3,-.4)],[V(0,.6,0),V(.1,1.9,.1)],[V(0,.5,0),V(-.3,1.3,.45)]])tk.push([K.beam(a,b,.045,6),'#6a5643']);
    const bark=canvas(64,128,x=>{x.fillStyle='#fff';x.fillRect(0,0,64,128);for(let i=0;i<120;i++){const v=150+rn()*90|0;x.fillStyle=`rgba(${v},${v-10},${v-22},.6)`;x.fillRect(rn()*64,rn()*128,1+rn()*3,8+rn()*30)}});bark.wrapS=bark.wrapT=T.RepeatWrapping;bark.repeat.set(3,3);
    const t2=new T.InstancedMesh(mergeC(tk),new T.MeshStandardMaterial({vertexColors:true,map:bark,roughness:.95}),K.tr.count);t2.geometry.computeBoundingSphere();t2.instanceMatrix=K.tr.instanceMatrix;t2.castShadow=true;D.add(t2);far.push(K.tr)}
   // 屋台: 前があいた売り場(棚・品物・店の人)、しま模様の日よけ、看板
   {const W='#ffffff',c=[],b=(x,y,z,w,h,d,cl)=>c.push([new T.BoxGeometry(w,h,d).translate(x,y,z),cl]);
    b(0,.06,0,3.3,.3,2.5,'#8b8378');b(0,1.3,-1.17,3.2,2.4,.08,'#efe9dc');for(const s of[-1,1]){b(s*1.57,1.3,-.05,.08,2.4,2.3,'#efe9dc');b(s*1.56,1.3,1.13,.13,2.45,.13,W)}
    b(0,.62,1.1,3.05,.85,.1,W);for(let i=0;i<9;i++)b(-1.36+i*.34,.62,1.16,.03,.78,.03,'#e8e2d4');b(0,1.09,1.18,3.35,.07,.62,'#b98a56');b(0,2.52,-.02,3.5,.12,2.6,'#e7e2d6');b(0,1.55,-1.0,2.7,.05,.3,'#b98a56');b(0,1.95,-1.0,2.7,.05,.3,'#b98a56');b(0,2.40,-.1,2.4,.04,.1,'#fff6e0');
    const G=['#d9534f','#f0b445','#5aa469','#e98aa8','#4a78c2','#f6efe0'];for(let k=0;k<2;k++)for(let i=0;i<11;i++){const h=.13+.09*hs(i,k);c.push([new T.CylinderGeometry(.07,.06,h,9).translate(-1.2+i*.24,1.58+k*.4+h/2,-1.0),G[(i*3+k)%6]])}
    for(let i=0;i<5;i++)c.push([new T.CylinderGeometry(.075,.055,.2,10).translate(-1.25+i*.2,1.22,1.25),G[i]]);b(.95,1.24,1.1,.5,.24,.34,'#39424a');b(.95,1.37,1.1,.44,.03,.28,'#cfd6da');
    for(let i=0;i<8;i++){const x=-1.54+i*.44,cl=i%2?'#f7f3ea':W;c.push([new T.BoxGeometry(.44,.05,1.35).rotateX(.34).translate(x,2.42,1.62),cl],[new T.CylinderGeometry(.22,.22,.035,12,1,false,PI/2,PI).rotateX(PI/2).translate(x,2.2,2.25),cl])}
    // 店の人
    c.push([new T.SphereGeometry(.11,12,10).scale(1,1.14,1.05).translate(-.35,1.72,.35),'#c9a184'],[new T.SphereGeometry(.118,12,8,0,PI*2,0,1.5).translate(-.35,1.755,.34),'#f4f1ea'],[new T.CapsuleGeometry(.18,.42,4,10).scale(1,1,.7).translate(-.35,1.26,.33),'#f4f1ea'],[new T.CapsuleGeometry(.045,.42,3,7).rotateX(-1).translate(-.56,1.27,.52),'#c9a184'],[new T.CapsuleGeometry(.045,.42,3,7).rotateX(-1).translate(-.14,1.27,.52),'#c9a184']);
    const cm=K.cMat(),f0=cm.onBeforeCompile;cm.customProgramCacheKey=()=>'pkstall';cm.onBeforeCompile=s=>{f0(s);s.uniforms.uNight=U.night;/* 夜は店の中だけ暖かく灯る */
     s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vSl;').replace('#include <begin_vertex>','#include <begin_vertex>\nvSl=position;');
     s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nuniform float uNight;varying vec3 vSl;').replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>\ntotalEmissiveRadiance+=diffuseColor.rgb*vec3(1.,.74,.45)*uNight*.62*step(abs(vSl.x),1.535)*step(-1.14,vSl.z)*smoothstep(1.7,.9,vSl.z)*smoothstep(.2,2.4,vSl.y);`)};
    inst(mergeC(c),cm,K.km);far.push(K.km,K.fs);
    const NM=['ポップコーン','クレープ','ソフトクリーム','焼きそば','ジュース','チュロス','たこ焼き','かき氷'],BG=['#c8443f','#d98a2b','#3c8f8a','#7a4a2e','#3f6fae','#a8603a','#b23a2e','#4f9ac0'];
    const at1=canvas(512,1024,x=>NM.forEach((n,i)=>{x.fillStyle=BG[i];x.fillRect(0,i*128,512,128);x.strokeStyle='#fff3d6';x.lineWidth=6;x.strokeRect(9,i*128+9,494,110);x.fillStyle='#fffaf0';x.font='800 62px "Hiragino Maru Gothic ProN","Hiragino Sans","Noto Sans JP",sans-serif';x.textAlign='center';x.textBaseline='middle';x.fillText(n,256,i*128+67,460)}));
    const Q=[],wd=[];K.SL.forEach(([x,z,ry],i)=>{const k=i*5%8,p=new T.PlaneGeometry(2.7,.62),u=p.attributes.uv;for(let j=0;j<4;j++)u.setY(j,1-(k+1-u.getY(j))/8);const y=grd0(x,z)-.05;Q.push(p.translate(0,2.98,1.02).rotateY(ry).translate(X+x,y,Z+z));wd.push([new T.BoxGeometry(2.82,.74,.08).translate(0,2.98,.96).rotateY(ry).translate(X+x,y,Z+z),'#f3e7c9'])});
    D.add(new T.Mesh(mergeGeometries(Q),glowN(new T.MeshStandardMaterial({map:at1,roughness:.6}),.32)),new T.Mesh(mergeC(wd),new T.MeshStandardMaterial({vertexColors:true,roughness:.7})))}
   // メリーゴーラウンドの馬
   {const o='#f7f5ef',m='#c9a25a',d='#4a3b30',c=[],cp=(a,b2,r0,cl,n)=>c.push([K.beam(V(...a),V(...b2),r0,n||8),cl]),sp=(x,y,z,a,b2,c2,cl,rx=0)=>c.push([new T.SphereGeometry(1,14,10).scale(a,b2,c2).rotateX(rx).translate(x,y,z),cl]);
    sp(0,1.52,.02,.30,.33,.66,o);sp(0,1.56,-.42,.29,.33,.36,o);sp(0,1.58,.42,.27,.34,.32,o);
    sp(0,1.92,.66,.145,.42,.2,o,.55);sp(0,2.12,.80,.11,.24,.15,o,.5);sp(0,2.27,.98,.10,.115,.24,o,.42);sp(0,2.17,1.16,.075,.08,.11,o,.42);
    for(const s of[-1,1]){c.push([new T.ConeGeometry(.035,.13,6).translate(s*.055,2.43,.85),o]);sp(s*.088,2.31,1.0,.018,.022,.022,'#1b1b1e');
     cp([s*.15,1.35,.48],[s*.15,1.02,.72],.075,o);cp([s*.15,1.02,.72],[s*.15,.74,.55],.045,o);cp([s*.15,.74,.55],[s*.15,.64,.60],.055,d);cp([s*.16,1.38,-.5],[s*.16,.98,-.62],.09,o);cp([s*.16,.98,-.62],[s*.16,.66,-.86],.048,o);cp([s*.16,.66,-.86],[s*.16,.57,-.84],.055,d);sp(s*.15,1.02,.72,.055,.055,.055,o);sp(s*.16,.98,-.62,.06,.06,.06,o)}
    for(let i=0;i<9;i++){const k=i/8;sp(0,2.42-.72*k,.80-.42*k,.035,.12,.09,m,.5)}for(let i=0;i<6;i++)sp(0,1.66-.12*i,-.80-.05*Math.sin(i),.06-.004*i,.12,.07,m,-.2);
    sp(0,1.84,-.02,.24,.09,.30,'#ffffff');c.push([new T.BoxGeometry(.62,.34,.44).translate(0,1.62,-.02),'#ffffff'],[new T.TorusGeometry(.30,.022,5,20).scale(1,1.12,1).translate(0,1.55,.24),m],[new T.TorusGeometry(.115,.014,5,14).rotateX(.42).translate(0,2.22,1.06),'#b23a2e'],[new T.CylinderGeometry(.032,.032,4.4,10).translate(0,2.4,0),'#d4a94a']);
    const g2=mergeC(c);g2.computeBoundingSphere();const h=K.horse,m2=new T.InstancedMesh(g2,h.material,h.count);m2.instanceMatrix=h.instanceMatrix;m2.instanceColor=h.instanceColor;m2.castShadow=true;m2.visible=false;h.parent.add(m2);PW.hm=m2;far.push(h)}
   // v177: 乗り物の席(乗ったときに手前に見える形)
   {const sm2=()=>new T.MeshStandardMaterial({vertexColors:true,roughness:.5,metalness:.15,side:T.DoubleSide}),B=(x,y,z,w,h,d,c)=>[new T.BoxGeometry(w,h,d).translate(x,y,z),c];
    /* 観覧車のゴンドラの中: 床・向かい合わせの長いす・四方の窓わく・天井の灯り */
    const G=new T.Group(),W='#eef0ef',F='#3a444b',S5='#8c5a3a',c=[B(0,-3.55,0,2.06,.1,2.06,'#77716a'),...[-1,1].flatMap(a=>[B(a*.93,-1.42,0,.24,.1,2.1,W),B(0,-1.42,a*.93,2.1,.1,.24,W)]),B(0,-1.42,0,.5,.1,2.1,W),[new T.CylinderGeometry(.08,.08,1.4,10).translate(0,-.7,0),'#cfd3d6'],B(0,-1.5,0,.7,.04,.7,'#fff3d8')];
    for(const a of[-1,1])for(const b of[-1,1])c.push(B(a*.99,-2.5,b*.99,.09,2.1,.09,W));for(const a of[-1,1]){c.push(B(a*.99,-2.98,0,.06,.06,1.95,F),B(0,-2.98,a*.99,1.95,.06,.06,F),B(a*.99,-1.52,0,.06,.1,1.95,F),B(0,-1.52,a*.99,1.95,.1,.06,F),B(0,-3.16,a*.72,1.84,.09,.46,S5),B(0,-3.03,a*.93,1.84,.18,.06,S5),B(0,-3.35,a*.6,1.84,.3,.05,F))}
    const pm=new T.MeshStandardMaterial({color:0xffffff,roughness:.45,side:T.DoubleSide}),pn=[];for(const a of[-1,1])pn.push(new T.BoxGeometry(.05,.54,1.95).translate(a*1.0,-3.27,0),new T.BoxGeometry(1.95,.54,.05).translate(0,-3.27,a*1.0));
    const im=glowN(sm2(),.16);G.add(new T.Mesh(mergeC(c),im),new T.Mesh(mergeGeometries(pn),pm));G.userData.paint=pm;G.visible=false;D.add(G);D.cab=G;
    /* 空中ブランコ: 2本の鎖でつった、背もたれと安全バーのあるいす */
    {const w=K.sw,q=[[new T.ConeGeometry(6.6,2.4,24).translate(0,1.2,0),'#36a39c'],[new T.CylinderGeometry(6.6,6.6,.6,24,1,true).translate(0,-.3,0),'#f6efe0']],n=Math.sin(w.ag),e=Math.cos(w.ag),M=new T.Matrix4();
     for(let i=0;i<24;i++){const a=i/24*PI*2,ca=Math.cos(a),sa=Math.sin(a),p=V(ca*(6.2+w.CL*n),-.5-w.CL*e,sa*(6.2+w.CL*n)),u=V(-n*ca,e,-n*sa),f=V(-sa,0,ca),d=u.clone().cross(f),cl=i%3?'#f0b445':'#e2574c';M.makeBasis(d,u,f).setPosition(p);const L=(g0,k)=>q.push([g0.applyMatrix4(M),k]);
      L(new T.BoxGeometry(.56,.06,.44),cl);L(new T.BoxGeometry(.56,.42,.05).translate(0,.26,-.22),cl);for(const k of[-1,1]){L(new T.CylinderGeometry(.012,.012,w.CL-.3,5).translate(k*.29,(w.CL-.3)/2+.3,0),'#c9ccce');L(K.beam(V(k*.29,.32,0),V(k*.29,.0,.2),.012,5),'#c9ccce');L(K.beam(V(k*.29,.32,0),V(k*.29,.0,-.2),.012,5),'#c9ccce')}L(new T.CylinderGeometry(.02,.02,.6,7).rotateZ(PI/2).translate(0,.3,.22),'#59636d')}
     const m=new T.Mesh(mergeC(q),sm2());m.castShadow=true;m.visible=false;w.sp2.add(m);D.near.push(m);far.push(w.m)}
    /* ジェットコースターの車: 前後2列の席、低い横板、丸い鼻先、ひざの安全バー */
    {const q=[B(0,.42,0,1.5,.1,2.4,'#2a2d33'),...[-1,1].map(k=>[new RoundedBoxGeometry(.14,.62,2.5,2,.06).translate(k*.78,.72,0),'#ffffff']),[new T.SphereGeometry(1,18,10,0,PI*2,0,PI/2).scale(.84,.5,.42).translate(0,.52,1.18),'#ffffff'],B(0,.7,1.12,1.5,.5,.12,'#ffffff'),B(0,.72,-1.2,1.6,.62,.1,'#ffffff')];
     for(const z of[-.72,.22]){for(const k of[-1,1]){q.push(B(k*.36,.66,z,.6,.16,.5,'#3f4a52'),[new T.BoxGeometry(.58,.72,.12).rotateX(-.16).translate(k*.36,1.02,z-.27),'#3f4a52'],[new T.TubeGeometry(new T.CatmullRomCurve3([V(k*.36-.2,.62,z+.48),V(k*.36-.18,1.02,z+.40),V(k*.36+.18,1.02,z+.40),V(k*.36+.2,.62,z+.48)]),14,.026,7),'#cfd6da'])}}
     for(const z of[-.8,.8])q.push([new T.CylinderGeometry(.18,.18,1.5,12).rotateZ(PI/2).translate(0,.25,z),'#3a3f45']);
     const g0=mergeC(q),o=K.co.cm,m=new T.InstancedMesh(g0,K.cMat(),o.count);m.instanceMatrix=o.instanceMatrix;m.instanceColor=o.instanceColor;m.frustumCulled=false;m.castShadow=true;D.add(m);far.push(o);
     /* 乗客: 両手を上げている */const w=[],TC=['#e2574c','#f6efe0','#36a39c','#f0b445'],HC=['#2b2320','#4a3324','#1d1b1c','#5a3b26'];[[-.36,.22],[.36,.22],[-.36,-.72],[.36,-.72]].forEach(([x,z],i)=>{const c=(a,b,r0,cl)=>w.push([K.beam(V(...a),V(...b),r0,7),cl]);w.push([new T.CapsuleGeometry(.17,.34,4,10).scale(1,1,.7).translate(x,1.08,z-.1),TC[i]],[new T.SphereGeometry(.115,12,10).scale(1,1.12,1.02).translate(x,1.55,z-.08),'#d2a98c'],[new T.SphereGeometry(.125,12,8,0,PI*2,0,1.65).rotateX(-.5).translate(x,1.57,z-.09),HC[i]]);
      for(const k of[-1,1]){c([x+k*.19,1.3,z-.08],[x+k*.27,1.58,z+.04],.042,TC[i]);c([x+k*.27,1.58,z+.04],[x+k*.25,1.9,z+.08],.035,'#d2a98c');c([x+k*.09,.8,z-.02],[x+k*.09,.8,z+.36],.07,'#2c3440')}});
     const rm=new T.InstancedMesh(mergeC(w),new T.MeshStandardMaterial({vertexColors:true,roughness:.8}),o.count);rm.frustumCulled=false;D.add(rm);K.co.ride=rm}}
   // v178: 自動運転車の車内(想像): 前と左右の大きな窓、右の前向きの席、うしろの長いす、つかまり棒、前の案内画面。前=+z・左=+x
   {const G=new T.Group(),q=[],W='#e9ebea',F='#30383e',S5='#3f6f86',R2=(x,y,z,w,h,d,c,r0=.03,rx=0)=>q.push([new RoundedBoxGeometry(w,h,d,2,r0).rotateX(rx).translate(x,y,z),c]),B=(x,y,z,w,h,d,c)=>q.push([new T.BoxGeometry(w,h,d).translate(x,y,z),c]);
    B(0,.38,0,2.0,.06,4.8,'#6d7276');B(0,2.42,0,2.0,.06,4.8,W);
    for(const k of[-1,1]){B(k*.55,2.38,0,.09,.03,4.1,'#fff4dc');B(k*.98,2.27,0,.08,.28,4.8,W);/* 角と途中の柱 */for(const z of[-2.36,2.36])R2(k*.95,1.6,z,.13,1.3,.13,W)}
    /* 窓の下の壁: 右は通し、左はドア(床近くまでガラス)のところをあける */B(-.99,.71,0,.06,.64,4.8,W);B(-.95,1.05,0,.05,.05,4.8,F);B(.99,.71,-1.27,.06,.64,2.26,W);B(.95,1.05,-1.27,.05,.05,2.26,F);B(.99,.71,1.84,.06,.64,1.12,W);B(.95,1.05,1.84,.05,.05,1.12,F);
    for(const z of[-.12,1.26])B(.98,1.3,z,.07,1.8,.07,F);B(.98,1.3,.57,.04,1.8,.05,F);B(.98,2.16,.57,.07,.08,1.4,F);B(-.98,1.62,-.95,.07,1.2,.08,W);
    for(const k of[-1,1]){B(0,.74,k*2.42,2.0,.7,.06,W);B(0,1.09,k*2.38,1.9,.05,.05,F);B(0,2.27,k*2.40,2.0,.28,.08,W)}
    /* 前の台と画面 */R2(0,.86,2.16,1.7,.34,.42,'#d5d9da',.07);R2(-.02,1.24,2.14,.66,.42,.05,'#14191d',.02,-.12);
    /* 席 */const seat=(x,z)=>{R2(x,.80,z,.46,.12,.46,S5,.05);R2(x,1.16,z-.25,.46,.66,.10,S5,.05,-.12);R2(x,1.55,z-.30,.26,.18,.09,S5,.04,-.12);B(x,.57,z,.10,.36,.30,F)};seat(-.62,.92);seat(-.62,-.32);for(const x of[-.62,0,.62])seat(x,-1.95);
    for(const[x,z]of[[.72,-.35],[.72,1.5]])q.push([new T.CylinderGeometry(.018,.018,1.98,10).translate(x,1.4,z),'#e8b53a']);for(const k of[-1,1])q.push([new T.CylinderGeometry(.016,.016,3.7,8).rotateX(PI/2).translate(k*.72,2.17,-.2),'#cfd6da']);for(let i=0;i<5;i++){const z=-1.5+i*.6;q.push([new T.TorusGeometry(.055,.011,6,16).translate(-.72,1.93,z),'#f4f4f1'],[new T.CylinderGeometry(.006,.006,.18,5).translate(-.72,2.08,z),'#59636d'])}
    const cv=canvas(384,240,x=>{x.fillStyle='#0d2430';x.fillRect(0,0,384,240);x.strokeStyle='#7fdcff';x.lineWidth=10;x.beginPath();x.ellipse(96,128,58,58,0,0,PI*2);x.stroke();x.fillStyle='#ffd166';for(const a of[.42,PI-.42]){x.beginPath();x.arc(96+58*Math.cos(a),128+58*Math.sin(a),11,0,PI*2);x.fill()}x.fillStyle='#fff';x.font='800 36px "Hiragino Sans","Noto Sans JP",sans-serif';x.fillText('自動運転中',178,112);x.font='600 25px "Hiragino Sans","Noto Sans JP",sans-serif';x.fillText('園内ひとまわり',178,158)});
    const sc=new T.Mesh(new T.PlaneGeometry(.60,.36).rotateY(PI).rotateX(-.12).translate(-.02,1.24,2.108),new T.MeshBasicMaterial({map:cv}));
    const mt=glowN(new T.MeshStandardMaterial({vertexColors:true,roughness:.6,metalness:.05,side:T.DoubleSide}),.22);G.add(new T.Mesh(mergeC(q),mt),sc);G.matrixAutoUpdate=false;G.visible=false;D.add(G);D.bus=G;G.userData.sc=sc.material}
   // 街灯: 台と、笠のついた灯り。灯りのあいだの電線
   {const L=K.LP,c=mergeC([[new T.CylinderGeometry(.2,.26,.5,12).translate(0,.25,0),'#3c4a4e'],[new T.CylinderGeometry(.055,.085,4.4,10).translate(0,2.6,0),'#3c4a4e'],[new T.CylinderGeometry(.05,.2,.16,12).translate(0,4.86,0),'#3c4a4e'],[new T.ConeGeometry(.3,.2,14).translate(0,5.38,0),'#3c4a4e']]),l=new T.InstancedMesh(c,new T.MeshStandardMaterial({vertexColors:true,roughness:.5,metalness:.3}),L.length),bl=new T.InstancedMesh(new T.SphereGeometry(.19,14,10).translate(0,5.12,0),glowN(new T.MeshStandardMaterial({color:C('#fff1d4'),roughness:.4}),.9),L.length),M=new T.Matrix4(),w=[];
    L.forEach(([x,y,z],i)=>{M.makeTranslation(X+x,grd0(x,z)-.05,Z+z);l.setMatrixAt(i,M);bl.setMatrixAt(i,M);const b=L[i+1];if(b&&Math.hypot(b[0]-x,b[2]-z)<=14)for(let k=0;k<8;k++)for(const f of[k/8,(k+1)/8])w.push(X+x+(b[0]-x)*f,y+4.86+(b[1]-y)*f-5.2*f*(1-f),Z+z+(b[2]-z)*f)});l.castShadow=true;D.add(l,bl);far.push(K.lp);
    const wg=new T.BufferGeometry();wg.setAttribute('position',new T.Float32BufferAttribute(w,3));D.add(new T.LineSegments(wg,new T.LineBasicMaterial({color:0x2c3338})))}
   // ベンチと花壇: 屋台の前の道の外側
   {const bc=[],fl=[],FC=['#e2574c','#f0b445','#e98aa8','#f6efe0','#8a63b8'];for(const s of[-1,1])for(let u=-84;u<=84;u+=12){const v=s*23.2,[x,z]=at(u,v);if(Math.hypot(x,z)>92||Math.abs(u)<5||PZ.some(q=>Math.hypot(x-q[0],z-q[1])<q[2]+2))continue;const y=grd0(x,z),ry=Math.atan2(-DZ*-s,DX*-s),put=(q,cl)=>bc.push([q.rotateY(ry).translate(X+x,y,Z+z),cl]);K.solid.push([x,z,.9]);
     for(let i=0;i<4;i++)put(new T.BoxGeometry(1.7,.035,.1).translate(0,.45,-.18+i*.125),'#a77a4d');for(let i=0;i<3;i++)put(new T.BoxGeometry(1.7,.1,.035).translate(0,.6+i*.14,-.27-i*.03),'#a77a4d');for(const k of[-.7,.7]){put(new T.BoxGeometry(.06,.45,.42).translate(k,.22,0),'#3c4a4e');put(new T.BoxGeometry(.05,.5,.05).translate(k,.68,-.31),'#3c4a4e')}
     const[fx,fz]=at(u+6,v+s*.3);if(Math.hypot(fx,fz)>92||Math.abs(u+6)<6||PZ.some(q=>Math.hypot(fx-q[0],fz-q[1])<q[2]+3))continue;const fy=grd0(fx,fz);bc.push([new T.BoxGeometry(3.4,.5,1.1).rotateY(ry).translate(X+fx,fy+.05,Z+fz),'#cfc6b4'],[new T.BoxGeometry(3.2,.06,.9).rotateY(ry).translate(X+fx,fy+.31,Z+fz),'#4a3b2c']);K.solid.push([fx,fz,1.7]);
     for(let i=0;i<70;i++){const a=rg2(-1.55,1.55),b=rg2(-.4,.4),h=rg2(.12,.26),px=X+fx+a*Math.cos(ry)+b*Math.sin(ry),pz=Z+fz-a*Math.sin(ry)+b*Math.cos(ry);fl.push([new T.IcosahedronGeometry(.055,0).scale(1,.6,1).translate(px,fy+.33+h,pz),FC[(rn()*5)|0]],[new T.ConeGeometry(.07,h+.05,4).translate(px,fy+.33+h/2,pz),'#4f7f3c'])}}
    const b=new T.Mesh(mergeC(bc),new T.MeshStandardMaterial({vertexColors:true,roughness:.8}));b.castShadow=b.receiveShadow=true;D.add(b,new T.Mesh(mergeC(fl),new T.MeshStandardMaterial({vertexColors:true,roughness:.8})))}
   // 自動運転車の停留所: 札と小さな屋根
   {const cv=canvas(256,256,x=>{x.fillStyle='#1d6f8f';x.fillRect(0,0,256,256);x.fillStyle='#fff';x.textAlign='center';x.font='800 40px "Hiragino Sans","Noto Sans JP",sans-serif';x.fillText('自動運転',128,80);x.fillText('のりば',128,130);x.font='600 25px "Hiragino Sans","Noto Sans JP",sans-serif';x.fillText('園内ひとまわり',128,190)}),q=[],p=[];for(const a of[AC+.42,AC+PI-.42]){const r0=102.4,x=Math.cos(a)*r0,z=Math.sin(a)*r0,y=grd0(x,z),ry=PI/2-a+PI;const u=(g0,cl)=>q.push([g0.rotateY(ry).translate(X+x,y,Z+z),cl]);
     u(new T.CylinderGeometry(.04,.04,2.7,10).translate(-1.6,1.35,0),'#dfe4e6');u(new T.CylinderGeometry(.04,.04,2.7,10).translate(1.6,1.35,0),'#dfe4e6');u(new T.BoxGeometry(3.8,.08,1.3).translate(0,2.72,.1),'#eef1f2');u(new T.BoxGeometry(1.8,.06,.36).translate(.3,.46,0),'#a77a4d');u(new T.BoxGeometry(.06,.44,.3).translate(-.45,.22,0),'#59636d');u(new T.BoxGeometry(.06,.44,.3).translate(1.05,.22,0),'#59636d');K.solid.push([x,z,1.4]);
     for(const f of[0,PI])p.push(new T.PlaneGeometry(.72,.72).translate(0,0,.03).rotateY(f).translate(-1.6,1.85,0).rotateY(ry).translate(X+x,y,Z+z))}
    D.add(new T.Mesh(mergeC(q),new T.MeshStandardMaterial({vertexColors:true,roughness:.5})),new T.Mesh(mergeGeometries(p),glowN(new T.MeshStandardMaterial({map:cv,roughness:.5}),.9)))}
   // 足もとの草: 歩く人のまわり約15mだけに植え直す
   {const P=[],N=[],CO=[];for(let i=0;i<7;i++){const a=hs(i,3)*PI*2,r0=hs(i,7)*.16,h=.09+.10*hs(i,9),bx=Math.cos(a)*r0,bz=Math.sin(a)*r0,t=hs(i,5)*PI,wx=Math.cos(t)*.007,wz=Math.sin(t)*.007,lx=(hs(i,11)-.5)*.1,lz=(hs(i,13)-.5)*.1;P.push(bx-wx,0,bz-wz,bx+wx,0,bz+wz,bx+lx,h,bz+lz);for(let k=0;k<3;k++){N.push(0,1,0);const f=k===2?1:.55;CO.push(.17*f,.32*f,.075*f)}}
    const gg=new T.BufferGeometry();gg.setAttribute('position',new T.Float32BufferAttribute(P,3));gg.setAttribute('normal',new T.Float32BufferAttribute(N,3));gg.setAttribute('color',new T.Float32BufferAttribute(CO,3));gg.computeBoundingSphere();grass=new T.InstancedMesh(gg,new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.9}),4600);grass.frustumCulled=false;grass.count=0;grass.receiveShadow=true;D.add(grass)}
  };
  const grd0=(x,z)=>gy(x,z);
  const Mg=new T.Matrix4(),Qg=new T.Quaternion(),Pg=V(0,0,0),Sg=V(1,1,1),Yg=V(0,1,0);
  const plant=(x,z)=>{if(Math.hypot(x-gx,z-gz)<1.5)return;gx=x;gz=z;let n=0;const c=.36,R=14,i0=Math.floor(x/c),j0=Math.floor(z/c),m=Math.ceil(R/c);for(let i=-m;i<=m;i++)for(let j=-m;j<=m;j++){const a=i0+i,b=j0+j,h=hs(a,b),px=(a+h)*c,pz=(b+hs(b,a+3))*c,d=Math.hypot(px-x,pz-z);if(d>R||d>5&&h*1.6<(d-5)/9.5||n>=4600||onP(px,pz)||Math.hypot(px,pz)>172)continue;const s=.8+hs(a+9,b)*.7;Mg.compose(Pg.set(X+px,gy(px,pz)-.01,Z+pz),Qg.setFromAxisAngle(Yg,h*6.28),Sg.set(s,s*(1-.5*Math.max(0,(d-9)/5.5)),s));grass.setMatrixAt(n++,Mg)}grass.count=n;grass.instanceMatrix.needsUpdate=true};
  // 通れない所
  K.solid=[...K.SL.map(([x,z])=>[x,z,2.1]),...K.TP,...K.LP.map(([x,,z])=>[x,z,.45]),...(K.posts||[]),...[[70,25,10.3],[-60,30,4.5]].map(([u,v,r])=>[...at(u,v),r])];
  const free=(x,z)=>{if(Math.hypot(x,z)>171)return false;const u=x*DX+z*DZ,v=-x*DZ+z*DX;if(Math.abs(u)<17.3&&Math.abs(v-56)<7.6)return false;
   if(cd(x,z)<9.3&&!BR.some(b=>{const dx=x-b.x,dz=z-b.z;return Math.abs(dx*b.ax+dz*b.az)<b.H+.6&&Math.abs(dz*b.ax-dx*b.az)<b.w/2-.3}))return false;
   for(const q of K.solid)if(Math.abs(q[0]-x)<q[2]&&Math.abs(q[1]-z)<q[2]&&Math.hypot(q[0]-x,q[1]-z)<q[2])return false;
   for(const c of fdome.cars){const dx=x-Math.cos(c.a)*K.LR,dz=z-Math.sin(c.a)*K.LR,f=-dx*Math.sin(c.a)+dz*Math.cos(c.a),s=dx*Math.cos(c.a)+dz*Math.sin(c.a);if(Math.abs(f)<3.1&&Math.abs(s)<1.6)return false}return true};
  /* 立つ場所(水路ぞいの座標u,v)と、見る先 */
  const SPT=[['観覧車','直径約52m。1周約10分でゆっくり回る',0,25,0,56,-.42],['メリーゴーラウンド','白い馬24頭。夜は屋根の電球が灯る',54,20.5,70,25,-.08],['空中ブランコ','高さ約14mのかさが回り、24の座席がふくらむ',-43,20,-60,30,-.25],['ジェットコースター',fdome.pk.coT,3,-24,-14,-58,-.3],['自動運転車','のりば。園内の丸い道をひとまわりする',102.6*Math.cos(.35),102.6*Math.sin(.35),99*Math.cos(.44),99*Math.sin(.44),.02]].map(([n,f,u,v,a,b,p])=>{let[x,z]=at(u,v);const[tx,tz]=at(a,b);if(!free(x,z))o:for(let r=1;r<9;r++)for(let k=0;k<16;k++){const q=k/8*PI,nx=x+Math.cos(q)*r,nz=z+Math.sin(q)*r;if(free(nx,nz)){x=nx;z=nz;break o}}return{n,f,x,z,tx,tz,an:Math.atan2(tx-x,tz-z),pit:p}});
  let st='',cur=0,q=0,an=0,hold=false,auto=false,t0=0,ph=0,ey=0,pit=0;const me=[0,0],eye=V(0,0,0),dir=V(0,0,0);
  /* v177: 5つの乗り物に乗る(依頼「乗り物にも乗れるようにして」)。席の位置と向きは、動いている乗り物そのものから毎コマとる */
  const rb=mkB('',()=>{if(st==='walk'){const i=pick();if(i>=0)board(i)}else if(st==='ride')jump(rd)}),up=V(0,0,0),fwd=V(0,0,0),last=V(0,0,0),tilt=new T.Quaternion();rb.classList.add('fwpri');let rd=0,rt=0,sp=0;
  const T2=t=>`時速約${Math.round(t*3.6)}km`,flat=()=>Math.atan2(fwd.x,fwd.z);
  const RS=[
   {pit:.28,on(){const w=K.wh;w.wi=((Math.round((-PI/2-w.r0)/(PI*2/w.NG))%w.NG)+w.NG)%w.NG;w.thin(true);D.cab.visible=true;D.cab.userData.paint.color.copy(K.PAL[w.wi%K.PAL.length])},off(){K.wh.wi=-1;K.wh.thin(false);D.cab.visible=false},
    pose(dt){const w=K.wh;if(window.RIDE.fast)w.wo+=dt*9;const a=w.r0+w.wi/w.NG*PI*2,q=Math.cos(a)*w.R,y=w.HB+Math.sin(a)*w.R,c=Math.cos(w.th),n=Math.sin(w.th);D.cab.position.set(w.x0+q*c,y,w.z0-q*n);D.cab.rotation.y=w.th;eye.set(w.x0+q*c-n*.38,y-2.30,w.z0-q*n-c*.38);fwd.set(-n,0,-c);return false},cap:()=>''},
   {pit:.05,on(){},off(){},pose(){const w=K.me5,a=U.time.value*.45,c=Math.cos(a),n=Math.sin(a),y=w.y0+Math.sin(U.time.value*1.6)*.35;fwd.set(-n,0,c);/* 棒が真正面に来ないよう、少し外へ体を寄せる */eye.set(w.x0+c*6.79+n*.32,y+2.62,w.z0+n*6.79-c*.32);return false},cap:()=>'　'+T2(sp)},
   {pit:.10,on(){},off(){},pose(){const w=K.sw,m=w.sp2;m.updateWorldMatrix(true,false);const c=Math.cos(w.ag),n=Math.sin(w.ag);up.set(-n,c,0);eye.set(6.2+w.CL*n,-.5-w.CL*c,-.04).addScaledVector(up,.80).applyMatrix4(m.matrixWorld).multiplyScalar(10);up.transformDirection(m.matrixWorld).lerp(UP,.5).normalize();/* 酔わないよう、傾きは実際の半分くらい */fwd.set(0,0,1).transformDirection(m.matrixWorld);return true},cap:()=>'　'+T2(sp)},
   {pit:.10,on(){K.co.go();K.co.seat=true},off(){K.co.seat=false},pose(){const w=K.co;tilt.copy(w.q);tilt.full=true;eye.set(0,1.62,.30).applyQuaternion(w.q).add(w.p);return 2},txt:h=>(K.co.wait>0?'まもなく出発':K.co.nm())+`<br>${K.co.p.y<-1?'水深':'高さ'}約${Math.abs(Math.round(K.co.p.y))}m　`+T2(K.co.v)},
   /* v178: 園内の自動運転車(依頼「自動運転車にも乗れるようにして」)。のりばで押すと車が来て、走っている車のそばなら、その車に乗る */
   {pit:.05,on(){const Cs=fdome.cars,A=Math.atan2(me[1],me[0]),w=a=>Math.abs(Math.atan2(Math.sin(a-A),Math.cos(a-A)));let c=w(Cs[0].a)<w(Cs[1].a)?Cs[0]:Cs[1];if(!(carD(c)<9)){const q=w(K.STP[0])<w(K.STP[1])?K.STP[0]:K.STP[1],o=Cs[0]===c?Cs[1]:Cs[0];c.a=q;c.ls=q;c.v=0;c.w=5;o.a=q+PI;o.v=0;o.w=0;o.ls=null;K.carT(U.time.value+K.cx)}K.car=c;c.in=true;D.bus.visible=true},
    off(){const c=K.car;c.in=false;D.bus.visible=false;c.v=0;c.w=Math.max(c.w,3)},
    pose(dt){const c=K.car;if(window.RIDE.fast)K.cx+=dt*3;D.bus.matrix.copy(c.m);D.bus.userData.sc.color.setScalar(.28+.72*DAY.value);D.bus.matrixWorldNeedsUpdate=true;fwd.set(0,0,1).transformDirection(c.m);eye.set(-.52,1.68,1.02).applyMatrix4(c.m);return false},txt:()=>K.car.w>0?'のりばに止まっています':T2(K.car.v)+'で園内をひとまわり',sm:'車はe-Palette、車内は想像'}];
  const carD=c=>Math.hypot(Math.cos(c.a)*K.LR-me[0],Math.sin(c.a)*K.LR-me[1]),carN=()=>fdome.cars.some(c=>carD(c)<9)||K.STP.some(a=>Math.hypot(Math.cos(a)*101-me[0],Math.sin(a)*101-me[1])<10),
   pick=()=>carN()?4:cur<4&&(Math.hypot(SPT[cur].tx-me[0],SPT[cur].tz-me[1])<36||Math.hypot(SPT[cur].x-me[0],SPT[cur].z-me[1])<16)?cur:-1/* v179: ジェットコースターの前は中心から約38mで、ボタンが出ていなかった */;
  const quit=()=>{if(st==='ride')RS[rd].off();ID=.03;hr=0;PW.nr=.012};
  const board=i=>{st='fade';hold=auto=false;setW();btn();fade.classList.add('on');setTimeout(()=>{if(FW.on!==PW)return;rd=i;rt=0;sp=0;K.me=null;RS[i].on();st='ride';ID=.006;hr=14;PW.nr=.02;view(true);setW();btn();fade.classList.remove('on')},380)};
  const nx=mkB('つぎの乗り物へ',()=>{if(st==='walk')jump((cur+1)%SPT.length)});
  const btn=()=>{const w=st==='walk',i=w?pick():-1,n=i>=0,h=!(n||st==='ride'),t=st==='ride'?'地上に降りる':n?SPT[i].n+'に乗る':'';if(rb.hidden!==h)rb.hidden=h;if(!h&&rb.textContent!==t)rb.textContent=t;if(nx.hidden===w)nx.hidden=!w;document.body.classList.toggle('fwseat',st==='ride')};
  const setW=()=>{const w=hold||auto;stepB.classList.toggle('on',w);stepB.textContent=auto?'止まる':'押している間 歩く';const f=st==='walk'||st==='ride'&&(rd===0||rd===4);document.body.classList.toggle('fwfast',f);if(!f&&window.RIDE.fast){window.RIDE.fast=false;sbtn.textContent='早送り'}};
  const place=i=>{const s=SPT[i];cur=i;me[0]=s.x;me[1]=s.z;an=s.an;pit=s.pit;first=true;ey=grd(s.x,s.z)};
  let lk=null;const jump=i=>{const was=st==='ride';if(!was)st='fade';hold=auto=false;fade.classList.add('on');if(was)rb.hidden=true;else{setW();btn()}setTimeout(()=>{if(FW.on!==PW)return;let cp=null;if(was){if(rd===4){/* 車が今いる所の、道のわきに降りる */const a=K.car.a;for(let r=0;r<40&&!cp;r++)for(const g of[1,-1]){const q=a+g*r*.01,x=Math.cos(q)*103,z=Math.sin(q)*103;if(free(x,z)){cp=[x,z,Math.atan2(Math.cos(a)*99-x,Math.sin(a)*99-z)];break}}}quit();view(true)}place(i);if(cp){me[0]=cp[0];me[1]=cp[1];an=cp[2];pit=.02;ey=grd(cp[0],cp[1])}st='walk';setW();btn();fade.classList.remove('on')},380)};
  stepB.addEventListener('pointerdown',e=>{e.preventDefault();e.stopPropagation();if(st!=='walk')return;if(auto){auto=false;t0=0}else{hold=true;t0=performance.now();try{stepB.setPointerCapture(e.pointerId)}catch(_){}}setW()});
  for(const k of['pointerup','pointercancel','lostpointercapture'])stepB.addEventListener(k,()=>{if(hold){hold=false;/* 軽く1回押したときは、もう一度押すまで歩き続ける */if(k==='pointerup'&&performance.now()-t0<260)auto=true;setW()}});
  stepB.addEventListener('contextmenu',e=>e.preventDefault());
  const show=v=>{D.visible=v;PW.hm.visible=v;for(const m of D.near)m.visible=v;for(const m of far)m.visible=!v;/* 電球と車の窓は、すぐ近くで見るとまぶしすぎるので控えめに */K.lb.material.size=v?.04:.13;K.lb2.material.size=v?.045:.13;if(!v)ePal.glM.emissiveIntensity=(1-DAY.value)*.6};
  PW.end=()=>{quit();bOff.textContent='降りる';st='';hold=auto=false;K.me=null;setW();document.body.classList.remove('fwfast','fwseat');show(false);fly(fdome.view)};
  PW.step=dt=>{if(fdome.k<.5){FW.off();return}const F=window.RIDE.fast?3:1;
   if(st==='land'){/* v179: 最初に降りるのはジェットコースターの前(依頼「ジェットコースターが1番乗りたい」) */q=Math.min(1,q+dt/5.5);const s=SPT[3],k=1-Math.pow(1-q,3),y=grd(s.x,s.z)+1.62;eye.set(X+s.x-Math.sin(s.an)*42*(1-k),y+46*(1-k),Z+s.z-Math.cos(s.an)*42*(1-k));
    /* v181: 降りたあとも足元を向いたままだったので、降りながらジェットコースターを見上げる。途中で指で見回したら、そのまま任せる */
    if(first)lk=null;else{of.subVectors(cam.position,pv);const h=Math.hypot(of.x,of.z)||1e-6,L=of.length(),e=Math.atan2(of.y,h);if(lk===null)lk=e;if(lk!==false&&Math.abs(e-lk)>.02)lk=false;if(lk!==false){const w=Math.max(0,q-.3)/.7,n=e+(Math.atan(s.pit)-e)*(1-Math.exp(-dt*5*w));of.set(of.x/h*Math.cos(n)*L,Math.sin(n)*L,of.z/h*Math.cos(n)*L);cam.position.copy(pv).add(of);lk=n}}
    look(eye,s.an,dt,null,2,first?.5:undefined);
    say('<b>海上都市の遊園地</b><span>降りています</span><small>想像の遊園地・1本指で見回す</small>');if(q>=1){me[0]=s.x;me[1]=s.z;an=s.an;ey=grd(s.x,s.z);st='walk';setW();btn()}return}
   ePal.glM.emissiveIntensity=(1-DAY.value)*.16;
   if(st==='ride'){rt+=dt;const s=RS[rd],t=s.pose(dt);if(t===true){tilt.full=false;tilt.setFromUnitVectors(UP,up)}if(first)last.copy(eye);else if(dt>1e-4)sp+=(last.distanceTo(eye)/dt-sp)*Math.min(1,dt*4);last.copy(eye);look(eye,flat(),dt,t?tilt:null,2,s.pit);
    const n=SPT[rd],h=Math.max(0,eye.y-grd(n.tx,n.tz)-.0);say(`<b>${n.n}</b><span>${s.txt?s.txt(h):`高さ約${Math.round(h)}m${s.cap()}`}</span><small>${s.sm||'想像の乗り物'}・1本指で見回す</small>`);return}
   if(st!=='walk')return;
   if(hold||auto){cam.getWorldDirection(dir);dir.y=0;dir.normalize();let L=1.7*F*dt;const n=Math.ceil(L/.3);L/=n;for(let i=0;i<n;i++){const go=(a)=>{const c=Math.cos(a),s=Math.sin(a),x=me[0]+(dir.x*c-dir.z*s)*L*c,z=me[1]+(dir.x*s+dir.z*c)*L*c;if(!free(x,z))return false;me[0]=x;me[1]=z;return true};/* ぶつかったら、わきへ滑る */if(!go(0)&&!go(.6)&&!go(-.6)&&!go(1.2)&&!go(-1.2))break;ph+=L}}
   const gy1=grd(me[0],me[1]);ey+=(gy1-ey)*(1-Math.exp(-dt*9));eye.set(X+me[0],ey+1.62+Math.abs(Math.sin(ph*2.1))*.03,Z+me[1]);look(eye,an,dt,null,2,pit);K.me=me;plant(me[0],me[1]);
   let b=null,bd=1e9;for(const s of SPT){const d=Math.hypot(s.tx-me[0],s.tz-me[1]);if(d<bd){bd=d;b=s}}cur=SPT.indexOf(b);btn();const cd1=Math.min(...fdome.cars.map(c=>Math.hypot(Math.cos(c.a)*K.LR-me[0],Math.sin(c.a)*K.LR-me[1])));
   say(cd1<16?'<b>園内の自動運転車</b><span>時速約10km。人がいると止まる</span><small>車はe-Palette、園内の道は想像</small>':`<b>${b.n}</b><span>${bd<45?b.f:'ここから約'+Math.round(bd/10)*10+'m'}</span><small>想像の遊園地・1本指で見回す</small>`)};
  bPark.addEventListener('click',e=>{e.stopPropagation();if(!start(PW))return;fade.classList.add('on');st='wait';ID=.03;hr=0;view(true);bOff.textContent='空へ戻る';document.body.classList.add('fwpark');setTimeout(()=>{if(FW.on!==PW)return;if(!D)build();show(true);gx=1e9;plant(SPT[3].x,SPT[3].z);q=0;st='land';first=true;fade.classList.remove('on')},400)});
  PW.st=()=>({st,cur,me:[...me],ey});PW.set=(x,z,a,p)=>{me[0]=x;me[1]=z;an=a;pit=p;first=true;ey=grd(x,z);st='walk'};PW.free=free;PW.spt=SPT;PW.board=board;PW.adv=(n,d)=>{for(let i=0;i<n;i++){U.time.value+=d;fdome.tick(U.time.value);PW.step(d)}};/* 確認用: 園内だけ時計を進める */PW.cars=fdome.cars;PW.K=K;FW.PW=PW}

 /* ----- 水上タクシー ----- */
 const WB={nr:.03};{const BT=wtaxi.BT,o=BT[3],IN=new T.Group();IN.visible=false;IN.rotation.y=PI/2;o.b.add(IN);// 客室は前=+z・左=+xで作り、船の向き(前=+x)に合わせて回す
  const k=kit(),Wh=0xe6e7e4,W2=0xd2d3cf,Dk=0x1b1f23,Se=0x3f6f86,Wd=0xb99368,Pi=0xb4b7b9,FL=1.0,CE=3.1;let scr;
  const rr2=(a,b,c,d,r)=>{const s=new T.Path();s.moveTo(a+r,c);s.lineTo(b-r,c);s.quadraticCurveTo(b,c,b,c+r);s.lineTo(b,d-r);s.quadraticCurveTo(b,d,b-r,d);s.lineTo(a+r,d);s.quadraticCurveTo(a,d,a,d-r);s.lineTo(a,c+r);s.quadraticCurveTo(a,c,a+r,c);return s.getPoints(4)};
  const wall=(a0,a1,H,tf)=>{const s=new T.Shape([[a0,FL],[a1,FL],[a1,CE],[a0,CE]].map(a=>new T.Vector2(...a)));for(const h of H)s.holes.push(new T.Path(rr2(...h)));let g=new T.ExtrudeGeometry(s,{depth:.05,bevelEnabled:false});tf(g);k.put(g,Wh);
   for(const[a,b,c,d,r]of H){const q=new T.Shape(rr2(a-.03,b+.03,c-.03,d+.03,r+.02));q.holes.push(new T.Path(rr2(a+.008,b-.008,c+.008,d-.008,r)));g=new T.ExtrudeGeometry(q,{depth:.064,bevelEnabled:false});g.translate(0,0,-.007);tf(g);k.put(g,Dk)}};
  const shear=(g,f)=>{const p=g.attributes.position;for(let i=0;i<p.count;i++)f(p,i);g.computeVertexNormals()};
  for(const s of[-1,1])wall(-3.4,3.0,[[-3.05,-1.72,1.72,2.74,.12],[-1.60,-.27,1.72,2.74,.12],[-.15,1.18,1.72,2.74,.12],[1.30,2.62,1.72,2.70,.12]],g=>{g.rotateY(-PI/2);g.translate(s*1.44+.025,0,0);shear(g,(p,i)=>p.setX(i,p.getX(i)*(p.getY(i)<1.5?.93:1)-s*Math.max(0,p.getY(i)-1.7)*.16))});
  wall(-1.44,1.44,[[-1.30,-.05,1.70,2.86,.10],[.05,1.30,1.70,2.86,.10]],g=>{g.translate(0,0,3.0);shear(g,(p,i)=>{p.setY(i,Math.max(1.64,p.getY(i)));p.setZ(i,p.getZ(i)+Math.min(1,Math.max(0,1-(p.getY(i)-1.7)/1.4))*.55-.05)})});
  wall(-1.44,1.44,[[-1.2,-.52,1.72,2.7,.1],[.52,1.2,1.72,2.7,.1],[-.36,.36,1.25,2.74,.06]],g=>g.translate(0,0,-3.45));
  k.bx(0,FL-.02,0,2.9,.04,6.9,0x8f8c86);k.bx(0,FL+.003,-.5,.62,.006,5.6,0x5e6a70);k.bx(0,CE,-.2,2.5,.04,6.5,0xf0efeb,1.12);for(const x of[-.62,.62])k.bx(x,CE-.025,-.3,.05,.012,5.8,0xffffff,1.25);
  // 前の棚と操縦席(右)。操縦する人も乗る
  k.bx(0,1.36,3.0,2.56,.66,.56,W2);k.bx(0,1.70,2.98,2.74,.04,.72,0x2e3438);k.rb(-.72,1.80,2.72,.62,.26,.06,.03,Dk,-.5);k.put(new T.TorusGeometry(.17,.018,8,24).rotateX(-.6).translate(-.72,1.62,2.46),0x2a2d30);k.bx(-.72,1.55,2.55,.06,.10,.16,Dk);
  const seat=(x,z,c=Se)=>{k.rb(x,FL+.42,z,.44,.10,.46,.045,c);k.rb(x,FL+.76,z-.22,.44,.66,.09,.04,c,-.12);k.rb(x,FL+1.17,z-.29,.30,.18,.08,.035,c,-.12);k.bx(x,FL+.19,z,.10,.38,.30,W2)};
  seat(-.72,2.02,0x2f3539);k.man(-.72,FL+.02,2.02,0,0xf0f1f1,0x24303c,0x1d1a19);
  // 客席: 4列×6
  const Z=[1.92,.72,-.11,-.94,-1.77,-2.60];Z.forEach((z,i)=>{for(const x of[1.08,.60])seat(x,z);if(i)for(const x of[-1.08,-.60])seat(x,z)});
  for(const s of[-1,1])k.pipe([[s*.36,CE-.02,1.9],[s*.36,CE-.16,1.8],[s*.36,CE-.16,-2.8],[s*.36,CE-.02,-2.9]],.014,Pi);
  const HR2=[0x1d1a19,0x2a211c,0x8b8b8b,0x3a2a20],TP=[0xd8d2c4,0x8a3f46,0x3f5d7a,0x5b7a5a,0xc9b28a,0x2b2f36];[[.60,.72],[-1.08,.72],[-.60,.72],[1.08,-.11],[-1.08,-.94],[.60,-.94],[-.60,-1.77],[1.08,-1.77],[-1.08,-2.60]].forEach(([x,z],i)=>k.man(x,FL+.02,z,0,TP[i%6],[0x37455a,0x2b2d33,0x4a463f][i%3],HR2[i%4]));
  // 前の甲板(窓から見える)
  {const s=new T.Shape();s.moveTo(-1.52,3.3);const N=14;for(let i=0;i<=N;i++){const z=3.3+i/N*2.75,u=Math.min(1,(z+6)/12),w=Math.sqrt(Math.max(0,1-Math.pow(Math.max(0,(u-.6)/.4),2)))*1.72;s.lineTo(-Math.max(.02,w),z)}for(let i=N;i>=0;i--){const z=3.3+i/N*2.75,u=Math.min(1,(z+6)/12),w=Math.sqrt(Math.max(0,1-Math.pow(Math.max(0,(u-.6)/.4),2)))*1.72;s.lineTo(Math.max(.02,w),z)}
   k.put(new T.ExtrudeGeometry(s,{depth:.10,bevelEnabled:false}).rotateX(PI/2).translate(0,1.62,0),0xeef0f0);k.rb(0,1.64,4.5,1.3,.03,1.5,.01,0xb8bdbf);k.bx(0,1.70,5.55,.10,.12,.30,0x6c757a);for(const x of[-.9,.9])k.bx(x,1.68,3.75,.08,.09,.26,0x6c757a)}
  k.rb(.84,1.86,2.72,.62,.24,.05,.03,Dk,-.5);
  // 屋根・太陽光パネル・灯りの柱(外から見たとき)
  k.rb(0,CE+.10,-.22,2.66,.17,6.75,.07,0xeef0f0);k.bx(0,CE+.192,-.6,2.1,.02,4.7,0x1a2c3a);for(let i=0;i<5;i++)k.bx(0,CE+.198,-2.72+i*1.06,2.1,.02,.03,0x8b9aa3);k.cy(0,CE+.55,-3.1,.03,.8,0xc9ced2);k.rb(0,CE+.95,-3.1,.12,.10,.12,.03,0xf6f6f6);k.rb(0,CE+.24,2.3,.7,.12,.28,.05,0xdfe3e4);
  for(const s of[-1,1]){const g=new T.BufferGeometry(),A=[s*1.44,1.64,2.96],B=[s*1.44,1.64,3.52],C1=[s*1.44,1.72,3.52],D=[s*1.23,CE,2.96],E=[s*1.23,CE,2.99];g.setAttribute('position',new T.Float32BufferAttribute([...A,...B,...C1,...A,...C1,...D,...C1,...E,...D],3));g.computeVertexNormals();k.put(g,Wh)}
  const inM=k.mesh();IN.add(inM);
  const gl=new T.Mesh(new T.BufferGeometry(),new T.MeshBasicMaterial({color:0x7fb0c6,transparent:true,opacity:.26,depthWrite:false,side:T.DoubleSide}));{const Q=(a,b,c,d)=>[...a,...b,...c,...a,...c,...d],P=[];for(const s of[-1,1])P.push(...Q([s*1.46,1.7,-3.3],[s*1.46,1.7,2.8],[s*1.25,3.0,2.8],[s*1.25,3.0,-3.3]));P.push(...Q([-1.32,1.7,3.47],[1.32,1.7,3.47],[1.32,2.9,3.0],[-1.32,2.9,3.0]));gl.geometry.setAttribute('position',new T.Float32BufferAttribute(P,3))}gl.renderOrder=2;IN.add(gl);const hm0=o.hm.geometry,ext=wtaxi.EXT(),nl0=o.nl.geometry;
  /* v170: 夜の窓明かり。遠くから見る用の明かりの箱が、細かい客室では窓の外へ四角くはみ出していたので、乗っている船だけ窓の形どおりに光らせる。航海灯も屋根の縁に付ける(左=赤・右=緑) */
  const nlR=(()=>{const L=[],W=(H,f)=>{for(const h of H){const g=new T.ShapeGeometry(new T.Shape(rr2(...h))),p=g.attributes.position;for(let i=0;i<p.count;i++)p.setXYZ(i,...f(p.getX(i),p.getY(i)));L.push([g,'#c8955c'])}};
   for(const s of[-1,1])W([[-3.05,-1.72,1.72,2.74,.12],[-1.60,-.27,1.72,2.74,.12],[-.15,1.18,1.72,2.74,.12],[1.30,2.62,1.72,2.70,.12]],(x,y)=>[s*(1.44-Math.max(0,y-1.7)*.16),y,x]);
   W([[-1.30,-.05,1.70,2.86,.10],[.05,1.30,1.70,2.86,.10]],(x,y)=>[x,y,2.975+Math.min(1,Math.max(0,1-(y-1.7)/1.4))*.55]);
   W([[-1.2,-.52,1.72,2.7,.1],[.52,1.2,1.72,2.7,.1],[-.36,.36,1.25,2.74,.06]],(x,y)=>[x,y,-3.425]);
   L.push([new T.BoxGeometry(.07,.1,.26).translate(1.35,CE+.1,2.5),'#ff3a2a'],[new T.BoxGeometry(.07,.1,.26).translate(-1.35,CE+.1,2.5),'#2aff70'],[new T.BoxGeometry(.2,.2,.2).translate(0,1.6,-5.8),'#ffffff']);
   return mergeC(L).rotateY(PI/2)})();o.nl.material.side=T.DoubleSide;const inside=v=>{o.hm.visible=o.nl.visible=gl.visible=!v};
  {const cv=document.createElement('canvas');cv.width=640;cv.height=230;const x=cv.getContext('2d'),tx=new T.CanvasTexture(cv);tx.colorSpace=T.SRGBColorSpace;const sg=new T.Mesh(new T.PlaneGeometry(.58,.208).rotateY(PI).translate(0,0,-.028).rotateX(-.5).translate(.84,1.86,2.72),new T.MeshBasicMaterial({map:tx}));sg.frustumCulled=false;IN.add(sg);let key='';
   const F=(s,b)=>x.font=`${b} ${s}px -apple-system,"Hiragino Sans","Noto Sans JP",sans-serif`;
   scr=(a,b,kmh,up)=>{const kk=[a,b,kmh,up].join();if(kk===key)return;key=kk;x.fillStyle='#0b151d';x.fillRect(0,0,640,230);x.fillStyle='#35b6e0';x.fillRect(0,0,12,230);x.textAlign='left';x.fillStyle='#9fc4d6';F(30,500);x.fillText(a,36,50);x.fillStyle='#fff';F(54,700);x.fillText(b,36,120,580);x.fillStyle='#9fc4d6';F(30,500);x.fillText(up,36,198);x.textAlign='right';x.fillStyle='#fff';F(48,700);x.fillText(kmh+' km/h',616,200);tx.needsUpdate=true}}
  const vb=mkB('外から見る',()=>{view(!inn);inside(inn);vb.textContent=inn?'外から見る':'客室から見る'}),E0=V(.94,FL+1.25,1.99),eye=V(0,0,0),qy=new T.Quaternion(),ti=new T.Quaternion(),NM=['水上タクシーの駅','お台場'];
  // 今いる所(道のりの割合から)
  WB.end=()=>{IN.visible=false;inside(false);o.hm.geometry=hm0;o.nl.geometry=nl0};
  WB.step=dt=>{if(wtaxi.k<.5){FW.off();return}if(window.RIDE.fast)for(const q of[o,BT[4]])q.x=(q.x||0)+dt*3;const b=o.b;b.updateMatrix();
   if(inn){eye.set(E0.z,E0.y,-E0.x);eye.applyMatrix4(b.matrix)}else{eye.copy(b.position);eye.y=2.4}const yaw=b.rotation.y,an=yaw+PI/2;qy.setFromAxisAngle(UP,yaw);ti.copy(b.quaternion).multiply(qy.invert());look(eye,an,dt,ti,2.2,-.05);tint(inM.material,.46);
   const s=o.st,go2=s===1,at=s===0||s===2,nm=at?NM[s/2]:NM[go2?1:0],km=Math.round(o.v*3.6),left=Math.max(0,go2?o.L-o.s:o.s),fl=o.ls>.5?'船体が浮いて走っています':at?(o.tn>0&&o.tn<1?'向きを変えています':'乗り降りしています'):'船体を水につけて走っています';
   scr(at?'ただいま':'つぎは',nm,km,o.ls>.5?'浮上中':'着水中');
   say(`<b>${at?nm+' に停まっています':'次は '+nm}</b><span>${at?`あと約${Math.max(5,Math.ceil(o.wt/5)*5)}秒で出発`:`時速${km}km・あと約${left<1000?Math.round(left/50)*50+'m':(left/1000).toFixed(1)+'km'}`}</span><span>${fl}</span><small>船と客室は想像・1本指で見回す${inn?'':'・2本指で寄る'}</small>`)};
  bBoat.addEventListener('click',e=>{e.stopPropagation();if(!start(WB))return;const CY=2*(o.M+wtaxi.DW);o.x=BT[4].x=((wtaxi.DW-8-U.time.value-o.ph*CY)%CY+CY)%CY;/* 同じ道を走るもう1そうも一緒にずらし、桟橋で重ならないようにする */view(true);IN.visible=true;o.hm.geometry=ext;o.nl.geometry=nlR;inside(true);vb.hidden=false;vb.textContent='外から見る'});WB.o=o}
 /* v169: スマホは水面の映り込みを2コマに1回だけ描き直す(軽くするため)。船に乗っていると、飛ばしたコマで映り込みだけ前の場所に残り、二重にちぎれて見えていた。
    飛ばしたコマでは、前の映り込みの絵を船が進んだ分だけずらして貼る(描く量は増えない) */
 {let w=null;FUT.scene.traverse(q=>{if(q.isReflector)w=q});const tm=w&&w.material.uniforms.textureMatrix;if(tm){const f=w.onBeforeRender,M=new T.Matrix4(),A=new T.Matrix4(),at=V(0,0,0),off=V(0,0,0),o1=V(0,0,0);let ok=false;
  w.onBeforeRender=function(...a){const on=FW.on===WB;if(!on&&!ok)return f.apply(this,a);
   const e=tm.value.elements,k=e[0],jump=!on||!ok||o1.copy(cam.position).sub(tg).distanceTo(off)>.3;/* 乗り降り・視点の切り替えで3mより大きく飛んだコマは、必ず描き直す */
   e[0]=NaN;f.apply(this,a);if(e[0]!==e[0]&&jump)f.apply(this,a);
   if(e[0]===e[0]){M.copy(tm.value);at.copy(tg);off.copy(cam.position).sub(tg);ok=on}
   else if(ok)tm.value.copy(M).multiply(A.copy(w.matrixWorld).invert()).multiply(A.makeTranslation(at.x-tg.x,at.y-tg.y,at.z-tg.z)).multiply(w.matrixWorld);else e[0]=k}}}
 FW.TW=TW;FW.WB=WB}

/* ---------- v173: 見た目を変えずに軽くする(依頼「重すぎるからクオリティを落とさずになんとかして」) ----------
   画面に出ない分だけを描かない。?nolite を付けると前の描き方に戻り、見比べられる。
   ①木1万本: 場所ごとに分け、画面の外は描かない。画面で小さい木だけ面の少ない形にする
   ②もう無い建物(写真付きの建物に置き換わった箱など): 三角形の一覧から外す
   ③地面と土地: 約1.2km四方の区画に分け、見えている区画だけ描く
   ④1画素に満たない部品、同じ形を並べた部品のうち画面の外のまとまり、映り込みで2画素に満たない部品は描かない
   描くかどうかは visible ではなく layers で切り替える(visible はほかの所が使っているため)。
   ⑤映り込みを描くとき、部品の位置の計算を2度しない。スマホで視点がほぼ動いていない間は、映り込みの描き直しを1秒に約20回までにする(波のゆれは毎コマ計算しているので変わらない。1秒30コマより遅いときは今までと同じ2コマに1回)
   0=画面と映り込み 1=画面だけ 2=映り込みだけ 3=どちらにも描かない */
if(!/[?&]nolite(&|=|$)/.test(location.search)){
 const R=FUT.R,scene=FUT.scene,fr=new T.Frustum(),PM=new T.Matrix4(),sp=new T.Sphere(),v=V(0,0,0),m4=new T.Matrix4();
 cam.layers.enable(1);
 let water=null;scene.traverse(o=>{if(o.isReflector)water=o});
 const L=[];// 木と地面の区画
 const box=(P,I,a,b,k)=>{const lo=V(1e9,1e9,1e9),hi=V(-1e9,-1e9,-1e9);for(let i=a;i<b;i++){v.fromBufferAttribute(P,I[i]).multiplyScalar(k);lo.min(v);hi.max(v)}return new T.Box3(lo,hi).getBoundingSphere(new T.Sphere())};
 /* ⑨ v182: 地面の5m(南は10m)の升目のうち、高さの差が15cm以内で平らな所を、最大16升ずつ1枚にまとめる。区画まで500m以上あるときだけ使う(ずれは画面で1画素未満) */
 const TL=[],flat=(P,q)=>{let w=1e9;for(let i=0;i<300&&i<q.length;i+=3){const d=Math.abs(P.getX(q[i])-P.getX(q[i+1]))||Math.abs(P.getX(q[i])-P.getX(q[i+2]));if(d>1e-4&&d<w)w=d}
  const gi=x=>Math.round(x/w*2)>>1,H=new Map(),C1=new Map(),out=[],ky=(a,b)=>(a+4096)*8192+b+4096;for(let i=0;i<q.length;i+=3){let x=1e9,z=1e9;for(let e=0;e<3;e++){const a=gi(P.getX(q[i+e])),b=gi(P.getZ(q[i+e]));H.set(ky(a,b),q[i+e]);if(a<x)x=a;if(b<z)z=b}const k=ky(x,z);let u=C1.get(k);if(!u)C1.set(k,u=[]);u.push(i)}
  const X=[],done=new Set();for(const k of C1.keys())X.push([Math.floor(k/8192)-4096,k%8192-4096]);
  const go=(x,z,n)=>{let full=true;for(let j=0;j<n&&full;j++)for(let i=0;i<n;i++){const u=C1.get(ky(x+i,z+j));if(!u||u.length!==2){full=false;break}}
   if(full){const a=H.get(ky(x,z)),b=H.get(ky(x+n,z)),c=H.get(ky(x,z+n)),d=H.get(ky(x+n,z+n)),A=P.getY(a),B=P.getY(b),C=P.getY(c),D=P.getY(d);let ok=true;for(let j=0;j<=n&&ok;j++)for(let i=0;i<=n;i++){const u=i/n,v2=j/n,y=P.getY(H.get(ky(x+i,z+j))),e=u+v2<=1?A+(B-A)*u+(C-A)*v2:D+(C-D)*(1-u)+(B-D)*(1-v2);if(Math.abs(y-e)>.015){ok=false;break}}if(ok){out.push(a,c,b,b,c,d);return}}
   if(n===1){for(const i of C1.get(ky(x,z))||[])out.push(q[i],q[i+1],q[i+2]);return}n>>=1;go(x,z,n);go(x+n,z,n);go(x,z+n,n);go(x+n,z+n,n)};
  for(const[x,z]of X){const a=Math.floor(x/16)*16,b=Math.floor(z/16)*16,k=ky(a,b);if(done.has(k))continue;done.add(k);go(a,b,16)}return out};
 // ③ 三角形の一覧を区画ごとに分ける(頂点はもとのまま共有するので、メモリーは増やさない)。k=シェーダーの中での縮尺
 const cut=(o,k)=>{const g=o.geometry,P=g.attributes.position;if(o.userData.cut||!P.array||(g.index&&!g.index.array))return;o.userData.cut=1;const grid=k===1&&g.index&&!g.attributes.cls&&!/[?&]nolod(&|=|$)/.test(location.search);
  const n=g.index?g.index.count:P.count,at=i=>g.index?g.index.getX(i):i,B=new Map();
  for(let t=0;t<n;t+=3){const a=at(t),key=Math.floor(P.getX(a)*k/120)+','+Math.floor(P.getZ(a)*k/120);let q=B.get(key);if(!q)B.set(key,q=[]);q.push(a,at(t+1),at(t+2))}
  if(B.size<2)return;
  for(const q of B.values()){const h=new T.BufferGeometry();for(const a in g.attributes)h.setAttribute(a,g.attributes[a]);h.setIndex(q);h.boundingSphere=box(P,q,0,q.length,k);h.boundingSphere.radius+=1;
   const c=new T.Mesh(h,o.material);c.renderOrder=o.renderOrder;c.castShadow=o.castShadow;c.receiveShadow=o.receiveShadow;c.userData.lite=1;c.layers.set(1);o.add(c);if(grid){const lo=flat(P,q);if(lo.length<q.length*.7){const f=new T.BufferGeometry();for(const a in g.attributes)f.setAttribute(a,g.attributes[a]);f.setIndex(lo);f.boundingSphere=h.boundingSphere;TL.push({c,hi:h,lo:f})}}}
  o.layers.set(3)};
 // ① 木
 const trees=im=>{const A=im.instanceMatrix.array,K=im.instanceColor&&im.instanceColor.array;if(!A||!K)return;
  const src=new T.IcosahedronGeometry(.3,0).attributes.position,ps=[],ix=[],key=new Map();
  for(let i=0;i<src.count;i++){const q=[src.getX(i),src.getY(i),src.getZ(i)],s=q.map(x=>x.toFixed(4)).join();if(!key.has(s)){key.set(s,ps.length/3);ps.push(...q)}ix.push(key.get(s))}
  const lo=new T.BufferGeometry(),co=[];for(let i=0;i<ps.length;i+=3){const y=ps[i+1],u=.45+.65*Math.max(0,Math.min(1,(y+.3)/.6));co.push(u,u,u);ps[i]*=1.02;ps[i+1]*=y<0?.7:1.02;ps[i+2]*=1.02}
  lo.setAttribute('position',new T.Float32BufferAttribute(ps,3));lo.setAttribute('color',new T.Float32BufferAttribute(co,3));lo.setIndex(ix);lo.computeVertexNormals();lo.scale(1,1.1,1);lo.translate(0,.38,0);
  const B=new Map();for(let i=0;i<im.count;i++){const k=Math.floor(A[i*16+12]/40)+','+Math.floor(A[i*16+14]/40);let q=B.get(k);if(!q)B.set(k,q=[]);q.push(i)}
  const grp=new T.Group();for(const q of B.values()){const c=new T.InstancedMesh(im.geometry,im.material,q.length),M=c.instanceMatrix.array,Kc=new Float32Array(q.length*3);
   q.forEach((j,i)=>{for(let e=0;e<16;e++)M[i*16+e]=A[j*16+e];for(let e=0;e<3;e++)Kc[i*3+e]=K[j*3+e]});c.instanceColor=new T.InstancedBufferAttribute(Kc,3);c.computeBoundingSphere();c.castShadow=im.castShadow;c.receiveShadow=im.receiveShadow;c.userData.lite=1;c.layers.set(1);grp.add(c);L.push({c,hi:im.geometry,lo})}
  im.parent.add(grp);im.layers.set(3)};
 // ② 建物: 終わりの年が2026年より前の建物の三角形を外す。年の表が書きかわったら作り直す
 const DB=[];const dead=o=>{const g=o.geometry,b=g.attributes.bid;if(!b||!b.array||!g.index||!g.index.array)return;const h=new T.BufferGeometry();for(const a in g.attributes)h.setAttribute(a,g.attributes[a]);h.boundingSphere=g.boundingSphere;o.userData.g0=g;/* v184: 土台があとから元の形を削れるように */DB.push({o,g,h,b,I:g.index.array,tx:o.material.uniforms.uB.value,ver:-1,holo:o===window.HOLO})};
 const alive=q=>{const d=q.tx.image.data,I=q.I,out=new Uint32Array(I.length);let n=0;for(let i=0;i<I.length;i+=3){const k=Math.round(q.b.getX(I[i]))*4;if(d[k+1]+.25<=2026||(q.holo&&d[k]+.85<=2026))continue;out[n++]=I[i];out[n++]=I[i+1];out[n++]=I[i+2]}
  if(q.h.index)q.h.dispose();q.h.setIndex(new T.BufferAttribute(out.slice(0,n),1));q.o.geometry=q.h;q.ver=q.tx.version};
 // ④ 小さすぎる物
 /* v184: 元の街のたくさん並ぶ物と大きな部品は、土台(v251・v252)の軽量化が受け持つ。こちらで表示を切り替えると、二重に描いたり消えたりする */const N251=/[?&]no251(&|=|$)/.test(location.search),inF=o=>{for(let p=o;p;p=p.parent)if(p.name==='future'||p.name==='future-sky')return true;return false},own=o=>!N251&&(o.name==='cull251'||(o.layers.mask>>>0)===2147483648||!inF(o)&&(o.isInstancedMesh&&o.geometry.attributes.position&&(o.geometry.index?o.geometry.index.count:o.geometry.attributes.position.count)/3*o.instanceMatrix.count>=18000||o.children.some(c=>c.name==='cull251')));
 let S=[];const glow=m=>m.isMeshBasicMaterial||m.blending!==T.NormalBlending||m.depthWrite===false;
 const list=()=>{const old=new Map(S.map(e=>[e.o,e]));S=[];scene.traverse(o=>{if(!o.isMesh||o.isReflector||own(o)||o.userData.lite||o.userData.split||o.layers.mask===8&&!old.has(o)||o.isSkinnedMesh)return;const g=o.geometry,bs=g.boundingSphere;if(!bs||!(bs.radius>0))return;
   const small=!(Array.isArray(o.material)?o.material.some(glow):glow(o.material))&&!o.material.isShaderMaterial;if(!o.isInstancedMesh&&(!o.frustumCulled||!small))return;
   S.push(old.get(o)||{o,small,ver:-1,t:0,c:V(0,0,0),r:0,u:0})})};
 const bounds=(e,now)=>{const o=e.o,a=o.instanceMatrix;if(e.ver===a.version&&e.n===o.count||now-e.t<(e.none?150:1500))return;e.t=now;e.dyn=e.ver>=0&&e.ver!==a.version;e.ver=a.version;e.n=o.count;const A=a.array;if(!A){e.r=1e9;return}if(!o.geometry.boundingSphere){e.r=1e9;e.ver=-1;e.t=0;return}/* 形を作り直している途中。次のコマで見直す */
  const lo=V(1e9,1e9,1e9),hi=V(-1e9,-1e9,-1e9);let k=0;for(let i=0;i<o.count;i++){const j=i*16;const s=Math.max(A[j]*A[j]+A[j+1]*A[j+1]+A[j+2]*A[j+2],A[j+4]*A[j+4]+A[j+5]*A[j+5]+A[j+6]*A[j+6],A[j+8]*A[j+8]+A[j+9]*A[j+9]+A[j+10]*A[j+10]);if(s<1e-8)continue;k=Math.max(k,s);v.set(A[j+12],A[j+13],A[j+14]);lo.min(v);hi.max(v)}
  if(!k){e.r=0;e.u=0;e.none=1;return}e.none=0;const bs=o.geometry.boundingSphere;e.u=(bs.radius+bs.center.length())*Math.sqrt(k);e.w=bs.radius*Math.sqrt(k);e.c.copy(lo).add(hi).multiplyScalar(.5);e.r=hi.distanceTo(lo)*.5+e.u};
 /* ⑥ v182: 遠くの細かい物(依頼「もっと軽くならないかね？」)。頂点を細かい升目でまとめて面を減らした形を自動で作り、その升目が画面で1画素に満たない距離のときだけ使う(形のずれは1画素未満)。?nolod で前の描き方
    ⑦ 近くから遠くまで広がる動かない群れ(園内の人や木)は、場所ごとに分けて、近い所だけ細かく描く
    ⑧ 映り込みを描くとき、映り込みの画角に入らない群れは描かない */
 const NOLOD=/[?&]nolod(&|=|$)/.test(location.search),GL=new WeakMap(),MINE=new WeakSet(),LV=[2,4,8,16,32,64,128],fr2=new T.Frustum(),MR=new T.Matrix4();let built=0;
 const tri=g=>(g.index?g.index.count:g.attributes.position.count)/3;
 const cluster=(g,L)=>{const c0=performance.now(),h=cluster1(g,L);FW.lite.ms=(FW.lite.ms||0)+performance.now()-c0;return h},cluster1=(g,L,F)=>{const P=g.attributes.position,N=g.attributes.normal,C2=g.attributes.color,bs=g.boundingSphere,s=L/bs.radius,ox=bs.center.x-bs.radius*1.01,oy=bs.center.y-bs.radius*1.01,oz=bs.center.z-bs.radius*1.01,n=P.count,id=new Uint32Array(n),M=new Map(),rep=[];
  for(let i=0;i<n;i++){let k=(((P.getX(i)-ox)*s|0)+((P.getY(i)-oy)*s|0)*300+((P.getZ(i)-oz)*s|0)*90000)*27;if(N&&!F)k+=Math.round(N.getX(i))+1+(Math.round(N.getY(i))+1)*3+(Math.round(N.getZ(i))+1)*9;k*=4096;if(C2)k+=Math.min(15,C2.getX(i)*15.9|0)+Math.min(15,C2.getY(i)*15.9|0)*16+Math.min(15,C2.getZ(i)*15.9|0)*256;
   let q=M.get(k);if(q===undefined){q=rep.length;M.set(k,q);rep.push(i)}id[i]=q}
  const I=[],m=g.index?g.index.count:n,at=i=>id[g.index?g.index.getX(i):i],SE=new Set(),V2=rep.length;for(let i=0;i<m;i+=3){const a=at(i),b=at(i+1),c=at(i+2);if(a===b||b===c||a===c)continue;const lo=Math.min(a,b,c),q=(lo===a?[a,b,c]:lo===b?[b,c,a]:[c,a,b]),k=(q[0]*V2+q[1])*V2+q[2];if(V2<2e5&&SE.has(k))continue;SE.add(k);I.push(a,b,c)}
  if(I.length>m*.6&&!F&&L<=8)return cluster1(g,L,1);/* もともと面の少ない物は、画面で8画素より小さいときだけ、面の向きを区別せずにまとめる */if(I.length>m*.75||!I.length)return null;
  const h=new T.BufferGeometry();for(const a in g.attributes){const A=g.attributes[a];if(A.isInstancedBufferAttribute){h.setAttribute(a,A);continue}const z=A.itemSize,B=new A.array.constructor(rep.length*z);for(let i=0;i<rep.length;i++)for(let j=0;j<z;j++)B[i*z+j]=A.array[rep[i]*z+j];h.setAttribute(a,new T.BufferAttribute(B,z,A.normalized))}
  h.setIndex(I);h.boundingSphere=bs;h.boundingBox=g.boundingBox;for(const a of[...Object.values(h.attributes),h.index])if(!a.isInstancedBufferAttribute)a.onUpload(function(){this.array=null});MINE.add(h);return h};
 // pr=その部品の半径が画面で何画素か
 const lod=(e,pr)=>{const o=e.o;let g=o.geometry;if(!MINE.has(g)){if(e.hi!==g){e.hi=g;e.lv=0}}else g=e.hi;if(!g)return;
  let q=GL.get(g);if(!q){const A=g.attributes,ms=o.material;let ok=!Array.isArray(ms)&&!ms.isShaderMaterial&&!ms.map&&!ms.wireframe&&g.boundingSphere&&!g.groups.length&&g.drawRange.count===Infinity&&!g.morphAttributes.position&&!o.isBatchedMesh&&tri(g)>=60&&(!g.index||g.index.array);for(const a in A)if(!A[a].array||A[a].isInterleavedBufferAttribute)ok=false;q={ok:!!ok,v:A.position.version,g:{}};GL.set(g,q)}
  if(!q.ok)return;if(q.v!==g.attributes.position.version){q.ok=false;if(o.geometry!==g)o.geometry=g;return}/* 形が動く物は対象外 */
  let L=0;for(const x of LV)if(x>=pr){L=x;break}if(e.lv&&L&&L<e.lv&&pr>L*.85)L=e.lv;
  let h=g;if(L){for(const x of LV){if(x<L)continue;let k=q.g[x];if(k===undefined){if(built||tri(g)*(o.isInstancedMesh?o.count:1)<2500){h=o.geometry;break}for(const a in g.attributes)if(!g.attributes[a].array)q.ok=false;if(g.index&&!g.index.array)q.ok=false;/* 手元の形をもう捨てている物 */if(!q.ok){h=g;break}built=1;k=q.g[x]=cluster(g,x)}if(k){h=k;break}}}
  if(h!==g&&!MINE.has(h))h=g;if(h===g)L=0;e.lv=L;if(o.geometry!==h)o.geometry=h};
 const okG=g=>{let ok=g.boundingSphere&&g.drawRange.count===Infinity&&!g.morphAttributes.position&&tri(g)>=60;const A=g.attributes;for(const a in A)if(!A[a].array||A[a].isInterleavedBufferAttribute)ok=false;if(g.index&&!g.index.array)ok=false;return !!ok};
 let qi=0,ql=0;const pump=()=>{const t0=performance.now();while(qi<LODQ.length&&performance.now()-t0<7){const g=LODQ[qi];let q=GL.get(g);if(!q)GL.set(g,q={ok:okG(g),v:g.attributes.position.version,g:{}});
   if(q.ok&&q.v===g.attributes.position.version&&ql<LV.length){const x=LV[ql++];if(q.g[x]===undefined)q.g[x]=cluster(g,x);if(q.g[x])continue;/* これより細かい形は、もとと変わらない */while(ql<LV.length)q.g[LV[ql++]]=null}
   LODQ.free(g);ql=0;qi++}if(qi<LODQ.length)setTimeout(pump,window.OPENED?60:12);else FW.lite.done=Math.round(performance.now()/1e3)};
 const SP=[];FW.lite={TL,LODQ,get S(){return S},SP,GL};if(!NOLOD)setTimeout(pump,300);const split=e=>{const o=e.o,g=e.hi||o.geometry;e.sp=1;if(o.userData.part||o.count<16||tri(g)*o.count<15000||tri(g)<60||o.children.length)return;for(const a in g.attributes)if(g.attributes[a].isInstancedBufferAttribute)return;const A=o.instanceMatrix.array,K=o.instanceColor&&o.instanceColor.array;if(!A||o.instanceColor&&!K||o.instanceMatrix.usage!==T.StaticDrawUsage||e.r<e.u*6)return;
  let G=[[...Array(o.count).keys()]];/* 広がりの大きい向きに半分ずつ */for(let d=0;d<3;d++)G=G.flatMap(q=>{if(q.length<6)return[q];let b=0,w=-1;for(const c of[12,13,14]){let lo=1e9,hi=-1e9;for(const i of q){const x=A[i*16+c];if(x<lo)lo=x;if(x>hi)hi=x}if(hi-lo>w){w=hi-lo;b=c}}q.sort((i,j)=>A[i*16+b]-A[j*16+b]);return[q.slice(0,q.length>>1),q.slice(q.length>>1)]});
  const kids=G.map(q=>{const c=new T.InstancedMesh(g,o.material,q.length);Object.defineProperty(c,'material',{get:()=>o.material,set(){}});if(K)c.instanceColor=new T.InstancedBufferAttribute(new Float32Array(q.length*3),3);q.forEach((j,i)=>{c.instanceMatrix.array.set(A.subarray(j*16,j*16+16),i*16);if(K)c.instanceColor.array.set(K.subarray(j*3,j*3+3),i*3)});c.frustumCulled=false;c.renderOrder=o.renderOrder;c.castShadow=o.castShadow;c.receiveShadow=o.receiveShadow;c.customDepthMaterial=o.customDepthMaterial;c.userData.part=1;c.userData.rh=o.userData.rh;c.matrixAutoUpdate=false;o.add(c);return c});
  if(MINE.has(o.geometry))o.geometry=g;SP.push({o,g,kids,v:o.instanceMatrix.version,cv:o.instanceColor?o.instanceColor.version:0,n:o.count});o.userData.split=1;o.layers.mask=8;tl=-1e9};
 const join=()=>{for(let i=SP.length;i--;){const q=SP[i],o=q.o;if(o.instanceMatrix.version===q.v&&o.count===q.n&&o.geometry===q.g&&(!o.instanceColor||o.instanceColor.version===q.cv))continue;/* あとから並びが変わったら、もとの1つに戻す */for(const c of q.kids){o.remove(c);c.dispose()}o.userData.split=0;o.userData.part=1;o.layers.mask=1;SP.splice(i,1);tl=-1e9}};
 const near=(e,now)=>{const o=e.o,A=o.instanceMatrix.array;if(o.count>1500||!A)return null;if(e.nt&&now-e.nt<120&&e.nc.distanceToSquared(cam.position)<1)return e.nd;e.nt=now;(e.nc||(e.nc=V(0,0,0))).copy(cam.position);v.copy(cam.position).applyMatrix4(m4.copy(o.matrixWorld).invert());let m=1e18;for(let i=0;i<o.count;i++){const j=i*16,x=A[j+12]-v.x,y=A[j+13]-v.y,z=A[j+14]-v.z,d=x*x+y*y+z*z;if(d<m)m=d}return e.nd=Math.sqrt(m)*o.matrixWorld.getMaxScaleOnAxis()-(e.dyn?2:1)};
 let tl=-1e9,n0=0,cutOK=0;const LD=[];
 /* ⑪ v183: 動きが重い端末だけ、自分で気づいて段階的に軽くする(依頼「iPhoneSE2だと重い」)。速い端末は0のままで、見た目は変わらない。?q=0〜3 で段を固定、?fps で速さを表示
    1=昼は光のにじみ(もともと昼は5%)を切る・映り込みの描き直しを半分に・映り込みに小さい物を入れない / 2=形の粗さを倍まで / 3=絵の細かさを縦横8割に・小さすぎる物を早めに省く・縁のなめらか処理を4→2 */
 const gvS=new URLSearchParams(location.search),gvF=gvS.has('q')?Math.max(0,Math.min(3,+gvS.get('q')||0)):-1;let gvQ=0,gvL=0,gvT=0;const gvD=[];
 const setQ=n=>{gvQ=n;FW.lite.q=n;if(n>=3&&FUT.comp&&!FW.lite.pr){const p=FW.lite.pr=R.getPixelRatio(),k=Math.max(1,p*.8);if(k<p){R.setPixelRatio(k);FUT.comp.setPixelRatio(k);for(const m of FUT.PTS)m.uniforms.uScale.value*=k/p}for(const t of[FUT.comp.renderTarget1,FUT.comp.renderTarget2])if(t.samples>2){t.dispose();t.samples=2}}};FW.lite.setQ=setQ;
 const fpsE=gvS.has('fps')?document.body.appendChild(Object.assign(document.createElement('div'),{id:'fpsv',style:'position:fixed;left:6px;top:46%;opacity:.8;z-index:99999;padding:4px 8px;border-radius:8px;background:#000b;color:#fff;font:11px sans-serif;pointer-events:none'})):null;
 const gov=now=>{const d=now-gvL;gvL=now;if(FUT.bloom){const on=!(gvQ>=1&&DAY.value>.98);if(gvB===null)gvB=FUT.bloom.enabled;FUT.bloom.enabled=gvB&&on}
  if(!window.OPENED||!FW.lite.done||d>400||document.hidden){gvD.length=0;gvT=now;return}gvD.push(d);if(now-gvT<2500||gvD.length<12)return;
  /* 約2.5秒ごとに真ん中の値で見る。1・2は見た目がほぼ同じなので早めに(1秒48枚未満)、3は1秒28枚未満のときだけ(省電力モードは30枚なので入らない) */const m=gvD.sort((a,b)=>a-b)[gvD.length>>1];gvD.length=0;gvT=now;if(fpsE)fpsE.textContent='1秒に'+Math.round(1000/m)+'枚・計算'+(gvC/Math.max(1,gvK)).toFixed(1)+'ミリ秒・段'+gvQ+'・失敗'+FUT.R.info.programs.filter(p=>p.diagnostics&&!p.diagnostics.runnable).length/* v185: 端末の上限などで作れなかった塗り方の数 */,gvC=gvK=0;if(gvF<0&&gvQ<3&&m>(gvQ<2?21:36))setQ(gvQ+1)};let gvB=null;if(gvF>0)setQ(gvF);else if(gvF<0&&Math.min(screen.width,screen.height)<=375&&devicePixelRatio<=2&&matchMedia('(pointer: coarse)').matches)setQ(1);/* iPhone SEの大きさは1から始める */
 let gvC=0,gvK=0;if(fpsE&&FUT.comp){const c=FUT.comp,f=c.render;c.render=function(...a){const t=performance.now();const x=f.apply(this,a);gvC+=performance.now()-t;gvK++;return x}}
 const step=()=>{const now=performance.now();gov(now);rtF();
  if(N251&&window.TREES&&!TREES.userData.cut){TREES.userData.cut=1;trees(TREES)}
  if(now-tl>3000){tl=now;list();
   if(window.TERRAIN)[...TERRAIN.children].forEach(o=>{if(o.isMesh&&!o.userData.lite)cut(o,1)});
   scene.traverse(o=>{if(o.isMesh&&!o.userData.lite&&!o.userData.cut&&o.geometry.attributes.cls&&o.geometry.index&&o.geometry.index.count>2e5)LD.push(o)});for(const o of LD.splice(0))cut(o,1);
   if(!DB.length)scene.traverse(o=>{const u=o.isMesh&&o.material.uniforms;if(u&&u.uB&&o.geometry.attributes.bid&&o.geometry.index&&o.geometry.index.count>3e5)dead(o)})}
  if(!cutOK&&window.TRK176CUT&&TRK176CUT.city){cutOK=1;for(const q of DB)q.ver=-1}/* v184: 線路に重なる古い高架が元の形から削られたら、軽い形も作り直す */const past=FUT.S.shown<2026;/* 昔の年を見せるときは全部の建物に戻す */for(const q of DB){if(past){if(q.o.geometry!==q.g)q.o.geometry=q.g}else if(q.ver!==q.tx.version)alive(q);else if(q.o.geometry!==q.h)q.o.geometry=q.h}
  const pr=R.getPixelRatio(),K=innerHeight*pr/Math.tan(cam.fov*PI/360),RK=water?water.getRenderTarget().height/(innerHeight*pr):1;// K/距離=直径が何画素か(半径をかける)
  PM.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse);fr.setFromProjectionMatrix(PM);built=0;join();
  if(water){const y=water.position.y;fr2.setFromProjectionMatrix(PM.multiply(MR.set(1,0,0,0,0,-1,0,2*y,0,0,1,0,0,0,0,1)))}
  for(const q of L){const b=q.c.boundingSphere,d=Math.max(.01,b.center.distanceTo(cam.position)-b.radius),px=.45*K/d,h=q.c.geometry===q.hi;if(h?px<13:px>15)q.c.geometry=h?q.lo:q.hi}
  for(const q of TL){const b=q.c.boundingSphere||q.hi.boundingSphere,d=b.center.distanceTo(cam.position)-b.radius,h=q.c.geometry===q.hi;if(window.LODOFF)q.c.geometry=q.hi;else if(h?d>52:d<48)q.c.geometry=h?q.lo:q.hi}
  for(const e of S){const o=e.o;let c,r,u;if((o.layers.mask>>>0)===2147483648)continue;if(o.isInstancedMesh){bounds(e,now);if(e.none){o.layers.mask=8;continue}if(e.r>1e8){o.layers.mask=1;continue}const k=o.matrixWorld.getMaxScaleOnAxis();c=v.copy(e.c).applyMatrix4(o.matrixWorld);u=e.u*k;r=e.r*k+(e.dyn?20:0)}
   else{const b=o.geometry.boundingSphere;if(!b){o.layers.mask=1;continue}/* 形を作り直している途中 */c=v.copy(b.center).applyMatrix4(o.matrixWorld);u=r=b.radius*o.matrixWorld.getMaxScaleOnAxis()}
   const px=u*K/Math.max(.01,c.distanceTo(cam.position)-r);let a=true,b=true;
   if(e.small){a=px>(gvQ>2?2:.7);b=px*RK>(NOLOD||window.LODOFF?2:gvQ?10:4)}
   if(a&&o.isInstancedMesh){sp.center.copy(c);sp.radius=r;a=fr.intersectsSphere(sp)}
   if(window.LODOFF){if(MINE.has(o.geometry)){o.geometry=e.hi;e.lv=0}}/* 確認用: 途中で切って見比べる */else if(!NOLOD){if(b&&o.isInstancedMesh&&water){sp.center.copy(c);sp.radius=r;b=fr2.intersectsSphere(sp)}
    if(a||b){let d=c.distanceTo(cam.position)-r;if(o.isInstancedMesh){const q=near(e,now);if(q!==null)d=q-u;if(!e.sp&&e.small&&e.ver===0&&now-(e.t0||(e.t0=now))>1500)split(e)}if(o.userData.split)continue;lod(e,(o.isInstancedMesh?e.w*o.matrixWorld.getMaxScaleOnAxis():u)*K*(gvQ>1?.25:.5)/Math.max(.01,d))}}
   o.layers.mask=a&&b?1:a?2:b?4:8}};
 /* ⑩ v182: 昼の海では、映り込みは水の色に最大22%しか混ざらず、波でも大きくゆがむ。昼だけ映り込みの絵を縦横6割・縁のなめらか処理なしにする(夜は光がはっきり映るので元のまま) */
 const rtD=water&&!NOLOD?{w:water.getRenderTarget().width,h:water.getRenderTarget().height,s:water.getRenderTarget().samples,d:0}:null;const rtF=()=>{if(!rtD)return;const d=DAY.value>.98&&!window.LODOFF&&!(FW.on&&FW.on===FW.WB)?1:0;/* 船の上は水面がすぐ目の前なので元のまま */if(d===rtD.d)return;rtD.d=d;const t=water.getRenderTarget(),k=d?.6:1;t.dispose();t.samples=d?0:rtD.s;t.setSize(Math.round(rtD.w*k),Math.round(rtD.h*k))};
 // ⑤ 前に描いたときから、高さの1%より動くか約0.6度より回ったら描き直す(いつもの2コマに1回)。船に乗っている間は船の側の決まりにまかせる
 if(water){let gvN=0;const w=water,g=w.onBeforeRender,tm=w.material.uniforms.textureMatrix,p0=V(1e9,0,0),d0=V(0,0,0),d1=V(0,0,0),slow=matchMedia('(pointer: coarse)').matches;let t0=0;
  w.onBeforeRender=function(...a){const au=scene.matrixWorldAutoUpdate;scene.matrixWorldAutoUpdate=false;
   try{cam.getWorldDirection(d1);const still=slow&&(FW.on?FW.on===FW.PW:p0.distanceTo(cam.position)<Math.max(.05,Math.abs(cam.position.y)*.01)&&d0.dot(d1)>.99995);
    if(gvQ&&!still&&(gvN++&2))return;/* ⑪ */const now=performance.now();if(still&&now-t0<(FW.on?200:45))return;/* 遊園地にいるあいだ(乗り物も)、海は遠くに細く見えるだけなので間をあける */const e=tm&&tm.value.elements,k=e&&e[0];if(e)e[0]=NaN;g.apply(this,a);if(e&&e[0]!==e[0]){if(still)g.apply(this,a);if(e[0]!==e[0]){e[0]=k;return}}
    t0=now;p0.copy(cam.position);d0.copy(d1)}finally{scene.matrixWorldAutoUpdate=au}}}
 const f0=scene.onBeforeRender;scene.onBeforeRender=function(r,s,c,...a){f0.call(this,r,s,c,...a);if(c===cam){try{step()}catch(e){if(!n0++)console.error('lite',e)}}else if(c.isPerspectiveCamera)c.layers.enable(2);else{c.layers.enable(1);c.layers.enable(2)}}}
