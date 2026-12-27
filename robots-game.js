/* Robot Storm 3D: rules, controls, robot behaviour, waves and menus.
   Robots and blasters are in robots-models.js, arenas in robots-world.js, sparks in robots-fx.js, sound and music in robots-sound.js.
   No blood: robots burst into sparks and parts; the player's suit loses energy and switches off. */
import * as THREE from "./vendor/three-0.187.0.min.js";
import {SKINS,KIND,robot,pose,blaster} from "./robots-models.js?v=1798370172";
import {ARENAS,HALF,buildArena} from "./robots-world.js?v=1798370172";
import {makeFX} from "./robots-fx.js?v=1798370172";
import {sfx,music,wake,isMuted,setMuted} from "./robots-sound.js?v=1798370172";
if(window.NO3D)throw new Error("no WebGL 2");
const $=i=>document.getElementById(i),clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),rnd=(a,b)=>a+Math.random()*(b-a),TAU=Math.PI*2;
const wrap=a=>{a=(a+Math.PI)%TAU;return (a<0?a+TAU:a)-Math.PI};
const {saveKid,readKid,limit,flownToday,canFly,fly,bonusLeft,wallet}=KCReward;

/* ================= difficulty =================
   waves before the giant, n = how many robots, alive = at the same time, hp and spd of the robots, dmg = energy lost per hit,
   shoot = how many may attack at once, bolt = speed of their shots, wind = warning time before an attack (s),
   lives = times the suit starts again, aim = help with aiming, boss = strength of the giant, esc = seconds to escape */
export const LEVELS=[
 {id:"easy",icon:"🙂",waves:4,n:.85,alive:4,hp:.7,spd:.78,dmg:.5,shoot:1,bolt:11,wind:.85,lives:2,aim:1.45,boss:2600,esc:22,bolts:1},
 {id:"normal",icon:"😎",waves:4,n:1.15,alive:6,hp:.95,spd:.94,dmg:.85,shoot:2,bolt:15,wind:.6,lives:1,aim:1.25,boss:3300,esc:18,bolts:1.6},
 {id:"hard",icon:"🔥",waves:5,n:1.3,alive:9,hp:1.1,spd:1.08,dmg:1.05,shoot:3,bolt:19,wind:.45,lives:1,aim:1.1,boss:3700,esc:15,bolts:2.5},
 {id:"storm",icon:"⚡",waves:6,n:1.6,alive:12,hp:1.2,spd:1.2,dmg:1.3,shoot:5,bolt:24,wind:.32,lives:0,aim:1,boss:3900,esc:13,bolts:4}];
/* robots per wave: hunters, soldiers, drones, tanks */
const WAVES=[[5,0,0,0],[4,3,0,0],[3,3,4,0],[5,4,2,1],[6,4,4,2],[8,6,5,3]];
const BASE={runner:{hp:32,v:6.3,pts:100},gunner:{hp:55,v:3.9,pts:150},drone:{hp:34,v:4.6,pts:150},tank:{hp:240,v:1.9,pts:400},boss:{hp:1,v:2.3,pts:3000}};
const GUNS=[{id:"pulse",icon:"🔫",gap:.105,dmg:10,spread:.008,kick:.012},{id:"scatter",icon:"💥",gap:.72,dmg:9,n:10,spread:.062,kick:.07,start:10,max:24,add:6},{id:"rocket",icon:"🚀",gap:.95,dmg:95,kick:.09,start:3,max:9,add:2}];

/* ================= words ================= */
const UI={en:{hlevel:"How hard?",harena:"Where?",hskin:"Your blaster",hset:"Aiming",play:"Fight! (1 🎟)",again:"Fight again (1 🎟)",menu:"Menu",paused:"Paused",resume:"Keep fighting",quit:"Stop",
  lv:{easy:["Easy","Few robots, slow shots, and your suit restarts twice."],normal:["Medium","They circle you and shoot. Keep moving!"],hard:["Hard","Fast packs from every side. Dash and use cover!"],storm:["Storm","No restart, no mercy. Can you survive it?"]},
  wave:"Wave {n}",giant:"TITAN-9 is coming!",clear:"Wave cleared!",go:"GO!",reboot:"Suit restarted!",over:"OVERDRIVE!",dodge:"Dodged!",weak:"Weak spot!",mad:"TITAN-9 is furious!",esc:"The reactor is blowing up! Run to the green gate!",out:"You made it out!",late:"Phew, that was close!",
  win:"You beat TITAN-9!",lose:"Suit out of energy",tip:["Watch their eyes: they light up just before an attack.","Dash straight through a shot and nothing happens to you.","Robot heads are weak spots.","Shield comes back when nobody hits you for a moment. Hide behind a crate!","Hit the glowing core on TITAN-9's chest.","Jump over TITAN-9's shock wave."],
  pts:"Points",kills:"Robots",comb:"Best combo",wv:"Wave",time:"Time",best:"Best",record:"New record!",newskin:"New blaster: {n}!",need:"{n} 🔩",cmb:["","","DOUBLE!","TRIPLE!","MEGA!","ULTRA!","UNSTOPPABLE!"],
  auto:"Auto-fire",autoN:["Off","On"],look:"Turning speed",lookN:["Slow","Normal","Fast"],
  earn:"Win tickets: every ★ in <a href='math.html'>Dino Math</a> and every round of <a href='deutsch.html'>Pop Star Deutsch</a> gives you 1 🎟.",
  none:"No tickets left. Play a round of <a href='math.html'>Dino Math</a> or <a href='deutsch.html'>Pop Star Deutsch</a> to win more!",
  today:"Games today: {n} of {m}",rest:"That was the last game for today. The blaster has to recharge! Come back tomorrow.",bonus:n=>n===1?"1 bonus game":n+" bonus games",
  keys:"Keyboard: WASD to run, mouse to aim and fire, space to jump, Shift to dash, 1 2 3 to switch, E for the power blast.",touch:"Left thumb runs, right thumb aims. Hold the big button to fire and slide on it to aim."},
 de:{hlevel:"Wie schwer?",harena:"Wo?",hskin:"Dein Blaster",hset:"Zielen",play:"Kampf! (1 🎟)",again:"Nochmal (1 🎟)",menu:"Menü",paused:"Pause",resume:"Weiterkämpfen",quit:"Aufhören",
  lv:{easy:["Leicht","Wenige Roboter, langsame Schüsse, und dein Anzug startet zweimal neu."],normal:["Mittel","Sie umkreisen dich und schießen. Bleib in Bewegung!"],hard:["Schwer","Schnelle Gruppen von allen Seiten. Weich aus und geh in Deckung!"],storm:["Sturm","Kein Neustart, keine Gnade. Überlebst du das?"]},
  wave:"Welle {n}",giant:"TITAN-9 kommt!",clear:"Welle geschafft!",go:"LOS!",reboot:"Anzug neu gestartet!",over:"TURBOFEUER!",dodge:"Ausgewichen!",weak:"Schwachstelle!",mad:"TITAN-9 ist wütend!",esc:"Der Reaktor explodiert! Lauf zum grünen Tor!",out:"Du bist draußen!",late:"Puh, das war knapp!",
  win:"TITAN-9 ist besiegt!",lose:"Anzug ohne Energie",tip:["Achte auf ihre Augen: Sie leuchten kurz vor dem Angriff auf.","Spring mit dem Ausweich-Knopf durch einen Schuss, dann passiert dir nichts.","Der Kopf ist die Schwachstelle der Roboter.","Der Schild lädt sich auf, wenn dich kurz niemand trifft. Versteck dich hinter einer Kiste!","Triff den leuchtenden Kern auf der Brust von TITAN-9.","Spring über die Druckwelle von TITAN-9."],
  pts:"Punkte",kills:"Roboter",comb:"Beste Kombo",wv:"Welle",time:"Zeit",best:"Rekord",record:"Neuer Rekord!",newskin:"Neuer Blaster: {n}!",need:"{n} 🔩",cmb:["","","DOPPELT!","DREIFACH!","MEGA!","ULTRA!","UNAUFHALTSAM!"],
  auto:"Automatisch schießen",autoN:["Aus","An"],look:"Drehtempo",lookN:["Langsam","Normal","Schnell"],
  earn:"Tickets gewinnen: jeder ★ in <a href='math.html'>Dino-Mathe</a> und jede Runde <a href='deutsch.html'>Pop Star Deutsch</a> gibt 1 🎟.",
  none:"Keine Tickets mehr. Spiel eine Runde <a href='math.html'>Dino-Mathe</a> oder <a href='deutsch.html'>Pop Star Deutsch</a>, um neue zu gewinnen!",
  today:"Spiele heute: {n} von {m}",rest:"Das war das letzte Spiel für heute. Der Blaster muss aufladen! Komm morgen wieder.",bonus:n=>n===1?"1 Bonusspiel":n+" Bonusspiele",
  keys:"Tastatur: WASD zum Laufen, Maus zum Zielen und Schießen, Leertaste springt, Umschalt weicht aus, 1 2 3 wechselt, E für die Druckwelle.",touch:"Linker Daumen läuft, rechter Daumen zielt. Halte den großen Knopf zum Schießen und schieb darauf zum Zielen."}};
const LS=(k,v)=>{try{if(v===undefined)return localStorage.getItem(k);localStorage.setItem(k,v)}catch(e){return null}};
let lang=LS("kc-reward-lang")==="de"?"de":"en";const t=k=>UI[lang][k];
const coarse=matchMedia("(pointer:coarse)").matches,calm=matchMedia("(prefers-reduced-motion:reduce)").matches;

/* ================= what the child has won ================= */
const byAge=()=>{const a=FAM.get().kids[FAM.me()]?.age||9;return a<=9?"easy":a<=12?"normal":"hard"};
function saved(){const r=readKid().mk?.reward?.bots||{},n=Number(r.bolts)||0;
 return {bolts:n,best:r.best||{},level:LEVELS.find(l=>l.id===r.level)||LEVELS.find(l=>l.id===byAge()),arena:ARENAS.find(a=>a.id===r.arena)||ARENAS[0],skin:SKINS.find(s=>s.id===r.skin&&n>=s.need)||SKINS[0]}}
const store=o=>saveKid(k=>{const w=k.reward||{};k.reward={...w,bots:{...(w.bots||{}),...o}}});
/* aiming choices stay on the device, because they depend on the screen */
const opt={auto:LS("kc-bots-auto"),look:+(LS("kc-bots-look")??1)};
const autoFire=lv=>opt.auto===null?coarse&&lv.id==="easy":opt.auto==="1";

/* ================= renderer ================= */
const cv=$("gl"),renderer=new THREE.WebGLRenderer({canvas:cv,antialias:true,powerPreference:"high-performance"});
renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFShadowMap;renderer.autoClear=false;
/* RUN is set while a fight is on. Still there when the page opens = the last one froze or crashed, so use the light version from now on */
const RUN="kc-bots-run",running=on=>{try{on?localStorage.setItem(RUN,"1"):localStorage.removeItem(RUN)}catch(e){}};
if(LS(RUN)==="1"){LS("kc-bots-low","1");running(false)}
/* tablets and phones have sharp screens but less power than a computer: draw fewer pixels there */
const touchOnly=matchMedia("(hover:none) and (pointer:coarse)").matches;
let low=LS("kc-bots-low")==="1",ratio=low?1:Math.min(devicePixelRatio||1,touchOnly?1.25:1.75);renderer.setPixelRatio(ratio);
const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(72,1,.08,900);camera.rotation.order="YXZ";
const sun=new THREE.DirectionalLight("#fff",3);sun.castShadow=!low;sun.shadow.mapSize.setScalar(touchOnly?1024:2048);Object.assign(sun.shadow.camera,{left:-40,right:40,top:40,bottom:-40,near:5,far:140});sun.shadow.bias=-.0005;sun.shadow.normalBias=.07;
const hemi=new THREE.HemisphereLight("#fff","#888",1);scene.add(sun,sun.target,hemi);scene.fog=new THREE.Fog("#fff",40,200);
/* the blaster in the child's hand is drawn after the arena, so it never sticks into a wall */
const hand=new THREE.Scene(),hcam=new THREE.PerspectiveCamera(50,1,.01,10),hsun=new THREE.DirectionalLight("#fff",2.4),hhemi=new THREE.HemisphereLight("#fff","#667",1.1),muzzle=new THREE.PointLight("#fff",0,3);hsun.position.set(-.6,1.2,.8);muzzle.position.set(.2,-.1,-1);hand.add(hsun,hhemi,muzzle);
const fx=makeFX(scene,{low}),pmrem=new THREE.PMREMGenerator(renderer);
let world=null,def=null,env=null,boxes=[],pads=[];
function loadArena(d){if(def===d)return;if(world){scene.remove(world.group);world.dispose()}def=d;world=buildArena(d,{low});scene.add(world.group);boxes=world.boxes;pads=world.pads;buildGrid();
 const es=new THREE.Scene(),s=world.sky.clone();es.add(s);const f=new THREE.Mesh(new THREE.CircleGeometry(300,24).rotateX(-Math.PI/2).translate(0,-3,0),new THREE.MeshBasicMaterial({color:d.floor}));es.add(f);for(const [x,z,c] of [[20,0,d.glow],[-20,8,d.glow2],[0,-22,"#ffffff"]]){const l=new THREE.Mesh(new THREE.BoxGeometry(3,5,3),new THREE.MeshBasicMaterial({color:new THREE.Color(c).multiplyScalar(5)}));l.position.set(x,9,z);es.add(l)}
 env?.dispose();env=pmrem.fromScene(es,.02,.1,900);scene.environment=hand.environment=env.texture;scene.environmentIntensity=d.env;hand.environmentIntensity=.9;
 scene.fog.color.set(d.fog);[scene.fog.near,scene.fog.far]=d.fogD;sun.color.set(d.sun);sun.intensity=d.sunI;sun.position.set(...d.dir).normalize().multiplyScalar(70);hemi.color.set(d.hemi[0]);hemi.groundColor.set(d.hemi[1]);hemi.intensity=d.hemi[2];renderer.toneMappingExposure=d.exp}

/* ================= moving around in the arena ================= */
const topAt=(x,z)=>{let h=0;for(const b of boxes)if(x>b.x0&&x<b.x1&&z>b.z0&&z<b.z1&&b.h>h)h=b.h;return h};
/* floor below someone of radius r whose feet are at height y */
function standAt(x,z,y,r){let h=0;for(const b of boxes)if(b.h<=y+.35&&b.h>h&&x>b.x0-r&&x<b.x1+r&&z>b.z0-r&&z<b.z1+r)h=b.h;return h}
function pushOut(o,r,y=0){for(let k=0;k<2;k++)for(const b of boxes){if(b.h<=y+.35)continue;const cx=clamp(o.x,b.x0,b.x1),cz=clamp(o.z,b.z0,b.z1),dx=o.x-cx,dz=o.z-cz,d=dx*dx+dz*dz;if(d>=r*r)continue;
   if(d>1e-6){const l=Math.sqrt(d);o.x=cx+dx/l*r;o.z=cz+dz/l*r}
   else{const e=[o.x-b.x0,b.x1-o.x,o.z-b.z0,b.z1-o.z],m=e.indexOf(Math.min(...e));if(m===0)o.x=b.x0-r;else if(m===1)o.x=b.x1+r;else if(m===2)o.z=b.z0-r;else o.z=b.z1+r}}
 const L=HALF-r;o.x=clamp(o.x,-L,L);o.z=clamp(o.z,-L,L)}
/* where a straight line meets a box: 0…1, or 2 when it doesn't */
function segBox(ax,ay,az,bx,by,bz,b,p=0){let t0=0,t1=1;for(const [a,d,lo,hi] of [[ax,bx-ax,b.x0-p,b.x1+p],[ay,by-ay,-1,b.h+p],[az,bz-az,b.z0-p,b.z1+p]]){if(Math.abs(d)<1e-9){if(a<lo||a>hi)return 2}else{let u=(lo-a)/d,v=(hi-a)/d;if(u>v)[u,v]=[v,u];if(u>t0)t0=u;if(v<t1)t1=v;if(t0>t1)return 2}}return t0}
const wallHit=(ax,ay,az,bx,by,bz,p=0)=>{let m=2;for(const b of boxes){const h=segBox(ax,ay,az,bx,by,bz,b,p);if(h<m)m=h}return m};
const sees=(ax,ay,az,bx,by,bz)=>wallHit(ax,ay,az,bx,by,bz)>1;
const clearWalk=(ax,az,bx,bz,r)=>wallHit(ax,.5,az,bx,.5,bz,r)>1;

/* a map of steps towards the player, so robots find their way around the cover; one for normal robots, one for the giant */
const N=HALF*2,cell=v=>clamp(Math.floor(v+HALF),0,N-1);let grid={};
function buildGrid(){for(const [k,r] of [["s",.72],["b",1.7]]){const blk=new Uint8Array(N*N);for(let j=0;j<N;j++)for(let i=0;i<N;i++){const x=i-HALF+.5,z=j-HALF+.5;if(boxes.some(b=>x>b.x0-r&&x<b.x1+r&&z>b.z0-r&&z<b.z1+r)||Math.abs(x)>HALF-r||Math.abs(z)>HALF-r)blk[j*N+i]=1}grid[k]={blk,d:new Int16Array(N*N),q:new Int32Array(N*N)}}}
function spread(g,x,z){const {blk,d,q}=g;d.fill(9999);let a=0,b=0,i=cell(x),j=cell(z);
 if(blk[j*N+i]){let best=1e9,s=-1;for(let n=0;n<N*N;n++)if(!blk[n]){const e=(n%N-i)**2+((n/N|0)-j)**2;if(e<best){best=e;s=n}}i=s%N;j=s/N|0}
 d[j*N+i]=0;q[b++]=j*N+i;while(a<b){const c=q[a++],x0=c%N,z0=c/N|0,v=d[c]+1;if(x0>0&&!blk[c-1]&&d[c-1]>v){d[c-1]=v;q[b++]=c-1}if(x0<N-1&&!blk[c+1]&&d[c+1]>v){d[c+1]=v;q[b++]=c+1}if(z0>0&&!blk[c-N]&&d[c-N]>v){d[c-N]=v;q[b++]=c-N}if(z0<N-1&&!blk[c+N]&&d[c+N]>v){d[c+N]=v;q[b++]=c+N}}}
function wayTo(e,g,out){const i=cell(e.x),j=cell(e.z);let bd=g.d[j*N+i],bi=-1,bj=0;for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++){const x=i+a,z=j+b;if((!a&&!b)||x<0||z<0||x>=N||z>=N)continue;const d=g.d[z*N+x];if(a&&b&&(g.d[j*N+x]>9000||g.d[z*N+i]>9000))continue;if(d<bd-(a&&b?.5:0)){bd=d;bi=x;bj=z}}
 if(bi<0){out.x=P.x-e.x;out.z=P.z-e.z}else{out.x=bi-HALF+.5-e.x;out.z=bj-HALF+.5-e.z}const l=Math.hypot(out.x,out.z)||1;out.x/=l;out.z/=l;return bd}

/* ================= state ================= */
let mode="load",G=null,bots=[],shots=[],mine=[],drops=[],clock=0,shake=0,slow=0,gunM=[],skinId=null;
const P={x:0,z:0,y:0,vx:0,vz:0,vy:0,yaw:0,pitch:0,hp:100,sh:50};
const input={mx:0,mz:0,fire:false,look:false};
const v1=new THREE.Vector3(),v2=new THREE.Vector3(),v3=new THREE.Vector3();
const eye=()=>P.y+1.62,aim=(out,yaw=P.yaw,p=P.pitch)=>out.set(-Math.sin(yaw)*Math.cos(p),Math.sin(p),-Math.cos(yaw)*Math.cos(p));
/* from -1 (left) to 1 (right) of where the child is looking */
const pan=(x,z)=>{const a=Math.atan2(-(x-P.x),-(z-P.z))-P.yaw;return -Math.sin(a)*.8};
const vib=n=>{if(navigator.vibrate)try{navigator.vibrate(n)}catch(e){}};

/* ================= robots ================= */
function addBot(type,x,z){const K=KIND[type],B=BASE[type],lv=G.lv,m=robot(type,{shadows:!low}),hp=type==="boss"?lv.boss:B.hp*lv.hp;scene.add(m.root);
 const e={type,K,m,x,z,y:type==="drone"?2.6:0,vx:0,vz:0,hp,max:hp,v:B.v*(type==="boss"?.85+lv.spd*.2:lv.spd)*rnd(.92,1.08),yaw:Math.atan2(P.x-x,P.z-z),ph:rnd(0,6),mv:0,at:0,hit:0,stun:0,born:type==="boss"?1.6:.85,st:"go",tm:rnd(.6,1.6),cd:rnd(.5,1.8),side:Math.random()<.5?1:-1,re:0,see:false,seeT:rnd(0,.2),gx:x,gz:z,id:Math.random()};
 bots.push(e);if(type!=="boss"){fx.tracer({x,y:0,z},{x,y:9,z},K.eye,.34,.6);fx.ring(x,.06,z,.3,2.2,K.eye,.6);sfx.spawn(pan(x,z))}return e}
function dropBot(e){scene.remove(e.m.root);e.m.mat.dispose();e.m.gm.dispose()}
function clearBots(){bots.forEach(dropBot);bots=[]}
const attackers=()=>bots.reduce((n,e)=>n+(e.st==="aim"||e.st==="burst"?1:0),0);
/* a point on the robot, from its own directions into the arena */
function onBot(e,p,out){const c=Math.cos(e.yaw),s=Math.sin(e.yaw);return out.set(e.x+p[0]*c+p[2]*s,e.y+p[1],e.z-p[0]*s+p[2]*c)}
function shootAt(e,mz,{speed=G.lv.bolt,dmg=10,r=.13,col=e.K.eye,lead=.0,off=0,long,splash=0}={}){onBot(e,mz,v1);const d=Math.hypot(P.x-v1.x,P.z-v1.z),T=d/speed*lead;v2.set(P.x+P.vx*T-v1.x,P.y+1.05-v1.y,P.z+P.vz*T-v1.z).normalize();if(off){const c=Math.cos(off),s=Math.sin(off),x=v2.x*c-v2.z*s;v2.z=v2.x*s+v2.z*c;v2.x=x}
 shots.push({x:v1.x,y:v1.y,z:v1.z,vx:v2.x*speed,vy:v2.y*speed,vz:v2.z*speed,r,col,dmg,l:4,long,splash,near:false});fx.flash(v1.x,v1.y,v1.z,col,18,.08);for(let i=0;i<3;i++)fx.emit(v1.x,v1.y,v1.z,v2.x*3+rnd(-1,1),rnd(-1,1),v2.z*3+rnd(-1,1),col,.3,.12)}
const way={x:0,z:0};
function walk(e,wx,wz,sp,dt,ease=8){e.vx+=(wx*sp-e.vx)*Math.min(1,dt*ease);e.vz+=(wz*sp-e.vz)*Math.min(1,dt*ease)}
function think(e,dt){const lv=G.lv,dx=P.x-e.x,dz=P.z-e.z,d=Math.hypot(dx,dz)||.01;e.d=d;e.tm-=dt;e.cd-=dt;e.re-=dt;
 e.seeT-=dt;if(e.seeT<=0){e.seeT=.16;e.see=sees(e.x,e.y+(e.type==="drone"?0:e.K.h*.7),e.z,P.x,P.y+1.2,P.z)}
 const straight=e.see&&e.type!=="drone"&&clearWalk(e.x,e.z,P.x,P.z,e.K.r*.9);let face=Math.atan2(dx,dz);
 const token=()=>attackers()<lv.shoot;
 if(e.type==="runner"){
  if(e.st==="go"){if(straight){way.x=dx/d;way.z=dz/d;const w=Math.sin(clock*3.2+e.id*20)*(d>4?.65:0);const x=way.x-way.z*w*e.side,z=way.z+way.x*w*e.side,l=Math.hypot(x,z);way.x=x/l;way.z=z/l}else wayTo(e,grid.s,way);walk(e,way.x,way.z,e.v,dt);face=Math.atan2(e.vx,e.vz);
   if(e.cd<0&&e.see&&d>3.4&&d<8&&Math.abs(P.y-e.y)<4){e.st="crouch";e.tm=lv.wind*.75;sfx.leap(pan(e.x,e.z))}else if(d<2.1&&Math.abs(P.y-e.y)<1.9&&e.cd<.2){e.st="claw";e.tm=lv.wind*.5}}
  else if(e.st==="crouch"){walk(e,0,0,0,dt,12);e.at=1-Math.max(0,e.tm)/(lv.wind*.75);if(e.tm<=0){const T=.52,ld=Math.min(.8,.3*lv.spd);e.st="fly";e.fly=0;e.vx=(P.x+P.vx*T*ld-e.x)/T;e.vz=(P.z+P.vz*T*ld-e.z)/T;e.vy=(P.y-e.y)/T+.5*18*T;e.did=false}}
  else if(e.st==="fly"){e.fly+=dt;e.vy-=18*dt;e.y+=e.vy*dt;e.at=1;if(!e.did&&d<1.5&&Math.abs(e.y-P.y)<1.7){e.did=true;hurt(15,e.x,e.z);sfx.claw()}const g=standAt(e.x,e.z,e.y,.2);if(e.y<=g&&e.vy<0){e.y=g;e.st="rest";e.tm=.45/lv.spd;e.cd=rnd(1.4,2.8)/lv.spd}}
  else if(e.st==="claw"){walk(e,dx/d,dz/d,e.v*.5,dt);e.at=1-Math.max(0,e.tm)/(lv.wind*.5);if(e.tm<=0){if(d<2.5&&Math.abs(P.y-e.y)<1.9)hurt(11,e.x,e.z);sfx.claw();fx.tracer({x:P.x-dz/d*.9-dx/d,y:P.y+1.7,z:P.z+dx/d*.9-dz/d},{x:P.x+dz/d*.8-dx/d,y:P.y+.9,z:P.z-dx/d*.8-dz/d},"#ffe9a0",.04,.16);e.st="rest";e.tm=.5/lv.spd;e.cd=rnd(.7,1.3)}}
  else{walk(e,-dx/d*.4,-dz/d*.4,e.v,dt,4);e.at=Math.max(0,e.at-dt*4);if(e.tm<=0)e.st="go"}
  if(e.st!=="fly"){const g=standAt(e.x,e.z,e.y,.2);if(e.y>g)e.y=Math.max(g,e.y-9*dt)}}
 else if(e.type==="gunner"){
  if(e.st==="go"){if(e.re<=0){e.re=rnd(1.2,2.6);/* pick a spot around the player, often to the side or behind */const a=Math.atan2(e.x-P.x,e.z-P.z)+rnd(.35,1.5)*e.side,R=rnd(8,14);if(Math.random()<.3)e.side*=-1;e.gx=clamp(P.x+Math.sin(a)*R,-25,25);e.gz=clamp(P.z+Math.cos(a)*R,-25,25)}
   const gx=e.gx-e.x,gz=e.gz-e.z,gd=Math.hypot(gx,gz);if((e.see||d<16)&&gd>.6&&clearWalk(e.x,e.z,e.gx,e.gz,.5)){way.x=gx/gd;way.z=gz/gd}else if(!e.see)wayTo(e,grid.s,way);else{way.x=way.z=0;e.re=Math.min(e.re,.2)}walk(e,way.x,way.z,e.v,dt);if(!e.see&&(way.x||way.z))face=Math.atan2(e.vx,e.vz);
   if(e.see&&e.cd<0&&d<26&&token()){e.st="aim";e.tm=lv.wind;sfx.warn(pan(e.x,e.z))}}
  else if(e.st==="aim"){walk(e,way.x*.35,way.z*.35,e.v,dt);e.at=1-Math.max(0,e.tm)/lv.wind;if(e.tm<=0){e.st="burst";e.left=lv.id==="easy"?2:lv.id==="storm"?4:3;e.tm=0}}
  else if(e.st==="burst"){walk(e,way.x*.2,way.z*.2,e.v,dt);if(e.tm<=0){shootAt(e,e.K.muz[0],{dmg:9,lead:[.0,.35,.6,.8][LEVELS.indexOf(lv)],off:rnd(-.035,.035)});sfx.shot(pan(e.x,e.z));e.kick=1;e.tm=.15;if(--e.left<=0){e.st="go";e.at=0;e.cd=rnd(1.3,2.6)/lv.spd;e.re=0}}}
  e.kick=Math.max(0,(e.kick||0)-dt*7)}
 else if(e.type==="drone"){const a=Math.atan2(e.x-P.x,e.z-P.z)+e.side*.55,R=8.5+Math.sin(clock*.6+e.id*9)*2.5,gx=P.x+Math.sin(a)*R-e.x,gz=P.z+Math.cos(a)*R-e.z,l=Math.hypot(gx,gz)||1;walk(e,gx/l,gz/l,e.v*Math.min(1,l/2),dt,2.6);if(e.re<=0){e.re=rnd(2,5);if(Math.random()<.5)e.side*=-1}
  const hy=Math.max(topAt(e.x,e.z)+1.1,P.y+2.5+Math.sin(clock*1.7+e.id*30)*.8);e.y+=clamp(Math.min(hy,8.2)-e.y,-3*dt,4.5*dt);
  if(e.st==="go"){if(e.see&&e.cd<0&&d<20&&token()){e.st="aim";e.tm=lv.wind*.9;sfx.warn(pan(e.x,e.z))}}
  else if(e.st==="aim"){e.at=1-Math.max(0,e.tm)/(lv.wind*.9);if(e.tm<=0){e.st="burst";e.left=2;e.tm=0}}
  else if(e.tm<=0){shootAt(e,e.K.muz[e.left&1],{dmg:7,lead:.3,off:rnd(-.04,.04),r:.11});sfx.shot(pan(e.x,e.z));e.tm=.16;if(--e.left<=0){e.st="go";e.at=0;e.cd=rnd(1.6,3)/lv.spd}}}
 else if(e.type==="tank"){
  if(e.st==="go"){if(d>6||!e.see){if(straight){way.x=dx/d;way.z=dz/d}else wayTo(e,grid.s,way);walk(e,way.x,way.z,e.v,dt,4)}else walk(e,0,0,0,dt,4);
   if(d<3.6&&e.cd<.4&&P.y<2){e.st="slam";e.tm=lv.wind;sfx.warn(pan(e.x,e.z));fx.mark(e.x,e.z,4,lv.wind)}else if(e.see&&e.cd<0&&token()){e.st="aim";e.tm=lv.wind*1.3;sfx.charge()}}
  else if(e.st==="slam"){walk(e,0,0,0,dt,10);e.at=1-Math.max(0,e.tm)/lv.wind;if(e.tm<=0){sfx.stomp();shake=Math.max(shake,.6);fx.ring(e.x,.1,e.z,.5,4.4,"#ff9a3c",.35);fx.smoke(e.x,.3,e.z,8,1);if(d<4.2&&P.y<1){hurt(20,e.x,e.z);P.vx+=dx/d*9;P.vz+=dz/d*9;P.vy=4}e.st="go";e.at=0;e.cd=1.6}}
  else if(e.st==="aim"){walk(e,0,0,0,dt,5);e.at=1-Math.max(0,e.tm)/(lv.wind*1.3);if(e.tm<=0){e.st="burst";e.left=4;e.tm=0}}
  else if(e.tm<=0){const k=e.left%4;shootAt(e,e.K.muz[k],{speed:lv.bolt*.72,dmg:15,r:.24,lead:.45,long:1.5,splash:1.6,off:rnd(-.03,.03)});sfx.heavy(pan(e.x,e.z));e.tm=.24;e.kick=1;if(--e.left<=0){e.st="go";e.at=0;e.cd=rnd(2.4,3.8)/lv.spd}}
  e.kick=Math.max(0,(e.kick||0)-dt*5)}
 else giant(e,dt,dx,dz,d,face);
 if(e.type!=="boss"){let a=wrap(face-e.yaw);e.yaw+=clamp(a,-dt*9,dt*9)}}

/* TITAN-9: walks up, fires fans of shots, sends rockets, stamps shock waves and sweeps with a laser; twice as busy below half energy */
function giant(e,dt,dx,dz,d,face){const lv=G.lv,mad=e.hp<e.max*.5,k=LEVELS.indexOf(lv),haste=(mad?.72:1)/(.8+.2*lv.spd);
 if(mad&&!e.mad){e.mad=true;big(t("mad"));sfx.roar();shake=1;slow=.5;if(k>0)for(let i=0;i<1+k;i++)G.queue.push(i%2?"drone":"runner")}
 let turn=1.9;
 if(e.st==="go"){if(d>9||!e.see){if(clearWalk(e.x,e.z,P.x,P.z,1.6)){way.x=dx/d;way.z=dz/d}else wayTo(e,grid.b,way);walk(e,way.x,way.z,e.v*(mad?1.35:1),dt,3)}else walk(e,0,0,0,dt,3);
  if(e.cd<0){const L=d<7?["stomp","fan","stomp"]:e.see?["fan","rain","laser","fan","stomp"]:["rain","rain","stomp"];let a;do a=L[Math.floor(Math.random()*L.length)];while(a===e.lastA&&Math.random()<.8);e.lastA=a;e.st=a;e.tm=(a==="laser"?1.15:a==="stomp"?.95:.8)*(.6+lv.wind*.6);e.wt=e.tm;e.left={fan:mad?4:3,rain:(mad?7:5)+k,stomp:mad&&k?2:1,laser:1}[a];e.on=false;if(a==="laser")sfx.charge();else if(a==="stomp")sfx.leap(0);else sfx.warn(pan(e.x,e.z))}}
 else walk(e,0,0,0,dt,4);
 const rest=()=>{e.st="go";e.at=0;e.cd=rnd(1.1,1.9)*haste};
 if(e.st==="fan"){e.at=Math.min(1,e.at+dt*2);if(e.tm<=0){const n=5+k,s=.12;for(let i=0;i<n;i++)shootAt(e,e.K.muz[0],{speed:lv.bolt*.8,dmg:9,r:.24,long:1.8,off:(i-(n-1)/2)*s+(e.left%2?s/2:0),lead:.2});sfx.heavy(pan(e.x,e.z));e.kick=1;e.tm=.62*haste;if(--e.left<=0)rest()}}
 else if(e.st==="rain"){e.at=Math.min(1,e.at+dt*2);if(e.tm<=0){const T=.75+lv.wind*.7,a=rnd(0,TAU),r=e.left%2?rnd(0,1.2):rnd(2,5),x=clamp(P.x+P.vx*T*.45+Math.sin(a)*r,-26,26),z=clamp(P.z+P.vz*T*.45+Math.cos(a)*r,-26,26);onBot(e,[e.left%2?2.1:-2.1,7,0],v1);fx.sparks(v1.x,v1.y,v1.z,6,"#ff5a8a",5);fx.tracer(v1,{x:v1.x+(x-v1.x)*.25,y:22,z:v1.z+(z-v1.z)*.25},"#ff5a8a",.12,.35);sfx.rocket();fx.mark(x,z,2.6,T);G.later.push({t:T,f(){fx.tracer({x,y:18,z},{x,y:0,z},"#ff5a8a",.2,.15);const y=topAt(x,z);fx.boom(x,y+.5,z,1.3,"#ff5a5a");sfx.boom(1,pan(x,z));const q=Math.hypot(P.x-x,P.z-z);if(q<2.9)hurt(18*(1-q/6),x,z);shake=Math.max(shake,.7-q*.05)}});e.tm=.24*haste;if(--e.left<=0)rest()}}
 else if(e.st==="stomp"){e.at=1-Math.max(0,e.tm)/e.wt;if(e.tm<=0){sfx.stomp(1.3);sfx.boom(.8,pan(e.x,e.z));shake=1;fx.smoke(e.x,.4,e.z,14,1.6);G.waves.push({x:e.x,z:e.z,r:1.5,v:8+k*1.6,done:false});e.tm=.6;if(--e.left<=0)rest()}}
 else if(e.st==="laser"){const ch=e.wt;if(!e.on){e.at=1-Math.max(0,e.tm)/ch;if(e.tm<=0){e.on=true;e.tm=2.1+k*.25;e.tick=0;e.snd=0}}
  turn=e.on?.42+k*.17+(mad?.12:0):1.3;const m=onBot(e,[0,5.6,1.5],v1);const len=Math.hypot(m.x-P.x,m.z-P.z)+14,yaw=e.yaw;v2.set(m.x+Math.sin(yaw)*len,0,m.z+Math.cos(yaw)*len);const dist=Math.hypot(P.x-m.x,P.z-m.z),ty=m.y+(P.y+1-m.y)*(len/Math.max(3,dist));v2.y=ty;const h=Math.min(1,wallHit(m.x,m.y,m.z,v2.x,v2.y,v2.z)),fl=ty<0?(m.y)/(m.y-ty):1,q=Math.min(h,fl);v3.lerpVectors(m,v2,q);
  if(!e.on){if(Math.random()<.7)fx.tracer(m,v3,"#ff2f6d",.03,.05);fx.emit(m.x+rnd(-1.5,1.5),m.y+rnd(-1.5,1.5),m.z+rnd(-1.5,1.5),0,0,0,"#ff6a9d",.5,.2)}
  else{fx.tracer(m,v3,"#ff2f6d",.34,.045);fx.tracer(m,v3,"#ffffff",.13,.045);fx.sparks(v3.x,v3.y+.1,v3.z,2,"#ff7aa8",6);e.tick-=dt;e.snd-=dt;if(e.snd<=0){e.snd=.14;sfx.laser()}shake=Math.max(shake,.12);
   const ux=v3.x-m.x,uz=v3.z-m.z,uy=v3.y-m.y,L2=ux*ux+uy*uy+uz*uz,s=clamp(((P.x-m.x)*ux+(P.y+1-m.y)*uy+(P.z-m.z)*uz)/L2,0,1),mx=m.x+ux*s-P.x,my=m.y+uy*s-P.y-1,mz=m.z+uz*s-P.z;if(Math.hypot(mx,mz)<.75&&Math.abs(my)<1.1&&e.tick<=0){e.tick=.2;hurt(6.5,e.x,e.z)}
   if(e.tm<=0)rest()}}
 e.kick=Math.max(0,(e.kick||0)-dt*3);e.yaw+=clamp(wrap(face-e.yaw),-dt*turn,dt*turn);
 const f=Math.floor(e.ph/Math.PI);if(f!==e.foot&&e.mv>.3){e.foot=f;sfx.stomp(.6);shake=Math.max(shake,clamp(.5-d*.018,.05,.4))}}

function moveBot(e,dt){if(e.born>0){e.born-=dt;return}if(e.stun>0){e.stun-=dt;e.vx*=1-dt*5;e.vz*=1-dt*5;if(e.st!=="fly"&&e.type!=="boss"){e.st="go";e.at=0}if(e.type==="drone")e.y+=(1.2+topAt(e.x,e.z)-e.y)*dt}
 if(!(e.stun>0)&&G.phase!=="escape")think(e,dt);else if(e.st==="fly"){e.vy-=18*dt;e.y=Math.max(standAt(e.x,e.z,e.y,.2),e.y+e.vy*dt)}
 for(const o of bots){if(o===e||o.born>0||(e.type==="drone")!==(o.type==="drone"))continue;const dx=e.x-o.x,dz=e.z-o.z,r=e.K.r+o.K.r+.15,d=dx*dx+dz*dz;if(d<r*r&&d>1e-5&&e.type!=="boss"){const l=Math.sqrt(d),p=(r-l)*Math.min(1,dt*8);e.x+=dx/l*p;e.z+=dz/l*p}}
 e.x+=e.vx*dt;e.z+=e.vz*dt;pushOut(e,e.type==="boss"?1.6:e.K.r*.9,e.type==="drone"?e.y-.5:e.y);
 {const dx=e.x-P.x,dz=e.z-P.z,d=Math.hypot(dx,dz)||.01,r=e.K.r+.42;if(d<r&&Math.abs(e.y-P.y)<1.7&&e.type!=="boss"){e.x+=dx/d*(r-d);e.z+=dz/d*(r-d)}else if(d<r&&e.type==="boss"){P.x-=dx/d*(r-d);P.z-=dz/d*(r-d)}}
 const sp=Math.hypot(e.vx,e.vz);e.mv+=(Math.min(1,sp/(e.v*.8))-e.mv)*Math.min(1,dt*8);const f=Math.sin(e.yaw)*e.vx+Math.cos(e.yaw)*e.vz<-.3?-1:1;e.ph+=sp*dt*f*(e.type==="runner"?2.1:e.type==="boss"?.95:e.type==="tank"?2:2.5)}
function drawBot(e,dt){const r=e.m.root,b=Math.max(0,e.born);r.position.set(e.x,e.y,e.z);r.rotation.y=e.yaw;const s=e.K.size;if(e.type==="boss"){if(b>0)r.position.y=b*b*14}else r.scale.setScalar(s*(b>0?clamp(1-b/.85,.05,1):1));
 e.hit=Math.max(0,e.hit-dt*9);const py=e.type==="drone"?.15:clamp(Math.atan2(e.y+e.K.h*.7-P.y-1.2,e.d||9),-.5,.6);pose(e.m,{t:clock+e.id*9,ph:e.ph,mv:e.mv,at:e.at,hit:e.hit*.55,stun:e.stun,pitch:py,kick:e.kick||0,punch:e.st==="slam"||e.st==="stomp"?e.at:0,bank:e.side*.2});
 if(e.st==="fly")r.rotation.x=-.25;else r.rotation.x=0;
 if(e.type!=="boss"&&e.hp<e.max*.45&&Math.random()<dt*9)fx.emit(e.x+rnd(-.3,.3),e.y+(e.type==="drone"?0:1.3),e.z+rnd(-.3,.3),rnd(-1,1),rnd(1,3),rnd(-1,1),Math.random()<.5?"#ffd34c":"#8fd8ff",.12,.4,0,0,8);if(e.type==="boss"&&e.mad&&Math.random()<dt*12)fx.smoke(e.x+rnd(-1,1),rnd(5,7),e.z,1,1.2)}

function damage(e,n,crit,x,y,z,dx=0,dz=0){if(e.dead||e.born>0)return;e.hp-=n;e.hit=1;G.hits++;G.mark=.12;G.crit=crit;if(e.type!=="boss"&&e.type!=="tank"&&e.st!=="fly"){e.vx+=dx*n*.05;e.vz+=dz*n*.05}
 /* soldiers jump aside when they are being hit */
 if(e.type==="gunner"&&e.st==="go"&&Math.random()<.05*G.lv.spd*G.lv.shoot){e.vx+=dz*e.side*9;e.vz-=dx*e.side*9}
 if(e.type==="boss"&&crit&&!G.weak){G.weak=1;note(t("weak"))}
 if(e.hp<=0)kill(e,crit)}
function kill(e,crit){e.dead=true;const y=e.y+(e.type==="drone"?0:e.K.h*.5),k={runner:.8,gunner:.95,drone:.8,tank:1.8,boss:3.2}[e.type];fx.shatter(e.m,e.x,y,e.z,k,P);fx.boom(e.x,y,e.z,k,e.K.eye);sfx.boom(Math.min(1.6,k),pan(e.x,e.z));shake=Math.max(shake,clamp(k*.9-(e.d||9)*.03,.1,1));scene.remove(e.m.root);
 G.kills++;G.combo=G.comboT>0?G.combo+1:1;G.comboT=3.6;G.bestCombo=Math.max(G.bestCombo,G.combo);const mult=Math.min(5,1+Math.floor(G.combo/3));G.score+=Math.round(BASE[e.type].pts*mult*(crit?1.5:1));P.emp=Math.min(100,P.emp+(e.type==="tank"?22:9));
 if(G.combo>1){sfx.combo(Math.min(7,G.combo));const w=t("cmb")[Math.min(6,G.combo)];if(G.combo<=6||G.combo%4===0)note(w+(mult>1?"  ×"+mult:""),1)}
 if(e.type==="boss"){boss=null;slow=1.6;G.queue=[];for(const o of bots)if(!o.dead){o.dead=true;fx.shatter(o.m,o.x,o.y+1,o.z,1,P);fx.boom(o.x,o.y+1,o.z,.8,o.K.eye);scene.remove(o.m.root)}shots=[];G.waves=[];for(let i=0;i<7;i++)G.later.push({t:.15+i*.16,f(){fx.boom(e.x+rnd(-2,2),rnd(1,6),e.z+rnd(-2,2),1.6,"#ff5a8a");sfx.boom(1.2)}});G.phase="won";G.tm=2.6;return}
 /* what the robot leaves behind; energy comes more often when the child needs it */
 const need=P.hp<45?.55:P.hp<75?.28:.1,r=Math.random();if(e.type==="tank"||r<need)drop("hp",e.x,e.z);else if(r<need+.24)drop("ammo",e.x,e.z);
 if(G.kills%14===0)drop("over",e.x,e.z)}

/* ================= things to pick up ================= */
const dropG={hp:new THREE.Group(),ammo:new THREE.Group(),over:new THREE.Group()};
{const m=c=>new THREE.MeshStandardMaterial({color:c,emissive:c,emissiveIntensity:.9,metalness:.3,roughness:.3}),dark=new THREE.MeshStandardMaterial({color:"#1c2029",metalness:.6,roughness:.4}),b=(g,w,h,d,M)=>g.add(new THREE.Mesh(new THREE.BoxGeometry(w,h,d),M)),G1=m("#37f08a"),A1=m("#ffb52e"),O1=m("#c86bff");
 b(dropG.hp,.16,.5,.16,G1);b(dropG.hp,.5,.16,.16,G1);b(dropG.ammo,.5,.3,.3,dark);b(dropG.ammo,.52,.07,.32,A1);b(dropG.ammo,.1,.32,.32,A1);dropG.over.add(new THREE.Mesh(new THREE.OctahedronGeometry(.34),O1))}
const DCOL={hp:"#37f08a",ammo:"#ffb52e",over:"#d58bff"};
function drop(k,x,z){const m=dropG[k].clone(),y=topAt(x,z);scene.add(m);drops.push({k,x,z,y,m,l:18});fx.ring(x,y+.06,z,.1,1.2,DCOL[k],.5)}
function stepDrops(dt){drops=drops.filter(o=>{o.l-=dt;const dx=P.x-o.x,dz=P.z-o.z,d=Math.hypot(dx,dz);if(d<3.4&&d>.1){o.x+=dx/d*dt*7;o.z+=dz/d*dt*7;o.y+=(P.y-o.y)*dt*6}o.m.position.set(o.x,o.y+.65+Math.sin(clock*3+o.x)*.1,o.z);o.m.rotation.y=clock*2.4;o.m.visible=o.l>3||Math.sin(o.l*18)>0;if(Math.random()<dt*7)fx.emit(o.x+rnd(-.3,.3),o.y+.2,o.z+rnd(-.3,.3),0,rnd(.8,1.8),0,DCOL[o.k],.12,.7);
  if(d<1.1&&Math.abs(o.y-P.y)<2){if(o.k==="hp"){P.hp=Math.min(100,P.hp+28);sfx.pick()}else if(o.k==="ammo"){for(const i of [1,2])P.ammo[i]=Math.min(GUNS[i].max,P.ammo[i]+GUNS[i].add);sfx.ammo()}else{P.over=8;P.heat=0;P.hot=0;sfx.power();big(t("over"))}G.pick=[DCOL[o.k],.35];scene.remove(o.m);return false}
  if(o.l<=0){scene.remove(o.m);return false}return true})}
const clearDrops=()=>{drops.forEach(o=>scene.remove(o.m));drops=[]};

/* ================= the player ================= */
let boss=null;
function hurt(n,x,z){if(mode!=="play"||G.end||P.inv>0||G.phase==="won")return;n*=G.lv.dmg;P.calm=0;G.took+=n;
 G.dirs.push({a:Math.atan2(-(x-P.x),-(z-P.z)),l:1});shake=Math.max(shake,.35+n*.012);vib(30);G.flash=1;
 if(P.sh>0){const a=Math.min(P.sh,n);P.sh-=a;n-=a;sfx.shield();if(P.sh<=0){sfx.boom(.3);G.crack=1}}if(n<=0)return;P.hp-=n;sfx.hurt();
 if(P.hp<=0){if(G.lives>0){G.lives--;P.hp=100;P.sh=50;P.inv=2.4;P.emp=100;blast(true);big(t("reboot"));sfx.up()}
  else{P.hp=0;G.end="lose";slow=1.4;sfx.down();music(-1);G.tm=1.9}}}
/* the power blast: stops and hurts every robot around the player */
function blast(free){if(mode!=="play"||!G||G.end||(P.emp<100))return;P.emp=0;sfx.emp();shake=1;vib(80);fx.ring(P.x,P.y+.1,P.z,1,17,"#5ae6ff",.6);fx.ring(P.x,P.y+1,P.z,.5,14,"#ffffff",.45);fx.flash(P.x,P.y+2,P.z,"#7fe9ff",260,.4);for(let i=0;i<60;i++){const a=i/60*TAU;fx.emit(P.x+Math.sin(a),P.y+.8,P.z+Math.cos(a),Math.sin(a)*24,rnd(0,3),Math.cos(a)*24,"#7fe9ff",.35,.5)}
 shots=[];for(const e of [...bots])if(!e.dead&&!(e.born>0)&&Math.hypot(e.x-P.x,e.z-P.z)<15){e.stun=e.type==="boss"?1.4:2.8;damage(e,e.type==="boss"?160:free?25:48,false,e.x,1,e.z)}}
function dash(){if(mode!=="play"||P.dash<1||P.dashT>0||G.t<0||G.end)return;P.dash--;P.dashT=.2;P.inv=Math.max(P.inv,.3);let x=input.mx,z=input.mz;if(Math.hypot(x,z)<.2){x=0;z=-1}const l=Math.hypot(x,z),c=Math.cos(P.yaw),s=Math.sin(P.yaw);x/=l;z/=l;P.dx=x*c+z*s;P.dz=-x*s+z*c;sfx.dash();vib(12)}
function jump(){if(mode!=="play"||G.end)return;if(P.ground||P.air<.12){P.vy=7.7;P.ground=false;P.air=9;sfx.jump()}else P.want=.14}
function pickGun(i){if(mode!=="play"||i===P.gun||i<0||i>2)return;if(i&&P.ammo[i]<=0){sfx.empty();return}P.gun=i;P.swap=.28;P.cool=Math.max(P.cool,.2);sfx.swap()}
const nextGun=()=>{for(let k=1;k<=3;k++){const i=(P.gun+k)%3;if(!i||P.ammo[i]>0){pickGun(i);return}}};
/* first robot on a line; big = how generous the aim is */
function lineHit(ax,ay,az,dx,dy,dz,max,help){let best=null,bt=max;for(const e of bots){if(e.dead||e.born>0)continue;const c=Math.cos(e.yaw),s=Math.sin(e.yaw);
  for(const h of e.K.hit){const hx=e.x+h[0]*c+h[2]*s-ax,hy=e.y+h[1]-ay,hz=e.z-h[0]*s+h[2]*c-az,p=hx*dx+hy*dy+hz*dz;if(p<0||p>bt+h[3])continue;const r=h[3]*(h[4]?1+(help-1)*.4:help),q=hx*hx+hy*hy+hz*hz-p*p;if(q<r*r){const T=p-Math.sqrt(r*r-q);if(T<bt||(best&&best.e===e&&h[4]&&!best.crit&&T<bt+.8)){bt=Math.min(bt,T);best={e,t:Math.max(0,T),crit:!!h[4]}}}}}return best}
const camP=new THREE.Vector3(),dir=new THREE.Vector3(),mz=new THREE.Vector3(),hitP=new THREE.Vector3();
function muzzleAt(out){aim(dir);const rx=Math.cos(P.yaw),rz=-Math.sin(P.yaw);return out.set(P.x+dir.x*.8+rx*.24,eye()+dir.y*.8-.2,P.z+dir.z*.8+rz*.24)}
/* the arena's outer walls also stop shots */
function reach(x,y,z,dx,dy,dz){let m=200;const L=HALF;if(dx)m=Math.min(m,((dx>0?L:-L)-x)/dx);if(dz)m=Math.min(m,((dz>0?L:-L)-z)/dz);if(dy<0)m=Math.min(m,-y/dy);const h=wallHit(x,y,z,x+dx*m,y+dy*m,z+dz*m);return h<=1?h*m:m}
function fire(){const g=GUNS[P.gun],k=SKINS.find(s=>s.id===skinId),col=k.glow,fast=P.over>0;if(P.gun&&P.ammo[P.gun]<=0){sfx.empty();P.cool=.25;pickGun(0);return}
 P.cool=g.gap*(fast?.55:1);G.shots++;muzzleAt(mz);camP.set(P.x,eye(),P.z);aim(dir);P.kick=Math.min(1.4,P.kick+(P.gun?1:.35));P.rise=(P.rise||0)+g.kick*(calm?.3:1);muzzle.color.set(col);muzzle.intensity=P.gun?9:4;fx.flash(mz.x,mz.y,mz.z,col,P.gun?40:14,.06);G.muz=1;
 if(P.gun===2){P.ammo[2]--;sfx.rocket();mine.push({x:mz.x,y:mz.y,z:mz.z,vx:dir.x*30,vy:dir.y*30,vz:dir.z*30,r:.14,col,l:3,long:3});shake=Math.max(shake,.25);return}
 if(P.gun===0){sfx.pulse();if(!fast){P.heat+=7.2;if(P.heat>=100){P.heat=100;P.hot=1;sfx.hot()}}}else{P.ammo[1]--;sfx.scatter();shake=Math.max(shake,.3)}
 const n=g.n||1,help=G.lv.aim*(coarse?1.12:1),sum=new Map();const d0x=dir.x,d0y=dir.y,d0z=dir.z;
 for(let i=0;i<n;i++){dir.set(d0x+rnd(-1,1)*g.spread,d0y+rnd(-1,1)*g.spread,d0z+rnd(-1,1)*g.spread).normalize();const m=reach(camP.x,camP.y,camP.z,dir.x,dir.y,dir.z),h=lineHit(camP.x,camP.y,camP.z,dir.x,dir.y,dir.z,m,help),T=h?h.t:m;hitP.copy(camP).addScaledVector(dir,T);fx.tracer(mz,hitP,col,P.gun?.02:.032,.08);
  if(h){const far=P.gun===1?clamp(1.25-T*.045,.3,1.1):1,dm=g.dmg*far*(h.crit?(h.e.type==="boss"?1.6:2):1)*(fast?1.15:1),o=sum.get(h.e)||{n:0,c:false};o.n+=dm;o.c=o.c||h.crit;sum.set(h.e,o);fx.sparks(hitP.x,hitP.y,hitP.z,n>1?2:5,h.crit?"#ffe14a":"#ffc070",5,.09)}
  else if(m<150){fx.sparks(hitP.x,hitP.y,hitP.z,n>1?1:3,col,3,.08);if(Math.random()<.3)fx.smoke(hitP.x,hitP.y,hitP.z,1,.16,"#8a90a0")}}
 for(const [e,o] of sum){sfx.hit(o.c);damage(e,o.n,o.c,hitP.x,hitP.y,hitP.z,d0x,d0z)}}
function splash(x,y,z,n,r){for(const e of [...bots]){if(e.dead||e.born>0)continue;const d=Math.max(0,Math.hypot(e.x-x,e.y+(e.type==="drone"?0:e.K.h*.45)-y,e.z-z)-e.K.r);if(d<r)damage(e,n*(1-d/r*.6),false,x,y,z,(e.x-x)/(d+1),(e.z-z)/(d+1))}}

function movePlayer(dt){const c=Math.cos(P.yaw),s=Math.sin(P.yaw);let x=input.mx,z=input.mz;const l=Math.hypot(x,z);if(l>1){x/=l;z/=l}const sp=G.phase==="escape"?8.2:7.1,wx=(x*c+z*s)*sp,wz=(-x*s+z*c)*sp,g=P.ground?13:4;
 P.inv=Math.max(0,P.inv-dt);P.dash=Math.min(2,P.dash+dt/2.1);
 if(P.dashT>0){P.dashT-=dt;P.vx=P.dx*24;P.vz=P.dz*24;P.vy=Math.max(P.vy,0);if(P.dashT<=0){P.vx*=.35;P.vz*=.35}}else{P.vx+=(wx-P.vx)*Math.min(1,dt*g);P.vz+=(wz-P.vz)*Math.min(1,dt*g)}
 const was=P.ground,fy=P.vy;P.vy-=20*dt;P.x+=P.vx*dt;P.z+=P.vz*dt;pushOut(P,.42,P.y);P.y+=P.vy*dt;const f=standAt(P.x,P.z,Math.max(P.y,P.y-P.vy*dt),.26);
 if(P.y<=f&&P.vy<=0){P.y=f;P.vy=0;P.ground=true;P.air=0;if(!was&&fy<-4){P.dip=clamp(-fy*.012,.04,.16);sfx.land()}if(P.want>0){P.want=0;jump()}}else{P.ground=false;P.air+=dt}P.want=Math.max(0,(P.want||0)-dt);
 if(P.y<.4&&P.vy<=0)for(const p of pads)if(Math.hypot(P.x-p.x,P.z-p.z)<.95){P.vy=12.4;P.ground=false;P.air=9;sfx.pad();fx.ring(p.x,.15,p.z,.4,2,def.glow,.4)}
 const mv=Math.hypot(P.vx,P.vz);P.step=(P.step||0)+mv*dt*(P.ground?1:.2);
 P.calm+=dt;if(P.calm>(G.lv.id==="easy"?2.4:3.4)&&P.sh<50){if(!P.re){P.re=1}P.sh=Math.min(50,P.sh+dt*22)}else P.re=0;
 P.over=Math.max(0,P.over-dt);P.cool-=dt;P.swap=Math.max(0,P.swap-dt);if(P.hot){P.heat-=dt*62;if(P.heat<=0){P.heat=0;P.hot=0}}else if(P.cool<-.08)P.heat=Math.max(0,P.heat-dt*58)}

/* help for thumbs: the picture turns a little by itself towards a robot that is almost in the middle */
let target=null;
function helpAim(dt){target=null;aim(dir);camP.set(P.x,eye(),P.z);const m=reach(camP.x,camP.y,camP.z,dir.x,dir.y,dir.z),h=lineHit(camP.x,camP.y,camP.z,dir.x,dir.y,dir.z,m,G.lv.aim*(coarse?1.25:1.05));if(h)target=h.e;
 if(!coarse&&!window.__touchAim)return;let best=null,bs=.22;for(const e of bots){if(e.dead||e.born>0)continue;const p=e.K.hit[0],x=e.x-P.x,y=e.y+p[1]-eye(),z=e.z-P.z,d=Math.hypot(x,z);if(d>32)continue;const a=wrap(Math.atan2(-x,-z)-P.yaw),b=Math.atan2(y,d)-P.pitch,o=Math.hypot(a,b);if(o<bs&&sees(P.x,eye(),P.z,e.x,e.y+p[1],e.z)){bs=o;best=[a,b]}}
 if(best&&(input.look||input.fire||Math.hypot(input.mx,input.mz)>.2)){const k=(G.lv.aim-.75)*5.2*dt;P.yaw+=clamp(best[0],-.12,.12)*Math.min(1,k*2);P.pitch+=clamp(best[1],-.12,.12)*Math.min(1,k*1.6)}}

/* ================= waves ================= */
const GATES=[[0,-25],[25,0],[0,25],[-25,0]];
function fillWave(n){const lv=G.lv,w=WAVES[Math.min(n,WAVES.length-1)],q=[];["runner","gunner","drone","tank"].forEach((k,i)=>{const m=w[i]?Math.max(1,Math.round(w[i]*lv.n*(k==="tank"?.8:1))):0;for(let j=0;j<m;j++)q.push(k)});
 /* mixed up, but never tanks first */
 for(let i=q.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[q[i],q[j]]=[q[j],q[i]]}if(q[0]==="tank"&&q.length>1){q.push(q.shift())}return q}
function spawnNext(){const type=G.queue.shift(),g=GATES.map((p,i)=>({p,i,d:Math.hypot(p[0]-P.x,p[1]-P.z)})).filter(o=>o.d>9&&o.i!==G.lastGate).sort((a,b)=>a.d-b.d),o=g[Math.floor(Math.random()*g.length)]||{p:GATES[0],i:0};G.lastGate=o.i;const s=rnd(-2.6,2.6);addBot(type,o.p[0]?o.p[0]:s,o.p[1]?o.p[1]:s)}
function nextPhase(){const lv=G.lv;
 if(G.phase==="ready"){G.wave++;if(G.wave<=lv.waves){G.queue=fillWave(G.wave-1);G.phase="fight";G.left=G.queue.length;G.spawnT=0;music(2)}
  else{G.phase="boss";/* everybody meets the giant with full energy */P.hp=100;P.sh=50;for(const i of [1,2])P.ammo[i]=Math.max(P.ammo[i],GUNS[i].start);const far=GATES.map(p=>[p,Math.hypot(p[0]-P.x,p[1]-P.z)]).sort((a,b)=>b[1]-a[1])[0][0];boss=addBot("boss",far[0]*.8,far[1]*.8);boss.cd=2.2;G.queue=[];music(3);G.later.push({t:1.55,f(){sfx.stomp(1.4);sfx.boom(1.4,pan(boss?.x||0,boss?.z||0));if(boss){fx.ring(boss.x,.1,boss.z,1,12,"#ff2f6d",.7);fx.smoke(boss.x,.5,boss.z,20,2)}shake=1;sfx.roar()}})}}
}
function toReady(sec){G.phase="ready";G.tm=sec;G.cd=99;music(1)}
let portal=null;
function openGate(){const p=GATES.map(p=>[p,Math.hypot(p[0]-P.x,p[1]-P.z)]).sort((a,b)=>b[1]-a[1])[0][0];G.phase="escape";G.tm=G.lv.esc;G.cd=99;G.boomT=.5;big(t("esc"),1);music(3);sfx.alarm();
 makePortal();
 portal.position.set(p[0],0,p[1]);portal.rotation.y=p[0]?Math.PI/2:0;scene.add(portal)}
function makePortal(){if(!portal){portal=new THREE.Group();const m=o=>new THREE.MeshBasicMaterial({color:"#3dff9a",transparent:true,opacity:o,blending:THREE.AdditiveBlending,depthWrite:false,toneMapped:false,side:THREE.DoubleSide,fog:false});portal.add(new THREE.Mesh(new THREE.TorusGeometry(2,.14,10,48).translate(0,2,0),m(1)),new THREE.Mesh(new THREE.CircleGeometry(1.95,40).translate(0,2,0),m(.45)),new THREE.Mesh(new THREE.CylinderGeometry(1.6,1.6,60,20,1,true).translate(0,30,0),m(.22)))}}
function runWaves(dt){for(const o of G.later)o.t-=dt;const due=G.later.filter(o=>o.t<=0);G.later=G.later.filter(o=>o.t>0);for(const o of due)o.f();
 for(const w of G.waves){w.r+=w.v*dt;w.p=(w.p||0)-dt;if(w.p<=0){w.p=.02;for(let i=0;i<16;i++){const a=rnd(0,TAU);fx.emit(w.x+Math.sin(a)*w.r,.2,w.z+Math.cos(a)*w.r,Math.sin(a)*3,rnd(.5,3),Math.cos(a)*3,i%2?"#ff2f6d":"#ffb0c8",.42,.28)}}const d=Math.hypot(P.x-w.x,P.z-w.z);if(!w.done&&Math.abs(d-w.r)<.6){if(P.y<.55){w.done=true;if(P.inv<=0){hurt(20,w.x,w.z);P.vy=5}}else if(!w.ok){w.ok=true;G.score+=100;note(t("dodge"));sfx.dodge()}}}G.waves=G.waves.filter(w=>w.r<34);
 if(G.end)return;
 if(G.phase==="ready"){G.tm-=dt;const n=Math.ceil(G.tm);if(n<=3&&n>0&&n!==G.cd){G.cd=n;big(String(n));sfx.beep()}if(G.tm<=0){nextPhase();big(G.phase==="boss"?t("giant"):t("wave").replace("{n}",G.wave));sfx.go()}}
 else if(G.phase==="fight"){G.spawnT-=dt;if(G.queue.length&&bots.length<G.lv.alive&&G.spawnT<=0){spawnNext();G.spawnT=rnd(.35,.9)/G.lv.spd}G.left=G.queue.length+bots.length;
  if(!G.left){slow=.7;G.score+=250*G.wave;big(t("clear"));sfx.up();P.hp=Math.min(100,P.hp+(G.lv.id==="storm"?10:25));drop("ammo",clamp(P.x+3,-24,24),clamp(P.z,-24,24));toReady(4.6)}}
 else if(G.phase==="boss"){G.spawnT-=dt;if(G.queue.length&&G.spawnT<=0){spawnNext();G.spawnT=.8}G.ammoT=(G.ammoT||9)-dt;if(G.ammoT<=0){G.ammoT=G.lv.id==="storm"?14:10;drop(P.hp<60&&Math.random()<.75?"hp":"ammo",rnd(-12,12),rnd(-12,12))}}
 else if(G.phase==="won"){G.tm-=dt;if(G.tm<=0)openGate()}
 else if(G.phase==="escape"){G.tm-=dt;const n=Math.ceil(G.tm);if(n!==G.cd){G.cd=n;if(n<=5&&n>0)sfx.beep();if(n%2===0)sfx.alarm()}G.boomT-=dt;if(G.boomT<=0){G.boomT=rnd(.25,.6)*clamp(G.tm/G.lv.esc,.35,1);const a=rnd(0,TAU),r=rnd(5,14),x=clamp(P.x+Math.sin(a)*r,-26,26),z=clamp(P.z+Math.cos(a)*r,-26,26);fx.boom(x,topAt(x,z)+.5,z,rnd(1,2.2));sfx.boom(1,pan(x,z));shake=Math.max(shake,.45)}
  portal.children[1].rotation.z=clock*2;if(Math.random()<.6)fx.emit(portal.position.x+rnd(-2,2),rnd(0,4),portal.position.z+rnd(-2,2),0,2,0,"#3dff9a",.3,.6);
  const got=Math.hypot(P.x-portal.position.x,P.z-portal.position.z)<2.3;if(got||G.tm<=0){G.escaped=got;if(got)G.score+=1000+Math.round(G.tm)*100;G.end="win";G.tm=got?.5:1.2;big(got?t("out"):t("late"));got?sfx.power():sfx.boom(1.6);G.white=1;music(-1);if(!got)shake=1}}}

function stepShots(dt){const keep=[];for(const b of shots){b.l-=dt;const nx=b.x+b.vx*dt,ny=b.y+b.vy*dt,nz=b.z+b.vz*dt,cx=nx-P.x,cz=nz-P.z,cy=clamp(ny,P.y+.25,P.y+1.75)-ny,d=Math.hypot(cx,cy,cz),h=wallHit(b.x,b.y,b.z,nx,ny,nz);
  const gone=(p)=>{fx.sparks(nx,Math.max(.05,ny),nz,p?8:5,b.col,5,.1);if(b.splash){fx.boom(nx,Math.max(.2,ny),nz,.5,b.col);sfx.boom(.35,pan(nx,nz));if(!p&&d<b.splash+.4)hurt(b.dmg*.5,nx-b.vx,nz-b.vz)}};
  if(d<b.r+.36){if(P.inv>0){if(!b.near&&P.dashT>-.2){b.near=true;G.score+=50;P.emp=Math.min(100,P.emp+4);note(t("dodge"));sfx.dodge()}}else{hurt(b.dmg,P.x-b.vx,P.z-b.vz);gone(true);continue}}
  if(h<=1||ny<.03||Math.abs(nx)>HALF||Math.abs(nz)>HALF||b.l<=0){if(b.l>0)gone(false);continue}b.x=nx;b.y=ny;b.z=nz;keep.push(b)}shots=keep;
 const k2=[];for(const b of mine){b.l-=dt;const L=Math.hypot(b.vx,b.vy,b.vz),m=L*dt,dx=b.vx/L,dy=b.vy/L,dz=b.vz/L,h=lineHit(b.x,b.y,b.z,dx,dy,dz,m,1.15),w=wallHit(b.x,b.y,b.z,b.x+b.vx*dt,b.y+b.vy*dt,b.z+b.vz*dt),T=h?h.t/m:w<=1?w:2;fx.smoke(b.x,b.y,b.z,1,.22,"#b8bcc8");fx.emit(b.x,b.y,b.z,0,0,0,b.col,.5,.12);
  if(T<=1||b.y<.1||Math.abs(b.x)>HALF||Math.abs(b.z)>HALF||b.l<=0){const x=b.x+b.vx*dt*Math.min(1,T),y=Math.max(.3,b.y+b.vy*dt*Math.min(1,T)),z=b.z+b.vz*dt*Math.min(1,T);fx.boom(x,y,z,1.7,b.col);sfx.boom(1.2,pan(x,z));shake=Math.max(shake,.5);splash(x,y,z,GUNS[2].dmg*(P.over>0?1.15:1),4.6);G.mark=.12;continue}b.x+=b.vx*dt;b.y+=b.vy*dt;b.z+=b.vz*dt;k2.push(b)}mine=k2}

/* ================= one step of the game; no drawing here, so tests can run it quickly ================= */
let flowT=0;
function step(dt){G.t+=dt;G.comboT-=dt;if(G.comboT<=0)G.combo=0;
 runWaves(dt);if(!G.end||G.end==="win")movePlayer(dt);if(G.end){G.tm-=dt;if(G.tm<=0&&!G.done){G.done=true;finish()}}
 flowT-=dt;if(flowT<=0){flowT=.22;spread(grid.s,P.x,P.z);if(boss)spread(grid.b,P.x,P.z)}
 for(const e of [...bots])if(!e.dead)moveBot(e,dt);bots=bots.filter(e=>!e.dead);
 if(!G.end){helpAim(dt);const want=input.fire||(G.auto&&target&&G.phase!=="escape");if(want&&P.cool<=0&&P.swap<=.05&&!(P.gun===0&&P.hot))fire()}
 stepShots(dt);stepDrops(dt)}

/* ================= camera and hand ================= */
function viewStep(dt,raw){const cam=camera;
 if(mode==="menu"||mode==="load"){const a=clock*.07+2.2,tall=innerHeight>innerWidth;cam.position.set(Math.sin(a)*19,5.2,Math.cos(a)*19);cam.lookAt(0,tall?1.6:1.4,0);cam.fov=tall?74:52}
 else{const mv=clamp(Math.hypot(P.vx,P.vz)/7,0,1.4)*(P.ground?1:0),bob=calm?.25:1;P.dip=(P.dip||0)*Math.exp(-dt*9);P.rise=(P.rise||0)*Math.exp(-dt*11);shake=Math.max(0,shake-raw*2.2);const sh=shake*shake*(calm?.25:1),fall=G?.end==="lose"?clamp(1.9-G.tm,0,1):0;
  cam.position.set(P.x,eye()+Math.sin(P.step*2.1)*.035*mv*bob-P.dip-fall*1.1,P.z);cam.position.x+=rnd(-.12,.12)*sh;cam.position.y+=rnd(-.12,.12)*sh;
  const c=Math.cos(P.yaw),s=Math.sin(P.yaw),side=(P.vx*c-P.vz*s)/7;P.tilt=(P.tilt||0)+(-side*.022-(P.tilt||0))*Math.min(1,dt*8);
  cam.rotation.set(P.pitch+P.rise+rnd(-.022,.022)*sh,P.yaw+rnd(-.022,.022)*sh,P.tilt*bob+rnd(-.02,.02)*sh+fall*.5);const base=innerHeight>innerWidth?88:cam.aspect>1.9?64:72,f=base+(P.dashT>0?10:0)*(calm?.2:1)+(P.over>0?5:0)+(G?.phase==="escape"?5:0);cam.fov+=(f-cam.fov)*(1-Math.exp(-dt*10))}
 cam.updateProjectionMatrix()}
const swayV={x:0,y:0,py:0,pp:0};
function handStep(dt){for(let i=0;i<3;i++)if(gunM[i])gunM[i].visible=i===(P.swap>.14?P.last??P.gun:P.gun);if(P.swap<=.14)P.last=P.gun;const g=gunM[P.swap>.14?P.last:P.gun];if(!g)return;
 const mv=clamp(Math.hypot(P.vx,P.vz)/7,0,1)*(P.ground?1:.2),dy=wrap(P.yaw-swayV.py),dp=P.pitch-swayV.pp;swayV.py=P.yaw;swayV.pp=P.pitch;swayV.x+=(clamp(dy*1.4,-.06,.06)-swayV.x)*Math.min(1,dt*10);swayV.y+=(clamp(-dp*1.4,-.05,.05)-swayV.y)*Math.min(1,dt*10);
 P.kick*=Math.exp(-dt*(P.gun?7:16));const w=Math.sin(Math.min(1,P.swap/.28)*Math.PI),tall=innerHeight>innerWidth;
 g.scale.setScalar(tall?.72:.8);g.position.set((tall?.15:.27)+swayV.x+Math.sin(P.step*1.05)*.012*mv,-.225+swayV.y+Math.abs(Math.cos(P.step*1.05))*.012*mv-w*.25-(P.dip||0)*.4,-.66+P.kick*.07);g.rotation.set(P.kick*.12-w*.6+(P.hot?-.18:0),.1+swayV.x*1.2,(P.dashT>0?.12:0)-swayV.x);
 const gl=g.children[1].material,h=P.gun===0?P.heat/100:0;gl.color.setRGB(1+h*1.3+(P.over>0?.8:0),1-h*.65,1-h*.8+(P.over>0?.6:0));muzzle.intensity*=Math.exp(-dt*26)}
function setSkin(s){if(skinId===s.id)return;skinId=s.id;gunM.forEach(g=>{hand.remove(g);g.traverse(o=>{o.geometry?.dispose();o.material?.dispose()})});gunM=[0,1,2].map(i=>{const g=blaster(i,s);g.visible=false;hand.add(g);return g})}

/* ================= screen info ================= */
const rc=$("radar").getContext("2d");let hudT=0,beat=0;const set=(id,v)=>{const e=$(id);if(e.textContent!==v)e.textContent=v},wid=(id,v)=>{$(id).style.width=clamp(v,0,100).toFixed(1)+"%"};
function big(s,long){const b=$("big");b.textContent=s;b.style.fontSize=s.length>14?"clamp(26px,6vw,58px)":"";b.style.animationDuration=long?"3s":"";b.classList.remove("show");void b.offsetWidth;b.classList.add("show")}
function note(s,hot){const b=$("note");b.textContent=s;b.classList.toggle("hot",!!hot);b.classList.remove("show");void b.offsetWidth;b.classList.add("show")}
function hud(dt){G.flash=Math.max(0,(G.flash||0)-dt*2.6);G.mark=Math.max(0,(G.mark||0)-dt);G.muz=Math.max(0,(G.muz||0)-dt*14);
 const lowHp=P.hp<35&&!G.end;if(lowHp){beat-=dt;if(beat<=0){beat=.55+P.hp*.014;sfx.heart();vib(15)}}
 $("hurtv").style.opacity=Math.min(1,G.flash*(P.sh>0?.55:.95)+(lowHp?.4+.25*Math.sin(clock*7):0));$("hurtv").classList.toggle("blue",P.sh>0&&!lowHp);$("overv").style.opacity=P.over>0?.8:0;G.white=Math.max(0,(G.white||0)-dt*.9);if(G.pick){G.pick[1]-=dt;if(G.pick[1]<=0)G.pick=null}$("whitev").style.opacity=G.white?1-Math.abs(G.white-.5):G.pick?G.pick[1]*.7:0;$("whitev").style.background=G.pick&&!G.white?`radial-gradient(ellipse at center,#0000 45%,${G.pick[0]} 130%)`:"#fff";
 const x=$("cross");x.classList.toggle("on",!!target);x.classList.toggle("hit",G.mark>0);x.classList.toggle("crit",G.mark>0&&!!G.crit);x.style.setProperty("--g",(P.gun===1?17:7)+P.kick*9+Math.hypot(P.vx,P.vz)*.5+"px");x.style.setProperty("--h",P.gun===0?P.heat+"%":"0%");x.classList.toggle("hot",!!P.hot);
 G.dirs=G.dirs.filter(o=>(o.l-=dt*1.1)>0).slice(-5);const D=$("dirs");while(D.children.length<5)D.appendChild(document.createElement("i"));for(let i=0;i<5;i++){const o=G.dirs[i],e=D.children[i];e.style.opacity=o?o.l:0;if(o)e.style.transform=`rotate(${-(o.a-P.yaw)}rad)`}
 hudT-=dt;if(hudT>0)return;hudT=.05;wid("hp",P.hp);wid("sh",P.sh*2);$("hp").classList.toggle("low",P.hp<35);set("hpn",String(Math.ceil(P.hp)));set("lives","🔋".repeat(G.lives));
 const esc=G.phase==="escape";set("hwave",esc?"⏱ "+Math.max(0,G.tm).toFixed(1):G.phase==="boss"||G.phase==="won"?"TITAN-9":`${t("wv")} ${Math.max(1,G.phase==="ready"?Math.min(G.wave+1,G.lv.waves):G.wave)}/${G.lv.waves}`);$("hwave").classList.toggle("esc",esc);set("hleft",G.phase==="fight"?"🤖 "+G.left:"");set("hscore",G.score.toLocaleString(lang));const m=Math.min(5,1+Math.floor(G.combo/3));set("hcombo",G.combo>1?`${G.combo}× 🔥${m>1?"  ×"+m:""}`:"");$("hcombo").style.opacity=clamp(G.comboT/1.5,.25,1);
 $("bossbar").classList.toggle("hidden",!boss);if(boss)wid("bosshp",boss.hp/boss.max*100);
 GUNS.forEach((g,i)=>{const e=$("g"+i);e.classList.toggle("on",P.gun===i);e.classList.toggle("no",i>0&&!P.ammo[i]);set("a"+i,i?String(P.ammo[i]):"∞")});
 $("empf").style.height=P.emp+"%";$("bemp").classList.toggle("full",P.emp>=100);$("dashf").style.height=(P.dash>=2?100:(P.dash%1)*100)+"%";set("dashn",String(Math.floor(P.dash)));
 /* small map: the child is in the middle and looks up */
 const S=132,R=S/2,k=R/22;rc.clearRect(0,0,S,S);rc.save();rc.beginPath();rc.arc(R,R,R-2,0,7);rc.fillStyle="#0a1020b0";rc.fill();rc.clip();rc.translate(R,R);rc.rotate(P.yaw);rc.fillStyle="#ffffff2e";for(const b of boxes)rc.fillRect((b.x0-P.x)*k,(b.z0-P.z)*k,(b.x1-b.x0)*k,(b.z1-b.z0)*k);rc.strokeStyle="#ffffff50";rc.lineWidth=2;rc.strokeRect((-HALF-P.x)*k,(-HALF-P.z)*k,HALF*2*k,HALF*2*k);
 const dot=(x,z,r,c)=>{let a=(x-P.x)*k,b=(z-P.z)*k;const l=Math.hypot(a,b),L=R-6;if(l>L){a*=L/l;b*=L/l}rc.fillStyle=c;rc.beginPath();rc.arc(a,b,r,0,7);rc.fill()};for(const o of drops)dot(o.x,o.z,3.5,DCOL[o.k]);for(const e of bots)dot(e.x,e.z,e.type==="boss"?9:e.type==="tank"?6:4.5,e.at>.05?"#ffffff":"#ff4a4a");if(esc)dot(portal.position.x,portal.position.z,8,"#3dff9a");rc.restore();rc.fillStyle="#ffd34c";rc.beginPath();rc.moveTo(R,R-8);rc.lineTo(R+6,R+6);rc.lineTo(R-6,R+6);rc.fill()}

/* ================= loop ================= */
let last=0,fN=0,fT=0,fMax=0,slowSteps=0;
function resize(){renderer.setSize(innerWidth,innerHeight,false);camera.aspect=hcam.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();hcam.fov=innerHeight>innerWidth?62:50;hcam.updateProjectionMatrix();fx.mat.uniforms.pr.value=renderer.getPixelRatio()*innerHeight/900}
addEventListener("resize",resize);
let parade=[];
function world1(raw,quiet){const f=slow>0&&mode==="play"?.32:1;slow=Math.max(0,slow-raw);const dt=raw*f;clock+=dt;
 if(mode==="play"){for(let a=dt;a>1e-6&&mode==="play";a-=1/60)step(Math.min(a,1/60))}
 else if(mode==="menu")parade.forEach((e,i)=>{const a=clock*.16+i*TAU/parade.length;e.x=Math.sin(a)*4.6;e.z=Math.cos(a)*4.6;e.y=e.type==="drone"?1.9+Math.sin(clock*2)*.2:0;e.yaw=a+Math.PI/2;e.mv=.55;e.ph+=dt*4.4;e.at=Math.max(0,Math.sin(clock*1.5+i*2))*.6});
 if(quiet)return;for(const e of mode==="menu"?parade:bots)if(!e.dead)drawBot(e,dt);if(mode!=="menu"){fx.drawShots([...shots,...mine]);handStep(dt)}fx.step(dt,topAt,camera.position);world.update(clock,dt);viewStep(dt,raw);if(mode==="play")hud(raw)}
function draw(){renderer.clear();renderer.render(scene,camera);if((mode==="play"||mode==="pause")&&!(G?.end==="lose")){renderer.clearDepth();renderer.render(hand,hcam)}}
function frame(ts){if(!window.__botsHold)requestAnimationFrame(frame);const now=ts/1000,raw=now-(last||now),dt=Math.min(.05,raw);last=now;if(mode==="pause"||document.hidden)return;world1(dt);draw();
 if(mode==="play"&&G.t>2)pace(raw)}
/* slow device: smooth matters more than sharp, so lower the resolution, then the shadows.
   Judged every 100 frames or 2.5 seconds, without the slowest frame (one hiccup is not a slow device); a very slow device gets everything at once */
function pace(raw){fT+=raw;fN++;fMax=Math.max(fMax,raw);if(fN<100&&(fT<2.5||fN<4))return;
 const avg=(fT-fMax)/(fN-1);fN=fT=fMax=0;if(avg<=1/42||slowSteps>=3)return;
 slowSteps=avg>1/15?3:slowSteps+1;
 /* switching the lamp's castShadow off would rebuild every shader, so only the drawing of the shadows stops */
 if(slowSteps>=2){sun.shadow.intensity=0;sun.shadow.autoUpdate=false;LS("kc-bots-low","1")}
 renderer.setPixelRatio(slowSteps===3?.8:Math.min(ratio,1.15));resize()}

/* ================= touch, mouse and keys ================= */
/* left half: a stick appears under the thumb. right half and the fire button: slide to aim */
const LOOK=[.6,1,1.55];let stick=null;const eyes=new Map(),key={};
function turn(dx,dy,k){const s=k*LOOK[opt.look]*(target&&coarse?.62:1);P.yaw=wrap(P.yaw-dx*s);P.pitch=clamp(P.pitch-dy*s*.85,-1.35,1.35)}
function keysMove(){if(stick)return;input.mx=(key.r?1:0)-(key.l?1:0);input.mz=(key.d?1:0)-(key.u?1:0)}
const live=()=>mode==="play"&&!G.end;
function down(e){if(mode!=="play")return;e.preventDefault();wake();if(e.pointerType==="mouse"){if(document.pointerLockElement!==cv)grab();input.fire=e.button===0;if(e.button===2)blast();return}
 if(e.currentTarget===cv&&e.clientX<innerWidth*.45&&!stick){stick={id:e.pointerId,x:e.clientX,y:e.clientY};const s=$("stick");s.style.left=e.clientX+"px";s.style.top=e.clientY+"px";s.classList.add("on");$("knob").style.transform=""}else eyes.set(e.pointerId,{x:e.clientX,y:e.clientY});input.look=eyes.size>0;try{e.currentTarget.setPointerCapture(e.pointerId)}catch(_){}}
function move(e){if(stick?.id===e.pointerId){let x=e.clientX-stick.x,y=e.clientY-stick.y;const l=Math.hypot(x,y),R=52;if(l>R){/* the stick follows a thumb that slides away */stick.x+=x*(1-R/l)*.5;stick.y+=y*(1-R/l)*.5;x*=R/l;y*=R/l}const d=l<8?0:1;input.mx=x/R*d;input.mz=y/R*d;$("knob").style.transform=`translate(${x}px,${y}px)`;return}
 const o=eyes.get(e.pointerId);if(o){const k=2.9/Math.max(520,Math.min(innerWidth,1100));let dx=e.clientX-o.x,dy=e.clientY-o.y;/* quick swipes turn further */const q=1+Math.min(1.1,Math.hypot(dx,dy)/26);turn(dx,dy,k*q);o.x=e.clientX;o.y=e.clientY}}
function up(e){if(e.pointerType==="mouse"){input.fire=false;return}if(stick?.id===e.pointerId){stick=null;input.mx=input.mz=0;$("stick").classList.remove("on");keysMove()}if(eyes.delete(e.pointerId))input.look=eyes.size>0;if(e.currentTarget===$("bfire")){input.fire=false;$("bfire").classList.remove("on")}}
for(const el of [cv,$("bfire")]){el.addEventListener("pointerdown",e=>{down(e);if(el!==cv&&mode==="play"){input.fire=true;el.classList.add("on")}});el.addEventListener("pointermove",move);for(const n of ["pointerup","pointercancel","lostpointercapture"])el.addEventListener(n,up)}
for(const [id,f] of [["bjump",jump],["bdash",dash],["bemp",()=>blast()],["g0",()=>pickGun(0)],["g1",()=>pickGun(1)],["g2",()=>pickGun(2)]])$(id).addEventListener("pointerdown",e=>{e.preventDefault();e.stopPropagation();f()});
function grab(){if(coarse||!cv.requestPointerLock)return;try{const p=cv.requestPointerLock();p?.catch?.(()=>{})}catch(e){}}
let locked=false;document.addEventListener("pointerlockchange",()=>{const n=document.pointerLockElement===cv;if(locked&&!n&&live())pause();locked=n});
document.addEventListener("mousemove",e=>{if(mode==="play"&&document.pointerLockElement===cv)turn(clamp(e.movementX,-200,200),clamp(e.movementY,-200,200),.0021)});
addEventListener("wheel",e=>{if(mode==="play"&&!wheelT){wheelT=1;setTimeout(()=>wheelT=0,160);nextGun()}},{passive:true});let wheelT=0;
addEventListener("contextmenu",e=>e.preventDefault());document.addEventListener("touchmove",e=>{if(mode==="play")e.preventDefault()},{passive:false});
document.addEventListener("dblclick",e=>e.preventDefault());
const MOVE={KeyW:"u",ArrowUp:"u",KeyS:"d",ArrowDown:"d",KeyA:"l",ArrowLeft:"l",KeyD:"r",ArrowRight:"r"};
addEventListener("keydown",e=>{if(mode!=="play")return;const m=MOVE[e.code];if(m){key[m]=1;keysMove();e.preventDefault()}else if(e.repeat)return;else if(e.code==="Space"){jump();e.preventDefault()}else if(e.code.startsWith("Shift"))dash();else if(e.code==="KeyE")blast();else if(e.code==="KeyQ")nextGun();else if(/^Digit[123]$/.test(e.code))pickGun(+e.code[5]-1);else if(e.code==="Escape"||e.code==="KeyP")pause()});
addEventListener("keyup",e=>{const m=MOVE[e.code];if(m){key[m]=0;keysMove()}});
function letGo(){stick=null;eyes.clear();for(const k in key)key[k]=0;Object.assign(input,{mx:0,mz:0,fire:false,look:false});$("stick").classList.remove("on");$("bfire").classList.remove("on")}
addEventListener("blur",()=>{if(live())pause()});
document.addEventListener("visibilitychange",()=>{if(document.hidden){if(live())pause();music(-1)}else if(mode==="menu")music(0)});

/* ================= screens ================= */
function show(id){["menu","paused","over"].forEach(s=>$(s).classList.toggle("hidden",s!==id));const p=mode==="play";$("s-play").classList.toggle("hidden",!p&&mode!=="pause");$("touch").classList.toggle("hidden",!p||!coarse);$("pause").classList.toggle("hidden",!p);$("home").classList.toggle("hidden",p||mode==="pause");$("lang").classList.toggle("hidden",p);$("snd").classList.toggle("hidden",p)}
const thumbs={};
function makeThumbs(){const ts=new THREE.Scene();ts.environment=env.texture;const k=new THREE.DirectionalLight("#fff",3);k.position.set(-3,5,3);ts.add(k,new THREE.HemisphereLight("#fff","#99a",1.4));const W=300,H=170,tc=new THREE.PerspectiveCamera(17,W/H,.1,50),rt=new THREE.WebGLRenderTarget(W,H,{samples:4,colorSpace:THREE.SRGBColorSpace}),buf=new Uint8Array(W*H*4);tc.position.set(-1.5,.42,.3);tc.lookAt(0,-.03,-.14);const oc=new THREE.Color(),oa=renderer.getClearAlpha();renderer.getClearColor(oc);renderer.setClearColor(0,0);
 for(const s of SKINS){const g=blaster(0,s);ts.add(g);renderer.setRenderTarget(rt);renderer.clear();renderer.render(ts,tc);renderer.readRenderTargetPixels(rt,0,0,W,H,buf);ts.remove(g);g.traverse(o=>{o.geometry?.dispose();o.material?.dispose()});const c=document.createElement("canvas");c.width=W;c.height=H;const x=c.getContext("2d"),im=x.createImageData(W,H);for(let y=0;y<H;y++)im.data.set(buf.subarray((H-1-y)*W*4,(H-y)*W*4),y*W*4);x.putImageData(im,0,0);thumbs[s.id]=c.toDataURL()}
 renderer.setRenderTarget(null);renderer.setClearColor(oc,oa);rt.dispose()}
function words(){document.documentElement.lang=lang;$("lang").textContent=lang==="en"?"DE":"EN";document.querySelectorAll("[data-t]").forEach(e=>e.textContent=t(e.dataset.t))}
function chip(box,on,html,fn,cls=""){const b=document.createElement("button");b.type="button";b.className=(on?"on ":"")+cls;b.setAttribute("aria-pressed",on);b.innerHTML=html;b.onclick=fn;box.appendChild(b);return b}
/* aiming choices, on the menu and on the pause screen */
function settings(box,lv,again){box.innerHTML="";const row=(n,list,cur,f)=>{const d=document.createElement("div");d.className="set";d.innerHTML=`<span>${n}</span>`;const p=document.createElement("div");p.className="pick mini";p.setAttribute("role","group");p.setAttribute("aria-label",n);list.forEach((w,i)=>chip(p,i===cur,w,()=>{f(i);sfx.click();again()}));d.appendChild(p);box.appendChild(d)};
 row(t("auto"),t("autoN"),autoFire(lv)?1:0,i=>{opt.auto=String(i);LS("kc-bots-auto",opt.auto);if(G)G.auto=!!i});row(t("look"),t("lookN"),opt.look,i=>{opt.look=i;LS("kc-bots-look",String(i))})}
function menu(){mode="menu";running(false);music(AC0()?0:-1);letGo();if(document.pointerLockElement)document.exitPointerLock();const s=saved(),w=wallet();words();clearBots();clearDrops();shots=[];mine=[];boss=null;fx.clear();if(portal)scene.remove(portal);G=null;
 loadArena(s.arena);setSkin(s.skin);if(!parade.length)parade=["gunner","runner","tank","drone"].map((k,i)=>{const m=robot(k,{shadows:!low});return {type:k,K:KIND[k],m,x:0,y:0,z:0,yaw:0,ph:i,mv:0,at:0,hit:0,stun:0,born:0,hp:1,max:1,id:i/4,side:1,d:9}});parade.forEach(e=>scene.add(e.m.root));P.x=P.z=0;P.y=0;
 const M=limit(),f=flownToday(w.r),rest=M>0&&f>=M,b=bonusLeft(w.r);
 $("tix").textContent=w.tickets;$("bolts").textContent=s.bolts;$("play").textContent=t("play");$("play").disabled=!canFly(w);
 $("earn").innerHTML=(canFly(w)?t("earn"):rest?`<b>${t("rest")}</b>`:t("none"))+(M>0?`<div style="font-weight:800">${t("today").replace("{n}",Math.min(f,M)).replace("{m}",M)}</div>`:"")+(b?`<div style="font-weight:800">🎁 ${t("bonus")(b)}</div>`:"");$("how").textContent=coarse?t("touch"):t("keys");
 const el=document.activeElement?.closest?.("#menu .pick"),keep=el?.id?[el.id,[...el.children].indexOf(document.activeElement)]:null;for(const id of ["levels","arenas","skins"])$(id).innerHTML="";
 for(const l of LEVELS)chip($("levels"),l===s.level,`<i>${l.icon}</i>${t("lv")[l.id][0]}`,()=>{store({level:l.id});sfx.click();menu()});$("lnote").textContent=t("lv")[s.level.id][1];
 for(const a of ARENAS)chip($("arenas"),a===s.arena,`<i>${a.icon}</i>${a[lang]}${s.best[a.id+"-"+s.level.id+"-w"]?" 🏆":""}`,()=>{store({arena:a.id});sfx.click();menu()});const best=s.best[s.arena.id+"-"+s.level.id];$("anote").textContent=best?`🏆 ${t("best")}: ${best.toLocaleString(lang)}`:"";
 for(const k of SKINS){const lock=s.bolts<k.need;chip($("skins"),k===s.skin,`<img alt="" src="${thumbs[k.id]||""}">${lock?"🔒 "+t("need").replace("{n}",k.need):k[lang]}`,()=>{if(lock){sfx.no();return}store({skin:k.id});sfx.pick();menu()},lock?"lock":"")}
 settings($("setm"),s.level,menu);if(keep)$(keep[0]).children[keep[1]]?.focus({preventScroll:true});show("menu")}
let woke=false;const AC0=()=>woke;
document.addEventListener("pointerdown",()=>{if(!woke){woke=true;wake();if(mode==="menu")music(0)}},{capture:true});
/* draws one of everything that turns up later (every robot, pick-ups, rings, the gate), far too small to see, so that its shaders are ready
   before the fight; on a tablet each new shader stops the picture for a moment */
let warm=null;
function warmUp(){makePortal();if(!warm){warm=new THREE.Group();for(const k in KIND)warm.add(robot(k,{shadows:!low}).root);for(const k in dropG)warm.add(dropG[k].clone());warm.scale.setScalar(1e-4)}
 fx.ring(P.x,.1,P.z,.01,.01,"#000000",.01);fx.mark(P.x,P.z,.01,.01);fx.tracer({x:P.x,y:.1,z:P.z},{x:P.x,y:.11,z:P.z},"#000000",1e-4,.01);fx.emit(P.x,1,P.z,0,0,0,"#000000",1e-4,.01);fx.step(0,topAt);const at=portal.scale.clone();portal.scale.setScalar(1e-4);viewStep(0,0);warm.position.copy(camera.position).add(camera.getWorldDirection(v1));portal.position.copy(warm.position);gunM.forEach(g=>g.visible=true);
 scene.add(warm,portal);draw();scene.remove(warm,portal);portal.scale.copy(at)}
function begin(s){parade.forEach(e=>scene.remove(e.m.root));clearBots();clearDrops();fx.clear();if(portal)scene.remove(portal);loadArena(s.arena);setSkin(s.skin);shots=[];mine=[];boss=null;shake=slow=0;
 Object.assign(P,{x:0,z:6,y:0,vx:0,vz:0,vy:0,yaw:0,pitch:0,hp:100,sh:50,calm:9,inv:0,dash:2,dashT:0,ground:true,air:0,gun:0,last:0,swap:0,cool:0,heat:0,hot:0,over:0,emp:40,kick:0,rise:0,dip:0,step:0,tilt:0,ammo:[0,GUNS[1].start,GUNS[2].start]});swayV.py=swayV.pp=0;
 G={lv:s.level,arena:s.arena.id,auto:autoFire(s.level),t:0,wave:0,phase:"ready",tm:3.7,cd:99,queue:[],later:[],waves:[],dirs:[],left:0,spawnT:0,lives:s.level.lives,score:0,kills:0,combo:0,comboT:0,bestCombo:0,shots:0,hits:0,took:0,end:null};flowT=0;fN=fT=fMax=0;letGo();mode="play";running(true);warmUp()}
function start(){if(!fly()){menu();return}wake();begin(saved());music(1);show(null);grab();note(t("tip")[Math.floor(Math.random()*6)]);$("note").classList.add("tip");setTimeout(()=>$("note").classList.remove("tip"),3400)}
function pause(){if(!live())return;mode="pause";running(false);letGo();music(-1);pauseSet();show("paused");if(document.pointerLockElement)document.exitPointerLock()}
function pauseSet(){settings($("setp"),G.lv,pauseSet)}
function resume(){mode="play";running(true);last=0;music(G.phase==="fight"?2:G.phase==="ready"?1:3);show(null);grab()}
function finish(){running(false);const s=saved(),lv=G.lv,won=G.end==="win",id=G.arena+"-"+lv.id,rec=G.score>(s.best[id]||0),gain=Math.max(1,Math.round((G.kills*.35+G.wave*2+(won?12:0)+(G.escaped?6:0))*lv.bolts)),total=s.bolts+gain,best={...s.best};if(rec)best[id]=G.score;if(won)best[id+"-w"]=1;store({bolts:total,best});
 const fresh=SKINS.filter(k=>k.need>s.bolts&&k.need<=total);letGo();music(-1);mode="over";if(document.pointerLockElement)document.exitPointerLock();won?sfx.win():sfx.lose();for(const i of ["hurtv","overv","whitev"])$(i).style.opacity=0;
 $("otitle").textContent=won?t("win"):t("lose");$("oplace").textContent=(won?"🏆 ":"")+G.score.toLocaleString(lang);$("onew").innerHTML=(rec&&s.best[id]?`<span class="new">⭐ ${t("record")}</span>`:"")+fresh.map(k=>`<span class="new">✨ ${t("newskin").replace("{n}",k[lang])}</span>`).join("");
 const m=Math.floor(G.t/60),sec=String(Math.floor(G.t%60)).padStart(2,"0");$("ostats").innerHTML=`<span>🤖 ${t("kills")}: ${G.kills}</span><span>🔥 ${t("comb")}: ${G.bestCombo}</span><span>🌊 ${t("wv")}: ${Math.min(G.wave,lv.waves)}/${lv.waves}</span><span>⏱ ${m}:${sec}</span><span>🔩 +${gain} (${total})</span><span>🎟 ${wallet().tickets}</span>`;
 $("otip").textContent=won?"":"💡 "+t("tip")[Math.floor(Math.random()*6)];$("again").textContent=t("again");$("again").disabled=!canFly(wallet());show("over")}
$("play").onclick=$("again").onclick=start;$("tomenu").onclick=menu;$("quit").onclick=menu;$("resume").onclick=resume;$("pause").onclick=pause;
const sndIcon=()=>$("snd").textContent=isMuted()?"🔇":"🔊";$("snd").onclick=()=>{setMuted(!isMuted());sndIcon()};sndIcon();
$("lang").onclick=()=>{lang=lang==="en"?"de":"en";LS("kc-reward-lang",lang);if(mode==="menu")menu();else words()};
resize();
FAM.ready().then(()=>{const i=FAM.me();KCReward.setMe(i);if(i===null){location.replace("index.html");return}if(FAM.gameGuard())return;FAM.track(i);
 FAM.watchRules(()=>{if(mode==="menu")FAM.gameGuard()||menu();else if(mode==="over")$("again").disabled=!canFly(wallet())});
 loadArena(saved().arena);makeThumbs();menu();$("loading").remove();requestAnimationFrame(frame)});
addEventListener("pagehide",()=>running(false));
/* the graphics chip gave up in a fight: without this the picture stays frozen for good */
cv.addEventListener("webglcontextlost",()=>{if(mode==="play"){LS("kc-bots-low","1");running(false);location.reload()}});
addEventListener("pageshow",e=>{if(e.persisted&&mode==="menu")menu()});
/* for the tests */
window.__bots={P,input,LEVELS,ARENAS,boxes:()=>boxes,grid:()=>grid,get mode(){return mode},get G(){return G},get bots(){return bots},get shots(){return shots},get boss(){return boss},get portal(){return portal},get target(){return target},world1,draw,begin,start,dash,jump,blast,pickGun,sees,spread,addBot,loadArena,info:renderer.info,pace,get slowSteps(){return slowSteps},show,camera,hurt};
