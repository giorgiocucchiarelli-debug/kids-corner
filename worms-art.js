/* Wiggle Worms: everything that is drawn. All pictures are made in code once and then copied, which keeps old iPads fast. */
import {radius,bodyLen,at,RUSH} from "./worms-sim.js?v=1798358400";
const TAU=Math.PI*2,clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const canvas=(w,h=w)=>{const c=document.createElement("canvas");c.width=w;c.height=h;return c};

/* ================= the worms =================
   cols = colours along the body, run = segments per colour, mark = pattern on the segments, hat = what is on the head, need = candies to unlock */
export const SKINS=[
 {id:"apple",en:"Apple",de:"Apfel",need:0,cols:["#7ed957","#4fb83a"],run:4,hat:"leaf"},
 {id:"berry",en:"Berry",de:"Beere",need:0,cols:["#ff5d8f","#ffd1df"],run:3,hat:"bow"},
 {id:"bee",en:"Bee",de:"Biene",need:40,cols:["#ffc928","#33260f"],run:3,hat:"feelers"},
 {id:"ocean",en:"Shark",de:"Hai",need:100,cols:["#3f8ff0","#8fd0ff","#3f8ff0"],run:4,hat:"fin"},
 {id:"dino",en:"Dino",de:"Dino",need:180,cols:["#19b394","#ff9a3d"],run:5,mark:"spot",hat:"horns"},
 {id:"star",en:"Pop star",de:"Popstar",need:300,cols:["#2a2440","#e0312b","#2a2440","#f4f1ff"],run:3,mark:"star",hat:"fedora"},
 {id:"rainbow",en:"Unicorn",de:"Einhorn",need:450,cols:["#ff5a5a","#ff9f3d","#ffe14d","#5fd96b","#4db8ff","#a274ff"],run:2,hat:"unicorn"},
 {id:"dragon",en:"Gold dragon",de:"Golddrache",need:700,cols:["#ffcf3a","#e88a12","#ffef9e"],run:2,mark:"scale",hat:"dragon"}];
export const MAPS=[
 {id:"garden",icon:"🌻",en:"Garden",de:"Garten",a:"#74bf4a",b:"#69b341",out:"#2f6b2a",edge:"#4b9636",dot:"#ff8fb8"},
 {id:"candy",icon:"🍭",en:"Candy land",de:"Süßland",a:"#ffc4dc",b:"#ffb4d2",out:"#b14a8c",edge:"#ff7ab8",dot:"#fff"},
 {id:"night",icon:"🌙",en:"Night sky",de:"Nachthimmel",a:"#1d2350",b:"#1a1f48",out:"#0a0c22",edge:"#6b5bd6",dot:"#7cf0ff"}];

const shade=(hex,k)=>{const n=parseInt(hex.slice(1),16),f=v=>Math.round(clamp(k<0?v*(1+k):v+(255-v)*k,0,255));return `rgb(${f(n>>16)},${f(n>>8&255)},${f(n&255)})`};
const S=96;
function ball(col,mark){const c=canvas(S),x=c.getContext("2d"),r=S/2-2,g=x.createRadialGradient(S*.42,S*.36,2,S/2,S/2,r);
 g.addColorStop(0,shade(col,.5));g.addColorStop(.35,shade(col,.12));g.addColorStop(.72,col);g.addColorStop(1,shade(col,-.42));x.fillStyle=g;x.beginPath();x.arc(S/2,S/2,r,0,TAU);x.fill();
 if(mark==="spot"){x.fillStyle=shade(col,-.28);for(const [a,b,q] of [[.32,.4,7],[.64,.34,5],[.55,.66,8]]){x.beginPath();x.arc(S*a,S*b,q,0,TAU);x.fill()}}
 if(mark==="star"){x.fillStyle="#ffe58acc";star(x,S/2,S/2,S*.17);x.fill()}
 if(mark==="scale"){x.strokeStyle=shade(col,-.3);x.lineWidth=4;for(const q of [.2,.33]){x.beginPath();x.arc(S/2,S/2,S*q,.3,Math.PI-.3);x.stroke()}}
 return c}
function star(x,cx,cy,r,k=.45){x.beginPath();for(let i=0;i<10;i++){const a=i*Math.PI/5-Math.PI/2,q=i%2?r*k:r;x.lineTo(cx+Math.cos(a)*q,cy+Math.sin(a)*q)}x.closePath()}
for(const s of SKINS)s.balls=s.cols.map(c=>ball(c,s.mark));
const shadow=(()=>{const c=canvas(64),x=c.getContext("2d"),g=x.createRadialGradient(32,32,12,32,32,32);g.addColorStop(0,"#0006");g.addColorStop(.6,"#0004");g.addColorStop(1,"#0000");x.fillStyle=g;x.fillRect(0,0,64,64);return c})();
const glowOf=col=>{const c=canvas(64),x=c.getContext("2d"),g=x.createRadialGradient(32,32,3,32,32,32);g.addColorStop(0,"#fff");g.addColorStop(.25,shade(col,.35));g.addColorStop(.45,col);g.addColorStop(.52,col+"b0");g.addColorStop(1,col+"00");x.fillStyle=g;x.fillRect(0,0,64,64);return c};
const GLOW=SKINS.map(s=>glowOf(s.id==="star"?"#e0312b":s.cols[0])),YEL=glowOf("#ffd34c");

/* ================= food: sweets and fruit ================= */
const draws=[
 x=>{x.fillStyle="#e8232f";for(const [a,b] of [[22,42],[42,44]]){x.beginPath();x.arc(a,b,12,0,TAU);x.fill()}x.fillStyle="#fff9";for(const [a,b] of [[18,38],[38,40]]){x.beginPath();x.arc(a,b,3.5,0,TAU);x.fill()}x.strokeStyle="#3f8a2e";x.lineWidth=4;x.beginPath();x.moveTo(22,31);x.quadraticCurveTo(28,14,40,10);x.moveTo(42,33);x.quadraticCurveTo(42,18,40,10);x.stroke();x.fillStyle="#58b947";x.beginPath();x.ellipse(47,12,9,5,.3,0,TAU);x.fill()},
 x=>{x.fillStyle="#ff4d5e";x.beginPath();x.moveTo(32,58);x.bezierCurveTo(6,42,8,16,32,20);x.bezierCurveTo(56,16,58,42,32,58);x.fill();x.fillStyle="#ffe9a0";for(const [a,b] of [[22,30],[33,34],[43,29],[27,42],[38,45]]){x.beginPath();x.ellipse(a,b,1.8,2.8,0,0,TAU);x.fill()}x.fillStyle="#4caf3f";for(const a of [-.9,0,.9]){x.save();x.translate(32,18);x.rotate(a);x.beginPath();x.ellipse(0,-5,5,9,0,0,TAU);x.fill();x.restore()}},
 x=>{x.fillStyle="#d79a55";x.beginPath();x.arc(32,32,24,0,TAU);x.arc(32,32,8,0,TAU,true);x.fill();x.fillStyle="#ff86bd";x.beginPath();x.arc(32,31,20,0,TAU);x.arc(32,31,10,0,TAU,true);x.fill();["#fff","#7cf0ff","#ffe14d","#8bea7a"].forEach((c,i)=>{x.fillStyle=c;for(let j=0;j<3;j++){const a=i*.5+j*2.1;x.save();x.translate(32+Math.cos(a)*15,31+Math.sin(a)*15);x.rotate(a*3);x.fillRect(-3,-1.2,6,2.6);x.restore()}})},
 x=>{x.fillStyle="#45c4ff";for(const s of [-1,1]){x.beginPath();x.moveTo(32+s*13,32);x.lineTo(32+s*28,20);x.lineTo(32+s*28,44);x.fill()}x.beginPath();x.arc(32,32,15,0,TAU);x.fill();x.strokeStyle="#fff";x.lineWidth=5;x.beginPath();x.arc(24,32,16,-.7,.7);x.stroke()},
 x=>{x.fillStyle="#ff9f2e";x.beginPath();x.arc(32,34,20,0,TAU);x.fill();x.fillStyle="#ffc56b";x.beginPath();x.arc(26,28,6,0,TAU);x.fill();x.fillStyle="#4caf3f";x.beginPath();x.ellipse(40,13,10,5,-.4,0,TAU);x.fill()},
 x=>{x.fillStyle="#c98b4d";x.beginPath();x.arc(32,32,22,0,TAU);x.fill();x.fillStyle="#e0a868";x.beginPath();x.arc(30,30,18,0,TAU);x.fill();x.fillStyle="#5b3115";for(const [a,b] of [[24,24],[38,26],[31,37],[20,36],[42,40]]){x.beginPath();x.arc(a,b,3.8,0,TAU);x.fill()}},
 x=>{const c=["#ff5a5a","#ffe14d","#5fd96b","#4db8ff","#c77dff"];x.strokeStyle="#fff";x.lineWidth=5;x.beginPath();x.moveTo(36,40);x.lineTo(50,61);x.stroke();c.forEach((k,i)=>{x.fillStyle=k;x.beginPath();x.moveTo(30,26);x.arc(30,26,19,i*TAU/5,(i+1)*TAU/5);x.fill()});x.fillStyle="#fff";x.beginPath();x.arc(30,26,4,0,TAU);x.fill()},
 x=>{x.fillStyle="#8b5bd6";for(const [a,b] of [[20,24],[32,22],[44,24],[26,35],[38,35],[32,46]]){x.beginPath();x.arc(a,b,8.5,0,TAU);x.fill()}x.fillStyle="#c9b0ff";for(const [a,b] of [[18,21],[30,19],[42,21],[24,32],[36,32]]){x.beginPath();x.arc(a,b,2.4,0,TAU);x.fill()}x.fillStyle="#4caf3f";x.beginPath();x.ellipse(38,10,9,5,-.3,0,TAU);x.fill()},
 x=>{x.fillStyle="#ffcf2e";star(x,32,33,27,.5);x.fill();x.strokeStyle="#e08a12";x.lineWidth=3;x.lineJoin="round";x.stroke();x.fillStyle="#fff8";x.beginPath();x.arc(26,27,5,0,TAU);x.fill()}];
/* a thin pale rim keeps the food visible on every map */
const FOOD=draws.map(f=>{const a=canvas(64);f(a.getContext("2d"));const c=canvas(72),x=c.getContext("2d");const w=canvas(64),y=w.getContext("2d");y.drawImage(a,0,0);y.globalCompositeOperation="source-in";y.fillStyle="#fff";y.fillRect(0,0,64,64);
 for(let i=0;i<8;i++)x.drawImage(w,4+Math.cos(i*TAU/8)*2.5,4+Math.sin(i*TAU/8)*2.5);x.drawImage(a,4,4);return c});
const PICO={magnet:["#e0312b","🧲"],shield:["#3b82f6","🛡️"],double:["#8b3fd6","2×"]};
const POW=Object.fromEntries(Object.entries(PICO).map(([k,[c,t]])=>{const v=canvas(112),x=v.getContext("2d"),g=x.createRadialGradient(44,38,4,56,56,46);g.addColorStop(0,"#fff");g.addColorStop(.35,shade(c,.5));g.addColorStop(1,c);x.fillStyle=g;x.beginPath();x.arc(56,56,46,0,TAU);x.fill();x.lineWidth=6;x.strokeStyle="#fff";x.stroke();x.font="800 46px 'Baloo 2',system-ui";x.textAlign="center";x.textBaseline="middle";x.fillStyle="#fff";x.strokeStyle="#0006";x.lineWidth=5;if(t==="2×")x.strokeText(t,56,60);x.fillText(t,56,60);return [k,v]}));

/* ================= the ground ================= */
function ground(m){const c=canvas(512),x=c.getContext("2d");x.fillStyle=m.a;x.fillRect(0,0,512,512);let seed=7;const R=()=>(seed=(seed*16807)%2147483647)/2147483647;
 /* drawn on all sides, so that the tile has no seams */
 const wrap=(px,py,f)=>{for(const dx of [-512,0,512])for(const dy of [-512,0,512]){x.save();x.translate(px+dx,py+dy);f();x.restore()}};
 if(m.id==="night"){for(let i=0;i<5;i++){const g=x.createRadialGradient(0,0,0,0,0,130),k=["#5b3fc433","#2c6bd433","#b0408f2b"][i%3];g.addColorStop(0,k);g.addColorStop(1,"#0000");wrap(R()*512,R()*512,()=>{x.fillStyle=g;x.fillRect(-130,-130,260,260)})}
  for(let i=0;i<90;i++){const q=.6+R()*1.5,a=.3+R()*.6;wrap(R()*512,R()*512,()=>{x.globalAlpha=a;x.fillStyle="#fff";x.beginPath();x.arc(0,0,q,0,TAU);x.fill()})}
  for(let i=0;i<5;i++){const q=5+R()*4;wrap(R()*512,R()*512,()=>{x.globalAlpha=.55;x.fillStyle="#ffe9a0";star(x,0,0,q,.35);x.fill()})}}
 else{for(let i=0;i<4;i++)for(let j=0;j<4;j++)if((i+j)%2){x.fillStyle=m.b;x.fillRect(i*128,j*128,128,128)}
  if(m.id==="garden"){for(let i=0;i<60;i++){const s=.7+R()*.7;wrap(R()*512,R()*512,()=>{x.strokeStyle="#4f983866";x.lineWidth=3;x.lineCap="round";x.beginPath();x.moveTo(-5*s,0);x.lineTo(-8*s,-9*s);x.moveTo(0,0);x.lineTo(0,-13*s);x.moveTo(5*s,0);x.lineTo(8*s,-9*s);x.stroke()})}
   for(let i=0;i<9;i++){const k=["#ffffffb0","#ffe98ab0","#ffc0dcb0"][i%3];wrap(R()*512,R()*512,()=>{x.fillStyle=k;for(let j=0;j<5;j++){x.beginPath();x.arc(Math.cos(j*TAU/5)*5,Math.sin(j*TAU/5)*5,4,0,TAU);x.fill()}x.fillStyle="#e8a020";x.beginPath();x.arc(0,0,3,0,TAU);x.fill()})}}
  else for(let i=0;i<60;i++){const k=["#ffffff90","#ff8fc270","#a7e6ff90","#fff0a890"][i%4],a=R()*6;wrap(R()*512,R()*512,()=>{x.rotate(a);x.strokeStyle=k;x.lineWidth=5;x.lineCap="round";x.beginPath();x.moveTo(-6,0);x.lineTo(6,0);x.stroke()})}}
 return c}
const tiles={};const tile=m=>tiles[m.id]||(tiles[m.id]=ground(m));

/* ================= heads ================= */
const HATS={
 leaf(x){x.strokeStyle="#6b4420";x.lineWidth=.14;x.beginPath();x.moveTo(-.35,0);x.lineTo(-.75,.12);x.stroke();x.fillStyle="#3f9e35";x.beginPath();x.ellipse(-.95,-.12,.42,.2,.5,0,TAU);x.fill()},
 bow(x){x.fillStyle="#7a35c9";for(const s of [-1,1]){x.beginPath();x.moveTo(-.5,0);x.lineTo(-.85,s*.62);x.lineTo(-.18,s*.6);x.closePath();x.fill()}x.fillStyle="#b57bff";x.beginPath();x.arc(-.5,0,.17,0,TAU);x.fill()},
 feelers(x){x.strokeStyle="#33260f";x.lineWidth=.1;for(const s of [-1,1]){x.beginPath();x.moveTo(.5,s*.25);x.quadraticCurveTo(1.1,s*.3,1.4,s*.75);x.stroke();x.fillStyle="#33260f";x.beginPath();x.arc(1.4,s*.75,.15,0,TAU);x.fill()}},
 fin(x){x.fillStyle="#2468c4";x.beginPath();x.moveTo(.1,0);x.quadraticCurveTo(-.5,-.2,-1.15,0);x.quadraticCurveTo(-.5,.2,.1,0);x.fill();for(const s of [-1,1]){x.beginPath();x.moveTo(-.1,s*.85);x.lineTo(-.85,s*1.5);x.lineTo(-.7,s*.7);x.fill()}},
 horns(x){x.fillStyle="#fff3cf";for(const [a,b] of [[.75,0],[.1,.55],[.1,-.55]]){x.beginPath();x.moveTo(a-.25,b-.16);x.lineTo(a+.5,b*1.05);x.lineTo(a-.25,b+.16);x.fill()}x.fillStyle="#ff9a3d";for(let i=0;i<3;i++){x.beginPath();x.ellipse(-.35-i*.32,0,.2,.13,0,0,TAU);x.fill()}},
 fedora(x){x.fillStyle="#111017";x.beginPath();x.ellipse(-.25,0,.78,.95,0,0,TAU);x.fill();x.fillStyle="#fff";x.beginPath();x.ellipse(-.3,0,.5,.6,0,0,TAU);x.fill();x.fillStyle="#24222e";x.beginPath();x.ellipse(-.33,0,.44,.54,0,0,TAU);x.fill();x.fillStyle="#111017";x.fillRect(-.7,-.05,.7,.1)},
 unicorn(x){["#ff5a5a","#ffe14d","#5fd96b","#4db8ff","#a274ff"].forEach((c,i)=>{x.fillStyle=c;x.beginPath();x.ellipse(-.25-i*.26,(i%2?1:-1)*.14,.26,.2,0,0,TAU);x.fill()});x.fillStyle="#fff4c4";x.beginPath();x.moveTo(.35,-.2);x.lineTo(1.65,0);x.lineTo(.35,.2);x.fill();x.strokeStyle="#f0a830";x.lineWidth=.07;for(let i=0;i<3;i++){x.beginPath();x.moveTo(.6+i*.28,-.15+i*.035);x.lineTo(.7+i*.28,.14-i*.035);x.stroke()}},
 dragon(x){x.fillStyle="#b5420f";for(const s of [-1,1]){x.beginPath();x.moveTo(-.1,s*.5);x.quadraticCurveTo(-.7,s*.7,-1.35,s*1.15);x.quadraticCurveTo(-.9,s*.4,-.45,s*.2);x.fill()}for(let i=0;i<3;i++){x.beginPath();x.moveTo(.2-i*.35,-.16);x.lineTo(-.25-i*.35,0);x.lineTo(.2-i*.35,.16);x.fill()}}};
function crown(x){x.fillStyle="#ffd34c";x.strokeStyle="#b36b00";x.lineWidth=.07;x.lineJoin="round";x.beginPath();x.moveTo(-.2,-.62);x.lineTo(-1,-.72);x.lineTo(-.68,-.32);x.lineTo(-1.15,0);x.lineTo(-.68,.32);x.lineTo(-1,.72);x.lineTo(-.2,.62);x.closePath();x.fill();x.stroke();x.fillStyle="#e0312b";x.beginPath();x.arc(-.45,0,.12,0,TAU);x.fill()}
/* look = where the eyes look (world angle), mouth 0…1 open */
export function head(x,s,px,py,r,ang,o={}){x.save();x.translate(px,py);x.rotate(ang);x.scale(r*1.12,r*1.12);
 x.save();x.rotate(-ang);x.drawImage(s.balls[0],-1,-1,2,2);x.restore();
 const m=o.mouth||0;if(m>0){x.fillStyle="#7a1020";x.beginPath();x.ellipse(.82,0,.2,.12+.42*m,0,0,TAU);x.fill();x.fillStyle="#ff7a8a";x.beginPath();x.ellipse(.78,0,.1,.06+.22*m,0,0,TAU);x.fill()}
 else{x.strokeStyle="#0007";x.lineWidth=.08;x.lineCap="round";x.beginPath();x.arc(.42,0,.46,-.75,.75);x.stroke()}
 if(o.lead)crown(x);else HATS[s.hat]?.(x);
 const l=(o.look??ang)-ang,lx=Math.cos(l)*.15,ly=Math.sin(l)*.15;
 for(const k of [-1,1]){x.fillStyle="#fff";x.strokeStyle="#0005";x.lineWidth=.05;x.beginPath();x.arc(.3,k*.47,.37,0,TAU);x.fill();x.stroke();if(o.blink){x.fillStyle=s.cols[0];x.beginPath();x.arc(.3,k*.47,.38,0,TAU);x.fill();continue}
  x.fillStyle="#15121c";x.beginPath();x.arc(.3+lx,k*.47+ly,.21,0,TAU);x.fill();x.fillStyle="#fff";x.beginPath();x.arc(.36+lx,k*.47+ly-.07,.075,0,TAU);x.fill()}
 x.restore()}

const P={x:0,y:0},pts=new Float32Array(1200);
function drawWorm(x,w,V,lead,t){const r=radius(w.mass),L=bodyLen(w.mass),s=SKINS[w.skin],gap=r*.42;let n=0;
 for(let d=gap;d<L&&n<600;d+=gap){at(w,d,P);pts[n*2]=P.x;pts[n*2+1]=P.y;n++}
 const see=(a,b)=>a>V.x0-r*2&&a<V.x1+r*2&&b>V.y0-r*2&&b<V.y1+r*2;
 const size=i=>{const e=n-1-i;return r*(e<9?.42+.58*e/9:1)};
 for(let i=n-1;i>=0;i-=2){const a=pts[i*2],b=pts[i*2+1];if(see(a,b)){const q=size(i)*1.25;x.drawImage(shadow,a-q+r*.18,b-q+r*.32,q*2,q*2)}}
 const glow=w.boost||w.shield>0;if(glow){x.globalCompositeOperation="lighter";x.globalAlpha=.32;const img=w.shield>0?POWGLOW:GLOW[w.skin];for(let i=n-1;i>=0;i-=4){const a=pts[i*2],b=pts[i*2+1];if(see(a,b)){const q=r*2.1;x.drawImage(img,a-q,b-q,q*2,q*2)}}x.globalCompositeOperation="source-over"}
 x.globalAlpha=w.shield>0?.62+.2*Math.sin(t*9):1;
 for(let i=n-1;i>=0;i--){const a=pts[i*2],b=pts[i*2+1];if(!see(a,b))continue;const q=size(i);x.drawImage(s.balls[Math.floor((i+1)/s.run)%s.balls.length],a-q,b-q,q*2,q*2)}
 if(see(w.x,w.y))head(x,s,w.x,w.y,r,w.ang,{look:w.want,mouth:w.chew>0?.5+.5*Math.sin(t*40):w.boost?.35:0,lead,blink:(t+w.wig)%3.7<.12});
 x.globalAlpha=1;
 if(!w.me&&see(w.x,w.y)){const f=Math.max(13,15/V.z);x.font=`700 ${f}px "Baloo 2",system-ui,sans-serif`;x.textAlign="center";x.lineWidth=f*.22;x.strokeStyle="#0008";x.fillStyle="#fff";x.lineJoin="round";x.strokeText(w.name,w.x,w.y-r*1.5-6);x.fillText(w.name,w.x,w.y-r*1.5-6)}}
const POWGLOW=glowOf("#5fb4ff");

/* ================= little effects ================= */
export function makeFX(){const L=[],T=[];return {
 pop(x,y,skin,n=22){for(let i=0;i<n;i++){const a=Math.random()*TAU,v=60+Math.random()*260;L.push({x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v,t:0,l:.5+Math.random()*.5,g:skin,s:8+Math.random()*14})}},
 text(x,y,s,c="#fff",big=1){T.push({x,y,s,c,t:0,big});if(T.length>14)T.shift()},
 clear(){L.length=T.length=0},
 step(dt){for(let i=L.length-1;i>=0;i--){const p=L[i];p.t+=dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.vx*=1-3*dt;p.vy*=1-3*dt;if(p.t>p.l)L.splice(i,1)}for(let i=T.length-1;i>=0;i--)if((T[i].t+=dt)>1)T.splice(i,1)},
 draw(x,z){x.globalCompositeOperation="lighter";for(const p of L){const k=1-p.t/p.l,q=p.s*k*1.6;x.globalAlpha=k;x.drawImage(p.g<0?YEL:GLOW[p.g],p.x-q,p.y-q,q*2,q*2)}x.globalCompositeOperation="source-over";
  x.textAlign="center";x.lineJoin="round";for(const p of T){const f=(20*p.big)/z;x.globalAlpha=Math.min(1,(1-p.t)*2);x.font=`800 ${f}px "Baloo 2",system-ui,sans-serif`;x.lineWidth=f*.22;x.strokeStyle="#0009";x.fillStyle=p.c;x.strokeText(p.s,p.x,p.y-p.t*46/z);x.fillText(p.s,p.x,p.y-p.t*46/z)}x.globalAlpha=1}}}

/* ================= the whole picture ================= */
export function draw(x,W,cam,w,h,map,fx,t,lead){const z=cam.z,V={x0:cam.x-w/2/z,x1:cam.x+w/2/z,y0:cam.y-h/2/z,y1:cam.y+h/2/z,z},R=W.lv.R;
 x.save();x.translate(w/2,h/2);x.scale(z,z);x.translate(-cam.x,-cam.y);
 if(!map.pat)map.pat=x.createPattern(tile(map),"repeat");x.fillStyle=map.pat;x.fillRect(V.x0,V.y0,V.x1-V.x0,V.y1-V.y0);
 /* the hedge around the garden */
 const far=Math.max(Math.hypot(V.x0,V.y0),Math.hypot(V.x1,V.y0),Math.hypot(V.x0,V.y1),Math.hypot(V.x1,V.y1));
 if(far>R-40){x.beginPath();x.arc(0,0,far+50,0,TAU);x.arc(0,0,R,0,TAU,true);x.fillStyle=map.out;x.fill();
  const n=Math.round(TAU*R/46),st=TAU/n;for(let i=0;i<n;i++){const a=i*st,px=Math.cos(a)*(R+20),py=Math.sin(a)*(R+20);if(px<V.x0-50||px>V.x1+50||py<V.y0-50||py>V.y1+50)continue;x.fillStyle=map.out;x.beginPath();x.arc(px,py+4,33,0,TAU);x.fill();x.fillStyle=map.edge;x.beginPath();x.arc(px,py-2,29,0,TAU);x.fill();if(i%3===0){x.fillStyle=map.dot;x.beginPath();x.arc(px,py-4,8,0,TAU);x.fill()}}
  if(W.lv.wall){x.strokeStyle=`rgba(255,60,60,${.55+.3*Math.sin(t*5)})`;x.lineWidth=8;x.beginPath();x.arc(0,0,R-4,0,TAU);x.stroke()}}
 for(const f of W.food){if(f.x<V.x0-30||f.x>V.x1+30||f.y<V.y0-60||f.y>V.y1+30)continue;const k=Math.min(1,f.age*4)*(1+.09*Math.sin(t*4+f.x)),q=f.r*k;
  if(f.glow){const g=q*1.75;x.drawImage(GLOW[f.skin],f.x-g,f.y-g,g*2,g*2)}else{const y=f.fall?f.y-Math.max(0,1-f.age*3)*50:f.y;x.drawImage(FOOD[f.s],f.x-q*1.35,y-q*1.35,q*2.7,q*2.7)}}
 for(const p of W.pow){const q=27*(1+.08*Math.sin(t*5));x.drawImage(YEL,p.x-q*1.9,p.y-q*1.9,q*3.8,q*3.8);x.drawImage(POW[p.k],p.x-q,p.y-q,q*2,q*2)}
 const ws=W.worms.filter(w=>w.alive).sort((a,b)=>a.mass-b.mass);for(const w of ws)drawWorm(x,w,V,w===lead,t);
 fx.draw(x,z);x.restore()}

/* minimap: the garden from above */
export function minimap(c,W){const x=c.getContext("2d"),s=c.width,k=(s/2-6)/W.lv.R;x.clearRect(0,0,s,s);x.fillStyle="#0b1020a0";x.strokeStyle="#ffffff80";x.lineWidth=4;x.beginPath();x.arc(s/2,s/2,s/2-3,0,TAU);x.fill();x.stroke();
 for(const p of W.pow){x.fillStyle="#ffd34c";star(x,s/2+p.x*k,s/2+p.y*k,10);x.fill()}
 for(const w of W.worms){if(!w.alive)continue;x.strokeStyle=w.me?"#fff":SKINS[w.skin].cols[0];x.lineWidth=w.me?7:4+radius(w.mass)*.06;x.lineCap="round";x.beginPath();const L=bodyLen(w.mass),q=Math.max(30,L/12);for(let d=0;d<=L;d+=q){at(w,d,P);x.lineTo(s/2+P.x*k,s/2+P.y*k)}x.stroke();if(w.me){x.fillStyle="#ff3b4e";x.beginPath();x.arc(s/2+w.x*k,s/2+w.y*k,7,0,TAU);x.fill()}}}

/* a small curled worm for the menu */
export function portrait(s,W=220,H=150){const c=canvas(W,H),x=c.getContext("2d"),n=30;x.save();for(let i=n;i>0;i--){const u=i/n,px=W*.72-u*W*.6,py=H*.5+Math.sin(u*7.2)*H*.22*Math.min(1,u*3),q=H*.17*(i>n-7?.45+.55*(n-i)/7:1);x.drawImage(s.balls[Math.floor(i/s.run)%s.balls.length],px-q,py-q,q*2,q*2)}head(x,s,W*.74,H*.5,H*.18,0,{});x.restore();return c.toDataURL()}
export {RUSH};
