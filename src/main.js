import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { clone as cloneSkeleton } from 'three/addons/utils/SkeletonUtils.js';
import Peer from 'peerjs';

const $ = (id) => document.getElementById(id);
const ui = {
  home:$('home'), lobby:$('lobby'), hud:$('hud'), customize:$('customize'), homeStatus:$('homeStatus'),
  name:$('playerName'), roomCode:$('roomCode'), lobbyCode:$('lobbyCode'), lobbyInfo:$('lobbyInfo'), roster:$('roster'),
  phase:$('phaseName'), phaseDot:$('phaseDot'), clock:$('clock'), alive:$('aliveCount'), taskList:$('taskList'),
  emergency:$('emergencyBtn'), blackout:$('blackout'), meeting:$('meeting'), voteGrid:$('voteGrid'), meetingTitle:$('meetingTitle'), meetingReason:$('meetingReason'),
  voteTimer:$('voteTimer'), announcement:$('announcement'), announceName:$('announceName'), announceText:$('announceText'),
  taskModal:$('taskModal'), taskHeading:$('taskHeading'), taskDescription:$('taskDescription'), taskProgress:$('taskProgress'),
  end:$('endScreen'), roleToast:$('roleToast'), hint:$('hint'), skipVote:$('skipVote'), settings:$('settings')
};

const TASKS = [
  {id:'fuse',name:'Fix the fuse box',room:'Service Hall',x:-10,z:1,description:'Reconnect the loose power cables.'},
  {id:'food',name:'Prepare the snacks',room:'Kitchen',x:9,z:-7,description:'Get the party snacks ready.'},
  {id:'books',name:'Arrange the books',room:'Library',x:-9,z:-8,description:'Put the books back in the right order.'},
  {id:'flowers',name:'Water the flowers',room:'Garden',x:10,z:9,description:'The garden is looking thirsty.'},
  {id:'music',name:'Fix the music',room:'Ballroom',x:0,z:-1,description:'Get the party playlist working again.'},
  {id:'laundry',name:'Collect the laundry',room:'Bedroom Wing',x:-10,z:9,description:'Gather the towels from the bedrooms.'},
  {id:'cake',name:'Deliver the cake',room:'Dining Room',x:6,z:1,description:'Bring the cake to the dining table.'},
  {id:'piano',name:'Tune the grand piano',room:'Ballroom',x:2,z:-3,description:'Match the notes and bring the party music back.'},
  {id:'fireplace',name:'Light the fireplace',room:'Lounge',x:-8,z:-2,description:'Stack the logs and get a warm fire going.'},
  {id:'portraits',name:'Straighten the portraits',room:'Main Hall',x:0,z:-12,description:'Put the crooked family portraits back in place.'},
  {id:'telescope',name:'Focus the telescope',room:'Observatory',x:13,z:-10,description:'Align the lens with the stars.'},
  {id:'plants',name:'Prune the topiary',room:'Garden',x:14,z:10,description:'Trim the overgrown garden plants.'},
  {id:'records',name:'Sort the vinyl records',room:'Music Room',x:-2,z:-5,description:'Sort the records into the right order.'},
  {id:'candles',name:'Replace the candles',room:'Dining Room',x:7,z:4,description:'Replace the candles before the next dinner.'},
  {id:'clock',name:'Wind the grandfather clock',room:'Entrance Hall',x:0,z:10,description:'Wind the clock and set the correct time.'},
  {id:'mail',name:'Sort the guest mail',room:'West Wing',x:-19,z:-13,description:'Sort invitations into the correct mail slots.'},
  {id:'paint',name:'Restore the mural',room:'Art Gallery',x:19,z:-13,description:'Rebuild the missing sections of the mural.'},
  {id:'tea',name:'Prepare the tea tray',room:'Tea Room',x:-19,z:13,description:'Prepare the tea service for the guests.'},
  {id:'crystal',name:'Polish the chandelier',room:'Grand Hall',x:19,z:13,description:'Polish each crystal until it shines.'},
  {id:'radio',name:'Tune the radio',room:'Study',x:-18,z:0,description:'Find the clear radio frequency.'},
  {id:'chemistry',name:'Mix the cleaning solution',room:'Laboratory',x:18,z:0,description:'Combine the correct ingredients.'},
  {id:'safe',name:'Unlock the wall safe',room:'Study',x:-19,z:4,description:'Crack the three-number combination.'},
  {id:'flowers2',name:'Arrange the flower display',room:'Conservatory',x:19,z:-4,description:'Arrange the flowers by colour.'},
  {id:'plates',name:'Set the banquet table',room:'Dining Hall',x:0,z:17,description:'Place the plates and cutlery in order.'}
];
const MAX_PLAYERS = 10;
const DAY_SECONDS = 300;
const NIGHT_SECONDS = 30;
const VOTE_SECONDS = 60;
const CHARACTER_CATALOG=[{"id":"female-a","name":"Poppy","icon":"🌸","url":"https://raw.githubusercontent.com/shorepine/kenney/main/3d/mini-characters/character-female-a.glb"},{"id":"female-b","name":"Daisy","icon":"🎀","url":"https://raw.githubusercontent.com/shorepine/kenney/main/3d/mini-characters/character-female-b.glb"},{"id":"female-c","name":"Sunny","icon":"🧢","url":"https://raw.githubusercontent.com/shorepine/kenney/main/3d/mini-characters/character-female-c.glb"},{"id":"female-d","name":"Violet","icon":"🕶️","url":"https://raw.githubusercontent.com/shorepine/kenney/main/3d/mini-characters/character-female-d.glb"},{"id":"female-e","name":"Coco","icon":"✨","url":"https://raw.githubusercontent.com/shorepine/kenney/main/3d/mini-characters/character-female-e.glb"},{"id":"female-f","name":"Muffin","icon":"🎒","url":"https://raw.githubusercontent.com/shorepine/kenney/main/3d/mini-characters/character-female-f.glb"},{"id":"male-a","name":"Milo","icon":"🧢","url":"https://raw.githubusercontent.com/shorepine/kenney/main/3d/mini-characters/character-male-a.glb"},{"id":"male-b","name":"Biscuit","icon":"😎","url":"https://raw.githubusercontent.com/shorepine/kenney/main/3d/mini-characters/character-male-b.glb"},{"id":"male-c","name":"Pickles","icon":"🧥","url":"https://raw.githubusercontent.com/shorepine/kenney/main/3d/mini-characters/character-male-c.glb"},{"id":"male-d","name":"Noodle","icon":"🧑‍🍳","url":"https://raw.githubusercontent.com/shorepine/kenney/main/3d/mini-characters/character-male-d.glb"},{"id":"male-e","name":"Professor","icon":"🧪","url":"https://raw.githubusercontent.com/shorepine/kenney/main/3d/mini-characters/character-male-e.glb"},{"id":"male-f","name":"Mr. Green","icon":"🧣","url":"https://raw.githubusercontent.com/shorepine/kenney/main/3d/mini-characters/character-male-f.glb"}];
const OUTFIT_TONES=['#ffffff','#ffd0b7','#d2e5ff','#d8f0d5','#f3d5ff','#ffe9a8'];
const characterModels=new Map(),characterLoads=new Map();
let selectedCharacter=localStorage.getItem('lastGuestCharacter')||'female-a',selectedTone=localStorage.getItem('lastGuestTone')||'#ffffff',previewModel=null,previewMixer=null,previewYaw=0;

let renderer,scene,camera,clock3d;
let localId='local-player', localName='Guest', isHost=false, isSolo=false, peer=null, hostConnection=null;
let connections=new Map(), players=new Map(), phase='menu', phaseEnds=0, phaseRemaining=DAY_SECONDS;
let gameStarted=false, selectedTask=null, taskHold=0, taskDone=false, meetingReason='', voteEnds=0, voteTally=new Map(), usedEmergency=new Set();
let localRole='guest', localAlive=true, killerPartner='', killerPicks=new Map(), lastStateAt=0, frame=0;
const controlDefaults={up:'ArrowUp',down:'ArrowDown',left:'ArrowLeft',right:'ArrowRight',interact:'e'};
let controls={...controlDefaults,...JSON.parse(localStorage.getItem('lastGuestControls')||'{}')};
const keys={up:false,down:false,left:false,right:false};
let waitingForControl=null;
const raycaster=new THREE.Raycaster(), pointer=new THREE.Vector2();
const avatars=new Map(), botTargets=new Map(), mixers=new Map();
const moveVec=new THREE.Vector3(), desiredCamera=new THREE.Vector3();
const worldBounds={minX:-21.8,maxX:21.8,minZ:-19.8,maxZ:19.8};
let lastSend=0, taskKeyDown=false, lastAnnouncement='', localTasks=[];
const mats={};
let ambient,mainLight,roomLights=[];
const solidRects=[{x:-10,z:0,w:12,d:.8},{x:5.5,z:0,w:5,d:.8},{x:-4,z:-11.5,w:.8,d:7},{x:4,z:11.5,w:.8,d:7},{x:10,z:-7,w:9,d:.8},{x:-10,z:7,w:9,d:.8},{x:-8,z:-5,w:3.3,d:1.3},{x:8,z:-5,w:3.3,d:1.3},{x:-8,z:4,w:3.3,d:1.3},{x:-14,z:-10,w:2.7,d:.9},{x:-6,z:-10,w:2.7,d:.9},{x:7,z:-10,w:3,d:1},{x:11,z:-10,w:3,d:1},{x:9,z:-7,w:3.3,d:2.2},{x:7,z:2,w:5.2,d:2.4},{x:-12,z:10,w:4.2,d:2.7},{x:12,z:10,w:4.2,d:2.7},{x:2,z:-3,w:2.5,d:1.6},{x:-8,z:-2,w:2.7,d:.8},{x:0,z:10,w:1.1,d:1.1},{x:0,z:13.8,w:3.9,d:.45},{x:0,z:14.6,w:3.8,d:.5}];
const PLAYER_RADIUS=.48;

function showOnly(which){
  ['home','lobby','endScreen'].forEach(id=>$(id).classList.add('hidden'));
  if(which) $(which).classList.remove('hidden');
}
function setStatus(message){ui.homeStatus.textContent=message;}
function makeRenderer(){
  renderer=new THREE.WebGLRenderer({antialias:true,alpha:false});
  renderer.setPixelRatio(Math.min(devicePixelRatio,2));
  renderer.setSize(innerWidth,innerHeight);
  renderer.shadowMap.enabled=true; renderer.shadowMap.type=THREE.PCFSoftShadowMap;
  renderer.outputColorSpace=THREE.SRGBColorSpace;
  renderer.toneMapping=THREE.ACESFilmicToneMapping; renderer.toneMappingExposure=1.15;
  $('game').appendChild(renderer.domElement);
  scene=new THREE.Scene(); scene.background=new THREE.Color('#b9c7d7'); scene.fog=new THREE.Fog('#b9c7d7',55,125);
  camera=new THREE.PerspectiveCamera(43,innerWidth/innerHeight,.1,180);
  clock3d=new THREE.Clock();
  ambient=new THREE.HemisphereLight('#fff5dd','#6c6a82',2.1); scene.add(ambient);
  mainLight=new THREE.DirectionalLight('#fff0cf',3.2); mainLight.position.set(-12,24,13); mainLight.castShadow=true;
  mainLight.shadow.mapSize.set(2048,2048); mainLight.shadow.camera.left=-32;mainLight.shadow.camera.right=32;mainLight.shadow.camera.top=32;mainLight.shadow.camera.bottom=-32;scene.add(mainLight);
  buildMansion();
  window.addEventListener('resize',onResize);
  renderer.domElement.addEventListener('pointerdown',onWorldClick);
  animate();
}
function material(color,roughness=.78,metalness=0){return new THREE.MeshStandardMaterial({color,roughness,metalness});}
function box(parent,w,h,d,x,y,z,mat,opts={}){
  const mesh=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mat);
  mesh.position.set(x,y,z); mesh.castShadow=opts.cast!==false; mesh.receiveShadow=true;
  if(opts.rotation) mesh.rotation.set(...opts.rotation);
  parent.add(mesh); return mesh;
}
function cylinder(parent,rt,rb,h,x,y,z,mat,segments=16){
  const mesh=new THREE.Mesh(new THREE.CylinderGeometry(rt,rb,h,segments),mat);
  mesh.position.set(x,y,z);mesh.castShadow=true;mesh.receiveShadow=true;parent.add(mesh);return mesh;
}
function sphere(parent,r,x,y,z,mat){
  const mesh=new THREE.Mesh(new THREE.SphereGeometry(r,20,16),mat);mesh.position.set(x,y,z);mesh.castShadow=true;parent.add(mesh);return mesh;
}
function buildMansion(){
  const wood=material('#8a583e'),darkWood=material('#4d3040'),wall=material('#f2dfc4'),wallPink=material('#e7c4bd'),trim=material('#fff0d9'),tile=material('#d8c6aa'),rug=material('#b86d71'),gold=material('#c99a48',.35,.55),leaf=material('#4d855c'),fabric=material('#6387a9'),cream=material('#f3d7a6');
  // Ground and timber floor.
  box(scene,46,.5,42,0,-.3,0,wood);
  for(let x=-22;x<=22;x+=1.5) box(scene,1.42,.025,41,x,-.035,0,material(x%3===0?'#a76f4e':'#996447'),{cast:false});
  // Main mansion shell with openings between wings.
  const wallH=4.5;
  box(scene,46,wallH,.5,0,wallH/2,-21,wall);
  box(scene,46,wallH,.5,0,wallH/2,21,wall);
  box(scene,.5,wallH,42,-23,wallH/2,0,wall);
  box(scene,.5,wallH,42,23,wallH/2,0,wall);
  // Room partitions; door gaps intentionally left open.
  box(scene,12,wallH,.35,-10,wallH/2,0,wallPink);
  box(scene,5,wallH,.35,5.5,wallH/2,0,wallPink);
  box(scene,.35,wallH,7,-4,wallH/2,-11.5,wallPink);
  box(scene,.35,wallH,7,4,wallH/2,11.5,wallPink);
  box(scene,9,wallH,.35,10,wallH/2,-7,wall);
  box(scene,9,wallH,.35,-10,wallH/2,7,wall);
  // Ceiling cornices and tall windows.
  for(let z=-12;z<=12;z+=8){
    for(const x of [-16.72,16.72]){
      box(scene,.09,3.2,3.2,x,2.5,z,material('#8bc3d8'));
      box(scene,.13,3.35,.12,x,2.5,z,trim);box(scene,.13,3.35,.12,x,2.5,z+1.55,trim);
      box(scene,.13,.12,3.2,x,4.1,z,trim);box(scene,.13,.12,3.2,x,.9,z,trim);
    }
  }
  // Wall moulding.
  for(const z of [-14.7,14.7]){box(scene,33,.18,.13,0,.7,z,trim);box(scene,33,.18,.13,0,3.9,z,trim);}
  // Rugs.
  box(scene,10,.07,7,0,.02,-5,rug);box(scene,8,.07,5,10,.02,7,material('#729a89'));box(scene,7,.07,5,-10,.02,9,material('#7885aa'));
  // Ballroom chandelier.
  cylinder(scene,.18,.25,.35,0,4.05,-5,gold);for(let i=0;i<8;i++){const a=i*Math.PI/4;const x=Math.cos(a)*1.4,z=-5+Math.sin(a)*1.4; cylinder(scene,.035,.035,1.1,x,3.7,z,gold,8);sphere(scene,.17,x,3.1,z,cream);}
  // Dining table and chairs.
  box(scene,5,.25,2.2,7,.95,2,darkWood);for(const x of [5,9])for(const z of [1.2,2.8])cylinder(scene,.12,.16,.95,x,.45,z,darkWood);
  for(let i=0;i<6;i++){const x=5.4+i*.62;sphere(scene,.14,x,1.16,2,material(['#e95e6a','#f3c85c','#6d9dd2'][i%3]));}
  // Sofa clusters.
  function sofa(x,z,rot=0){const g=new THREE.Group();g.position.set(x,0,z);g.rotation.y=rot;scene.add(g);box(g,3,.55,1.05,0,.48,0,fabric);box(g,3,.95,.28,0,.92,-.42,fabric);for(const sx of [-1.25,1.25])box(g,.35,.7,1.05,sx,.65,0,material('#4e7396'));for(const sx of [-.8,0,.8])box(g,.75,.5,.18,sx,.9,-.3,material('#8eabc1'));}sofa(-8,-5,.2);sofa(8,-5,-.2);sofa(-8,4,Math.PI); 
  // Bookshelves and books.
  for(const x of [-14,-6]){box(scene,2.4,3,.55,x,1.5,-10,darkWood);for(let y=.55;y<3;y+=.75){box(scene,2.3,.12,.65,x,y,-10,darkWood);for(let i=0;i<7;i++)box(scene,.18,.48,.35,x-.9+i*.3,y+.28,-10,material(['#d66d5d','#d9b65e','#7196a6','#8c719c'][i%4]));}}
  // Kitchen island, cabinets and cooker.
  for(let x of [7,11]){box(scene,2.8,1.1,.7,x,1,-10,cream);box(scene,2.9,.12,.8,x,1.6,-10,trim);}
  box(scene,3,.15,2,9,1.15,-7,material('#6e8c99'));for(let i=0;i<3;i++)cylinder(scene,.22,.22,.12,8+i,1.3,-7,material('#e7e0d1'));
  // Bedroom beds.
  for(const x of [-12,12]){box(scene,4,.45,2.5,x,.35,10,material('#8c6a55'));box(scene,3.8,.28,2.35,x,.68,10,material('#e7c7c2'));for(const dx of [-1,1])box(scene,1,.28,.65,x+dx,.9,9.25,cream);}
  // Plants, potted topiaries and wall portraits.
  for(const [x,z] of [[-15,-3],[15,3],[-15,12],[15,-12],[2,13],[-2,-13]]){
    cylinder(scene,.35,.42,.65,x,.3,z,material('#b96e50'));cylinder(scene,.025,.04,1.5,x,1.3,z,darkWood,10);sphere(scene,.65,x,2.1,z,leaf);
  }
  for(const [x,z] of [[-5,-14.65],[5,-14.65],[-5,14.65],[5,14.65]]){box(scene,1.8,1.3,.08,x,2.5,z,gold);box(scene,1.55,1.05,.05,x,2.5,z+(z<0?.06:-.06),material('#83a2ae'));}
  // Task stations.
  for(const t of TASKS){const g=new THREE.Group();g.position.set(t.x,.02,t.z);scene.add(g);cylinder(g,.5,.58,.16,0,.08,0,gold);cylinder(g,.06,.06,.8,0,.55,0,material('#725347'));sphere(g,.18,0,1,0,material('#f2c45c'));t.marker=g;}
  // Ambient room lamps.
  for(const [x,z] of [[0,-5],[9,-8],[-10,-9],[-10,9],[10,9],[0,7],[-19,-13],[-19,0],[-19,13],[19,-13],[19,0],[19,13]]){
    const l=new THREE.PointLight('#ffe4b5',24,13,2);l.position.set(x,3.4,z);scene.add(l);roomLights.push(l);
  }
  // Main entrance doors.
  box(scene,3.6,3.7,.25,0,1.85,14.6,darkWood);for(const x of [-.7,.7])sphere(scene,.09,x,1.8,14.42,gold);
  // Grand piano, fireplace, clock, telescope and detailed mansion dressing.
  const piano=material('#25202b',.28,.25);box(scene,2.2,.9,1.3,2,.55,-3,piano);box(scene,2.15,.12,1.25,2,1.05,-3,gold);for(let i=0;i<12;i++)box(scene,.12,.08,.55,1.1+i*.16,1.14,-3,trim);
  box(scene,2.5,1.7,.5,-8,.85,-2,darkWood);box(scene,2.2,1.2,.18,-8,1.15,-1.7,material('#d77b5f'));for(let i=0;i<3;i++)box(scene,.12,.7,.12,-8.7+i*.7,1.1,-1.55,gold);
  cylinder(scene,.42,.42,2.4,0,1.2,10,darkWood,12);cylinder(scene,.3,.3,.08,0,2.3,10,gold,24);for(let a=0;a<12;a++){const ang=a*Math.PI/6;box(scene,.035,.035,.12,Math.sin(ang)*.24,2.32,10+Math.cos(ang)*.24,trim);}
  cylinder(scene,.12,.2,2,13,1,-10,darkWood);cylinder(scene,.36,.36,.25,13,2,-10,gold);const telescope=cylinder(scene,.18,.28,1.5,13,2.75,-10,material('#536d85',.3,.5));telescope.rotation.x=Math.PI/3;
  for(let i=0;i<7;i++){const x=-13+i*4.2;box(scene,.9,.12,.35,x,.35,-14.55,gold);}
  // Outer garden paths and a clearly marked escape gate.
  box(scene,5,.08,12,14,.02,0,material('#c9b78f'));for(let i=0;i<5;i++){cylinder(scene,.5,.5,.35,14,.2,-9+i*4,material('#bd8260'));}
  const gate=new THREE.Group();gate.position.set(0,0,13.8);scene.add(gate);box(gate,3.8,.22,.3,0,3.6,0,darkWood);for(const x of [-1.7,1.7]){box(gate,.22,3.8,.3,x,1.9,0,gold);sphere(gate,.16,x,3.9,0,cream);}box(gate,3.2,2.7,.16,0,1.45,.1,material('#557a62'));for(let x=-1.2;x<=1.2;x+=.4)box(gate,.07,2.7,.2,x,1.45,-.02,gold);

}
async function loadCharacter(characterId=selectedCharacter){
  if(characterModels.has(characterId))return characterModels.get(characterId);
  if(characterLoads.has(characterId))return characterLoads.get(characterId);
  const entry=CHARACTER_CATALOG.find(c=>c.id===characterId)||CHARACTER_CATALOG[0];
  const promise=(async()=>{const loader=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);const gltf=await loader.loadAsync(entry.url);const record={scene:gltf.scene,animations:gltf.animations||[]};record.scene.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true;}});characterModels.set(characterId,record);for(const p of players.values())if((p.characterId||selectedCharacter)===characterId&&!avatars.has(p.id))createAvatar(p);return record;})().catch(err=>{console.error('Character model failed',entry.url,err);throw err;}).finally(()=>characterLoads.delete(characterId));
  characterLoads.set(characterId,promise);return promise;
}
async function preloadCharacters(){try{await loadCharacter(selectedCharacter);}catch(err){ui.homeStatus.textContent='Character models failed to load. Please refresh and try again.';}}
function applyTone(model,tone){model.traverse(o=>{if(o.isMesh){const mats=Array.isArray(o.material)?o.material:[o.material];const cloned=mats.map(m=>{const n=m.clone();if(n.color)n.color.set(tone);return n;});o.material=Array.isArray(o.material)?cloned:cloned[0];}});}
async function showPreviewCharacter(){
  const entry=CHARACTER_CATALOG.find(c=>c.id===selectedCharacter)||CHARACTER_CATALOG[0];$('selectedCharacterName').textContent=entry.name;
  try{const record=await loadCharacter(selectedCharacter);if(previewModel)scene.remove(previewModel);previewModel=cloneSkeleton(record.scene);previewModel.scale.setScalar(.92);previewModel.position.set(0,0,0);applyTone(previewModel,selectedTone);scene.add(previewModel);previewMixer=new THREE.AnimationMixer(previewModel);const idle=record.animations.find(a=>a.name.toLowerCase().includes('idle'))||record.animations[0];if(idle)previewMixer.clipAction(idle).play();camera.position.set(4.8,3.4,6.2);camera.lookAt(0,.85,0);}catch(err){$('selectedCharacterName').textContent='Model failed to load';}
}
function renderCharacterChoices(){$('characterGrid').innerHTML=CHARACTER_CATALOG.map(c=>'<button class="character-choice '+(c.id===selectedCharacter?'active':'')+'" data-character="'+c.id+'"><span class="choice-icon">'+c.icon+'</span>'+c.name+'</button>').join('');$('characterGrid').querySelectorAll('[data-character]').forEach(b=>b.addEventListener('click',async()=>{selectedCharacter=b.dataset.character;renderCharacterChoices();await showPreviewCharacter();}));}
function renderToneChoices(){$('colorRow').innerHTML=OUTFIT_TONES.map(t=>'<button class="color-swatch '+(t===selectedTone?'active':'')+'" data-tone="'+t+'" style="background:'+t+'"></button>').join('');$('colorRow').querySelectorAll('[data-tone]').forEach(b=>b.addEventListener('click',async()=>{selectedTone=b.dataset.tone;renderToneChoices();await showPreviewCharacter();}));}
async function openCustomize(){showOnly(null);ui.customize.classList.remove('hidden');$('customizePlayerName').value=ui.name.value||localName||'Guest';$('customizeStage').appendChild(renderer.domElement);resizeRenderer();renderCharacterChoices();renderToneChoices();await showPreviewCharacter();}
function closeCustomize(){if(previewModel)scene.remove(previewModel);previewModel=null;previewMixer=null;$('game').appendChild(renderer.domElement);ui.customize.classList.add('hidden');showOnly('home');resizeRenderer();}
function saveCustomize(){localStorage.setItem('lastGuestCharacter',selectedCharacter);localStorage.setItem('lastGuestTone',selectedTone);ui.name.value=$('customizePlayerName').value.trim().slice(0,16)||'Guest';localStorage.setItem('lastGuestName',ui.name.value);closeCustomize();}
function createFallbackAvatar(p){
  const group=new THREE.Group();
  const palette=['#f3a45f','#df7d8d','#78a8d9','#75b88c','#b58bd2','#dfbd63','#5bb6b1','#e18c54','#9998d8','#d88fb8'];
  const shirt=material(p.color||palette[0],.72),skin=material(['#f2c6a5','#d99e78','#f0c09a','#a96f50'][Math.abs((p.name||'G').charCodeAt(0))%4]),pants=material('#35445e'),shoe=material('#292c3b'),hair=material(['#49332e','#26242b','#8a5737','#d6b06a'][Math.abs((p.name||'G').charCodeAt(0))%4]);
  const part=(geo,mat,x,y,z)=>{const m=new THREE.Mesh(geo,mat);m.position.set(x,y,z);m.castShadow=true;m.receiveShadow=true;group.add(m);return m;};
  part(new THREE.CapsuleGeometry(.29,.48,5,10),shirt,0,1.02,0);
  part(new THREE.SphereGeometry(.255,16,12),skin,0,1.68,.015);
  part(new THREE.SphereGeometry(.27,14,10,0,Math.PI*2,0,Math.PI*.56),hair,0,1.78,-.025);
  for(const x of [-.085,.085]){part(new THREE.SphereGeometry(.028,8,8),material('#29232a'),x,1.69,.245);part(new THREE.SphereGeometry(.012,8,8),material('#ffffff'),x-.008,1.7,.267);}
  part(new THREE.BoxGeometry(.09,.025,.025),material('#8d4d4b'),0,1.58,.255);
  for(const x of [-.13,.13]){const leg=part(new THREE.CapsuleGeometry(.095,.42,4,8),pants,x,.43,0);leg.rotation.z=x*.35;part(new THREE.BoxGeometry(.18,.13,.32),shoe,x,.12,.07);}
  for(const x of [-.36,.36]){const arm=part(new THREE.CapsuleGeometry(.085,.38,4,8),shirt,x,1.03,0);arm.rotation.z=x>0?-.18:.18;}
  group.position.set(p.x,0,p.z);group.rotation.y=Math.PI;
  group.userData.characterId=p.characterId||selectedCharacter;group.userData.isFallback=true;group.userData.motion='idle';
  const ring=new THREE.Mesh(new THREE.CircleGeometry(.56,28),new THREE.MeshBasicMaterial({color:p.color||'#f3a94b',transparent:true,opacity:.8,side:THREE.DoubleSide}));ring.rotation.x=-Math.PI/2;ring.position.y=.035;group.add(ring);
  const labelCanvas=document.createElement('canvas');labelCanvas.width=256;labelCanvas.height=64;const ctx=labelCanvas.getContext('2d');ctx.fillStyle='rgba(44,35,61,.82)';ctx.beginPath();ctx.roundRect(8,8,240,48,18);ctx.fill();ctx.font='bold 25px Arial';ctx.textAlign='center';ctx.fillStyle='#fff';ctx.fillText(String(p.name||'Guest').slice(0,16),128,40);
  const label=new THREE.Sprite(new THREE.SpriteMaterial({map:new THREE.CanvasTexture(labelCanvas),transparent:true,depthWrite:false}));label.scale.set(1.45,.36,1);label.position.y=2.25;group.add(label);
  scene.add(group);avatars.set(p.id,group);return group;
}
function createAvatar(p){
  const id=p.characterId||selectedCharacter,record=characterModels.get(id);
  if(!record)return createFallbackAvatar(p);
  const model=cloneSkeleton(record.scene);model.scale.setScalar(.92);model.position.set(p.x,0,p.z);model.rotation.y=Math.PI;
  applyTone(model,p.tone||'#ffffff');scene.add(model);
  const mixer=new THREE.AnimationMixer(model);const idle=record.animations.find(a=>a.name.toLowerCase().includes('idle'))||record.animations[0];if(idle)mixer.clipAction(idle).play();
  const ring=new THREE.Mesh(new THREE.CircleGeometry(.56,28),new THREE.MeshBasicMaterial({color:p.color||'#f3a94b',transparent:true,opacity:.8,side:THREE.DoubleSide}));ring.rotation.x=-Math.PI/2;ring.position.y=.035;model.add(ring);
  model.userData.characterId=id;model.userData.animations=record.animations;model.userData.isFallback=false;avatars.set(p.id,model);mixers.set(p.id,mixer);return model;
}
function updateAvatar(p,dt){
  let model=avatars.get(p.id);
  if(!model)model=createAvatar(p);
  if(!model)return;
  const id=p.characterId||selectedCharacter;
  if(model.userData.characterId!==id|| (model.userData.isFallback&&characterModels.has(id))){removeAvatar(p.id);model=createAvatar(p);if(!model)return;}
  model.position.x=THREE.MathUtils.damp(model.position.x,p.x,9,dt);
  model.position.z=THREE.MathUtils.damp(model.position.z,p.z,9,dt);
  const moving=!!(p.moveX||p.moveZ);
  if(moving)model.rotation.y=Math.atan2(p.moveX,p.moveZ);
  const mixer=mixers.get(p.id),clips=model.userData.animations||[];
  if(mixer){const wanted=moving?'walk':'idle';if(model.userData.motion!==wanted){const clip=moving?(clips.find(a=>a.name.toLowerCase().includes('walk'))||clips.find(a=>a.name.toLowerCase().includes('run'))):(clips.find(a=>a.name.toLowerCase().includes('idle'))||clips[0]);if(clip){mixer.stopAllAction();mixer.clipAction(clip).play();model.userData.motion=wanted;}}mixer.update(dt);}
  else if(model.userData.isFallback){const swing=moving?Math.sin(performance.now()*.012)*.12:0;model.children.forEach((child,i)=>{if(child.geometry?.type==='CapsuleGeometry'&&i>=5&&i<=6)child.rotation.z=(i===5?1:-1)*swing;});}
  model.visible=p.alive;
}
function removeAvatar(id){const a=avatars.get(id);if(a){scene.remove(a);avatars.delete(id);}mixers.delete(id);}
function addPlayer(p){players.set(p.id,{...p});loadCharacter(p.characterId||selectedCharacter).catch(()=>{});}
function createPlayer(id,name,isLocal=false,bot=false){
  const palette=['#ffb14f','#e97885','#77a7df','#78b991','#ba8ed1','#e2bd61','#65b8b9','#e18c54','#9c9cdd','#e7a1c7'];
  const index=players.size;
  const p={id,name,x:(Math.random()-.5)*5,z:(Math.random()-.5)*7,alive:true,role:'guest',isLocal,bot,color:palette[index%palette.length],colorHue:index*.07,characterId:isLocal?selectedCharacter:CHARACTER_CATALOG[(index+1)%CHARACTER_CATALOG.length].id,tone:isLocal?selectedTone:'#ffffff',moveX:0,moveZ:0,tasks:[],completed:[],emergencyUsed:false};
  players.set(id,p);loadCharacter(p.characterId).catch(()=>{});return p;
}
function assignRoles(){
  const list=[...players.values()].filter(p=>p.alive);
  const shuffled=[...list].sort(()=>Math.random()-.5);
  shuffled.slice(0,2).forEach(p=>p.role='killer');
  shuffled.slice(2).forEach(p=>p.role='guest');
  for(const p of list){p.tasks=[...TASKS].sort(()=>Math.random()-.5).slice(0,8).map(t=>t.id);p.completed=[];p.emergencyUsed=false;}
  localRole=players.get(localId)?.role||'guest';
  const partners=list.filter(p=>p.role==='killer'&&p.id!==localId);killerPartner=partners[0]?.name||'';
}
function startSolo(){
  isSolo=true;isHost=true;localId='solo-you';localName=cleanName();
  players.clear();avatars.forEach((_,id)=>removeAvatar(id));createPlayer(localId,localName,true,false);
  for(let i=1;i<MAX_PLAYERS;i++)createPlayer('bot-'+i,['Poppy','Milo','Biscuit','Daisy','Pickles','Sunny','Noodle','Coco','Muffin'][i-1],false,true);
  assignRoles();beginGame();showOnly(null);ui.hud.classList.remove('hidden');showRole();renderTasks();
}
function cleanName(){return (ui.name.value.trim()||'Guest').slice(0,16);}
function randomCode(){return Math.random().toString(36).slice(2,8).toUpperCase();}
function createPrivateRoom(){
  localName=cleanName();const code=randomCode();setStatus('Creating your room...');
  peer=new Peer('lg'+code.toLowerCase());
  peer.on('open',id=>{isHost=true;isSolo=false;localId=id;players.clear();createPlayer(localId,localName,true,false);connections.clear();ui.lobbyCode.textContent=code;ui.lobbyInfo.textContent='Share this code with up to 9 friends. You are the host.';renderRoster();showOnly('lobby');});
  peer.on('connection',conn=>{connections.set(conn.peer,conn);conn.on('data',data=>handleHostMessage(conn.peer,data));conn.on('open',()=>{});conn.on('close',()=>{players.delete(conn.peer);connections.delete(conn.peer);renderRoster();});});
  peer.on('error',e=>setStatus('Room connection error: '+e.type+'. Try creating another room.'));
}
function joinPrivateRoom(){
  const code=ui.roomCode.value.trim().toUpperCase();if(code.length!==6){setStatus('Enter the six-character room code.');return;}
  localName=cleanName();setStatus('Connecting to room '+code+'...');
  peer=new Peer();
  peer.on('open',id=>{
    localId=id;hostConnection=peer.connect('lg'+code.toLowerCase(),{reliable:true});
    hostConnection.on('open',()=>{hostConnection.send({type:'join',name:localName,id,characterId:selectedCharacter,tone:selectedTone});setStatus('Connected! Waiting for the host to start.');});
    hostConnection.on('data',data=>handleClientMessage(data));
    hostConnection.on('error',()=>setStatus('Could not connect. Check the code and try again.'));
  });
  peer.on('error',e=>setStatus('Connection error: '+e.type));
}
function handleHostMessage(from,data){
  if(!data||typeof data!=='object')return;
  if(data.type==='join'){
    if(players.size>=MAX_PLAYERS||gameStarted)return;
    const p=createPlayer(from,String(data.name||'Guest').slice(0,16));p.characterId=CHARACTER_CATALOG.some(c=>c.id===data.characterId)?data.characterId:'female-a';p.tone=typeof data.tone==='string'?data.tone:'#ffffff';loadCharacter(p.characterId).catch(()=>{});connections.get(from)?.send({type:'welcome',id:from,hostId:localId,code:ui.lobbyCode.textContent,players:[...players.values()].map(publicPlayer)});
    renderRoster();
  }
  if(data.type==='move'&&gameStarted){const p=players.get(from);if(p&&p.alive){p.moveX=clamp(data.x,-1,1);p.moveZ=clamp(data.z,-1,1);}}
  if(data.type==='pick'&&phase==='night'){const killer=players.get(from),target=players.get(data.target);if(killer?.alive&&killer.role==='killer'&&target?.alive&&target.role!=='killer')killerPicks.set(from,data.target);}
  if(data.type==='vote'&&phase==='meeting')voteTally.set(from,data.target||'skip');
  if(data.type==='call'&&phase==='day'){const caller=players.get(from);if(caller&&caller.alive&&!caller.emergencyUsed){caller.emergencyUsed=true;startMeeting(caller.name+' called an emergency meeting.',from);}}
  if(data.type==='task'&&phase==='day'){const p=players.get(from);if(p&&p.tasks.includes(data.task)&&!p.completed.includes(data.task))p.completed.push(data.task);}

}
function handleClientMessage(data){
  if(!data||typeof data!=='object')return;
  if(data.type==='welcome'){localId=data.id;ui.lobbyCode.textContent=data.code;showOnly('lobby');$('startOnline').classList.add('hidden');for(const p of (data.players||[])){players.set(p.id,p);loadCharacter(p.characterId||'female-a').catch(()=>{});}}
  if(data.type==='lobby'){ui.lobbyInfo.textContent=data.info;ui.roster.innerHTML=data.players.map(p=>'<div class="roster-person">'+escapeHtml(p.name)+'</div>').join('');$('startOnline').classList.add('hidden');}
  if(data.type==='start'){localRole=data.role;localAlive=true;killerPartner=data.partner||'';gameStarted=true;phase='day';phaseRemaining=DAY_SECONDS;localTasks=data.tasks||[];showOnly(null);ui.hud.classList.remove('hidden');showRole();renderTasks();}
  if(data.type==='state'){for(const p of data.players||[])loadCharacter(p.characterId||'female-a').catch(()=>{});applySnapshot(data);}
  if(data.type==='meeting')openMeeting(data.reason,data.players,data.remaining);
  if(data.type==='announcement')showAnnouncement(data.name,data.text);
  if(data.type==='end')endGame(data.winner,data.message);
}
function publicPlayer(p){return{id:p.id,name:p.name,x:p.x,z:p.z,alive:p.alive,color:p.color,moveX:p.moveX,moveZ:p.moveZ,characterId:p.characterId||'female-a',tone:p.tone||'#ffffff',completed:p.completed||[],emergencyUsed:!!p.emergencyUsed};}
function broadcastLobby(){
  const list=[...players.values()].map(publicPlayer);
  for(const c of connections.values())c.send({type:'lobby',players:list,info:players.size+' / 10 guests in the mansion. Host can start with 4 or more.'});
}
function renderRoster(){
  ui.roster.innerHTML=[...players.values()].map((p,i)=>'<div class="roster-person"><span class="roster-dot" style="background:'+p.color+'"></span>'+escapeHtml(p.name)+(p.isLocal?' (YOU)':'')+'</div>').join('');
  ui.lobbyInfo.textContent=players.size+' / 10 guests in the mansion. Start with at least 4.';
  broadcastLobby();
}
function startOnlineMatch(){
  if(!isHost)return;
  if(players.size<4){ui.lobbyInfo.textContent='At least 4 players are needed to start a match.';return;}
  assignRoles();beginGame();
  for(const [id,c] of connections){const p=players.get(id);const partner=[...players.values()].find(q=>q.role==='killer'&&q.id!==id);c.send({type:'start',role:p.role,tasks:p.tasks,partner:p.role==='killer'?(partner?.name||''):''});}
  showOnly(null);ui.hud.classList.remove('hidden');showRole();renderTasks();
}
function beginGame(){gameStarted=true;phase='day';phaseRemaining=DAY_SECONDS;phaseEnds=performance.now()+DAY_SECONDS*1000;voteTally.clear();killerPicks.clear();ui.phase.textContent='DAYTIME';ui.hint.textContent=localRole==='killer'?'Blend in and complete your tasks.':'Complete your mansion mini-games and watch the others.';}
function showRole(){
  const killer=localRole==='killer';ui.roleToast.textContent=killer?('YOU ARE A KILLER. BLEND IN.'+(killerPartner?' YOUR PARTNER: '+killerPartner:'')):'YOU ARE INNOCENT. COMPLETE YOUR MANSION TASKS.';
  ui.roleToast.classList.remove('hidden');ui.roleToast.classList.toggle('killer',killer);
  setTimeout(()=>ui.roleToast.classList.add('hidden'),5200);
}
function renderSettings(){const rows=[['up','MOVE UP'],['down','MOVE DOWN'],['left','MOVE LEFT'],['right','MOVE RIGHT'],['interact','INTERACT']];$('controlRows').innerHTML=rows.map(([id,label])=>'<div class="control-row"><span>'+label+'</span><button data-bind="'+id+'">'+(waitingForControl===id?'PRESS A KEY':controls[id])+'</button></div>').join('');$('controlRows').querySelectorAll('[data-bind]').forEach(b=>b.addEventListener('click',()=>{waitingForControl=b.dataset.bind;renderSettings();}));}
function openSettings(){ui.settings.classList.remove('hidden');renderSettings();}
function closeSettings(){ui.settings.classList.add('hidden');waitingForControl=null;}
function renderTasks(){
  const p=players.get(localId);localTasks=p?.tasks||localTasks;
  ui.taskList.innerHTML=localTasks.map(id=>{const t=TASKS.find(x=>x.id===id);const done=p?.completed?.includes(id);return'<div class="task-line '+(done?'done':'')+'"><span>'+(done?'✓':'○')+'</span>'+t.name+'</div>';}).join('');
}
let activeMini=null;
function openTask(t){if(phase!=='day'||!localAlive)return;selectedTask=t;taskDone=false;ui.taskHeading.textContent=t.name;ui.taskDescription.textContent=t.description;ui.taskProgress.style.width='0%';ui.taskModal.classList.remove('hidden');startMiniGame(t);}
function miniFinish(){if(taskDone)return;taskDone=true;const p=players.get(localId);if(isHost){if(p&&!p.completed.includes(selectedTask.id))p.completed.push(selectedTask.id);renderTasks();}else hostConnection?.send({type:'task',task:selectedTask.id});ui.taskHeading.textContent='TASK COMPLETE!';ui.taskDescription.textContent='Great work. Back to the mansion.';ui.taskProgress.style.width='100%';$('miniGameArea').innerHTML='<div class="mini-success">✓ COMPLETED</div>';setTimeout(()=>ui.taskModal.classList.add('hidden'),850);}
function startMiniGame(t){
 const area=$('miniGameArea'),type=['memory','wires','code','sort'][Math.floor(Math.random()*4)];activeMini={type,step:0};
 if(type==='memory'){const symbols=['●','◆','★','▲'],seq=Array.from({length:4},()=>Math.floor(Math.random()*4));area.innerHTML='<p class="mini-instruction">MEMORISE THE LIGHTS, THEN REPEAT THE SEQUENCE.</p><div class="memory-grid">'+symbols.map((v,i)=>'<button class="memory-tile" data-mem="'+i+'" disabled>'+v+'</button>').join('')+'</div><p id="miniStatus">WATCH THE PATTERN...</p>';let idx=0;const show=()=>{const b=area.querySelector('[data-mem="'+seq[idx]+'"]');b.classList.add('lit');setTimeout(()=>{b.classList.remove('lit');idx++;if(idx<seq.length)setTimeout(show,250);else{area.querySelectorAll('[data-mem]').forEach(x=>x.disabled=false);$('miniStatus').textContent='YOUR TURN — REPEAT IT';}},500);};setTimeout(show,350);area.querySelectorAll('[data-mem]').forEach(b=>b.addEventListener('click',()=>{if(Number(b.dataset.mem)!==seq[activeMini.step]){activeMini.step=0;$('miniStatus').textContent='WRONG ORDER — TRY AGAIN';return;}activeMini.step++;if(activeMini.step===4)miniFinish();else $('miniStatus').textContent='CORRECT · '+activeMini.step+'/4';}));}
 else if(type==='wires'){const colors=['red','blue','yellow','green'],order=[...colors].sort(()=>Math.random()-.5);area.innerHTML='<p class="mini-instruction">CONNECT EACH CABLE TO ITS MATCHING SOCKET.</p><div class="wire-grid">'+colors.map(c=>'<button class="wire-button '+c+'" data-wire="'+c+'">'+c.toUpperCase()+'</button>').join('')+'</div><div class="wire-targets">'+order.map((c,i)=>'<button class="wire-slot" data-slot="'+i+'">SOCKET '+(i+1)+'</button>').join('')+'</div><p id="miniStatus">SELECT A CABLE, THEN ITS SOCKET.</p>';let chosen=null;area.querySelectorAll('[data-wire]').forEach(b=>b.addEventListener('click',()=>{chosen=b.dataset.wire;area.querySelectorAll('[data-wire]').forEach(x=>x.classList.toggle('selected',x===b));}));area.querySelectorAll('[data-slot]').forEach(b=>b.addEventListener('click',()=>{if(!chosen)return;const slot=Number(b.dataset.slot);if(order[slot]!==chosen){$('miniStatus').textContent='NOT A MATCH — TRY AGAIN';return;}b.textContent='✓ '+chosen.toUpperCase();b.disabled=true;area.querySelector('[data-wire="'+chosen+'"]').disabled=true;chosen=null;if(area.querySelectorAll('[data-slot]:disabled').length===4)miniFinish();}));}
 else if(type==='code'){const target=[4,2,8];area.innerHTML='<p class="mini-instruction">CRACK THE SAFE: A CHAIR HAS 4 LEGS, A BICYCLE HAS 2 WHEELS, AN OCTAGON HAS 8 SIDES.</p><div class="code-row">'+[0,1,2].map(i=>'<input class="code-digit" data-digit="'+i+'" inputmode="numeric" maxlength="1" placeholder="?">').join('')+'</div><p id="miniStatus">ENTER THE 3 DIGITS AND CHECK.</p><button id="checkMini" class="primary">UNLOCK</button>';area.querySelector('#checkMini').addEventListener('click',()=>{const guess=[...area.querySelectorAll('[data-digit]')].map(x=>Number(x.value));if(guess.every((n,i)=>n===target[i]))miniFinish();else $('miniStatus').textContent='Wrong combination. Try again.';});}
 else{const correct=['A','B','C','D'],shuffled=[...correct].sort(()=>Math.random()-.5);area.innerHTML='<p class="mini-instruction">SORT THE BOOKS IN ORDER: A → B → C → D.</p><div class="sort-grid">'+shuffled.map(c=>'<button class="sort-book" data-book="'+c+'">'+c+'</button>').join('')+'</div><p id="miniStatus">CLICK THE BOOKS IN ORDER.</p>';let n=0;area.querySelectorAll('[data-book]').forEach(b=>b.addEventListener('click',()=>{if(b.dataset.book!==correct[n]){$('miniStatus').textContent='WRONG BOOK — START AGAIN';n=0;area.querySelectorAll('[data-book]').forEach(x=>{x.disabled=false;x.classList.remove('picked');});return;}b.disabled=true;b.classList.add('picked');n++;$('miniStatus').textContent='SORTED · '+n+'/4';if(n===4)miniFinish();}));}
}
function completeTask(){miniFinish();}
function interact(){
  if(phase!=='day'||!localAlive||!ui.taskModal.classList.contains('hidden'))return;
  const p=players.get(localId);if(!p)return;
  const availableTasks=p.tasks||localTasks,completedTasks=p.completed||[];
  let nearest=null,dist=2.3;
  for(const t of TASKS){if(!availableTasks.includes(t.id)||completedTasks.includes(t.id))continue;const d=Math.hypot(p.x-t.x,p.z-t.z);if(d<dist){nearest=t;dist=d;}}
  if(nearest)openTask(nearest);else ui.hint.textContent='No task nearby — explore the mansion.';
}
function startNight(){
  phase='night';phaseRemaining=NIGHT_SECONDS;phaseEnds=performance.now()+NIGHT_SECONDS*1000;killerPicks.clear();
  ui.phase.textContent='NIGHT';ui.phaseDot.className='night';
  if(localRole!=='killer')ui.blackout.classList.remove('hidden');
  else ui.hint.textContent='CLICK A GUEST TO SELECT TONIGHT’S TARGET.';
  if(isSolo){
    const killers=[...players.values()].filter(p=>p.alive&&p.role==='killer');
    if(!killers.some(p=>p.id===localId)){const target=chooseBotTarget();if(target)killerPicks.set(killers[0]?.id||'botkiller',target.id);}
  }
  if(isHost)broadcastState();
}
function chooseBotTarget(){
  const candidates=[...players.values()].filter(p=>p.alive&&p.role!=='killer');
  if(!candidates.length)return null;
  return candidates[Math.floor(Math.random()*candidates.length)];
}
function resolveKillerPicks(){
  const picks=[...killerPicks.values()].filter(Boolean);
  if(picks.length>=2&&picks.every(x=>x===picks[0]))eliminate(picks[0]);
}
function endNight(){
  if(isHost){
    const picks=[...killerPicks.values()].filter(Boolean);
    let victim=null;
    if(isSolo){
      const aliveKillers=[...players.values()].filter(p=>p.alive&&p.role==='killer');
      if(aliveKillers.some(p=>p.id===localId)&&killerPicks.has(localId))victim=killerPicks.get(localId);
      else if(aliveKillers.length){const candidates=[...players.values()].filter(p=>p.alive&&p.role!=='killer');victim=candidates[Math.floor(Math.random()*candidates.length)]?.id||null;}
    }else if(picks.length>=2&&picks.every(x=>x===picks[0]))victim=picks[0];
    if(victim)eliminate(victim);
    startAnnouncement(victim);
  }else{hostConnection?.send({type:'nightDone'});}
}
function eliminate(id){
  const p=players.get(id);if(!p||!p.alive)return;
  p.alive=false;const a=avatars.get(id);if(a)a.visible=false;
  if(id===localId){localAlive=false;ui.blackout.classList.add('hidden');ui.hint.textContent='YOU ARE A GHOST — WATCH THE MANSION.';}
}
function startAnnouncement(victimId){
  phase='announcement';const victim=victimId?players.get(victimId):null;
  const name=victim?victim.name:'Nobody';
  for(const c of connections.values())c.send({type:'announcement',name,text:victim?'A guest did not make it through the night.':'The killers could not agree on a target.'});
  showAnnouncement(name,victim?'A guest did not make it through the night.':'The killers could not agree on a target.');
  if(isHost)broadcastState();
}
function showAnnouncement(name,text){
  ui.blackout.classList.add('hidden');ui.announceName.textContent=name==='Nobody'?'NO ONE WAS ELIMINATED':name+' WAS ELIMINATED';
  ui.announceText.textContent=text;ui.announcement.classList.remove('hidden');
}
function continueMorning(){
  ui.announcement.classList.add('hidden');
  if(isHost){startMeeting('Morning assembly: discuss the night and vote.',null);}
}
function startMeeting(reason,caller){
  if(phase!=='day'&&phase!=='announcement')return;
  phase='meeting';meetingReason=reason;phaseRemaining=VOTE_SECONDS;phaseEnds=performance.now()+VOTE_SECONDS*1000;voteTally.clear();
  openMeeting(reason,[...players.values()].filter(p=>p.alive).map(publicPlayer),VOTE_SECONDS);
  for(const c of connections.values())c.send({type:'meeting',reason,players:[...players.values()].filter(p=>p.alive).map(publicPlayer),remaining:VOTE_SECONDS});
}
function openMeeting(reason,list,remaining=VOTE_SECONDS){
  ui.blackout.classList.add('hidden');ui.skipVote.disabled=!localAlive;ui.meetingReason.textContent=reason;ui.meetingTitle.textContent='WHO LOOKS SUSPICIOUS?';
  ui.voteGrid.innerHTML=list.filter(p=>p.alive&&p.id!==localId).map(p=>'<button class="vote-person" data-vote="'+p.id+'">'+escapeHtml(p.name)+'</button>').join('');
  ui.voteGrid.querySelectorAll('[data-vote]').forEach(b=>b.addEventListener('click',()=>castVote(b.dataset.vote)));
  ui.meeting.classList.remove('hidden');ui.voteTimer.textContent='VOTING · '+formatTime(remaining);
}
function castVote(target){
  if(!localAlive)return;
  if(isHost){voteTally.set(localId,target);if(isSolo)resolveVote(false);}
  else hostConnection?.send({type:'vote',target});
  ui.meeting.querySelectorAll('button').forEach(b=>b.disabled=true);
  ui.voteTimer.textContent='VOTE SUBMITTED';
}
function resolveVote(force){
  if(!isHost)return;
  if(!force&&isSolo)return;
  const counts=new Map();for(const target of voteTally.values())counts.set(target,(counts.get(target)||0)+1);
  // Practice bots cast plausible but imperfect votes.
  if(isSolo){for(const p of players.values()){if(p.alive&&!p.isLocal) {const target=Math.random()<.38?[...players.values()].find(q=>q.role==='killer'&&q.alive)?.id:'skip';counts.set(target||'skip',(counts.get(target||'skip')||0)+1);}}}
  const sorted=[...counts.entries()].sort((a,b)=>b[1]-a[1]);const tie=sorted.length>1&&sorted[0][1]===sorted[1][1];
  const target=sorted[0]&&!tie?sorted[0][0]:null;
  if(target&&target!=='skip')eliminate(target);
  ui.meeting.classList.add('hidden');
  const living=[...players.values()].filter(p=>p.alive),killers=living.filter(p=>p.role==='killer').length;
  if(killers===0)finish('guests','The guests exposed both killers. The mansion is safe again!');
  else if(killers>=living.length-killers)finish('killers','The killers took control of the party. Nobody is leaving!');
  else startNextDay();
  broadcastState();
}
function startNextDay(){phase='day';phaseRemaining=DAY_SECONDS;phaseEnds=performance.now()+DAY_SECONDS*1000;ui.phase.textContent='DAYTIME';ui.phaseDot.className='';killerPicks.clear();if(localAlive)ui.hint.textContent='ARROW KEYS MOVE · E INTERACT';}
function finish(winner,message){
  phase='ended';gameStarted=false;ui.blackout.classList.add('hidden');ui.meeting.classList.add('hidden');
  ui.end.classList.remove('hidden');$('endTitle').textContent=winner==='guests'?'GUESTS WIN!':'KILLERS WIN!';$('endMessage').textContent=message;
  for(const c of connections.values())c.send({type:'end',winner,message});
}
function endGame(winner,message){ui.blackout.classList.add('hidden');ui.meeting.classList.add('hidden');ui.end.classList.remove('hidden');$('endTitle').textContent=winner==='guests'?'GUESTS WIN!':'KILLERS WIN!';$('endMessage').textContent=message;}
function emergencyMeeting(){
  if(phase!=='day'||!localAlive)return;
  const p=players.get(localId);if(!p||p.emergencyUsed)return;
  p.emergencyUsed=true;ui.emergency.disabled=true;
  if(isHost)startMeeting(localName+' called an emergency meeting.',localId);
  else hostConnection?.send({type:'call'});
}
function applySnapshot(data){
  phase=data.phase;phaseRemaining=data.remaining;localRole=data.role;localAlive=data.alive;
  for(const raw of data.players){let p=players.get(raw.id);if(!p){p={...raw};players.set(raw.id,p);}Object.assign(p,raw);updateAvatar(p,.016);}
  for(const [id,p] of players){if(!data.players.some(x=>x.id===id)){removeAvatar(id);players.delete(id);}}
  updateHud();
  if(phase==='night'&&localRole!=='killer')ui.blackout.classList.remove('hidden');else ui.blackout.classList.add('hidden');
  if(phase==='meeting'&&!ui.meeting.classList.contains('hidden')){}
}
function broadcastState(){
  if(!isHost)return;
  const list=[...players.values()].map(publicPlayer);
  for(const [id,c] of connections){const p=players.get(id);c.send({type:'state',phase,remaining:phaseRemaining,players:list,role:p?.role||'guest',alive:p?.alive??false});}
}
function updateHud(){
  ui.phase.textContent=phase==='day'?'DAYTIME':phase==='night'?'NIGHT':phase.toUpperCase();
  ui.phaseDot.className=phase==='night'?'night':'';
  ui.clock.textContent=formatTime(phaseRemaining);
  ui.alive.textContent=[...players.values()].filter(p=>p.alive).length;

  ui.emergency.disabled=phase!=='day'||!localAlive||!!players.get(localId)?.emergencyUsed;
  if(phase==='night'&&localRole!=='killer')ui.blackout.classList.remove('hidden');
}
function formatTime(sec){sec=Math.max(0,Math.ceil(sec));return String(Math.floor(sec/60)).padStart(2,'0')+':'+String(sec%60).padStart(2,'0');}
function clamp(v,min,max){return Math.max(min,Math.min(max,v));}
function escapeHtml(s){return String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}
function updateBots(dt){
  if(!isSolo||!gameStarted)return;
  for(const p of players.values()){
    if(!p.bot||!p.alive)continue;
    let target=botTargets.get(p.id);
    if(!target||Math.hypot(p.x-target.x,p.z-target.z)<.7){target=TASKS[Math.floor(Math.random()*TASKS.length)];botTargets.set(p.id,target);}
    if(phase==='day'){const dx=target.x-p.x,dz=target.z-p.z,len=Math.hypot(dx,dz)||1;p.moveX=dx/len;p.moveZ=dz/len;moveWithCollision(p,p.moveX*dt*1.25,p.moveZ*dt*1.25);}
  }
}
function hostTick(dt){
  if(!isHost||!gameStarted)return;
  for(const p of players.values()){if(!p.isLocal&&!p.bot&&p.alive){moveWithCollision(p,(p.moveX||0)*dt*4.1,(p.moveZ||0)*dt*4.1);}}
  if(phase==='day'){
    phaseRemaining=Math.max(0,phaseRemaining-dt);if(phaseRemaining<=0)startNight();
  }else if(phase==='night'){
    phaseRemaining=Math.max(0,phaseRemaining-dt);if(phaseRemaining<=0)endNight();
  }else if(phase==='meeting'){
    phaseRemaining=Math.max(0,phaseRemaining-dt);if(phaseRemaining<=0)resolveVote(true);
  }
  if(++frame%6===0)broadcastState();
}
function canOccupy(x,z){if(x<worldBounds.minX||x>worldBounds.maxX||z<worldBounds.minZ||z>worldBounds.maxZ)return false;for(const r of solidRects){const cx=clamp(x,r.x-r.w/2,r.x+r.w/2),cz=clamp(z,r.z-r.d/2,r.z+r.d/2);if(Math.hypot(x-cx,z-cz)<PLAYER_RADIUS)return false;}return true;}
function moveWithCollision(p,dx,dz){const nx=p.x+dx,nz=p.z+dz;if(canOccupy(nx,nz)){p.x=nx;p.z=nz;return;}if(canOccupy(nx,p.z))p.x=nx;if(canOccupy(p.x,nz))p.z=nz;}
function updateLocalMovement(dt){
  const p=players.get(localId);if(!p||!p.alive||!gameStarted||phase==='meeting'||phase==='night'||phase==='announcement')return;
  let x=(keys.right?1:0)-(keys.left?1:0),z=(keys.down?1:0)-(keys.up?1:0);
  const mobile=window.mobileInput||{x:0,z:0};x+=mobile.x;z+=mobile.z;
  const len=Math.hypot(x,z);if(len>1){x/=len;z/=len;}
  p.moveX=x;p.moveZ=z;moveWithCollision(p,x*dt*4.1,z*dt*4.1);
  if(!isHost&&performance.now()-lastSend>65){hostConnection?.send({type:'move',x,z});lastSend=performance.now();}
}
function onWorldClick(event){
  if(phase!=='night'||localRole!=='killer'||!localAlive)return;
  const rect=renderer.domElement.getBoundingClientRect();pointer.x=((event.clientX-rect.left)/rect.width)*2-1;pointer.y=-((event.clientY-rect.top)/rect.height)*2+1;
  raycaster.setFromCamera(pointer,camera);
  const hits=raycaster.intersectObjects([...avatars.values()],true);if(!hits.length)return;
  const targetModel=[...avatars.entries()].find(([id,m])=>{const p=players.get(id);return p&&p.alive&&p.role!=='killer'&&id!==localId&&!!m.getObjectById(hits[0].object.id);});
  const targetId=targetModel?.[0];if(!targetId)return;
  if(isHost){killerPicks.set(localId,targetId);if(isSolo){killerPicks.set('botkiller',targetId);}ui.hint.textContent='TARGET SELECTED — WAIT FOR THE OTHER KILLER.';}
  else hostConnection?.send({type:'pick',target:targetId});
}
function animate(){
  requestAnimationFrame(animate);if(!renderer)return;
  const dt=Math.min(clock3d.getDelta(),.05);
  updateLocalMovement(dt);updateBots(dt);hostTick(dt);
  if(previewModel){previewYaw+=dt*.4;previewModel.rotation.y=previewYaw;if(previewMixer)previewMixer.update(dt);}
  const me=players.get(localId);
  if(me){
    if(ui.customize.classList.contains('hidden')){desiredCamera.set(me.x+7.5,10.8,me.z+9.5);camera.position.lerp(desiredCamera,1-Math.pow(.001,dt));camera.lookAt(me.x,0,me.z);}else{camera.position.set(4.8,3.4,6.2);camera.lookAt(0,.85,0);}
  }
  for(const p of players.values())updateAvatar(p,dt);
  for(const t of TASKS){if(t.marker){const pulse=1+Math.sin(performance.now()*.003+t.x)*.08;t.marker.scale.setScalar(pulse);}}
  updateHud();renderer.render(scene,camera);
}
function resizeRenderer(){if(!renderer)return;const host=renderer.domElement.parentElement||$('game');const w=Math.max(1,host.clientWidth||innerWidth),h=Math.max(1,host.clientHeight||innerHeight);camera.aspect=w/h;camera.updateProjectionMatrix();renderer.setSize(w,h,false);renderer.setPixelRatio(Math.min(devicePixelRatio,2));}
function onResize(){resizeRenderer();}

$('soloBtn').addEventListener('click',async()=>{try{await loadCharacter(selectedCharacter);startSolo();}catch(e){setStatus('Character model failed to load. Try another character.');}});
$('createBtn').addEventListener('click',()=>{createPrivateRoom();});
$('joinBtn').addEventListener('click',()=>{joinPrivateRoom();});
$('startOnline').addEventListener('click',()=>startOnlineMatch());
$('leaveLobby').addEventListener('click',()=>{peer?.destroy();showOnly('home');});
$('copyCode').addEventListener('click',async()=>{try{await navigator.clipboard.writeText(ui.lobbyCode.textContent);ui.lobbyInfo.textContent='Room code copied!';}catch{ui.lobbyInfo.textContent='Room code: '+ui.lobbyCode.textContent;}});
ui.emergency.addEventListener('click',emergencyMeeting);
$('continueBtn').addEventListener('click',continueMorning);
$('skipVote').addEventListener('click',()=>castVote('skip'));
$('closeTask').addEventListener('click',()=>ui.taskModal.classList.add('hidden'));

$('playAgain').addEventListener('click',()=>location.reload());
$('backHome').addEventListener('click',()=>location.reload());
$('mobileUse').addEventListener('click',interact);
$('openSettings').addEventListener('click',openSettings);$('openSettingsHome').addEventListener('click',openSettings);$('closeSettings').addEventListener('click',closeSettings);$('resetControls').addEventListener('click',()=>{controls={...controlDefaults};localStorage.setItem('lastGuestControls',JSON.stringify(controls));waitingForControl=null;renderSettings();});
function keyMatches(e,action){return e.key.toLowerCase()===String(controls[action]).toLowerCase()||e.code===controls[action];}
window.addEventListener('keydown',e=>{if(waitingForControl){if(e.key==='Escape'){waitingForControl=null;renderSettings();return;}controls[waitingForControl]=e.key;localStorage.setItem('lastGuestControls',JSON.stringify(controls));waitingForControl=null;renderSettings();e.preventDefault();return;}for(const a of ['up','down','left','right'])if(keyMatches(e,a)){keys[a]=true;e.preventDefault();}if(keyMatches(e,'interact'))interact();if(e.key==='Escape'){ui.taskModal.classList.add('hidden');closeSettings();}});
window.addEventListener('keyup',e=>{for(const a of ['up','down','left','right'])if(keyMatches(e,a))keys[a]=false;});
document.querySelectorAll('[data-key]').forEach(b=>{
  const key=b.dataset.key;
  const down=e=>{e.preventDefault();keys[key]=true;};const up=e=>{e.preventDefault();keys[key]=false;};
  b.addEventListener('pointerdown',down);b.addEventListener('pointerup',up);b.addEventListener('pointerleave',up);b.addEventListener('pointercancel',up);
});

$('mobileUse').addEventListener('contextmenu',e=>e.preventDefault());
$('announcement').addEventListener('click',e=>{if(e.target===ui.announcement)continueMorning();});
$('taskModal').addEventListener('click',e=>{if(e.target===ui.taskModal)ui.taskModal.classList.add('hidden');});

makeRenderer();
preloadCharacters();
ui.name.value=localStorage.getItem('lastGuestName')||'Guest';
$('customizeBtn').addEventListener('click',openCustomize);$('closeCustomize').addEventListener('click',closeCustomize);$('saveCustomize').addEventListener('click',saveCustomize);$('randomCharacter').addEventListener('click',async()=>{selectedCharacter=CHARACTER_CATALOG[Math.floor(Math.random()*CHARACTER_CATALOG.length)].id;renderCharacterChoices();await showPreviewCharacter();});
