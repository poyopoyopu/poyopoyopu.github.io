import * as THREE from "three";
import { loadFish, createFish, FishActor } from "./ref/fish-kit.js";

const root = document.querySelector("#aquarium");
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x092538);
scene.fog = new THREE.FogExp2(0x0b3040, 0.035);
const camera = new THREE.PerspectiveCamera(43, innerWidth / innerHeight, 0.1, 100);
camera.position.set(0, 1.2, 6.5);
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
    const a={id,fish,home:new THREE.Vector3(...position),target:new THREE.Vector3(...position),phase:Math.random()*Math.PI*2,turnAt:0,kind:options.kind||"wander",heading:options.heading??0,seed:Math.random()*10,formation:options.formation};
    actors.push(a);return a;
  } catch { failed.push(id); return null; }
}
function cluster(id,count,center,radius,cm,kind="wander"){
  for(let i=0;i<count;i++){const angle=Math.random()*Math.PI*2,r=Math.sqrt(Math.random())*radius;addActor(id,[center[0]+Math.cos(angle)*r,center[1]+(Math.random()-.5)*.8,center[2]+Math.sin(angle)*r],{cm:cm*2.2,kind,heading:Math.random()*Math.PI*2});}
}
// Species assets load concurrently; each group is added as soon as its model is ready.
const school=[];
function addSpecies(id) {
  const groups={
    neontetra:[5,[-2,.2,-1.4],1.5,3.5], cardinal:[5,[1.5,.5,-1.2],1.5,4],
    guppy:[3,[-4,.9,-3.8],1.3,5], angelfish:[2,[3,1.1,-4.3],1,13],
    discus_blue:[2,[-1,.1,-4.8],.8,15], discus_red:[2,[1.5,.3,-5.2],.8,15],
    ramynose:[4,[-5,.1,-1.1],1.2,4], zebradanio:[3,[4,.4,-1.8],1.3,5],
    platy:[2,[-3,.8,-4.4],1,5], sumatra:[3,[5,.5,-3],1.2,6],
    nanyouhagi:[2,[5.5,1,-5.4],.8,18], harisenbon:[1,[6,1.1,-1.5],0,28],
    minokasago:[1,[-6,-.4,-4.8],0,23], aji:[2,[-1,1,-5.6],1,20]
  };
  if(groups[id]) { const [count,center,radius,cm]=groups[id]; cluster(id,count,center,radius,cm); }
  if(id==="katakuchi") for(let i=0;i<13;i++){
    const angle=i*2.399,rad=.28+Math.sqrt(i)*.2, ox=Math.cos(angle)*rad, oy=Math.sin(i*1.8)*.17, oz=Math.sin(angle)*rad;
    const a=addActor(id,[ox,.7+oy,-2.5+oz],{cm:13*2.2,kind:"school",heading:.2,formation:[ox,oy,oz]});if(a)school.push(a);
  }
  if(id==="chinanago") for(let i=0;i<7;i++){
    const x=-3.5+i*(4/6),z=-3.5+(i%2)*.22;
    addActor(id,[x,-2.42,z],{cm:70,eel:true,kind:"eel",heading:0});
  }
  if(id==="kakurekumanomi") for(let i=0;i<3;i++)
    addActor(id,[-5.7+i*.55,-.65+Math.sin(i*2)*.3,-2.9-i*.3],{cm:9*2.2,kind:"clown",heading:Math.PI*.3});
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
      f.drive={speed:0,turnRate:0};f.update(dt);
      obj.position.x=a.home.x+Math.sin(elapsed*.55+a.seed)*.045;
      obj.position.y=a.home.y;obj.position.z=a.home.z+Math.sin(elapsed*.42+a.seed)*.035;
      obj.rotation.x=-Math.PI/2+Math.sin(elapsed*.7+a.seed)*.035;continue;
    }
    if(a.kind==="clown"){
      f.drive={speed:.035,turnRate:.2};f.update(dt);
      obj.position.x=a.home.x+Math.sin(elapsed*.26+a.seed)*.32;
      obj.position.y=a.home.y+Math.sin(elapsed*.7+a.seed)*.16;
      obj.position.z=a.home.z+Math.cos(elapsed*.23+a.seed)*.28;
      continue;
    }
    if(a.kind==="school"){
      const cx=-1.7+Math.sin(elapsed*.34)*4.4,cy=.75+Math.sin(elapsed*.62)*.35,cz=-2.5+Math.cos(elapsed*.28)*.75;
      const [ox,oy,oz]=a.formation;
      const wave=elapsed*.8;obj.position.set(cx+ox*Math.cos(wave)-oz*Math.sin(wave),cy+oy,cz+ox*Math.sin(wave)+oz*Math.cos(wave));
      a.heading=Math.atan2(Math.cos(elapsed*.12)*-.15,Math.cos(elapsed*.13)*.3);
      obj.rotation.y=a.heading;f.drive={speed:.2,turnRate:.08};f.update(dt);continue;
    }
    if(elapsed>a.turnAt){
      a.turnAt=elapsed+2.5+Math.random()*5;
      a.target.set(a.home.x+(Math.random()-.5)*4,a.home.y+(Math.random()-.5)*2.2,a.home.z+(Math.random()-.5)*3.5);
    }
    // A calm orbiting path with slow heading changes and a soft home range.
    const dx=a.target.x-obj.position.x,dy=a.target.y-obj.position.y,dz=a.target.z-obj.position.z;
    const desired=Math.atan2(dx,dz),diff=Math.atan2(Math.sin(desired-a.heading),Math.cos(desired-a.heading));
    a.heading+=THREE.MathUtils.clamp(diff,-dt*.48,dt*.48);
    const distance=Math.hypot(dx,dy,dz),speed=THREE.MathUtils.clamp(distance*.11,.025,.22);
    f.drive={speed,turnRate:diff*.25};f.update(dt);
    obj.rotation.y=a.heading;
    const forward=speed*dt;
    obj.position.x+=Math.sin(a.heading)*forward;obj.position.z+=Math.cos(a.heading)*forward;
    obj.position.y+=THREE.MathUtils.clamp(dy,-.025,.025)*dt;
  }
  plants.forEach((p,i)=>{p.rotation.z=Math.sin(elapsed*.48+i*1.7)*.035;p.rotation.x=Math.cos(elapsed*.36+i)*.018;});
  rays.forEach((r,i)=>{r.material.opacity=.15+.1*(.5+.5*Math.sin(elapsed*.21+i*1.9));r.rotation.z=Math.sin(elapsed*.12+i)*.025;});
  const positions=snow.geometry.attributes.position.array;
  for(let i=0;i<snowCount;i++){positions[i*3]+=Math.sin(elapsed*.3+i)*.0008;positions[i*3+1]-=snowVel[i*2+1]*dt;if(positions[i*3+1]<-2.7)positions[i*3+1]=16.5;positions[i*3+2]+=snowVel[i*2]*dt*.12;if(positions[i*3+2]>10)positions[i*3+2]=-8;}
  snow.geometry.attributes.position.needsUpdate=true;
  const orbit=elapsed*.012;camera.position.x=Math.sin(orbit)*.25;camera.position.y=1.2+Math.sin(elapsed*.07)*.05;camera.position.z=6.5-Math.cos(orbit)*.08;camera.lookAt(0,0,-2);
  renderer.render(scene,camera);
}
renderer.setAnimationLoop(animate);
addEventListener("resize",()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setPixelRatio(Math.min(devicePixelRatio,2));renderer.setSize(innerWidth,innerHeight);});
// Failures are intentionally invisible in the artwork; NOTES.md records the handling.
