/* Wiggle Worms: controls, camera, menus and saving. The rules are in worms-sim.js, the pictures in worms-art.js, sounds in worms-sound.js. */
import {LEVELS,makeWorld,step,ranking,radius} from "./worms-sim.js?v=1798540000";
import {SKINS,MAPS,draw,minimap,makeFX,portrait} from "./worms-art.js?v=1798540000";
import {sfx,music,wake,isMuted,setMuted} from "./worms-sound.js?v=1798540000";
const $=i=>document.getElementById(i),clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const {saveKid,readKid,limit,flownToday,canFly,fly,bonusLeft,wallet}=KCReward;

/* ================= words ================= */
const UI={en:{how:"Eat to grow. Don't bump into other worms! If they bump into you, they turn into food.",hlevel:"How hard?",hskin:"Your worm",hmap:"Where?",hsteer:"Steering",play:"Play! (1 🎟)",again:"Play again (1 🎟)",menu:"Menu",paused:"Paused",resume:"Keep playing",quit:"Stop",
  lv:{mini:["Mini","Your worm finds food by itself. Touch to steer. Nothing can happen to you!"],easy:["Easy","5 lives, and friendly worms."],normal:["Medium","3 lives. Some worms try to cut you off!"],hard:["Hard","3 lives, fast worms, and don't touch the hedge!"],champ:["Champion","2 lives against 16 clever worms. They see where you are going!"],pro:["Pro","2 lives. 19 very fast worms hunt you in packs. Big worms get hungry and shrink: keep eating!"]},
  finger:"Go to my finger",stick:"Joystick",best:"Longest worm",go:"GO!",rush:"Candy rain!",ate:"{n} is food now!",hit:"Oh no! You bumped into {n}",wall:"Oh no! The hedge!",back:"Go again!",magnet:"Magnet!",shield:"Shield! Go through worms",double:"Double food!",
  first:"You are the biggest!",top:"Great worm!",done:"Well played!",len:"Length",kills:"Worms caught",candies:"Candies",record:"New record!",newskin:"New worm: {n}!",you:"You",
  earn:"Win tickets: every ★ in <a href='math.html'>Dino Math</a> and every round of <a href='deutsch.html'>Pop Star Deutsch</a> gives you 1 🎟.",
  none:"No tickets left. Play a round of <a href='math.html'>Dino Math</a> or <a href='deutsch.html'>Pop Star Deutsch</a> to win more!",
  today:"Games today: {n} of {m}",rest:"That was the last game for today. The worms are asleep! Come back tomorrow.",bonus:n=>n===1?"1 bonus game":n+" bonus games",keys:"Mouse: point to steer, click for speed. Keyboard: arrows, space for speed."},
 de:{how:"Friss und werde groß. Stoß nicht gegen andere Würmer! Stoßen sie gegen dich, werden sie zu Futter.",hlevel:"Wie schwer?",hskin:"Dein Wurm",hmap:"Wo?",hsteer:"Lenken",play:"Spielen! (1 🎟)",again:"Nochmal (1 🎟)",menu:"Menü",paused:"Pause",resume:"Weiterspielen",quit:"Aufhören",
  lv:{mini:["Mini","Dein Wurm findet allein Futter. Tippe zum Lenken. Dir kann nichts passieren!"],easy:["Leicht","5 Leben und freundliche Würmer."],normal:["Mittel","3 Leben. Manche Würmer schneiden dir den Weg ab!"],hard:["Schwer","3 Leben, schnelle Würmer, und Vorsicht vor der Hecke!"],champ:["Champion","2 Leben gegen 16 schlaue Würmer. Sie sehen, wohin du willst!"],pro:["Profi","2 Leben. 19 sehr schnelle Würmer jagen dich im Rudel. Große Würmer werden hungrig und schrumpfen: Friss weiter!"]},
  finger:"Zu meinem Finger",stick:"Joystick",best:"Längster Wurm",go:"LOS!",rush:"Bonbonregen!",ate:"{n} ist jetzt Futter!",hit:"Oh nein! Das war {n}",wall:"Oh nein! Die Hecke!",back:"Weiter geht's!",magnet:"Magnet!",shield:"Schild! Kriech durch Würmer",double:"Doppeltes Futter!",
  first:"Du bist der Größte!",top:"Toller Wurm!",done:"Gut gespielt!",len:"Länge",kills:"Gefangene Würmer",candies:"Bonbons",record:"Neuer Rekord!",newskin:"Neuer Wurm: {n}!",you:"Du",
  earn:"Tickets gewinnen: jeder ★ in <a href='math.html'>Dino-Mathe</a> und jede Runde <a href='deutsch.html'>Pop Star Deutsch</a> gibt 1 🎟.",
  none:"Keine Tickets mehr. Spiel eine Runde <a href='math.html'>Dino-Mathe</a> oder <a href='deutsch.html'>Pop Star Deutsch</a>, um neue zu gewinnen!",
  today:"Spiele heute: {n} von {m}",rest:"Das war das letzte Spiel für heute. Die Würmer schlafen! Komm morgen wieder.",bonus:n=>n===1?"1 Bonusspiel":n+" Bonusspiele",keys:"Maus: zeigen zum Lenken, klicken für Tempo. Tastatur: Pfeile, Leertaste für Tempo."}};
const LS=(k,v)=>{try{if(v===undefined)return localStorage.getItem(k);localStorage.setItem(k,v)}catch(e){return null}};
let lang=LS("kc-reward-lang")==="de"?"de":"en";const t=(k,n)=>{const s=UI[lang][k];return n===undefined?s:s.replace("{n}",n)};
const clock=s=>{s=Math.ceil(s);return Math.floor(s/60)+":"+String(s%60).padStart(2,"0")};

/* ================= the child's saved worm ================= */
const age=()=>FAM.get().kids[FAM.me()]?.age||9;
const byAge=()=>{const a=age();return a<=4?"mini":a<=7?"easy":a<=10?"normal":"hard"};
function saved(){const r=readKid().mk?.reward?.worm||{},coins=Number(r.coins)||0;
 return {coins,best:r.best||{},level:LEVELS.find(l=>l.id===r.level)||LEVELS.find(l=>l.id===byAge()),skin:SKINS.find(s=>s.id===r.skin&&coins>=s.need)||SKINS[0],map:MAPS.find(m=>m.id===r.map)||MAPS[0],steer:r.steer==="finger"||r.steer==="stick"?r.steer:age()<=7?"finger":"stick"}}
const store=o=>saveKid(k=>{const w=k.reward||{};k.reward={...w,worm:{...(w.worm||{}),...o}}});

/* ================= screen and camera ================= */
const cv=$("cv"),cx=cv.getContext("2d",{alpha:false});let vw=1,vh=1,dpr=1,slow=0,quality=2;
function resize(){dpr=Math.min(devicePixelRatio||1,quality);vw=innerWidth;vh=innerHeight;cv.width=Math.round(vw*dpr);cv.height=Math.round(vh*dpr)}
addEventListener("resize",resize);
const cam={x:0,y:0,z:1};const zoomFor=m=>Math.sqrt(vw*vh)/(620+radius(m)*17);
function follow(dt,snap){const m=W.me,k=snap?1:1-Math.exp(-9*dt);cam.x+=(m.x-cam.x)*k;cam.y+=(m.y-cam.y)*k;cam.z+=(zoomFor(m.mass)-cam.z)*(snap?1:1-Math.exp(-2*dt))}

let mode="load",W=null,S=null,last=0,time=0,ended=false,hudT=0,mapT=0,tick=0,lead=null;const fx=makeFX();
function big(s){const b=$("big");b.textContent=s;b.classList.remove("show");void b.offsetWidth;b.classList.add("show")}

/* ================= steering ================= */
const input={ang:null,boost:false},key={},hold={id:null,x:0,y:0,ox:0,oy:0},mouse={on:false,x:0,y:0,down:false};let boostId=null;
const STICK=62;
function steer(){let a=null;
 if(hold.id!==null){if(S.steer==="finger"){const p=toScreen(W.me);if(Math.hypot(hold.x-p.x,hold.y-p.y)>14)a=Math.atan2(hold.y-p.y,hold.x-p.x)}
  else{let dx=hold.x-hold.ox,dy=hold.y-hold.oy,d=Math.hypot(dx,dy);if(d>STICK){hold.ox=hold.x-dx/d*STICK;hold.oy=hold.y-dy/d*STICK;dx=hold.x-hold.ox;dy=hold.y-hold.oy}if(d>9)a=Math.atan2(dy,dx);
   const s=$("stick");s.classList.remove("hidden");s.style.left=hold.ox+"px";s.style.top=hold.oy+"px";s.firstElementChild.style.transform=`translate(${dx}px,${dy}px)`}}
 else{$("stick").classList.add("hidden");
  const kx=(key.r?1:0)-(key.l?1:0),ky=(key.d?1:0)-(key.u?1:0);if(kx||ky)a=Math.atan2(ky,kx);
  else if(mouse.on){const p=toScreen(W.me);if(Math.hypot(mouse.x-p.x,mouse.y-p.y)>14)a=Math.atan2(mouse.y-p.y,mouse.x-p.x)}}
 input.ang=a;input.boost=boostId!==null||!!key.b||mouse.down;
 const b=$("boost");b.classList.toggle("on",input.boost);b.classList.toggle("off",W.me.mass<=14)}
const toScreen=p=>({x:(p.x-cam.x)*cam.z+vw/2,y:(p.y-cam.y)*cam.z+vh/2});
cv.addEventListener("pointerdown",e=>{if(mode!=="play")return;e.preventDefault();wake();try{cv.setPointerCapture(e.pointerId)}catch(_){}
 if(e.pointerType==="mouse"){mouse.on=true;mouse.x=e.clientX;mouse.y=e.clientY;mouse.down=true;return}
 mouse.on=false;
 if(hold.id===null){hold.id=e.pointerId;hold.x=hold.ox=e.clientX;hold.y=hold.oy=e.clientY}
 else if(boostId===null)boostId=e.pointerId}); /* a second finger anywhere gives speed too */
cv.addEventListener("pointermove",e=>{if(e.pointerType==="mouse"){mouse.on=true;mouse.x=e.clientX;mouse.y=e.clientY}else if(e.pointerId===hold.id){hold.x=e.clientX;hold.y=e.clientY}});
function up(e){if(e.pointerType==="mouse")mouse.down=false;if(e.pointerId===hold.id)hold.id=null;if(e.pointerId===boostId)boostId=null}
for(const n of ["pointerup","pointercancel","lostpointercapture"]){cv.addEventListener(n,up);$("boost").addEventListener(n,up)}
$("boost").addEventListener("pointerdown",e=>{e.preventDefault();if(mode!=="play")return;wake();boostId=e.pointerId;try{$("boost").setPointerCapture(e.pointerId)}catch(_){}});
addEventListener("contextmenu",e=>e.preventDefault());
/* iPad: no zoom or scroll while playing */
document.addEventListener("touchmove",e=>{if(mode==="play")e.preventDefault()},{passive:false});
const KEY={ArrowLeft:"l",a:"l",A:"l",ArrowRight:"r",d:"r",D:"r",ArrowUp:"u",w:"u",W:"u",ArrowDown:"d",s:"d",S:"d"," ":"b"};
addEventListener("keydown",e=>{if(mode!=="play")return;if(KEY[e.key]){key[KEY[e.key]]=1;if(KEY[e.key]!=="b")mouse.on=false;e.preventDefault()}else if(e.key==="Escape"||e.key==="p")pause()});
addEventListener("keyup",e=>{if(KEY[e.key])key[KEY[e.key]]=0});
function letGo(){for(const k in key)key[k]=0;hold.id=boostId=null;mouse.on=mouse.down=false;$("stick").classList.add("hidden")}
document.addEventListener("visibilitychange",()=>{if(document.hidden){if(mode==="play")pause();else music(false)}});

/* ================= what happens ================= */
let eaten=0,eatT=0;
function events(){for(const e of W.ev){const me=W.me;
  if(e.k==="eat"){sfx.eat();eaten+=e.v;eatT=.35}
  else if(e.k==="pop"){const d=Math.hypot(e.x-cam.x,e.y-cam.y)*cam.z,near=clamp(1.3-d/Math.max(vw,vh),0,1);fx.pop(e.x,e.y,e.w.skin,near?26:0);
   if(e.w.me){sfx.lose();big(e.by?t("hit",e.by.name):t("wall"))}else if(e.by?.me){sfx.yum();fx.text(me.x,me.y-radius(me.mass)*2.2,t("ate",e.w.name),"#ffd34c",1.25)}else if(near)sfx.pop(near)}
  else if(e.k==="back"){if(!W.over){sfx.back();big(t("back"));follow(0,true)}}
  else if(e.k==="bump"){sfx.bump();fx.pop(me.x,me.y,-1,8)}
  else if(e.k==="power"){sfx.power();fx.pop(me.x,me.y,-1,20);big(t(e.p))}
  else if(e.k==="rush"){sfx.rush();big("🍬 "+t("rush"));music(true,true)}
  else if(e.k==="dry"){if(!W.over)music(true)}
  else if(e.k==="over")finish()}
 W.ev.length=0}
const PI={magnet:"🧲",shield:"🛡️",double:"2×"};
function hud(){const me=W.me,R=ranking(W);lead=R.find(w=>w.alive)||null;$("hlen").textContent=me.alive?Math.round(me.mass):0;$("hlives").textContent=W.lv.safe?"":"❤️".repeat(Math.max(0,W.lives));$("htime").textContent=W.lv.time?clock(W.left):"";$("mid").classList.toggle("rush",W.rain);
 $("pows").innerHTML=Object.keys(PI).filter(k=>me[k]>0).map(k=>`<span>${PI[k]} ${Math.ceil(me[k])}</span>`).join("");
 const i=R.indexOf(me),show=R.slice(0,5);if(i>4)show[4]=me;$("rank").innerHTML=show.map(w=>`<li${w.me?' class="me"':""}><b>${R.indexOf(w)+1}</b><span>${w.me?t("you"):w.name}</span><b>${Math.round(w.mass)}</b></li>`).join("");
 if(W.left<=5&&Math.ceil(W.left)!==tick&&!W.over){tick=Math.ceil(W.left);if(tick)sfx.tick()}}
/* one moment of the game; the tests call this too */
function advance(dt){time+=dt;steer();const n=Math.ceil(dt/.0175);for(let i=0;i<n&&!W.over;i++)step(W,dt/n,input);events();
 if(eatT>0&&(eatT-=dt)<=0){if(eaten>=4&&W.me.alive)fx.text(W.me.x,W.me.y-radius(W.me.mass)*1.7,"+"+eaten,"#fff",eaten>25?1.5:1);eaten=0}
 follow(dt);fx.step(dt);if((hudT-=dt)<=0){hudT=.2;hud()}if((mapT-=dt)<=0){mapT=.12;minimap($("map"),W)}}
function paint(){cx.setTransform(dpr,0,0,dpr,0,0);draw(cx,W,cam,vw,vh,S.map,fx,time,lead)}
function frame(now){requestAnimationFrame(frame);if(!W||window.__stop)return;const raw=(now-last)/1000,dt=clamp(raw,0,.05);last=now;
 /* a slow device gets a slightly softer picture instead of a jerky one */
 if(mode==="play"&&raw<.3){slow=raw>.027?slow+1:Math.max(0,slow-.5);if(slow>45&&quality>1){quality=quality>1.5?1.5:1;slow=0;resize()}}
 if(mode==="play")advance(dt);else if(mode==="menu"||mode==="over"){time+=dt;step(W,dt,{ang:null,boost:false});W.ev.length=0;if(W.over||W.left<20)demo();follow(dt);fx.step(dt)}
 paint()}
/* behind the menu a worm plays by itself */
function demo(){W=makeWorld({...LEVELS[0],R:1100,bots:9,big:180},{skins:SKINS.length,mySkin:SKINS.indexOf(S.skin)});W.me.mass=60;lead=null;fx.clear();follow(0,true);W.demo=1}

/* ================= screens ================= */
function show(id){["menu","paused","over"].forEach(s=>$(s).classList.toggle("hidden",s!==id));const p=mode==="play";$("s-play").classList.toggle("hidden",!p&&mode!=="pause");$("boost").classList.toggle("hidden",!p);$("pause").classList.toggle("hidden",!p);$("home").classList.toggle("hidden",p||mode==="pause");$("lang").classList.toggle("hidden",p);$("snd").classList.toggle("hidden",p)}
function words(){document.documentElement.lang=lang;$("lang").textContent=lang==="en"?"DE":"EN";document.querySelectorAll("[data-t]").forEach(e=>e.textContent=t(e.dataset.t))}
function chip(box,on,html,fn,cls=""){const b=document.createElement("button");b.type="button";b.className=(on?"on ":"")+cls;b.setAttribute("aria-pressed",on);b.innerHTML=html;b.onclick=fn;box.appendChild(b)}
function menu(){const was=S?.skin;mode="menu";ended=false;letGo();music(false);S=saved();const w=wallet();words();if(!W||!W.demo||was!==S.skin)demo()
 const M=limit(),f=flownToday(w.r),rest=M>0&&f>=M,b=bonusLeft(w.r);
 $("tix").textContent=w.tickets;$("coins").textContent=S.coins;$("play").textContent=t("play");$("play").disabled=!canFly(w);
 $("earn").innerHTML=(canFly(w)?t("earn"):rest?`<b>${t("rest")}</b>`:t("none"))+(M>0?`<div style="font-weight:800">${t("today").replace("{n}",Math.min(f,M)).replace("{m}",M)}</div>`:"")+(b?`<div style="font-weight:800">🎁 ${t("bonus")(b)}</div>`:"")+(matchMedia("(hover:hover) and (pointer:fine)").matches?`<div>${t("keys")}</div>`:"");
 const keep=document.activeElement?.closest?.(".pick")?[document.activeElement.parentNode.id,[...document.activeElement.parentNode.children].indexOf(document.activeElement)]:null;
 for(const id of ["levels","skins","maps","steer"])$(id).innerHTML="";const set=o=>()=>{wake();store(o);sfx.click();menu()};
 for(const l of LEVELS)chip($("levels"),l===S.level,`<i>${l.icon}</i>${t("lv")[l.id][0]}`,set({level:l.id}));
 const best=S.best[S.level.id];$("lnote").textContent=t("lv")[S.level.id][1]+(best?` 🏅 ${t("best")}: ${best}`:"");
 for(const s of SKINS){const lock=S.coins<s.need;s.img=s.img||portrait(s);chip($("skins"),s===S.skin,`<img alt="" src="${s.img}">${lock?`🔒 ${s.need} 🍬`:s[lang]}`,lock?()=>{wake();sfx.no()}:set({skin:s.id}),lock?"lock":"")}
 for(const m of MAPS)chip($("maps"),m===S.map,`<i>${m.icon}</i>${m[lang]}`,set({map:m.id}));
 for(const [k,i] of [["finger","👆"],["stick","🕹️"]])chip($("steer"),k===S.steer,`<i>${i}</i>${t(k)}`,set({steer:k}));
 if(keep)$(keep[0]).children[keep[1]]?.focus({preventScroll:true});
 show("menu")}
function start(){if(mode==="play"||mode==="pause")return;if(!fly()){menu();return}wake();S=saved();W=makeWorld(S.level,{skins:SKINS.length,mySkin:SKINS.indexOf(S.skin)});ended=false;tick=0;eaten=eatT=0;hudT=mapT=0;fx.clear();letGo();follow(0,true);mode="play";music(true);show(null);big(t("go"))}
function pause(){if(mode!=="play"||ended)return;mode="pause";bank();letGo();music(false);show("paused")}
function resume(){wake();mode="play";music(true,W.rain);show(null)}
/* what the round is worth so far; a very long worm earns more slowly. Saved at every pause as well, since a round can be long
   and an iPad may close a page that is in the background */
function bank(){const lv=W.lv,s=saved(),pos=ranking(W).indexOf(W.me)+1,len=Math.round(W.peak),
  won=Math.max(1,W.banked||0,Math.round((Math.min(len,640)/16+Math.max(0,len-640)/48+W.kills*2+([14,9,6][pos-1]||0)*Math.min(1,W.t/60))*lv.coins)),total=s.coins+won-(W.banked||0);
 W.banked=won;store({coins:total,best:{...s.best,[lv.id]:Math.max(len,Number(s.best[lv.id])||0)}});return {won,total,len,pos}}
/* stopping early still keeps what the worm has eaten */
function finish(){if(ended)return;ended=true;const lv=W.lv,before=S,R=ranking(W),{won,total,len,pos}=bank(),rec=len>(Number(before.best[lv.id])||0);letGo();music(false);pos<=3?sfx.win():sfx.end();
 const fresh=SKINS.filter(k=>k.need>before.coins&&k.need<=total);
 $("otitle").textContent=pos===1?t("first"):pos<=3?t("top"):t("done");$("oplace").textContent=(["🥇","🥈","🥉"][pos-1]||"🐛")+" "+pos+".";
 $("onew").innerHTML=(rec&&before.best[lv.id]?`<span class="new">🏅 ${t("record")}</span>`:"")+fresh.map(k=>`<span class="new">✨ ${t("newskin",k[lang])}</span>`).join("");
 $("ostats").innerHTML=`<span>📏 ${t("best")}: ${len}</span><span>😋 ${t("kills")}: ${W.kills}</span><span>🍬 +${won} (${total})</span><span>⏱ ${clock(Math.floor(W.t))}</span><span>🎟 ${wallet().tickets}</span>`;
 const show5=R.slice(0,5);if(pos>5)show5[4]=W.me;$("orank").innerHTML=show5.map(w=>`<li${w.me?' class="me"':""}><b>${R.indexOf(w)+1}.</b><span>${w.me?t("you"):w.name}</span><b>${Math.round(w.mass)}</b></li>`).join("");
 $("again").textContent=t("again");$("again").disabled=!canFly(wallet());S=saved();mode="over";show("over")}
$("play").onclick=$("again").onclick=start;$("tomenu").onclick=menu;$("quit").onclick=finish;$("resume").onclick=resume;$("pause").onclick=pause;
const icon=()=>$("snd").textContent=isMuted()?"🔇":"🔊";$("snd").onclick=()=>{setMuted(!isMuted());icon()};icon();
$("lang").onclick=()=>{lang=lang==="en"?"de":"en";LS("kc-reward-lang",lang);if(mode==="menu")menu();else{words();if(mode==="over")$("again").textContent=t("again")}};
resize();
FAM.ready().then(()=>{const i=FAM.me();KCReward.setMe(i);if(i===null){location.replace("index.html");return}FAM.track(i);
 FAM.watchRules(()=>{if(mode==="menu")FAM.gameGuard()||menu();else if(mode==="over")$("again").disabled=!canFly(wallet())});
 menu();requestAnimationFrame(frame)});
addEventListener("pageshow",e=>{if(e.persisted&&mode==="menu")menu()});
/* for the tests */
window.__worms={get mode(){return mode},get W(){return W},get S(){return S},cam,input,advance,paint,start,finish,hud};
