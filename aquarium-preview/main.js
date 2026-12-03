import * as THREE from "three";
import { loadFish, createFish, FishActor } from "./ref/fish-kit.js";

const root = document.querySelector("#aquarium");
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x092538);
scene.fog = new THREE.FogExp2(0x0b3040, 0.035);
const camera = new THREE.PerspectiveCamera(43, innerWidth / innerHeight, 0.1, 100);
camera.position.set(0, 0.9, 4.6);
const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false, powerPreference: "high-performance" });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.setSize(innerWidth, innerHeight);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.12;
root.prepend(renderer.domElement);

scene.add(new THREE.HemisphereLight(0x9bd9e7, 0x18332b, 1.15));
const sun = new THREE.DirectionalLight(0xc4efff, 2.1); sun.position.set(-4, 9, 3); scene.add(sun);
const fill = new THREE.PointLight(0x51a6bc, 19, 20, 2); fill.position.set(5, 1, 5); scene.add(fill);

const tex = new THREE.TextureLoader();
const loadTex = (path, repeat = 1) => {
  const t = tex.load(path); t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(repeat, repeat); return t;
};
// A softly graded background gives the water depth beyond the fog.
const backdrop = new THREE.Mesh(new THREE.SphereGeometry(48, 40, 28), new THREE.ShaderMaterial({
  side: THREE.BackSide, depthWrite: false,
  vertexShader: `varying vec3 vP; void main(){ vP=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
  fragmentShader: `varying vec3 vP; void main(){ float h=normalize(vP).y; vec3 deep=vec3(.018,.09,.15); vec3 upper=vec3(.065,.24,.30); float t=smoothstep(-.35,.82,h); gl_FragColor=vec4(mix(deep,upper,t),1.); }`
})); scene.add(backdrop);

const floorMat = new THREE.MeshStandardMaterial({ map: loadTex("https://cda-social.github.io/aquarium/aquarium/sand_top.webp", 5), roughness: .96, color: 0xc9c3a8 });
const floor = new THREE.Mesh(new THREE.PlaneGeometry(48, 38, 1, 1), floorMat);
floor.rotation.x = -Math.PI / 2; floor.position.set(0, -2.75, -4); scene.add(floor);
// Sand-colored shallow side lip creates a quiet horizon at the bed edge.
const bedEdge = new THREE.Mesh(new THREE.BoxGeometry(48, 1.6, .38), new THREE.MeshStandardMaterial({ map: loadTex("https://cda-social.github.io/aquarium/aquarium/sand_side.webp", 3), roughness: 1 }));
bedEdge.position.set(0, -3.5, -12); scene.add(bedEdge);

// Soft surface beams: translucent planes with a hand-painted radial falloff.
function rayTexture() {
  const c = document.createElement("canvas"); c.width = 128; c.height = 512;
  const g = c.getContext("2d"), grad = g.createLinearGradient(0, 0, 0, 512);
  grad.addColorStop(0, "rgba(190,245,255,.24)"); grad.addColorStop(.35, "rgba(140,220,245,.10)"); grad.addColorStop(1, "rgba(80,170,205,0)");
  g.fillStyle = grad; g.fillRect(0, 0, 128, 512);
  const side = g.createLinearGradient(0, 0, 128, 0); side.addColorStop(0,"rgba(255,255,255,0)");side.addColorStop(.5,"rgba(255,255,255,1)");side.addColorStop(1,"rgba(255,255,255,0)");
  g.globalCompositeOperation="destination-in";g.fillStyle=side;g.fillRect(0,0,128,512);
  const t = new THREE.CanvasTexture(c); t.colorSpace=THREE.SRGBColorSpace; return t;
}
const rayMap = rayTexture(), rays=[];
for (let i=0;i<7;i++) {
  const m=new THREE.Mesh(new THREE.PlaneGeometry(2.2+Math.random()*2.2, 10),new THREE.MeshBasicMaterial({map:rayMap,color:0x9ce6f4,transparent:true,opacity:.23+Math.random()*.14,depthWrite:false,side:THREE.DoubleSide,blending:THREE.AdditiveBlending}));
  m.position.set(-8+i*2.65,4,-2+Math.random()*2);m.rotation.y=-.16+(Math.random()-.5)*.2;scene.add(m);rays.push(m);
}

// Low, irregular rock forms share a single stone material and geometry.
const rockTop=loadTex("https://cda-social.github.io/aquarium/aquarium/rock_r0_top.webp",2), rockFront=loadTex("https://cda-social.github.io/aquarium/aquarium/rock_r0_front.webp",2);
const rockMat=new THREE.MeshStandardMaterial({map:rockFront,roughness:1,color:0xb8c3ba});
const rockGeo=new THREE.IcosahedronGeometry(1,2);
const rocks=[];
for (const [x,z,s] of [[-6,-2.8,1.6],[-4.8,-4.3,1.1],[5.7,-4.7,1.8],[7,-3.2,1.05],[1,-5.2,1.35],[-6.5,-5.4,1.1]]) {
  const r=new THREE.Mesh(rockGeo,rockMat);r.position.set(x,-2.45+s*.45,z);r.scale.set(s*1.35,s*.8,s);r.rotation.set(Math.random()*.3,Math.random()*3,Math.random()*.18);scene.add(r);rocks.push(r);
}
// A few mottled top facets pick up the supplied top stone map.
const rockTopMat=new THREE.MeshStandardMaterial({map:rockTop,roughness:1,color:0xabbab1});
for(const [x,z,s] of [[-5.8,-2.9,1.1],[6.1,-4.1,1.2],[1,-4.9,.9]]){
  const cap=new THREE.Mesh(new THREE.SphereGeometry(1,16,10,0,Math.PI*2,0,Math.PI*.48),rockTopMat);cap.position.set(x,-1.85,z);cap.scale.set(s*1.35,.22,s);scene.add(cap);
}

// Cutout sword leaves on curved stems. Reused leaf mesh geometry and shared map.
const leafMap=loadTex("https://cda-social.github.io/aquarium/plants/sword_leaf.webp");
const leafMat=new THREE.MeshStandardMaterial({map:leafMap,transparent:true,alphaTest:.42,side:THREE.DoubleSide,roughness:.8,color:0x9cbe9d});
const leafGeo=new THREE.PlaneGeometry(.7,2.65,1,1); const plants=[];
for(const [x,z,n] of [[-7,-2.3,7],[-2.8,-4.8,5],[4.3,-3.9,7],[6.5,-5.3,5],[-1,-5.5,5]]){
  const group=new THREE.Group();group.position.set(x,-2.65,z);scene.add(group);plants.push(group);
  for(let i=0;i<n;i++){
    const leaf=new THREE.Mesh(leafGeo,leafMat);const a=i/n*Math.PI*2, len=.65+Math.random()*.65;
    leaf.position.set(Math.cos(a)*.3, .72+Math.random()*.25,Math.sin(a)*.3);leaf.scale.set(.5+Math.random()*.45,len,.75);leaf.rotation.set((Math.random()-.5)*.4,a, (Math.random()-.5)*.28);group.add(leaf);
  }
}

// Marine snow is one points draw with slowly drifting positions.
const snowCount=580, snowGeo=new THREE.BufferGeometry(), snowPos=new Float32Array(snowCount*3), snowVel=[];
for(let i=0;i<snowCount;i++){snowPos[i*3]=(Math.random()-.5)*34;snowPos[i*3+1]=-2.5+Math.random()*19;snowPos[i*3+2]=-8+Math.random()*18;snowVel.push(.04+Math.random()*.12, .025+Math.random()*.08);}
snowGeo.setAttribute("position",new THREE.BufferAttribute(snowPos,3));
const snow=new THREE.Points(snowGeo,new THREE.PointsMaterial({color:0xc5e9df,size:.035,transparent:true,opacity:.54,depthWrite:false,sizeAttenuation:true}));scene.add(snow);

const species = ["neontetra","cardinal","guppy","angelfish","discus_blue","discus_red","ramynose","zebradanio","platy","sumatra","kakurekumanomi","nanyouhagi","chinanago","harisenbon","minokasago","katakuchi","aji"];
const failed=[];
FishActor.softFins=false;
const actors=[];
function addActor(id, position, options={}) {
  try {
    const fish=createFish(id, options.cm);
    fish.setMotion(options.motion || "swim");
    fish.pectAuto=false;
    fish.object.position.set(...position);
    fish.object.rotation.y=options.heading ?? 0;
    if(options.scale) fish.object.scale.setScalar(options.scale);
    if(options.eel) fish.object.rotation.x=-Math.PI/2;
    scene.add(fish.object);
    const a={id,fish,home:new THREE.Vector3(...position),phase:Math.random()*Math.PI*2,kind:options.kind||"lane",heading:options.heading??0,seed:Math.random()*10,formation:options.formation,direction:options.direction??(Math.random()<.5?1:-1),speed:options.speed??.25};
    actors.push(a);return a;
  } catch { failed.push(id); return null; }
}
function cluster(id,count,center,radius,cm,kind="lane"){
  const speed=id.startsWith("discus")?.18:(id==="nanyouhagi"?.4:.25);
  for(let i=0;i<count;i++){
    const direction=Math.random()<.5?1:-1;
    const x=THREE.MathUtils.clamp(center[0]+(Math.random()-.5)*radius*2,-6.6,6.6);
    const y=THREE.MathUtils.clamp(center[1]+(Math.random()-.5)*Math.min(radius,1),-1.3,1.6);
    const z=THREE.MathUtils.clamp(center[2]+(Math.random()-.5)*Math.min(radius,1),-2.6,.5);
    addActor(id,[x,y,z],{cm:cm*2.2,kind,heading:direction>0?Math.PI/2:-Math.PI/2,direction,speed});
  }
}
// Species assets load concurrently; each group is added as soon as its model is ready.
const school=[];
function addSpecies(id) {
  const groups={
    neontetra:[5,[-2,.2,-1.4],1.5,3.5], cardinal:[5,[1.5,.5,-1.2],1.5,4],
    guppy:[3,[-4,.9,-1.5],1.3,5], angelfish:[2,[3,1.1,-2],1,13],
    discus_blue:[2,[-1,.1,-2.1],.8,15], discus_red:[2,[1.5,.3,-2.3],.8,15],
    ramynose:[4,[-5,.1,-1.1],1.2,4], zebradanio:[3,[4,.4,-1.8],1.3,5],
    platy:[2,[-3,.8,-2],1,5], sumatra:[3,[5,.5,-1.8],1.2,6],
    nanyouhagi:[2,[5.5,1,-2.2],.8,18], harisenbon:[1,[6,1.1,-1.5],0,28],
    minokasago:[1,[-6,-.4,-2.3],0,23], aji:[2,[-1,1,-2.4],1,20]
  };
  if(groups[id]) { const [count,center,radius,cm]=groups[id]; cluster(id,count,center,radius,cm); }
  if(id==="katakuchi") for(let i=0;i<13;i++){
    const ox=((i%5)-2)*.22, oy=Math.sin(i*1.8)*.08, oz=(Math.floor(i/5)-1)*.34;
    const a=addActor(id,[-6.55+ox,.7+oy,-1.6+oz],{cm:13*2.2,kind:"school",heading:Math.PI/2,direction:1,speed:.55,formation:[ox,oy,oz]});if(a)school.push(a);
  }
  if(id==="chinanago") for(let i=0;i<6;i++){
    const x=-3+i*(3.5/5),z=-2.2;
    addActor(id,[x,-2.36,z],{cm:70,eel:true,kind:"eel",heading:0});
  }
  if(id==="kakurekumanomi") for(let i=0;i<3;i++)
    addActor(id,[-5.7+i*.55,-.65+Math.sin(i*2)*.3,-1.8],{cm:9*2.2,kind:"clown",heading:Math.PI/2,direction:1,speed:.08});
}
const loading=Promise.allSettled(species.map(async id=>{
  try { await loadFish("https://cda-social.github.io/aquarium/fish/v2/",[id]); addSpecies(id); }
  catch(error) { failed.push(id); }
}));

const clock=new THREE.Clock(); let elapsed=0;
function animate(){
  const dt=Math.min(clock.getDelta(),.04);elapsed+=dt;
  for(const a of actors){
    const f=a.fish, obj=f.object;a.phase+=dt;
    if(a.kind==="eel"){
      f.update(dt);
      obj.rotation.z=Math.sin(elapsed*.7+a.seed)*.035;continue;
    }
    if(a.kind==="clown"){
      f.update(dt);
      obj.position.x+=a.direction*a.speed*dt;
      if(obj.position.x> -4.9 || obj.position.x< -6.5){a.direction*=-1;obj.rotation.y+=Math.PI;}
      continue;
    }
    if(a.kind==="school"){
      f.update(dt);
      obj.position.x+=.55*dt;
      obj.position.y=a.home.y+Math.sin(elapsed*1.4+a.seed)*.025;
      if(school.length===13 && Math.max(...school.map(s=>s.fish.object.position.x))>7.4)
        for(const s of school)s.fish.object.position.x-=14;
      continue;
    }
    f.update(dt);
    obj.position.x+=a.direction*a.speed*dt;
    if(a.direction>0 && obj.position.x>7.5)obj.position.x=-7;
    else if(a.direction<0 && obj.position.x< -7.5)obj.position.x=7;
    obj.position.y=THREE.MathUtils.clamp(a.home.y+Math.sin(elapsed*.7+a.seed)*.04,-1.3,1.6);
  }
  plants.forEach((p,i)=>{p.rotation.z=Math.sin(elapsed*.48+i*1.7)*.035;p.rotation.x=Math.cos(elapsed*.36+i)*.018;});
  rays.forEach((r,i)=>{r.material.opacity=.15+.1*(.5+.5*Math.sin(elapsed*.21+i*1.9));r.rotation.z=Math.sin(elapsed*.12+i)*.025;});
  const positions=snow.geometry.attributes.position.array;
  for(let i=0;i<snowCount;i++){positions[i*3]+=Math.sin(elapsed*.3+i)*.0008;positions[i*3+1]-=snowVel[i*2+1]*dt;if(positions[i*3+1]<-2.7)positions[i*3+1]=16.5;positions[i*3+2]+=snowVel[i*2]*dt*.12;if(positions[i*3+2]>10)positions[i*3+2]=-8;}
  snow.geometry.attributes.position.needsUpdate=true;
  camera.position.set(0,.9,4.6);camera.lookAt(0,0,-1.2);
  renderer.render(scene,camera);
}
renderer.setAnimationLoop(animate);
addEventListener("resize",()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setPixelRatio(Math.min(devicePixelRatio,2));renderer.setSize(innerWidth,innerHeight);});
// Failures are intentionally invisible in the artwork; NOTES.md records the handling.
