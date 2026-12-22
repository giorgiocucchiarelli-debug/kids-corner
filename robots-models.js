/* Robot Storm: the robots and the player's blasters, sculpted in code. Every robot faces +z; its left side is +x. */
import * as THREE from "./vendor/three-0.187.0.min.js";
import {merge} from "./race-cars.js?v=1797932400";

/* need = bolts collected in total */
export const SKINS=[
 {id:"aqua",en:"Aqua",de:"Aqua",need:0,paint:"#e8edf4",dark:"#27303f",glow:"#2fe6ff"},
 {id:"lava",en:"Lava",de:"Lava",need:0,paint:"#c9261f",dark:"#2a1a1c",glow:"#ff8a1f"},
 {id:"toxic",en:"Toxic",de:"Toxic",need:80,paint:"#2c3a2c",dark:"#151b16",glow:"#9dff2e"},
 {id:"galaxy",en:"Galaxy",de:"Galaxie",need:220,paint:"#4a2fb0",dark:"#161130",glow:"#ff5cf0"},
 {id:"arctic",en:"Arctic",de:"Arktis",need:480,paint:"#bfe4ff",dark:"#315a86",glow:"#ffffff"},
 {id:"gold",en:"Gold",de:"Gold",need:900,paint:"#f0b226",dark:"#3a2600",glow:"#ffe27a"}];

/* ---------- geometry helpers ---------- */
/* a box with soft edges, which catches the light much better than a sharp one */
export function bx(w,h,d,x=0,y=0,z=0,b=.04,rx=0,ry=0,rz=0){b=Math.min(b,w/2.2,h/2.2,d/2.2);const g=new THREE.BoxGeometry(w,h,d,3,3,3),p=g.getAttribute("position"),n=g.getAttribute("normal"),H=[w/2,h/2,d/2];
 for(let i=0;i<p.count;i++){const v=[p.getX(i),p.getY(i),p.getZ(i)],q=[],k=[];for(let a=0;a<3;a++){const s=Math.sign(v[a]),e=Math.abs(v[a])>H[a]*.7;q[a]=s*(H[a]-b);k[a]=e?s:0}
  /* corner vertices move onto the rounding, the others stay on their flat side */
  const N=[n.getX(i),n.getY(i),n.getZ(i)],outer=[0,1,2].filter(a=>N[a]===0&&k[a]);
  const d3=[...N];for(const a of outer)d3[a]=k[a];const l=Math.hypot(...d3);
  p.setXYZ(i,...[0,1,2].map(a=>{return (N[a]?N[a]*(H[a]-b):q[a])+d3[a]/l*b}));n.setXYZ(i,...d3.map(t=>t/l))}
 if(rx)g.rotateX(rx);if(ry)g.rotateY(ry);if(rz)g.rotateZ(rz);return g.translate(x,y,z)}
export const cy=(r1,r2,h,x,y,z,ax="y",s=16)=>{const g=new THREE.CylinderGeometry(r1,r2,h,s);if(ax==="x")g.rotateZ(Math.PI/2);if(ax==="z")g.rotateX(Math.PI/2);return g.translate(x,y,z)};
const ba=(r,x,y,z,sx=1,sy=1,sz=1)=>new THREE.SphereGeometry(r,18,12).scale(sx,sy,sz).translate(x,y,z);
const to=(r,t,x,y,z,ax="z",arc=6.2832)=>{const g=new THREE.TorusGeometry(r,t,8,28,arc);if(ax==="x")g.rotateY(Math.PI/2);if(ax==="y")g.rotateX(Math.PI/2);return g.translate(x,y,z)};
/* spike along +z */
const sp=(r,l,x,y,z,rx=0,ry=0,s=8)=>new THREE.ConeGeometry(r,l,s).rotateX(Math.PI/2).translate(0,0,l/2).rotateX(rx).rotateY(ry).translate(x,y,z);

const ST="#8b95a5",DK="#262b35",BK="#14171d";
/* ---------- two-legged robots; o changes the build ---------- */
function humanoid(o){const {A,B,E,w=1,t=1}=o,P=[],S=[1,-1];
 const torso=[[bx(.4*w,.2,.3,0,0,0),DK],[cy(.13*w,.17*w,.22,0,.13,0),BK],[to(.15*w,.025,0,.1,0,"y"),ST],[to(.15*w,.025,0,.17,0,"y"),ST],
  [bx(.74*w,.46*t,.46,0,.24+.23*t,0,.09),A],[bx(.5*w,.2*t,.12,0,.26+.3*t,.22,.05),B],[bx(.3*w,.13*t,.1,0,.27+.07*t,.23,.04),DK],
  [bx(.5*w,.42*t,.2,0,.26+.24*t,-.31,.06),DK],[cy(.07,.09,.3,.16*w,.36+.4*t,-.33),ST],[cy(.07,.09,.3,-.16*w,.36+.4*t,-.33),ST],[cy(.09,.11,.1,0,.26+.5*t,0),BK]];
 for(const s of S){torso.push([bx(.05,.3*t,.3,s*.37*w,.24+.2*t,0,.02),B],[bx(.13,.1,.2,s*.2*w,-.09,.06,.03),A]);for(let i=0;i<3;i++)torso.push([bx(.17*w,.018,.02,s*.2*w,.3+i*.045,.235,.005),BK])}
 const tg=[[o.core?cy(.12,.12,.05,0,.26+.3*t,.285,"z",20):bx(.1,.1,.03,0,.26+.31*t,.285,.02),E],[cy(.05,.05,.02,.16*w,.52+.4*t,-.33),E],[cy(.05,.05,.02,-.16*w,.52+.4*t,-.33),E]];
 P.push({n:"torso",at:[0,1,0],body:[...torso,...(o.torso||[])],glow:[...tg,...(o.torsoGlow||[])]});
 const hy=.38+.5*t;
 P.push({n:"head",p:"torso",at:[0,hy,.02],body:o.head||[[bx(.32,.27,.34,0,.06,0,.08),A],[bx(.26,.1,.08,0,-.04,.16,.03),DK],[bx(.29,.1,.04,0,.08,.16,.02),BK],[bx(.06,.1,.34,0,.2,0,.02),B],[cy(.05,.05,.38,0,.06,0,"x"),ST],[cy(.008,.012,.24,.17,.24,-.08),ST]],
  glow:o.headGlow||[[bx(.25,.055,.03,0,.08,.185,.012),E],[ba(.018,.17,.37,-.08),E]]});
 for(const s of S){const L=s>0,sx=s*(.37*w+.16);
  P.push({n:L?"armL":"armR",p:"torso",at:[sx,.24+.36*t,0],body:[[ba(.15,0,0,0),DK],[bx(.25,.24,.32,s*.05,.05,0,.08),A],[bx(.26,.05,.33,s*.055,-.02,0,.02),B],[cy(.07,.065,.3,s*.02,-.2,0),ST],[ba(.085,s*.02,-.35,0),BK],...(L?o.armL:o.armR)||[]],glow:(L?o.armLG:o.armRG)||[]});
  P.push({n:L?"legL":"legR",at:[s*.19*w,.94,0],body:[[ba(.11,0,0,0),BK],[bx(.2*o.lw,.4,.24*o.lw,0,-.22,0,.06),A],[bx(.21*o.lw,.06,.25*o.lw,0,-.34,0,.02),B],[cy(.075,.075,.22*o.lw,0,-.45,0,"x"),ST]],glow:[]});
  P.push({n:L?"shinL":"shinR",p:L?"legL":"legR",at:[0,-.45,0],body:[[bx(.16*o.lw,.16,.09,0,.01,.1*o.lw,.03),B],[bx(.18*o.lw,.36,.21*o.lw,0,-.2,-.01,.05),A],[cy(.03,.03,.3,.06,-.2,-.12*o.lw),ST],[bx(.23*o.lw,.12,.4*o.lw,0,-.43,.05,.04),DK],[bx(.2*o.lw,.07,.12,0,-.4,.2*o.lw,.03),B]],glow:[[bx(.05,.16,.015,0,-.2,.105*o.lw,.005),E]]})}
 return P}
const cannon=(s,r=.09,l=.5,E)=>({b:[[bx(.17,.17,.34,s*.02,-.36,.14,.05),DK],[cy(r,r,l,s*.02,-.36,.4,"z"),ST],[cy(r*1.3,r*1.3,.09,s*.02,-.36,.4+l/2,"z"),DK],[cy(r*1.25,r*1.25,.12,s*.02,-.36,.3,"z"),BK],[bx(.05,.08,.3,s*.02,-.26,.3,.02),DK]],g:[[cy(r*.8,r*.8,.02,s*.02,-.36,.45+l/2,"z"),E],[to(r*1.15,.014,s*.02,-.36,.45,"z"),E]]});

const DEF={
 /* fast hunter on raptor legs: runs in, leaps and claws */
 runner(){const A="#d4371f",B="#ffb02e",E="#ffe14a",P=[];
  const tail=[];for(let i=0;i<5;i++)tail.push([bx(.17-.028*i,.15-.022*i,.24,0,.06+i*.03,-.42-i*.22,.04),i%2?DK:A]);tail.push([sp(.04,.28,0,.2,-1.5,0,Math.PI),ST]);
  P.push({n:"torso",at:[0,.98,0],body:[[bx(.36,.34,.74,0,.06,0,.1),A],[bx(.22,.12,.62,0,.24,-.02,.04),B],[bx(.3,.16,.4,0,-.12,.06,.05),DK],[cy(.1,.12,.3,0,.2,.42,"z"),BK],...[0,1,2].map(i=>[sp(.045,.2,0,.28,.18-i*.2,-2.1),ST]),...tail,[bx(.42,.14,.24,0,.04,-.12,.05),DK]],glow:[[bx(.015,.05,.34,.185,.08,.04,.005),E],[bx(.015,.05,.34,-.185,.08,.04,.005),E]]});
  P.push({n:"head",p:"torso",at:[0,.3,.56],body:[[bx(.26,.2,.34,0,.03,.06,.07),A],[bx(.19,.12,.3,0,0,.3,.04),B],[bx(.17,.05,.3,0,-.1,.26,.02),DK],...[-.07,0,.07].map(x=>[sp(.015,.08,x,-.05,.42,1.5),"#f3f6fa"]),[sp(.04,.26,.09,.14,-.04,-.35,Math.PI),ST],[sp(.04,.26,-.09,.14,-.04,-.35,Math.PI),ST]],glow:[[bx(.02,.05,.12,.135,.06,.12,.008),E],[bx(.02,.05,.12,-.135,.06,.12,.008),E],[bx(.12,.025,.02,0,.075,.235,.008),E]]});
  for(const s of [1,-1]){const L=s>0;
   P.push({n:L?"armL":"armR",p:"torso",at:[s*.25,.04,.3],body:[[ba(.09,0,0,0),BK],[bx(.09,.28,.11,s*.03,-.12,.04,.03),A],[bx(.08,.09,.28,s*.03,-.25,.16,.03),DK],...[-.05,0,.05].map(x=>[sp(.026,.3,s*.03+x,-.25,.28,.18,x*2),"#dfe6ee"])],glow:[]});
   P.push({n:L?"legL":"legR",at:[s*.2,.98,-.06],body:[[ba(.12,0,0,0),BK],[bx(.17,.46,.26,0,-.16,.08,.07,-.55),A],[cy(.065,.065,.2,0,-.36,.2,"x"),ST]],glow:[]});
   P.push({n:L?"shinL":"shinR",p:L?"legL":"legR",at:[0,-.36,.2],body:[[bx(.1,.42,.12,0,-.13,-.12,.04,.75),DK],[cy(.05,.05,.15,0,-.28,-.26,"x"),ST],[bx(.08,.34,.09,0,-.43,-.19,.03,-.4),A],[bx(.2,.07,.24,0,-.585,-.06,.03),DK],...[-.07,.07].map(x=>[sp(.03,.16,x,-.59,.04,.1),"#dfe6ee"])],glow:[]})}
  return P},
 /* soldier with an arm cannon: circles, takes aim, shoots */
 gunner(){const E="#ff3b4e",c=cannon(-1,.085,.46,E);return humanoid({A:"#3e6fae",B:"#e9eef5",E,lw:1,
  armL:[[bx(.15,.15,.36,.02,-.36,.15,.05),"#3e6fae"],[bx(.16,.1,.14,.02,-.36,.37,.03),BK],[bx(.05,.52,.4,.13,-.32,.2,.02),"#e9eef5"],[bx(.02,.4,.28,.16,-.32,.2,.01),DK]],armLG:[[bx(.012,.3,.04,.172,-.32,.2,.004),E]],armR:c.b,armRG:c.g})},
 /* flying ball with two guns */
 drone(){const E="#b9ff3a",A="#e2a51b",P=[];const b=[[ba(.34,0,0,0),A],[to(.36,.05,0,0,0,"y"),DK],[cy(.24,.2,.14,0,.28,0),DK],[cy(.2,.1,.2,0,-.34,0),DK],[cy(.17,.17,.1,0,.02,.3,"z",20),BK],[cy(.012,.018,.34,0,.5,-.06),ST],[sp(.09,.42,0,.06,-.3,-.25,Math.PI),A]],g=[[ba(.115,0,.02,.34,1,1,.6),E],[ba(.028,0,.68,-.06),E],[cy(.13,.09,.03,0,-.45,0),E]];
  for(const s of [1,-1]){b.push([bx(.3,.06,.16,s*.48,.02,0,.02),ST],[cy(.17,.13,.2,s*.72,.04,0),DK],[to(.19,.035,s*.72,.1,0,"y"),A],[cy(.045,.045,.44,s*.36,-.2,.24,"z"),ST],[cy(.065,.065,.18,s*.36,-.2,.1,"z"),DK]);g.push([cy(.12,.05,.03,s*.72,-.07,0),E],[cy(.034,.034,.02,s*.36,-.2,.465,"z"),E])}
  P.push({n:"torso",at:[0,0,0],body:b,glow:g});return P},
 /* heavy walker with shoulder cannons */
 tank(){const E="#ff7a1f",A="#5d6b39",B="#d9b23a",a=cannon(1,.12,.4,E),b=cannon(-1,.12,.4,E);return humanoid({A,B,E,w:1.5,t:1.25,lw:1.5,armL:a.b,armLG:a.g,armR:b.b,armRG:b.g,
  torso:[1,-1].flatMap(s=>[[bx(.26,.26,.6,s*.33,1.0,-.04,.06),DK],[cy(.085,.085,.4,s*.33,1.0,.38,"z"),ST],[bx(.28,.06,.2,s*.33,1.14,-.1,.02),B]]),torsoGlow:[1,-1].map(s=>[cy(.065,.065,.02,s*.33,1.0,.59,"z"),E]),
  head:[[bx(.36,.22,.32,0,.02,.06,.08),A],[bx(.32,.09,.06,0,.04,.2,.02),BK],[bx(.4,.06,.2,0,.13,.02,.02),B]],headGlow:[[ba(.04,.08,.04,.23),E],[ba(.04,-.08,.04,.23),E]]})},
 /* the giant at the end */
 boss(){const E="#ff2f6d",A="#33363f",B="#c3182b",G="#e8b43c",c=cannon(-1,.13,.5,E);
  const T=[1,-1].flatMap(s=>[[bx(.4,.32,.5,s*.62,1.04,-.12,.07),B],[bx(.36,.26,.05,s*.62,1.04,.14,.02),BK],[sp(.07,.4,s*.76,1.12,-.1,-1.1,s*1.2),G],[bx(.12,.34,.34,s*.47,.4,.05,.04,0,0,s*.25),B]]),TG=[1,-1].flatMap(s=>[-.1,0,.1].flatMap(x=>[-.07,.07].map(y=>[cy(.036,.036,.03,s*.62+x,1.04+y,.165,"z",10),E])));
  T.push([to(.17,.04,0,.64,.27),G],[bx(.3,.34,.06,0,.12,.17,.03),B],[bx(.62,.12,.3,0,.96,-.18,.05),A]);
  return humanoid({A,B,E,w:1.35,t:1.25,lw:1.45,core:1,torso:T,torsoGlow:TG,
   head:[[bx(.34,.28,.34,0,.06,.04,.07),A],[bx(.36,.08,.36,0,.17,.03,.03),B],[bx(.24,.14,.08,0,-.05,.2,.03),G],[bx(.3,.08,.05,0,.08,.2,.02),BK],[sp(.055,.42,.15,.2,-.02,-1.05,.7),G],[sp(.055,.42,-.15,.2,-.02,-1.05,-.7),G],[sp(.04,.3,0,.2,.1,-1.3),G]],
   headGlow:[[bx(.1,.045,.03,.075,.09,.225,.01,0,0,.28),E],[bx(.1,.045,.03,-.075,.09,.225,.01,0,0,-.28),E]],
   armL:[[bx(.26,.26,.3,.02,-.4,.1,.07),B],[bx(.24,.22,.22,.02,-.4,.34,.06),DK],...[-.08,0,.08].map(x=>[bx(.065,.07,.18,.02+x,-.35,.5,.02,.5),ST]),[bx(.07,.07,.14,-.12,-.42,.42,.02),ST],[sp(.05,.22,.1,-.24,.08,-1.2),G]],armLG:[[bx(.02,.04,.22,.155,-.4,.1,.005),E]],
   armR:[...c.b,[bx(.26,.24,.26,-.02,-.36,.08,.07),B]],armRG:c.g})}
};
/* size, hit points of the body as [x, height, z, radius, weak spot], where shots leave, eye colour */
export const KIND={
 runner:{size:1,hit:[[0,.95,0,.46],[0,.55,0,.38],[0,1.32,.62,.26,1]],h:1.5,r:.5,eye:"#ffe14a",muz:[[0,1.2,.8]]},
 gunner:{size:1,hit:[[0,1.45,0,.46],[0,.95,0,.38],[0,.45,0,.34],[0,1.95,.02,.24,1]],h:2.1,r:.5,eye:"#ff3b4e",muz:[[-.55,1.26,.75]]},
 drone:{size:1.05,hit:[[0,0,0,.62],[0,.02,.36,.2,1]],h:.8,r:.6,eye:"#b9ff3a",muz:[[.38,-.2,.5],[-.38,-.2,.5]]},
 tank:{size:1.35,hit:[[0,1.65,0,.78],[0,1,0,.62],[0,.5,0,.55],[0,2.45,.1,.32,1]],h:2.7,r:.95,eye:"#ff7a1f",muz:[[.75,1.5,.9],[-.75,1.5,.9],[.33*1.35,2.7,.8],[-.33*1.35,2.7,.8]]},
 boss:{size:3.4,hit:[[0,5.4,0,2.1],[0,3.4,0,1.5],[1.2,1.5,0,1],[-1.2,1.5,0,1],[0,5.6,1.0,.75,1],[0,7.0,.2,.85,1]],h:8,r:2,eye:"#ff2f6d",muz:[[-2.4,4.1,2.6]]}};

const cache={};
export const bodyMat=new THREE.MeshStandardMaterial({vertexColors:true,metalness:.62,roughness:.34,envMapIntensity:1.15});
export const glowMat=new THREE.MeshBasicMaterial({vertexColors:true,toneMapped:false});
function geo(type){return cache[type]||(cache[type]=DEF[type]().map(q=>({...q,bodyG:merge(q.body),glowG:q.glow.length?merge(q.glow):null})))}
export function robot(type,{shadows=true}={}){const K=KIND[type],root=new THREE.Group(),b={},mat=bodyMat.clone(),gm=glowMat.clone();root.scale.setScalar(K.size);
 for(const q of geo(type)){const g=new THREE.Group();g.position.set(...q.at);g.userData.y=q.at[1];const m=new THREE.Mesh(q.bodyG,mat);m.castShadow=shadows;m.receiveShadow=shadows;g.add(m);if(q.glowG)g.add(new THREE.Mesh(q.glowG,gm));(q.p?b[q.p]:root).add(g);b[q.n]=g}
 return {type,root,b,mat,gm}}
/* walking, aiming and hitting; ph = steps, mv 0…1 how fast, at 0…1 attack wind-up, hit 0…1 white flash */
export function pose(m,o){const b=m.b,{t,ph,mv,at,pitch=0}=o,s=Math.sin(ph),c=Math.cos(ph);m.mat.emissive.setRGB(o.hit,o.hit*.9,o.hit*.75);if(o.stun>0)m.mat.emissive.setRGB(.1,.35+.2*Math.sin(t*40),.6);
 const g=(o.stun>0?.25:1)+at*1.4+Math.sin(t*5)*.08;m.gm.color.setScalar(Math.max(.1,g));
 if(m.type==="drone"){b.torso.rotation.set(mv*.25+pitch,0,Math.sin(t*2.3)*.12+(o.bank||0));return}
 const run=m.type==="runner",big=m.type==="boss"||m.type==="tank",A=(run?.85:big?.48:.62)*mv;
 b.legL.rotation.x=s*A;b.legR.rotation.x=-s*A;b.shinL.rotation.x=Math.max(0,-c)*A*(run?.8:1.1);b.shinR.rotation.x=Math.max(0,c)*A*(run?.8:1.1);
 b.torso.position.y=b.torso.userData.y+Math.abs(c)*.05*mv+Math.sin(t*2)*.008-(run?at*.25:0);b.torso.rotation.set((run?.05:.02)+mv*(big?.03:.1)+(o.stun>0?.3:0),c*.06*mv,s*(big?.045:.03)*mv);
 b.head.rotation.set(pitch*.6-(run?mv*.08:0),Math.sin(t*1.3)*.1*(1-at),0);
 if(run){const k=at*1.7;b.armL.rotation.x=-s*.4*mv-k;b.armR.rotation.x=s*.4*mv-k}
 else{b.armL.rotation.x=-s*A*.4+pitch-(o.punch||0)*1.6;b.armR.rotation.x=pitch-at*.05+(o.kick||0)*-.25;b.armR.rotation.z=0}}

/* ---------- the player's blasters, pointing to -z ---------- */
export function blaster(kind,s){const g=new THREE.Group(),M=s.paint,D=s.dark,E=s.glow,b=[],l=[];
 const glove=(x,y,z)=>{b.push([bx(.075,.085,.1,x,y,z,.03),D],[bx(.07,.07,.2,x,y-.045,z+.13,.03,-.35),M],[bx(.078,.03,.12,x,y-.02,z+.13,.01,-.35),D]);for(let i=0;i<4;i++)b.push([bx(.088,.018,.034,x,y+.028-i*.021,z-.035,.008),D])};
 if(kind===0){b.push([bx(.075,.1,.34,0,0,-.05,.02),M],[bx(.06,.05,.3,0,.065,-.08,.015),D],[cy(.024,.024,.26,0,.012,-.32,"z"),ST],[cy(.036,.03,.07,0,.012,-.45,"z"),D],[bx(.05,.12,.06,0,-.1,.06,.02,.25),D],[bx(.03,.04,.05,0,.105,-.02,.01),D],[bx(.06,.06,.12,0,-.055,-.16,.02),D]);
  l.push([bx(.079,.02,.2,0,.01,-.06,.006),E],[cy(.02,.02,.01,0,.012,-.488,"z"),E],...[0,1,2].map(i=>[to(.028,.005,0,.012,-.27-i*.05),E]),[bx(.012,.012,.03,0,.13,-.02,.004),E]);glove(0,-.1,.07);glove(-.005,-.09,-.17)}
 else if(kind===1){b.push([bx(.12,.11,.32,0,0,0,.025),M],[bx(.09,.04,.36,0,.07,-.06,.015),D],...[-.032,.032].flatMap(x=>[[cy(.03,.03,.34,x,.015,-.3,"z"),ST],[cy(.038,.038,.05,x,.015,-.46,"z"),D]]),[bx(.13,.06,.17,0,-.035,-.27,.02),D],[bx(.05,.12,.06,0,-.1,.08,.02,.25),D]);
  l.push(...[-.032,.032].map(x=>[cy(.024,.024,.01,x,.015,-.487,"z"),E]),...[0,1,2,3].map(i=>[bx(.124,.05,.014,0,.01,.1-i*.045,.004),E]));glove(0,-.1,.09);glove(0,-.085,-.27)}
 else{b.push([cy(.075,.075,.62,0,.04,-.1,"z",18),M],[cy(.09,.08,.08,0,.04,-.42,"z",18),D],[cy(.088,.088,.05,0,.04,-.12,"z",18),D],[cy(.07,.095,.1,0,.04,.24,"z",18),D],[bx(.05,.12,.06,0,-.08,.06,.02,.25),D],[bx(.05,.09,.05,0,-.06,-.2,.015),D],[bx(.03,.07,.1,-.085,.1,-.1,.01),D]);
  l.push([cy(.062,.062,.012,0,.04,-.462,"z",18),E],[to(.078,.007,0,.04,-.26),E],[to(.078,.007,0,.04,-.02),E],[bx(.012,.03,.05,-.102,.1,-.1,.004),E]);glove(0,-.09,.07);glove(0,-.09,-.19)}
 g.add(new THREE.Mesh(merge(b),new THREE.MeshStandardMaterial({vertexColors:true,metalness:.45,roughness:.36})),new THREE.Mesh(merge(l),glowMat.clone()));return g}
