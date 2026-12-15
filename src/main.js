import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import * as SkeletonUtils from 'three/addons/utils/SkeletonUtils.js';
const $=id=>document.getElementById(id);
const scene=new THREE.Scene();scene.background=new THREE.Color(0x080d17);scene.fog=new THREE.Fog(0x080d17,24,55);
const camera=new THREE.PerspectiveCamera(42,innerWidth/innerHeight,.1,100);camera.position.set(0,6.8,14.8);camera.lookAt(0,1.1,0);
const renderer=new THREE.WebGLRenderer({antialias:true,powerPreference:'high-performance'});renderer.setSize(innerWidth,innerHeight);renderer.setPixelRatio(Math.min(devicePixelRatio,1.7));renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.25;document.body.appendChild(renderer.domElement);
scene.add(new THREE.HemisphereLight(0xcbdcff,0x17121b,1.8));const key=new THREE.DirectionalLight(0xffe4cb,3.4);key.position.set(-5,12,8);key.castShadow=true;key.shadow.mapSize.set(2048,2048);key.shadow.camera.left=-12;key.shadow.camera.right=12;key.shadow.camera.top=12;key.shadow.camera.bottom=-12;scene.add(key);
for(let i=0;i<10;i++){const a=i*Math.PI/5,l=new THREE.SpotLight(i%2?0x78aaff:0xff725e,65,25,.55,.45,1.5);l.position.set(Math.cos(a)*9,9,Math.sin(a)*8);l.target.position.set(0,0,0);scene.add(l,l.target)}
const mat=(c,r=.55,metal=0)=>new THREE.MeshStandardMaterial({color:c,roughness:r,metalness:metal});
const mats={floor:mat(0x111b2a),canvas:mat(0x233e59),white:mat(0xe5e9ef),gold:mat(0xd3a64e,.3,.65),black:mat(0x090d14),skin1:mat(0x985d43),skin2:mat(0x704633),red:mat(0xa51e2a,.35),blue:mat(0x164b9b,.35)};
function mesh(g,m,parent,x=0,y=0,z=0){const o=new THREE.Mesh(g,m);o.position.set(x,y,z);o.castShadow=true;o.receiveShadow=true;parent.add(o);return o}
function cube(parent,w,h,d,m,x,y,z){return mesh(new THREE.BoxGeometry(w,h,d),m,parent,x,y,z)}
function cylBetween(parent,a,b,r1,r2,m){let A=new THREE.Vector3(...a),B=new THREE.Vector3(...b),d=B.clone().sub(A),o=mesh(new THREE.CylinderGeometry(r2,r1,d.length(),12),m,parent);o.position.copy(A.add(B).multiplyScalar(.5));o.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),d.normalize());return o}
cube(scene,22,.5,20,mats.floor,0,-.55,0);cube(scene,10,.18,8,mats.canvas,0,-.18,0);
// Ring apron and corner posts
for(const [x,z,c] of [[-5,-4,mats.red],[5,-4,mats.blue],[-5,4,mats.red],[5,4,mats.blue]]){cube(scene,.24,1.45,.24,c,x,.55,z);for(let y of [.28,.55,.82,1.09]){if(Math.abs(z)===4)cube(scene,10,.045,.045,mats.white,0,y,z);else cube(scene,.045,.045,8,mats.white,x,y,0)}}
for(const [x,z] of [[-5,-4],[5,-4],[-5,4],[5,4]]){mesh(new THREE.SphereGeometry(.19,16,12),mats.white,scene,x,.95,z)}
// Arena seating tiers and crowd silhouettes
for(let tier=0;tier<4;tier++){const radius=7.5+tier*1.3,y=.15+tier*.62;for(let i=0;i<100;i++){let a=i/100*Math.PI*2;let x=Math.cos(a)*radius,z=Math.sin(a)*radius;let h=.55+Math.random()*.3;let body=mesh(new THREE.CapsuleGeometry(.12,h*.45,3,6),mat([0x293b55,0x482a35,0x4b5260,0x806348,0x243c36][i%5]),scene,x,y+h*.35,z);body.rotation.y=-a;mesh(new THREE.SphereGeometry(.115,8,8),mat(0x9a7968),scene,x,y+h*.85,z)}}
for(let i=0;i<14;i++){let x=-9+i*1.4;let light=new THREE.PointLight(i%2?0x447bff:0xff5147,1.8,8);light.position.set(x,5,-7);scene.add(light)}
async function fighter(gltf,teamColor,isPlayer){
 const root=new THREE.Group();scene.add(root);
 const body=new THREE.Group();root.add(body);
 const model=SkeletonUtils.clone(gltf.scene);
 const box=new THREE.Box3().setFromObject(model),size=box.getSize(new THREE.Vector3());
 const scale=2.55/Math.max(size.y,0.001);
 model.scale.setScalar(scale);
 model.position.y=-box.min.y*scale;
 body.add(model);
 model.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true;if(!isPlayer&&o.material){const mats=Array.isArray(o.material)?o.material:[o.material];for(const m of mats){if(m.color){m.color.lerp(new THREE.Color(teamColor),0.16)}}}}});
 const bones={};model.traverse(o=>{if(o.isBone)bones[o.name]=o});
 const poseBones=['LeftArm','LeftForeArm','LeftHand','RightArm','RightForeArm','RightHand','Spine','Spine01','Spine02','Head'];
 const base={};for(const name of poseBones)if(bones[name])base[name]=bones[name].quaternion.clone();
 const mixer=new THREE.AnimationMixer(model);
 const run=gltf.animations.find(a=>/run/i.test(a.name));
 const walk=gltf.animations.find(a=>/walk/i.test(a.name));
 const idle=gltf.animations.find(a=>/idle|stand/i.test(a.name));
 const locomotion=run||walk;
 return {root,body,model,bones,base,mixer,idle,walk,run:locomotion,health:100,stamina:100,attack:0,type:'',cool:0,stun:0,guard:false,dodge:0,hit:0,lastHit:'',flash:0};
}
const boxerLoader=new GLTFLoader();
let boxerGLTF;
try{boxerGLTF=await boxerLoader.loadAsync('https://grab3d.com/dl/boxer-rigged/boxer-rigged.glb')}catch(err){console.error('Realistic boxer model failed to load:',err);msg.textContent='BOXER MODEL FAILED TO LOAD — CHECK CONNECTION'}
const p=boxerGLTF?await fighter(boxerGLTF,0xa51e2a,true):null;
const e=boxerGLTF?await fighter(boxerGLTF,0x164b9b,false):null;
if(p){p.root.position.set(-1.25,0,2)}
if(e){e.root.position.set(1.25,0,-1.5);e.root.rotation.y=Math.PI}

let keys={},started=false,over=false,time=180,elapsed=0,aiTimer=0,enemyMoving=false,shake=0;const msg=$('message');
function punch(f,type){if(!f||!started||over||f.stamina<9||f.cool>0||f.stun>0)return;f.attack=.38;f.type=type;f.cool=type==='jab'?.38:type==='hook'?.62:.78;f.stamina-=type==='jab'?7:type==='hook'?12:15;f.guard=false;f.lastHit=''}
function action(a){if(['jab','hook','upper'].includes(a))punch(p,a);if(a==='guard')p.guard=true;if(a==='dodge')p.dodge=.3;let k={left:'KeyA',right:'KeyD',forward:'KeyW',back:'KeyS'}[a];if(k)keys[k]=true}
function release(a){if(a==='guard')p.guard=false;let k={left:'KeyA',right:'KeyD',forward:'KeyW',back:'KeyS'}[a];if(k)keys[k]=false}
document.querySelectorAll('[data-act]').forEach(b=>{let a=b.dataset.act;b.addEventListener('pointerdown',ev=>{ev.preventDefault();action(a)});b.addEventListener('pointerup',()=>release(a));b.addEventListener('pointerleave',()=>release(a))});
addEventListener('keydown',ev=>{keys[ev.code]=true;if(ev.repeat)return;if(ev.code==='KeyJ')punch(p,'jab');if(ev.code==='KeyK')punch(p,'hook');if(ev.code==='KeyL')punch(p,'upper');if(ev.code==='Space'){p.guard=true;ev.preventDefault()}if(ev.code.startsWith('Shift'))p.dodge=.3});
addEventListener('keyup',ev=>{keys[ev.code]=false;if(ev.code==='Space')p.guard=false});
$('start').onclick=()=>{$('menu').classList.add('hidden');$('hud').style.display='block';started=true;msg.textContent='FIGHT!';setTimeout(()=>{if(msg.textContent==='FIGHT!')msg.textContent=''},1000)};
$('how').onclick=()=>{msg.textContent='WASD MOVE · J/K/L PUNCH · SPACE BLOCK · SHIFT DODGE';setTimeout(()=>msg.textContent='',3500)};
function hurt(target,n){if(!target)return;if(target.guard)n*=.2;if(target.dodge>0)n*=.08;target.health=Math.max(0,target.health-n);target.stun=.16;target.hit=.22;target.flash=.2;shake=.18}
function hit(a,b){if(a.attack<.21&&a.attack>.12&&a.lastHit!==a.type){if(a.root.position.distanceTo(b.root.position)<2.25){hurt(b,a.type==='jab'?8:a.type==='hook'?13:17);a.lastHit=a.type;msg.textContent=b.guard?'BLOCKED':'CLEAN HIT';setTimeout(()=>{if(['BLOCKED','CLEAN HIT'].includes(msg.textContent))msg.textContent=''},380)}}}
function updateF(f,dt,t,isPlayer){
 if(!f)return;
 f.cool=Math.max(0,f.cool-dt);f.attack=Math.max(0,f.attack-dt);f.stun=Math.max(0,f.stun-dt);f.dodge=Math.max(0,f.dodge-dt);f.hit=Math.max(0,f.hit-dt);f.flash=Math.max(0,f.flash-dt);f.stamina=Math.min(100,f.stamina+dt*(f.guard?2.5:9));
 const moving=isPlayer?(keys.KeyW||keys.KeyS||keys.KeyA||keys.KeyD||keys.ShiftLeft||keys.ShiftRight):enemyMoving;
 f.root.position.y=Math.sin(t*9+(isPlayer?0:1))*(moving?.035:.012);
 f.body.rotation.x=f.guard?-.045:0;f.body.rotation.z=f.hit?-.08:0;
 if(f.mixer){
  f.mixer.update(dt);
  const locomotion=f.mixer.clipAction(f.run),idle=f.idle?f.mixer.clipAction(f.idle):null;
  if(moving){if(!locomotion.isRunning())locomotion.reset().fadeIn(.12).play();if(idle)idle.fadeOut(.12)}
  else{locomotion.fadeOut(.14);if(idle&&!idle.isRunning())idle.reset().fadeIn(.14).play()}
 }
 // Layer custom combat poses over the model's authored locomotion animation.
 const q=(name,x=0,y=0,z=0)=>{const b=f.bones[name],base=f.base[name];if(!b||!base)return;const offset=new THREE.Quaternion().setFromEuler(new THREE.Euler(x,y,z,'XYZ'));b.quaternion.copy(base).multiply(offset)};
 const attackProgress=f.attack>0?THREE.MathUtils.clamp((.38-f.attack)/.38,0,1):0;
 const pulse=f.attack>0?Math.sin(attackProgress*Math.PI):0;
 const isJab=f.type==='jab',isHook=f.type==='hook',isUpper=f.type==='upper';
 const side=isJab?1:isHook?-1:1;
 const leftPunch=f.attack>0&&side===-1,rightPunch=f.attack>0&&side===1;
 const guard=f.guard?1:0;
 // Bring both wrapped fists to cheek level when blocking.
 q('LeftArm',-.18*guard,0,-.78*guard-(leftPunch?1.05*pulse:0));
 q('RightArm',-.18*guard,0,.78*guard-(rightPunch?1.05*pulse:0));
 q('LeftForeArm',-.22*guard,0,-.55*guard+(leftPunch?-.45*pulse:0));
 q('RightForeArm',-.22*guard,0,.55*guard+(rightPunch?-.45*pulse:0));
 q('LeftHand',-.12*guard,0,0);q('RightHand',-.12*guard,0,0);
 q('Spine',0,0,(leftPunch?-.12:rightPunch?.12:0)*pulse);
 q('Spine01',isUpper?-.12*pulse:0,0,(leftPunch?-.08:rightPunch?.08:0)*pulse);
 q('Head',.08*guard,0,0);
}
function ai(dt){if(!p||!e)return;aiTimer-=dt;let dx=p.root.position.x-e.root.position.x,dz=p.root.position.z-e.root.position.z,d=Math.hypot(dx,dz);enemyMoving=d>1.5;if(d>1.48){e.root.position.x+=dx/d*dt*.9;e.root.position.z+=dz/d*dt*.9}if(aiTimer<=0){aiTimer=.48+Math.random()*.5;if(d<2.2&&e.stamina>12){let r=Math.random();if(r<.28)e.guard=true;else{e.guard=false;punch(e,r<.62?'jab':r<.88?'hook':'upper')}}else e.guard=false;if(Math.random()<.13)e.dodge=.25}}
function finish(winner){over=true;started=false;$('result').style.display='grid';$('resultTitle').textContent=winner?'VICTORY':'DEFEAT';$('resultText').textContent=winner?'You took the fight. The belt is yours.':'The referee has stopped the fight. Back to the gym.'}
function hud(){if(!p||!e)return;$('hp1').style.width=p.health+'%';$('hp2').style.width=e.health+'%';$('st1').style.width=p.stamina+'%';$('st2').style.width=e.stamina+'%';let s=Math.max(0,Math.ceil(time));$('clock').textContent=Math.floor(s/60)+':'+String(s%60).padStart(2,'0')}
let last=0;function loop(ms){requestAnimationFrame(loop);let dt=Math.min((ms-last)/1000||0,.04);last=ms;elapsed+=dt;if(started&&!over&&p&&e){time-=dt;if(time<=0)finish(p.health>=e.health);let speed=dt*(keys.ShiftLeft||keys.ShiftRight?3.6:2.35);if(keys.KeyW)p.root.position.z-=speed;if(keys.KeyS)p.root.position.z+=speed;if(keys.KeyA)p.root.position.x-=speed*.85;if(keys.KeyD)p.root.position.x+=speed*.85;p.root.position.x=THREE.MathUtils.clamp(p.root.position.x,-3.8,3.8);p.root.position.z=THREE.MathUtils.clamp(p.root.position.z,-2.8,3.1);ai(dt);updateF(p,dt,elapsed,true);updateF(e,dt,elapsed,false);hit(p,e);hit(e,p);if(p.health<=0)finish(false);if(e.health<=0)finish(true);hud()}let target=new THREE.Vector3((p.root.position.x+e.root.position.x)*.5,1.1,(p.root.position.z+e.root.position.z)*.5);camera.position.x=THREE.MathUtils.lerp(camera.position.x,target.x*.22,.035);camera.lookAt(target);if(shake>0){camera.position.x+=(Math.random()-.5)*shake;shake=Math.max(0,shake-dt)}renderer.render(scene,camera)}
requestAnimationFrame(loop);addEventListener('resize',()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight)});
