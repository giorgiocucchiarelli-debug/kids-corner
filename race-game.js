/* Turbo Racers: rules, driving, rivals, camera and menus. Models are in race-cars.js, circuits in race-tracks.js and race-world.js.
   Every car is kept as s (metres along the circuit), d (metres right of the centre line) and rel (heading against the road). */
import * as THREE from "./vendor/three-0.187.0.min.js";
import {CARS,RIVAL_PAINT,carModel,freeCar,poseCar} from "./race-cars.js?v=1798359196";
import {TRACKS} from "./race-tracks.js?v=1798359196";
import {makeLine,buildWorld,makeSky,canvasTex,hash2,ROAD,WALL} from "./race-world.js?v=1798359196";
if(window.NO3D)throw new Error("no WebGL 2");
const $=i=>document.getElementById(i),clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),rnd=(a,b)=>a+Math.random()*(b-a);
const {saveKid,readKid,limit,flownToday,canFly,fly,bonusLeft,wallet}=KCReward;

/* ================= difficulty =================
   v top speed (m/s), rv rivals' top speed against it, help = how much of the bend the car takes by itself,
   line = pull back to straight, grip = how fast a bend can be taken, oil = oil spots, slow = speed left on the grass */
export const LEVELS=[
 {id:"mini",icon:"🐣",v:25,rivals:3,rv:.86,skill:.9,help:1,line:2.4,grip:60,laps:1,oil:0,slow:.85,coins:1},
 {id:"easy",icon:"🚗",v:33,rivals:4,rv:.965,skill:.9,help:.85,line:1.5,grip:48,laps:2,oil:0,slow:.7,coins:1.5},
 {id:"normal",icon:"🏎️",v:43,rivals:5,rv:.98,skill:.86,help:.45,line:.7,grip:42,laps:3,oil:3,slow:.55,coins:2},
 {id:"hard",icon:"🔥",v:50,rivals:7,rv:.94,skill:.82,help:.2,line:.4,grip:40,laps:3,oil:6,slow:.45,coins:3},
 {id:"champ",icon:"🏆",v:56,rivals:7,rv:.925,skill:.76,help:.06,line:.2,grip:40,laps:4,oil:9,slow:.4,coins:4}];
const NAMES=["Turbo Toni","Lola Blitz","Max Motor","Nina Nitro","Rocket Rudi","Speedy Susi","Karl Kurve"];

/* ================= words ================= */
const UI={en:{hlevel:"How hard?",htrack:"Which track?",hcar:"Your car",play:"Race! (1 🎟)",again:"Race again (1 🎟)",menu:"Menu",paused:"Paused",resume:"Keep racing",quit:"Stop",
  lv:{mini:["Mini","The car drives by itself. Steer to catch coins!"],easy:["Easy","The car helps you in the bends."],normal:["Medium","Steer well and use the turbo!"],hard:["Hard","Fast rivals and oil. Brake for tight bends!"],champ:["Champion","No help at all. Only for real champions!"]},
  best:"Best time",lap:"Lap",last:"Last lap!",go:"GO!",win:"You won!",pod:"Great race!",done:"Good driving!",time:"Time",coins:"Coins",record:"New best time!",newcar:"New car: {n}!",you:"You",turbo:"TURBO!",need:"{n} 🪙",full:"Turbo ready!",
  earn:"Win tickets: every ★ in <a href='math.html'>Dino Math</a> and every round of <a href='deutsch.html'>Pop Star Deutsch</a> gives you 1 🎟.",
  none:"No tickets left. Play a round of <a href='math.html'>Dino Math</a> or <a href='deutsch.html'>Pop Star Deutsch</a> to win more!",
  today:"Games today: {n} of {m}",rest:"That was the last race for today. The engine needs a rest! Come back tomorrow.",bonus:n=>n===1?"1 bonus game":n+" bonus games",keys:"Keyboard: arrows to steer, down to brake, space for turbo."},
 de:{hlevel:"Wie schwer?",htrack:"Welche Strecke?",hcar:"Dein Auto",play:"Rennen! (1 🎟)",again:"Nochmal (1 🎟)",menu:"Menü",paused:"Pause",resume:"Weiterfahren",quit:"Aufhören",
  lv:{mini:["Mini","Das Auto fährt von allein. Lenke und sammle Münzen!"],easy:["Leicht","Das Auto hilft dir in den Kurven."],normal:["Mittel","Lenke gut und nutze den Turbo!"],hard:["Schwer","Schnelle Gegner und Öl. Brems vor engen Kurven!"],champ:["Champion","Ganz ohne Hilfe. Nur für echte Champions!"]},
  best:"Bestzeit",lap:"Runde",last:"Letzte Runde!",go:"LOS!",win:"Gewonnen!",pod:"Tolles Rennen!",done:"Gut gefahren!",time:"Zeit",coins:"Münzen",record:"Neue Bestzeit!",newcar:"Neues Auto: {n}!",you:"Du",turbo:"TURBO!",need:"{n} 🪙",full:"Turbo bereit!",
  earn:"Tickets gewinnen: jeder ★ in <a href='math.html'>Dino-Mathe</a> und jede Runde <a href='deutsch.html'>Pop Star Deutsch</a> gibt 1 🎟.",
  none:"Keine Tickets mehr. Spiel eine Runde <a href='math.html'>Dino-Mathe</a> oder <a href='deutsch.html'>Pop Star Deutsch</a>, um neue zu gewinnen!",
  today:"Spiele heute: {n} von {m}",rest:"Das war das letzte Rennen für heute. Der Motor muss sich ausruhen! Komm morgen wieder.",bonus:n=>n===1?"1 Bonusspiel":n+" Bonusspiele",keys:"Tastatur: Pfeile zum Lenken, runter zum Bremsen, Leertaste für Turbo."}};
const LS=(k,v)=>{try{if(v===undefined)return localStorage.getItem(k);localStorage.setItem(k,v)}catch(e){return null}};
let lang=LS("kc-reward-lang")==="de"?"de":"en";const t=k=>UI[lang][k];
const fmt=ms=>{const s=Math.max(0,ms)/1000,m=Math.floor(s/60);return m+":"+(s%60).toFixed(1).padStart(4,"0")};

/* ================= the child's saved garage ================= */
const age=()=>FAM.get().kids[FAM.me()]?.age||9;
const byAge=()=>{const a=age();return a<=4?"mini":a<=7?"easy":a<=10?"normal":"hard"};
function saved(){const r=readKid().mk?.reward?.race||{},car=CARS.find(c=>c.id===r.car&&(r.coins||0)>=c.need)||CARS[0];
 return {coins:Number(r.coins)||0,best:r.best||{},cup:r.cup||{},level:LEVELS.find(l=>l.id===r.level)||LEVELS.find(l=>l.id===byAge()),track:TRACKS.find(x=>x.id===r.track)||TRACKS[0],car}}
const store=o=>saveKid(k=>{const w=k.reward||{};k.reward={...w,race:{...(w.race||{}),...o}}});

/* ================= sound ================= */
let AC=null,eng=null,muted=LS("kc-reward-mute")==="1";
function ac(){if(!AC){try{AC=new (window.AudioContext||window.webkitAudioContext)()}catch(e){}}if(AC?.state==="suspended")AC.resume();return AC}
function tone(f,d=.12,type="sine",v=.15,slide=0,delay=0){if(muted)return;const a=ac();if(!a)return;const o=a.createOscillator(),g=a.createGain(),s=a.currentTime+delay;o.type=type;o.frequency.setValueAtTime(f,s);if(slide)o.frequency.exponentialRampToValueAtTime(Math.max(30,f+slide),s+d);
 g.gain.setValueAtTime(0,s);g.gain.linearRampToValueAtTime(v,s+.01);g.gain.exponentialRampToValueAtTime(.001,s+d);o.connect(g).connect(a.destination);o.start(s);o.stop(s+d+.05)}
let nb=null;const noiseBuf=a=>{if(!nb){nb=a.createBuffer(1,a.sampleRate,a.sampleRate);const c=nb.getChannelData(0);for(let i=0;i<c.length;i++)c[i]=Math.random()*2-1}return nb};
function noise(d,v,fq){if(muted)return;const a=ac();if(!a)return;const s=a.createBufferSource(),f=a.createBiquadFilter(),g=a.createGain();s.buffer=noiseBuf(a);f.type="lowpass";f.frequency.value=fq;g.gain.setValueAtTime(v,a.currentTime);g.gain.exponentialRampToValueAtTime(.001,a.currentTime+d);s.connect(f).connect(g).connect(a.destination);s.start();s.stop(a.currentTime+d)}
function engine(on,v=0,load=0,skid=0){const a=AC;if(!a)return;
 if(!eng){const o1=a.createOscillator(),o2=a.createOscillator(),f=a.createBiquadFilter(),g=a.createGain(),n=a.createBufferSource(),nf=a.createBiquadFilter(),ng=a.createGain();o1.type="sawtooth";o2.type="square";f.type="lowpass";g.gain.value=0;ng.gain.value=0;n.buffer=noiseBuf(a);n.loop=true;nf.type="bandpass";nf.frequency.value=1500;nf.Q.value=1.5;
  o1.connect(f);o2.connect(f);f.connect(g).connect(a.destination);n.connect(nf).connect(ng).connect(a.destination);o1.start();o2.start();n.start();eng={o1,o2,f,g,ng}}
 const T=a.currentTime,gear=v<9?v/9:v<19?.35+(v-9)/10*.65:v<32?.45+(v-19)/13*.55:.55+(v-32)/36*.5,hz=48+gear*95;
 eng.o1.frequency.setTargetAtTime(hz,T,.06);eng.o2.frequency.setTargetAtTime(hz/2,T,.06);eng.f.frequency.setTargetAtTime(260+gear*520+load*500,T,.08);eng.g.gain.setTargetAtTime(on&&!muted?.045+load*.02:0,T,.08);eng.ng.gain.setTargetAtTime(on&&!muted?skid*.06:0,T,.05)}
const sfx={coin:()=>{tone(1050,.07,"triangle",.1);tone(1570,.11,"triangle",.09,0,.05)},hit:()=>noise(.3,.32,420),boost:()=>{noise(.8,.2,1800);tone(200,.6,"sawtooth",.06,500)},beep:()=>tone(440,.22,"square",.08),go:()=>tone(880,.55,"square",.09),slip:()=>tone(900,.5,"sine",.09,-650),
 win:()=>[523,659,784,1046,784,1046].forEach((f,i)=>tone(f,.2,"square",.07,0,i*.13)),end:()=>[523,587,659].forEach((f,i)=>tone(f,.25,"triangle",.12,0,i*.16)),lap:()=>[784,1046].forEach((f,i)=>tone(f,.14,"square",.06,0,i*.1)),no:()=>tone(200,.12,"square",.06)};

/* ================= renderer ================= */
const cv=$("gl"),renderer=new THREE.WebGLRenderer({canvas:cv,antialias:true,powerPreference:"high-performance"});
renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFShadowMap;
/* RUN is set while a race is on. Still there when the page opens = the last race froze or crashed, so use the light version from now on */
const RUN="kc-race-run",running=on=>{try{on?localStorage.setItem(RUN,"1"):localStorage.removeItem(RUN)}catch(e){}};
if(LS(RUN)==="1"){LS("kc-race-low","1");running(false)}
/* tablets and phones have sharp screens but less power than a computer: draw fewer pixels there */
const touchOnly=matchMedia("(hover:none) and (pointer:coarse)").matches;
let ratio=Math.min(devicePixelRatio||1,touchOnly?1.25:1.75),low=LS("kc-race-low")==="1";if(low)ratio=1;renderer.setPixelRatio(ratio);
const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(62,1,.3,2200);
const sun=new THREE.DirectionalLight("#fff",3);sun.castShadow=!low;sun.shadow.mapSize.set(1536,1536);Object.assign(sun.shadow.camera,{left:-42,right:42,top:42,bottom:-42,near:10,far:220});sun.shadow.bias=-.0004;sun.shadow.normalBias=.06;scene.add(sun,sun.target);
const hemi=new THREE.HemisphereLight("#fff","#888",1);scene.add(hemi);
const headlight=new THREE.SpotLight("#fff2d0",0,70,.5,.6,1.1);scene.add(headlight,headlight.target);
scene.fog=new THREE.Fog("#fff",100,800);
const pmrem=new THREE.PMREMGenerator(renderer);
let def=null,L=null,world=null,env=null;
function loadTrack(d){if(def===d)return;if(world){scene.remove(world.group);world.dispose()}def=d;L=makeLine(d);world=buildWorld(d,L,{low});scene.add(world.group);
 const es=new THREE.Scene(),sk=makeSky(d);es.add(sk);env?.dispose();env=pmrem.fromScene(es,.01,1,1500);sk.geometry.dispose();sk.material.dispose();scene.environment=env.texture;scene.environmentIntensity=d.night?1.7:.55;
 scene.fog.color.set(d.fog);scene.fog.near=d.fogNear;scene.fog.far=d.fogFar;sun.color.set(d.sun);sun.intensity=d.sunI;hemi.color.set(d.hemi[0]);hemi.groundColor.set(d.hemi[1]);hemi.intensity=d.hemi[2];renderer.toneMappingExposure=d.night?1.45:d.snow?.82:.95;headlight.intensity=d.night?90:0;sunDir.set(...d.sunDir).normalize();drawMap()}
const sunDir=new THREE.Vector3(0,1,0);

/* small dots of light, dust and smoke; a=1 smoke (covers), a=0 light (adds) */
const PM=700,pg=new THREE.BufferGeometry(),pA={position:3,color:3,size:1,alpha:1,kind:1};for(const k in pA){pA[k]=new THREE.BufferAttribute(new Float32Array(PM*pA[k]),pA[k]);pg.setAttribute(k,pA[k])}
const pm=new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.CustomBlending,blendSrc:THREE.OneFactor,blendDst:THREE.OneMinusSrcAlphaFactor,uniforms:{pr:{value:1}},vertexShader:`attribute float size,alpha,kind;attribute vec3 color;varying vec3 c;varying vec2 a;uniform float pr;void main(){c=color;a=vec2(alpha,kind);vec4 m=modelViewMatrix*vec4(position,1.);gl_PointSize=size*pr*(520./max(1.,-m.z));gl_Position=projectionMatrix*m;}`,
 fragmentShader:`varying vec3 c;varying vec2 a;void main(){float q=a.x*smoothstep(.5,.05,length(gl_PointCoord-.5));gl_FragColor=vec4(c*q,q*a.y);
 #include <colorspace_fragment>
 }`});
const pts=new THREE.Points(pg,pm);pts.frustumCulled=false;pts.renderOrder=5;scene.add(pts);let parts=[];const kc=new THREE.Color();
function emit(x,y,z,vx,vy,vz,col,size,life,kind,grow=0,grav=0){if(parts.length>=PM)return;kc.set(col);parts.push({x,y,z,vx,vy,vz,r:kc.r,g:kc.g,b:kc.b,s:size,l:life,m:life,kind,grow,grav})}
function stepParts(dt){let n=0;for(const q of parts){q.l-=dt;if(q.l<=0)continue;q.vy-=q.grav*dt;q.x+=q.vx*dt;q.y+=q.vy*dt;q.z+=q.vz*dt;q.s+=q.grow*dt;pA.position.setXYZ(n,q.x,q.y,q.z);pA.color.setXYZ(n,q.r,q.g,q.b);pA.size.setX(n,q.s);pA.alpha.setX(n,Math.min(1,q.l/q.m*1.4)*(q.kind===1?.42:1));pA.kind.setX(n,q.kind);parts[n++]=q}parts.length=n;pg.setDrawRange(0,n);for(const k in pA)pA[k].needsUpdate=true}

/* ================= coins, turbo arrows, oil ================= */
const coinTex=canvasTex(128,128,(x)=>{x.fillStyle="#ffc928";x.fillRect(0,0,128,128);x.strokeStyle="#d18a00";x.lineWidth=9;x.beginPath();x.arc(64,64,48,0,7);x.stroke();x.fillStyle="#fff3b0";x.beginPath();for(let i=0;i<10;i++){const a=i*Math.PI/5-Math.PI/2,r=i%2?13:31;x.lineTo(64+Math.cos(a)*r,64+Math.sin(a)*r)}x.fill()});
const cSide=new THREE.MeshStandardMaterial({color:"#f0a800",metalness:.6,roughness:.3,emissive:"#7a4a00",emissiveIntensity:.5}),cFace=new THREE.MeshStandardMaterial({map:coinTex,metalness:.35,roughness:.35,emissive:"#fff",emissiveMap:coinTex,emissiveIntensity:.35});
const COINS=80,coinMesh=new THREE.InstancedMesh(new THREE.CylinderGeometry(.75,.75,.16,22).rotateX(Math.PI/2),[cSide,cFace,cFace],COINS);coinMesh.frustumCulled=false;coinMesh.count=0;scene.add(coinMesh);
const padTex=canvasTex(128,256,(x,w,h)=>{x.clearRect(0,0,w,h);x.fillStyle="#0a2a5add";x.fillRect(0,0,w,h);x.strokeStyle="#7df3ff";x.lineWidth=6;x.strokeRect(3,3,w-6,h-6);x.fillStyle="#3be8ff";for(let i=0;i<3;i++){const y=30+i*74;x.beginPath();x.moveTo(64,y);x.lineTo(112,y+38);x.lineTo(112,y+62);x.lineTo(64,y+26);x.lineTo(16,y+62);x.lineTo(16,y+38);x.fill()}});
const padMat=new THREE.MeshBasicMaterial({map:padTex,transparent:true,polygonOffset:true,polygonOffsetFactor:-4}),padGeo=new THREE.PlaneGeometry(3.4,7).rotateX(-Math.PI/2).rotateY(Math.PI);
const oilTex=canvasTex(128,128,x=>{for(const [a,b,r] of [[60,64,40],[88,50,22],[36,84,24],[82,90,20]]){const g=x.createRadialGradient(a,b,r*.5,a,b,r);g.addColorStop(0,"#07070bf5");g.addColorStop(.75,"#1b1030e8");g.addColorStop(1,"#3a2a6000");x.fillStyle=g;x.fillRect(0,0,128,128)}});
const oilMat=new THREE.MeshStandardMaterial({map:oilTex,transparent:true,roughness:.05,metalness:.7,polygonOffset:true,polygonOffsetFactor:-4}),oilGeo=new THREE.PlaneGeometry(4.6,4.6).rotateX(-Math.PI/2);
const things=new THREE.Group();scene.add(things);
let coins=[],pads=[],oils=[];const v1=new THREE.Vector3(),v2=new THREE.Vector3(),v3=new THREE.Vector3(),m4=new THREE.Matrix4(),q4=new THREE.Quaternion(),UP=new THREE.Vector3(0,1,0),ONE=new THREE.Vector3(1,1,1);
function flat(mesh,s,d){L.at(s,d,mesh.position);mesh.position.y+=.13;L.dir(s,0,v1);const p=Math.asin(clamp(v1.y,-1,1));mesh.rotation.order="YXZ";mesh.rotation.set(-p,Math.atan2(v1.x,v1.z),0);things.add(mesh)}
function layThings(lv){things.clear();coins=[];pads=[];oils=[];const len=L.len;
 for(let i=0;i<4;i++){const s=len*(.14+i*.25),d=[-3.6,3.6,0,-3.6][i];pads.push({s,d});flat(new THREE.Mesh(padGeo,padMat),s,d)}
 for(let i=0;i<14&&coins.length<COINS-5;i++){const s0=60+i*(len-90)/14,d0=(hash2(i,def.id.length)-.5)*10,sw=(hash2(i,77)-.5)*5;for(let j=0;j<5;j++){const s=s0+j*5;coins.push({s,d:clamp(d0+sw*j/4,-6.4,6.4),back:0,p:new THREE.Vector3()})}}
 for(const c of coins){L.at(c.s,c.d,c.p);c.p.y+=1.05}
 for(let i=0;i<lv.oil;i++){let s=len*((i+.6)/lv.oil),d=(hash2(i,31+def.id.length)-.5)*11;if(pads.some(p=>Math.abs(p.s-s)<30))s+=34;oils.push({s,d});flat(new THREE.Mesh(oilGeo,oilMat),s,d)}}
function drawCoins(){let n=0;q4.setFromAxisAngle(UP,clock*3);for(const c of coins){if(c.back>clock)continue;m4.compose(c.p,q4,ONE);coinMesh.setMatrixAt(n++,m4)}coinMesh.count=n;coinMesh.instanceMatrix.needsUpdate=true}
/* distance along the closed circuit, -len/2 … len/2 */
const gap=(a,b)=>{let x=(a-b)%L.len;if(x>L.len/2)x-=L.len;if(x<-L.len/2)x+=L.len;return x};

/* ================= cars in the race ================= */
let cars=[],me=null,G=null,mode="load",clock=0,shake=0;
const shadowTex=canvasTex(64,128,(x,w,h)=>{x.filter="blur(7px)";x.fillStyle="#000";x.fillRect(12,14,w-24,h-28)}),shMat=new THREE.MeshBasicMaterial({map:shadowTex,transparent:true,opacity:.5,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-5}),shGeo=new THREE.PlaneGeometry(2.9,5.8).rotateX(-Math.PI/2);
function mkCar(spec,o){const m=carModel(spec,{shadows:!low});m.rotation.order="YXZ";const sh=new THREE.Mesh(shGeo,shMat);sh.position.y=.1;m.add(sh);scene.add(m);return {spec,m,s:0,d:0,v:0,rel:0,st:0,boost:0,spin:0,lane:0,brake:false,done:0,...o}}
function clearCars(){for(const c of cars){scene.remove(c.m);freeCar(c.m)}cars=[];me=null}
function setCars(lv,own){clearCars();const list=[],n=lv.rivals,K=["sport","rally","sport","formula","sport","rally","monster"];
 for(let i=0;i<n;i++)list.push(mkCar({id:"r"+i,kind:K[i],paint:RIVAL_PAINT[i][0],stripe:RIVAL_PAINT[i][1],num:String([4,8,12,33,5,64,99][i])},{name:NAMES[i],k:1-(n>1?i/(n-1):0)*.1,ph:i*1.7,col:RIVAL_PAINT[i][0]}));
 me=mkCar(own,{me:true,col:own.paint});
 /* the child starts in the middle on Mini and Easy, last on the harder levels */
 const slot=lv.help>.8?Math.floor(n/2):n;list.splice(slot,0,me);cars=list;
 cars.forEach((c,i)=>{c.s=-7-i*6.5;c.d=c.lane=i%2?3.2:-3.2;c.home=c.d})}

/* ---------- driving ---------- */
const input={l:0,r:0,b:0,t:0};
/* fastest safe speed for the bends just ahead */
function bendSpeed(s,grip,v){let m=1e9;for(let a=0;a<=8;a++){const x=a*Math.max(4,v*.16),k=Math.abs(L.k(s+x));if(k>.002)m=Math.min(m,Math.sqrt(grip/k+2*22*x*.55))}return m}
function autopilot(c,top,grip,dt){const tgt=Math.min(top,bendSpeed(c.s,grip,c.v));c.brake=c.v>tgt+2;c.v+=clamp(tgt-c.v,-26*dt,(c.boost>0?26:c.v<16?15:9)*dt);const od=c.d,mv=clamp((c.lane-c.d)*1.4,-5,5)*Math.min(1,c.v/12);c.d+=mv*dt;c.rel+=(clamp((c.d-od)/Math.max(dt,1e-3)/Math.max(8,c.v),-.4,.4)-c.rel)*Math.min(1,dt*6);c.st+=(clamp(L.k(c.s)*26+c.rel,-1,1)-c.st)*Math.min(1,dt*6);c.s+=c.v*Math.cos(c.rel)*dt/Math.max(.4,1-c.d*L.k(c.s))}
function driveRival(c,dt){const lv=G.lv;c.boost=Math.max(0,c.boost-dt);
 let top=lv.v*lv.rv*(.9+.1*c.k*1)*(1+.015*Math.sin(clock*.7+c.ph));
 /* stay near the child: wait a little when far ahead, catch up a little when far behind */
 const lead=c.s-me.s;top*=lead>25?1-Math.min(lv.help>.8?.24:.14,(lead-25)/450):lead<-40?1+Math.min(lv.help>.8?.03:.07,(-40-lead)/900):1;if(c.done)top*=.8;if(c.boost>0)top*=1.18;
 if(c.spin>0){c.spin-=dt;top*=.5}
 /* lane: the inside of the bend, but around whoever is in the way */
 const k=L.k(c.s+c.v*.7);let want=Math.abs(k)>.006?Math.sign(k)*(3.5+c.k*1.6):c.home*(.6+.4*Math.sin(clock*.3+c.ph));
 for(const o of cars){if(o===c)continue;const g=gap(o.s,c.s);if(g>0&&g<11+Math.max(0,c.v-o.v)*1.1&&Math.abs(o.d-c.d)<2.7&&o.v<c.v+3)want=o.d+(o.d>0?-3.6:3.6)}
 c.lane+=(clamp(want,-6,6)-c.lane)*Math.min(1,dt*2.2);
 for(const p of pads)if(c.boost<=0&&Math.abs(gap(p.s,c.s))<3&&Math.abs(p.d-c.d)<2)c.boost=.8;
 autopilot(c,top,lv.grip*lv.skill*(def.snow?.9:1),dt)}
function driveMe(dt){const c=me,lv=G.lv,k=L.k(c.s),want=input.r-input.l;
 c.st+=(want-c.st)*Math.min(1,dt*(want?7:10));c.boost=Math.max(0,c.boost-dt);c.brake=!!input.b;
 const off=Math.abs(c.d)>ROAD+.6,boosting=c.boost>0;let top=lv.v*(boosting?1.28:1)*(off?lv.slow:1);
 if(c.v<top)c.v+=(boosting?30:c.v<16?16:10*(1-c.v/top*.75))*dt;else c.v-=(off?24:8)*dt;
 if(c.brake)c.v=Math.max(lv.help>.8?10:4,c.v-30*dt);
 /* braking while steering turns tighter and slides */
 const drift=c.brake&&Math.abs(c.st)>.4&&c.v>14,grip=lv.grip*(def.snow?.9:1)*(drift?1.35:1);
 let yaw=c.st*Math.min(1.7,c.v*.13,grip/Math.max(6,c.v));
 const ds=c.v*Math.cos(c.rel)/Math.max(.35,1-c.d*k);
 yaw+=k*ds*lv.help;
 if(!want||Math.sign(want)!==Math.sign(c.rel))yaw-=c.rel*lv.line;
 /* Mini and Easy: the car turns away from the edge by itself, and Mini slows down for bends */
 if(lv.help>.8){const e=Math.abs(c.d)-5;if(e>0)yaw-=Math.sign(c.d)*e*(lv.help===1?.5:.2)}
 if(c.spin>0){c.spin-=dt;yaw*=.15;c.v-=9*dt}
 c.rel=clamp(c.rel+(yaw-k*ds)*dt,-.95,.95);c.s+=ds*dt;c.d+=c.v*Math.sin(c.rel)*dt;c.v=Math.max(0,c.v);
 c.slide=(c.slide||0)+((drift?-c.st*-.32:0)-(c.slide||0))*Math.min(1,dt*6);
 if(drift)charge(dt*16);
 const lim=WALL-1.25;if(Math.abs(c.d)>lim){const sg=Math.sign(c.d),hit=Math.max(0,Math.sin(c.rel)*sg)*c.v;c.d=sg*lim;if(hit>2.5){c.v*=1-Math.min(.45,hit*.022);shake=Math.min(1,hit*.05);sfx.hit();vib(40);L.at(c.s,c.d+sg*.8,v1);for(let i=0;i<14;i++)emit(v1.x,v1.y+.6,v1.z,rnd(-6,6),rnd(1,7),rnd(-6,6),["#ffd34c","#ff9a3c","#ffffff"][i%3],.28,.5,0,0,12)}c.rel=-sg*Math.min(.12,Math.abs(c.rel)*.3)-sg*.02}
 G.off=off;G.drift=drift}
function charge(n){const was=G.turbo;G.turbo=Math.min(100,G.turbo+n);if(was<100&&G.turbo>=100&&G.lv.id!=="mini")tone(1200,.1,"triangle",.08)}
function boost(c,s){c.boost=Math.max(c.boost,s);if(c===me){sfx.boost();shake=Math.max(shake,.25)}}
function useTurbo(){if(mode!=="play"||!G||G.t<0||G.turbo<100||me.done)return;G.turbo=0;boost(me,2.4);big(t("turbo"))}
function vib(n){if(navigator.vibrate)try{navigator.vibrate(n)}catch(e){}}
function bumps(){for(let i=0;i<cars.length;i++)for(let j=i+1;j<cars.length;j++){const a=cars[i],b=cars[j],g=gap(a.s,b.s),w=a.d-b.d;if(Math.abs(g)>4.5||Math.abs(w)>2.05)continue;
  const side=2.05-Math.abs(w),end=4.5-Math.abs(g),mine=a.me||b.me;
  if(side<end){const p=side/2*(w>=0?1:-1);a.d+=p;b.d-=p;if(!a.me)a.lane+=p*2;if(!b.me)b.lane-=p*2}
  else{const p=end/2*(g>=0?1:-1),f=g>=0?a:b,r=g>=0?b:a;a.s+=p;b.s-=p;if(r.v>f.v){const dv=r.v-f.v;r.v-=dv*.7;f.v+=dv*.45;if(mine&&dv>4){sfx.hit();shake=Math.max(shake,.3)}}}}
 const lim=WALL-1.25;for(const c of cars)c.d=clamp(c.d,-lim,lim)}

/* ================= one step of the race ================= */
function step(dt){G.t+=dt;
 if(G.t<0){const n=Math.ceil(-G.t);if(n<=3&&n!==G.cd){G.cd=n;big(n);sfx.beep()}return}
 if(G.cd!==0){G.cd=0;big(t("go"));sfx.go()}
 if(me.done){autopilot(me,G.lv.v*.6,30,dt);me.lane=2.5}else driveMe(dt);
 for(const c of cars)if(!c.me)driveRival(c,dt);
 bumps();
 if(!me.done){
  if(G.lv.id==="mini"&&G.turbo>=100){G.turbo=0;boost(me,1.6);big(t("turbo"))}
  const wide=G.lv.id==="mini"?2.8:G.lv.id==="easy"?2.2:1.8;
  for(const c of coins){if(c.back>clock)continue;if(Math.abs(gap(c.s,me.s))<2.2&&Math.abs(c.d-me.d)<wide){c.back=clock+14;G.coins++;charge(G.lv.help>.8?9:7);sfx.coin();for(let i=0;i<7;i++)emit(c.p.x,c.p.y,c.p.z,rnd(-4,4),rnd(1,6),rnd(-4,4),i%2?"#ffd34c":"#ffffff",.32,.45,0,0,9)}}
  for(const p of pads)if(me.boost<.5&&Math.abs(gap(p.s,me.s))<3.6&&Math.abs(p.d-me.d)<2.3)boost(me,1.1);
  for(const o of oils)if(me.spin<=0&&Math.abs(gap(o.s,me.s))<2.2&&Math.abs(o.d-me.d)<2){me.spin=.9;sfx.slip();shake=.3}}
 for(const c of cars){if(c.lap===undefined)c.lap=0;const lap=Math.floor(c.s/L.len)+1;if(lap>c.lap){c.lap=lap;if(c.me&&lap>1&&lap<=G.lv.laps){sfx.lap();big(lap===G.lv.laps?t("last"):t("lap")+" "+lap)}}
  if(!c.done&&c.s>=G.lv.laps*L.len){c.done=G.t;c.fin=++G.fin;if(c.me)finish()}}
 G.order=[...cars].sort((a,b)=>a.done&&b.done?a.fin-b.fin:a.done?-1:b.done?1:b.s-a.s);G.pos=G.order.indexOf(me)+1}

function place(c,dt){const m=c.m;L.at(c.s,c.d,m.position);m.position.y+=.09;const extra=(c.slide||0)+(c.spin>0?Math.sin((.9-c.spin)/.9*Math.PI*2)*.7:0);L.dir(c.s,c.rel+extra,v1);m.rotation.set(-Math.asin(clamp(v1.y,-1,1)),Math.atan2(v1.x,v1.z),0);poseCar(m,dt,c.v,c.st,c.st*Math.min(1,c.v/25),c.brake);
 if(Math.abs(c.d)>ROAD&&c.v>8)m.position.y+=Math.abs(Math.sin(clock*31+c.s))*.05}
function trails(c){const e=c.m.userData.exhaust;if(c.boost>0)for(const sx of [1,-1]){v1.set(e[0]*sx,e[1],e[2]).applyMatrix4(c.m.matrixWorld);L.dir(c.s,c.rel,v2).multiplyScalar(c.v*.75);emit(v1.x,v1.y,v1.z,v2.x+rnd(-.6,.6),rnd(0,.8),v2.z+rnd(-.6,.6),Math.random()<.4?"#7fd8ff":"#ff8a20",.75,.22,0,-1.5)}
 const off=Math.abs(c.d)>ROAD+.4&&c.v>8,sl=c.me&&(G?.drift||c.spin>0);if((off||sl)&&Math.random()<.6)for(const sx of [1,-1]){v1.set(.85*sx,.15,-1.4).applyMatrix4(c.m.matrixWorld);emit(v1.x,v1.y,v1.z,rnd(-1,1),rnd(.6,2),rnd(-1,1),off?(def.snow?"#ffffff":def.id==="desert"?"#d9a069":def.night?"#6b7290":"#8d8058"):"#d6d9df",.7,.7,1,2.4)}}

/* ================= camera ================= */
const camDir=new THREE.Vector3(0,0,1),look=new THREE.Vector3();let snap=true;
function cameraStep(dt){const tall=innerHeight>innerWidth,p=me.m.position;
 if(mode==="menu"||mode==="load"||me.done||mode==="over"){const a=clock*.22,r=tall?9.5:7.6;v1.set(p.x+Math.sin(a)*r,p.y+2.3+Math.sin(a*.7)*.6,p.z+Math.cos(a)*r);camera.position.copy(v1);look.set(p.x,p.y+(mode==="menu"&&tall?-.6:.7),p.z);camera.lookAt(look);camera.fov+=((tall?62:50)-camera.fov)*Math.min(1,dt*3);snap=true}
 else{L.dir(me.s+4,me.rel*.55,v1);if(snap){camDir.copy(v1);snap=false}camDir.lerp(v1,1-Math.exp(-dt*6.5)).normalize();const b=me.boost>0?1:0,dist=(tall?8.6:7.2)+me.v*.018+b*.7;
  camera.position.copy(p).addScaledVector(camDir,-dist);camera.position.y=p.y+(tall?3.7:2.9)-camDir.y*dist*.15;look.copy(p).addScaledVector(camDir,9);look.y=p.y+1.1+camDir.y*3;if(shake>0){camera.position.x+=rnd(-.35,.35)*shake;camera.position.y+=rnd(-.3,.3)*shake;shake=Math.max(0,shake-dt*2.5)}
  camera.lookAt(look);const f=(tall?72:60)+me.v*.16+b*9;camera.fov+=(f-camera.fov)*(1-Math.exp(-dt*4))}
 camera.updateProjectionMatrix();sun.target.position.copy(p).addScaledVector(camDir,mode==="play"?16:0);sun.position.copy(sun.target.position).addScaledVector(sunDir,110);
 if(def.night){L.dir(me.s,me.rel,v2);headlight.position.copy(p).addScaledVector(v2,1.5);headlight.position.y+=1.3;headlight.target.position.copy(p).addScaledVector(v2,26)}}

/* ================= screen info ================= */
const mc=$("map").getContext("2d");let mapBg=null,mapT=null;
function drawMap(){let a=1e9,b=-1e9,c=1e9,d=-1e9;for(const p of L.p){a=Math.min(a,p.x);b=Math.max(b,p.x);c=Math.min(c,p.z);d=Math.max(d,p.z)}const k=184/Math.max(b-a,d-c);mapT=p=>[108+(p.x-(a+b)/2)*k,108+(p.z-(c+d)/2)*k];mapBg=document.createElement("canvas");mapBg.width=mapBg.height=216;const x=mapBg.getContext("2d");x.lineJoin="round";for(const [w,s] of [[17,"#000a"],[10,"#fff"]]){x.beginPath();L.p.forEach(p=>x.lineTo(...mapT(p)));x.closePath();x.lineWidth=w;x.strokeStyle=s;x.stroke()}const [sx,sy]=mapT(L.p[0]);x.fillStyle="#e0312b";x.fillRect(sx-9,sy-3,18,6)}
let hudT=0;const set=(id,v)=>{const e=$(id);if(e.textContent!==v)e.textContent=v};
function hud(dt){hudT-=dt;if(hudT>0)return;hudT=.08;set("hpos",G.pos+".");set("hof"," / "+cars.length);set("hlap",`${t("lap")} ${clamp(me.lap||1,1,G.lv.laps)}/${G.lv.laps}`);set("htime",fmt((me.done||Math.max(0,G.t))*1000));set("hspd",String(Math.round(me.v*4.4)));set("hcoin","🪙 "+G.coins);
 $("tfill").style.height=G.turbo+"%";$("turbo").classList.toggle("full",G.turbo>=100);$("speedl").style.opacity=me.boost>0?1:0;
 mc.clearRect(0,0,216,216);mc.drawImage(mapBg,0,0);for(const c of [...cars].sort((a,b)=>(a.me?1:0)-(b.me?1:0))){const [x,y]=mapT(L.at(c.s,c.d,v1));mc.beginPath();mc.arc(x,y,c.me?12:7,0,7);mc.fillStyle=c.me?"#ffd34c":c.col;mc.fill();mc.lineWidth=3;mc.strokeStyle="#111";mc.stroke()}}
function big(s){const b=$("big");b.textContent=s;b.classList.remove("show");void b.offsetWidth;b.classList.add("show")}

/* ================= loop ================= */
let last=0,fN=0,fT=0,fMax=0,slowSteps=0;
function resize(){renderer.setSize(innerWidth,innerHeight,false);camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();pm.uniforms.pr.value=renderer.getPixelRatio()*innerHeight/900}
addEventListener("resize",resize);
function world1(dt){clock+=dt;
 if(mode==="play"||mode==="over"){for(let a=dt;a>0;a-=1/60)step(Math.min(a,1/60))}
 else{autopilot(me,13,30,dt);me.lane=1.5}
 for(const c of cars){place(c,dt);c.m.updateMatrixWorld();if(mode!=="menu")trails(c)}
 drawCoins();padMat.opacity=.75+.25*Math.sin(clock*7);stepParts(dt);cameraStep(dt);world.update(clock,dt,camera);
 if(mode==="play"){hud(dt);engine(true,me.v,me.boost>0?1:0,G.drift||me.spin>0?1:G.off?.3:0)}}
function frame(ts){if(!window.__raceHold)requestAnimationFrame(frame);const now=ts/1000,raw=now-(last||now),dt=Math.min(.05,raw);last=now;
 if(mode==="pause"||document.hidden)return;world1(dt);renderer.render(scene,camera);
 if(mode==="play"&&G.t>1)pace(raw)}
/* slow device: sharper is less important than smooth, so lower the resolution, then the shadows, then the plants.
   Judged every 100 frames or 2.5 seconds, without the slowest frame (one hiccup is not a slow device); a very slow device gets everything at once */
function pace(raw){fT+=raw;fN++;fMax=Math.max(fMax,raw);if(fN<100&&(fT<2.5||fN<4))return;
 const avg=(fT-fMax)/(fN-1);fN=fT=fMax=0;if(avg<=1/42||slowSteps>=3)return;
 slowSteps=avg>1/15?3:slowSteps+1;
 /* switching castShadow off would rebuild every shader, so only the drawing of the shadows stops */
 if(slowSteps>=2){sun.shadow.intensity=0;sun.shadow.autoUpdate=false;LS("kc-race-low","1")}
 if(slowSteps===3)world.lighten();
 renderer.setPixelRatio(slowSteps===3?.8:Math.min(ratio,1.15));resize()}

/* ================= touch and keys ================= */
/* the arrows on the left; touching the free left or right half of the picture steers too */
const touch=new Map();
function readTouch(){let l=0,r=0;for(const v of touch.values())v<0?l=1:r=1;input.l=l||key.l;input.r=r||key.r;$("lf").classList.toggle("on",!!input.l);$("rt").classList.toggle("on",!!input.r)}
const key={l:0,r:0};
const sideOf=(e,pad)=>{if(!pad)return e.clientX<innerWidth/2?-1:1;const a=$("lf").getBoundingClientRect(),b=$("rt").getBoundingClientRect();return e.clientX<(a.right+b.left)/2?-1:1};
for(const [el,pad] of [[$("steer"),true],[cv,false]]){
 el.addEventListener("pointerdown",e=>{if(mode!=="play")return;e.preventDefault();ac();touch.set(e.pointerId,sideOf(e,pad));try{el.setPointerCapture(e.pointerId)}catch(_){}readTouch()});
 el.addEventListener("pointermove",e=>{if(touch.has(e.pointerId)){touch.set(e.pointerId,sideOf(e,pad));readTouch()}});
 for(const n of ["pointerup","pointercancel","lostpointercapture"])el.addEventListener(n,e=>{if(touch.delete(e.pointerId))readTouch()})}
$("brake").addEventListener("pointerdown",e=>{e.preventDefault();input.b=1;$("brake").classList.add("on");try{$("brake").setPointerCapture(e.pointerId)}catch(_){}});
const unbrake=()=>{input.b=0;$("brake").classList.remove("on")};for(const n of ["pointerup","pointercancel","lostpointercapture"])$("brake").addEventListener(n,unbrake);
$("turbo").addEventListener("pointerdown",e=>{e.preventDefault();useTurbo()});
addEventListener("contextmenu",e=>e.preventDefault());
/* iPad: no zoom or scroll while racing */
document.addEventListener("touchmove",e=>{if(mode==="play")e.preventDefault()},{passive:false});
const KEY={ArrowLeft:"l",a:"l",A:"l",ArrowRight:"r",d:"r",D:"r"};
addEventListener("keydown",e=>{if(mode!=="play")return;if(KEY[e.key]){key[KEY[e.key]]=1;readTouch();e.preventDefault()}else if(["ArrowDown","s","S"].includes(e.key)){input.b=1;e.preventDefault()}else if([" ","ArrowUp","w","W"].includes(e.key)){useTurbo();e.preventDefault()}else if(e.key==="Escape"||e.key==="p")pause()});
addEventListener("keyup",e=>{if(KEY[e.key]){key[KEY[e.key]]=0;readTouch()}if(["ArrowDown","s","S"].includes(e.key))input.b=0});
function letGo(){touch.clear();key.l=key.r=0;unbrake();readTouch()}
document.addEventListener("visibilitychange",()=>{if(document.hidden){if(mode==="play")pause();engine(false)}});

/* ================= screens ================= */
function show(id){["menu","paused","over"].forEach(s=>$(s).classList.toggle("hidden",s!==id));const p=mode==="play";
 $("s-play").classList.toggle("hidden",!p&&mode!=="pause");$("steer").classList.toggle("hidden",!p);$("pedals").classList.toggle("hidden",!p||G?.lv.id==="mini");$("pause").classList.toggle("hidden",!p);$("home").classList.toggle("hidden",p);$("lang").classList.toggle("hidden",p)}
const thumbs={};
function makeThumbs(){const ts=new THREE.Scene();ts.environment=env.texture;ts.environmentIntensity=.9;const k=new THREE.DirectionalLight("#fff",2.6);k.position.set(4,6,5);ts.add(k,new THREE.HemisphereLight("#fff","#99a",1));const tc=new THREE.PerspectiveCamera(21,1.5,.1,50),W=300,H=200,rt=new THREE.WebGLRenderTarget(W,H,{samples:4,colorSpace:THREE.SRGBColorSpace}),buf=new Uint8Array(W*H*4);
 tc.position.set(6.6,3.7,9.2);tc.lookAt(0,.72,0);const oc=new THREE.Color(),oa=renderer.getClearAlpha();renderer.getClearColor(oc);renderer.setClearColor(0,0);
 for(const c of CARS){const m=carModel(c,{shadows:false});ts.add(m);renderer.setRenderTarget(rt);renderer.clear();renderer.render(ts,tc);renderer.readRenderTargetPixels(rt,0,0,W,H,buf);ts.remove(m);freeCar(m);
  const cv2=document.createElement("canvas");cv2.width=W;cv2.height=H;const x=cv2.getContext("2d"),im=x.createImageData(W,H);for(let y=0;y<H;y++)im.data.set(buf.subarray((H-1-y)*W*4,(H-y)*W*4),y*W*4);
  x.putImageData(im,0,0);thumbs[c.id]=cv2.toDataURL()}
 renderer.setRenderTarget(null);renderer.setClearColor(oc,oa);rt.dispose()}
function words(){document.documentElement.lang=lang;$("lang").textContent=lang==="en"?"DE":"EN";document.querySelectorAll("[data-t]").forEach(e=>e.textContent=t(e.dataset.t))}
function chip(box,on,html,fn,cls=""){const b=document.createElement("button");b.type="button";b.className=(on?"on ":"")+cls;b.setAttribute("aria-pressed",on);b.innerHTML=html;b.onclick=fn;box.appendChild(b);return b}
let shownCar=null;
function menu(){mode="menu";running(false);engine(false);letGo();const s=saved(),w=wallet();words();
 loadTrack(s.track);
 if(shownCar!==s.car.id||cars.length!==1){clearCars();me=mkCar(s.car,{me:true,s:14,d:1.5,lane:1.5,v:12});cars=[me];shownCar=s.car.id}
 layThings({oil:0});$("speedl").style.opacity=0;
 const M=limit(),f=flownToday(w.r),rest=M>0&&f>=M,b=bonusLeft(w.r);
 $("tix").textContent=w.tickets;$("coins").textContent=s.coins;$("play").textContent=t("play");$("play").disabled=!canFly(w);
 $("earn").innerHTML=(canFly(w)?t("earn"):rest?`<b>${t("rest")}</b>`:t("none"))+(M>0?`<div style="font-weight:800">${t("today").replace("{n}",Math.min(f,M)).replace("{m}",M)}</div>`:"")+(b?`<div style="font-weight:800">🎁 ${t("bonus")(b)}</div>`:"")+(matchMedia("(hover:hover) and (pointer:fine)").matches?`<div>${t("keys")}</div>`:"");
 const keep=document.activeElement?.closest?.(".pick")?[document.activeElement.parentNode.id,[...document.activeElement.parentNode.children].indexOf(document.activeElement)]:null;
 for(const id of ["levels","tracks","cars"])$(id).innerHTML="";
 for(const l of LEVELS)chip($("levels"),l===s.level,`<i>${l.icon}</i>${t("lv")[l.id][0]}`,()=>{store({level:l.id});tone(660,.08,"triangle",.1);menu()});$("lnote").textContent=t("lv")[s.level.id][1];
 for(const k of TRACKS){const c=s.cup[k.id+"-"+s.level.id];chip($("tracks"),k===s.track,`<i>${k.icon}</i>${k[lang]}${c&&c<4?" "+["🥇","🥈","🥉"][c-1]:""}`,()=>{store({track:k.id});tone(660,.08,"triangle",.1);menu()})}
 const bt=s.best[s.track.id+"-"+s.level.id];$("tnote").textContent=bt?`⏱ ${t("best")}: ${fmt(bt)}`:"";
 for(const c of CARS){const lock=s.coins<c.need;chip($("cars"),c===s.car,`<img alt="" src="${thumbs[c.id]||""}">${lock?"🔒 "+t("need").replace("{n}",c.need):c[lang]}`,()=>{if(lock){sfx.no();return}store({car:c.id});tone(880,.08,"triangle",.1);menu()},lock?"lock":"")}
 if(keep)$(keep[0]).children[keep[1]]?.focus({preventScroll:true});
 show("menu")}
function start(){if(!fly()){menu();return}ac();const s=saved();loadTrack(s.track);setCars(s.level,s.car);shownCar=null;layThings(s.level);parts.length=0;
 G={lv:s.level,t:-3.6,cd:-1,coins:0,turbo:s.level.help>.8?0:40,fin:0,pos:cars.indexOf(me)+1,order:[],off:false,drift:false};clock=0;for(const c of coins)c.back=0;snap=true;camera.fov=60;fN=fT=fMax=0;letGo();mode="play";running(true);show(null)}
function pause(){if(mode!=="play"||me.done)return;mode="pause";running(false);letGo();engine(false);show("paused")}
function resume(){mode="play";running(true);last=0;show(null)}
function finish(){running(false);const s=saved(),lv=G.lv,pos=me.fin,ms=Math.round(me.done*1000),id=def.id+"-"+lv.id,rec=!s.best[id]||ms<s.best[id],won=Math.round((G.coins*.5+[20,14,10][pos-1]||G.coins*.5+6)*lv.coins/2),total=s.coins+won;
 if(rec)store({coins:total,best:{...s.best,[id]:ms},cup:{...s.cup,[id]:Math.min(pos,s.cup[id]||9)}});else store({coins:total,cup:{...s.cup,[id]:Math.min(pos,s.cup[id]||9)}});
 const fresh=CARS.filter(c=>c.need>s.coins&&c.need<=total);engine(false);letGo();pos<=3?sfx.win():sfx.end();big(pos===1?t("win"):pos+".");
 const race=G;setTimeout(()=>{if(G!==race)return;mode="over";$("speedl").style.opacity=0;
  $("otitle").textContent=pos===1?t("win"):pos<=3?t("pod"):t("done");$("oplace").textContent=(["🥇","🥈","🥉"][pos-1]||"🏁")+" "+pos+".";
  $("onew").innerHTML=(rec&&s.best[id]?`<span class="new">⏱ ${t("record")}</span>`:"")+fresh.map(c=>`<span class="new">✨ ${t("newcar").replace("{n}",c[lang])}</span>`).join("");
  $("ostats").innerHTML=`<span>⏱ ${t("time")}: ${fmt(ms)}</span><span>🪙 +${won} (${total})</span><span>🎟 ${wallet().tickets}</span>`;
  $("orank").innerHTML=G.order.map((c,i)=>`<li${c.me?' class="me"':""}><b>${i+1}.</b><i style="background:${c.col}"></i>${c.me?t("you"):c.name}</li>`).join("");
  $("again").textContent=t("again");$("again").disabled=!canFly(wallet());show("over");
  if(pos<=3)for(let i=0;i<160;i++)emit(me.m.position.x+rnd(-7,7),me.m.position.y+rnd(3,9),me.m.position.z+rnd(-7,7),rnd(-1.5,1.5),rnd(-1,3),rnd(-1.5,1.5),["#ffd34c","#ff4d6d","#3ddc97","#7cf0ff","#b45cff"][i%5],.3,rnd(1.8,3.6),.95,0,1.8)},1500)}
$("play").onclick=$("again").onclick=start;$("tomenu").onclick=menu;$("quit").onclick=menu;$("resume").onclick=resume;$("pause").onclick=pause;
const sndIcon=()=>$("snd").textContent=muted?"🔇":"🔊";$("snd").onclick=()=>{muted=!muted;LS("kc-reward-mute",muted?"1":"0");sndIcon();engine(mode==="play",me?.v)};sndIcon();
$("lang").onclick=()=>{lang=lang==="en"?"de":"en";LS("kc-reward-lang",lang);if(mode==="menu")menu();else words()};
resize();
FAM.ready().then(()=>{const i=FAM.me();KCReward.setMe(i);if(i===null){location.replace("index.html");return}FAM.track(i);
 FAM.watchRules(()=>{if(mode==="menu")FAM.gameGuard()||menu();else if(mode==="over")$("again").disabled=!canFly(wallet())});
 loadTrack(saved().track);makeThumbs();menu();$("loading").remove();requestAnimationFrame(frame)});
addEventListener("pagehide",()=>running(false));
/* the graphics chip gave up in a race: without this the picture stays frozen for good */
cv.addEventListener("webglcontextlost",()=>{if(mode==="play"){LS("kc-race-low","1");running(false);location.reload()}});
addEventListener("pageshow",e=>{if(e.persisted&&mode==="menu")menu()});
/* for the tests */
window.__race={get mode(){return mode},get G(){return G},get me(){return me},get cars(){return cars},get L(){return L},input,world1,render:()=>renderer.render(scene,camera),pace,get slowSteps(){return slowSteps},info:renderer.info,start,useTurbo};
