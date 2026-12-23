// 自己検査: 線路の上にわざと柱と箱を置き、床を50cm下げて、見つけられるか確かめる。 node run.js --js selftest.js --eras 2026.9
(async()=>{const {THREE,scene}=__X,o={gnd:PROBE.gnd()};const box=(x,y,z,a,b,c)=>{const m=new THREE.Mesh(new THREE.BoxGeometry(a,b,c),new THREE.MeshBasicMaterial());m.position.set(x,y,z);scene.add(m);return m};
const g=async(s)=>{const r=await PROBE.seg(s,s+4,2026.9);return {hit:r.hit.map(h=>[h.s,h.d,h.n,(h.who||[['']])[0][0]]),deck:[Math.min(...r.deck.map(d=>d.a[1])),Math.max(...r.deck.map(d=>d.a[1]))],road:r.road.filter(x=>x.k!==1||!/並べた/.test((x.who||[['']])[0][0])).map(x=>[x.k,x.m2,x.dm,(x.who||[['']])[0][0]]),pil:r.pil.length,t:r.t.map(Math.round)}};
o.before=await g(1100);const a=PROBE.at(1102,1),b=PROBE.at(1101,-1);
box(a[0],a[1]+.15,a[2],.05,.2,.05);box(b[0],b[1]+.3,b[2],.05,.05,.05);PROBE.era(2026.9);o.boxes=await g(1100);
const h=[];scene.traverse(m=>{if(m.isMesh&&m.visible&&/RBDECK/.test(PROBE.label(m)))h.push(m)});const ps=h.map(m=>m.position.clone());o.nh=h.length;
h.forEach(m=>{m.position.y-=.05;m.updateMatrixWorld(true)});PROBE.era(2026.9);o.lowered=await g(1100);return o})()
