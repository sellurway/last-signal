import * as THREE from 'three';
const $=id=>document.getElementById(id);
window.addEventListener('error',e=>{const msg=e.message||'Unknown game error';console.error('THE HOLLOW WARD runtime error:',e.error||msg);const intro=$('intro');if(intro)intro.textContent='GAME ERROR: '+msg+' — refresh the page. Open the browser console for details.';});
window.addEventListener('unhandledrejection',e=>{const msg=e.reason?.message||String(e.reason||'Unknown loading error');console.error('THE HOLLOW WARD loading error:',e.reason);const intro=$('intro');if(intro)intro.textContent='GAME LOADING ERROR: '+msg+' — refresh the page.';});
const scene=new THREE.Scene();scene.background=new THREE.Color(0x303936);scene.fog=new THREE.Fog(0x202522,24,78);
const camera=new THREE.PerspectiveCamera(76,innerWidth/innerHeight,.08,90);
const renderer=new THREE.WebGLRenderer({antialias:true});renderer.setClearColor(0x303936,1);renderer.setSize(innerWidth,innerHeight);renderer.setPixelRatio(Math.min(devicePixelRatio,1.65));renderer.domElement.style.position='fixed';renderer.domElement.style.inset='0';renderer.domElement.style.zIndex='1';renderer.domElement.style.width='100vw';renderer.domElement.style.height='100vh';renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.45;document.body.appendChild(renderer.domElement);
const hemi=new THREE.HemisphereLight(0xd8e4df,0x514b43,2.15);scene.add(hemi);
const ambient=new THREE.PointLight(0xc3d8ce,5.2,42);ambient.position.set(0,2.8,8.5);scene.add(ambient);
const corridorFill=new THREE.PointLight(0xb6c8bd,3.2,30);corridorFill.position.set(0,2.65,0);scene.add(corridorFill);
const spawnFill=new THREE.SpotLight(0xd9e4d8,95,34,Math.PI/3,.5,1.1);spawnFill.position.set(0,2.85,10);spawnFill.target.position.set(0,.7,2);scene.add(spawnFill,spawnFill.target);
const player={x:0,y:1.65,z:10,yaw:0,pitch:0,speed:0,crouch:false,flash:true,battery:100,keys:{},items:new Set(),alive:true,locked:false};
camera.position.set(player.x,player.y,player.z);
const mat=(color,rough=.9,metal=0)=>new THREE.MeshStandardMaterial({color,roughness:rough,metalness:metal});
const wallMat=mat(0x65716d),floorMat=mat(0x555d59),tileMat=mat(0x727c77),darkMat=mat(0x090d0d),rust=mat(0x4b2520),cloth=mat(0x9ba6a0),skin=mat(0x9a887a);
const colliders=[];
function block(x,y,z,w,h,d,m,collide=true){const o=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),m);o.position.set(x,y,z);o.castShadow=true;o.receiveShadow=true;scene.add(o);if(collide)colliders.push({x,z,w,d,mesh:o});return o}
function point(x,y,z,c,intensity,dist){const l=new THREE.PointLight(c,intensity,dist);l.position.set(x,y,z);scene.add(l);return l}
function room(x,z,w,d){block(x,-.15,z,w,.3,d,floorMat,false);block(x,3.15,z,w,.3,d,wallMat,false);block(x-w/2,1.5,z,.25,3,d,wallMat);block(x+w/2,1.5,z,.25,3,d,wallMat);const gap=2.35,seg=(w-gap)/2;for(const side of [-1,1]){block(x+side*(gap/2+seg/2),1.5,z-d/2,seg,3,.25,wallMat);block(x+side*(gap/2+seg/2),1.5,z+d/2,seg,3,.25,wallMat)}}
// Connected hospital layout: ward -> patient wing -> surgery -> basement -> exit
room(0,8,10,12);room(0,-5,10,14);room(0,-20,12,16);room(0,-37,10,16);room(0,-52,12,14);
// Keep the center of each doorway open; progression doors below control access.
for(let z of [8,-5,-20,-37,-52]){for(let x of [-3.8,3.8]){block(x,2.95,z,1.2,.12,1.2,mat(0x68706b));point(x,2.7,z,0x9aaca1,.55,7)}}
function bed(x,z){block(x,.45,z,2.4,.25,4,mat(0x525b59));block(x, .72,z-1.35,2.2,.25,1.2,cloth);block(x,1.02,z-1.45,.7,.35,.7,skin)}

function cabinet(x,z){block(x,1.1,z,1.1,2.2,.8,mat(0x4a504c));block(x,1.1,z-.42,1,.06,.04,rust,false)}

function sign(text,x,z){const c=document.createElement('canvas');c.width=512;c.height=128;const g=c.getContext('2d');g.fillStyle='#161b1a';g.fillRect(0,0,512,128);g.fillStyle='#c1c4b8';g.font='bold 42px Arial';g.fillText(text,22,80);const t=new THREE.CanvasTexture(c);const o=new THREE.Mesh(new THREE.PlaneGeometry(3, .75),new THREE.MeshBasicMaterial({map:t}));o.position.set(x,2.5,z);scene.add(o)}
sign('EMERGENCY WARD',0,2.82);sign('PATIENT WING',0,-12.82);sign('SURGICAL BLOCK',0,-28.82);sign('BASEMENT',0,-45.82);
const ceilingLights=[];
const hospitalBeds=[];for(let z of [8,-5,-20,-37,-52]){const l=point(0,2.65,z,0x9bb2a6,.8,9);ceilingLights.push(l)}
// Doorway blockers are controlled by progression
const door1=block(0,1.4,1,2.05,2.8,.18,rust);const door2=block(0,1.4,-12,2.05,2.8,.18,rust);const door3=block(0,1.4,-28,2.05,2.8,.18,rust);const door4=block(0,1.4,-45,2.05,2.8,.18,rust);
function removeCollider(mesh){const i=colliders.findIndex(c=>c.mesh===mesh);if(i>=0)colliders.splice(i,1);scene.remove(mesh)}

// ===== ENVIRONMENT DETAIL PASS: furnished hospital, not empty grey boxes =====
function detailBox(parent,x,y,z,w,h,d,m){const o=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),m);o.position.set(x,y,z);o.castShadow=true;o.receiveShadow=true;parent.add(o);return o}
function detailCyl(parent,x,y,z,rt,rb,h,m,n=12){const o=new THREE.Mesh(new THREE.CylinderGeometry(rt,rb,h,n),m);o.position.set(x,y,z);o.castShadow=true;o.receiveShadow=true;parent.add(o);return o}
const tileTexture=(()=>{const c=document.createElement('canvas');c.width=c.height=512;const g=c.getContext('2d');g.fillStyle='#777f78';g.fillRect(0,0,512,512);for(let y=0;y<512;y+=128)for(let x=0;x<512;x+=128){g.strokeStyle='#a8aea3';g.lineWidth=4;g.strokeRect(x+2,y+2,124,124)}for(let i=0;i<3000;i++){g.fillStyle='rgba(25,30,26,'+(Math.random()*.12)+')';g.fillRect(Math.random()*512,Math.random()*512,2,2)}const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(2,2);t.colorSpace=THREE.SRGBColorSpace;return t})();
const plasterTexture=(()=>{const c=document.createElement('canvas');c.width=c.height=512;const g=c.getContext('2d');g.fillStyle='#788078';g.fillRect(0,0,512,512);for(let i=0;i<11000;i++){g.fillStyle='rgba(20,28,24,'+(Math.random()*.13)+')';g.fillRect(Math.random()*512,Math.random()*512,1+Math.random()*4,1+Math.random()*4)}const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(2,1);return t})();
const tiled=new THREE.MeshStandardMaterial({map:tileTexture,roughness:.88});
const plaster=new THREE.MeshStandardMaterial({map:plasterTexture,roughness:.97});
const metal=mat(0x89938e,.32,.68),metalDark=mat(0x3c4642,.5,.6),wood=mat(0x493b31,.86),mattress=mat(0xa6afa7,.96),curtainMat=mat(0x64766e,.99),glassMat=new THREE.MeshStandardMaterial({color:0x78949a,metalness:.35,roughness:.2,transparent:true,opacity:.42});
function pipe(x,z,h=2.7){detailCyl(scene,x,h/2,z,.055,.055,h,metalDark,10);for(let y=.4;y<h;y+=.8)detailCyl(scene,x,y,z,.09,.09,.07,metal,10)}
function bedDetailed(x,z,rot=0){
 const g=new THREE.Group();g.position.set(x,0,z);g.rotation.y=rot;scene.add(g);
 detailBox(g,0,.57,0,2.35,.15,3.6,metalDark);detailBox(g,0,.72,0,2.2,.16,3.4,mattress);
 detailBox(g,0,.9,-1.25,2.04,.24,1.08,mat(0xb2b5aa));detailBox(g,0,1.03,-1.44,.74,.24,.58,mat(0xc2c2b4));
 detailBox(g,0,1.48,1.65,2.4,.08,.1,metal);
 for(const sx of [-1,1]){for(const sz of [-1,1])detailCyl(g,sx*1.15,.35,sz*1.48,.04,.04,.55,metal,8);detailCyl(g,sx*1.15,.12,sz*1.48,.12,.12,.08,metalDark,12)}
 detailBox(g,0,.95,-.05,1.8,.025,1.3,mat(0x818c84));return g;
}
function bedside(x,z){
 const g=new THREE.Group();g.position.set(x,0,z);scene.add(g);detailBox(g,0,.47,0,.74,.85,.7,wood);detailBox(g,0,.91,0,.8,.08,.76,metalDark);
 detailBox(g,0,.56,.36,.58,.22,.025,mat(0x777267));detailBox(g,0,.28,.36,.58,.04,.025,metal);
 detailBox(g,0,1.08,-.08,.43,.24,.4,mat(0xe2d9c6));detailCyl(g,.25,.96,.25,.045,.045,.1,metal,10);
}
function desk(x,z){
 const g=new THREE.Group();g.position.set(x,0,z);scene.add(g);detailBox(g,0,1.04,0,2.3,.14,.88,wood);
 for(const sx of [-.9,.9])detailBox(g,sx,.52,0,.17,1,.7,wood);
 detailBox(g,.4,1.4,-.2,.82,.55,.12,mat(0x202927));detailBox(g,.4,1.4,-.125,.7,.42,.012,new THREE.MeshBasicMaterial({color:0x17483e,emissive:0x1b594a,emissiveIntensity:.85}));
 detailBox(g,.4,1.1,-.2,.08,.18,.08,metal);detailBox(g,.4,1.02,-.2,.44,.04,.28,metalDark);
 detailBox(g,-.45,1.14,.12,.52,.025,.38,mat(0xd4cdbd));
}
function chair(x,z,rot=0){
 const g=new THREE.Group();g.position.set(x,0,z);g.rotation.y=rot;scene.add(g);
 detailBox(g,0,.58,0,.72,.12,.7,mattress);detailBox(g,0,1.02,-.28,.72,.86,.12,metalDark);
 for(const sx of [-.3,.3])for(const sz of [-.28,.28])detailCyl(g,sx,.31,sz,.035,.035,.55,metal,8);
 detailCyl(g,0,.25,0,.055,.055,.4,metal,10);
}
function trolley(x,z){
 const g=new THREE.Group();g.position.set(x,0,z);scene.add(g);detailBox(g,0,.72,0,1.2,.08,.65,metal);detailBox(g,0,.25,0,1.2,.08,.65,metal);
 for(const sx of [-.53,.53])for(const sz of [-.25,.25]){detailCyl(g,sx,.48,sz,.025,.025,.5,metal,8);detailCyl(g,sx,.12,sz,.09,.09,.1,mat(0x171b1a),10)}
 detailBox(g,-.2,.82,0,.25,.08,.24,mat(0xc1c2b4));detailCyl(g,.25,.91,0,.09,.09,.12,mat(0x727b76),12);
}
function ivStand(x,z){
 const g=new THREE.Group();g.position.set(x,0,z);scene.add(g);detailCyl(g,0,1.04,0,.025,.025,1.9,metal,10);
 for(let i=0;i<4;i++){const a=i*Math.PI/2;detailCyl(g,Math.cos(a)*.27,.11,Math.sin(a)*.27,.025,.025,.18,metal,8);detailCyl(g,Math.cos(a)*.27,.05,Math.sin(a)*.27,.07,.07,.07,metalDark,10)}
 detailBox(g,0,2,0,.66,.035,.035,metal);const bag=new THREE.Mesh(new THREE.SphereGeometry(.17,12,12),new THREE.MeshStandardMaterial({color:0xc5d4ca,transparent:true,opacity:.68}));bag.position.set(.12,1.77,0);g.add(bag);
}
function wheelchair(x,z,rot=0){
 const g=new THREE.Group();g.position.set(x,0,z);g.rotation.y=rot;scene.add(g);
 for(const sx of [-.42,.42]){const w=new THREE.Mesh(new THREE.TorusGeometry(.38,.045,8,24),metalDark);w.position.set(sx,.46,0);w.rotation.y=Math.PI/2;g.add(w)}
 detailBox(g,0,.62,0,.68,.1,.7,mattress);detailBox(g,0,1.04,-.28,.68,.82,.1,metalDark);
 for(const sx of [-.3,.3])detailCyl(g,sx,.3,.28,.03,.03,.55,metal,8);
 detailBox(g,0,.16,.5,.58,.07,.28,metal);
}
function windowPanel(x,y,z,w=1.45){
 detailBox(scene,x,y,z,w+.18,1.55,.12,metalDark);const p=new THREE.Mesh(new THREE.PlaneGeometry(w,1.34),glassMat);p.position.set(x,y,z-.075);scene.add(p);
 for(let i=-1;i<=1;i++)detailBox(scene,x+i*w/3,y,z-.1,.025,1.4,.04,metalDark);
}
function clockFace(x,y,z){
 const face=new THREE.Mesh(new THREE.CircleGeometry(.27,24),mat(0xd4d0c3));face.position.set(x,y,z);scene.add(face);
 const rim=new THREE.Mesh(new THREE.TorusGeometry(.3,.035,8,24),metalDark);rim.position.set(x,y,z-.02);scene.add(rim);
 detailBox(scene,x,y,z-.05,.018,.19,.02,mat(0x222725));detailBox(scene,x+.06,y-.06,z-.05,.12,.018,.02,mat(0x222725));
}
function curtain(x,z){
 detailCyl(scene,x,2.36,z,.025,.025,2.5,metal,8);
 for(let i=0;i<7;i++){const p=detailBox(scene,x,1.5,z-1.05+i*.34,.34,1.7,.025,curtainMat);p.rotation.y=i%2?-.03:.03}
}
function bin(x,z){detailCyl(scene,x,.42,z,.27,.23,.78,mat(0x53625c),16);detailCyl(scene,x,.83,z,.29,.29,.08,metalDark,16)}
function wallCabinet(x,z){detailBox(scene,x,.95,z,1.12,1.5,.16,mat(0x52605a));detailBox(scene,x,.95,z-.1,1.02,1.37,.035,mat(0x9da69c));for(let i=0;i<3;i++)detailBox(scene,x-.32+i*.32,.95,z-.13,.02,1.1,.02,metalDark)}
function dressHospital(){
 // Seamless tiled floor overlays make the rooms read as a real clinical space.
 for(const [x,z,w,d] of [[0,8,9.5,11.5],[0,-5,9.5,13.5],[0,-20,11.5,15.5],[0,-37,9.5,15.5],[0,-52,11.5,13.5]]){
  const floor=new THREE.Mesh(new THREE.PlaneGeometry(w,d),tiled);floor.rotation.x=-Math.PI/2;floor.position.set(x,.012,z);floor.receiveShadow=true;scene.add(floor);
 }
 hospitalBeds.push(bedDetailed(-3.15,7.1,.03),bedDetailed(3.1,-5.2,Math.PI),bedDetailed(-3.3,-18.9,.02),bedDetailed(3.25,-21.2,Math.PI),bedDetailed(-3.1,-36.5,0),bedDetailed(3.1,-51.4,Math.PI));
 bedside(-4.25,5.5);bedside(4.2,-3.6);bedside(-4.2,-17.4);
 ivStand(-2.1,5.6);ivStand(2.1,-6.5);ivStand(-2.1,-20.2);ivStand(2.1,-35.2);
 curtain(-1.75,6.6);curtain(1.75,-5.2);curtain(-1.75,-19.1);
 desk(3.4,2.2);chair(3.2,3.4,Math.PI);desk(-3.5,-10.1);chair(-3.2,-8.7);
 trolley(-2.9,-24);trolley(2.8,-33.5);wheelchair(-3.9,-6.5,-.3);wheelchair(4,-17.5,Math.PI);
 const lamp=new THREE.Group();lamp.position.set(0,2.5,-20);scene.add(lamp);detailCyl(lamp,0,.25,0,.045,.045,.5,metalDark,10);
 const dish=new THREE.Mesh(new THREE.CylinderGeometry(.52,.62,.16,24),metal);dish.position.y=-.12;lamp.add(dish);
 for(let i=0;i<8;i++){const a=i*Math.PI/4;const b=new THREE.Mesh(new THREE.SphereGeometry(.055,8,8),new THREE.MeshBasicMaterial({color:0xe3eddb}));b.position.set(Math.cos(a)*.37,-.21,Math.sin(a)*.37);lamp.add(b)}
 // Generator cabinet with switches, gauges and exposed pipework
 const machine=new THREE.Group();machine.position.set(-3.3,0,-38);scene.add(machine);
 detailBox(machine,0,1.05,0,1.7,2.1,.9,mat(0x35443e));detailBox(machine,0,1.12,.48,1.35,1.35,.06,metalDark);
 for(let i=0;i<4;i++){detailCyl(machine,-.48+i*.32,1.12,.54,.09,.09,.08,mat(i===1?0x9a3b2e:0x64776c),12)}
 detailBox(machine,0,1.9,.55,.55,.16,.06,mat(0x101716));detailBox(machine,0,1.9,.51,.4,.08,.02,new THREE.MeshBasicMaterial({color:0x9b332b,emissive:0x8d211b,emissiveIntensity:1}));
 for(const x of [-4.3,4.3])pipe(x,-38,2.9);
 for(const x of [-4.82,4.82]){wallCabinet(x,8);pipe(x*.96,8,2.5)}
 wallCabinet(-4.82,-5);wallCabinet(4.82,-20);wallCabinet(-4.82,-37);wallCabinet(5.82,-52);
 windowPanel(-4.82,1.9,5.8,1.25);windowPanel(4.82,1.9,-5.7,1.25);windowPanel(-5.82,1.9,-20.8,1.45);
 clockFace(-4.82,2.55,9.7);clockFace(4.82,2.55,-3.2);bin(-4.1,9.5);bin(4.15,-10);bin(-4.2,-30);
 for(const z of [8,-5,-20,-37,-52]){
  for(const x of [-3.3,0,3.3])detailBox(scene,x,3.02,z,2.8,.12,1.2,mat(0x858d83));
  detailBox(scene,0,2.82,z,2.1,.09,.42,new THREE.MeshBasicMaterial({color:0xc7d8cd}));
  const fill= new THREE.PointLight(0xd3e9dd,2.4,13);fill.position.set(0,2.55,z);scene.add(fill);ceilingLights.push(fill);
 }
}
dressHospital();

/* ===== FULL-SCALE 3D SCENE PASS: staff, patients, sculptures and clinical clutter ===== */
const figureMats={
  coat:mat(0xb9c4bc,.94),scrubs:mat(0x263d3a,.95),blue:mat(0x344c5a,.95),
  trousers:mat(0x202725,.96),shoe:mat(0x111615,.8),hair:mat(0x211c19,.98),
  paleSkin:mat(0x9d887b,.98),mask:mat(0xc8d0c8,.9),white:mat(0xd4d8cf,.9),
  red:mat(0x6b2925,.9),rubber:mat(0x252c29,.95)
};
const movingFigures=[];
function capsuleBetween(parent,a,b,r,m){
 const A=new THREE.Vector3(...a),B=new THREE.Vector3(...b),v=new THREE.Vector3().subVectors(B,A);
 const mesh=new THREE.Mesh(new THREE.CapsuleGeometry(r,Math.max(.02,v.length()-r*2),4,8),m);
 mesh.position.copy(A).add(B).multiplyScalar(.5);mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),v.normalize());mesh.castShadow=true;mesh.receiveShadow=true;parent.add(mesh);return mesh;
}
function makeStaff(x,z,kind='nurse',yaw=0,pose='standing'){
 const g=new THREE.Group();g.position.set(x,0,z);g.rotation.y=yaw;scene.add(g);
 const isPatient=kind==='patient',uniform=isPatient?figureMats.blue:kind==='surgeon'?figureMats.scrubs:figureMats.coat;
 const torso=new THREE.Mesh(new THREE.CapsuleGeometry(.29,.62,5,10),uniform);torso.position.y=1.16;torso.castShadow=true;g.add(torso);
 const neck=new THREE.Mesh(new THREE.CylinderGeometry(.085,.1,.16,10),figureMats.paleSkin);neck.position.y=1.64;g.add(neck);
 const headG=new THREE.Group();headG.position.set(0,1.91,0);g.add(headG);
 const head=new THREE.Mesh(new THREE.SphereGeometry(.205,16,12),figureMats.paleSkin);head.scale.set(.88,1.12,.9);headG.add(head);
 const hair=new THREE.Mesh(new THREE.SphereGeometry(.212,14,10,0,Math.PI*2,0,Math.PI*.58),figureMats.hair);hair.position.y=.045;headG.add(hair);
 const eyeMat=new THREE.MeshBasicMaterial({color:0x171716});
 for(const ex of [-.075,.075]){const eye=new THREE.Mesh(new THREE.SphereGeometry(.018,8,6),eyeMat);eye.position.set(ex,.015,-.178);headG.add(eye)}
 const nose=new THREE.Mesh(new THREE.ConeGeometry(.035,.09,6),figureMats.paleSkin);nose.rotation.x=-Math.PI/2;nose.position.set(0,-.035,-.19);headG.add(nose);
 if(!isPatient){
  const badge=detailBox(g,.17,1.28,-.265,.105,.14,.018,mat(0xd5d8c8));badge.rotation.z=-.12;
  const lanyard=new THREE.Mesh(new THREE.TorusGeometry(.11,.012,5,18,Math.PI),figureMats.red);lanyard.position.set(0,1.48,-.19);g.add(lanyard);
  if(kind==='surgeon'){const mask=detailBox(headG,0,-.075,-.18,.24,.105,.035,figureMats.mask);mask.rotation.x=-.08;detailBox(headG,0,.11,-.17,.31,.07,.06,figureMats.scrubs)}
  else {const cap=new THREE.Mesh(new THREE.SphereGeometry(.22,12,8,0,Math.PI*2,0,Math.PI*.42),figureMats.white);cap.position.y=.12;headG.add(cap)}
 }
 const arms=[];
 for(const side of [-1,1]){
  const arm=capsuleBetween(g,[side*.29,1.42,0],[side*.39,.82,-.02],.095,uniform);arms.push(arm);
  const hand=new THREE.Mesh(new THREE.SphereGeometry(.085,10,8),figureMats.paleSkin);hand.position.set(side*.4,.75,-.035);g.add(hand);
  const leg=capsuleBetween(g,[side*.14,.72,0],[side*.16,.17,.015],.115,figureMats.trousers);
  const shoe=new THREE.Mesh(new THREE.BoxGeometry(.2,.12,.34),figureMats.shoe);shoe.position.set(side*.16,.08,-.07);g.add(shoe);
 }
 if(isPatient){headG.rotation.x=.28;headG.rotation.z=.18;torso.rotation.x=-.12}
 if(pose==='slumped'){headG.rotation.x=.65;headG.rotation.z=.25;torso.rotation.x=-.12}
 if(pose==='armsOut'){arms[0].rotation.z=-.55;arms[1].rotation.z=.55}
 movingFigures.push({group:g,head:headG,arms,baseY:0,phase:Math.random()*6.28,kind});
 return g;
}
function addWallMonitor(x,y,z){
 detailBox(scene,x,y,z,.9,.68,.13,metalDark);detailBox(scene,x,y,z-.075,.78,.52,.018,mat(0x071512));
 const trace=new THREE.Mesh(new THREE.PlaneGeometry(.68,.16),new THREE.MeshBasicMaterial({color:0x54bd91}));trace.position.set(x,y,z-.09);scene.add(trace);
 const pts=[];for(let i=0;i<28;i++)pts.push(new THREE.Vector3(x-.32+i*.024,y+Math.sin(i*.7)*.035+(i%9===0?.09:0),z-.105));
 const line=new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts),new THREE.LineBasicMaterial({color:0x6ce0a4}));scene.add(line);
}
function addOxygenStation(x,z){
 detailCyl(scene,x,.78,z,.19,.19,1.45,mat(0x7e9990,.35,.55),18);
 detailCyl(scene,x,1.53,z,.2,.2,.08,metalDark,18);
 detailCyl(scene,x,1.62,z,.055,.055,.18,metal,10);
 detailBox(scene,x+.2,1.43,z,.28,.06,.08,mat(0x9eaa9f));
 detailCyl(scene,x+.22,1.56,z,.045,.045,.15,mat(0x9c3027),10);
}
function addSurgicalTray(x,z){
 const g=new THREE.Group();g.position.set(x,0,z);scene.add(g);
 detailBox(g,0,.9,0,1.05,.07,.62,metal);detailBox(g,0,.84,0,.88,.025,.48,mat(0x9ca69e));
 for(const sx of [-.43,.43])for(const sz of [-.23,.23]){detailCyl(g,sx,.44,sz,.025,.025,.85,metalDark,8);detailCyl(g,sx,.08,sz,.07,.07,.06,figureMats.rubber,10)}
 for(let i=0;i<4;i++){const tool=detailCyl(g,-.3+i*.2,.98,0,.018,.018,.34,metal,8);tool.rotation.z=Math.PI/2}
 const bowl=new THREE.Mesh(new THREE.SphereGeometry(.16,12,7,0,Math.PI*2,0,Math.PI/2),metal);bowl.position.set(.28,.98,.12);g.add(bowl);
}
function addAnatomyDisplay(x,z){
 const g=new THREE.Group();g.position.set(x,0,z);scene.add(g);
 detailBox(g,0,.85,0,.65,1.65,.45,mat(0x3d4945));
 const torso=new THREE.Mesh(new THREE.SphereGeometry(.23,14,12),mat(0x9d8d7b));torso.scale.set(.85,1.5,.48);torso.position.set(0,1.15,-.27);g.add(torso);
 const skull=new THREE.Mesh(new THREE.SphereGeometry(.15,12,10),mat(0x9d8d7b));skull.position.set(0,1.65,-.27);g.add(skull);
 for(const side of [-1,1]){detailCyl(g,side*.17,1.05,-.27,.035,.035,.68,mat(0xb9a995),8);detailCyl(g,side*.1,.7,-.27,.028,.028,.48,mat(0xb9a995),8)}
 detailBox(g,0,1.94,-.28,.78,.07,.5,metalDark);
}
function dressWithLife(){
 // Human staff and patients are deliberately still at first glance.
 makeStaff(3.9,0.0,'nurse',Math.PI,'standing');
 makeStaff(-4.05,-10.8,'surgeon',Math.PI/2,'armsOut');
 makeStaff(3.95,-17.4,'patient',Math.PI,'slumped');
 makeStaff(-3.95,-34.8,'patient',Math.PI/2,'slumped');
 makeStaff(3.9,-49.8,'nurse',Math.PI,'slumped');
 addWallMonitor(-4.7,1.75,2.3);addWallMonitor(4.7,1.75,-9.6);
 addWallMonitor(-5.7,1.8,-21.8);addWallMonitor(4.7,1.8,-35.2);
 addOxygenStation(4.15,5.6);addOxygenStation(-4.25,-18.1);addOxygenStation(4.15,-36.2);
 addSurgicalTray(-3.65,-22.5);addSurgicalTray(3.65,-26.1);
 addAnatomyDisplay(4.75,-22.7);
 // Supply shelves with individually modelled boxes, bottles and labelled drawers.
 for(const [x,z] of [[-4.65,3.1],[4.65,-14.1],[-5.55,-31.5],[5.55,-48.8]]){
  detailBox(scene,x,1.05,z,.22,2.05,1.55,metalDark);
  for(let level=0;level<4;level++){
   detailBox(scene,x, .38+level*.48,z-.04,.18,.045,1.42,metal);
   for(let j=0;j<3;j++){const bottle=detailCyl(scene,x-.025,.57+level*.48,z-.48+j*.42,.07,.07,.25,level%2?figureMats.white:figureMats.blue,10);bottle.rotation.x=.04}
  }
 }
 // Stained linen piles and scattered clinical equipment.
 for(const [x,z] of [[-4.1,-2.3],[4.05,-8.4],[-4.3,-26.8],[4.1,-39.4]]){
  const linen=detailBox(scene,x,.23,z,.8,.22,.65,mat(0x777f76));linen.rotation.y=.18;
  const folded=detailBox(scene,x+.08,.37,z-.04,.55,.12,.43,mat(0x9da69b));folded.rotation.y=-.12;
 }
 // Hanging surgical lamps and exposed ceiling cable loops.
 for(const [x,z] of [[-2.7,-19.7],[2.8,-23.5]]){
  detailCyl(scene,x,2.72,z,.025,.025,.5,metalDark,8);
  const lamp=new THREE.Mesh(new THREE.CylinderGeometry(.38,.52,.13,20),metal);lamp.position.set(x,2.42,z);scene.add(lamp);
  for(let i=0;i<6;i++){const a=i*Math.PI/3;const bulb=new THREE.Mesh(new THREE.SphereGeometry(.045,8,6),new THREE.MeshBasicMaterial({color:0xd8e7d9}));bulb.position.set(x+Math.cos(a)*.3,2.33,z+Math.sin(a)*.3);scene.add(bulb)}
 }
}
dressWithLife();

// All hospital beds are built from local Three.js geometry; no remote model download is required.

// Props / pickups
function pickup(name,label,x,z,color){const o=new THREE.Mesh(new THREE.BoxGeometry(.28,.16,.18),new THREE.MeshStandardMaterial({color,emissive:color,emissiveIntensity:.35}));o.position.set(x,.95,z);o.userData={name,label};scene.add(o);return o}
const idCard=pickup('id','STAFF ID CARD',-3,6,0x9ca9a2);
const fuse=pickup('fuse','CERAMIC FUSE',3,-8,0xd8b45b);
const basementKey=pickup('basement','BASEMENT KEY',-4,-23,0x9c8b62);
const exitKey=pickup('exit','ELEVATOR ACCESS KEY',3,-40,0xd2d0b8);
const items=[idCard,fuse,basementKey,exitKey];
function interactable(name,x,z,kind){const o=new THREE.Object3D();o.position.set(x,1,z);o.userData={name,kind};scene.add(o);return o}
const gen=interactable('generator',0,-38,'generator');const keypad=interactable('keypad',0,-53,'keypad');const exit=interactable('elevator',0,-54,'exit');
const props=[];
function addProp(x,y,z,w,h,d,m){const o=block(x,y,z,w,h,d,m,false);props.push(o);return o}

for(let i=0;i<9;i++){const z=4-i*6;const stain=new THREE.Mesh(new THREE.CircleGeometry(.35+Math.random()*.4,16),new THREE.MeshBasicMaterial({color:0x301b19,transparent:true,opacity:.38}));stain.rotation.x=-Math.PI/2;stain.position.set((Math.random()-.5)*7,.012,z);scene.add(stain)}
// The Attendant
const enemy=new THREE.Group();const robe=new THREE.Mesh(new THREE.CapsuleGeometry(.38,1.15,4,8),mat(0x111514));robe.position.y=1.05;enemy.add(robe);
const head=new THREE.Mesh(new THREE.SphereGeometry(.27,12,12),mat(0x6d615b));head.position.y=2;enemy.add(head);
const face=new THREE.Mesh(new THREE.BoxGeometry(.34,.12,.08),mat(0x050606));face.position.set(0,1.98,-.23);enemy.add(face);
for(let x of [-.105,.105]){const eye=new THREE.Mesh(new THREE.SphereGeometry(.035,8,8),new THREE.MeshBasicMaterial({color:0xc83c2d}));eye.position.set(x,2.02,-.28);enemy.add(eye)}
enemy.position.set(4,0,-25);scene.add(enemy);

const coat2=new THREE.Mesh(new THREE.CylinderGeometry(.34,.58,1.35,12),mat(0x202a27));coat2.position.set(0,.88,0);enemy.add(coat2);
for(const sx of [-1,1]){
 const arm=new THREE.Mesh(new THREE.CapsuleGeometry(.105,.72,4,8),mat(0x1a211f));arm.position.set(sx*.48,1.15,0);arm.rotation.z=sx*-.12;enemy.add(arm);
 const hand=new THREE.Mesh(new THREE.SphereGeometry(.12,10,10),skin);hand.position.set(sx*.5,.68,-.04);enemy.add(hand);
 const legMesh=new THREE.Mesh(new THREE.CapsuleGeometry(.13,.65,4,8),mat(0x101514));legMesh.position.set(sx*.2,.18,0);enemy.add(legMesh);
}
const cap2=new THREE.Mesh(new THREE.CylinderGeometry(.25,.3,.12,12),mat(0xd1d1c5));cap2.position.set(0,2.23,0);enemy.add(cap2);

// The Attendant uses the detailed local procedural model above so it is always present offline.

const enemyState={active:false,search:false,last:new THREE.Vector3(),speed:1.15,stun:0,phase:0};
function distance(a,b){return Math.hypot(a.x-b.x,a.z-b.z)}
// flashlight
const flashlight=new THREE.SpotLight(0xe5eee6,72,28,Math.PI/5,.38,1.15);flashlight.position.set(0,0,0);flashlight.target.position.set(0,0,-1);camera.add(flashlight);camera.add(flashlight.target);scene.add(camera);
const clock=new THREE.Clock();let started=false,paused=false,ending=false,toastTimer=0,noiseTimer=0,footstep=0,shake=0;
function showToast(t){$('toast').textContent=t;$('toast').style.opacity=1;toastTimer=2.6}
function objective(t){$('objective').textContent='OBJECTIVE: '+t}
function updateInventory(){$('inventory').textContent='INVENTORY: '+(player.items.size?[...player.items].map(k=>({id:'ID CARD',fuse:'FUSE',basement:'BASEMENT KEY',exit:'ELEVATOR KEY'}[k])).join(' · '):'EMPTY')}
function unlockDoor(mesh){removeCollider(mesh);showToast('THE LOCK CLICKS OPEN');}
function playTone(freq,dur,type='sine',vol=.04){try{const ctx=audioCtx();const o=ctx.createOscillator(),g=ctx.createGain();o.type=type;o.frequency.value=freq;g.gain.value=vol;o.connect(g);g.connect(ctx.destination);o.start();g.gain.exponentialRampToValueAtTime(.001,ctx.currentTime+dur);o.stop(ctx.currentTime+dur)}catch{}}
let ctx=null;function audioCtx(){if(!ctx)ctx=new (window.AudioContext||window.webkitAudioContext)();return ctx}
function scareSound(){try{const c=audioCtx(),n=c.sampleRate*.55,b=c.createBuffer(1,n,c.sampleRate),d=b.getChannelData(0);for(let i=0;i<n;i++)d[i]=(Math.random()*2-1)*Math.pow(1-i/n,1.5);const s=c.createBufferSource(),f=c.createBiquadFilter(),g=c.createGain();s.buffer=b;f.type='lowpass';f.frequency.value=950;g.gain.value=.22;s.connect(f);f.connect(g);g.connect(c.destination);s.start()}catch{}}
function begin(){if(started&&!paused)return;started=true;paused=false;$('overlay').style.display='none';$('hud').style.display='block';if(ctx)ctx.resume().catch(()=>{});showToast('FIND THE STAFF ID CARD');}
renderer.domElement.addEventListener('click',()=>{if(started&&!ending&&!player.locked){try{const lock=renderer.domElement.requestPointerLock?.();if(lock&&typeof lock.catch==='function')lock.catch(err=>console.warn('Mouse look unavailable:',err));}catch(err){console.warn('Mouse look unavailable:',err)}}});
$('start').addEventListener('click',begin);$('resume').addEventListener('click',begin);if(window.__wardStartClicked)begin();
document.addEventListener('pointerlockchange',()=>{const wasLocked=player.locked;player.locked=document.pointerLockElement===renderer.domElement;if(started&&wasLocked&&!player.locked&&!ending){paused=true;$('overlay').style.display='flex';$('resume').style.display='inline-block';$('start').style.display='none';$('intro').textContent='The ward is still waiting. Click continue when you are ready.'}});
document.addEventListener('mousemove',e=>{if(!player.locked||!started)return;player.yaw-=e.movementX*.00165;player.pitch-=e.movementY*.00165;player.pitch=Math.max(-1.35,Math.min(1.35,player.pitch))});
document.addEventListener('keydown',e=>{player.keys[e.code]=true;if(e.code==='KeyF'){player.flash=!player.flash;flashlight.visible=player.flash}if(e.code==='KeyC')player.crouch=true;if(e.code==='Escape'&&player.locked)document.exitPointerLock();if(e.code==='KeyE')useAction()});
document.addEventListener('keyup',e=>{player.keys[e.code]=false;if(e.code==='KeyC')player.crouch=false});
function mobileHold(id,key){$(id).addEventListener('touchstart',e=>{e.preventDefault();player.keys[key]=true});$(id).addEventListener('touchend',()=>player.keys[key]=false);$(id).addEventListener('touchcancel',()=>player.keys[key]=false)}
mobileHold('mrun','ShiftLeft');$('mflash').onclick=()=>{player.flash=!player.flash;flashlight.visible=player.flash};$('muse').onclick=useAction;
let stickPointer=null;const stick=$('stick'),knob=$('knob');
let touchLook=null;
renderer.domElement.addEventListener('pointerdown',e=>{if(e.pointerType==='touch'){touchLook={id:e.pointerId,x:e.clientX,y:e.clientY};renderer.domElement.setPointerCapture(e.pointerId)}});
renderer.domElement.addEventListener('pointermove',e=>{if(!touchLook||e.pointerId!==touchLook.id)return;const dx=e.clientX-touchLook.x,dy=e.clientY-touchLook.y;player.yaw-=dx*.004;player.pitch=Math.max(-1.2,Math.min(1.2,player.pitch-dy*.0035));touchLook.x=e.clientX;touchLook.y=e.clientY});
function endTouchLook(e){if(touchLook&&e.pointerId===touchLook.id)touchLook=null}
renderer.domElement.addEventListener('pointerup',endTouchLook);renderer.domElement.addEventListener('pointercancel',endTouchLook);
stick.addEventListener('pointerdown',e=>{stickPointer=e.pointerId;stick.setPointerCapture(e.pointerId);moveStick(e)});
stick.addEventListener('pointermove',e=>{if(e.pointerId===stickPointer)moveStick(e)});
function moveStick(e){const r=stick.getBoundingClientRect(),cx=r.left+r.width/2,cy=r.top+r.height/2;let dx=e.clientX-cx,dy=e.clientY-cy;const max=42,L=Math.hypot(dx,dy)||1;if(L>max){dx=dx/L*max;dy=dy/L*max}knob.style.transform='translate('+dx+'px,'+dy+'px)';player.keys.KeyA=dx<-12;player.keys.KeyD=dx>12;player.keys.KeyW=dy<-12;player.keys.KeyS=dy>12}
function releaseStick(){stickPointer=null;knob.style.transform='';player.keys.KeyW=player.keys.KeyA=player.keys.KeyS=player.keys.KeyD=false}
stick.addEventListener('pointerup',releaseStick);stick.addEventListener('pointercancel',releaseStick);
const raycaster=new THREE.Raycaster();
function nearestAction(){let best=null,bd=2.5;const p=new THREE.Vector3(player.x,0,player.z);for(const o of [...items.filter(i=>i.visible),gen,keypad,exit]){const d=distance(p,o.position);if(d<bd){bd=d;best=o}}return best}
function useAction(){if(!started||ending)return;const o=nearestAction();if(!o){showToast('NOTHING WITHIN REACH');return}if(o.userData.name==='id'){player.items.add('id');scene.remove(o);updateInventory();showToast('STAFF ID CARD FOUND');objective('Use the staff ID to enter the patient wing.');unlockDoor(door1);enemyState.active=true;return}
if(o.userData.name==='fuse'){player.items.add('fuse');scene.remove(o);updateInventory();showToast('FUSE COLLECTED');objective('Find a way into the surgical block.');unlockDoor(door2);return}
if(o.userData.name==='basement'){player.items.add('basement');scene.remove(o);updateInventory();showToast('BASEMENT KEY FOUND');objective('Restore power in the basement generator.');unlockDoor(door3);return}
if(o.userData.name==='exit'){player.items.add('exit');scene.remove(o);updateInventory();showToast('ELEVATOR KEY FOUND');objective('Reach the elevator and enter the access code.');unlockDoor(door4);return}
if(o.userData.kind==='generator'){if(!player.items.has('fuse')){showToast('THE GENERATOR NEEDS A FUSE');return}if(!player.items.has('basement')){showToast('THE GENERATOR ROOM IS LOCKED');return}if(!powerOn){powerOn=true;ceilingLights.forEach(l=>l.intensity=2.2);showToast('POWER RESTORED — SOMETHING WOKE UP');objective('Find the elevator access key.');enemyState.speed=1.55;scareSound()}else showToast('THE GENERATOR IS RUNNING');return}
if(o.userData.kind==='keypad'){if(!powerOn){showToast('NO POWER. THE KEYPAD IS DEAD.');return}if(!player.items.has('exit')){showToast('ELEVATOR ACCESS DENIED — KEY REQUIRED');return}const code=window.prompt('ELEVATOR SECURITY CODE');if(code==='1979'){ending=true;win()}else{showToast('INCORRECT CODE — YOU HEAR FOOTSTEPS');enemyState.active=true;enemyState.speed=2.1;scareSound()}return}
if(o.userData.kind==='exit'){if(!powerOn||!player.items.has('exit')){showToast('THE ELEVATOR IS NOT READY');return}showToast('THE ELEVATOR DOORS ARE SEALED');}}
let powerOn=false;
function win(){document.exitPointerLock?.();$('overlay').style.display='flex';$('hud').style.display='none';$('resume').style.display='none';$('start').textContent='PLAY AGAIN';$('start').style.display='inline-block';$('intro').innerHTML='The elevator doors close. For the first time tonight, the footsteps stop.<br><br><b>ENDING: OUT OF THE WARD</b><br>You escaped… but the security monitor is still showing your room.';ending=true;$('start').onclick=()=>location.reload()}
function lose(){ending=true;document.exitPointerLock?.();$('hurt').style.background='rgba(150,0,0,.65)';scareSound();setTimeout(()=>{$('overlay').style.display='flex';$('hud').style.display='none';$('resume').style.display='none';$('start').textContent='TRY AGAIN';$('start').style.display='inline-block';$('intro').innerHTML='<b>THE ATTENDANT FOUND YOU.</b><br><br>The night shift has another patient.';$('start').onclick=()=>location.reload()},650)}
function blocked(nx,nz){for(const c of colliders){if(Math.abs(nx-c.x)<c.w/2+.35&&Math.abs(nz-c.z)<c.d/2+.35)return true}return false}
function update(dt){if(!started||paused||ending)return;
const forward=(player.keys.KeyW?1:0)-(player.keys.KeyS?1:0),side=(player.keys.KeyD?1:0)-(player.keys.KeyA?1:0),running=player.keys.ShiftLeft||player.keys.ShiftRight;
const speed=player.crouch?1.35:running?4.0:2.8;const len=Math.hypot(forward,side)||1;const dx=(Math.sin(player.yaw)*forward+Math.cos(player.yaw)*side)/len*speed*dt;const dz=(-Math.cos(player.yaw)*forward-Math.sin(player.yaw)*side)/len*speed*dt;
if(!blocked(player.x+dx,player.z))player.x+=dx;if(!blocked(player.x,player.z+dz))player.z+=dz;
player.x=Math.max(-4.5,Math.min(4.5,player.x));player.z=Math.max(-58,Math.min(14,player.z));
camera.position.set(player.x,player.crouch?1.05:1.65,player.z);camera.rotation.order='YXZ';camera.rotation.y=player.yaw;camera.rotation.x=player.pitch;
flashlight.visible=player.flash&&player.battery>0;if(player.flash){player.battery=Math.max(0,player.battery-dt*.55);if(player.battery===0)showToast('FLASHLIGHT BATTERY DEPLETED')} $('battery').firstElementChild.style.width=player.battery+'%';$('batterylabel').textContent='FLASHLIGHT '+Math.floor(player.battery)+'%';
const target=nearestAction();$('prompt').textContent=target?'[ E ] '+(target.userData.label||target.userData.name.toUpperCase()):'';
if(target&&target.userData.name==='id')$('prompt').textContent='[ E ] PICK UP STAFF ID CARD';
if(target&&target.userData.name==='fuse')$('prompt').textContent='[ E ] PICK UP CERAMIC FUSE';
if(target&&target.userData.name==='basement')$('prompt').textContent='[ E ] PICK UP BASEMENT KEY';
if(target&&target.userData.name==='exit')$('prompt').textContent='[ E ] PICK UP ELEVATOR KEY';
if(target&&target.userData.kind==='generator')$('prompt').textContent='[ E ] RESTORE GENERATOR';
if(target&&target.userData.kind==='keypad')$('prompt').textContent='[ E ] USE ELEVATOR KEYPAD';
if(target&&target.userData.kind==='exit')$('prompt').textContent='[ E ] CALL ELEVATOR';
const moving=forward||side;if(moving){footstep-=dt*(running?2.4:1.5);if(footstep<=0){playTone(running?78:55,.06,'triangle',running?.018:.008);footstep=running?.28:.48}}
if(enemyState.active){const d=distance(enemy.position,player);if(d<12||enemyState.search){const dxp=player.x-enemy.position.x,dzp=player.z-enemy.position.z,L=Math.hypot(dxp,dzp)||1;enemy.position.x+=dxp/L*enemyState.speed*dt;enemy.position.z+=dzp/L*enemyState.speed*dt;enemy.lookAt(player.x,1,player.z);if(d<1.35)lose();if(d>18){enemyState.search=false}}else{enemy.position.x+=Math.sin(clock.elapsedTime*.3)*.25*dt}}
noiseTimer+=dt;if(noiseTimer>17+Math.random()*12){noiseTimer=0;if(enemyState.active){showToast('…DID YOU HEAR THAT?');enemyState.last.set(player.x,0,player.z);enemyState.search=true;scareSound()}}
if(Math.random()<dt*.025){const l=ceilingLights[Math.floor(Math.random()*ceilingLights.length)];l.intensity=0;setTimeout(()=>{if(l)l.intensity=powerOn?2.2:.8},120+Math.random()*300)}
if(toastTimer>0){toastTimer-=dt;if(toastTimer<=0)$('toast').style.opacity=0}
const dist=distance(enemy.position,player);if(dist<5){$('hurt').style.background='rgba(100,0,0,'+((5-dist)/5*.18)+')'}else $('hurt').style.background='rgba(0,0,0,0)';
}
function animate(){requestAnimationFrame(animate);const dt=Math.min(clock.getDelta(),.05);update(dt);renderer.render(scene,camera)}animate();
addEventListener('resize',()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight)});
