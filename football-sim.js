/* Goal Stars: the rules of the match, the ball and how all 22 players behave. No drawing in here, so it also runs in Node.
   The pitch lies in x (length) and z (width), y is up, everything in metres and seconds.
   Team 0 is the child and always attacks towards +x, team 1 is the computer. */
export const HL=50,HW=32,GW=3.66,GH=2.44,BOX=16.5,BOXW=20.2,SPOT=11,R=.11;
const G=11,ROLL=5;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),hyp=Math.hypot,rnd=(a,b)=>a+Math.random()*(b-a);
const turn=(a,b)=>{let d=(b-a)%(Math.PI*2);if(d>Math.PI)d-=Math.PI*2;if(d<-Math.PI)d+=Math.PI*2;return d};

/* ================= difficulty =================
   v = speed of the computer's team, think = seconds between its decisions, tk = how well it wins the ball standing, mytk = the same for the child's team,
   acc = how far its shots miss (metres at 20 m), eager = how often it shoots, gkr/gkv = reaction and dive speed of its goalkeeper, gkx = how much further he reaches,
   mgr/mgv = the same for the child's goalkeeper, slide = how often it slides, help = the child's shots find the corner and the ball stays in at the side,
   trk/rest = chance that the child's trick fools a defender and seconds until the next one, dodge = how often a player hops over the child's slide, carry = the child's speed with the ball, cover = how close the second defender comes,
   fight = while it is not in front, the computer's team gets faster and its keeper better, the more the further it is behind; the keeper also holds on to the ball and watches crosses and passes at his goal */
export const LEVELS=[
 {id:"easy",icon:"🐣",v:.80,think:.72,tk:.09,mytk:.44,acc:3.4,eager:.43,gkr:.3,gkv:5.2,mgr:.11,mgv:9,slide:0,trick:0,trk:.8,rest:3,dodge:0,carry:.94,cover:9,help:1,offside:false,coins:1},
 {id:"normal",icon:"⚽",v:.86,think:.56,tk:.12,mytk:.42,acc:2.6,eager:.62,gkr:.24,gkv:6.8,mgr:.13,mgv:8.6,slide:.1,trick:0,trk:.7,rest:3,dodge:0,carry:.94,cover:4,help:.8,offside:false,coins:1.5},
 {id:"hard",icon:"🔥",v:.94,think:.4,tk:.18,mytk:.34,acc:2.1,eager:.76,gkr:.17,gkv:8.8,mgr:.15,mgv:8.2,slide:.22,trick:.2,trk:.55,rest:3.5,dodge:.2,carry:.93,cover:3,help:.5,offside:true,coins:2.2},
 {id:"legend",icon:"🏆",v:1,think:.27,tk:.3,mytk:.21,acc:1.5,eager:.92,gkr:.13,gkv:10.4,mgr:.17,mgv:7.8,slide:.3,trick:.4,trk:.4,rest:4,dodge:.5,carry:.91,cover:2,help:.25,offside:true,coins:3},
 {id:"pro",icon:"👑",v:1.26,think:.08,tk:1,mytk:.03,acc:.5,eager:1,gkr:.03,gkv:18,gkx:.85,mgr:.36,mgv:4.2,slide:.35,trick:.8,trk:.08,rest:7,dodge:.97,carry:.82,cover:.9,help:0,offside:true,fight:1,coins:5}];

/* 0 when the computer leads, 1 when it is level, up to 3 when it is behind */
const fight=W=>W.lv.fight?W.lv.fight*clamp(W.score[0]-W.score[1]+1,0,3):0;

/* 4-3-3: place along the pitch (-1 own goal … 1), place across, role */
const SHAPE=[[-1,0,"gk"],[-.55,-.78,"def"],[-.64,-.25,"def"],[-.64,.25,"def"],[-.55,.78,"def"],[-.08,-.45,"mid"],[-.24,0,"mid"],[-.08,.45,"mid"],[.36,-.74,"att"],[.44,0,"att"],[.36,.74,"att"]];
const NUM=[1,3,4,5,2,8,6,7,11,10,9];
const RUN=6.2,SPRINT=8.5,sgn=t=>t===0?1:-1;

/* o: {lv, names:[[11],[11]], secs: real seconds per match, cup: a draw goes to penalties, power:[a,b] small strength of the two teams} */
export function makeMatch(o){
 const W={lv:o.lv,secs:o.secs||300,cup:!!o.cup,power:o.power||[1,1],t:0,clock:0,half:1,phase:"set",set:null,score:[0,0],goals:[],ev:[],
  ball:{x:0,y:R,z:0,vx:0,vy:0,vz:0,c:0,roll:0},own:null,last:null,recv:null,ctl:null,tgt:null,charge:0,buf:0,trickCd:0,swT:0,think:0,path:[],pathT:0,
  chase:[null,null],press:[null,null],cover:[null,null],shot:null,off:null,stats:{shots:[0,0],on:[0,0],pos:[0,0],fouls:[0,0],corners:[0,0]},prev:{},so:null,late:0,P:[]};
 for(const team of [0,1])for(let i=0;i<11;i++)W.P.push({id:team*11+i,team,i,role:SHAPE[i][2],fx:SHAPE[i][0],fz:SHAPE[i][1],num:NUM[i],name:o.names?.[team]?.[i]||"#"+NUM[i],
  x:0,z:0,y:0,vx:0,vz:0,h:sgn(team)*Math.PI/2,act:null,at:0,al:0,dir:1,cd:0,stun:0,tcd:0,run:0,yellow:0,ph:Math.random()*7,fast:rnd(.97,1.03)+(SHAPE[i][2]==="att"?.02:0),tx:0,tz:0,steer:0,th:0,imm:0});
 W.ctl=W.P[9];kickoff(W,0);return W}
const mates=(W,t)=>t===0?W.P.slice(0,11):W.P.slice(11);
const gkOf=(W,t)=>W.P[t*11];
const ev=(W,k,o={})=>W.ev.push({k,...o});
function act(p,a,len,dir=1){p.act=a;p.at=0;p.al=len;p.dir=dir}

/* ================= restarts ================= */
export function kickoff(W,team){Object.assign(W.ball,{x:0,y:R,z:0,vx:0,vy:0,vz:0,c:0});W.own=null;
 for(const p of W.P){const s=sgn(p.team),k=p.team===team;Object.assign(p,{act:null,stun:0,cd:0,y:0,vx:0,vz:0,run:0,imm:0});
  p.x=s*(p.role==="gk"?-HL+1.5:Math.min(-1.2,p.fx*32-13));p.z=p.fz*HW*.8;p.h=s*Math.PI/2;
  if(p.role==="att"&&!k&&p.i===9)p.x=-s*-10}
 const a=W.P[team*11+9],b=W.P[team*11+5];a.x=-sgn(team)*.5;a.z=.1;b.x=-sgn(team)*7;b.z=-7;
 restart(W,"kick",team,0,0,a)}
function restart(W,kind,team,x,z,taker){
 W.own=null;W.recv=null;W.shot=null;W.off=null;W.charge=0;W.buf=0;W.phase="set";Object.assign(W.ball,{x,y:R,z,vx:0,vy:0,vz:0,c:0});
 if(!taker){const L=mates(W,team).filter(p=>p.role!=="gk");
  if(kind==="goalkick")taker=gkOf(W,team);
  else if(kind==="pen")taker=W.P[team*11+9];
  else if(kind==="corner")taker=W.P[team*11+(z<0?8:10)];
  else taker=L.sort((a,b)=>hyp(a.x-x,a.z-z)-hyp(b.x-x,b.z-z))[0]}
 W.set={kind,team,x,z,taker,t:0,min:{kick:.5,throw:.8,goalkick:.9,free:1.2,corner:2.4,pen:1.8}[kind],aim:0};
 if(team===0)W.ctl=taker;else autoCtl(W,true);
 for(const p of W.P){if(p.act==="slide"||p.act==="dive"||p.act==="hold")p.act=null;p.imm=0;setSpot(W,p);
  /* nobody has to run across the whole pitch first */
  const far=kind==="corner"||kind==="pen"?(p===taker?7:15):p===taker?14:99,d=hyp(p.tx-p.x,p.tz-p.z);if(d>far){p.x=p.tx+(p.x-p.tx)*far/d;p.z=p.tz+(p.z-p.tz)*far/d}}
 ev(W,"set",{kind,team})}
/* where everybody goes while the ball is waiting */
function setSpot(W,p){const S=W.set,s=sgn(p.team),mine=p.team===S.team,bx=S.x,bz=S.z,ds=sgn(S.team);
 if(p===S.taker){const back=S.kind==="throw"?0:S.kind==="pen"?2.6:S.kind==="kick"?.5:1.1;
  if(S.kind==="corner"){p.tx=bx+ds*.5;p.tz=bz+Math.sign(bz)*.7}else if(S.kind==="throw"){p.tx=bx;p.tz=bz+Math.sign(bz)*.45}else{p.tx=bx-ds*back;p.tz=bz}return}
 if(S.kind==="kick"){p.tx=p.x;p.tz=p.z;return}
 if(p.role==="gk"){p.tx=s*(-HL+(S.kind==="pen"&&!mine?.15:S.kind==="corner"&&!mine?1:3));p.tz=0;return}
 if(S.kind==="pen"){p.tx=ds*(HL-BOX-2-(p.i%3)*1.6);p.tz=(p.i-5.5)*3.6+(mine?1:-1);return}
 if(S.kind==="corner"){const g=ds*HL,A=[[0,0],[-34,-10],[-13,4],[-11,-3],[-34,10],[-18,-8],[-22,3],[-19,9],[-7,-5],[-9,1],[-6,5]],D=[[0,0],[-3,-4],[-6,-1.5],[-6,3],[-3,4.5],[-11,-6],[-13,1],[-11,6],[-20,-10],[-34,0],[-20,10]];
  const q=(mine?A:D)[p.i];p.tx=g+q[0]*ds;p.tz=q[1]*(bz<0?1:-1);return}
 spot(W,p,mine);
 if(S.kind==="goalkick"){const x=p.tx*s;if(!mine)p.tx=s*clamp(x,-HL,HL-BOX-8);else p.tx=s*Math.max(-HL+8,x)}
 const d=hyp(p.tx-bx,p.tz-bz),far=mine?0:S.kind==="throw"?4:9;if(d<far){const k=far/Math.max(.1,d);p.tx=bx+(p.tx-bx)*k;p.tz=clamp(bz+(p.tz-bz)*k,-HW,HW)}
 if(mine&&S.kind==="throw"&&p.role!=="def"&&d<16){p.tx+=(bx-p.tx)*.35;p.tz+=(bz-p.tz)*.35}}

/* ================= kicking ================= */
function kick(W,p,vx,vy,vz,kind,o={}){const b=W.ball;W.own=null;W.last=p;Object.assign(b,{vx,vy,vz,c:o.c||0});p.cd=o.cd||.45;W.recv=null;W.shot=null;W.pathT=0;
 if(kind!=="throw"&&kind!=="head")act(p,"kick",.38,Math.random()<.5?1:-1);else act(p,kind,.45);
 /* offside is judged at the moment of the pass */
 W.off=null;if(W.lv.offside&&kind!=="throw"&&W.set?.kind!=="corner"&&W.set?.kind!=="goalkick"&&kind!=="shot"){const s=sgn(p.team),line=offLine(W,p.team);W.off={team:p.team,ids:mates(W,p.team).filter(q=>q!==p&&q.role!=="gk"&&q.x*s>Math.max(line,b.x*s,0)+.35).map(q=>q.id)}}
 ev(W,"kick",{kind,p,v:hyp(vx,vy,vz)})}
/* x (in the direction of attack) of the second last defender */
function offLine(W,team){const s=sgn(team);let a=-99,b=-99;for(const q of W.P)if(q.team!==team){const x=q.x*s;if(x>a){b=a;a=x}else if(x>b)b=x}return b}
/* the best team-mate in a direction; dx,dz = null lets the computer choose freely */
function openness(W,p,q){const b=W.ball,dx=q.x-b.x,dz=q.z-b.z,L=hyp(dx,dz)||1;let o=9;
 for(const e of W.P){if(e.team===p.team)continue;const k=clamp(((e.x-b.x)*dx+(e.z-b.z)*dz)/L/L,0,1),d=hyp(e.x-b.x-dx*k,e.z-b.z-dz*k)-k*L*.09;if(k>.08)o=Math.min(o,d)}
 return Math.max(0,o)}
function findMate(W,p,dx,dz,lob,maxD){let best=null,bs=-9;const s=sgn(p.team),L=hyp(dx,dz)||1,line=W.lv.offside?offLine(W,p.team):99;
 for(const q of mates(W,p.team)){if(q===p||(q.role==="gk"&&!(dx*s<-.8*L)))continue;const x=q.x+q.vx*.4-p.x,z=q.z+q.vz*.4-p.z,d=hyp(x,z);if(d<3||d>maxD)continue;
  const a=Math.acos(clamp((x*dx+z*dz)/d/L,-1,1));if(a>1.15)continue;
  const sc=2.2-a*2.4-Math.abs(d-(lob?26:13))*(lob?.02:.028)+Math.min(4,openness(W,p,q))*(lob?.05:.34)-(q.x*s>Math.max(line,W.ball.x*s)?1:0);if(sc>bs){bs=sc;best=q}}
 return best}
/* along the ground to a team-mate, a little ahead of where he runs */
function passTo(W,p,q,o={}){const b=W.ball,s=sgn(p.team);let tx=q.x,tz=q.z,v0=0;
 for(let i=0;i<3;i++){const d=hyp(tx-b.x,tz-b.z);v0=Math.sqrt(64+2*ROLL*d);const T=(v0-8)/ROLL;tx=clamp(q.x+q.vx*T*.85+(o.lead||0)*s,-HL+1,HL-1);tz=clamp(q.z+q.vz*T*.85,-HW+1,HW-1)}
 const e=(o.err||0),a=Math.atan2(tz-b.z,tx-b.x)+rnd(-e,e);p.h=Math.atan2(Math.cos(a),Math.sin(a));
 kick(W,p,Math.cos(a)*v0,0,Math.sin(a)*v0,"pass");W.recv=q;if(p.team===0)W.ctl=q}
/* through the air: to a team-mate, or to a place */
function lobTo(W,p,tx,tz,q,o={}){const b=W.ball;const y0=b.y,d0=hyp(tx-b.x,tz-b.z);let T=.75+d0*.028;if(q){tx=clamp(q.x+q.vx*T*.8,-HL+1.5,HL-1.5);tz=clamp(q.z+q.vz*T*.8,-HW+1,HW-1)}
 tx+=rnd(-1,1)*(o.err||0);tz+=rnd(-1,1)*(o.err||0);const d=hyp(tx-b.x,tz-b.z);T=(o.throw?.45:.75)+d*.028;const ye=o.head?1.85:.2;
 p.h=Math.atan2(tx-b.x,tz-b.z);kick(W,p,(tx-b.x)/T,(ye-y0)/T+G*T/2,(tz-b.z)/T,o.throw?"throw":"lob",{cd:.7});W.recv=q;if(q&&p.team===0)W.ctl=q}
function shoot(W,p,power,aim,o={}){const b=W.ball,s=sgn(p.team),gx=s*HL,g=hyp(gx-b.x,b.z),me=p.team===0,lv=W.lv,k=gkOf(W,1-p.team);
 /* aim: -1 … 1 across the goal, null = the emptier side */
 let z=aim===null||aim===undefined?(k.z>b.z*.1?-1:1)*(!me&&lv.fight?rnd(2.5,3.2):rnd(1.6,3)):clamp(aim*3.2,-3.6,3.6);
 let miss=me?(1.25-lv.help)*.9:lv.acc;miss*=clamp(g/20,.35,2.4);if(o.pen)miss*=me?.5:.45;if(o.head)miss*=1.25;
 z+=rnd(-1,1)*miss*.95;if(me&&lv.help>.5)z=clamp(z,-3.35,3.35);
 let y=.25+power*1.75+rnd(-.2,.5)*miss*.6;if(power>.9)y+=rnd(-.2,1.5)*(1.3-lv.help*.8);y=Math.max(.15,y);
 const v=(o.head?15:20)+power*11,d=hyp(gx-b.x,z-b.z),T=d/v,c=o.head||g<9?0:(z>b.z?-1:1)*rnd(1,5);
 p.h=Math.atan2(gx-b.x,z-b.z);kick(W,p,(gx-b.x)/T,(y-b.y)/T+G*T/2,(z-b.z)/T-c*T/2,o.head?"head":"shot",{c,cd:.6});
 W.lastShot={by:p,t:W.t};W.shot={team:p.team,by:p,t:0,done:false,react:(me?lv.gkr:lv.mgr)*rnd(.6,1.5),pen:!!o.pen};
 W.stats.shots[p.team]++;ev(W,"shot",{p,g})}
function clearIt(W,p){const s=sgn(p.team);lobTo(W,p,clamp(p.x+s*rnd(28,38),-HL+4,HL-8),clamp(p.z*.6+rnd(-14,14),-HW+4,HW-4),null)}

/* ================= the ball ================= */
function flyBall(b,dt){b.vy-=G*dt;b.vz+=b.c*dt;b.x+=b.vx*dt;b.y+=b.vy*dt;b.z+=b.vz*dt;
 if(b.y<R){b.y=R;if(b.vy<-1.6){b.vy*=-.52;b.vx*=.82;b.vz*=.82;b.c*=.3;return -b.vy}b.vy=0;b.c=0;const v=hyp(b.vx,b.vz),k=v>0?Math.max(0,v-ROLL*dt)/v:0;b.vx*=k;b.vz*=k}
 return 0}
function lookAhead(W){const q={...W.ball},L=W.path;L.length=0;for(let t=0;t<3.2;t+=.1){L.push([t,q.x,q.y,q.z]);for(let i=0;i<4;i++)flyBall(q,.025)}}
/* the first place where p can meet the ball */
function meet(W,p,sp){if(!W.path.length)lookAhead(W);let l=null;for(const q of W.path){l=q;if(q[2]>1.7)continue;if(hyp(q[1]-p.x,q[3]-p.z)-.6<=sp*q[0])break}return {t:l[0]+Math.max(0,hyp(l[1]-p.x,l[3]-p.z)-.6-sp*l[0])/sp,x:l[1],z:l[3]}}
const vmax=(W,p)=>SPRINT*p.fast*(p.team===1?W.lv.v*(1+fight(W)*.04):1)*W.power[p.team];

function gain(W,p,how){const b=W.ball,prev=W.last;
 if(W.off&&W.off.team===p.team&&W.off.ids.includes(p.id)){W.off=null;ev(W,"offside",{p});W.stats.fouls[p.team]++;restart(W,"free",1-p.team,clamp(p.x,-HL+3,HL-3),p.z);return false}
 W.off=null;if(W.shot&&W.shot.team!==p.team&&p.role!=="gk")ev(W,"block",{p});
 W.own=p;W.last=p;W.recv=null;W.shot=null;W.charge=0;p.th=rnd(.15,.35)+(p.team===1?W.lv.think*.7:0);p.run=0;b.c=0;if(p.team===0)W.ctl=p;
 if(prev&&prev.team!==p.team)ev(W,"turn",{p});
 if(p.role==="gk"&&Math.abs(p.x)>HL-BOX&&Math.abs(p.z)<BOXW){act(p,"hold",99);p.hold=0;ev(W,"caught",{p})}else if(how)ev(W,"trap",{p});
 return true}

/* ---------- a free ball: who gets it ---------- */
function loose(W,dt){const b=W.ball,sp=hyp(b.vx,b.vy,b.vz);let best=null,bd=9;
 for(const p of W.P){if(p.cd>0||p.stun>0||(p.act&&p.act!=="kick"&&p.act!=="trick"))continue;const d=hyp(p.x-b.x,p.z-b.z),gk=p.role==="gk"&&Math.abs(p.x)>HL-BOX-1&&Math.abs(p.z)<BOXW;
  if(gk&&d<1.25&&b.y<2.5&&!(W.shot&&W.shot.team!==p.team)){best=p;bd=0;break}
  if(p.role==="gk"&&W.shot&&W.shot.team!==p.team)continue;
  if(d<(W.recv===p?1.15:.9)&&b.y<2.45&&d<bd){bd=d;best=p}}
 if(!best)return;const p=best,s=sgn(p.team),g=hyp(s*HL-p.x,p.z);
 /* somebody is in the way of a hard shot */
 if(W.shot&&W.shot.team!==p.team&&p.role!=="gk"){p.cd=.4;if(Math.random()<.55){b.vx*=-rnd(.1,.35);b.vz=b.vz*.4+rnd(-6,6);b.vy=rnd(1,5);W.shot=null;W.last=p;W.pathT=0;ev(W,"block",{p})}return}
 if(b.y>1.15){
  /* high ball: a header at the goal, to a team-mate, or away */
  const want=p===W.ctl?W.buf>0||W.prev.shoot:g<14;
  if(g<17&&want&&Math.abs(p.z)<14){W.buf=0;W.charge=0;p.y=.35;shoot(W,p,rnd(.15,.55),p===W.ctl?aimZ(W):null,{head:true});return}
  if(p.x*s<-HL+18&&W.last?.team!==p.team){p.y=.35;act(p,"head",.45);W.last=p;W.recv=null;W.shot=null;p.cd=.6;b.vx=s*rnd(9,14);b.vz=rnd(-7,7);b.vy=rnd(3,6);W.pathT=0;ev(W,"kick",{kind:"head",p,v:12});return}
  if(b.y>1.75){if(sp>1){b.vx*=.25;b.vz*=.25;b.vy=1;p.y=.3;act(p,"head",.4);p.cd=.25;W.last=p;W.pathT=0;W.recv=p;ev(W,"trap",{p})}return}}
 if(gain(W,p,true)){/* a first-time shot when the button is already held */
  if(p===W.ctl&&W.buf>0&&g<30&&p.role!=="gk"){W.buf=0;shoot(W,p,.5,aimZ(W))}}}
const aimZ=W=>{const i=W.inp;return Math.abs(i.x)+Math.abs(i.z)>.25?clamp(i.z*1.15,-1,1):null};

/* ================= winning the ball ================= */
function duels(W,dt){const o=W.own,b=W.ball;if(!o)return;if(o.role==="gk"&&o.act==="hold")return;
 for(const p of W.P){if(p.team===o.team||p.stun>0||p.act==="dive")continue;const d=hyp(p.x-b.x,p.z-b.z);
  if(p.act==="slide"){if(p.at>.6)continue;const body=hyp(p.x-o.x,p.z-o.z);
   if(d<1.25&&o.imm<=0){if(p.team===0&&Math.random()<W.lv.dodge){/* he hops over the leg */o.imm=.8;continue}W.own=null;W.last=p;b.vx=p.vx*1.05;b.vz=p.vz*1.05;b.vy=1;o.stun=.7;act(o,"fall",.9);p.cd=.3;o.cd=.8;W.pathT=0;W.recv=null;W.charge=0;ev(W,"tackle",{p,slide:1});return}
   if(body<.95){foul(W,p,o);return}continue}
  const top=p.team===1&&W.lv.fight;if(p.role==="gk"&&d<(top?1.8:1.35)&&Math.abs(p.x)>HL-BOX&&(o.imm<=0||top)&&p.tcd<=0){p.tcd=top?.2:.5;if(Math.random()<(top?.9:.62)){o.stun=.5;o.cd=.6;gain(W,p);return}continue}
  if(d<(top?1.45:1.2)&&p.tcd<=0&&o.imm<=0){p.tcd=.42;const behind=Math.cos(turn(Math.atan2(o.x-p.x,o.z-p.z),o.h))>.3;let k=p.team===0?W.lv.mytk*(p===W.ctl?1.1:.8):W.lv.tk;if(behind)k*=top?.8:.55;if(hyp(o.vx,o.vz)>7)k*=1.15;
   act(p,"kick",.3);
   if(Math.random()<k){o.stun=.42;o.cd=.7;W.charge=0;if(Math.random()<.65){if(gain(W,p))ev(W,"tackle",{p})}else{W.own=null;W.last=p;W.recv=null;b.vx=Math.sin(p.h)*6+rnd(-3,3);b.vz=Math.cos(p.h)*6+rnd(-3,3);W.pathT=0;ev(W,"tackle",{p})}return}}}}
function foul(W,p,o){act(o,"fall",1.3);o.stun=1.3;W.stats.fouls[p.team]++;const s=sgn(o.team),pen=o.x*s>HL-BOX&&Math.abs(o.z)<BOXW;p.yellow++;ev(W,"foul",{p,o,pen});
 if(pen)restart(W,"pen",o.team,s*(HL-SPOT),0);else restart(W,"free",o.team,clamp(o.x,-HL+2,HL-2),clamp(o.z,-HW+1,HW-1))}
function slide(W,p){if(p.act||p.stun>0||p.cd>0)return false;act(p,"slide",1.05);const v=9.6;p.vx=Math.sin(p.h)*v;p.vz=Math.cos(p.h)*v;ev(W,"slide",{p});return true}
function trick(W,p){if(W.own!==p||p.act==="trick"||p.role==="gk")return false;act(p,"trick",.55,Math.random()<.5?1:-1);p.imm=p.team===0?.35+W.lv.trk*.5:.6;let n=0;for(const q of W.P)if(q.team!==p.team&&q.stun<=0&&hyp(q.x-p.x,q.z-p.z)<3&&Math.random()<(p.team===0?W.lv.trk:.7)){q.stun=.55;n++}ev(W,"trick",{p,n});return true}

/* ================= where players run without the ball ================= */
function spot(W,p,att){const s=sgn(p.team),b=W.ball,bx=b.x*s,cx=bx*.56+(att?7:-7);let x=cx+p.fx*(att?31:27),z=p.fz*HW*(att?.88:.62)+b.z*(att?.12:.36);
 if(p.role==="def")x=clamp(x,-HL+7,att?16:4);if(p.role==="mid"&&!att)x=Math.max(x,-HL+13);
 if(att){
  if(bx>26&&Math.abs(b.z)>10){/* the ball is on the wing: into the box */
   if(p.i===9){x=HL-7;z=Math.sign(b.z)*1.5}else if(p.role==="att"&&Math.sign(p.fz)!==Math.sign(b.z)){x=HL-8;z=-Math.sign(b.z)*5}else if(p.i===(b.z>0?5:7)){x=HL-15;z=0}}
  if(p.run>0){x+=11;z*=.72}
  x+=Math.sin(W.t*.5+p.ph)*2;z+=Math.cos(W.t*.43+p.ph*2)*2.4;
  if(p.role!=="def"){const line=Math.max(offLine(W,p.team),bx,0);x=Math.min(x,line-(W.lv.offside?.5:-1.5))}}
 else if(p.role!=="att"&&bx<14){/* stay between an opponent and the goal */
  let m=null,md=9;for(const q of W.P)if(q.team!==p.team&&q!==W.own&&q.role!=="gk"){const d=hyp(q.x-s*x,q.z-z);if(d<md){md=d;m=q}}
  if(m){const gx=-HL-m.x*s,gz=-m.z,L=hyp(gx,gz)||1;x+=(m.x*s+gx/L*1.7-x)*.7;z+=(m.z+gz/L*1.7-z)*.7}}
 p.tx=s*clamp(x,-HL+2,HL-2);p.tz=clamp(z,-HW+1,HW-1)}

function roles(W){const b=W.ball,o=W.own;
 for(const t of [0,1]){W.chase[t]=W.press[t]=W.cover[t]=null;const L=mates(W,t).filter(p=>p.role!=="gk"&&p.stun<=0&&p.act!=="slide");
  if(!o){if(W.recv&&W.recv.team===t)W.chase[t]=W.recv;else{let bt=99;for(const p of L){const m=meet(W,p,vmax(W,p)*.95).t+(p===W.last?.3:0);if(m<bt){bt=m;W.chase[t]=p}}}}
  else if(o.team!==t&&!(o.role==="gk"&&o.act==="hold")){const s=sgn(t),d=p=>hyp(p.x-b.x,p.z-b.z)+((p.x-b.x)*s>0?4:0);L.sort((a,c)=>d(a)-d(c));W.press[t]=L[0];if(t===0?W.prev.lob:W.lv.cover<6)W.cover[t]=L[1]}}
 /* now and then a forward runs into the space behind the defenders */
 if(o)for(const p of mates(W,o.team))if(p.role!=="gk"&&p.role!=="def"&&p!==o&&p.run<=0&&o.x*sgn(o.team)>-15&&Math.random()<(p.role==="att"?.09:.03))p.run=rnd(1.2,2.4)}
function autoCtl(W,force){const b=W.ball,o=W.own;
 if(o?.team===0){W.ctl=o;return}if(!o&&W.recv?.team===0){W.ctl=W.recv;return}
 let best=null,bd=99;for(const p of mates(W,0)){if(p.role==="gk"||p.stun>.2)continue;const d=o||force?hyp(p.x-b.x-(o?.vx||0)*.4,p.z-b.z-(o?.vz||0)*.4)+(p.x>b.x?3:0):meet(W,p,vmax(W,p)).t*7;if(d<bd){bd=d;best=p}}
 if(!best||best===W.ctl)return;const c=W.ctl,cd=hyp(c.x-b.x,c.z-b.z)+(c.x>b.x?3:0);if(force||c.role==="gk"||(W.swT<=0&&!c.act&&cd>(o?bd+7:bd+4))){W.ctl=best;W.swT=1}}
function switchCtl(W){const b=W.ball,L=mates(W,0).filter(p=>p.role!=="gk"&&p!==W.ctl&&p.stun<=0).sort((p,q)=>hyp(p.x-b.x,p.z-b.z)-hyp(q.x-b.x,q.z-b.z));W.ctl=L[0];W.swT=2.2;ev(W,"switch",{p:L[0]})}

/* ================= the computer with the ball ================= */
function think(W,p,dt){const s=sgn(p.team),lv=W.lv,b=W.ball;p.th-=dt;
 let near=99,nq=null;for(const q of W.P)if(q.team!==p.team&&q.stun<=0){const d=hyp(q.x-p.x,q.z-p.z);if(d<near){near=d;nq=q}}
 if(p.th<=0){p.th=lv.think*rnd(.7,1.3);const g=hyp(s*HL-p.x,p.z),front=Math.abs(p.z)<4+(HL-p.x*s)*.9;
  if(g<25&&front&&Math.random()<(lv.fight?/* waits for the better chance unless somebody is on him */g<13?1:near<2?g<19?.5:.12:g<17?.12:.01:lv.eager*(g<12?1:g<18?.7:.22))){shoot(W,p,clamp(rnd(.15,.75)+(g>18?.15:0),0,.95),null);return}
  if(near<3&&lv.trick&&p.imm<=0&&Math.random()<lv.trick*.35){trick(W,p);return}
  /* crosses from the wing */
  if(p.x*s>HL-17&&Math.abs(p.z)>12&&Math.random()<.6){const q=mates(W,p.team).filter(q=>q!==p&&q.x*s>HL-18&&Math.abs(q.z)<10)[0];if(q){lobTo(W,p,q.x,q.z,q,{err:lv.acc*.8,head:true});return}}
  let bq=null,bs=near<3.2?.2:near<6?1.3-lv.tk*1.7:2.1;
  for(const q of mates(W,p.team)){if(q===p||q.role==="gk")continue;const d=hyp(q.x-p.x,q.z-p.z);if(d<5||d>32)continue;if(lv.offside&&q.x*s>Math.max(offLine(W,p.team),b.x*s)+.2)continue;
   const sc=(q.x-p.x)*s*.055+Math.min(4,openness(W,p,q))*.5-Math.abs(d-14)*.02+rnd(-.5,.5);if(openness(W,p,q)>1.1&&sc>bs){bs=sc;bq=q}}
  if(bq){passTo(W,p,bq,{err:lv.acc*.02});return}
  if(near<2.6&&p.x*s<-HL+22){clearIt(W,p);return}
  /* which way to dribble */
  let best=-99;for(let i=-4;i<=4;i++){const a=i*.38,ca=Math.cos(a),gx=s*HL-p.x,gz=-p.z*(p.x*s>20?1:.35),L=hyp(gx,gz)||1,dx=(gx*ca-gz*Math.sin(a))/L,dz=(gx*Math.sin(a)+gz*ca)/L;let v=ca*1.4+Math.random()*.25;
   for(const q of W.P)if(q.team!==p.team){const ex=q.x-p.x,ez=q.z-p.z,f=ex*dx+ez*dz;if(f>0&&f<9){const w=Math.abs(ex*dz-ez*dx);if(w<2.6)v-=(1-w/2.6)*(1-f/9)*2.6}}
   if(Math.abs(p.z+dz*6)>HW-2)v-=1.6;if((p.x+dx*4)*s>HL-1)v-=1.2;if(v>best){best=v;p.dx=dx;p.dz=dz}}}
 const f=near<5||p.x*s>12?.97:.8;run(W,p,p.dx??s,p.dz??0,vmax(W,p)*f*.93,dt)}

/* ================= moving ================= */
function run(W,p,dx,dz,v,dt,face){const L=hyp(dx,dz);if(L>1e-3){dx/=L;dz/=L}else v=0;const ax=dx*v-p.vx,az=dz*v-p.vz,a=hyp(ax,az),m=(W.own===p?26:30)*dt;const k=a>m?m/a:1;p.vx+=ax*k;p.vz+=az*k;
 const sp=hyp(p.vx,p.vz);let h=face!==undefined?face:sp>.6?Math.atan2(p.vx,p.vz):p.h;p.h+=clamp(turn(p.h,h),-11*dt,11*dt)}
function goTo(W,p,x,z,v,dt,face){const dx=x-p.x,dz=z-p.z,d=hyp(dx,dz);run(W,p,dx,dz,d<.25?0:Math.min(v,d*3.2),dt,d<1.2?face:undefined)}
const eye=(W,p)=>Math.atan2(W.ball.x-p.x,W.ball.z-p.z);

function goalie(W,p,dt){const s=sgn(p.team),b=W.ball,o=W.own,gx=-s*HL,mine=p.team===0,lv=W.lv;
 if(o===p){p.hold+=dt;const me=mine&&W.ctl===p;
  if(p.act!=="hold"){/* the ball at his feet outside the box */clearIt(W,p);return}
  if(me){const i=W.inp;if(Math.abs(i.x)+Math.abs(i.z)>.25){run(W,p,i.x,i.z,3.5,dt);p.x=s*clamp(p.x*s,-HL+.6,-HL+BOX-1);p.z=clamp(p.z,-BOXW+1,BOXW-1)}else run(W,p,0,0,0,dt,s*Math.PI/2)}else run(W,p,s,0,p.hold<.8?1.5:0,dt);
  if(!mine&&lv.fight){/* the best keeper only throws to somebody who is really free, otherwise he kicks it far over everybody */if(p.hold<.7)return;const c=mates(W,p.team).filter(q=>q!==p).map(q=>[q,openness(W,p,q),hyp(q.x-p.x,q.z-p.z)]);let near=99;for(const q of W.P)if(q.team!==p.team)near=Math.min(near,hyp(q.x-p.x,q.z-p.z));
   const q=near>9?c.filter(q=>q[2]<34&&q[1]>4).sort((a,b)=>b[1]-a[1])[0]:null;p.act=null;if(q)passTo(W,p,q[0]);else{const f=c.filter(q=>q[2]>28).map(q=>[q[0],Math.min(...mates(W,0).map(e=>hyp(e.x-q[0].x,e.z-q[0].z)))]).sort((a,b)=>b[1]-a[1])[0];if(f)lobTo(W,p,f[0].x,f[0].z,f[0]);else clearIt(W,p)}return}
  if(p.hold>(me?5:1.5)){p.act=null;const q=mates(W,p.team).filter(q=>q!==p&&hyp(q.x-p.x,q.z-p.z)<34).map(q=>[q,openness(W,p,q)+rnd(0,1)]).sort((a,c)=>c[1]-a[1])[0];if(q&&q[1]>2.5)passTo(W,p,q[0]);else clearIt(W,p)}return}
 if(p.act==="save"){/* feet still, only a small step towards the ball */p.vx=0;p.vz=W.shot?clamp((b.z-p.z)*4,-2,2):0;return}if(p.act==="dive")return;
 /* any ball of the child that flies at the goal counts as a shot for the best keeper */
 if(!mine&&lv.fight&&!W.shot&&!o&&W.last?.team===0&&b.vx>7){const T=(gx-b.x)/b.vx;if(T>0&&T<1.2&&Math.abs(b.z+b.vz*T)<GW+.5&&b.y+b.vy*T-G*T*T/2<GH+.6)W.shot={team:0,by:W.last,t:0,done:false,react:lv.gkr}}
 const S=W.shot;if(S&&S.team!==p.team){S.t+=dt;
  /* where will it cross his line? A long shot gives him time to walk there, for a close one he has to dive */
  const T=Math.abs(b.vx)>1?(p.x-b.x)/b.vx:9;if(S.done||S.t<S.react){run(W,p,0,0,0,dt,eye(W,p));return}
  if(T<=0||T>3){run(W,p,0,0,0,dt,eye(W,p));return}
  const z=b.z+b.vz*T+b.c*T*T/2,dz=z-p.z,go=Math.min(T,.75);
  if(T>.75){/* back to the line, so that it cannot drop in behind him */goTo(W,p,gx+s*.5,clamp(z,-GW,GW),6.5,dt,eye(W,p));return}
  S.done=true;if(Math.abs(z)<GW+1){if(Math.abs(dz)>.8){act(p,"dive",!mine&&lv.fight?.8:1.25,Math.sign(dz));p.vz=Math.sign(dz)*Math.min((mine?lv.mgv:lv.gkv)*W.power[p.team],Math.abs(dz)/Math.max(.08,go)*1.25);p.vx=0;p.reach=clamp(Math.abs(dz)-.35,.4,3.6);p.z0=p.z}else act(p,"save",.95)}
  return}
 /* come out for a ball that is free in the box, or for a forward who is alone */
 const dist=hyp(b.x-gx,b.z),inBox=Math.abs(b.x-gx)<BOX-2&&Math.abs(b.z)<13;
 if(!o&&inBox&&b.y<2.4){const m=meet(W,p,7);let ot=99;for(const q of W.P)if(q.team!==p.team)ot=Math.min(ot,meet(W,q,vmax(W,q)).t);if(m.t<ot-.1||m.t<.35){goTo(W,p,m.x,m.z,7.4,dt,eye(W,p));return}}
 /* the best keeper throws himself at the feet of a forward who comes close */
 if(!mine&&lv.fight&&o?.team===0&&dist<9){goTo(W,p,b.x+o.vx*.12,b.z+o.vz*.12,9.5,dt,eye(W,p));return}
 let out=clamp(dist*.08,.6,1.5);if(o&&o.team!==p.team&&dist<17){let g=0;for(const q of W.P)if(q.team===p.team&&q!==p&&(q.x-o.x)*s<0)g++;if(g<2)out=dist*.45}
 const a=Math.atan2(b.z,(b.x-gx)*s);goTo(W,p,gx+s*Math.cos(a)*out,clamp(Math.sin(a)*out,-GW,GW),5.8,dt,eye(W,p))}
/* the keeper against a shot, checked while the ball passes him */
function saves(W,x0){const S=W.shot,b=W.ball;if(!S)return;const p=gkOf(W,1-S.team);if((x0-p.x)*(b.x-p.x)>0&&Math.abs(b.x-p.x)>.45)return;if(p.stun>0||p.cd>0&&!(p.team===1&&W.lv.fight))return;
 const dive=p.act==="dive",dz=b.z-p.z,sure=p.team===1&&W.lv.fight,more=p.team===1?(W.lv.gkx||0)+fight(W)*.3:0,reach=(dive?(dz*p.dir>-.4?1.0:.45):p.act==="save"?.85:.5)+more;if(Math.abs(dz)>reach||b.y>(dive?2.3:2.55)||Math.abs(b.x-p.x)>1.2)return;
 const v=hyp(b.vx,b.vy,b.vz);W.stats.on[S.team]++;W.last=p;p.cd=.25;
 if(sure||!dive&&v<27||Math.abs(dz)<.35&&Math.random()<.5){W.shot=null;ev(W,"save",{p,hold:1});p.act=null;p.cd=0;gain(W,p);return}
 W.shot=null;W.recv=null;b.c=0;{const past=Math.random()<.5;b.vx*=past?rnd(.25,.45):-rnd(.12,.32);b.vz=(Math.sign(dz)||1)*(past?Math.max(rnd(6,12),(GW+1-Math.abs(b.z))/Math.max(.1,(HL-Math.abs(b.x))/Math.max(1,Math.abs(b.vx)))):rnd(4,10))}b.vy=rnd(1,5);W.pathT=0;ev(W,"save",{p})}

/* ================= the child's player ================= */
function driveMe(W,p,dt){const i=W.inp,m=hyp(i.x,i.z),own=W.own===p,fast=i.sprint;
 if(!own&&m<.2){/* thumb off the stick: help a little */
  if(W.recv===p||(!W.own&&W.chase[0]===p)){const q=meet(W,p,vmax(W,p)*.95);goTo(W,p,q.x,q.z,vmax(W,p)*.95,dt,eye(W,p))}
  else if(W.own?.team===1){const o=W.own,gx=-HL-o.x,gz=-o.z,L=hyp(gx,gz)||1;goTo(W,p,o.x+gx/L*1.4,o.z+gz/L*1.4,RUN,dt,eye(W,p))}else{spot(W,p,false);goTo(W,p,p.tx,p.tz,RUN,dt,eye(W,p))}return}
 /* a pass is on its way to him: he goes to meet it, the stick only nudges him */
 if(!own&&W.recv===p){const q=meet(W,p,vmax(W,p)*.95),L=hyp(q.x-p.x,q.z-p.z)||1,k=W.lv.help>.5?.25:.45;if(L<.4&&q.t>.25)run(W,p,i.x,i.z,2,dt,eye(W,p));else run(W,p,(q.x-p.x)/L+i.x*k,(q.z-p.z)/L+i.z*k,vmax(W,p)*.95,dt);return}
 const v=(fast?SPRINT:RUN)*p.fast*W.power[0]*(own?W.lv.carry:1)*Math.min(1,.35+m*.75)*(p.act==="trick"?1.15:1)*(W.charge>0?.8:1);run(W,p,i.x,i.z,m<.2?0:v,dt)}

function buttons(W,dt){const i=W.inp,q=W.prev,c=W.ctl,own=W.own===c,down=k=>i[k]&&!q[k];W.buf=Math.max(0,W.buf-dt);W.trickCd=Math.max(0,W.trickCd-dt);W.swT-=dt;
 const hold=own&&c.act==="hold";
 if(own&&c.stun<=0){const m=hyp(i.x,i.z),dx=m>.25?i.x:Math.sin(c.h),dz=m>.25?i.z:Math.cos(c.h);W.tgt=findMate(W,c,dx,dz,false,hold?36:34);
  if(down("pass")||(W.want==="pass")){W.want=null;if(hold)c.act=null;if(W.tgt)passTo(W,c,W.tgt,{lead:W.tgt.run>0?1.5:0});else kick(W,c,dx/hyp(dx,dz)*13,0,dz/hyp(dx,dz)*13,"pass")}
  else if(down("lob")||(W.want==="lob")){W.want=null;if(hold)c.act=null;userLob(W,c,dx,dz)}
  else if(down("trick")&&W.trickCd<=0&&!hold){if(trick(W,c))W.trickCd=W.lv.rest}
  else if(hold){if(down("shoot")){c.act=null;clearIt(W,c)}}
  else if(i.shoot){if(down("shoot")||W.charge>0)W.charge=Math.min(1,W.charge+dt/.75);if(W.charge>=1){const pw=W.charge;W.charge=0;shoot(W,c,pw,aimZ(W))}}
  else if(W.charge>0){const pw=W.charge;W.charge=0;shoot(W,c,pw,aimZ(W))}}
 else{W.tgt=null;W.charge=0;if(down("shoot")){const o=W.own;W.buf=1;if(o&&o.team===1&&!(o.act==="hold")){/* slide towards the ball when it is close */const d=hyp(W.ball.x-c.x,W.ball.z-c.z);if(d<7)c.h=Math.atan2(W.ball.x+o.vx*.25-c.x,W.ball.z+o.vz*.25-c.z);slide(W,c)}}
  if(down("pass")){if(W.recv===c||W.chase[0]===c&&!W.own&&hyp(W.ball.x-c.x,W.ball.z-c.z)<3){W.want="pass";W.wantT=.8}else switchCtl(W)}
  if(W.want&&(W.wantT-=dt)<=0)W.want=null}
 W.prev={pass:i.pass,shoot:i.shoot,lob:i.lob,trick:i.trick}}
function userLob(W,c,dx,dz,o={}){const near=c.x>HL-24&&Math.abs(c.z)>9;let q=null;
 if(near)q=mates(W,0).filter(q=>q!==c&&q.role!=="gk"&&q.x>HL-19&&Math.abs(q.z)<11).sort((a,b)=>openness(W,c,b)-openness(W,c,a))[0];
 q=q||findMate(W,c,dx,dz,true,46);if(q)lobTo(W,c,q.x,q.z,q,{head:near,...o});else{const L=hyp(dx,dz)||1;lobTo(W,c,clamp(c.x+dx/L*26,-HL+3,HL-3),clamp(c.z+dz/L*26,-HW+3,HW-3),null,o)}}

/* ================= the ball is waiting ================= */
function setPiece(W,dt){const S=W.set,p=S.taker,i=W.inp,q=W.prev,down=k=>i[k]&&!q[k];S.t+=dt;let away=0;
 for(const m of W.P){if(m.act==="fall")continue;const d=hyp(m.tx-m.x,m.tz-m.z);if(m===p)away=d;const face=m===p?(S.kind==="throw"?(S.z>0?Math.PI:0):Math.atan2(S.x-m.x,S.z-m.z)):eye(W,m);goTo(W,m,m.tx,m.tz,m===p?9:SPRINT*1.05,dt,face)}
 if(p.act==="fall"&&p.at>.5){p.act=null;p.stun=0}
 if(S.kind==="throw"&&away<1)W.ball.y=2.1,W.ball.x=p.x,W.ball.z=p.z;
 const mine=S.team===0,m=hyp(i.x,i.z);W.tgt=null;
 if(mine){const dx=m>.25?i.x:S.kind==="corner"?-.2:S.kind==="kick"?-1:sgn(0)*1,dz=m>.25?i.z:S.kind==="throw"?-Math.sign(S.z):S.kind==="corner"?-Math.sign(S.z):S.kind==="kick"?-.6:0;S.dx=dx;S.dz=dz;if(S.kind!=="pen"&&S.kind!=="corner")W.tgt=findMate(W,p,dx,dz,false,S.kind==="throw"?22:36)}
 if(S.t<S.min||(away>1.2&&S.t<4)){W.prev={...i};return}
 S.ready=true;let go=null;
 if(mine){if(S.kind==="pen"){if(i.shoot&&(W.charge>0||down("shoot")))W.charge=Math.min(1,W.charge+dt/.9);if(W.charge>0&&(!i.shoot||W.charge>=1))go="shoot";else if(down("pass"))go="shoot"}
  else if(down("lob"))go="lob";else if(down("pass"))go=S.kind==="corner"?"lob":"pass";
  else if(i.shoot&&S.kind==="free"){if(down("shoot")||W.charge>0)W.charge=Math.min(1,W.charge+dt/.75);if(W.charge>=1)go="shoot"}else if(W.charge>0)go="shoot";else if(down("shoot"))go=S.kind==="kick"?"pass":"lob";
  if(!go&&S.t>S.min+(S.kind==="pen"?9:6))go=S.kind==="pen"?"shoot":S.kind==="corner"?"lob":"pass"}
 else if(S.t>S.min+(S.kind==="pen"?.8:.5)+(S.wait??=rnd(.1,.7)))go="ai";
 W.prev={pass:i.pass,shoot:i.shoot,lob:i.lob,trick:i.trick};if(!go)return;
 const pw=W.charge||.45;W.charge=0;W.phase="play";p.act=null;const b=W.ball,s=sgn(S.team),g=hyp(s*HL-S.x,S.z);ev(W,"taken",{kind:S.kind});
 const aiLob=()=>{const c=mates(W,p.team).filter(q=>q!==p&&q.role!=="gk");const t=S.kind==="corner"?c.sort((a,b)=>hyp(a.x-s*(HL-7),a.z)-hyp(b.x-s*(HL-7),b.z))[Math.floor(Math.random()*4)]:c.sort((a,b)=>openness(W,p,b)-openness(W,p,a))[0];lobTo(W,p,t.x,t.z,t,{err:mine?.5:W.lv.acc*.7,head:S.kind==="corner"})};
 if(S.kind==="throw"){const t=mine?(W.tgt||findMate(W,p,0,-Math.sign(S.z),false,40)):findMate(W,p,s*rnd(-.6,.8),-Math.sign(S.z),false,24)||findMate(W,p,0,-Math.sign(S.z),false,60);if(t)lobTo(W,p,t.x,t.z,t,{throw:true});else lobTo(W,p,p.x,p.z-Math.sign(S.z)*9,null,{throw:true})}
 else if(S.kind==="pen")penShot(W,p,mine?pw:rnd(.2,.75),mine?aimZ(W):null);
 else if(S.kind==="corner")aiLob();
 else if(go==="shoot"||go==="ai"&&S.kind==="free"&&g<27&&Math.random()<.7)shoot(W,p,go==="ai"?rnd(.3,.7):pw,mine?aimZ(W):null);
 else if(go==="lob"){userLob(W,p,S.dx,S.dz)}
 else if(go==="pass"){const t=W.tgt||findMate(W,p,s,0,false,60)||W.P[p.team*11+5];passTo(W,p,t)}
 else{/* the computer */const L=mates(W,p.team).filter(q=>q!==p&&q.role!=="gk"&&hyp(q.x-b.x,q.z-b.z)<(S.kind==="kick"?20:30)).map(q=>[q,openness(W,p,q)+rnd(0,1)]).sort((a,c)=>c[1]-a[1])[0];if(L&&L[1]>1.6||S.kind==="kick")passTo(W,p,L?L[0]:W.P[p.team*11+5]);else aiLob()}
 if(S.kind==="goalkick"&&W.recv===null&&W.ball.vy<1)W.ball.vy=0;p.cd=.9;W.set=null}

/* ---------- penalties ---------- */
/* the child's keeper dives where the stick points, the computer's keeper guesses */
function penShot(W,p,pw,aim){const k=gkOf(W,1-p.team);shoot(W,p,pw,aim??[-.8,.8,-.55,.55,0][Math.floor(Math.random()*5)],{pen:true});const S=W.shot;S.react=.06;S.done=true;
 const T=(k.x-W.ball.x)/W.ball.vx,z=W.ball.z+W.ball.vz*T+W.ball.c*T*T/2;let d;
 if(k.team===0){const i=W.inp;d=Math.abs(i.z)>.3?Math.sign(i.z):hyp(i.x,i.z)>.3?0:[-1,0,1][Math.floor(Math.random()*3)]}
 else{const right=Math.abs(z)<1?0:Math.sign(z);d=Math.random()<{easy:.1,normal:.2,hard:.32,legend:.45,pro:.85}[W.lv.id]?right:[-1,0,1][Math.floor(Math.random()*3)]}
 S.dive={d,z};k.pt=.08}
function penKeeper(W,dt){const S=W.shot;if(!S?.dive)return;const k=gkOf(W,1-S.team);if(k.pt>0){k.pt-=dt;if(k.pt<=0){const {d,z}=S.dive;if(d===0)act(k,"save",.7);else{act(k,"dive",1.25,d);k.z0=k.z;const right=Math.sign(z)===d&&Math.abs(z)>1;k.reach=right?clamp(Math.abs(z)-.45,.5,2.7):2.2;k.vz=d*6.4;k.vx=0}}}}
function startShootout(W){W.phase="so";W.so={res:[[],[]],team:Math.random()<.5?0:1,st:"line",t:0,win:null};W.recv=W.own=W.shot=null;ev(W,"shootout");soNext(W)}
function soNext(W){const O=W.so;O.st="line";O.t=0;Object.assign(W.ball,{x:HL-SPOT,y:R,z:0,vx:0,vy:0,vz:0,c:0});W.own=W.shot=W.recv=null;W.charge=0;
 /* both teams shoot at the goal on the right, so the keepers change places */
 for(const p of W.P){Object.assign(p,{act:null,stun:0,cd:0,vx:0,vz:0,y:0});p.x=5+(p.team?-1:1)*2;p.z=(p.i-5)*1.5;p.h=Math.PI/2}
 const n=O.res[O.team].length,k=W.P[O.team*11+[9,10,8,7,5,6,4,3,2,1][n%10]],g=gkOf(W,1-O.team);O.taker=k;k.x=HL-SPOT-3;k.z=-.6;g.x=HL-.2;g.z=0;g.h=-Math.PI/2;const o=gkOf(W,O.team);o.x=HL-BOX;o.z=BOXW-2;W.ctl=O.team===0?k:g;ev(W,"soTurn",{team:O.team,p:k})}
function shootout(W,dt){const O=W.so,b=W.ball,i=W.inp,q=W.prev,k=O.taker;O.t+=dt;
 if(O.st==="line"){let go=false;if(O.team===0){if(O.t>.6){if(i.shoot&&(W.charge>0||!q.shoot))W.charge=Math.min(1,W.charge+dt/.9);if(W.charge>0&&(!i.shoot||W.charge>=1))go=true;if(O.t>10)go=true}}else go=O.t>2.4;
  if(go){O.st="run";O.t=0;O.pw=W.charge||.45;O.aim=O.team===0?aimZ(W):null;W.charge=0}}
 else if(O.st==="run"){goTo(W,k,b.x-.5,b.z-.1,6,dt);if(O.t>.55){O.st="fly";O.t=0;/* shots always go to +x here */const t=k.team;soShot(W,k,O.pw,O.team===0?(aimZ(W)??O.aim):null)}}
 else if(O.st==="fly"){penKeeper(W,dt);const gk=gkOf(W,1-O.team);if(gk.act==="dive"&&Math.abs(gk.z-gk.z0)>=gk.reach)gk.vz*=1-Math.min(1,dt*14);const x0=b.x;let r=null;for(let n=0;n<2;n++){flyBall(b,dt/2)}soSave(W,x0);const e=edge(W,x0);if(e==="goal")r=1;else if(e||O.t>1.7||W.shot===null)r=0;if(W.shot===null&&r===null)r=0;
  if(r!==null){O.res[O.team].push(r);O.st="done";O.t=0;ev(W,"soResult",{team:O.team,ok:!!r});act(r?k:gkOf(W,1-O.team),"cheer",2)}}
 else{flyBall(b,dt);net(W);if(O.t>1.9){const [a,c]=O.res,la=a.length,lc=c.length,sa=a.reduce((x,y)=>x+y,0),sc=c.reduce((x,y)=>x+y,0);let win=null;
   if(la<=5&&lc<=5){if(sa>sc+Math.max(0,5-lc))win=0;else if(sc>sa+Math.max(0,5-la))win=1}if(win===null&&la===lc&&la>=5&&sa!==sc)win=sa>sc?0:1;
   if(win!==null){O.win=win;W.phase="full";ev(W,"full");return}O.team=1-O.team;soNext(W)}}
 W.prev={pass:i.pass,shoot:i.shoot,lob:i.lob,trick:i.trick}}
function soShot(W,k,pw,aim){const b=W.ball,lv=W.lv,me=k.team===0,a=aim??[-.8,.8,-.55,.55,0][Math.floor(Math.random()*5)];let z=clamp(a*3.2,-3.4,3.4)+rnd(-1,1)*(me?(1.2-lv.help)*.45:lv.acc*.4),y=.25+pw*1.75+(pw>.9?rnd(0,1.2)*(1.3-lv.help*.8):0);const T=SPOT/(20+pw*9);
 k.act=null;k.h=Math.PI/2;act(k,"kick",.38);b.vx=SPOT/T;b.vz=(z-b.z)/T;b.vy=(y-b.y)/T+G*T/2;b.c=0;W.last=k;const g=gkOf(W,1-k.team);W.shot={team:k.team,by:k,t:0,done:true,react:0,pen:true};
 let d;if(g.team===0){const i=W.inp;d=Math.abs(i.z)>.3?Math.sign(i.z):hyp(i.x,i.z)>.3?0:[-1,0,1][Math.floor(Math.random()*3)]}else{const right=Math.abs(z)<1?0:Math.sign(z);d=Math.random()<{easy:.1,normal:.2,hard:.32,legend:.45,pro:.85}[lv.id]?right:[-1,0,1][Math.floor(Math.random()*3)]}
 W.shot.dive={d,z};g.pt=.07;ev(W,"kick",{kind:"shot",p:k,v:26});ev(W,"shot",{p:k,g:SPOT})}
function soSave(W,x0){const S=W.shot,b=W.ball;if(!S)return;const p=gkOf(W,1-S.team);if((x0-p.x)*(b.x-p.x)>0)return;const dz=b.z-p.z;if(Math.abs(dz)>(p.act==="dive"?1:.8)||b.y>2.35)return;W.shot=null;b.vx*=-.25;b.vz=(Math.sign(dz)||1)*rnd(4,9);b.vy=rnd(1,4);ev(W,"save",{p})}

/* ================= goal posts, lines and nets ================= */
function edge(W,x0){const b=W.ball,s=Math.sign(b.x);
 if(Math.abs(b.x)>=HL&&Math.abs(x0)<HL){const pz=Math.abs(b.z);
  if(b.y<GH+.12&&Math.abs(pz-GW)<.16||pz<GW&&Math.abs(b.y-GH)<.14){if(!W.own){b.x=s*(HL-.05);b.vx*=-.55;if(Math.abs(pz-GW)<.16)b.vz+=Math.sign(b.z)*(pz<GW?-3:3);else b.vy=-Math.abs(b.vy)*.5+1;W.pathT=0;W.recv=null;if(W.shot)W.shot.done=true;ev(W,"post");return null}}
  if(pz<GW&&b.y<GH)return "goal";return "end"}
 if(Math.abs(b.z)>=HW)return "side";return null}
/* the net catches the ball */
export function net(W){const b=W.ball,s=Math.sign(b.x);if(Math.abs(b.x)<HL)return;if(Math.abs(b.z)<GW+.05&&b.y<GH+.05&&Math.abs(b.x)<HL+2.4){if(Math.abs(b.x)>HL+1.75){b.x=s*(HL+1.75);b.vx*=-.08;b.vz*=.3}if(Math.abs(b.z)>GW-.15){b.z=Math.sign(b.z)*(GW-.15);b.vz*=-.1}if(b.y>GH-.2){b.y=GH-.2;b.vy=Math.min(0,b.vy)}}}
function goal(W,s){const team=s>0?0:1,b=W.ball;W.score[team]++;if(W.shot)W.stats.on[team]++;let by=W.last,own=false;if(by.team!==team){const c=W.shot?.by||(W.lastShot&&W.t-W.lastShot.t<2.5?W.lastShot.by:null);if(c&&c.team===team)by=c;else own=true}
 const min=Math.min(W.half===1?45:90,Math.max(1,Math.ceil(W.clock)));W.goals.push({team,name:by.name,min,own});if(W.own){b.vx=W.own.vx;b.vz=W.own.vz}W.own=W.recv=W.shot=null;W.charge=0;W.phase="goal";W.gt=0;W.scorer=by;W.gteam=team;W.gown=own;ev(W,"goal",{team,p:by,own,min});for(const p of W.P)if(p.act==="hold"||p.act==="kick")p.act=null}

/* ================= one step ================= */
const IDLE={x:0,z:0};
export function step(W,dt,inp){W.inp=inp||IDLE;W.t+=dt;const b=W.ball;
 for(const p of W.P){p.cd=Math.max(0,p.cd-dt);p.stun=Math.max(0,p.stun-dt);p.tcd=Math.max(0,p.tcd-dt);p.run-=dt;p.imm=Math.max(0,p.imm-dt);if(p.act){p.at+=dt;if(p.at>=p.al&&p.act!=="hold")p.act=null}p.y=p.act==="head"?Math.max(0,Math.sin(clamp(p.at/.45,0,1)*Math.PI)*.45):0}
 if(W.phase==="so"){shootout(W,dt);move(W,dt);return}
 if(W.phase==="full"||W.phase==="half"){for(const p of W.P)run(W,p,0,0,0,dt);move(W,dt);if(!W.own){flyBall(b,dt);net(W)}return}
 if(W.phase==="goal"){W.gt+=dt;flyBall(b,dt);net(W);celebrate(W,dt);move(W,dt);if(W.gt>3.6){W.phase="wait";ev(W,"goalDone")}return}
 if(W.phase==="wait")return;
 if(W.phase==="set"){W.pathT=0;setPiece(W,dt);move(W,dt);return}
 /* ---- open play ---- */
 W.clock+=dt*90/W.secs;if(W.own)W.stats.pos[W.own.team]+=dt;
 if(!W.own&&(W.pathT-=dt)<=0){W.pathT=.1;lookAhead(W)}
 if((W.think-=dt)<=0){W.think=.1;roles(W);autoCtl(W)}
 buttons(W,dt);if(W.phase!=="play")return;
 const att=W.own?W.own.team:W.recv?W.recv.team:W.last?.team??0;
 for(const p of W.P){
  if(p.act==="slide"){const k=p.at<.55?1-dt*.8:1-dt*7;p.vx*=k;p.vz*=k;continue}
  if(p.act==="dive"){const gone=Math.abs(p.z-p.z0);if(gone>=p.reach)p.vz*=1-Math.min(1,dt*14);continue}
  if(p.act==="fall"){p.vx*=1-Math.min(1,dt*4);p.vz*=1-Math.min(1,dt*4);continue}
  if(p.stun>0){run(W,p,p.vx,p.vz,1.2,dt);continue}
  if(p.role==="gk"){goalie(W,p,dt);if(W.phase!=="play")return;continue}
  if(p===W.ctl){driveMe(W,p,dt);continue}
  if(p===W.own){think(W,p,dt);continue}
  const t=p.team,v=vmax(W,p);
  if(W.chase[t]===p&&!W.own){const m=meet(W,p,v*.95);goTo(W,p,m.x,m.z,v,dt,eye(W,p));continue}
  if(W.press[t]===p&&W.own||W.cover[t]===p&&W.own){const o=W.own,gx=-sgn(t)*HL-o.x,gz=-o.z,L=hyp(gx,gz)||1,d=hyp(o.x-p.x,o.z-p.z),lead=d*.09,lazy=t===0&&W.press[0]===p&&W.ctl!==p?.86:1,off=W.cover[t]===p?(t===1?W.lv.cover:2.2):.75;
   goTo(W,p,b.x+o.vx*lead+gx/L*off,b.z+o.vz*lead+gz/L*off,v*lazy,dt);
   if(t===1&&W.lv.slide&&!(W.lv.fight&&p.x>HL-BOX-4)&&d<2.6&&d>1.3&&hyp(o.vx,o.vz)>7&&Math.random()<W.lv.slide*dt*1.2){p.h=Math.atan2(b.x+o.vx*.25-p.x,b.z+o.vz*.25-p.z);slide(W,p)}continue}
  if(((W.t*60|0)+p.id)%6===0||p.tx===undefined)spot(W,p,att===t);const d=hyp(p.tx-p.x,p.tz-p.z);goTo(W,p,p.tx,p.tz,p.run>0?v:d>9?v*.9:v*.68,dt,eye(W,p))}
 penKeeper(W,dt);duels(W,dt);if(W.phase!=="play")return;move(W,dt);
 /* the ball */
 const x0=b.x,o=W.own;
 if(o){if(o.act==="hold"){const f=.38;b.x=o.x+Math.sin(o.h)*f;b.z=o.z+Math.cos(o.h)*f;b.y=1.12;b.vx=o.vx;b.vz=o.vz;b.vy=0}
  else{const v=hyp(o.vx,o.vz);W.dr=(W.dr||0)+dt*(3+v*.75);const f=.5+v*.045+(v>2?Math.abs(Math.sin(W.dr))*v*.05:0),tx=o.x+Math.sin(o.h)*f,tz=o.z+Math.cos(o.h)*f,k=1-Math.exp(-dt*20);const ox=b.x,oz=b.z;b.x+=(tx-b.x)*k;b.z+=(tz-b.z)*k;b.y+=(R-b.y)*k;b.vx=(b.x-ox)/dt;b.vz=(b.z-oz)/dt;b.vy=0;
   /* easier levels: the ball does not roll out at the side by accident */
   if(o.team===0&&W.lv.help>=.6||o.team===1){const m=HW-.35;if(Math.abs(o.z)>m-.3)o.z=Math.sign(o.z)*(m-.3);if(Math.abs(b.z)>m)b.z=Math.sign(b.z)*m;if(Math.abs(b.z)>GW-.3){const n=HL-.3;if(Math.abs(b.x)>n){b.x=Math.sign(b.x)*n;o.x=clamp(o.x,-n+.2,n-.2)}}}}}
 else{for(let n=0;n<2;n++){const xa=b.x,hit=flyBall(b,dt/2);if(hit>2.5)ev(W,"bounce",{v:hit});saves(W,xa);if(W.own)break}
  if(W.shot&&(hyp(b.vx,b.vz)<9||W.shot.t>2.5))W.shot=null;if(!W.own)loose(W,dt);if(W.phase!=="play")return}
 const e=edge(W,x0);
 if(e==="goal"){goal(W,Math.sign(b.x));return}
 if(e){const s=Math.sign(b.x),l=W.last?.team??0;if(W.shot&&e==="end")ev(W,"miss",{team:W.shot.team});
  if(e==="side"){restart(W,"throw",1-l,clamp(b.x,-HL+1,HL-1),Math.sign(b.z)*HW)}
  else{const def=s>0?1:0;if(l===def){W.stats.corners[1-def]++;restart(W,"corner",1-def,s*(HL-.3),Math.sign(b.z||1)*(HW-.3))}else restart(W,"goalkick",def,s*(HL-5.5),Math.sign(b.z||1)*5)}}
 /* time: the whistle waits for an attack that is close to goal */
 const lim=W.half===1?45:90;if(W.clock>=lim&&W.phase==="play"){W.late+=dt;const hot=W.shot||Math.abs(b.x)>HL-20;if(!hot||W.late>5){W.late=0;endHalf(W)}}}
function endHalf(W){W.own=W.recv=W.shot=null;W.charge=0;if(W.half===1){W.phase="half";ev(W,"half")}else if(W.cup&&W.score[0]===W.score[1])startShootout(W);else{W.phase="full";ev(W,"full")}}
export function secondHalf(W){W.half=2;W.clock=45;kickoff(W,1)}
/* stop early: counts as it stands */
export function stop(W){W.phase="full"}
function celebrate(W,dt){const p=W.scorer,s=sgn(W.gteam),cx=s*(HL-7),cz=(p.z>=0?1:-1)*(HW-7);
 for(const q of W.P){if(q.act==="dive"||q.act==="slide"){q.vx*=.9;q.vz*=.9;continue}
  if(q.team!==W.gteam||q.role==="gk"&&q!==p){run(W,q,0,0,0,dt);if(!q.act&&q.team!==W.gteam)act(q,"sad",9);else if(!q.act)act(q,"cheer",9);continue}
  if(q===p&&!W.gown){if(W.gt<1.5)goTo(W,q,cx,cz,8,dt);else{run(W,q,0,0,0,dt,0);if(q.act!=="party")act(q,"party",9)}}
  else{const a=q.i*.9,d=hyp(p.x-q.x,p.z-q.z);if(d>3.2+q.i*.15&&q.i>4)goTo(W,q,p.x+Math.sin(a)*2.6,p.z+Math.cos(a)*2.6,7.4,dt);else{run(W,q,0,0,0,dt,Math.atan2(p.x-q.x,p.z-q.z));if(!q.act&&W.gt>.4)act(q,"cheer",9)}}}}
function move(W,dt){const h=W.lv.fight&&W.own===W.P[11]&&W.own.act==="hold"?W.own:null;for(const p of W.P){p.x+=p.vx*dt;p.z+=p.vz*dt;if(h){/* the forwards have to leave the keeper alone */if(p===h)p.x=Math.min(p.x,HL-1);else if(p.team===0){const d=hyp(p.x-h.x,p.z-h.z);if(d<7){const k=Math.min(7-d,9*dt);p.x-=k*.9;p.z+=Math.sign(p.z-h.z||1)*k*.45}}}p.x=clamp(p.x,-HL-3,HL+3);p.z=clamp(p.z,-HW-2.2,HW+2.2)}
 for(let i=0;i<22;i++)for(let j=i+1;j<22;j++){const a=W.P[i],c=W.P[j],dx=c.x-a.x;if(dx>.8||dx<-.8)continue;const dz=c.z-a.z,d=hyp(dx,dz);if(d>=.8||d<1e-4||a.act==="dive"||c.act==="dive"||a.act==="slide"||c.act==="slide")continue;const k=(.8-d)/d*.5,wa=a===W.own?.5:1,wc=c===W.own?.5:1;a.x-=dx*k*wa;a.z-=dz*k*wa;c.x+=dx*k*wc;c.z+=dz*k*wc}}
