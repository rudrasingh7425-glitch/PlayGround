import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.169.0/build/three.module.js';

const $ = (id) => document.getElementById(id);
const ui = {
  intro: $('intro'), hud: $('hud'), score: $('score'), scoreFlash: $('score-flash'),
  bestCombo: $('best-combo'), comboBoost: $('combo-boost'), progress: $('progress-fill'),
  distance: $('distance'), trickCallout: $('trick-callout'), trickName: $('trick-name'),
  trickPoints: $('trick-points'), airMeter: $('air-meter'), airFill: $('air-fill'),
  airState: $('air-state'), controls: $('controls-card'), mobile: $('mobile-controls'),
  countdown: $('countdown'), countdownNumber: $('countdown-number'), toast: $('toast'),
  result: $('result-panel'), finalScore: $('final-score'), finalCombo: $('final-combo'),
  finalRank: $('final-rank'), footer: $('footer-status'), flash: $('flash-overlay'),
  sound: $('sound-toggle'),
};
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x1a292a);
scene.fog = new THREE.FogExp2(0x1a292a, 0.0085);
const camera = new THREE.PerspectiveCamera(54, innerWidth / innerHeight, .1, 900);
camera.position.set(4, 5, -10);
const renderer = new THREE.WebGLRenderer({ canvas: $('scene'), antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.7));
renderer.setSize(innerWidth, innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.15;

scene.add(new THREE.HemisphereLight(0xb8d8d8, 0x14191c, 1.65));
const moon = new THREE.DirectionalLight(0xc9e1eb, 2.4);
moon.position.set(-16, 28, -10);
moon.castShadow = true;
moon.shadow.mapSize.set(1024, 1024);
moon.shadow.camera.left = -22; moon.shadow.camera.right = 22;
moon.shadow.camera.top = 24; moon.shadow.camera.bottom = -24;
moon.shadow.bias = -.0005;
scene.add(moon);
const warmFill = new THREE.PointLight(0xff7143, 32, 24);
warmFill.position.set(-4, 5, 15); scene.add(warmFill);

const mats = {};
function mat(name, color, roughness=.8, extra={}) {
  if (!mats[name]) mats[name] = new THREE.MeshStandardMaterial({ color, roughness, ...extra });
  return mats[name];
}
const asphalt = mat('asphalt', 0x292f30, .98);
const concrete = mat('concrete', 0x545754, .95);
const darkMetal = mat('darkMetal', 0x181e20, .58, { metalness: .48 });
const frameMat = mat('frame', 0xe9f0e2, .38, { metalness: .42 });
const acidMat = mat('acid', 0xd5ff3f, .32, { emissive: 0x344c05, emissiveIntensity: .65 });
const orangeMat = mat('orange', 0xff6035, .45, { emissive: 0x561606, emissiveIntensity: .32 });
const rubber = mat('rubber', 0x101314, .98);
const chrome = mat('chrome', 0x9ca9a5, .28, { metalness: .82 });
const skin = mat('skin', 0x996c51, .84);
const hoodie = mat('hoodie', 0xe2dfd0, .85);
const pants = mat('pants', 0x282e2d, .88);
const helmetMat = mat('helmet', 0xd5ff3f, .29, { metalness: .15 });
const emissiveWhite = new THREE.MeshBasicMaterial({ color: 0xe5f7c4 });
const windowMat = new THREE.MeshStandardMaterial({ color: 0x90b5ad, emissive: 0x496b66, emissiveIntensity: .65, roughness: .42 });
const warmWindowMat = new THREE.MeshStandardMaterial({ color: 0xffc478, emissive: 0x7d3d12, emissiveIntensity: .7 });

const boxGeo = new THREE.BoxGeometry(1,1,1);
function box(parent, name, size, position, material, cast=true) {
  const mesh = new THREE.Mesh(boxGeo, material);
  mesh.name = name; mesh.scale.set(...size); mesh.position.set(...position);
  mesh.castShadow = cast; mesh.receiveShadow = true; parent.add(mesh); return mesh;
}
function cylinderBetween(parent, a, b, radius, material, radial=8) {
  const av = new THREE.Vector3(...a), bv = new THREE.Vector3(...b);
  const delta = bv.clone().sub(av);
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, delta.length(), radial), material);
  mesh.position.copy(av.add(bv).multiplyScalar(.5));
  mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0), delta.normalize());
  mesh.castShadow = true; parent.add(mesh); return mesh;
}
function sphere(parent, radius, position, material, scale=[1,1,1], segments=12) {
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(radius, segments, Math.max(8, segments-2)), material);
  mesh.position.set(...position); mesh.scale.set(...scale); mesh.castShadow = true; parent.add(mesh); return mesh;
}
function torus(parent, radius, tube, position, material, segments=18) {
  const mesh = new THREE.Mesh(new THREE.TorusGeometry(radius,tube,8,segments),material);
  mesh.position.set(...position); mesh.rotation.y=Math.PI/2; mesh.castShadow=true; mesh.receiveShadow=true; parent.add(mesh); return mesh;
}

// A hand-built street trials bicycle and rider, made from lit geometry.
const bikeRoot = new THREE.Group(); scene.add(bikeRoot);
const bikeRig = new THREE.Group(); bikeRoot.add(bikeRig);
const bike = new THREE.Group(); bikeRig.add(bike);
const wheelRadius = .43, wheelZ = .73, wheelY = .48;
const wheels = [];
for (const z of [-wheelZ, wheelZ]) {
  const wh = new THREE.Group(); wh.position.set(0,wheelY,z); bike.add(wh); wheels.push(wh);
  torus(wh,wheelRadius,.045,[0,0,0],rubber,28);
  torus(wh,wheelRadius-.075,.014,[0,0,0],chrome,28);
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(.065,.065,.13,12), chrome);
  hub.rotation.z=Math.PI/2; wh.add(hub);
  for(let i=0;i<8;i++){
    const a=i*Math.PI/4;
    cylinderBetween(wh,[0,Math.cos(a)*.07,Math.sin(a)*.07],[0,Math.cos(a)*(wheelRadius-.06),Math.sin(a)*(wheelRadius-.06)],.008,chrome,5);
  }
}
const rear=[0,wheelY,-wheelZ], front=[0,wheelY,wheelZ], crank=[0,.55,-.05], seat=[0,1.08,-.28], head=[0,1.06,.48], steer=[0,1.27,.64];
// vivid frame triangle and fork
cylinderBetween(bike,rear,crank,.035,acidMat); cylinderBetween(bike,crank,seat,.035,acidMat);
cylinderBetween(bike,seat,rear,.035,acidMat); cylinderBetween(bike,seat,head,.035,frameMat);
cylinderBetween(bike,head,crank,.035,frameMat); cylinderBetween(bike,head,front,.024,chrome);
cylinderBetween(bike,front,steer,.03,chrome); cylinderBetween(bike,steer,[0,1.3,.46],.04,darkMetal);
cylinderBetween(bike,[0,1.3,.46],[-.34,1.3,.46],.035,darkMetal); cylinderBetween(bike,[0,1.3,.46],[.34,1.3,.46],.035,darkMetal);
cylinderBetween(bike,seat,[0,1.13,-.42],.03,darkMetal);
// cranks, pedals and chainring
const crankDisk = new THREE.Mesh(new THREE.CylinderGeometry(.16,.16,.035,16),darkMetal); crankDisk.rotation.z=Math.PI/2; crankDisk.position.set(0,.55,-.05); bike.add(crankDisk);
for (const side of [-1,1]) {
  cylinderBetween(bike,[side*.12,.55,-.05],[side*.12,.55,.18],.025,chrome,7);
  box(bike,'pedal',[.1,.035,.16],[side*.15,.55,.23],rubber);
}
cylinderBetween(bike,[-.04,.55,-.05],[-.04,.55,-.65],.012,darkMetal,6);
// rider pose, assembled around the pedals and bars
const rider = new THREE.Group(); bike.add(rider);
sphere(rider,.18,[0,1.64,.08],hoodie,[.79,1.1,.7]); // torso
sphere(rider,.16,[0,1.91,.12],helmetMat,[1,1,1]);
// helmet visor
const visor = new THREE.Mesh(new THREE.SphereGeometry(.12,12,8,0,Math.PI*2,0,Math.PI/2),darkMetal);
visor.position.set(0,1.91,.24); visor.rotation.x=Math.PI/2; rider.add(visor);
// limbs: stylized crouched racer, arms to bars, legs to pedals
cylinderBetween(rider,[0,1.72,.1],[-.23,1.48,.35],.075,hoodie);
cylinderBetween(rider,[-.23,1.48,.35],[-.16,1.3,.58],.052,hoodie);
cylinderBetween(rider,[0,1.72,.1],[.23,1.48,.35],.075,hoodie);
cylinderBetween(rider,[.23,1.48,.35],[.16,1.3,.58],.052,hoodie);
sphere(rider,.055,[-.16,1.3,.58],skin); sphere(rider,.055,[.16,1.3,.58],skin);
cylinderBetween(rider,[0,1.6,.02],[-.19,1.17,-.28],.09,pants);
cylinderBetween(rider,[-.19,1.17,-.28],[-.15,.63,-.02],.065,pants);
cylinderBetween(rider,[0,1.6,.02],[.19,1.17,-.28],.09,pants);
cylinderBetween(rider,[.19,1.17,-.28],[.15,.63,-.02],.065,pants);
box(rider,'shoe',[.18,.09,.22],[-.02,.58,.17],darkMetal); box(rider,'shoe',[.18,.09,.22],[.02,.58,-.16],darkMetal);

// asphalt uses a tiny procedural texture for aggregate and worn race paint.
function asphaltTexture() {
  const c=document.createElement('canvas'); c.width=256; c.height=256;
  const ctx=c.getContext('2d'); ctx.fillStyle='#303637'; ctx.fillRect(0,0,256,256);
  for(let i=0;i<4200;i++){const v=30+Math.random()*65;ctx.fillStyle=`rgba(${v},${v+3},${v+4},${Math.random()*.16})`;ctx.fillRect(Math.random()*256,Math.random()*256,Math.random()*2+1,Math.random()*2+1)}
  const tex=new THREE.CanvasTexture(c); tex.wrapS=tex.wrapT=THREE.RepeatWrapping; tex.repeat.set(2,90); tex.colorSpace=THREE.SRGBColorSpace; return tex;
}
asphalt.map=asphaltTexture(); asphalt.needsUpdate=true;
const road = new THREE.Mesh(new THREE.PlaneGeometry(12,760),asphalt);
road.rotation.x=-Math.PI/2; road.position.set(0,-.045,360); road.receiveShadow=true; scene.add(road);
const ground = new THREE.Mesh(new THREE.PlaneGeometry(320,800),mat('ground',0x1b2424,1));
ground.rotation.x=-Math.PI/2; ground.position.set(0,-.14,360); ground.receiveShadow=true; scene.add(ground);
// Concrete borders and modular dashed road paint.
for (const side of [-1,1]) {
  const curb=box(scene,'curb',[.34,.22,760],[side*6.15,.02,360],concrete,false);
  box(scene,'curb-stripe',[.12,.025,760],[side*5.96,.14,360],orangeMat,false);
  for(let z=8;z<760;z+=13) box(scene,'lane-dash',[.075,.012,4.7],[side*2.35,.012,z],mat('paint',0x8c9185,.85),false);
  for(let z=0;z<760;z+=5) box(scene,'edge-dash',[.13,.013,1.8],[side*5.7,.012,z],z%10===0?acidMat:emissiveWhite,false);
}
// Start stripe / course lane numbers.
for(let x=-5;x<=5;x+=1.2) box(scene,'start-mark',[.72,.015,.25],[x,.018,7],Math.round(x*10)%2?darkMetal:emissiveWhite,false);

// Industrial blocks and scattered lit windows frame a real, closed-off city course.
const buildingMats=[0x394342,0x353c3d,0x454947,0x2d3839].map((c,i)=>mat(`building${i}`,c,.95));
function makeBuilding(x,z,w,h,d,index) {
  const g=new THREE.Group(); g.position.set(x,0,z); scene.add(g);
  box(g,'brick-shell',[w,h,d],[0,h/2,0],buildingMats[index%buildingMats.length],false);
  box(g,'roof-lip',[w+.16,.16,d+.16],[0,h+.06,0],darkMetal,false);
  const front=x<0?1:-1;
  for(let floor=1;floor<h/1.65;floor++) for(let col=0;col<Math.floor(d/1.5);col++){
    if(floor%2===0||col%2===1||Math.random()<.32) continue;
    const light=Math.random()>.68?warmWindowMat:windowMat;
    const zoff=-d/2+.75+col*1.5;
    box(g,'window',[.045,.43,.58],[front*(w/2+.026),floor*1.35,zoff],light,false);
  }
  // occasional old fire escape and blocky rooftop equipment
  if(index%3===0){
    const metal=darkMetal;
    for(let fy=1.5;fy<h-1;fy+=2.6){
      box(g,'fire-escape',[.55,.055,d*.58],[front*(w/2+.31),fy,0],metal,false);
      cylinderBetween(g,[front*(w/2+.55),fy-.25,-d*.29],[front*(w/2+.55),fy+2.35,-d*.29],.035,chrome,6);
      cylinderBetween(g,[front*(w/2+.55),fy-.25,d*.29],[front*(w/2+.55),fy+2.35,d*.29],.035,chrome,6);
    }
  }
  return g;
}
for(let z=18,i=0;z<740;z+=26,i++){
  const height=10+Math.random()*12;
  makeBuilding(-14-Math.random()*7,z+Math.random()*5,8+Math.random()*5,height,15+Math.random()*9,i);
  makeBuilding(14+Math.random()*7,z+9,8+Math.random()*5,9+Math.random()*18,16+Math.random()*9,i+1);
}
// Streetlamp poles and amber pools of light, plus repeating event flags.
const lamps=[];
for(let z=5;z<720;z+=24){
  for(const s of [-1,1]){
    const x=s*7.7;
    cylinderBetween(scene,[x,0,z],[x,5.2,z],.085,darkMetal,8);
    cylinderBetween(scene,[x,5.2,z],[x-s*.72,5.55,z],.07,darkMetal,8);
    box(scene,'lamp-head',[.38,.13,.2],[x-s*.7,5.48,z],emissiveWhite,false);
    const glow=new THREE.PointLight(0xffbd76,17,10,2); glow.position.set(x-s*.7,5.15,z); scene.add(glow);
  }
  if(z%48===5){
    const s=z%96===5?-1:1, x=s*6.8;
    const flag=box(scene,'flag',[.04,.8,1.35],[x,4.35,z+6],z%96===5?acidMat:orangeMat,false);
    flag.rotation.y=s*.15;
  }
}
// Course ramps have physical-looking wedge silhouettes and bright side plates.
const rampDistances=[68,145,226,308,391,475,558];
const rampObjects=[];
function makeRamp(z,side=0){
  const g=new THREE.Group(); g.position.set(side,0,z); scene.add(g);
  const shape=new THREE.Shape(); shape.moveTo(-2.2,0); shape.lineTo(2.2,0); shape.lineTo(2.2,.22); shape.lineTo(-2.2,1.22); shape.lineTo(-2.2,0);
  const geo=new THREE.ExtrudeGeometry(shape,{depth:2.5,bevelEnabled:false});
  const body=new THREE.Mesh(geo,mat('rampbody',0x444a47,.68,{metalness:.18}));
  body.rotation.y=Math.PI/2; body.position.set(-1.25,.01,0); body.castShadow=true; body.receiveShadow=true; g.add(body);
  for(const s of [-1,1]){
    const plate=box(g,'ramp-stripe',[.07,.08,2.4],[s*2.15,.095,0],acidMat,false);
    plate.rotation.x=-.19;
  }
  for(let k=-1;k<=1;k++) box(g,'ramp-grip',[3.8,.025,.08],[0,.09,k*.58],darkMetal,false);
  rampObjects.push({z,side,group:g});
}
rampDistances.forEach((z,i)=>makeRamp(z,[0,-.8,.7,0,1,-.4,0][i]));

// Start/finish gantries and mid-course checkpoint arch.
function makeGate(z,label,finish=false){
  const g=new THREE.Group(); g.position.z=z; scene.add(g);
  for(const x of [-5.7,5.7]){
    box(g,'gate-post',[.18,5.2,.2],[x,2.6,0],darkMetal);
    box(g,'gate-glow',[.07,4.7,.06],[x+Math.sign(x)*.12,2.7,.04],finish?orangeMat:acidMat,false);
  }
  box(g,'gate-beam',[11.6,.24,.28],[0,5.08,0],darkMetal);
  box(g,'gate-banner',[8.7,.72,.16],[0,4.55,.1],finish?orangeMat:acidMat,false);
  const canvas=document.createElement('canvas');canvas.width=512;canvas.height=96;
  const c=canvas.getContext('2d');c.clearRect(0,0,512,96);c.fillStyle=finish?'#121719':'#121719';c.font='bold 54px Arial';c.textAlign='center';c.textBaseline='middle';c.fillText(label,256,49);
  const tex=new THREE.CanvasTexture(canvas);tex.colorSpace=THREE.SRGBColorSpace;
  const sign=new THREE.Mesh(new THREE.PlaneGeometry(8.7,.72),new THREE.MeshBasicMaterial({map:tex,transparent:true}));sign.position.set(0,4.55,.19);g.add(sign);
  if(finish){
    const bulbs=[];for(let x=-5;x<=5;x+=.5){const bulb=new THREE.Mesh(new THREE.SphereGeometry(.055,8,6),x%1===0?acidMat:emissiveWhite);bulb.position.set(x,5.3,0);g.add(bulb);bulbs.push(bulb)}
  }
  return g;
}
makeGate(11,'NIGHT SHIFT'); makeGate(320,'HALFWAY'); makeGate(632,'FINISH / 640M',true);
// Crowd silhouettes, barricades, camera tripods and sponsor boards add event scale.
const crowdMats=[0x6d6f66,0xff7048,0xb7c448,0x343b3b].map((c,i)=>mat(`crowdMat${i}`,c,.9));
const crowdBodyGeo=new THREE.CylinderGeometry(.13,.13,1,7), crowdHeadGeo=new THREE.SphereGeometry(.105,8,6);
const crowdBodies=new THREE.InstancedMesh(crowdBodyGeo,new THREE.MeshStandardMaterial({color:0xffffff,roughness:.9}),900);
const crowdHeads=new THREE.InstancedMesh(crowdHeadGeo,skin,900);crowdBodies.instanceMatrix.setUsage(THREE.StaticDrawUsage);crowdHeads.instanceMatrix.setUsage(THREE.StaticDrawUsage);
const dummy=new THREE.Object3D();let crowdCount=0;
for(let z=22;z<625;z+=18){
  for(const s of [-1,1]){
    box(scene,'barrier',[.45,.82,8],[s*7,.4,z],darkMetal,false);
    // Silhouettes are instanced so the packed spectator line stays lightweight.
    for(let i=0;i<6;i++){
      const cx=s*(7.8+Math.random()*1.25),cz=z-3+Math.random()*6,h=.8+Math.random()*.55;
      dummy.position.set(cx,.2+h/2,cz);dummy.scale.set(1,h,1);dummy.updateMatrix();crowdBodies.setMatrixAt(crowdCount,dummy.matrix);
      crowdBodies.setColorAt(crowdCount,new THREE.Color([0x6d6f66,0xff7048,0xb7c448,0x343b3b][Math.floor(Math.random()*4)]));
      dummy.position.set(cx,.2+h+.1,cz);dummy.scale.set(1,1,1);dummy.updateMatrix();crowdHeads.setMatrixAt(crowdCount,dummy.matrix);crowdCount++;
    }
    if(z%36===22){
      const board=box(scene,'sponsor-board',[.13,1.1,3],[s*8.6,1.6,z],z%72===22?acidMat:orangeMat,false);
      board.rotation.y=s*Math.PI/2;
      cylinderBetween(scene,[s*8.6,.15,z],[s*8.6,.95,z],.06,darkMetal,6);
    }
  }
}
crowdBodies.count=crowdCount;crowdHeads.count=crowdCount;crowdBodies.instanceMatrix.needsUpdate=true;crowdHeads.instanceMatrix.needsUpdate=true;scene.add(crowdBodies,crowdHeads);

// Distant elevated skyline and atmospheric colored event lighting.
const skylineMat=mat('skyline',0x202c2e,1);
for(let i=0;i<42;i++){
  const side=i%2?1:-1, z=i*19+5, w=8+Math.random()*12, h=17+Math.random()*31;
  const block=box(scene,'distant-tower',[w,h,w],[side*(32+Math.random()*15),h/2,z],skylineMat,false);
  block.material=skylineMat;
}
const blueGlow=new THREE.PointLight(0x49a8b7,35,42);blueGlow.position.set(9,8,45);scene.add(blueGlow);
const orangeGlow=new THREE.PointLight(0xff643b,26,34);orangeGlow.position.set(-10,6,104);scene.add(orangeGlow);

const MAX_DISTANCE=640;
const state={mode:'intro',time:0,distance:0,speed:0,x:0,xVel:0,y:0,vy:0,air:false,airTime:0,
  score:0,bestCombo:0,pending:0,tricks:[],held:new Set(),rampIndex:0,countdown:0,toastTimer:0,
  calloutTimer:0,crashes:0,scoreTravel:0,lean:0,airLean:0,actions:[],soundOn:true,lastTime:0};
const trickDefs={a:{name:'NO HANDER',base:420,axis:'roll'},s:{name:'BACKFLIP',base:680,axis:'pitch'},d:{name:'TAILWHIP',base:560,axis:'yaw'}};
let audioContext=null;
function blip(freq=440,duration=.09,volume=.05){
  if(!state.soundOn)return;
  try{
    audioContext??=new (window.AudioContext||window.webkitAudioContext)();
    if(audioContext.state==='suspended')audioContext.resume();
    const osc=audioContext.createOscillator(),gain=audioContext.createGain();
    osc.type='triangle';osc.frequency.setValueAtTime(freq,audioContext.currentTime);
    osc.frequency.exponentialRampToValueAtTime(Math.max(80,freq*.65),audioContext.currentTime+duration);
    gain.gain.setValueAtTime(volume,audioContext.currentTime);gain.gain.exponentialRampToValueAtTime(.001,audioContext.currentTime+duration);
    osc.connect(gain);gain.connect(audioContext.destination);osc.start();osc.stop(audioContext.currentTime+duration);
  }catch{}
}
function showToast(text,duration=1.6){ui.toast.textContent=text;ui.toast.classList.add('show');state.toastTimer=duration;}
function showTrick(def,points){ui.trickName.textContent=def.name;ui.trickPoints.textContent=`+${Math.round(points).toLocaleString()}`;ui.trickCallout.classList.add('show');state.calloutTimer=.9;}
function refreshScore(){ui.score.textContent=Math.floor(state.score).toString().padStart(6,'0');}
function addScore(amount,label=''){
  state.score+=amount;refreshScore();ui.scoreFlash.textContent=`+${Math.round(amount).toLocaleString()}`;ui.scoreFlash.classList.add('show');
  setTimeout(()=>ui.scoreFlash.classList.remove('show'),700);if(label)showTrick({name:label},amount);
}
function startSession(){
  if(state.mode==='countdown'||state.mode==='playing')return;
  state.mode='countdown';state.countdown=3;state.time=0;state.distance=0;state.speed=0;state.x=0;state.xVel=0;state.y=0;state.vy=0;state.air=false;state.airTime=0;
  state.score=0;state.bestCombo=0;state.pending=0;state.tricks=[];state.rampIndex=0;state.scoreTravel=0;state.lean=0;state.airLean=0;state.actions=[];state.crashes=0;
  bikeRoot.position.set(0,0,0);bikeRig.rotation.set(0,0,0);
  ui.intro.classList.add('is-leaving');ui.result.classList.add('hidden');ui.hud.classList.remove('hidden');ui.controls.classList.remove('hidden');
  ui.mobile.classList.toggle('hidden',innerWidth>760);ui.countdown.classList.remove('hidden');ui.countdownNumber.textContent='3';ui.footer.textContent='SESSION LIVE';
  ui.bestCombo.textContent='—';ui.comboBoost.textContent='x1.0';ui.progress.style.width='0%';ui.distance.innerHTML='0 M <b>·</b> 640 M';ui.airMeter.classList.remove('active');refreshScore();blip(520,.12);
}
function finishSession(){
  state.mode='finished';ui.countdown.classList.add('hidden');ui.controls.classList.add('hidden');ui.mobile.classList.add('hidden');ui.airMeter.classList.remove('active');
  ui.finalScore.textContent=Math.floor(state.score).toLocaleString();ui.finalCombo.textContent=state.bestCombo?`x${state.bestCombo.toFixed(1)}`:'—';
  ui.finalRank.textContent=state.score>15000?'S':state.score>9000?'A':state.score>4500?'B':'C';ui.result.classList.remove('hidden');ui.footer.textContent='RUN COMPLETE';blip(740,.2,.08);
}
function bail(reason){
  if(state.mode!=='playing')return;
  state.mode='crashed';state.crashes++;ui.flash.classList.remove('hit');void ui.flash.offsetWidth;ui.flash.classList.add('hit');
  state.vy=0;state.y=0;state.air=false;state.actions=[];state.pending=0;state.tricks=[];ui.airMeter.classList.remove('active');
  ui.hud.classList.add('hidden');ui.controls.classList.add('hidden');ui.mobile.classList.add('hidden');ui.footer.textContent='WIPEOUT';showToast(reason,2);blip(105,.26,.1);
  setTimeout(()=>{
    if(state.mode!=='crashed')return;
    state.mode='playing';state.x=THREE.MathUtils.clamp(state.x,-2.8,2.8);state.xVel=0;state.y=0;state.vy=0;state.air=false;state.speed=8;
    bikeRoot.position.y=0;bikeRig.rotation.set(0,0,0);ui.hud.classList.remove('hidden');ui.controls.classList.remove('hidden');ui.mobile.classList.toggle('hidden',innerWidth>760);ui.footer.textContent='BACK IN THE RUN';showToast('KEEP IT MOVING — NO RESET',1.8);
  },1250);
}
function popAir(manual=false){
  if(state.mode!=='playing'||state.air)return;
  state.air=true;state.airTime=0;state.vy=manual?6.6:6.1;state.pending=0;state.tricks=[];state.actions=[];state.airLean=0;
  ui.airMeter.classList.add('active');showToast(manual?'PUMP POP!':'SEND IT!',.75);blip(390,.1);
}
function doTrick(key){
  if(state.mode!=='playing'||!state.air)return;
  const def=trickDefs[key];if(!def)return;
  if(state.actions.filter(a=>a.elapsed<a.duration).length>=2){showToast('HOLD IT TOGETHER',.6);return;}
  const mult=1+state.tricks.length*.45;
  const value=def.base*mult*(1+Math.min(state.airTime,1.2)*.3);
  state.pending+=value;state.tricks.push(def.name);state.actions.push({axis:def.axis,elapsed:0,duration:.72});
  showTrick(def,value);blip(def.base>600?620:490,.11,.045);
}
function land(){
  state.air=false;ui.airMeter.classList.remove('active');
  const clean=Math.abs(state.airLean)<.78&&Math.abs(state.x)<4.8;
  if(!clean){bail('BAD LANDING — FIND YOUR BALANCE');return;}
  if(state.tricks.length){
    const airtimeBonus=Math.round(state.airTime*260), total=Math.round(state.pending+airtimeBonus+state.tricks.length*180);
    state.bestCombo=Math.max(state.bestCombo,1+state.tricks.length*.55+Math.min(state.airTime,1)*.25);
    addScore(total);ui.bestCombo.textContent=`x${state.bestCombo.toFixed(1)}`;ui.comboBoost.textContent=`x${state.bestCombo.toFixed(1)}`;
    showToast(`CLEAN LANDING  ·  ${state.tricks.length} TRICK${state.tricks.length>1?'S':''}`,1.15);blip(680,.13,.06);
  }else{showToast('CLEAN LANDING',.65);}
  state.pending=0;state.tricks=[];state.airLean*=.35;state.vy=0;
}
function keyDown(event){
  const key=event.key.toLowerCase();
  if(['arrowleft','arrowright','arrowup','arrowdown',' '].includes(key))event.preventDefault();
  if((key==='enter'||key===' ')&&state.mode==='intro'){startSession();return;}
  if(key==='enter'&&state.mode==='finished'){startSession();return;}
  if(state.mode==='intro'||state.mode==='finished')return;
  state.held.add(key);
  if(key===' '&&state.mode==='playing')popAir(true);
  if(['a','s','d'].includes(key)&&!event.repeat)doTrick(key);
}
function keyUp(event){state.held.delete(event.key.toLowerCase());}
window.addEventListener('keydown',keyDown);window.addEventListener('keyup',keyUp);
$('start-button').addEventListener('click',startSession);$('retry-button').addEventListener('click',startSession);
ui.sound.addEventListener('click',()=>{state.soundOn=!state.soundOn;ui.sound.classList.toggle('muted',!state.soundOn);ui.sound.querySelector('span:last-child').textContent=state.soundOn?'SOUND ON':'SOUND OFF';if(state.soundOn)blip(520,.1)});
for(const button of document.querySelectorAll('[data-control]')){
  const keyMap={left:'arrowleft',right:'arrowright',jump:' ',trick1:'a',trick2:'s',trick3:'d'};
  const down=e=>{e.preventDefault();const key=keyMap[button.dataset.control];state.held.add(key);if(key===' ')popAir(true);else if(['a','s','d'].includes(key))doTrick(key)};
  const up=e=>{e.preventDefault();state.held.delete(keyMap[button.dataset.control])};
  button.addEventListener('pointerdown',down);button.addEventListener('pointerup',up);button.addEventListener('pointercancel',up);button.addEventListener('pointerleave',up);
}

const clock=new THREE.Clock();
function update(dt){
  state.time+=dt;
  if(state.toastTimer>0){state.toastTimer-=dt;if(state.toastTimer<=0)ui.toast.classList.remove('show');}
  if(state.calloutTimer>0){state.calloutTimer-=dt;if(state.calloutTimer<=0)ui.trickCallout.classList.remove('show');}
  if(state.mode==='countdown'){
    state.countdown-=dt;
    const next=Math.max(1,Math.ceil(state.countdown));
    if(state.countdown>0&&ui.countdownNumber.textContent!==String(next)){ui.countdownNumber.textContent=String(next);blip(390+next*65,.12)}
    if(state.countdown<=0){state.mode='playing';ui.countdownNumber.textContent='GO';blip(780,.2,.08);setTimeout(()=>ui.countdown.classList.add('hidden'),420);}
  }
  if(state.mode==='playing'){
    state.speed=THREE.MathUtils.damp(state.speed,18.3,1.35,dt);
    state.distance=Math.min(MAX_DISTANCE,state.distance+state.speed*dt);
    bikeRoot.position.z=state.distance;
    const steer=(state.held.has('arrowright')?1:0)-(state.held.has('arrowleft')?1:0);
    const targetVel=steer*5.2;
    state.xVel=THREE.MathUtils.damp(state.xVel,targetVel,5.6,dt);
    state.x=THREE.MathUtils.clamp(state.x+state.xVel*dt,-5.7,5.7);
    if(state.air){
      state.airTime+=dt;state.y+=state.vy*dt;state.vy-=11.5*dt;
      const targetLean=steer*.68;state.airLean=THREE.MathUtils.damp(state.airLean,targetLean,3.8,dt);
      if(state.y<=0&&state.vy<0){state.y=0;land();}
      ui.airFill.style.width=`${THREE.MathUtils.clamp(50+state.airLean*45,0,100)}%`;
      ui.airState.textContent=Math.abs(state.airLean)>.62?'TILTED':'LEVEL';
      ui.airState.style.color=Math.abs(state.airLean)>.62?'#ff6939':'#d5ff3f';
    }else{
      state.y=Math.sin(state.time*12)*.018;
      if(state.rampIndex<rampDistances.length&&state.distance>=rampDistances[state.rampIndex]-2.15){popAir(false);state.rampIndex++;}
    }
    if(Math.abs(state.x)>5.25){bail('OFF THE LINE — STEER BACK');}
    state.scoreTravel+=state.speed*dt;
    if(state.scoreTravel>=10){const earned=Math.floor(state.scoreTravel/10)*10;state.scoreTravel%=10;state.score+=earned;refreshScore();}
    if(state.distance>=MAX_DISTANCE)finishSession();
    ui.progress.style.width=`${Math.min(100,state.distance/MAX_DISTANCE*100)}%`;
    ui.distance.innerHTML=`${Math.floor(state.distance)} M <b>·</b> 640 M`;
  }
  const pitchActions=0,rollActions=0,yawActions=0;
  let pitchSpin=pitchActions,rollSpin=rollActions,yawSpin=yawActions;
  for(const action of state.actions){
    action.elapsed+=dt;const progress=Math.min(1,action.elapsed/action.duration),spin=progress*Math.PI*2;
    if(action.axis==='pitch')pitchSpin+=spin;
    if(action.axis==='roll')rollSpin+=spin;
    if(action.axis==='yaw')yawSpin+=spin;
  }
  state.actions=state.actions.filter(a=>a.elapsed<a.duration);
  bikeRoot.position.x=THREE.MathUtils.damp(bikeRoot.position.x,state.x,8,dt);
  bikeRoot.position.y=state.y;
  bikeRig.rotation.set(pitchSpin+(state.air?state.airLean*.12:0),yawSpin,rollSpin+(state.air?state.airLean*.55:0));
  bikeRig.rotation.z+=state.mode==='playing'&&!state.air?-state.xVel*.025:0;
  for(const wheel of wheels)wheel.rotation.x+=state.speed*dt/wheelRadius;

  // Smooth over-the-shoulder pursuit camera with gentle speed bob.
  const cameraTarget=new THREE.Vector3(state.x*.62+3.1,4.15+state.y*.32,state.distance-8.8);
  camera.position.lerp(cameraTarget,1-Math.exp(-dt*2.15));
  const lookTarget=new THREE.Vector3(state.x*.72,1.22+state.y,state.distance+4.8);
  camera.lookAt(lookTarget);
}
function render(){
  requestAnimationFrame(render);
  const dt=Math.min(clock.getDelta(),.045);
  update(dt);
  renderer.render(scene,camera);
}
window.addEventListener('resize',()=>{
  camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight);renderer.setPixelRatio(Math.min(devicePixelRatio,1.7));
  if(state.mode==='playing'||state.mode==='countdown')ui.mobile.classList.toggle('hidden',innerWidth>760);
});
render();
