/* Goal Stars: controls, camera, replays, menus, cup and saving. The rules are in football-sim.js, teams in football-teams.js,
   stadium and players in football-art.js, sounds in football-sound.js. */
import * as THREE from "./vendor/three-0.187.0.min.js";
import {LEVELS,HL,HW,SPOT,makeMatch,step,kickoff,secondHalf,stop} from "./football-sim.js?v=1798630000";
import {TEAMS,team,kits,flag} from "./football-teams.js?v=1798630000";
import {BALLS,PARTIES,PLACES,NF,makeStadium,makeCast,makeMarks,ballPicture} from "./football-art.js?v=1798630000";
import {sfx,murmur,chants,wake,isMuted,setMuted} from "./football-sound.js?v=1798630000";
if(window.NO3D)throw new Error("no WebGL 2");
const $=i=>document.getElementById(i),clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const {saveKid,readKid,limit,flownToday,canFly,fly,bonusLeft,wallet}=KCReward;

/* ================= words ================= */
const UI={en:{hmode:"What do you want to play?",friendly:"Match",cupm:"Cup",hlevel:"How hard?",hteam:"Your team",hopp:"Against",dice:"🎲 Surprise me",hlen:"How long?",min:"{n} min",hplace:"Stadium",hball:"Ball",hparty:"When you score",
  play:"Kick off! (1 🎟)",again:"Play again (1 🎟)",next:"Next match (1 🎟)",menu:"Menu",paused:"Paused",resume:"Keep playing",quit:"Stop",half:"Half-time",second:"Second half",
  lv:{easy:["Easy","A relaxed game. Your shots find the goal."],normal:["Medium","The other team wants to win too!"],hard:["Hard","Fast players, slide tackles and offside."],legend:["Legend","Only for real football stars!"],pro:["Pro","The hardest of all: super-fast stars, a lightning-fast keeper and no help. They play even harder while they are not ahead. Almost nobody wins here!"]},
  shoot:"Shoot",pass:"Pass",lob:"High",trick:"Trick",slide:"Slide",sw:"Switch",press:"Help",
  goal:"GOAL!",own:"Own goal",replay:"REPLAY · tap to skip",kick:"Kick-off!",corner:"Corner!",throw:"Throw-in",free:"Free kick!",goalkick:"Goal kick",pen:"PENALTY!",offside:"Offside!",foul:"Foul!",post:"Off the post!",save:"What a save!",mysave:"Saved!",trickok:"Nice trick!",
  penHint:"Aim with the stick, then hold and let go of Shoot",gkHint:"Move the stick left or right to dive!",cornerHint:"Press High for a cross",throwHint:"Aim with the stick, then Pass",freeHint:"Pass, or hold Shoot",holdHint:"Your keeper has it: Pass or High",
  shootout:"Penalty shootout!",in:"Goal!",no:"Missed!",yourturn:"Your turn!",
  win:"You won!",draw:"A draw!",lose:"Good game!",stopped:"Match stopped",champ:"You won the cup!",through:"You are through!",outc:"Out of the cup. Next time!",shots:"Shots",on:"On target",pos:"Ball",corners:"Corners",newball:"New ball: {n}!",newparty:"New goal party: {n}!",you:"You",
  rounds:["Quarter-final","Semi-final","Final"],newcup:"Start a new cup",cupinfo:"Win three matches in a row. A draw goes to penalties!",cupleft:"Cup with {n}",cups:"Cups won",
  help:"Left thumb runs (push far to sprint). <b>Pass</b> goes where you point, <b>High</b> is a long ball or cross, hold <b>Shoot</b> for power. Without the ball: <b>Slide</b>, <b>Switch</b> player, or hold <b>Help</b> so a team-mate goes too.",
  keys:"Keyboard: arrows to run, Shift to sprint, J pass, K or space shoot, L high ball, I trick.",
  earn:"Win tickets: every ★ in <a href='math.html'>Dino Math</a> and every round of <a href='deutsch.html'>Pop Star Deutsch</a> gives you 1 🎟.",
  none:"No tickets left. Play a round of <a href='math.html'>Dino Math</a> or <a href='deutsch.html'>Pop Star Deutsch</a> to win more!",
  today:"Games today: {n} of {m}",rest:"That was the last game for today. The players need a rest! Come back tomorrow.",bonus:n=>n===1?"1 bonus game":n+" bonus games"},
 de:{hmode:"Was möchtest du spielen?",friendly:"Spiel",cupm:"Pokal",hlevel:"Wie schwer?",hteam:"Dein Team",hopp:"Gegen",dice:"🎲 Überrasch mich",hlen:"Wie lange?",min:"{n} Min.",hplace:"Stadion",hball:"Ball",hparty:"Wenn du triffst",
  play:"Anpfiff! (1 🎟)",again:"Nochmal (1 🎟)",next:"Nächstes Spiel (1 🎟)",menu:"Menü",paused:"Pause",resume:"Weiterspielen",quit:"Aufhören",half:"Halbzeit",second:"Zweite Halbzeit",
  lv:{easy:["Leicht","Ein ruhiges Spiel. Deine Schüsse gehen aufs Tor."],normal:["Mittel","Der Gegner will auch gewinnen!"],hard:["Schwer","Schnelle Spieler, Grätschen und Abseits."],legend:["Legende","Nur für echte Fußballstars!"],pro:["Profi","Das Schwerste überhaupt: superschnelle Stars, ein blitzschneller Torwart und keine Hilfe. Solange sie nicht führen, spielen sie noch stärker. Hier gewinnt fast niemand!"]},
  shoot:"Schuss",pass:"Pass",lob:"Hoch",trick:"Trick",slide:"Grätsche",sw:"Wechsel",press:"Hilfe",
  goal:"TOR!",own:"Eigentor",replay:"WIEDERHOLUNG · tippen = weiter",kick:"Anstoß!",corner:"Ecke!",throw:"Einwurf",free:"Freistoß!",goalkick:"Abstoß",pen:"ELFMETER!",offside:"Abseits!",foul:"Foul!",post:"An den Pfosten!",save:"Was für eine Parade!",mysave:"Gehalten!",trickok:"Toller Trick!",
  penHint:"Ziele mit dem Stick, dann Schuss halten und loslassen",gkHint:"Stick nach links oder rechts: dein Torwart springt!",cornerHint:"Drück Hoch für eine Flanke",throwHint:"Ziele mit dem Stick, dann Pass",freeHint:"Pass, oder Schuss halten",holdHint:"Dein Torwart hat ihn: Pass oder Hoch",
  shootout:"Elfmeterschießen!",in:"Drin!",no:"Daneben!",yourturn:"Du bist dran!",
  win:"Gewonnen!",draw:"Unentschieden!",lose:"Gut gespielt!",stopped:"Spiel beendet",champ:"Du hast den Pokal!",through:"Du bist weiter!",outc:"Ausgeschieden. Nächstes Mal!",shots:"Schüsse",on:"Aufs Tor",pos:"Ballbesitz",corners:"Ecken",newball:"Neuer Ball: {n}!",newparty:"Neuer Torjubel: {n}!",you:"Du",
  rounds:["Viertelfinale","Halbfinale","Finale"],newcup:"Neuen Pokal starten",cupinfo:"Gewinne drei Spiele hintereinander. Bei Unentschieden gibt es Elfmeter!",cupleft:"Pokal mit {n}",cups:"Pokale",
  help:"Linker Daumen läuft (weit drücken = sprinten). <b>Pass</b> geht dahin, wo du hinzeigst, <b>Hoch</b> ist ein weiter Ball oder eine Flanke, <b>Schuss</b> halten für mehr Kraft. Ohne Ball: <b>Grätsche</b>, Spieler-<b>Wechsel</b>, oder <b>Hilfe</b> halten, dann kommt ein Mitspieler dazu.",
  keys:"Tastatur: Pfeile laufen, Shift sprinten, J Pass, K oder Leertaste Schuss, L hoher Ball, I Trick.",
  earn:"Tickets gewinnen: jeder ★ in <a href='math.html'>Dino-Mathe</a> und jede Runde <a href='deutsch.html'>Pop Star Deutsch</a> gibt 1 🎟.",
  none:"Keine Tickets mehr. Spiel eine Runde <a href='math.html'>Dino-Mathe</a> oder <a href='deutsch.html'>Pop Star Deutsch</a>, um neue zu gewinnen!",
  today:"Spiele heute: {n} von {m}",rest:"Das war das letzte Spiel für heute. Die Spieler müssen sich ausruhen! Komm morgen wieder.",bonus:n=>n===1?"1 Bonusspiel":n+" Bonusspiele"}};
const LS=(k,v)=>{try{if(v===undefined)return localStorage.getItem(k);localStorage.setItem(k,v)}catch(e){return null}};
const esc=s=>String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
let lang=LS("kc-reward-lang")==="de"?"de":"en";const t=(k,n)=>{const s=UI[lang][k];return n===undefined?s:s.replace("{n}",n)};

/* ================= the child's saved club ================= */
const kid=()=>FAM.get().kids[FAM.me()]||{};
const LENS=[[4,.7,"⚡"],[6,1,"⏱"],[10,1.5,"🏟️"]];
function saved(){const r=readKid().mk?.reward?.foot||{},coins=Number(r.coins)||0,pick=(L,id,d=0)=>L.find(x=>x.id===id)||L[d],open=(L,id)=>L.find(x=>x.id===id&&coins>=x.need)||L[0];
 const cup=r.cup&&Array.isArray(r.cup.alive)&&r.cup.alive.every(id=>TEAMS.some(x=>x.id===id))&&LEVELS.some(l=>l.id===r.cup.lv)?r.cup:null;
 return {coins,games:Number(r.games)||0,goals:Number(r.goals)||0,wins:r.wins||{},cups:r.cups||{},mode:r.mode==="cup"?"cup":"friendly",level:LEVELS.find(l=>l.id===r.level)||LEVELS[(kid().age||9)>10?1:0],team:pick(TEAMS,r.team),opp:TEAMS.find(x=>x.id===r.opp)||null,len:LENS.find(l=>l[0]===r.len)||LENS[1],place:pick(PLACES,r.place),ball:open(BALLS,r.ball),party:open(PARTIES,r.party),cup}}
const store=o=>saveKid(k=>{const w=k.reward||{};k.reward={...w,foot:{...(w.foot||{}),...o}}});
/* alive[0] is always the child's team; it plays alive[1], the others play each other */
function newCup(s){const o=TEAMS.filter(x=>x!==s.team).map(x=>[x.id,Math.random()]).sort((a,b)=>a[1]-b[1]).slice(0,7).map(x=>x[0]);return {team:s.team.id,lv:s.level.id,r:0,alive:[s.team.id,...o],log:[],end:null}}

/* ================= renderer ================= */
const cv=$("gl"),renderer=new THREE.WebGLRenderer({canvas:cv,antialias:true,stencil:true,powerPreference:"high-performance"});renderer.toneMapping=THREE.NeutralToneMapping;
/* RUN is set while a match is on. Still there when the page opens = the last one froze or crashed, so use the light version from now on */
const RUN="kc-foot-run",running=on=>{try{on?localStorage.setItem(RUN,"1"):localStorage.removeItem(RUN)}catch(e){}};
if(LS(RUN)==="1"){LS("kc-foot-low","1");running(false)}
const touchOnly=matchMedia("(hover:none) and (pointer:coarse)").matches,low=LS("kc-foot-low")==="1";
let ratio=low?1:Math.min(devicePixelRatio||1,touchOnly?1.4:1.75);renderer.setPixelRatio(ratio);
const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(40,1,.5,400),sun=new THREE.DirectionalLight("#fff",2),hemi=new THREE.HemisphereLight("#fff","#686",1);scene.add(sun,sun.target,hemi);
let sky=null,ground=null,cast=null,marks=null,shownPlace=null,shownBall=null,shownKit="";
function setPlace(p){if(shownPlace===p)return;shownPlace=p;sky?.dispose();const c=document.createElement("canvas");c.width=4;c.height=128;const x=c.getContext("2d"),g=x.createLinearGradient(0,0,0,128);g.addColorStop(0,p.sky[0]);g.addColorStop(1,p.sky[1]);x.fillStyle=g;x.fillRect(0,0,4,128);sky=new THREE.CanvasTexture(c);sky.colorSpace=THREE.SRGBColorSpace;scene.background=sky;
 sun.color.set(p.sun);sun.intensity=p.si;sun.position.set(...p.dir).multiplyScalar(60);hemi.color.set(p.hemi[0]);hemi.groundColor.set(p.hemi[1]);hemi.intensity=p.hemi[2];renderer.toneMappingExposure=p.exp;ground.look(p);cast.sunFrom(p.dir)}
const NUMS=[1,3,4,5,2,8,6,7,11,10,9];
function dress(a,b){const K=kits(a,b),k=a.id+b.id;if(k!==shownKit){shownKit=k;cast.dress(K,[a.id,b.id],NUMS);ground.fans(K[0],K[1])}return K}

/* ================= state ================= */
let mode="load",W=null,S=null,M=null,last=0,time=0,acc=0,hudT=0,heat=0,view="tv",replay=null,cutT=0,bar=0;
/* the last seconds, to show a goal again */
const RN=150,RF=22*NF+3,rec=new Float32Array(RN*RF);let ri=0,rn=0,rt=0;
function record(dt){if((rt-=dt)>0)return;rt=1/30;const o=ri*RF;rec.set(cast.F,o);rec[o+RF-3]=W.ball.x;rec[o+RF-2]=W.ball.y;rec[o+RF-1]=W.ball.z;ri=(ri+1)%RN;rn=Math.min(RN,rn+1)}
function big(s,small){const b=$("big");b.textContent=s;if(small){const e=document.createElement("small");e.textContent=small;b.appendChild(e)}b.classList.remove("show");void b.offsetWidth;b.classList.add("show")}

/* ================= camera =================
   tv = from the side, up = from behind (phones held upright), pen = behind the penalty taker. right/fwd turn the stick into a direction on the pitch */
const cp=new THREE.Vector3(0,20,40),cl=new THREE.Vector3(),wp=new THREE.Vector3(),wl=new THREE.Vector3();let fov=40,snap=true,right=[1,0],fwd=[0,-1],shakeC=0;
function cameraStep(dt){const tall=innerWidth<innerHeight,b=W.ball,pen=W.phase==="so"||W.phase==="set"&&W.set.kind==="pen"||W.shot?.pen;let f=40,k=3.2,nv=tall?"up":"tv";
 if(mode==="menu"){const a=time*.07;wp.set(Math.sin(a)*34,13+Math.sin(time*.11)*4,Math.cos(a)*30+4);wl.set(0,2,0);f=48;nv="menu"}
 else if(pen){const s=W.phase==="so"?1:Math.sign(b.x)||1;nv="pen"+s;wp.set(s*(HL-SPOT-(tall?11:7.5)),tall?4.4:3,-s*1.1);wl.set(s*HL,tall?1.6:1.1,0);f=tall?50:40}
 else if(W.phase==="goal"&&W.gt>.9){const p=W.scorer;nv="goal";wp.set(p.x+(p.x>0?-7:7),3.2,p.z+(p.z>=0?-1:1)*8);wl.set(p.x,1.4,p.z);f=tall?52:38;k=4}
 else if(tall){wp.set(clamp(b.x,-HL,HL-8)-21,18,b.z*.93);wl.set(clamp(b.x,-HL+4,HL-4)+1,0,b.z*.96);f=56}
 else{/* near the buttons the picture moves on, so that the ball is not under a thumb */const near=clamp(b.z/HW,0,1),x=clamp(b.x+(W.own?W.own.vx*.35:0),-HL+13,HL-13+near*11),z=clamp(b.z,-HW,HW)*(.62+near*.09),wide=clamp(camera.aspect,1.2,2.2);wp.set(x*.97,20.5-wide*1.6,z+35-wide*2.6);wl.set(x,0,z-1.2);f=42-(wide-1.33)*5}
 if(nv!==view){if(nv!=="goal"&&view!=="goal"||nv==="menu")snap=true;if(view==="goal")snap=true;view=nv;shield()}
 const q=snap?1:1-Math.exp(-dt*k);cp.lerp(wp,q);cl.lerp(wl,snap?1:1-Math.exp(-dt*(k+1.5)));fov+=(f-fov)*q;snap=false;camera.position.copy(cp);if(shakeC>0){shakeC-=dt;camera.position.y+=Math.sin(time*60)*shakeC*.25}camera.fov=fov;camera.lookAt(cl);camera.updateProjectionMatrix();
 if(nv==="tv"||nv==="goal"&&!tall){right=[1,0];fwd=[0,-1]}else if(nv==="pen-1"){right=[0,-1];fwd=[-1,0]}else{right=[0,1];fwd=[1,0]}}
/* the direction means something else after a change of camera: take the thumb's middle again */
function shield(){hold.ox=hold.x;hold.oy=hold.y}
function replayCam(R){const s=R.s,b=R.b,tall=innerWidth<innerHeight;if(R.cam===0)wp.set(s*(HL+5.5),4.2,b.z*.3+R.side*5);else wp.set(s*(HL-9),2.2,R.side*-15);wl.set(b.x*.75+s*HL*.25,Math.min(3,b.y*.6+.7),b.z*.8);if(snap){cp.copy(wp);cl.copy(wl);snap=false}cp.lerp(wp,.06);cl.lerp(wl,.16);camera.position.copy(cp);camera.fov=tall?66:44;camera.lookAt(cl);camera.updateProjectionMatrix()}

/* ================= controls ================= */
const input={x:0,z:0,sprint:false,pass:false,shoot:false,lob:false,trick:false},key={},hold={id:null,x:0,y:0,ox:0,oy:0},B=["shoot","pass","lob","trick"],down={shoot:new Set(),pass:new Set(),lob:new Set(),trick:new Set()},tap={};
const STICK=56;
function steer(){let sx=0,sy=0,run=false;const st=$("stick");
 if(hold.id!==null){let dx=hold.x-hold.ox,dy=hold.y-hold.oy,d=Math.hypot(dx,dy);if(d>STICK){hold.ox=hold.x-dx/d*STICK;hold.oy=hold.y-dy/d*STICK;dx=hold.x-hold.ox;dy=hold.y-hold.oy;d=STICK}if(d>8){sx=dx/STICK;sy=-dy/STICK}run=d>STICK*.86;
  st.classList.remove("hidden");st.classList.toggle("run",run);st.style.left=hold.ox+"px";st.style.top=hold.oy+"px";st.firstElementChild.style.transform=`translate(${dx}px,${dy}px)`}
 else{st.classList.add("hidden");sx=(key.r?1:0)-(key.l?1:0);sy=(key.u?1:0)-(key.d?1:0);const l=Math.hypot(sx,sy);if(l>1){sx/=l;sy/=l}run=!!key.run}
 input.x=right[0]*sx+fwd[0]*sy;input.z=right[1]*sx+fwd[1]*sy;input.sprint=run;
 /* a very short tap must not fall between two steps */
 for(const k of B){input[k]=down[k].size>0||!!key[k]||!!tap[k];$("b-"+k).classList.toggle("on",down[k].size>0||!!key[k])}}
cv.addEventListener("pointerdown",e=>{if(mode!=="play")return;e.preventDefault();wake();if(hold.id===null){hold.id=e.pointerId;hold.x=hold.ox=e.clientX;hold.y=hold.oy=e.clientY;try{cv.setPointerCapture(e.pointerId)}catch(_){}}});
cv.addEventListener("pointermove",e=>{if(e.pointerId===hold.id){hold.x=e.clientX;hold.y=e.clientY}});
for(const n of ["pointerup","pointercancel","lostpointercapture"])cv.addEventListener(n,e=>{if(e.pointerId===hold.id)hold.id=null});
for(const k of B){const el=$("b-"+k);el.addEventListener("pointerdown",e=>{e.preventDefault();if(mode!=="play")return;wake();down[k].add(e.pointerId);tap[k]=1;try{el.setPointerCapture(e.pointerId)}catch(_){}});for(const n of ["pointerup","pointercancel","lostpointercapture"])el.addEventListener(n,e=>down[k].delete(e.pointerId))}
addEventListener("contextmenu",e=>e.preventDefault());
/* iPad: no zoom or scroll while playing */
document.addEventListener("touchmove",e=>{if(mode==="play")e.preventDefault()},{passive:false});
const KEY={ArrowLeft:"l",KeyA:"l",ArrowRight:"r",KeyD:"r",ArrowUp:"u",KeyW:"u",ArrowDown:"d",KeyS:"d",ShiftLeft:"run",ShiftRight:"run",KeyJ:"pass",KeyK:"shoot",Space:"shoot",KeyL:"lob",KeyI:"trick"};
addEventListener("keydown",e=>{if(mode==="replay"&&(e.code==="Space"||e.code==="Enter")){e.preventDefault();endReplay();return}if(mode!=="play")return;const k=KEY[e.code];if(k){if(!e.repeat){key[k]=1;if(B.includes(k))tap[k]=1}e.preventDefault()}else if(e.code==="Escape"||e.code==="KeyP")pause()});
addEventListener("keyup",e=>{if(KEY[e.code])key[KEY[e.code]]=0});
function letGo(){for(const k in key)key[k]=0;for(const k of B){down[k].clear();tap[k]=0}hold.id=null;$("stick").classList.add("hidden")}
document.addEventListener("visibilitychange",()=>{if(document.hidden){if(mode==="play")pause();else if(mode==="replay"){endReplay();pause()}murmur(false)}});

/* ================= what happens ================= */
const me0=p=>p.team===0;let hintT=0;
function hint(s,sec=4){const h=$("hint");h.classList.toggle("hidden",!s);if(s){h.textContent=s;hintT=sec}}
function events(){const E=W.ev.splice(0);for(const e of E){
  if(e.k==="kick")sfx.kick(e.v);else if(e.k==="trap")sfx.trap();else if(e.k==="bounce")sfx.bounce(e.v);else if(e.k==="tackle")sfx.tackle();else if(e.k==="slide")sfx.slide();
  else if(e.k==="shot")heat=1;
  else if(e.k==="post"){sfx.post();sfx.ohh();big(t("post"))}
  else if(e.k==="save"){sfx.save();if(W.phase!=="so")big(t(me0(e.p)?"mysave":"save"))}
  else if(e.k==="miss"){sfx.ohh()}
  else if(e.k==="trick"){sfx.trick();if(me0(e.p)&&e.n)big(t("trickok"))}
  else if(e.k==="offside"){sfx.whistle();big(t("offside"))}
  else if(e.k==="foul"){sfx.whistle();sfx.boo();big(t(e.pen?"pen":"foul"));mute=e.pen}
  else if(e.k==="set"){const mine=e.team===0;hint(null);if(e.kind==="kick"){sfx.whistle();big(t("kick"))}else if(!mute&&e.kind!=="free")big(t(e.kind));mute=false;
   if(e.kind==="pen")hint(t(mine?"penHint":"gkHint"),9);else if(mine&&S.games<6){const h={corner:"cornerHint",throw:"throwHint",free:"freeHint"}[e.kind];if(h)hint(t(h),6)}}
  else if(e.k==="taken")hint(null);
  else if(e.k==="caught"&&me0(e.p)&&S.games<6)hint(t("holdHint"),3);
  else if(e.k==="goal"){sfx.goal();heat=1;shakeC=.35;ground.cheer(5);ground.net(W.ball.x>0?0:1);if(e.team===0)marks.confetti(HL-8,W.ball.z);big(t("goal"),`${e.own?t("own")+" · ":""}${e.p.name} ${e.min}'`);cutT=.5;hud()}
  else if(e.k==="goalDone")startReplay();
  else if(e.k==="half"){sfx.whistle(2);setTimeout(()=>{if(mode==="play"&&W.phase==="half")showHalf()},900)}
  else if(e.k==="full"){sfx.whistle(3);const m=W;setTimeout(()=>{if(W===m)finish()},W.so?200:1300)}
  else if(e.k==="shootout"){sfx.whistle(2);big(t("shootout"));$("so").classList.remove("hidden");snap=true;cast.snap()}
  else if(e.k==="soTurn"){cast.snap();hint(t(e.team===0?"penHint":"gkHint"),9);soBoard()}
  else if(e.k==="soResult"){big(t(e.ok?"in":"no"));e.ok?sfx.goal():sfx.ohh();if(e.ok){ground.cheer(2);ground.net(0)}soBoard()}}}
let mute=false;
function soBoard(){const row=(i,T)=>`<div>${T.c} ${W.so.res[i].map(r=>r?"✅":"❌").join("")||"·"}</div>`;$("so").innerHTML=row(0,M.a)+row(1,M.b)}

/* ---------- replay ---------- */
function startReplay(){if(rn<40){W.phase="wait";kickoff(W,1-W.gteam);cast.snap();snap=true;return}letGo();mode="replay";replay={i:0,n:Math.min(rn,132),s:W.gteam===0?1:-1,side:W.scorer.z>=0?1:-1,cam:Math.random()<.5?0:1,b:{x:0,y:0,z:0}};replay.from=(goalAt-replay.n+18+RN*2)%RN;replay.n=Math.min(replay.n,rn);snap=true;ground.cheer(0);marks.clear();
 $("rtxt").textContent="⏪ "+t("replay");$("replay").classList.remove("hidden");show(null)}
let goalAt=0;
function replayStep(dt){const R=replay;/* slower when the ball gets close to the goal */R.i+=dt*30*(R.i>R.n-48?.45:.85);if(R.i>=R.n-1){endReplay();return}
 const a=Math.floor(R.i),f=R.i-a,p=((R.from+a)%RN)*RF,q=((R.from+a+1)%RN)*RF,F=cast.F;for(let i=0;i<22*NF;i++){let d=rec[q+i]-rec[p+i];if(i%NF===3||i%NF===7){d=(d+Math.PI)%(Math.PI*2)-Math.PI;if(d<-Math.PI)d+=Math.PI*2}F[i]=rec[p+i]+d*f}
 const L=k=>rec[p+RF-3+k]+(rec[q+RF-3+k]-rec[p+RF-3+k])*f;R.b.x=L(0);R.b.y=L(1);R.b.z=L(2);cast.write(F);cast.setBall(R.b.x,R.b.y,R.b.z,false);marks.hide();ground.update(time,dt);replayCam(R)}
function endReplay(){if(mode!=="replay")return;replay=null;$("replay").classList.add("hidden");mode="play";kickoff(W,1-W.gteam);cast.snap();rn=0;snap=true;acc=0;show(null)}

/* ================= screen info ================= */
const mc=$("map").getContext("2d");
function minimap(){const x=mc,k=300/(HL*2),X=a=>160+a*k,Z=a=>104+a*k;x.clearRect(0,0,320,208);x.fillStyle="#0c3a1ea8";x.fillRect(X(-HL),Z(-HW),HL*2*k,HW*2*k);x.strokeStyle="#ffffff80";x.lineWidth=2;x.strokeRect(X(-HL),Z(-HW),HL*2*k,HW*2*k);x.beginPath();x.moveTo(160,Z(-HW));x.lineTo(160,Z(HW));x.stroke();
 for(const p of W.P){x.beginPath();x.arc(X(p.x),Z(p.z),p===W.ctl?8:5.5,0,7);x.fillStyle=p===W.ctl?"#ffd34c":p.team?M.dot[1]:M.dot[0];x.fill();x.lineWidth=1.5;x.strokeStyle="#0009";x.stroke()}x.beginPath();x.arc(X(W.ball.x),Z(W.ball.z),4.5,0,7);x.fillStyle="#fff";x.fill();x.strokeStyle="#000";x.stroke()}
const put=(id,v)=>{const e=$(id);if(e.textContent!==v)e.textContent=v};let padMode="";
function hud(){put("sc",W.score[0]+" : "+W.score[1]);const lim=W.half===1?45:90;put("clk",W.phase==="so"?"⚽":W.clock>lim?lim+"+":Math.floor(W.clock)+"'");const c=W.ctl;put("who",c?`${c.num} ${c.name}`:"");
 const att=W.phase==="so"?W.so.team===0:W.phase==="set"?W.set.team===0:W.own?W.own.team===0:W.recv?.team===0||W.last?.team===0,m=(att?"a":"d")+lang;
 if(m!==padMode){padMode=m;const L=att?[["shoot","🥅","shoot"],["pass","➡️","pass"],["lob","🌈","lob"],["trick","✨","trick"]]:[["shoot","🦵","slide"],["pass","🔁","sw"],["lob","🤝","press"],["trick","✨","trick"]];for(const [b,i,w] of L){const e=$("b-"+b);e.children[e.children.length-2].textContent=i;e.lastElementChild.textContent=t(w);e.setAttribute("aria-label",t(w))}}
 const pen=view.startsWith("pen");$("map").classList.toggle("hidden",pen||mode!=="play");$("who").classList.toggle("hidden",pen||mode!=="play");for(const b of ["b-pass","b-lob"])$(b).classList.toggle("hidden",pen);$("b-shoot").classList.toggle("hidden",pen&&!att);if(pen)$("b-trick").classList.add("hidden");else $("b-trick").classList.toggle("hidden",!att);$("b-trick").classList.toggle("wait",W.trickCd>0);minimap()}
function markers(){const c=W.ctl,on=(mode==="play")&&["play","set"].includes(W.phase)&&c&&!W.shot?.pen&&!view.startsWith("pen");marks.me.visible=marks.arrow.visible=!!on;if(on){marks.me.position.set(c.x,.03,c.z);marks.arrow.position.set(c.x,2.75+Math.sin(time*5)*.08+c.y,c.z);marks.arrow.rotation.y=time*2}
 const q=on?W.tgt:null;marks.mate.visible=!!q;if(q)marks.mate.position.set(q.x,.03,q.z);
 /* where the shot will go */
 const pen=W.phase==="so"&&W.so.team===0&&W.so.st==="line"||W.phase==="set"&&W.set.kind==="pen"&&W.set.team===0,show=mode==="play"&&(pen||W.charge>0&&W.lv.help>.2&&c.x>HL-36);marks.aim.visible=show;if(show){const l=Math.abs(input.x)+Math.abs(input.z)>.25;marks.aim.position.set(HL-.05,.25+W.charge*1.75,l?clamp(input.z*1.15,-1,1)*3.2:0);marks.aim.material.color.set(W.charge>.9?"#ff3b30":"#ffd34c")}
 const p=Math.round(W.charge*50);if(p!==bar){bar=p;$("pw").style.height=p*2+"%"}}

/* ================= loop ================= */
let fN=0,fT=0,fMax=0,slowSteps=low?2:0;
function resize(){renderer.setSize(innerWidth,innerHeight,false);camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();snap=true}
addEventListener("resize",resize);
/* one moment of the game; the tests call this too */
function advance(dt){time+=dt;
 if(mode==="replay"){replayStep(dt);return}
 if(mode==="play"||mode==="half"||mode==="over"){if(mode==="play")steer();else Object.assign(input,{x:0,z:0,shoot:false,pass:false,lob:false,trick:false});
  acc=Math.min(acc+dt,.1);while(acc>=1/60){acc-=1/60;const was=W.phase;step(W,1/60,input);for(const k in tap)tap[k]=0;for(const k of B)input[k]=down[k].size>0||!!key[k];if(was!=="goal"&&W.phase==="goal")goalAt=ri;if(W.ev.length)events();if(mode==="replay")return}
  if(mode==="play"){if((hudT-=dt)<=0){hudT=.12;hud()}if(hintT>0&&(hintT-=dt)<=0)hint(null);const b=W.ball;heat=Math.max(heat-dt*.35,clamp((Math.abs(b.x)-22)/28,0,.7));murmur(true,heat);chants(dt)}}
 else if(mode==="menu"){W.t+=dt;for(const p of W.P)if(p.act)p.at=p.at+dt}
 cast.animate(W,dt);cast.write(cast.F);const b=W.ball;cast.setBall(b.x,b.y,b.z,mode==="play"&&Math.hypot(b.vx,b.vy,b.vz)>17&&!W.own);if(mode==="play")record(dt);
 markers();marks.update(time,dt);ground.update(time,dt);cameraStep(dt)}
function frame(ts){if(!window.__hold)requestAnimationFrame(frame);const now=ts/1000,raw=now-(last||now);last=now;if(mode==="pause"||mode==="load"||document.hidden)return;advance(Math.min(.05,raw));renderer.render(scene,camera);if(mode==="play"&&W.t>2)pace(raw)}
/* slow device: smooth is more important than sharp. Fewer pixels first, then no drawn shadows, then even fewer pixels */
function pace(raw){fT+=raw;fN++;fMax=Math.max(fMax,raw);if(fN<100&&(fT<2.5||fN<4))return;const avg=(fT-fMax)/(fN-1);fN=fT=fMax=0;if(avg<=1/42||slowSteps>=3)return;
 slowSteps=avg>1/15?3:slowSteps+1;if(slowSteps>=2){cast.shadows(false);LS("kc-foot-low","1")}ratio=[ratio,Math.min(ratio,1.1),Math.min(ratio,1),.75][slowSteps];renderer.setPixelRatio(ratio);const s=snap;resize();snap=s}

/* ================= screens ================= */
function show(id){["menu","paused","half","over"].forEach(s=>$(s).classList.toggle("hidden",s!==id));const p=mode==="play",in_=p||["pause","half","replay"].includes(mode);$("s-play").classList.toggle("hidden",!in_);$("map").classList.toggle("hidden",!p);$("who").classList.toggle("hidden",!p);if(!p)$("hint").classList.add("hidden");$("pads").classList.toggle("hidden",!p);$("pause").classList.toggle("hidden",!p);$("home").classList.toggle("hidden",in_);$("lang").classList.toggle("hidden",in_);$("snd").classList.toggle("hidden",in_&&mode!=="pause")}
function words(){document.documentElement.lang=lang;$("lang").textContent=lang==="en"?"DE":"EN";document.querySelectorAll("[data-t]").forEach(e=>e.textContent=t(e.dataset.t))}
function chip(box,on,html,fn,cls=""){const b=document.createElement("button");b.type="button";b.className=(on?"on ":"")+cls;b.setAttribute("aria-pressed",on);b.innerHTML=html;b.onclick=fn;$(box).appendChild(b)}
const img=x=>`<img alt="" src="${flag(x.id)}">`;
/* behind the menu: both teams stand on the pitch and the child's star shows the chosen goal party */
function parade(){const a=S.mode==="cup"&&S.cup&&!S.cup.end?team(S.cup.team):S.team,b=S.opp&&S.opp!==a?S.opp:TEAMS.find(x=>x!==a);dress(a,b);cast.party(S.party.id);W=makeMatch({lv:S.level});W.phase="wait";W.ev.length=0;W.set=null;W.ctl=null;W.P.forEach((p,i)=>{const u=i%11-5;p.x=u*1.9;p.z=p.team?-6:-2.5;p.h=0;p.act=null;p.vx=p.vz=0;if(i===9){p.x=0;p.z=3;p.act="party";p.al=1e9}else if(p.team===0){p.act="cheer";p.al=1e9}});W.ball.x=2;W.ball.z=3.4;cast.snap()}
function cupBox(){const c=S.cup,b=$("cup"),on=S.mode==="cup";b.classList.toggle("hidden",!on);if(!on)return;const run=c&&!c.end,n=Object.values(S.cups).reduce((a,x)=>a+x,0);
 let h=run?`<b>${t("cupleft",team(c.team)[lang])} · ${t("lv")[c.lv][0]}</b>`:`<b>${t("cupinfo")}</b>`;
 if(c)h+="<ol>"+t("rounds").map((r,i)=>{const g=c.log[i],o=g?team(g[0]):run&&i===c.r?team(c.alive[1]):null;return `<li class="${run&&i===c.r?"now":o?"":"off"}">${r}<br>${o?img(o)+" "+o[lang]:"?"}${g?"<br>"+esc(g[1])+(g[2]?" ✅":" ❌"):""}</li>`}).join("")+"</ol>";
 if(n)h+=`<div style="font-weight:800;margin-top:6px">🏆 ${t("cups")}: ${n}</div>`;b.innerHTML=h;
 if(run){const x=document.createElement("button");x.className="link";x.type="button";x.textContent=t("newcup");x.onclick=()=>{store({cup:null});sfx.click();menu()};b.appendChild(x)}}
function menu(){const top=$("menu").scrollTop;mode="menu";running(false);letGo();murmur(false);S=saved();const w=wallet(),run=S.mode==="cup"&&S.cup&&!S.cup.end;words();setPlace(S.place);if(shownBall!==S.ball){shownBall=S.ball;cast.ballLook(S.ball)}parade();
 const Mx=limit(),f=flownToday(w.r),rest=Mx>0&&f>=Mx,b=bonusLeft(w.r);
 $("tix").textContent=w.tickets;$("coins").textContent=S.coins;$("play").textContent=t("play");$("play").disabled=!canFly(w);$("dice").textContent=t("dice");
 $("help").innerHTML=t("help")+(matchMedia("(hover:hover) and (pointer:fine)").matches?`<br>${t("keys")}`:"");
 $("earn").innerHTML=(canFly(w)?t("earn"):rest?`<b>${t("rest")}</b>`:t("none"))+(Mx>0?`<div style="font-weight:800">${t("today").replace("{n}",Math.min(f,Mx)).replace("{m}",Mx)}</div>`:"")+(b?`<div style="font-weight:800">🎁 ${t("bonus")(b)}</div>`:"");
 const ae=document.activeElement,keep=ae?.closest?.(".pick")?[ae.parentNode.id,[...ae.parentNode.children].indexOf(ae)]:null;
 for(const id of ["modes","levels","teams","opps","lens","places","balls","parties"])$(id).innerHTML="";const set=o=>()=>{wake();store(o);sfx.click();menu()},no=()=>{wake();sfx.no()};
 chip("modes",S.mode==="friendly",`<i>⚽</i>${t("friendly")}`,set({mode:"friendly"}));chip("modes",S.mode==="cup",`<i>🏆</i>${t("cupm")}`,set({mode:"cup"}));cupBox();
 $("lvbox").classList.toggle("hidden",run);$("tbox").classList.toggle("hidden",run);$("obox").classList.toggle("hidden",S.mode==="cup");
 for(const l of LEVELS)chip("levels",l===S.level,`<i>${l.icon}</i>${t("lv")[l.id][0]}`,set({level:l.id}));$("lnote").textContent=t("lv")[S.level.id][1]+(S.wins[S.level.id]?` 🏅 ${S.wins[S.level.id]}`:"");
 for(const x of TEAMS)chip("teams",x===S.team,img(x)+x[lang],set({team:x.id}));
 for(const x of TEAMS)chip("opps",x===S.opp,img(x)+x[lang],set({opp:x.id}));$("dice").onclick=set({opp:null});$("dice").style.textDecoration=S.opp?"underline":"none";
 for(const l of LENS)chip("lens",l===S.len,`<i>${l[2]}</i>${t("min",l[0])}`,set({len:l[0]}));for(const p of PLACES)chip("places",p===S.place,`<i>${p.icon}</i>${p[lang]}`,set({place:p.id}));
 for(const x of BALLS){const lock=S.coins<x.need;x.img=x.img||ballPicture(x);chip("balls",x===S.ball,`<img alt="" src="${x.img}">${lock?`🔒 ${x.need} 🪙`:x[lang]}`,lock?no:set({ball:x.id}),lock?"lock":"")}
 for(const x of PARTIES){const lock=S.coins<x.need;chip("parties",x===S.party,`<i>${lock?"🔒":x.icon}</i>${lock?x.need+" 🪙":x[lang]}`,lock?no:set({party:x.id}),lock?"lock":"")}
 snap=true;show("menu");$("menu").scrollTop=top;if(keep)$(keep[0]).children[keep[1]]?.focus({preventScroll:true})}
function start(){if(mode!=="menu"&&mode!=="over")return;if(!fly()){menu();return}wake();S=saved();let a=S.team,b,lv=S.level,cup=null,up=0;
 if(S.mode==="cup"){cup=S.cup&&!S.cup.end?S.cup:newCup(S);store({cup});a=team(cup.team);b=team(cup.alive[1]);lv=LEVELS.find(l=>l.id===cup.lv);up=cup.r*.012}
 else{b=S.opp&&S.opp!==a?S.opp:null;if(!b){const o=TEAMS.filter(x=>x!==a);b=o[Math.floor(Math.random()*o.length)]}}
 const K=dress(a,b),names=[a.names.split(","),b.names.split(",")];names[0][9]=String(kid().name||t("you")).toUpperCase();cast.party(S.party.id);setPlace(S.place);
 M={a,b,cup,done:false,dot:[K[0].pat==="stripes"?K[0].pc:K[0].shirt,K[1].pat==="stripes"?K[1].pc:K[1].shirt]};W=makeMatch({lv,secs:S.len[0]*60,cup:!!cup,names,power:[1,b.power/a.power+up]});
 $("f0").src=flag(a.id);$("f1").src=flag(b.id);$("c0").textContent=a.c;$("c1").textContent=b.c;$("so").classList.add("hidden");padMode="";acc=hudT=heat=rn=ri=0;mute=false;fN=fT=fMax=0;letGo();cast.snap();snap=true;mode="play";running(true);hud();show(null)}
function pause(){if(mode!=="play"||W.phase==="full")return;mode="pause";running(false);letGo();murmur(false);show("paused")}
function resume(){wake();mode="play";running(true);last=0;show(null);if(W.phase==="half")showHalf()}
const scoreHtml=()=>`<img alt="${M.a[lang]}" src="${flag(M.a.id)}"><span>${W.score[0]} : ${W.score[1]}</span><img alt="${M.b[lang]}" src="${flag(M.b.id)}">`;
const goalsHtml=()=>[0,1].map(i=>`<div>${W.goals.filter(g=>g.team===i).map(g=>`⚽ ${esc(g.name)} ${g.min}'${g.own?" ("+t("own")+")":""}`).join("<br>")}</div>`).join("");
function statsHtml(){const s=W.stats,p=Math.round(s.pos[0]/Math.max(.1,s.pos[0]+s.pos[1])*100);return [[s.shots[0],t("shots"),s.shots[1]],[s.on[0],t("on"),s.on[1]],[p+"%",t("pos"),100-p+"%"],[s.corners[0],t("corners"),s.corners[1]]].map(r=>`<tr><td>${r[0]}</td><td>${r[1]}</td><td>${r[2]}</td></tr>`).join("")}
function showHalf(){mode="half";running(false);letGo();murmur(true,.1);$("hscore").innerHTML=scoreHtml();$("hgoals").innerHTML=goalsHtml();$("hstats").innerHTML=statsHtml();show("half")}
function goOn(){if(mode!=="half")return;wake();mode="play";running(true);last=0;secondHalf(W);cast.snap();snap=true;rn=0;show(null)}
/* early = the child pressed Stop: goals still count, a cup match can be played again */
function finish(early){if(!M||M.done)return;M.done=true;running(false);letGo();murmur(false);const s=saved(),lv=W.lv,[g,h]=W.score,so=W.so,win=!early&&(so?so.win===0:g>h),draw=!early&&!so&&g===h;if(early)stop(W);
 let won=Math.round((g*2+(win?10:draw?5:early?0:3))*lv.coins*S.len[1]),title=t(early?"stopped":win?"win":draw?"draw":"lose"),cupWon=false,next=false;const o={games:s.games+1,goals:s.goals+g};
 const c=M.cup;if(c&&!early){const log=[...c.log,[M.b.id,`${g}:${h}`+(so?` (${so.res[0].reduce((a,x)=>a+x,0)}:${so.res[1].reduce((a,x)=>a+x,0)})`:""),win?1:0]];
  if(!win){o.cup={...c,log,end:"out"};title=t("outc")}
  else if(c.r===2){o.cup={...c,log,end:"won"};o.cups={...s.cups,[lv.id]:(Number(s.cups[lv.id])||0)+1};won+=Math.round(40*lv.coins);title=t("champ");cupWon=true}
  else{const alive=[c.team];for(let i=2;i<c.alive.length;i+=2)alive.push(c.alive[i+(Math.random()<.5?0:1)]);o.cup={...c,log,alive,r:c.r+1};title=t("through");next=true}}
 if(win)o.wins={...s.wins,[lv.id]:(Number(s.wins[lv.id])||0)+1};const total=o.coins=s.coins+won;store(o);S=saved();mode="over";
 const nb=[...BALLS.map(x=>["newball",x]),...PARTIES.map(x=>["newparty",x])].filter(([,x])=>x.need>s.coins&&x.need<=total);
 $("otitle").textContent=(cupWon?"🏆 ":"")+title;$("oscore").innerHTML=scoreHtml()+(so?`<small style="font-size:.4em">(${so.res[0].reduce((a,x)=>a+x,0)}:${so.res[1].reduce((a,x)=>a+x,0)})</small>`:"");$("ogoals").innerHTML=goalsHtml();$("onew").innerHTML=nb.map(([k,x])=>`<span class="new">✨ ${t(k,x[lang])}</span>`).join("");$("ostats").innerHTML=statsHtml();
 $("ocoins").innerHTML=`<span>🪙 +${won} (${total})</span><span>🎟 ${wallet().tickets}</span>`;M.next=next;$("again").textContent=t(next?"next":"again");$("again").disabled=!canFly(wallet());
 if(win){sfx.win();ground.cheer(6);marks.confetti(W.ball.x,W.ball.z);for(const p of W.P){p.act=p.team?"sad":"cheer";p.at=0;p.al=1e9}}else if(!early)sfx.end();show("over")}
$("play").onclick=$("again").onclick=start;$("tomenu").onclick=menu;$("quit").onclick=()=>finish(true);$("resume").onclick=resume;$("pause").onclick=pause;$("second").onclick=goOn;$("replay").onpointerdown=e=>{e.preventDefault();endReplay()};
const icon=()=>$("snd").textContent=isMuted()?"🔇":"🔊";$("snd").onclick=()=>{wake();setMuted(!isMuted());icon()};icon();
$("lang").onclick=()=>{lang=lang==="en"?"de":"en";LS("kc-reward-lang",lang);if(mode==="menu")menu();else{words();if(mode==="over")$("again").textContent=t(M.next?"next":"again")}};
resize();
FAM.ready().then(async()=>{const i=FAM.me();KCReward.setMe(i);if(i===null){location.replace("index.html");return}FAM.track(i);
 /* the shirts need the font */
 try{await Promise.race([document.fonts.load("800 40px 'Baloo 2'"),new Promise(r=>setTimeout(r,1500))])}catch(e){}
 ground=makeStadium(scene,{low});cast=makeCast(scene,{low});marks=makeMarks(scene);
 FAM.watchRules(()=>{if(mode==="menu")FAM.gameGuard()||menu();else if(mode==="over")$("again").disabled=!canFly(wallet())});
 menu();advance(.016);
 /* draw everything once now, also what is hidden, so that nothing has to be prepared during a match */
 for(const k of ["me","mate","arrow","aim"])marks[k].visible=true;cast.shadows(true);renderer.render(scene,camera);cast.shadows(!low);
 $("loading").remove();requestAnimationFrame(frame)});
addEventListener("pagehide",()=>running(false));
/* the graphics chip gave up in a match: without this the picture stays frozen for good */
cv.addEventListener("webglcontextlost",()=>{if(mode==="play"||mode==="replay"){LS("kc-foot-low","1");running(false);location.reload()}});
addEventListener("pageshow",e=>{if(e.persisted&&mode==="menu")menu()});
/* for the tests */
window.__foot={showHalf,get mode(){return mode},get W(){return W},get S(){return S},get M(){return M},input,advance,render:()=>renderer.render(scene,camera),info:renderer.info,start,finish,menu,goOn,endReplay,pace,get slowSteps(){return slowSteps},steer,camera,key};
