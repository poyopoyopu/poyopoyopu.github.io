/* 海に浮かぶ輪の都市の壁に映す、ART PLAYGROUND の2作品(v180)。
   元: art-playground の art-v132-molten-plush.html(MOLTEN PLUSH) と art-v134-every-bloom.html(EVERY BLOOM)。描き方の計算は元のまま。
   ちがう所: 画面いっぱいの代わりに小さな画(横長4:1)へ描く・指の操作と時刻の表示は無し・花は横長の壁に端から端まで咲く並びを足した。
   未来編と同じ描画のしくみ(WebGL)を借りて描き、終わったら元の状態に戻す */
const no=()=>{},CV=gl=>({addEventListener:no,getContext:()=>gl}),DOC=gl=>({getElementById:()=>CV(gl),addEventListener:no}),LOC={search:''};
function molten(gl,OUT,PG,innerWidth,innerHeight,devicePixelRatio){const document=DOC(gl),window={},location=LOC,addEventListener=no,FASTQ=0;

var Q=new URLSearchParams(location.search);
var FAST=Q.get('fast')==='1';
var PERIOD=FAST?15000:60000;         // 1滴の間隔(ms)
var TS=FAST?4:1;                     // 物理の速さ

var cv=document.getElementById('c');
var hint=document.getElementById('hint');
function showHint(s,ms){hint.innerHTML=s;hint.classList.add('on');setTimeout(function(){hint.classList.remove('on');},ms);}
var gl=cv.getContext('webgl2',{antialias:false,alpha:false,preserveDrawingBuffer:true});
if(!gl){showHint('この端末では表示できないみたい(WebGL2が必要)',1e9);return;}
var EXT=gl.getExtension('EXT_color_buffer_float')||gl.getExtension('EXT_color_buffer_half_float');
gl.getExtension('OES_texture_float_linear');
if(!EXT){showHint('この端末では表示できないみたい(浮動小数のテクスチャが必要)',1e9);return;}

// 模様は32bitで運ぶ(16bitだと1コマの動きが小さすぎて丸められ、カクカクの段になる)。32bitをなめらかに読めない端末では4点を自分で混ぜる
var HI=!!gl.getExtension('EXT_color_buffer_float'),LINF=!!gl.getExtension('OES_texture_float_linear');
var TX=(!HI||LINF)?'#define tx texture\n':'vec4 tx(sampler2D s,vec2 u){ivec2 z=textureSize(s,0);vec2 t=u*vec2(z)-.5;ivec2 i=ivec2(floor(t)),m=z-1,o=ivec2(0);vec2 f=t-floor(t);return mix(mix(texelFetch(s,clamp(i,o,m),0),texelFetch(s,clamp(i+ivec2(1,0),o,m),0),f.x),mix(texelFetch(s,clamp(i+ivec2(0,1),o,m),0),texelFetch(s,clamp(i+1,o,m),0),f.x),f.y);}\n';
// ---------- シェーダー ----------
var VS='#version 300 es\nin vec2 p;out vec2 uv;void main(){uv=p*.5+.5;gl_Position=vec4(p,0,1);}';
var NOISE=[
'vec3 hash3(vec3 p){p=vec3(dot(p,vec3(127.1,311.7,74.7)),dot(p,vec3(269.5,183.3,246.1)),dot(p,vec3(113.5,271.9,124.6)));return -1.+2.*fract(sin(p)*43758.5453);}',
'float noise(vec3 p){vec3 i=floor(p),f=fract(p),u=f*f*(3.-2.*f);',
' return mix(mix(mix(dot(hash3(i),f),dot(hash3(i+vec3(1,0,0)),f-vec3(1,0,0)),u.x),mix(dot(hash3(i+vec3(0,1,0)),f-vec3(0,1,0)),dot(hash3(i+vec3(1,1,0)),f-vec3(1,1,0)),u.x),u.y),',
'  mix(mix(dot(hash3(i+vec3(0,0,1)),f-vec3(0,0,1)),dot(hash3(i+vec3(1,0,1)),f-vec3(1,0,1)),u.x),mix(dot(hash3(i+vec3(0,1,1)),f-vec3(0,1,1)),dot(hash3(i+vec3(1,1,1)),f-vec3(1,1,1)),u.x),u.y),u.z);}'
].join('\n');

// 油を注ぐ(膜の厚さのむら。注ぐたびに種が変わる)。膜の模様は細かいので、別の高解像度の画に一度だけ焼いておき、流れで運ぶのは「どこから来たか」の座標だけにする
var FS_PAT='#version 300 es\nprecision highp float;in vec2 uv;out vec4 o;uniform vec2 asp;uniform float seed;\n'+NOISE+'\n'+
'float fbm(vec3 p){float a=.5,s=0.;for(int i=0;i<6;i++){s+=a*noise(p);p=p*2.03+vec3(17.1,9.3,4.7);a*=.5;}return s;}\n'+
'void main(){vec2 q=uv*asp;vec3 P=vec3(q*3.,seed);\n'+
' vec2 w=vec2(fbm(P),fbm(P+vec3(5.2,1.3,2.8)));vec2 w2=vec2(fbm(P+vec3(w*3.,0.)+vec3(1.7,9.2,.4)),fbm(P+vec3(w*3.,0.)+vec3(8.3,2.8,1.1)));\n'+
// r=膜の厚さのなだらかなむら(虹の並び) g=布のひだの位相(同じ値の線に沿って1本のひだが走る)
' vec3 B=vec3(q*1.7,seed);vec2 k=vec2(noise(B),noise(B+vec3(5.2,1.3,2.8)));\n'+
' float h=.5+1.15*noise(B*1.1+vec3(k*1.5,3.))+.25*noise(B*2.7+vec3(k*2.,7.));\n'+
' vec3 G=vec3(q*1.5,seed+31.);vec2 u=vec2(noise(G),noise(G+vec3(4.1,7.3,1.9)));\n'+
' float f=.5+.30*(q.x*.8+q.y*.45)/1.5+.55*noise(G*.9+vec3(u*1.6,2.));\n'+
' o=vec4(clamp(h,0.,1.),f,0,1);}';
var FS_INIT='#version 300 es\nprecision highp float;in vec2 uv;out vec4 o;void main(){o=vec4(0,0,.75,0);}';
// 膜の模様(厚さのむら)を流れで運ぶ。入れ替えはせず、一度注いだ模様がずっと流れ続ける(MacCormack法=ぼやけにくい運び方)
// 画面の外から流れ込む所には、まだ流れていない新しい油の模様が入る
var FS_PCOPY='#version 300 es\nprecision highp float;in vec2 uv;out vec4 o;uniform sampler2D PT;void main(){o=vec4(texture(PT,uv).rg,0,1);}';
var FS_ADV='#version 300 es\nprecision highp float;precision highp sampler2D;\n'+TX+'in vec2 uv;out vec4 o;uniform sampler2D S,P,PT;uniform vec2 res;uniform float dt;uniform vec4 inj[6];uniform int ninj;\n'+
'void main(){vec2 v=texture(S,uv).rg;vec2 q=uv-dt*v/res;vec2 f=(q.x<0.||q.y<0.||q.x>1.||q.y>1.)?texture(PT,q).rg:tx(P,q).rg;\n'+
' for(int i=0;i<6;i++){if(i>=ninj)break;vec2 d=uv*res-inj[i].xy;float g=exp(-dot(d,d)/(inj[i].z*inj[i].z*2.2));f.r=mix(f.r,.5,clamp(g*dt*3.,0.,.35));}\n'+
' o=vec4(f,0,1);}';
var FS_MAC='#version 300 es\nprecision highp float;precision highp sampler2D;\n'+TX+'in vec2 uv;out vec4 o;uniform sampler2D S,P,PH,PT;uniform vec2 res,pres;uniform float dt;\n'+
'void main(){vec2 v=texture(S,uv).rg;vec2 ph=tx(PH,uv).rg;vec2 back=tx(PH,uv+dt*v/res).rg;vec2 n=ph+.5*(tx(P,uv).rg-back);\n'+
' vec2 q=uv-dt*v/res;if(q.x<0.||q.y<0.||q.x>1.||q.y>1.){o=vec4(ph,0,1);return;}\n'+
' vec2 t=q*pres-.5;ivec2 i0=ivec2(floor(t));ivec2 mx=ivec2(pres)-1;\n'+
' vec2 a=texelFetch(P,clamp(i0,ivec2(0),mx),0).rg,b=texelFetch(P,clamp(i0+ivec2(1,0),ivec2(0),mx),0).rg,c=texelFetch(P,clamp(i0+ivec2(0,1),ivec2(0),mx),0).rg,d=texelFetch(P,clamp(i0+ivec2(1,1),ivec2(0),mx),0).rg;\n'+
' n=clamp(n,min(min(a,b),min(c,d)),max(max(a,b),max(c,d)));vec2 e=1.5/pres;\n'+
' vec2 av=.25*(tx(P,q+vec2(e.x,0)).rg+tx(P,q-vec2(e.x,0)).rg+tx(P,q+vec2(0,e.y)).rg+tx(P,q-vec2(0,e.y)).rg);\n'+
' n=mix(n,av,1.-exp(-dt*5.));n=mix(n,texture(PT,uv).rg,1.-exp(-dt*.03));o=vec4(n,0,1);}';
// 水面の波: 波の方程式(高さの加速度 = 波の速さ² × まわりとの高さの差)。波は広がり、ぶつかれば重なり合う。
// 油膜には波を静める性質がある(厚い膜の上ほど波が早く消える)。端では波を吸い込む(見えない壁で跳ね返らせない)
var FS_WAVE='#version 300 es\nprecision highp float;in vec2 uv;out vec4 o;uniform sampler2D W,S,P;uniform vec2 res;uniform float dt,time,swell;uniform vec4 imp[10];uniform int nimp;\n'+NOISE+'\n'+
'void main(){vec2 px=1./res;vec4 w=texture(W,uv);\n'+
' float lap=texture(W,uv-vec2(px.x,0)).r+texture(W,uv+vec2(px.x,0)).r+texture(W,uv-vec2(0,px.y)).r+texture(W,uv+vec2(0,px.y)).r-4.*w.r;\n'+
' float cov=smoothstep(.2,.45,texture(S,uv).b);vec2 x=uv*res;vec2 e=min(x,res-x);float edge=1.-smoothstep(0.,20.,min(e.x,e.y));\n'+
' float damp=.12+14.*edge;float fa=texture(P,uv).g*44.;float c2=1250.-480.*sin(fa+.45*sin(fa));\n'+
' vec4 nL=texture(W,uv-vec2(px.x,0)),nR=texture(W,uv+vec2(px.x,0)),nD=texture(W,uv-vec2(0,px.y)),nU=texture(W,uv+vec2(0,px.y));\n'+
' float v=mix(w.g,.25*(nL.g+nR.g+nD.g+nU.g),1.-exp(-4.*dt))+dt*c2*lap;v*=exp(-damp*dt);\n'+
' for(int i=0;i<10;i++){if(i>=nimp)break;vec2 d=x-imp[i].xy;v-=imp[i].w*exp(-dot(d,d)/(imp[i].z*imp[i].z));}\n'+
// ゆっくりした息づかい: 大きなうねりがいつも布の液面を持ち上げたり沈めたりする
' v+=dt*.10*(noise(vec3(x*.026+vec2(time*.25,0.),time*.45))+.5*noise(vec3(x*.045-vec2(0.,time*.3)+31.,time*.8)));v-=dt*.6*w.r;\n'+
// 正時: 波と同じ速さで進む大きな力が、手前から奥へ1回だけ液面を押し上げていく
' if(swell>-90.){float sy=(x.y-swell+9.*sin(x.x*.03))/21.;v+=dt*.085*exp(-sy*sy);}\n'+
' float h=w.r+dt*v;o=vec4(clamp(h,-.09,.09),clamp(v,-3.,3.),0,1);}';
// 1ステップ: 力→流れ→運ぶ。状態 = (流れx, 流れy, 膜の厚さ, 石けんの濃さ)。流れの単位は 格子/秒
var FS_SIM='#version 300 es\nprecision highp float;in vec2 uv;out vec4 o;\n'+
'uniform sampler2D S;uniform vec2 res;uniform float dt,time,evap;uniform vec4 inj[6];uniform int ninj;\n'+NOISE+'\n'+
'float P(float h){return 120.*(1.-exp(-h/.6))+9.*h;}\n'+       // 油膜が広がろうとする圧力(薄い所で強く効き、厚くなるとゆるやか)
'float pot(vec2 x,float t){return noise(vec3(x*.013,t*.035))*1.35+noise(vec3(x*.034+9.,t*.06))*.16;}\n'+
'void main(){vec2 px=1./res;vec4 s=texture(S,uv);\n'+
' vec4 L=texture(S,uv-vec2(px.x,0)),R=texture(S,uv+vec2(px.x,0)),D=texture(S,uv-vec2(0,px.y)),U=texture(S,uv+vec2(0,px.y));\n'+
' vec2 gc=vec2(R.a-L.a,U.a-D.a)*.5;\n'+
' vec2 gp=vec2(P(R.b)-P(L.b),P(U.b)-P(D.b))*.5;\n'+
' vec2 x=uv*res;\n'+
// 水面のゆるい渦(流れ関数の回転=縮まない流れ)。石けんの縁では強まる(縁が指のように乱れる)
' float e=.6;vec2 curl=vec2(pot(x+vec2(0,e),time)-pot(x-vec2(0,e),time),-(pot(x+vec2(e,0),time)-pot(x-vec2(e,0),time)))/(2.*e);\n'+
' float edge=clamp(length(gc)*6.,0.,1.);\n'+
' vec2 F=-110.*gc-gp+curl*(220.+900.*edge);\n'+
' vec2 v=mix(s.rg,.25*(L.rg+R.rg+U.rg+D.rg),.3)*exp(-2.2*dt)+F*dt;\n'+
' float sp=length(v);if(sp>70.)v*=70./sp;\n'+
' vec2 b=min(min(x,res-x)/10.,vec2(1.));v*=b.x*b.y;\n'+
' vec2 q=uv-dt*v*px;vec4 a=texture(S,q);\n'+
' float div=(R.r-L.r+U.g-D.g)*.5;float k=exp(clamp(-dt*div,-.03,.03));\n'+
' float h=a.b*k;float c=a.a*k;\n'+
' float lap=L.b+R.b+U.b+D.b-4.*s.b;h+=dt*.35*lap;\n'+
' h+=dt*.05*(.7-h)*smoothstep(.25,.5,h);\n'+
' c+=dt*.6*(L.a+R.a+U.a+D.a-4.*s.a);c=max(c-dt*(evap+.05*c),0.);\n'+
' for(int i=0;i<6;i++){if(i>=ninj)break;vec2 d=x-inj[i].xy;float r2=dot(d,d)/(inj[i].z*inj[i].z);\n'+
'  float g=exp(-r2);h+=inj[i].w*dt*g;v+=normalize(d+1e-4)*inj[i].w*dt*16.*exp(-r2*.5)*sqrt(r2);}\n'+
' o=vec4(v,clamp(h,0.,4.),min(c,40.));}';

// 液面の高さを1枚の画に焼く(r=ひだ g=波)。そのあと縦横にならす: 厚い毛皮は細く鋭くは折れないので、峰はいつも丸い(2026/12/21 おっちゃん「峰をもっと滑らかに」)
// b=色の移り変わり(0=前の分の色 1=今の分の色)。滴の落ちた所から広がり、膜の厚さのむら(=流れの筋)に沿って先に染みたり遅れたりするので、きれいな輪にはならない
var FS_HGT='#version 300 es\nprecision highp float;precision highp sampler2D;\n'+TX+'in vec2 uv;out vec4 o;uniform sampler2D P,W;uniform vec2 res;uniform vec4 fr,bl[6];\n'+
'void main(){vec2 pt=tx(P,uv).rg;float a=pt.g*44.;float wp=(pt.r-.5)*1.7+.22*sin(a*.5);float s=clamp((fr.z-distance(uv*res,fr.xy)-wp*fr.w)/fr.w,0.,1.);s=s*s*(3.-2.*s);float c=0.;for(int i=0;i<6;i++){vec2 d=uv*res-bl[i].xy;float k=max(0.,length(d)/bl[i].z+wp*.8);c+=bl[i].w*exp(-k*k*1.6);}o=vec4(sin(a+.45*sin(a))+.08*sin(a*2.+1.3),texture(W,uv).r,s,c);}';
var FS_HBL='#version 300 es\nprecision highp float;in vec2 uv;out vec4 o;uniform sampler2D H;uniform vec2 dir;\n'+
'void main(){vec4 s=vec4(0),n=vec4(0);for(int i=-14;i<=14;i++){float x=float(i);vec4 g=exp(-x*x/vec4(2.*49.,2.*4.,2.*12.,2.*12.));s+=g*texture(H,uv+dir*x);n+=g;}o=s/n;}';

// 指でなぞる: その場の流れを指の動きに寄せる(別パスで軽く)
var FS_STIR='#version 300 es\nprecision highp float;in vec2 uv;out vec4 o;uniform sampler2D S;uniform vec2 res;uniform vec4 st;uniform float rad;\n'+
'void main(){vec4 s=texture(S,uv);vec2 d=uv*res-st.xy;float w=exp(-dot(d,d)/(rad*rad));s.rg=mix(s.rg,st.zw,w*.85);o=s;}';

// 描く: 斜め上から見下ろす黒い鏡の水面。照り返し・油膜の干渉色・落ちてくる滴としぶき
// 世界の座標: 水面は y=0、奥が +z。カメラは真上ではなく斜め上から見下ろす
var FS_DRAW='#version 300 es\nprecision highp float;precision highp sampler2D;\n'+TX+'in vec2 uv;out vec4 o;\n'+
'uniform sampler2D S,PF,W;uniform vec2 scr,wres,pres;uniform vec4 gbox;uniform vec3 cam,cf,cu,cr;uniform float tanH,time;\n'+
'float BK=0.,WK=0.;uniform vec4 fall;uniform vec4 spl;uniform vec2 hue;uniform vec3 pa[6],pb[6],pn[6];uniform vec3 pr3,pw[6],pk[6];uniform vec2 md;uniform vec3 mf;float MW=1.,HU=0.,PB=1.,PN=0.;\n'+
'float g(float l,float m,float s){float x=(l-m)/s;return exp(-.5*x*x);}\n'+
'vec3 film(float d){vec3 acc=vec3(0),nr=vec3(0);for(int i=0;i<10;i++){float l=.40+.03*float(i);\n'+
' vec3 m=vec3(g(l,.600,.042)+.22*g(l,.445,.02),g(l,.548,.042),g(l,.452,.03));float I=.5-.5*cos(12.566*1.46*d/l);acc+=I*m;nr+=m;}return acc/nr;}\n'+
// 毛足のざらつき(細かい毛の1本ずつの向きの違い)
'float hs(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x*7.13);}\n'+
'float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hs(i),hs(i+vec2(1,0)),f.x),mix(hs(i+vec2(0,1)),hs(i+vec2(1,1)),f.x),f.y);}\n'+
// 虹の発色: 何層にも重なった薄い膜(真珠や玉虫の羽と同じ)は、厚さに合う波長だけを強く返す。厚くなるほど紫→青→緑→黄→赤と進み、また紫へ戻る
// (本物は厚いほど色が重なって白っぽく濁るが、ここではいちばん強い1色だけを見せて、虹を濁らせない)
'vec3 rain(float x){float l=.405+.262*fract((x-.81)/.524+HU);vec3 acc=vec3(0);for(int m=-1;m<2;m++){float k=l+.262*float(m);\n'+
' acc+=vec3(g(k,.632,.050)+.42*g(k,.418,.022),.96*g(k,.550,.043),1.15*g(k,.462,.036));}return acc;}\n'+
// 配色: 6色を輪につないで、なめらかに巡る。pr3=それぞれ虹そのものかどうか(1=虹)。PB=前の配色→今の配色、PN=次の配色
'vec3 ring(vec3 p[6],float x){float u=fract((x-.81)/.524+HU)*6.;int i=int(u)%6;float k=fract(u);k=k*k*(3.-2.*k);return mix(p[i],p[(i+1)%6],k);}\n'+
'vec3 tintC(float x){vec3 rb=rain(x);vec3 c=mix(pr3.x>.5?rb:ring(pa,x),pr3.y>.5?rb:ring(pb,x),PB);return PN>.003?mix(c,pr3.z>.5?rb:ring(pn,x),PN):c;}\n'+
// 白と黒の生地: md=前→今(0=色 1=白 2=黒)、MW=染まり具合
'vec3 mono(float m,float x){return mix(ring(pw,x),ring(pk,x),m<1.5?1.-pow(1.-PN,3.5):1.-PN);}\n'+
'vec3 tint(float x){vec3 c=min(md.x,md.y)<.5?tintC(x):vec3(0);if(md.x+md.y<.5)return c;return mix(md.x<.5?c:mono(md.x,x),md.y<.5?c:mono(md.y,x),MW);}\n'+
// まわりの光(暗いスタジオの上に、縁のない大きな柔らかい光)。水面はこれを映す
'vec3 env(vec3 r){float el=asin(clamp(r.y,-1.,1.)),az=atan(r.x,r.z);\n'+
' vec3 c=mix(vec3(.010,.012,.022),vec3(.05,.055,.085),smoothstep(-.1,1.2,el));\n'+
// 光は縁のない大きな柔らかい光だけ(形のある光の板は映さない)
' c+=vec3(.72,.76,.92)*2.6*smoothstep(.15,1.35,el)*(.65+.35*cos(az-.25));\n'+
' return c;}\n'+
'vec2 gridUV(vec2 xz){return (xz-gbox.xy)/gbox.zw;}\n'+
// ビロードの照り: 毛は面から立っている。毛先を正面から見ると光が奥へ吸われて深く沈み、横から見える縁ほど毛の腹が光をふわっと返す。白いツヤは無い
// 色は膜の厚さ t で決まり、傾いて見るほど光の道のりが縮んで色がずれる(玉虫色)。cav=谷0〜峰1、gr=毛足のざらつき
'vec3 velvet(vec3 N,vec3 V,float t,float cav,float gr){vec3 L=normalize(vec3(-.55,.75,.45)),H=normalize(V+L);\n'+
' float nh=clamp(dot(N,H),0.,1.),nv=clamp(dot(N,V),0.,1.),nl=clamp(dot(N,L)*.85+.15,0.,1.);\n'+
' vec3 fc=tint(t*sqrt(1.-(1.-nv*nv)/2.13)/.93);\n'+
' float rim=pow(clamp(1.-nv+gr*.10,0.,1.),1.45);float back=pow(clamp(1.-nh*nh,0.,1.),1.2)*nl;\n'+
' vec3 soft=mix(fc,vec3(dot(fc,vec3(.33))),.14);vec3 body=mix(fc*fc,fc,.4)*(.10+.32*nl)*mix(.45,1.,cav);\n'+
' return (body*(1.+.25*BK)+soft*(rim*2.2*(1.+.5*BK)+back*1.15)*mix(.45-.25*BK,1.,cav))*(1.+.42*gr)+vec3(.016,.006,.034)*(1.-.92*BK);}\n'+
'float grain(vec2 q,float d){float g=hs(floor(q*520.))*.6+vn(q*210.)*.4;return (g-.5)*(1.-smoothstep(1.7,2.8,d));}\n'+
// 液面の高さ: 流れに運ばれるひだ + 着水や指でできる波。どちらもビロードそのものの盛り上がり
'float hgt(vec2 xz){vec3 h=texture(W,gridUV(xz)).rgb;return .046*h.r+1.6*h.g;}\n'+
// 毛: 長い毛が束になって生えている。細かい毛(1本ずつ)と毛束(ふさ)の2つの大きさ。流れに乗って動く(少しずつ流しては元へ戻す2枚を重ね、つなぎ目が見えないようにする)
// 戻り値は毛の長さ(0〜1)。ふさの真ん中ほど長く、ふさの境目は短いので谷になる
'float fur1(vec2 x){float c=vn(x*34.);return .40*c+.24*vn(x*95.+c*2.)+.54*vn(x*270.);}\n'+
'float fur(vec2 x,vec2 fl,float f0,float w0){return mix(fur1(x-fl*f0),fur1(x-fl*fract(f0/1.4+.5)*1.4+3.7),w0);}\n'+
'const float FL=.075;\n'+
'vec3 surf(vec3 p,vec3 rd,float blur){\n'+
' float top=.25,t0=(top-p.y)/rd.y,t1=(-top-p.y)/rd.y,st=(t1-t0)/18.,t=t0,pd=top-hgt((p+rd*t0).xz)-FL,d=pd;\n'+
' for(int i=0;i<18;i++){t+=st;vec3 q=p+rd*t;d=q.y-hgt(q.xz)-FL;if(d<0.)break;pd=d;}\n'+
' t-=st*clamp(-d/(pd-d+1e-5),0.,1.);vec3 q=p+rd*t;\n'+
' vec2 e=vec2(.020,0);vec3 N=normalize(vec3(hgt(q.xz-e.xy)-hgt(q.xz+e.xy),2.*e.x,hgt(q.xz-e.yx)-hgt(q.xz+e.yx)));\n'+
' vec2 g0=gridUV(q.xz);float h=texture(S,g0).b,pr=tx(PF,g0).r;float tk=sqrt(h)/.84;tk=tk>1.?1.+.16*(tk-1.):tk;\n'+
// 毛の層を手前から奥へたどる。毛先は光を受けて明るく、根元ほど暗い。薄い所は奥の毛が透けるので、輪郭がふわっとほどける
' vec4 sf=texture(S,g0);vec2 fl=sf.rg*gbox.z/wres.x;fl*=min(1.,.07/(length(fl)+1e-4));float f0=mod(time,1.4),w0=abs(f0/.7-1.);vec2 lean=fl/(length(fl)+.05)*.045+N.xz*.40*FL+vec2(.018,-.050)+(vec2(vn(q.xz*5.),vn(q.xz*5.+41.))-.5)*.085+(vec2(vn(q.xz*19.+7.),vn(q.xz*19.+53.))-.5)*.022;vec4 wh=texture(W,g0);float bm=wh.a*(1.+.5*(vn(q.xz*60.)+vn(q.xz*150.)-1.));float sb=wh.b,ss=clamp(sb+min(.30,.07/(hue.y-hue.x+1e-3))*sqrt(sb*(1.-sb))*(vn(q.xz*60.)+vn(q.xz*150.)-1.),0.,1.),gw=4.*sb*(1.-sb);HU=mix(hue.x,hue.y,ss)+bm*.5;PB=ss;PN=clamp(bm*2.1,0.,1.);MW=smoothstep(0.,.55,mf.z-distance(q.xz,mf.xy)-(pr-.5)*.7+.10*(vn(q.xz*60.)+vn(q.xz*150.)-1.));BK=mix(step(1.5,md.x),step(1.5,md.y),MW)*(1.-PN);WK=mix(step(.5,md.x)*step(md.x,1.5),step(.5,md.y)*step(md.y,1.5),MW)*pow(1.-PN,3.5);\n'+
' float th=tk*(.84+.42*smoothstep(.08,.92,pr)),cv=smoothstep(-.06,.06,q.y-FL);vec3 V=-rd;\n'+
' vec3 tip=velvet(N,V,th,cv,0.);\n'+
// 色の境目をほつれさせる: 毛の色は生えている根元の場所で決まる。寝た毛が隣の色の上にかぶさるので、2か所の色を毛1本ごとに混ぜる
' vec2 q2=q.xz-lean*.42;vec3 N2=normalize(vec3(hgt(q2-e.xy)-hgt(q2+e.xy),2.*e.x,hgt(q2-e.yx)-hgt(q2+e.yx)));vec2 g2=gridUV(q2);\n'+
' vec3 tipB=velvet(N2,V,tk*(.84+.42*smoothstep(.08,.92,tx(PF,g2).r)),smoothstep(-.06,.06,hgt(q2)),0.);\n'+
' float ds=FL/(17.*max(dot(N,V),.30));vec3 acc=vec3(0);float al=0.;\n'+
// 毛先は光が通り抜けて淡く明るい(綿毛)。根元は光が届かず深い色。ふさの、光の来る側が明るく反対側は影
' vec3 tipA=tip;float jt=.05+.9*hs(gl_FragCoord.xy);vec2 Ld=vec2(-.55,.45)*.020;vec3 Hh=normalize(V+normalize(vec3(-.55,.75,.45)));\n'+
' for(int k=0;k<19;k++){vec3 x=q+rd*ds*(float(k)+jt);float hh=(x.y-hgt(x.xz))/FL;if(hh<0.)break;\n'+
'  vec2 y=x.xz-lean*hh*(.35+.65*hh);float dn=fur(y,fl,f0,w0);float a=smoothstep(-.02,.20,dn*1.25-hh)*.50;\n'+
'  if(a>.01){float st1=vn((y-fl*f0)*300.+11.);tip=mix(tipA,tipB,smoothstep(.1,.9,st1));vec3 pale=mix(tip,vec3(dot(tip,vec3(.33))),.16)*1.25+.03*(1.-.95*BK);vec3 T=normalize(vec3(lean.x*(.35+1.3*hh),FL,lean.y*(.35+1.3*hh)));float th1=dot(T,Hh);float gl0=.55*pow(max(1.-th1*th1,0.),14.);float sd=clamp((dn-vn((y+Ld-fl*f0)*34.)*.62-.28)*1.5+.5,0.,1.);\n'+
'   acc+=(1.-al)*a*mix(tip*tip*.55+tip*.18,pale,smoothstep(.05,.85,hh))*(.50+.55*sd+.35*hh+.75*(st1-.5))+(1.-al)*a*mix(vec3(1.),tip,.55)*gl0*smoothstep(.25,.8,hh)*st1;al+=(1.-al)*a;}if(al>.97)break;}\n'+
' return (acc+(1.-al)*(tip*tip*.4+tip*.12))*(1.+.22*gw+.7*wh.a)+.030*gw*al;}\n'+
'void main(){vec2 sc=(uv*2.-1.);float asp=scr.x/scr.y;\n'+
' vec3 rd=normalize(cf+sc.y*tanH*cu+sc.x*tanH*asp*cr);\n'+
' float tp=-cam.y/rd.y;vec3 p=cam+rd*tp;\n'+
' float dist=tp;float blur=clamp((dist-1.5)*1.6,0.,3.);\n'+   // 奥ほどぼかす(ピントは手前〜中ほど)
' vec3 col=surf(p,rd,blur);float wk=WK,bk=BK,gk=mix(step(.5,md.x),step(.5,md.y),MW);\n'+
// 落ちてくる滴(ある時だけ): まるい毛玉。毛は中心から外へ放射状に生え、1本ずつ長さが違うので輪郭がほどける
' if(fall.w>0.){vec3 oc=fall.xyz-cam;vec3 m=(cam+rd*dot(oc,rd)-fall.xyz)/fall.w;float r=length(m);if(r<1.7){vec2 pl=vec2(dot(m,cr),dot(m,cu)),u=pl/(r+1e-4);\n'+
'  float hr=mix(vn(pl*9.+4.),.5*vn(u*9.+r*1.2+20.)+.5*vn(u*26.+r*2.+50.),smoothstep(.1,.65,r));float len=1.05+.60*hr;\n'+
'  float al=1.-smoothstep(len-.45,len,r);vec3 n=normalize(m/1.6-rd*sqrt(max(1.-r*r/2.56,.02)));\n'+
'  HU=hue.y+.17;PB=1.;PN=0.;MW=1.;BK=step(1.5,md.y);float hu=.84+.42*smoothstep(.08,.92,tx(PF,gridUV(fall.xz)).r);vec3 fcol=velvet(n,-rd,hu,1.,0.);\n'+
'  col=mix(col,fcol*(.45+1.0*hr)+.03,al);}}\n'+
// 奥は闇に沈む・四隅を少し落とす
' col*=mix(1.,.72,smoothstep(1.8,3.4,dist));col*=1.-.10*dot(sc*.7,sc*.7);\n'+
' col=1.-exp(-col*3.5);col=pow(col,vec3(.85));\n'+
// 純白と漆黒: 色味を完全に抜き、白は影まで明るく、黒は底まで沈めて縁の光だけ残す(おっちゃん「純白と漆黒って感じがいいのよ」)
' float lm=dot(col,vec3(.3,.55,.15));col=mix(col,vec3(lm),gk);col=mix(col,vec3(pow(lm,.44)*1.02),wk);col=mix(col,vec3(pow(lm,1.6)*1.2),bk);\n'+
' o=vec4(col,1.);}';

function prog(fs){var p=gl.createProgram();[[gl.VERTEX_SHADER,VS],[gl.FRAGMENT_SHADER,fs]].forEach(function(q){var x=gl.createShader(q[0]);gl.shaderSource(x,q[1]);gl.compileShader(x);gl.attachShader(p,x);});gl.bindAttribLocation(p,0,'p');gl.linkProgram(p);return PG(p);}
var pInit,pSim,pStir,pDraw,pPat,pCopy,pAdv,pMac,pWave,pHgt,pHbl;
try{pPat=prog(FS_PAT);pCopy=prog(FS_PCOPY);pAdv=prog(FS_ADV);pMac=prog(FS_MAC);pWave=prog(FS_WAVE);pHgt=prog(FS_HGT);pHbl=prog(FS_HBL);pInit=prog(FS_INIT);pSim=prog(FS_SIM);pStir=prog(FS_STIR);pDraw=prog(FS_DRAW);}catch(err){console.error(err);showHint('この端末では表示できないみたい',1e9);return;}
var vao=gl.createVertexArray();gl.bindVertexArray(vao);var vb=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,vb);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),gl.STATIC_DRAW);
gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0);

// ---------- カメラ(斜め上から見下ろす) ----------
var CAMH=1.6,PITCH=58*Math.PI/180,TANH=Math.tan(24*Math.PI/180);
var CF=[0,-Math.sin(PITCH),Math.cos(PITCH)],CU=[0,Math.cos(PITCH),Math.sin(PITCH)],CR=[1,0,0];
function ray(sx,sy){var a=innerWidth/innerHeight,d=[0,0,0];for(var i=0;i<3;i++)d[i]=CF[i]+sy*TANH*CU[i]+sx*TANH*a*CR[i];return d;}
function hitPlane(sx,sy){var d=ray(sx,sy);if(d[1]>-.02)d[1]=-.02;var t=CAMH/-d[1];return [d[0]*t,d[2]*t];}   // 画面(-1..1)→水面の(x,z)

// ---------- 格子(水面) ----------
var SW=0,SH=0,tex=[],fbo=[],cur=0,GB=[0,0,1,1];   // GB = 格子が覆う水面の範囲(xmin,zmin,幅,奥行き)
function mkTex(w,h,lo,hi){var t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);var ft=(hi&&HI&&!LINF)?gl.NEAREST:gl.LINEAR;
  if(lo)gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,w,h,0,gl.RGBA,gl.UNSIGNED_BYTE,null);else if(hi&&HI)gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA32F,w,h,0,gl.RGBA,gl.FLOAT,null);
  else gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA16F,w,h,0,gl.RGBA,gl.HALF_FLOAT,null);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,ft);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,ft);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
  var f=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,f);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,t,0);return [t,f];}
var seed=Math.random()*100,pf=[],pc=0,PFW=0,PFH=0,wt=[],wc=0,ht=[],pat=null,PW=0,PH=0;
function bakePattern(){
  gl.bindFramebuffer(gl.FRAMEBUFFER,pat[1]);gl.viewport(0,0,PW,PH);gl.useProgram(pPat.p);
  gl.uniform2f(pPat.u.asp,GB[2]*.75,GB[3]*.75);gl.uniform1f(pPat.u.seed,seed);gl.drawArrays(gl.TRIANGLE_STRIP,0,4);
  gl.bindTexture(gl.TEXTURE_2D,pat[0]);gl.generateMipmap(gl.TEXTURE_2D);}
function bind(u,unit,t){gl.activeTexture(gl.TEXTURE0+unit);gl.bindTexture(gl.TEXTURE_2D,t);gl.uniform1i(u,unit);}
function copyPattern(){gl.bindFramebuffer(gl.FRAMEBUFFER,pf[pc][1]);gl.viewport(0,0,PFW,PFH);gl.useProgram(pCopy.p);bind(pCopy.u.PT,0,pat[0]);gl.drawArrays(gl.TRIANGLE_STRIP,0,4);}
function clearWave(){for(var k=0;k<2;k++){gl.bindFramebuffer(gl.FRAMEBUFFER,wt[k][1]);gl.viewport(0,0,SW,SH);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT);}}
function pour(){   // 水面を静めて、油を注ぎ直す
  gl.bindFramebuffer(gl.FRAMEBUFFER,fbo[cur]);gl.viewport(0,0,SW,SH);gl.useProgram(pInit.p);gl.drawArrays(gl.TRIANGLE_STRIP,0,4);
  bakePattern();copyPattern();clearWave();}
function setupGrid(){
  // 見えている水面(画面の四隅から水面へ下ろした範囲)を、少し広めに覆う
  var c=[hitPlane(-1,-1),hitPlane(1,-1),hitPlane(-1,1),hitPlane(1,1)];
  var x0=Math.min(c[0][0],c[2][0]),x1=Math.max(c[1][0],c[3][0]),z0=Math.min(c[0][1],c[1][1]),z1=Math.max(c[2][1],c[3][1]);
  var mx=(x1-x0)*.08,mz=(z1-z0)*.08;x0-=mx;x1+=mx;z0-=mz;z1+=mz;
  var cell=Math.sqrt((x1-x0)*(z1-z0)/125000);
  var nw=Math.round((x1-x0)/cell),nh=Math.round((z1-z0)/cell);
  if(nw===SW&&nh===SH)return;
  SW=nw;SH=nh;GB=[x0,z0,x1-x0,z1-z0];
  tex=[];fbo=[];wt=[];pf=[];ht=[mkTex(SW,SH),mkTex(SW,SH)];for(var i=0;i<2;i++){var a=mkTex(SW,SH);tex.push(a[0]);fbo.push(a[1]);wt.push(mkTex(SW,SH));}cur=0;wc=0;
  PFW=Math.round(SW*1.6);PFH=Math.round(SH*1.6);for(i=0;i<3;i++)pf.push(mkTex(PFW,PFH,false,true));pc=0;
  var sc=1600/Math.max(SW,SH);PW=Math.round(SW*sc);PH=Math.round(SH*sc);pat=mkTex(PW,PH);
  gl.bindTexture(gl.TEXTURE_2D,pat[0]);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.MIRRORED_REPEAT);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.MIRRORED_REPEAT);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);pour();}
function toCell(x,z){return [(x-GB[0])/GB[2]*SW,(z-GB[1])/GB[3]*SH];}

// ---------- 画面 ----------
var qscale=1,W=0,H=0;
function resize(){var dpr=Math.min(devicePixelRatio||1,2)*qscale;W=Math.round(innerWidth*dpr);H=Math.round(innerHeight*dpr);cv.width=W;cv.height=H;setupGrid();}
var needRes=true;addEventListener('resize',function(){needRes=true;});

// ---------- 滴 ----------
// 滴は上から落ちてきて(約0.55秒)、着水した瞬間に石けんが広がり始め、波紋としぶきが立つ
var AMP=+Q.get('amp')||1.5;
var inj=[],imps=[],falls=[],spl={x:0,z:0,age:9,R:0};
var FALLT=.55,DROPR=.046;
function land(f){
  if(f.clock)startHue(f);
  if(f.mode!==undefined)modeC={a:modeC.b,b:f.mode,x:f.x,z:f.z,age:0};
  else if(!f.clock){blooms.push({x:f.x,z:f.z,age:0});if(blooms.length>6)blooms.shift();}
  var big=f.size>=.6,k,cs=Math.max(1,GB[2]/SW/.0051);   // cs=横画面は格子が粗いので、波の太さと高さをそろえる
  // 重い液体の着水: 沈む→持ち上がる→もう一度ゆるく沈む。太い波が2〜3本だけ外へ渡る
  for(k=0;k<3;k++)imps.push({x:f.x,z:f.z,t:k*.42,r:(big?13:10)/Math.sqrt(cs),a:(k%2?-1:1)*(big?AMP:AMP*.8)*[1,.85,.4][k]*Math.pow(cs,1.4)});
  spl={x:f.x,z:f.z,age:0,R:DROPR*(big?1:.7)};}
function release(x,z,size,key){falls.push({x:x,z:z,size:size,t:0,clock:key!==undefined,key:key});}
function rnd(k){var x=Math.sin(k*91.7+12.3)*43758.5453;return x-Math.floor(x);}
function minuteDrop(key){   // 毎分の1滴: 落ちる位置は分ごとに決まる(画面の真ん中あたり)
  var p=hitPlane((rnd(key)-.5)*.5,(rnd(key+.37)-.5)*.4-.05);release(p[0],p[1],1,key*6);}

// ---------- 時間 ----------
var tBase=Date.now(),pBase=performance.now();
function periodKey(){return Math.floor((FAST?(performance.now()-pBase):Date.now()+FALLT*1000)/PERIOD);}   // 00秒ちょうどに着水するよう、少し前に手を離す
var lastKey=null,lastTick=null;
var EVAP=.05;   // 石けんが消える速さ(一定の分+濃さに比例する分)。毎分の1滴の穴が次の00秒の少し前に閉じるように合わせた

// ---------- 指 ----------
var ptr=null,stirQ=[];
function evW(e){return hitPlane(e.clientX/innerWidth*2-1,1-e.clientY/innerHeight*2);}
cv.addEventListener('pointerdown',function(e){if(window.APKit&&APKit.isUI&&APKit.isUI(e.clientX,e.clientY))return;
  var w=evW(e),g=toCell(w[0],w[1]);ptr={id:e.pointerId,x:g[0],y:g[1],t:performance.now(),sx:e.clientX,sy:e.clientY,moved:0};});
cv.addEventListener('pointermove',function(e){if(!ptr||e.pointerId!==ptr.id)return;var w=evW(e),g=toCell(w[0],w[1]);
  var now=performance.now(),dtp=Math.max(.008,(now-ptr.t)/1000);
  var vx=(g[0]-ptr.x)/dtp,vy=(g[1]-ptr.y)/dtp,s=Math.hypot(vx,vy);if(s>160){vx*=160/s;vy*=160/s;}
  ptr.moved+=Math.hypot(e.clientX-ptr.sx,e.clientY-ptr.sy);ptr.sx=e.clientX;ptr.sy=e.clientY;
  if(ptr.moved>10){stirQ.push({x:g[0],y:g[1],vx:vx,vy:vy});if(imps.length<60)imps.push({x:w[0],z:w[1],t:0,r:7,a:Math.min(.16,s*.0016)});}
  ptr.x=g[0];ptr.y=g[1];ptr.t=now;});
function up(e){if(!ptr||e.pointerId!==ptr.id)return;
  if(ptr.moved<=10){var w=evW(e);release(w[0],w[1],.4);}
  ptr=null;}
cv.addEventListener('pointerup',up);cv.addEventListener('pointercancel',function(){ptr=null;});

// ---------- 1ステップ ----------
var simTime=Math.random()*500;
function step(dt){
  for(var i=0;i<stirQ.length;i++){var s=stirQ[i];
    gl.bindFramebuffer(gl.FRAMEBUFFER,fbo[1-cur]);gl.viewport(0,0,SW,SH);gl.useProgram(pStir.p);
    gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,tex[cur]);gl.uniform1i(pStir.u.S,0);
    gl.uniform2f(pStir.u.res,SW,SH);gl.uniform4f(pStir.u.st,s.x,s.y,s.vx,s.vy);gl.uniform1f(pStir.u.rad,7);
    gl.drawArrays(gl.TRIANGLE_STRIP,0,4);cur=1-cur;}
  stirQ.length=0;
  var a=new Float32Array(24),n=0;
  for(i=0;i<inj.length&&n<6;i++){var d=inj[i];a[n*4]=d.x;a[n*4+1]=d.y;a[n*4+2]=d.r;a[n*4+3]=d.rate;n++;}
  gl.bindFramebuffer(gl.FRAMEBUFFER,fbo[1-cur]);gl.viewport(0,0,SW,SH);gl.useProgram(pSim.p);
  gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,tex[cur]);gl.uniform1i(pSim.u.S,0);
  gl.uniform2f(pSim.u.res,SW,SH);gl.uniform1f(pSim.u.dt,dt);gl.uniform1f(pSim.u.time,simTime);gl.uniform1f(pSim.u.evap,EVAP);
  gl.uniform4fv(pSim.u.inj,a);gl.uniform1i(pSim.u.ninj,n);
  gl.drawArrays(gl.TRIANGLE_STRIP,0,4);cur=1-cur;
  // 水面の波を進める(しぶきの粒が落ちた所などの、たまっている衝撃もここで加える)
  var ia=new Float32Array(40),ni=0;
  for(i=imps.length-1;i>=0;i--){var m=imps[i];m.t-=dt;if(m.t<=0&&ni<10){var c=toCell(m.x,m.z);ia[ni*4]=c[0];ia[ni*4+1]=c[1];ia[ni*4+2]=m.r;ia[ni*4+3]=m.a;ni++;imps.splice(i,1);}}
  gl.bindFramebuffer(gl.FRAMEBUFFER,wt[1-wc][1]);gl.viewport(0,0,SW,SH);gl.useProgram(pWave.p);
  bind(pWave.u.W,0,wt[wc][0]);bind(pWave.u.S,1,tex[cur]);bind(pWave.u.P,2,pf[pc][0]);gl.uniform2f(pWave.u.res,SW,SH);gl.uniform1f(pWave.u.dt,dt);gl.uniform1f(pWave.u.time,simTime%600.);gl.uniform1f(pWave.u.swell,swellY);gl.uniform4fv(pWave.u.imp,ia);gl.uniform1i(pWave.u.nimp,ni);
  gl.drawArrays(gl.TRIANGLE_STRIP,0,4);wc=1-wc;gl.activeTexture(gl.TEXTURE0);
  for(i=inj.length-1;i>=0;i--){inj[i].t-=dt;if(inj[i].t<=0)inj.splice(i,1);}
  simTime+=dt;}
// ---------- 時刻の色 ----------
var HOUR=Q.get('hour')==='1',swellY=-99,SPREAD=FAST?2.4:9.4;
var PAL=[null,   // 0=虹(光の計算そのまま)
  [[.16,.08,.52],[.62,.12,.62],[1,.20,.42],[1,.46,.22],[1,.78,.34],[.96,.42,.52]],     // 夕焼け: 藍→紫→紅→橙→金
  [[.02,.10,.42],[.03,.32,.78],[.04,.68,.82],[.36,.96,.80],[.72,.96,1],[.26,.30,.86]],  // 深海: 紺→青→碧→泡の白
  [[.03,.20,.36],[.05,.78,.52],[.52,1,.62],[.20,.72,.94],[.52,.30,.96],[.92,.40,.86]],  // オーロラ: 夜空→翠→すみれ
  [[.90,.10,.46],[1,.46,.66],[1,.84,.62],[.60,.82,.36],[.44,.36,.90],[.80,.26,.82]],    // 花園: 牡丹→桜→若葉→藤
  [[.98,.40,.66],[1,.60,.40],[1,.88,.50],[.42,.94,.76],[.40,.68,1],[.70,.48,1]],      // オパール: 桜→杏→淡金→薄荷→空→すみれ
  [[.62,.02,.18],[.94,.10,.38],[1,.66,.14],[.02,.60,.38],[.04,.30,.80],[.36,.06,.62]]]; // 宝石: ルビー→金→翠玉→青玉→紫水晶
var WHITE=[[1,1,1],[.94,.94,.94],[.88,.88,.88],[1,1,1],[.96,.96,.96],[.90,.90,.90]];   // 純白: 色味なし、濃淡だけ
var BLACK=[[.30,.30,.30],[.22,.22,.22],[.68,.68,.68],[.26,.26,.26],[.48,.48,.48],[.20,.20,.20]]; // 漆黒: 色味なし、縁だけ光る
PAL.push(WHITE,BLACK);
var MODES=['','white','black'],mode=Math.max(0,MODES.indexOf(Q.get('mode')||'')),modeC={a:mode,b:mode,x:0,z:1,age:99};
function nextMode(){var p=hitPlane(0,0);release(p[0],p[1],1);falls[falls.length-1].mode=(mode=(mode+1)%3);}
var PSET=[[1,2],[5,3],[4,6]];
var PALFIX=Q.get('pal');
function palAt(k){if(PALFIX!==null)return Math.max(0,Math.min(6,PALFIX|0));var t=Math.floor((((k%18)+18)%18)/2),q=t%3;return q?PSET[Math.floor(t/3)][q-1]:0;}   // k=10秒ごとの番号。20秒ごとに配色が替わる
// 明るい所で白く濁らないよう、色を濃くしてから渡す
function flat(i){var a=[];(PAL[i]||PAL[1]).forEach(function(c){a.push(Math.pow(c[0],2),Math.pow(c[1],2),Math.pow(c[2],2));});return new Float32Array(a);}
var hueC={pa:0,pb:0,pn:1,a:0,b:0,x:0,z:0,age:1e3};   // a=前の分の色 b=今の分の色(虹1周を1とする)
function tickKey(){return Math.floor((FAST?(performance.now()-pBase):Date.now()+FALLT*1000)/(PERIOD/6));}
function clockHue(k){return ((k%6)+6)%6/6;}
function startHue(f){var d=new Date(),k=f.key,min=k%6===0,big=min&&(HOUR||(d.getMinutes()===0&&d.getSeconds()<30)),b=clockHue(k);
  hueC={pa:hueC.pb,pb:palAt(k),pn:palAt(k+2),a:b-1/6-(big?2:min?1:0),b:b,x:f.x,z:f.z,age:0,big:min};
  if(big)swellY=-30;}
function stepHue(dt){
  if(swellY>-90){swellY+=dt*35.4;if(swellY>SH+40)swellY=-99;}
  hueC.age+=dt;modeC.age+=dt;for(var i=blooms.length-1;i>=0;i--){blooms[i].age+=dt;if(blooms[i].age>BLIFE)blooms.splice(i,1);}}
var blooms=[],BLIFE=11;   // 小さな一滴が咲かせる色
function bloomData(){var a=new Float32Array(24),u=SW/GB[2];for(var i=0;i<6;i++){var b=blooms[i];if(!b){a[i*4+2]=1;continue;}var c=toCell(b.x,b.z),t=b.age,k=t/BLIFE;
  a[i*4]=c[0];a[i*4+1]=c[1];a[i*4+2]=u*(.06+.42*(1-Math.exp(-t*.55)));a[i*4+3]=.45*(1-Math.exp(-t*2))*(1-k)*(1-k)*(1+2*k);}return a;}
function front(){   // 広がりの半径と、色の境目の幅(とても広くとって、いつ変わったか分からないくらいに)
  var D=Math.hypot(SW,SH),w=D*(hueC.big?.55:.36),c=toCell(hueC.x,hueC.z),t=Math.min(1,hueC.age/SPREAD);
  return [c[0],c[1],-w*1.07+t*(D+w*3.14),w];}
function bakeHeight(){
  gl.viewport(0,0,SW,SH);
  gl.bindFramebuffer(gl.FRAMEBUFFER,ht[0][1]);gl.useProgram(pHgt.p);bind(pHgt.u.P,0,pf[pc][0]);bind(pHgt.u.W,1,wt[wc][0]);var fr=front();gl.uniform2f(pHgt.u.res,SW,SH);gl.uniform4f(pHgt.u.fr,fr[0],fr[1],fr[2],fr[3]);gl.uniform4fv(pHgt.u.bl,bloomData());gl.drawArrays(gl.TRIANGLE_STRIP,0,4);
  gl.useProgram(pHbl.p);
  gl.bindFramebuffer(gl.FRAMEBUFFER,ht[1][1]);bind(pHbl.u.H,0,ht[0][0]);gl.uniform2f(pHbl.u.dir,1/SW,0);gl.drawArrays(gl.TRIANGLE_STRIP,0,4);
  gl.bindFramebuffer(gl.FRAMEBUFFER,ht[0][1]);bind(pHbl.u.H,0,ht[1][0]);gl.uniform2f(pHbl.u.dir,0,1/SH);gl.drawArrays(gl.TRIANGLE_STRIP,0,4);}
function draw(){
  bakeHeight();
  gl.bindFramebuffer(gl.FRAMEBUFFER,OUT);gl.viewport(0,0,W,H);gl.useProgram(pDraw.p);
  gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,tex[cur]);gl.uniform1i(pDraw.u.S,0);
  bind(pDraw.u.PF,1,pf[pc][0]);bind(pDraw.u.W,2,ht[0][0]);gl.activeTexture(gl.TEXTURE0);gl.uniform2f(pDraw.u.wres,SW,SH);gl.uniform2f(pDraw.u.pres,PFW,PFH);
  gl.uniform2f(pDraw.u.scr,innerWidth,innerHeight);gl.uniform4f(pDraw.u.gbox,GB[0],GB[1],GB[2],GB[3]);
  gl.uniform3f(pDraw.u.cam,0,CAMH,0);gl.uniform3fv(pDraw.u.cf,CF);gl.uniform3fv(pDraw.u.cu,CU);gl.uniform3fv(pDraw.u.cr,CR);gl.uniform1f(pDraw.u.tanH,TANH);gl.uniform1f(pDraw.u.time,simTime);gl.uniform2f(pDraw.u.hue,hueC.a,hueC.b);gl.uniform3fv(pDraw.u.pw,flat(7));gl.uniform3fv(pDraw.u.pk,flat(8));gl.uniform2f(pDraw.u.md,modeC.a,modeC.b);gl.uniform3f(pDraw.u.mf,modeC.x,modeC.z,-.4+Math.min(modeC.age,20)*Math.max(.55,GB[2]*.22));gl.uniform3fv(pDraw.u.pa,flat(hueC.pa));gl.uniform3fv(pDraw.u.pb,flat(hueC.pb));gl.uniform3fv(pDraw.u.pn,flat(hueC.pn));gl.uniform3f(pDraw.u.pr3,hueC.pa?0:1,hueC.pb?0:1,hueC.pn?0:1);
  var f=falls.length?falls[0]:null;   // 落ちている最中の滴(いちばん古いもの)
  if(f){var k=f.t/FALLT;gl.uniform4f(pDraw.u.fall,f.x,1.25*(1-k*k)+DROPR,f.z,DROPR*(f.size>=.6?1:.7));}else gl.uniform4f(pDraw.u.fall,0,0,0,0);
  gl.uniform4f(pDraw.u.spl,spl.x,spl.z,spl.age,spl.R);
  gl.drawArrays(gl.TRIANGLE_STRIP,0,4);}

function advectPattern(dt){
  var o1=(pc+1)%3,o2=(pc+2)%3;
  gl.bindFramebuffer(gl.FRAMEBUFFER,pf[o1][1]);gl.viewport(0,0,PFW,PFH);gl.useProgram(pAdv.p);
  bind(pAdv.u.S,0,tex[cur]);bind(pAdv.u.P,1,pf[pc][0]);bind(pAdv.u.PT,2,pat[0]);gl.uniform2f(pAdv.u.res,SW,SH);gl.uniform1f(pAdv.u.dt,dt);
  var ia=new Float32Array(24),n=0;for(var i=0;i<inj.length&&n<6;i++){ia[n*4]=inj[i].x;ia[n*4+1]=inj[i].y;ia[n*4+2]=inj[i].r;ia[n*4+3]=1;n++;}gl.uniform4fv(pAdv.u.inj,ia);gl.uniform1i(pAdv.u.ninj,n);gl.drawArrays(gl.TRIANGLE_STRIP,0,4);
  gl.bindFramebuffer(gl.FRAMEBUFFER,pf[o2][1]);gl.useProgram(pMac.p);
  bind(pMac.u.S,0,tex[cur]);bind(pMac.u.P,1,pf[pc][0]);bind(pMac.u.PH,2,pf[o1][0]);bind(pMac.u.PT,3,pat[0]);gl.uniform2f(pMac.u.res,SW,SH);gl.uniform2f(pMac.u.pres,PFW,PFH);gl.uniform1f(pMac.u.dt,dt);gl.drawArrays(gl.TRIANGLE_STRIP,0,4);
  pc=o2;gl.activeTexture(gl.TEXTURE0);}
// 毎分の1滴を確かめて、物理を進める
function advance(dt){
  var k=periodKey();if(k!==lastKey&&!(window.__sheen&&__sheen.manual)){lastKey=k;minuteDrop(k);}
  var tk=Math.floor((FAST?(performance.now()-pBase):Date.now()+FALLT*1000)/(PERIOD/6));   // 10秒ごとに小さな一滴(毎分00秒は大滴)
  if(lastTick===null)lastTick=tk;
  if(tk!==lastTick&&!(window.__sheen&&__sheen.manual)){lastTick=tk;if(tk%6){var tp=hitPlane((rnd(tk*.731)-.5)*1.3,(rnd(tk*.377+.2)-.5)*1.3);release(tp[0],tp[1],.4,tk);}}
  var sdt=dt*TS;
  for(var i=falls.length-1;i>=0;i--){falls[i].t+=sdt;if(falls[i].t>=FALLT){land(falls[i]);falls.splice(i,1);}}
  var nsub=Math.max(2,Math.ceil(sdt/.012));
  for(i=0;i<nsub;i++)step(sdt/nsub);
  advectPattern(sdt);stepHue(dt);
  spl.age+=sdt;}

return {start:function(){gl.bindVertexArray(vao);resize();needRes=false;hueC.a=hueC.b=clockHue(tickKey());hueC.pa=hueC.pb=palAt(tickKey());hueC.pn=palAt(tickKey()+2);lastKey=periodKey();minuteDrop(lastKey);},
 step:function(dt){gl.bindVertexArray(vao);advance(dt);draw();}};
}
function bloom(gl,OUT,PG,innerWidth,innerHeight,devicePixelRatio,LITE){const document=DOC(gl),window={},location=LOC,addEventListener=no,WIDE=innerWidth/innerHeight>3;

var Q=new URLSearchParams(location.search);
var FAST=Q.get('fast')==='1'?3:1,FIXS=Q.has('s')?+Q.get('s'):null;
var cv=document.getElementById('c'),hint=document.getElementById('hint');
function showHint(s,ms){hint.innerHTML=s;hint.classList.add('on');setTimeout(function(){hint.classList.remove('on');},ms);}
var gl=cv.getContext('webgl2',{antialias:false,alpha:false,preserveDrawingBuffer:true});
if(!gl){showHint('この端末では表示できないみたい(WebGL2が必要)',1e9);return;}
var HALF=!!(gl.getExtension('EXT_color_buffer_float')||gl.getExtension('EXT_color_buffer_half_float'));

var N=104,SU=52,SV=14,NP=90000,NL=16,NQ=16000,NC=24;

// ---------- 形(花びらの網目と光の粒で共通) ----------
// 花の設計図 T: [しべの数, 1周の枚数(0=黄金角), 立ち角(内,外)] [反り(内,外), 長さ(内,外)] [幅, 幅の山の位置, 先の丸み, くぼみ] [しべの広がり, しべの反り, しべの長さ, 先の切れ込み]  X: [つながり(朝顔), ひらひら, 明るさ, 八重のずれ]
var GEO=[
'#version 300 es','precision highp float;precision highp int;',
'uniform mat4 VP,TA,TB;uniform vec4 XA,XB;uniform float tt,M,FS,Bo,Sc;uniform mat3 HR;uniform vec3 HP;',
'const float N='+N+'.,PI=3.14159265;',
'float h1(float n){return fract(sin(n*12.9898+4.137)*43758.5453);}',
'struct Pt{vec4 a,b,c;float r;};',   // a: 向き,立ち角,反り,長さ  b: 幅,山,丸み,くぼみ  c: しべ度,切れ込み,つながりの半角,ひらひら
'Pt par(mat4 T,vec4 X,float i){Pt o;float ns=T[0].x,p=T[0].y;',
' if(i<ns){float r=(i+.5)/ns;o.r=r;o.a=vec4(i*2.3999632,T[3].x*mix(.12,1.,sqrt(r)),T[3].y*(.85+.3*h1(i+5.)),T[3].z*(.86+.22*h1(i)));o.b=vec4(.010,1.,1.,0.);o.c=vec4(1.,0.,0.,0.);}',
' else{float j=i-ns,r=(j+.5)/(N-ns);o.r=r;float ly=p>0.?floor(j/p):0.;',
'  o.a=vec4(p>0.?(mod(j,p)+X.w*mod(ly,2.))*2.*PI/p+(h1(ly)-.5)*.035*(1.-X.x):j*2.3999632,mix(T[0].z,T[0].w,pow(r,.85))+(h1(i*1.7)-.5)*(p>0.?.03:.10),mix(T[1].x,T[1].y,r),mix(T[1].z,T[1].w,pow(r,.7))*(p>0.?.98+.04*h1(ly+2.):.94+.12*h1(i+2.)));',
'  o.b=T[2]*vec4(p>0.?.97+.05*h1(ly):.9+.2*h1(i+8.),1.,1.,1.);o.c=vec4(0.,T[3].w,X.x*(p>0.?PI/p*1.04:0.),X.y);}return o;}',
// 変わる順番は中心から外へ。1枚ずつ少しずれる
'float mo(float i){float d=.78*i/N+.22*h1(i+31.);return smoothstep(0.,1.,clamp(M*2.-d,0.,1.));}',
'float sq(float i){return clamp(Sc*2.1-1.1*h1(i*1.3+2.),0.,1.);}',   // 散る順番は1枚ずつばらばら
'vec3 fall(float i){float q=sq(i),a=h1(i+12.)*6.283;return FS*q*vec3(cos(a)*.75+.22*sin(q*7.+i),.35-2.2*q,sin(a)*.75+.18*cos(q*6.+i));}',
'Pt now(float i,float e){Pt A=par(TA,XA,i),B=par(TB,XB,i);float d=B.a.x-A.a.x;d-=2.*PI*floor(d/(2.*PI)+.5);B.a.x=A.a.x+d;Pt o;o.a=mix(A.a,B.a,e);o.b=mix(A.b,B.b,e);o.c=mix(A.c,B.c,e);o.r=mix(A.r,B.r,e);',
' float f=4.*e*(1.-e);o.b.x*=1.-.80*f;o.c.z*=1.-.85*f;o.a.x+=.5*f;o.a.w*=1.+.10*f;o.a.y*=1.+.03*sin(tt*.5+i*.11);',
' float b=smoothstep(0.,1.,Bo*1.5-.5*(1.-o.r));o.a.y*=mix(.10,1.,b);o.a.z=mix(-.30,o.a.z,b);o.a.w*=mix(.26,1.,b);o.b.x*=mix(.55,1.,b);',   // つぼみ: 外側の花びらからひらく
' float q=sq(i);o.a.x+=q*(h1(i+4.)-.5)*1.6;o.a.y+=q*.9*(h1(i+6.)-.2);return o;}',
'vec3 pos(Pt P,float i,float u,float v){float len=P.a.w*FS;u*=1.-P.c.y*(1.-P.c.x)*exp(-v*v*14.)*pow(u,5.);float t0=P.a.y,k=P.a.z;k=abs(k)<.02?.02:k;float th=t0+k*u;',
' float R=len*(cos(t0)-cos(th))/k,Z=len*(sin(th)-sin(t0))/k;',
' float pf=pow(max(sin(PI*pow(clamp(u,0.,1.),P.b.y)),0.),P.b.z);float st=P.c.x;float w=len*P.b.x*mix(pf,1.,st)+.017*FS*exp(-pow((u-.95)/.03,2.))*st*st*st;',
' vec2 n=vec2(-cos(th),sin(th));float c0=P.b.w*v*v*w+P.c.w*len*.10*u*u*sin(v*7.+i*2.1+tt*.55)*smoothstep(.1,1.,abs(v)+.25);R+=n.x*c0;Z+=n.y*c0;',
' float fl=u*u*.035*FS;R+=fl*sin(tt*.9+i*1.3);Z+=fl*sin(tt*.7+i*2.1);float jn=smoothstep(0.,.35,P.c.z),tg=v*w*(1.-jn)+fl*sin(tt*.6+i*.7);',
' float az=P.a.x+tt*.05+P.c.z*v,c=cos(az),s=sin(az);return HP+HR*vec3(c*R-s*tg,Z,s*R+c*tg)+fall(i);}'
].join('\n')+'\n';
// 色: 花ごとに 根元→中ほど→先 の3色と、ふちの色。花びらの上を色がゆっくり流れ、隣り合う花びらでも少しずつ違う
var COL=['uniform mat4 KA,KB;',
'vec3 pal(mat4 K,float x){x=clamp(x,0.,1.);return x<.5?mix(K[0].rgb,K[1].rgb,smoothstep(0.,.5,x)):mix(K[1].rgb,K[2].rgb,smoothstep(.5,1.,x));}',
'float pax(float id,float r,float u,float t){return u*.86+(r-.5)*.34+.07*sin(id*2.4)+.13*sin(t*.42-u*3.2+r*5.);}'].join('\n')+'\n';

var VS_M=GEO+[
'in vec2 a;out vec2 uv;out vec3 wp;out vec4 g;flat out float id;out float fd;',   // g: 進み具合, しべ度, 重なり順, 幅
'void main(){id=float(gl_InstanceID);uv=a;float e=mo(id);Pt P=now(id,e);wp=pos(P,id,a.x,a.y);fd=(1.-smoothstep(.35,1.,sq(id)))*(1.+1.2*sq(id)*(1.-sq(id)))*mix(.16,1.,Bo);g=vec4(e,P.c.x,P.r,P.b.x+P.c.z*.5);gl_Position=VP*vec4(wp,1.);}'].join('\n');
var FS_M=['#version 300 es','precision highp float;precision highp int;',
'in vec2 uv;in vec3 wp;in vec4 g;flat in float id;in float fd;out vec4 o;uniform vec3 cam;uniform float tt,wv,flash;uniform vec4 XA,XB;',
COL,
'float h2(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}',
'float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+1.),f.x),f.y);}',
'void main(){float u=uv.x,v=uv.y,e=g.x;vec3 nr=cross(dFdx(wp),dFdy(wp));nr/=length(nr)+1e-12;float nv=abs(dot(nr,normalize(cam-wp)));',
' float n=0.,am=.5,fq=5.;for(int k=0;k<3;k++){n+=am*vn(vec2(v*fq+id*7.3,u*fq*.33-tt*.10*(1.+float(k))));fq*=2.6;am*=.58;}n/=.89;',
' float s=pow(n,5.)*7.5,ed=pow(abs(v),14.)*(1.+2.5*smoothstep(.22,.45,g.w))*(1.-.80*mix(XA.x,XB.x,e)),av=1.-smoothstep(.93,1.,abs(v));',
' float tip=1.-smoothstep(.70,1.03,u+(n-.5)*.55-.06*mix(XA.x,XB.x,e)),base=smoothstep(0.,.10,u);',
' float fy=4.*e*(1.-e);float k=(.018+s*.60+ed*.80+.25*fy)*av*tip*base/(.35+nv)*mix(.05,.24,g.z)*min(1.6,sqrt(.16/max(g.w,.03)))*mix(XA.z,XB.z,e);',
' float x=pax(id,g.z,u,tt)+.16*(n-.5);vec3 col=mix(pal(KA,x),pal(KB,x),e),rim=mix(KA[3].rgb,KB[3].rgb,e);',
' col=mix(col,rim,clamp(ed*.8+.30*smoothstep(.55,1.,abs(v))*(1.-mix(XA.x,XB.x,e))+.35*(1.-nv)*(1.-nv),0.,.9));col=mix(col,vec3(1.),.10*clamp(s-1.,0.,1.))*k;',
' vec3 sc=mix(vec3(KA[0].w,KA[1].w,KA[2].w),vec3(KB[0].w,KB[1].w,KB[2].w),e);float an=smoothstep(.88,.94,u);vec3 st=mix(sc,vec3(1.),.10)*(1.-v*v)*(.16*smoothstep(0.,.3,u)+an*.9*g.y*g.y*g.y);',
' col=mix(col,st,g.y);float wave=exp(-pow((u-wv*.42+.1)*5.,2.))*exp(-wv*.25);',
' o=vec4(col*fd*(1.+1.5*wave+flash*1.1),1.);}'].join('\n');

// ---------- 茎と葉 ----------
// 葉の設計図 L: [枚数, 付く高さ(下,上), 長さ] [幅, 幅の山の位置, 先の丸み, 立ち角] [垂れ, 中折れ, 切れ込み, 葉柄の割合] [切れ込みの数, 向きの間隔, -, -]  G: 茎の色, 葉の色, 葉のふちの色
var GEO2=[
'#version 300 es','precision highp float;precision highp int;',
'uniform mat4 VP,LA,LB,GA,GB;uniform vec3 HP,BP,S1,S2,cam;uniform float tt,M,LS,Gs,Fr;uniform vec2 CP;const float PI=3.14159265;',
'float h1(float n){return fract(sin(n*12.9898+4.137)*43758.5453);}',
'vec3 stemP(float s){float q=1.-s;return q*q*q*BP+3.*q*q*s*S1+3.*q*s*s*S2+s*s*s*HP;}',
'float fr(float s){return 1.-smoothstep(Fr-.16,Fr,s);}',
'float lfs(float i,mat4 L){return mix(L[0].y,L[0].z,fract(i*.618+.13)*.35+.65*clamp(i/max(max(L[0].x,1.)-1.,1.),0.,1.));}',
'float lg(float i,mat4 L){return smoothstep(0.,1.,clamp((Gs*1.3-lfs(i,L))/.34,0.,1.));}',
'float me(float i){float d=.5+.5*h1(i+3.);return smoothstep(0.,1.,clamp(M*2.-d,0.,1.));}',
'vec3 leafP(float i,float u,float v,float e){mat4 L=LA*(1.-e)+LB*e;float f=4.*e*(1.-e);float on=mix(clamp(LA[0].x-i,0.,1.),clamp(LB[0].x-i,0.,1.),e);',
' float s=lfs(i,L),gr=lg(i,L),len=L[0].w*1.22*LS*on*mix(.25,1.,gr)*step(.001,gr)*(.82+.36*h1(i+7.))*mix(1.,.72,s);',
' float az=i*L[3].y+.6+.12*sin(tt*.3+i),t0=L[1].w*mix(.15,1.,gr)+.10*sin(tt*.5+i*1.9)+.15*(h1(i+1.)-.5),k=L[2].x;k=abs(k)<.02?.02:k;float th=t0+k*u;',
' float R=len*(cos(t0)-cos(th))/k,Z=len*(sin(th)-sin(t0))/k,pe=L[2].w,q=clamp((u-pe)/(1.-pe),0.,1.);',
' float w=len*L[1].x*(1.-.7*f)*mix(.15,1.,gr)*pow(max(sin(PI*pow(q,L[1].y)),0.),L[1].z)*(1.-L[2].z*(.5+.5*cos(q*L[3].x*2.*PI)))+.006;',
' vec2 nn=vec2(-cos(th),sin(th));float fo=L[2].y*abs(v)*w+.03*len*sin(u*9.+i+tt*.6)*v*v*u;R+=nn.x*fo;Z+=nn.y*fo;',
' float c=cos(az),o=sin(az),tg=v*w;return stemP(s)+vec3(c*R-o*tg,Z,o*R+c*tg);}'
].join('\n')+'\n';
var VS_L=GEO2+[
'in vec2 a;out vec2 uv;out vec3 wp;flat out float id;out vec2 g;out float fd;',
'void main(){id=float(gl_InstanceID);uv=a;float u=a.x,v=a.y;',
' if(gl_InstanceID=='+NL+'){vec3 tp=stemP(Gs),td=tp-stemP(Gs-.03);float ln=length(td)/.03,cl=CP.x*LS;td=normalize(td);',
// 茎の先は丸い「がく」。網目の上3割をここに使い、花びらの付け根を包んで、花の色へ溶ける
'  float cu=clamp((u-.7)/.3,0.,1.),x=cu*2.-1.,z=min(u/.7,1.)*max(Gs-cl/ln,0.);vec3 p=u<.7?stemP(z):tp+td*x*cl,t=u<.7?normalize(stemP(z+.01)-stemP(z-.01)):td,sd=normalize(cross(t,cam-p));',
'  float w=.034-.010*z;if(u>=.7)w=w*(1.-smoothstep(.0,1.,x))+CP.y*pow(max(cos(x*1.5708),0.),1.25)*(1.+.25*x);',
'  wp=p+sd*v*LS*w;g=vec2(smoothstep(0.,1.,M),u<.7?-1.:x);uv.x=u<.7?z:Gs;fd=fr(uv.x);}',
' else{float e=me(id);wp=leafP(id,u,v,e);mat4 L=LA*(1.-e)+LB*e;g=vec2(e,L[2].w);fd=fr(lfs(id,L)+.10*u)*min(1.,lg(id,L)*3.);}gl_Position=VP*vec4(wp,1.);}'].join('\n');
var FS_L=['#version 300 es','precision highp float;precision highp int;',
'in vec2 uv;in vec3 wp;flat in float id;in vec2 g;in float fd;out vec4 o;uniform vec3 cam;uniform mat4 GA,GB;uniform float tt,rise,hid,hd;uniform vec3 core;',
'float ln(float x,float k){float f=abs(fract(x)-.5);float w=fwidth(x);return smoothstep(.5-k-w,.5,f)*min(1.,k*3./max(w,1e-4));}',
'void main(){float u=uv.x,v=uv.y,a=abs(v);mat4 G=GA*(1.-g.x)+GB*g.x;vec3 c;',
' if(id>'+(NL-1)+'.5){float fb=.5+.5*sin(v*9.+u*26.-tt*.8);float k=.10+.55*pow(a,3.)*(1.-smoothstep(.9,1.,a))+.10*fb*(1.-a);',
'  float pu=exp(-pow((u-rise)*9.,2.))*step(0.,rise);c=G[0].rgb*k*(.55+.45*u)+(G[0].rgb*.4+G[2].rgb+.25)*pu*1.5*(1.-a*a);float ct=smoothstep(-.35,.75,g.y);c=mix(c,core*(.30+.45*(1.-a*a)),ct)*(1.-smoothstep(.45,1.,g.y));c*=smoothstep(.03,.20,u)*(1.-hid*smoothstep(1.-hd,1.-hd*.5,u));}',
// 葉脈: 主脈→側脈→細脈と、同じ斜めの枝分かれを縮めて3階層
' else{float q=clamp((u-g.y)/(1.-g.y),0.,1.);vec3 nr=cross(dFdx(wp),dFdy(wp));nr/=length(nr)+1e-12;float nv=abs(dot(nr,normalize(cam-wp)));',
'  float mid=exp(-a*22.),d=q*7.-a*1.7,l1=ln(d,.045),l2=ln(a*7.+fract(d)*2.2,.05)*.45,l3=ln(q*42.+a*9.,.07)*.22;float ed=pow(a,12.);',
'  float bl=smoothstep(0.,.03,q);float k=(.055+bl*(.30*l1+.18*l2+.12*l3)+.62*mid+.70*ed)*(1.-smoothstep(.95,1.,a))/(.45+.8*nv);',
'  float fl=.8+.35*sin(tt*.5-q*5.+id*2.);c=mix(G[1].rgb,G[2].rgb,clamp(.75*ed+.30*q*q+.4*(1.-nv)*(1.-nv),0.,1.))*k*fl*.78;}',
' o=vec4(c*fd,1.);}'].join('\n');
// ---------- がく ----------
// C: [枚数, 段数, 長さ] [幅, ひらく角度, 反り] [根元の太さ, ぎざぎざ, 段の間隔]
var VS_C=['#version 300 es','precision highp float;precision highp int;',
'in vec2 a;out vec2 uv;out vec3 wp;out vec2 g;uniform mat4 VP;uniform mat3 HR,CA,CB;uniform vec3 HP;uniform vec2 CP;uniform float tt,M,LS,Bo;const float PI=3.14159265;',
'float h1(float n){return fract(sin(n*12.9898+4.137)*43758.5453);}',
'vec3 one(mat3 C,float i,float u,float v){float n=C[0].x,p=max(floor(n/C[0].y+.5),1.),row=floor(i/p),b=smoothstep(0.,1.,Bo*1.25-.12*row);',
' float on=step(i+.5,n),az=(mod(i,p)+.5*mod(row,2.))*2.*PI/p+.12*(h1(i)-.5),len=C[0].z*LS*on*(1.-.10*row)*(.92+.16*h1(i+3.))*mix(.80,1.,b);',
' float t0=mix(.10,C[1].y+.13*row,b)+.03*sin(tt*.6+i*1.7),k=mix(-.35,C[1].z,b);k=abs(k)<.02?.02:k;float th=t0+k*u;',
' float R=C[2].x*LS*(1.-.25*b*u)+len*(cos(t0)-cos(th))/k,Z=-CP.x*LS*(.30+C[2].z*row)+len*(sin(th)-sin(t0))/k;',
' float w=len*C[1].x*pow(max(sin(PI*pow(mix(.16,1.,u),.92)),0.),.85)*(1.-C[2].y*(.5+.5*cos(u*31.4)));vec2 nn=vec2(-cos(th),sin(th));float cp=.55*v*v*w;R+=nn.x*cp;Z+=nn.y*cp;',
' float c=cos(az),s=sin(az),tg=v*w;return vec3(c*R-s*tg,Z,s*R+c*tg);}',
'void main(){float i=float(gl_InstanceID),e=smoothstep(0.,1.,clamp(M*2.-.4-.5*h1(i+9.),0.,1.));vec3 q=mix(one(CA,i,a.x,a.y),one(CB,i,a.x,a.y),e);',
' uv=a;g=vec2(e,mix(step(i+.5,CA[0].x),step(i+.5,CB[0].x),e));wp=HP+HR*q;gl_Position=VP*vec4(wp,1.);}'].join('\n');
var FS_C=['#version 300 es','precision highp float;in vec2 uv;in vec3 wp;in vec2 g;out vec4 o;uniform vec3 cam,c0,c1;uniform float tt,al;',
'void main(){float u=uv.x,v=uv.y,a=abs(v);vec3 nr=cross(dFdx(wp),dFdy(wp));nr/=length(nr)+1e-12;float nv=abs(dot(nr,normalize(cam-wp)));',
' float rb=.5+.5*cos(v*11.);rb=pow(rb,3.);float k=(.10+.34*rb+.45*exp(-a*14.)+.75*pow(a,8.))*(1.-smoothstep(.94,1.,a))*smoothstep(0.,.10,u)/(.42+.8*nv);',   // 縦の筋と、光るふち
' vec3 c=mix(c0,c1,smoothstep(.25,1.,u+.25*pow(a,4.)));o=vec4(c*k*al*g.y*1.05*(.9+.2*sin(tt*.7+u*4.)),1.);}'].join('\n');
var VS_S=GEO2+[
'uniform float dpr,rise,hid,hd;out vec3 c;',
'float hh(uint x){x^=x>>16;x*=0x7feb352dU;x^=x>>15;x*=0x846ca68bU;x^=x>>16;return float(x>>8)/16777216.;}',
'void main(){uint k=uint(gl_VertexID)*8u+900000u;float a=hh(k+1u),b=hh(k+2u),d=hh(k+3u),f=hh(k+4u),g=hh(k+5u);vec3 w;float al,s=.7+1.2*f*f;mat4 G;',
' if(a<.22){float l=fract(tt*(.03+.05*b)+d);w=stemP(l*Gs)+(vec3(b,f,g)-.5)*.10*LS;G=GA*(1.-M)+GB*M;float pu=exp(-pow((l-rise)*7.,2.))*step(0.,rise);al=.22+2.2*pu;c=mix(G[0].rgb,G[2].rgb,.5+.5*pu)*al*fr(l*Gs)*smoothstep(.03,.2,l)*(1.-hid*smoothstep(1.-hd,1.-hd*.5,l));}',   // 茎をのぼる光
' else{float i=floor(b*'+NL+'.),e=me(i);G=GA*(1.-e)+GB*e;float on=mix(step(i+.5,LA[0].x),step(i+.5,LB[0].x),e);w=leafP(i,d,(g<.5?-1.:1.)*(1.-f*f*f),e);float fy=4.*e*(1.-e);w+=(vec3(a,f,g)-.5)*.4*fy*fy;float dq=1.-fr(lfs(i,LA));w+=(vec3(a,f,g)-vec3(.5,.7,.5))*.5*dq*LS;c=mix(G[1].rgb,G[2].rgb,.6)*.34*on*(1.+fy)*(1.-dq)*lg(i,LB);}',
' c*=.55+.45*sin(tt*(1.+3.*b)+d*40.);gl_Position=VP*vec4(w,1.);gl_PointSize=clamp(s*dpr*.95*5.2/max(gl_Position.w,.5),1.,6.);}'].join('\n');

// ---------- 光の粒 ----------
var VS_P=GEO+COL+[
'uniform float dpr,flash;out vec3 c;',
'float hh(uint x){x^=x>>16;x*=0x7feb352dU;x^=x>>15;x*=0x846ca68bU;x^=x>>16;return float(x>>8)/16777216.;}',
'void main(){uint k=uint(gl_VertexID)*8u;float a=hh(k+1u),b=hh(k+2u),d=hh(k+3u),f=hh(k+4u),g=hh(k+5u),h=hh(k+6u);float id=floor(hh(k+7u)*N);',
' float e=mo(id);Pt P=now(id,e);float fy=4.*e*(1.-e);bool em=h>.86;float u=.10+.90*pow(g,.8),v=(b<.5?-1.:1.)*(1.-f*f*.9);vec3 w;float al,s=.8+1.5*f*f;',
' if(em){float l=fract(tt*(.05+.06*a)+b);w=pos(P,id,mix(.85,1.,d),(f-.5)*.6);w.y+=l*l*.7*FS;w.xz*=1.+.30*l;w.x+=.07*sin(l*9.+a*40.);al=.75*(1.-l)*smoothstep(0.,.1,l);}',
' else{w=pos(P,id,u,v);al=mix(.06,.34,P.r)*(1.-.6*P.c.x);}',
' w+=(vec3(a,b,d)-.5)*.42*fy*fy*FS;al+=.30*fy;float q=sq(id);w+=(vec3(a,b,d)-.5)*.7*q*FS;al=al*(1.-q)*(1.+1.6*q)*mix(em?0.:.12,1.,Bo);',   // 変わる途中は、粒がふわっと離れてまた戻る
' float x=pax(id,P.r,u,tt);vec3 cc=mix(mix(pal(KA,x),pal(KB,x),e),mix(KA[3].rgb,KB[3].rgb,e),em?.15:.55*step(.75,abs(v)));',
' c=mix(cc,vec3(1.),.10)*al*(.55+.45*sin(tt*(1.+3.*a)+d*40.))*(1.+flash);',
' gl_Position=VP*vec4(w,1.);gl_PointSize=clamp(s*dpr*.95*5.2/max(gl_Position.w,.5),1.,7.);}'].join('\n');
var FS_P='#version 300 es\nprecision highp float;in vec3 c;out vec4 o;void main(){vec2 p=gl_PointCoord*2.-1.;float d=dot(p,p);if(d>1.)discard;o=vec4(c*(1.-d)*(1.-d)*1.6,1.);}';

// ---------- にじみと仕上げ ----------
var VS_Q='#version 300 es\nin vec2 a;out vec2 uv;void main(){uv=a*.5+.5;gl_Position=vec4(a,0,1);}';
var FS_D='#version 300 es\nprecision highp float;in vec2 uv;out vec4 o;uniform sampler2D S;uniform vec2 t;void main(){o=.25*(texture(S,uv+t)+texture(S,uv-t)+texture(S,uv+vec2(t.x,-t.y))+texture(S,uv+vec2(-t.x,t.y)));}';
var FS_U='#version 300 es\nprecision highp float;in vec2 uv;out vec4 o;uniform sampler2D S;uniform vec2 t;uniform float k;void main(){vec4 c=texture(S,uv)*4.;c+=2.*(texture(S,uv+vec2(t.x,0))+texture(S,uv-vec2(t.x,0))+texture(S,uv+vec2(0,t.y))+texture(S,uv-vec2(0,t.y)));c+=texture(S,uv+t)+texture(S,uv-t)+texture(S,uv+vec2(t.x,-t.y))+texture(S,uv+vec2(-t.x,t.y));o=c/16.*k;}';
var FS_F='#version 300 es\nprecision highp float;in vec2 uv;out vec4 o;uniform sampler2D S,Bm;void main(){vec3 c=texture(S,uv).rgb+texture(Bm,uv).rgb*.34;float m=max(c.r,max(c.g,c.b));vec3 q=c/(m+1e-5);float y=1.-exp(-m*1.35);q=mix(q,vec3(1.),smoothstep(1.4,7.,m)*.75);c=pow(q*y,vec3(.82));c+=(fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)-.5)/255.;o=vec4(c,1.);}';

function prog(v,f){var p=gl.createProgram();[[gl.VERTEX_SHADER,v],[gl.FRAGMENT_SHADER,f]].forEach(function(q){var x=gl.createShader(q[0]);gl.shaderSource(x,q[1]);gl.compileShader(x);gl.attachShader(p,x);});gl.bindAttribLocation(p,0,'a');gl.linkProgram(p);return PG(p);}
var pC,pL,pS,pM,pP,pD,pU,pF;
try{pM=prog(VS_M,FS_M);pP=prog(VS_P,FS_P);pL=prog(VS_L,FS_L);pC=prog(VS_C,FS_C);pS=prog(VS_S,FS_P);pD=prog(VS_Q,FS_D);pU=prog(VS_Q,FS_U);pF=prog(VS_Q,FS_F);}catch(err){console.error(err);showHint('描画の準備に失敗しました',1e9);return;}

function buf(t,d){gl.bindBuffer(t,gl.createBuffer());gl.bufferData(t,d,gl.STATIC_DRAW);}
function mesh(su,sv){var vao=gl.createVertexArray(),vs=[],ix=[],i,j;gl.bindVertexArray(vao);for(i=0;i<=su;i++)for(j=0;j<=sv;j++)vs.push(i/su,j/sv*2-1);
 for(i=0;i<su;i++)for(j=0;j<sv;j++){var q=i*(sv+1)+j;ix.push(q,q+1,q+sv+1,q+1,q+sv+2,q+sv+1);}
 buf(gl.ARRAY_BUFFER,new Float32Array(vs));gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0);buf(gl.ELEMENT_ARRAY_BUFFER,new Uint16Array(ix));return {v:vao,n:ix.length};}
var mHi=mesh(SU,SV),mLo=mesh(28,8);   // 複数輪のときは1輪が小さいので、軽い網目で描く
var vaoQ=gl.createVertexArray();gl.bindVertexArray(vaoQ);buf(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]));gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0);
var vaoP=gl.createVertexArray();

var W=0,H=0,rt=[],qs=1,dpr=1,needRes=true;
function resize(){needRes=false;dpr=Math.min(devicePixelRatio||1,2)*qs;W=innerWidth;H=innerHeight;cv.width=W;cv.height=H;
 rt.forEach(function(r){gl.deleteTexture(r.t);gl.deleteFramebuffer(r.f);});rt=[];
 for(var k=0;k<7;k++){var w=Math.max(2,W>>k),h=Math.max(2,H>>k),t=gl.createTexture(),f=gl.createFramebuffer();gl.bindTexture(gl.TEXTURE_2D,t);
  if(HALF)gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA16F,w,h,0,gl.RGBA,gl.HALF_FLOAT,null);else gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,w,h,0,gl.RGBA,gl.UNSIGNED_BYTE,null);
  [[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]].forEach(function(x){gl.texParameteri(gl.TEXTURE_2D,x[0],x[1]);});
  gl.bindFramebuffer(gl.FRAMEBUFFER,f);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,t,0);rt.push({t:t,f:f,w:w,h:h});}}
addEventListener('resize',function(){needRes=true;});

// ---------- 時計 ----------
function sm(a,b,x){x=Math.min(1,Math.max(0,(x-a)/(b-a)));return x*x*(3-2*x);}
// 12の花。T=形16個 X=[つながり,ひらひら,明るさ,0] el=見下ろす角度
var FL=[
 {n:'睡蓮',T:[10,0,.35,1.45, -.35,-.80,.55,1.45, .24,1.12,1.,.35, .5,.3,.42,0],X:[0,0,1,.5],el:.50},
 {n:'百合',T:[6,6,.42,.62, 1.05,1.55,1.40,1.50, .17,.95,.9,.55, .42,.45,1.25,0],X:[0,.35,.75,.5],el:.62},
 {n:'ダリア',T:[0,0,.05,2.05, -.30,-.55,.50,1.22, .15,1.10,.8,.9, 1,0,.3,0],X:[0,0,.9,.5],el:.62},
 {n:'桜',T:[24,5,1.15,1.30, -.35,-.30,.95,1.36, .37,1.40,.40,.22, .95,-.2,.62,.17],X:[0,.12,.50,0],el:1.05},
 {n:'彼岸花',T:[48,6,.95,1.25, 1.9,2.6,1.15,1.35, .055,1.,.6,.3, 1.45,-1.15,1.85,0],X:[0,.9,1.4,.5],el:.42},
 {n:'薔薇',T:[0,0,.12,1.50, -.55,-1.05,.36,1.42, .44,1.25,.50,.55, 1,0,.3,0],X:[0,.30,.55,.5],el:.80},
 {n:'時計草',T:[64,10,1.42,1.52, -.12,-.10,1.35,1.45, .17,1.05,.75,.35, 1.50,-.10,.95,0],X:[0,0,.7,0],el:1.00},
 {n:'菊',T:[0,0,.05,1.75, -.9,-1.15,.65,1.62, .050,1.15,.45,.5, 1,0,.3,0],X:[0,0,1.25,.5],el:.60},
 {n:'朝顔',T:[5,5,.16,.20, 1.55,1.75,1.10,1.52, .3,1.,.5,0, .15,0,.8,0],X:[1,.22,.55,0],el:.80},
 {n:'月下美人',T:[34,0,.30,1.55, -.15,-.45,1.05,1.55, .12,1.10,.95,.6, .55,.5,.95,0],X:[0,0,1,.5],el:.40},
 {n:'向日葵',T:[60,0,1.30,1.50, -.12,.10,1.22,1.42, .13,1.05,.8,.3, 1.50,-.5,.55,0],X:[0,.2,1,.5],el:.92},
 {n:'アネモネ',T:[44,8,.95,1.18, -.75,-.55,1.05,1.40, .30,1.35,.60,.5, .75,.5,.52,0],X:[0,.15,.50,.5],el:.90}
];
var skip=0,cur=null,prv=null,tS=-99;
// 花の色: 根元, 中ほど, 先, ふち, しべ
var PAL=[
 [[1,.72,.18],[1,.10,.45],[.34,.12,1],[.15,.85,1],[1,.72,.15]],     // 金→桃→すみれ、ふちは水色
 [[.55,1,.12],[1,.36,.04],[1,.04,.48],[1,.72,.35],[1,.30,.02]],     // 若草→橙→紅
 [[.45,.10,1],[1,.03,.20],[1,.52,.03],[1,.92,.30],[1,.7,.2]],       // 紫→紅→金
 [[1,.04,.28],[1,.26,.55],[.50,.62,1],[1,.75,.92],[1,.72,.12]],     // 紅→桜→薄青
 [[.55,.02,.90],[1,.03,.10],[1,.45,.03],[1,.85,.25],[1,.10,.42]],   // 紫→緋→橙
 [[1,.50,.06],[1,.03,.10],[.55,.05,1],[1,.35,.75],[1,.7,.2]],       // 橙→赤→紫
 [[.95,.06,.75],[.10,.20,1],[.08,1,.72],[.72,1,.45],[.70,.14,1]],   // 赤紫→青→翡翠
 [[1,.10,.03],[1,.62,.03],[.06,1,.14],[.65,1,.20],[1,.7,.2]],       // 赤→金→緑
 [[1,.85,.40],[1,.08,.62],[.06,.18,1],[.12,.85,1],[1,.9,.4]],       // 淡黄→桃→瑠璃
 [[.45,1,.22],[.42,.78,1],[.52,.30,1],[.92,.92,1],[1,.75,.15]],     // 若葉→氷→藤
 [[.85,.03,.30],[1,.30,.02],[1,.82,.05],[.45,1,.22],[.62,.06,.75]], // 臙脂→橙→黄、ふちは若草
 [[.06,1,.85],[.12,.10,1],[1,.06,.70],[1,.50,.30],[1,.75,.2]]       // 水色→藍→赤紫
].map(function(q){var c=q[4];return [].concat(q[0],c[0],q[1],c[1],q[2],c[2],q[3],0);});
// 12の花の葉と、茎・葉・ふちの色
var LEAF=[
 {L:[4,.10,.50,1.25, .42,.90,.50,1.05, .55,.10,0,.34, 1,2.4,0,0],G:[[.10,.75,.55],[.05,.62,.50],[.35,.75,1]]},      // 睡蓮: 丸い葉
 {L:[13,.22,.86,.95, .085,.85,.9,.75, .75,.5,0,0, 1,2.4,0,0],G:[[.30,.80,.12],[.16,.70,.10],[.95,.75,.20]]},         // 百合: 細い葉が段々に
 {L:[8,.25,.80,1.05, .26,.85,.8,.95, .45,.35,.16,.16, 7,1.571,0,0],G:[[.45,.25,.55],[.12,.55,.25],[1,.40,.35]]},     // ダリア
 {L:[7,.35,.86,.80, .24,.90,.8,.85, .55,.3,.08,.14, 12,2.4,0,0],G:[[.60,.28,.25],[.55,.42,.14],[1,.45,.55]]},        // 桜: 赤みの若葉
 {L:[0,.10,.30,.60, .05,1.,.8,.5, .6,.3,0,0, 1,2.4,0,0],G:[[.35,.75,.20],[.10,.60,.30],[1,.35,.20]]},               // 彼岸花: 葉なし
 {L:[10,.25,.82,.78, .30,.95,.7,.95, .40,.35,.13,.20, 9,2.4,0,0],G:[[.35,.50,.15],[.06,.50,.22],[.95,.20,.35]]},     // 薔薇: ぎざぎざ
 {L:[7,.22,.82,1.00, .46,1.0,.7,1.0, .55,.2,.62,.22, 3,2.4,0,0],G:[[.15,.60,.75],[.06,.45,.62],[.45,1,.70]]},        // 時計草: 深い切れ込み
 {L:[10,.20,.82,.92, .32,1.0,.6,.95, .50,.25,.42,.16, 4,2.4,0,0],G:[[.40,.75,.10],[.12,.62,.12],[.95,.80,.15]]},     // 菊
 {L:[7,.20,.84,1.00, .46,.58,.75,1.0, .75,.25,0,.30, 1,2.4,0,0],G:[[.20,.65,.45],[.10,.55,.40],[.30,.75,1]]},        // 朝顔: ハート形
 {L:[5,.12,.66,1.55, .13,1.0,.45,.55, .85,.15,.16,.04, 9,2.4,0,0],G:[[.25,.75,.60],[.14,.55,.55],[.70,.85,1]]},      // 月下美人: 長く平たい葉
 {L:[7,.22,.76,1.20, .42,.68,.75,.95, .85,.25,.05,.24, 14,2.4,0,0],G:[[.45,.70,.10],[.16,.58,.08],[.90,.85,.20]]},   // 向日葵: 大きな葉
 {L:[8,.55,.72,.85, .40,1.05,.6,1.05, .45,.2,.58,.10, 4,2.4,0,0],G:[[.25,.45,.80],[.10,.42,.60],[.85,.35,.90]]}      // アネモネ: 花のすぐ下に襟のような葉
].map(function(q){return {L:q.L,G:[].concat(q.G[0],0,q.G[1],0,q.G[2],0,0,0,0,0)};});
// 12の花のがく。C=形  P=がくの筒 [長さ, 太さ]  a=明るさ  c=付け根の色, 先の色
var CAL=[
 {C:[4,1,.95, .30,1.95,-1.25, .040,0,0],P:[.18,.052],c:[[.10,.70,.42],[1,.30,.60]],a:0.7},     // 睡蓮: 大きな4枚が花を下から支える
 {C:[6,1,.24, .22,.75,1.10, .036,0,0],P:[.28,.044],c:[[.35,.85,.12],[.95,.80,.20]],a:1},      // 百合: がくの無い花なので、付け根の小さなひだだけ
 {C:[16,2,.62, .24,1.55,.95, .055,0,.25],P:[.18,.074],c:[[.25,.60,.22],[.80,.45,.55]],a:0.55},   // ダリア: 2段、外へ反る
 {C:[5,1,.62, .24,1.25,.10, .036,0,0],P:[.30,.048],c:[[.75,.10,.20],[1,.35,.45]],a:1.3},       // 桜: 赤い星形と細い筒
 {C:[6,1,.42, .12,1.10,1.50, .032,0,0],P:[.24,.046],c:[[.40,.60,.20],[.85,.15,.45]],a:1},     // 彼岸花: 薄い苞が下へ垂れる
 {C:[5,1,.68, .13,1.25,1.45, .050,.16,0],P:[.20,.070],c:[[.25,.62,.20],[.95,.30,.35]],a:1.1},  // 薔薇: 細長く、くるりと反る
 {C:[5,1,1.30, .15,1.45,-.10, .045,.05,0],P:[.17,.058],c:[[.10,.62,.55],[.50,1,.75]],a:0.65},    // 時計草: 花びらの間からのぞく
 {C:[24,3,.24, .34,.85,-.75, .062,0,.62],P:[.24,.092],c:[[.30,.72,.10],[.90,.90,.25]],a:0.8},   // 菊: 3段のうろこ
 {C:[5,1,.46, .17,.38,.55, .044,0,0],P:[.20,.050],c:[[.12,.65,.42],[.45,.90,.80]],a:1},      // 朝顔: とがった5枚が筒を抱く
 {C:[18,3,.42, .13,.95,.55, .040,0,.48],P:[.30,.052],c:[[.30,.75,.55],[1,.55,.65]],a:0.9},       // 月下美人: 長い筒に細いうろこ
 {C:[24,2,1.12, .17,1.50,.20, .065,0,.30],P:[.15,.090],c:[[.25,.62,.08],[.70,.95,.20]],a:0.24},    // 向日葵: 花びらの裏から緑がのぞく
 {C:[14,2,.42, .09,1.55,.75, .038,0,.45],P:[.18,.054],c:[[.30,.45,.85],[.80,.60,1]],a:1}       // アネモネ: 細かい毛
];
function mix(a,b,t){return a.map(function(x,i){return x+(b[i]-x)*t;});}
function hid(q){return 'ダリア桜時計草向日葵'.indexOf(q.F.n)>=0?1:0;}   // 花びらが茎の前に広がる花だけ、裏の茎を隠す
// k=何番目の花か, j=何本目か。5つ飛びに取るので、同じ場面に同じ花は並ばない。3分の一巡ごとに、花と輪の数と配色の組み合わせがずれる
function look(k,j){var rd=Math.floor(k/12)-Math.floor(base/12),q=k+rd+j*5,i=((q%12)+12)%12;return {F:FL[i],P:LEAF[i],Q:CAL[i],K:PAL[(((i+rd*5)%12)+12)%12]};}
// 並び: [横, 高さ, 奥行き, 大きさ, 外への傾き, 根元の横, 根元の高さ]。縦画面と横画面で別
var FORM={w:[   // 壁(4:1)のための並び。中央から外へ順に
 [[0,.34,-.2,.80,0,.10,-2.5],[-2.7,.16,.1,.78,.10,-2.4,-2.5],[2.7,.22,.1,.78,-.10,2.5,-2.5],[-5.4,.36,-.1,.78,.08,-5.1,-2.5],[5.4,.10,-.1,.78,-.08,5.2,-2.5]],
 [[0,.52,-.3,.66,0,.05,-2.5],[-1.75,.10,.1,.64,.10,-1.5,-2.5],[1.75,.18,.1,.64,-.10,1.5,-2.5],[-3.6,.50,-.2,.64,.10,-3.3,-2.5],[3.6,.42,-.2,.64,-.10,3.3,-2.5],[-5.6,.05,.1,.64,.10,-5.3,-2.5],[5.6,.12,.1,.64,-.10,5.3,-2.5]],
 [[0,.10,.2,.72,0,.10,-2.5],[-2.0,.50,-.2,.66,.12,-1.8,-2.5],[2.0,.44,-.2,.66,-.12,1.8,-2.5],[-3.9,.02,.2,.68,.10,-3.6,-2.5],[3.9,.08,.2,.68,-.10,3.6,-2.5],[-5.9,.50,-.2,.62,.10,-5.6,-2.5],[5.9,.46,-.2,.62,-.10,5.6,-2.5]],
 [[0,.62,-.3,.56,0,0,-2.4],[-1.15,.18,.1,.54,.25,-.2,-2.4],[1.15,.14,.1,.54,-.25,.2,-2.4],[-4.1,.60,-.3,.56,.05,-4.1,-2.4],[4.1,.56,-.3,.56,-.05,4.1,-2.4],[-5.3,.10,.1,.54,.2,-4.4,-2.4],[5.3,.12,.1,.54,-.2,4.4,-2.4],[-2.85,.06,.2,.52,-.2,-3.8,-2.4],[2.85,.08,.2,.52,.2,3.8,-2.4]]
],p:[
 [[0,.62,0,1,0,.35,-3.95]],
 [[.10,1.55,-.3,.60,0,.25,-4],[-.72,.30,.2,.56,.16,-.30,-4],[.70,-.55,.4,.54,-.14,.75,-4]],
 [[.02,1.95,-.5,.50,0,.10,-4],[-.80,1.02,-.1,.47,.18,-.35,-4],[.78,.62,.1,.47,-.18,.55,-4],[-.62,-.55,.4,.46,.14,-.85,-4],[.62,-1.15,.5,.44,-.12,.95,-4]],
 [[.16,1.92,-.3,.43,-.06,.02,-3.4],[-.74,1.40,-.1,.40,.30,-.03,-3.4],[.80,1.18,-.1,.40,-.32,.03,-3.4],[-.80,.16,.1,.38,.45,-.05,-3.4],[.76,-.02,.1,.38,-.42,.05,-3.4],[-.06,.66,.55,.45,.03,0,-3.4],[-.10,-.52,.6,.36,.02,0,-3.4]]
],l:[
 [[0,.12,0,1,0,.35,-2.4]],
 [[0,.42,-.2,.80,0,.10,-2.5],[-1.85,.10,.1,.74,.14,-1.5,-2.5],[1.85,-.05,.1,.74,-.14,1.6,-2.5]],
 [[0,.55,-.3,.66,0,.05,-2.5],[-1.45,.20,0,.62,.10,-1.2,-2.5],[1.45,.28,0,.62,-.10,1.2,-2.5],[-2.80,-.15,.2,.58,.16,-2.4,-2.5],[2.80,-.10,.2,.58,-.16,2.4,-2.5]],
 [[0,.92,-.3,.46,0,0,-2.3],[-1.05,.62,0,.48,.42,-.03,-2.3],[1.05,.60,0,.48,-.42,.03,-2.3],[-1.70,-.12,.2,.46,.75,-.05,-2.3],[1.70,-.14,.2,.46,-.75,.05,-2.3],[0,.10,.4,.50,0,0,-2.3],[0,-.62,.6,.38,0,0,-2.3]]
]};
function cross(a,b){return [a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];}
function norm(a){var l=Math.hypot(a[0],a[1],a[2]);return [a[0]/l,a[1]/l,a[2]/l];}
var SLOT=15,base=null;
var az=0,el=0,vaz=0,down=null;
cv.addEventListener('pointerdown',function(e){down=[e.clientX,e.clientY];});
addEventListener('pointermove',function(e){if(!down)return;az-=(e.clientX-down[0])*.006;el+=(e.clientY-down[1])*.004;el=Math.max(-.6,Math.min(.9,el));down=[e.clientX,e.clientY];});
['pointerup','pointercancel'].forEach(function(n){addEventListener(n,function(){down=null;});});

var t0=Date.now();
function draw(){
 if(needRes)resize();
 var ms=(Date.now()-t0)*FAST+t0-new Date().getTimezoneOffset()*60000,T=ms/1000,tt=T%7200;
 if(FIXS!==null){T=FIXS;tt=1000+T;}
 var k=Math.floor(T/SLOT)+skip,ph=T%SLOT;
 if(base===null)base=FIXS!==null?0:Math.floor(k/12)*12;
 if(FIXS!==null){cur=k;prv=k-1;tS=T-ph;}
 else if(cur===null){cur=k;prv=k-1;tS=T-ph;}
 else if(k!==cur){prv=cur;cur=k;tS=T;}
 var M0=Math.max(0,(T-tS)/5.5),s=T%60;
 var flash=s<9?.9*Math.exp(-Math.pow((s-4.2)/1.7,2)):0;
 var asp=W/H,land=asp>1,tH=WIDE?.33:land?.35:.60,D=5.2;
 var ec=.26,e=Math.min(1.45,Math.max(-.3,ec+.05*Math.sin(tt*.09)+el)),A1=tt*.03,A=az+A1;
 var hx=Math.sin(A1),hz=Math.cos(A1);
 var cam=[D*Math.cos(e)*Math.sin(A),D*Math.sin(e),D*Math.cos(e)*Math.cos(A)];
 var f=cam.map(function(x){return -x/D;}),r=[Math.cos(A),0,-Math.sin(A)],u=[r[1]*f[2]-r[2]*f[1],r[2]*f[0]-r[0]*f[2],r[0]*f[1]-r[1]*f[0]];
 var n=.1,fa=30,X=1/(tH*asp),Y=1/tH,z1=(fa+n)/(fa-n),z2=-2*fa*n/(fa-n);
 var dt=function(p){return -(p[0]*cam[0]+p[1]*cam[1]+p[2]*cam[2]);};
 var VP=new Float32Array([X*r[0],Y*u[0],z1*f[0],f[0],X*r[1],Y*u[1],z1*f[1],f[1],X*r[2],Y*u[2],z1*f[2],f[2],X*dt(r),Y*dt(u),z1*dt(f)+z2,dt(f)]);
 var FM=WIDE?FORM.w:land?FORM.l:FORM.p,fA=FM[((prv%4)+4)%4],fB=FM[((cur%4)+4)%4],nb=T-tS<8?Math.max(fA.length,fB.length):fB.length,ms1=nb>1?mLo:mHi;
 gl.bindFramebuffer(gl.FRAMEBUFFER,rt[0].f);gl.viewport(0,0,W,H);gl.clearColor(0,0,0,1);gl.clear(gl.COLOR_BUFFER_BIT);gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE);
 for(var j=0;j<nb;j++)plant(j);
 // 1本ぶん: 並びA→Bへ動きながら、種類も組み変わる。いなかった花は地面から伸び、いなくなる花は地面へ帰る
 function plant(j){
  var a=fA[j],b=fB[j],born=!a,gone=!b,tp=T-tS,Gs=1,Bo=1,Sc=0,Fr=1.3;
  if(born){a=b;var d0=(j-fA.length)*.28;Gs=1-Math.pow(1-Math.min(1,Math.max(0,(tp-.3-d0)/2.8)),2.2);Bo=sm(2.0+d0,5.2+d0,tp);if(Gs<.01)return;}
  if(gone){b=a;var d1=(j-fB.length)*.18;Sc=Math.min(1,Math.max(0,(tp-d1)/4.6));Fr=1.3-1.5*sm(1.4+d1,4.8+d1,tp);if(Fr<-.15)return;}
  var M=born||gone?1:Math.min(1,Math.max(0,M0*1.12-j*.018)),es=sm(0,1,M),q=a.map(function(x,i){return x+(b[i]-x)*es;}),sc=q[3];
  var B0=gone?look(prv,j):look(cur,j),A0=born||gone?B0:look(prv,j),t1=tt+j*17.3,e0=A0.F.el+(B0.F.el-A0.F.el)*es,tl=((e0-ec)*(nb>1?.85:1)+.04*Math.sin(t1*.37))*Bo,ct=Math.cos(tl),st=Math.sin(tl),ln=-q[4]+.03*Math.sin(t1*.29);
  function P(x,y,z){return [x*hz+z*hx,y,-x*hx+z*hz];}   // 正面から見た 横・高さ・奥行き → 空間の座標
  var up=norm([hx*st+hz*ln,ct,hz*st-hx*ln]),rg=norm(cross(up,[hx*ct,-st,hz*ct])),fw=cross(rg,up),HR=[rg[0],rg[1],rg[2],up[0],up[1],up[2],fw[0],fw[1],fw[2]];
  var LS=(land?.72:1)*Math.pow(sc,.75),HP=P(q[0]+.06*sc*Math.sin(t1*.31),q[1],q[2]),BP=P(q[5],q[6],q[2]*.5),h=q[1]-q[6],d=Math.min(1.25*LS,h*.4);
  var S1=P(q[5]+(nb>1?(q[0]-q[5])*.15:0)-(nb>1?.12*(j%2?1:-1):.9)*LS,q[6]+h*.38,q[2]*.6),S2=[HP[0]-up[0]*d,HP[1]-up[1]*d,HP[2]-up[2]*d];
  var g1=1-Gs,HT=[0,1,2].map(function(i){return g1*g1*g1*BP[i]+3*g1*g1*Gs*S1[i]+3*g1*Gs*Gs*S2[i]+Gs*Gs*Gs*HP[i];});   // つぼみは、伸びていく茎の先に乗る
  function geo(p){gl.useProgram(p.p);var U=p.u;gl.uniformMatrix4fv(U.VP,false,VP);gl.uniformMatrix4fv(U.TA,false,A0.F.T);gl.uniformMatrix4fv(U.TB,false,B0.F.T);gl.uniform4fv(U.XA,A0.F.X);gl.uniform4fv(U.XB,B0.F.X);gl.uniformMatrix4fv(U.KA,false,A0.K);gl.uniformMatrix4fv(U.KB,false,B0.K);
   gl.uniform1f(U.tt,t1);gl.uniform1f(U.M,M);gl.uniform1f(U.FS,sc*(land?.84:Math.min(1.1,1.75*asp+.22)));gl.uniform1f(U.flash,flash);gl.uniformMatrix3fv(U.HR,false,HR);gl.uniform3fv(U.HP,HT);gl.uniform1f(U.Bo,Bo);gl.uniform1f(U.Sc,Sc);}
  var CP=mix(A0.Q.P,B0.Q.P,es);
  function leaf(p){gl.useProgram(p.p);var U=p.u;gl.uniformMatrix4fv(U.VP,false,VP);gl.uniformMatrix4fv(U.LA,false,A0.P.L);gl.uniformMatrix4fv(U.LB,false,B0.P.L);gl.uniformMatrix4fv(U.GA,false,A0.P.G);gl.uniformMatrix4fv(U.GB,false,B0.P.G);
   gl.uniform3fv(U.HP,HP);gl.uniform3fv(U.BP,BP);gl.uniform3fv(U.S1,S1);gl.uniform3fv(U.S2,S2);gl.uniform3fv(U.cam,cam);gl.uniform1f(U.tt,t1);gl.uniform1f(U.M,M);gl.uniform1f(U.LS,LS);gl.uniform1f(U.hid,(hid(A0)+(hid(B0)-hid(A0))*es)*Bo*(1-Sc));gl.uniform1f(U.Gs,Gs);gl.uniform2fv(U.CP,CP);gl.uniform3f(U.core,A0.K[0]+(B0.K[0]-A0.K[0])*es,A0.K[1]+(B0.K[1]-A0.K[1])*es,A0.K[2]+(B0.K[2]-A0.K[2])*es);gl.uniform1f(U.Fr,Fr);gl.uniform1f(U.hd,Math.min(.4,1.15*sc*(land?.84:1)/Math.max(h,.1)));gl.uniform1f(U.rise,ph>10?(ph-10)/5*1.05:-1);}
  var np=Math.floor(NP*Math.min(1,1.25/nb)),nq=Math.floor(NQ/Math.sqrt(nb)),dp=dpr*(nb>1?.82:1);
  leaf(pL);gl.bindVertexArray(ms1.v);gl.drawElementsInstanced(gl.TRIANGLES,ms1.n,gl.UNSIGNED_SHORT,0,NL+1);
  // がく: つぼみの先(HT)に付く。花びらが散っても残り、茎の光が引くときに一緒に消える
  gl.useProgram(pC.p);(function(U){gl.uniformMatrix4fv(U.VP,false,VP);gl.uniformMatrix3fv(U.HR,false,HR);gl.uniformMatrix3fv(U.CA,false,A0.Q.C);gl.uniformMatrix3fv(U.CB,false,B0.Q.C);gl.uniform3fv(U.HP,HT);gl.uniform2fv(U.CP,CP);gl.uniform3fv(U.cam,cam);
   gl.uniform3fv(U.c0,mix(A0.Q.c[0],B0.Q.c[0],es));gl.uniform3fv(U.c1,mix(A0.Q.c[1],B0.Q.c[1],es));gl.uniform1f(U.tt,t1);gl.uniform1f(U.M,M);gl.uniform1f(U.LS,LS);gl.uniform1f(U.Bo,Bo);gl.uniform1f(U.al,(1-sm(-.16,0,1-Fr))*(A0.Q.a+(B0.Q.a-A0.Q.a)*es));})(pC.u);
  gl.bindVertexArray(mLo.v);gl.drawElementsInstanced(gl.TRIANGLES,mLo.n,gl.UNSIGNED_SHORT,0,NC);
  leaf(pS);gl.uniform1f(pS.u.dpr,dp);gl.bindVertexArray(vaoP);gl.drawArrays(gl.POINTS,0,nq);
  geo(pM);gl.uniform3fv(pM.u.cam,cam);gl.uniform1f(pM.u.wv,s%10);gl.bindVertexArray(ms1.v);gl.drawElementsInstanced(gl.TRIANGLES,ms1.n,gl.UNSIGNED_SHORT,0,N);
  geo(pP);gl.uniform1f(pP.u.dpr,dp);gl.bindVertexArray(vaoP);gl.drawArrays(gl.POINTS,0,np);
 }
 gl.disable(gl.BLEND);gl.bindVertexArray(vaoQ);gl.activeTexture(gl.TEXTURE0);
 function pass(p,src,dst){gl.useProgram(p.p);gl.bindTexture(gl.TEXTURE_2D,src.t);gl.uniform1i(p.u.S,0);gl.bindFramebuffer(gl.FRAMEBUFFER,dst.f);gl.viewport(0,0,dst.w,dst.h);}
 var k;for(k=1;k<7;k++){pass(pD,rt[k-1],rt[k]);gl.uniform2f(pD.u.t,.5/rt[k-1].w,.5/rt[k-1].h);gl.drawArrays(gl.TRIANGLES,0,3);}
 gl.enable(gl.BLEND);for(k=6;k>1;k--){pass(pU,rt[k],rt[k-1]);gl.uniform2f(pU.u.t,1/rt[k].w,1/rt[k].h);gl.uniform1f(pU.u.k,.75);gl.drawArrays(gl.TRIANGLES,0,3);}gl.disable(gl.BLEND);
 gl.useProgram(pF.p);gl.bindFramebuffer(gl.FRAMEBUFFER,OUT);gl.viewport(0,0,W,H);gl.bindTexture(gl.TEXTURE_2D,rt[0].t);gl.uniform1i(pF.u.S,0);gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,rt[1].t);gl.uniform1i(pF.u.Bm,1);gl.drawArrays(gl.TRIANGLES,0,3);
}
return {start:function(){},step:function(){draw();}};
}
export function wall(T,R,kind,W,H,MOB){
 const gl=R.getContext(),rt=new T.WebGLRenderTarget(W,H,{depthBuffer:false,generateMipmaps:false,minFilter:T.LinearFilter}),PS=[],KH=gl.getExtension('KHR_parallel_shader_compile'),FPS=MOB?18:30;
 const PG=p=>{const o={p};let u=null;Object.defineProperty(o,'u',{get(){if(!u){if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw new Error('wall art '+kind+': '+gl.getProgramInfoLog(p));u={};const n=gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS);for(let i=0;i<n;i++){const a=gl.getActiveUniform(p,i);u[a.name.replace('[0]','')]=gl.getUniformLocation(p,a.name)}}return u}});PS.push(p);return o};
 // 借りる前に描き方の設定をそろえ、終わったら three.js に「全部変わった」と伝える
 const run=f=>{const pr=R.getRenderTarget(),xr=R.xr.enabled;R.xr.enabled=false;for(const c of[gl.DEPTH_TEST,gl.CULL_FACE,gl.SCISSOR_TEST,gl.STENCIL_TEST,gl.BLEND,gl.POLYGON_OFFSET_FILL,gl.SAMPLE_ALPHA_TO_COVERAGE])gl.disable(c);
  gl.colorMask(true,true,true,true);gl.blendEquation(gl.FUNC_ADD);gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,false);gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false);gl.pixelStorei(gl.UNPACK_ALIGNMENT,4);gl.activeTexture(gl.TEXTURE0);
  try{return f()}finally{gl.bindVertexArray(null);gl.useProgram(null);R.resetState();R.setRenderTarget(pr);R.xr.enabled=xr}};
 let A=null,st=0,last=-1,n=0;
 const w={tex:rt.texture,lin:true,ok:false,kind,col:kind==='molten'?[.3,.12,.34]:[.12,.1,.12],
  prep(){if(st>=2)return;try{if(!st){R.setRenderTarget(rt);R.clear();R.setRenderTarget(null);const FB=R.properties.get(rt).__webglFramebuffer;A=run(()=>(kind==='molten'?molten:bloom)(gl,FB,PG,W,H,kind==='molten'?1:.62));st=1;if(!A)throw new Error('unsupported');return}
   if(++n<3||(KH&&!PS.every(p=>gl.getProgramParameter(p,KH.COMPLETION_STATUS_KHR))))return;run(()=>{A.start();A.step(1/FPS)});st=2;w.ok=true}catch(e){st=3;console.error('wall art',kind,e)}},
  use(t){if(last>=0&&t>=last&&t-last<1/FPS)return w;const dt=last<0||t<last?1/FPS:Math.min(.08,t-last);last=t;try{run(()=>A.step(dt))}catch(e){console.error('wall art',kind,e);w.ok=false;w.use=()=>w}return w}};
 return w}
