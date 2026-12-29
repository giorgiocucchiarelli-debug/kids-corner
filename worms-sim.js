/* Wiggle Worms: the rules, without any drawing, so they can be tested without a browser.
   A worm is a head (x, y, ang) and the trail it has crawled along (tr, one point every STEP pixels, newest last).
   A worm whose head touches another worm's body turns into food. Everybody can crawl over their own body. */
export const STEP=4;
const TAU=Math.PI*2,clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),rnd=(a,b)=>a+Math.random()*(b-a),pick=a=>a[Math.floor(Math.random()*a.length)];
export const turnTo=(a,b)=>{const d=(b-a)%TAU;return d>Math.PI?d-TAU:d<-Math.PI?d+TAU:d};

/* ================= difficulty =================
   time seconds per round (0 = no clock, the round lasts until the lives are gone), lives, R size of the garden, bots, v speed, safe = the child only bounces and never turns into food,
   auto = the worm looks for food by itself while nobody steers, wall = the hedge is dangerous, look = how far ahead (s) the
   others see trouble, slip = how often they miss it, bold = share of worms that try to cut you off, calm = they stay out of your way,
   big = the largest worm at the start, coins = candy multiplier; only on the top levels:
   grow = new worms arrive with up to this share of the child's size, so that the others keep up, hunger = share of its size a worm
   above 150 loses per second, so that hiding in a circle or being far ahead does not last, wise = they also see where heads are going,
   and hunt in packs from both sides, fair = the child gets no small advantages */
export const LEVELS=[
 {id:"mini",icon:"🐣",time:150,lives:0,R:900,bots:5,v:105,safe:1,auto:1,look:.5,slip:.4,bold:0,calm:1,big:25,coins:1},
 {id:"easy",icon:"🐛",time:0,lives:5,R:1250,bots:7,v:128,look:.65,slip:.2,bold:0,calm:1,big:50,coins:1.2},
 {id:"normal",icon:"🐍",time:0,lives:3,R:1600,bots:10,v:150,look:.8,slip:.1,bold:.25,big:120,coins:1.6},
 {id:"hard",icon:"🔥",time:0,lives:3,R:1800,bots:13,v:170,wall:1,look:.95,slip:.05,bold:.3,big:170,grow:.15,hunger:.003,coins:2.2},
 {id:"champ",icon:"🏆",time:0,lives:2,R:1750,bots:16,v:188,wall:1,look:1.1,slip:.02,bold:.65,big:300,grow:.25,hunger:.004,wise:1,coins:3},
 {id:"pro",icon:"👑",time:0,lives:2,R:1650,bots:19,v:210,wall:1,look:1.25,slip:0,bold:1,big:450,grow:.8,hunger:.007,wise:1,fair:1,coins:5}];
export const NAMES=["Wilma","Schnuffi","Noodle","Zappel","Spaghetti","Rudi","Wobble","Krümel","Pickle","Lotte","Jelly","Flitzi","Biscuit","Kringel","Zigzag","Mimi","Turbo","Brezel","Pudding","Socke"];
export const POWERS={magnet:10,shield:7,double:12};
export const RUSH=30; /* candy rain in the last seconds of a round with a clock … */
export const RAIN={every:120,lasts:20}; /* … and now and then in a round without one */

export const radius=m=>10+Math.min(26,Math.sqrt(m)*.9);
export const bodyLen=m=>70+4.4*Math.pow(m,.84);

/* ================= the world ================= */
export function makeWorld(lv,{skins=8,mySkin=0}={}){
 const W={lv,t:0,left:lv.time||Infinity,rain:false,lives:lv.lives,food:[],pow:[],worms:[],ev:[],me:null,kills:0,peak:0,over:false,nextPow:6,wait:0,
  max:Math.min(900,Math.round(Math.PI*lv.R*lv.R/13500)),names:[...NAMES].sort(()=>Math.random()-.5),grid:makeGrid(lv.R)};
 W.me=worm(W,{me:true,skin:mySkin,mass:12,x:0,y:0,ang:-Math.PI/2});W.worms.push(W.me);W.me.shield=3;
 for(let i=0;i<lv.bots;i++){const s=place(W,320);W.worms.push(worm(W,{name:W.names[i%W.names.length],skin:(mySkin+1+i%(skins-1))%skins,mass:rnd(10,12+lv.big*Math.pow(Math.random(),1.6)),...s}))}
 while(W.food.length<W.max)addFood(W);
 rebuild(W);return W}
function worm(W,o){const w={mass:12,skin:0,name:"",me:false,want:o.ang||0,boost:false,shield:0,magnet:0,double:0,think:Math.random()*.2,bold:Math.random()<W.lv.bold,side:Math.random()<.5?-1:1,wig:Math.random()*9,back:0,bump:0,tr:[],rem:0,drip:0,chew:0,age:0,alive:true,...o};
 const n=Math.ceil(bodyLen(w.mass)/STEP)+4;for(let i=n;i>=0;i--)w.tr.push(w.x-Math.cos(w.ang)*i*STEP,w.y-Math.sin(w.ang)*i*STEP);return w}
/* a free spot: the best of some random ones; away = distance to keep from the child */
function place(W,away){let best=null,bd=-1;for(let i=0;i<24;i++){const a=rnd(0,TAU),q=Math.sqrt(Math.random())*(W.lv.R-160),x=Math.cos(a)*q,y=Math.sin(a)*q;let d=1e9;
  for(const w of W.worms){if(!w.alive)continue;for(let j=w.tr.length-2;j>=0;j-=40)d=Math.min(d,Math.hypot(w.tr[j]-x,w.tr[j+1]-y));if(w.me&&Math.hypot(w.x-x,w.y-y)<away)d=Math.min(d,1)}
  if(d>bd){bd=d;best={x,y}}if(d>400)break}
 return {...best,ang:Math.atan2(-best.y,-best.x)+rnd(-.8,.8)}}
function addFood(W,o){const a=rnd(0,TAU),q=Math.sqrt(Math.random())*(W.lv.R-30),big=Math.random()<.08;
 W.food.push({x:Math.cos(a)*q,y:Math.sin(a)*q,v:big?4:1,s:Math.floor(Math.random()*8),glow:0,r:big?15:10,age:0,vx:0,vy:0,...o})}

/* point at distance d behind the head */
export function at(w,d,o){const n=w.tr.length/2-1,f=(d-w.rem)/STEP;if(f<=0){const k=w.rem?clamp(d/w.rem,0,1):0;o.x=w.x+(w.tr[2*n]-w.x)*k;o.y=w.y+(w.tr[2*n+1]-w.y)*k;return o}
 const i=Math.min(n-1,Math.floor(f)),k=Math.min(1,f-i),a=2*(n-i),b=a-2;o.x=w.tr[a]+(w.tr[b]-w.tr[a])*k;o.y=w.tr[a+1]+(w.tr[b+1]-w.tr[a+1])*k;return o}

/* ---------- body points in squares, so that only near ones are checked ---------- */
const CELL=90;
function makeGrid(R){const n=Math.ceil((2*R+400)/CELL);return {n,off:n*CELL/2,head:new Int32Array(n*n),next:new Int32Array(6000),x:new Float32Array(6000),y:new Float32Array(6000),w:new Array(6000),i:new Int32Array(6000),c:0}}
const P={x:0,y:0};
function rebuild(W){const g=W.grid;g.head.fill(-1);g.c=0;for(const w of W.worms){if(!w.alive)continue;const r=radius(w.mass),L=bodyLen(w.mass);
  for(let d=0,i=0;d<L&&g.c<6000;d+=r*.9,i++){at(w,d,P);const cx=clamp(Math.floor((P.x+g.off)/CELL),0,g.n-1),cy=clamp(Math.floor((P.y+g.off)/CELL),0,g.n-1),c=cy*g.n+cx,k=g.c++;g.x[k]=P.x;g.y[k]=P.y;g.w[k]=w;g.i[k]=i;g.next[k]=g.head[c];g.head[c]=k}}}
/* first body point of another worm that is nearer than fa*(own radius)+fb*(its radius) */
function touch(W,self,x,y,ra,fb){const g=W.grid,m=ra+40,x0=clamp(Math.floor((x-m+g.off)/CELL),0,g.n-1),x1=clamp(Math.floor((x+m+g.off)/CELL),0,g.n-1),y0=clamp(Math.floor((y-m+g.off)/CELL),0,g.n-1),y1=clamp(Math.floor((y+m+g.off)/CELL),0,g.n-1);
 for(let cy=y0;cy<=y1;cy++)for(let cx=x0;cx<=x1;cx++)for(let k=g.head[cy*g.n+cx];k>=0;k=g.next[k]){const w=g.w[k];if(w===self||!w.alive)continue;const q=ra+radius(w.mass)*fb,dx=g.x[k]-x,dy=g.y[k]-y;if(dx*dx+dy*dy<q*q)return k}
 return -1}

/* ================= how the other worms think ================= */
/* will another head have come through here by the time this worm is there? */
function crossed(W,w,x,y,r,d){const t=d/W.lv.v;for(const o of W.worms){if(o===w||!o.alive)continue;const c=Math.cos(o.ang),s=Math.sin(o.ang),dx=x-o.x,dy=y-o.y,f=dx*c+dy*s;if(f<0||f>W.lv.v*(o.boost?1.85:1)*t+r)continue;const q=r+radius(o.mass)+4;if(Math.abs(dy*c-dx*s)<q)return true}return false}
function free(W,w,a,dist){const r=radius(w.mass),R=W.lv.R-r-12,c=Math.cos(a),s=Math.sin(a),n=7;for(let i=1;i<=n;i++){const d=dist*i/n,x=w.x+c*d,y=w.y+s*d;if(x*x+y*y>R*R)return d*.9;if(touch(W,w,x,y,r*1.15,1.05)>=0||W.lv.wise&&crossed(W,w,x,y,r,d))return d}return dist*1.01}
const TRY=[0,.35,-.35,.75,-.75,1.25,-1.25,1.9,-1.9,2.7,-2.7];
function brain(W,w){const lv=W.lv,me=W.me;let goal=null,fast=false;
 /* the bold ones crawl across somebody's way, but leave a worm that has just started alone */
 if(w.bold&&w.mass>20){let q=lv.wise?760:520,v=null;for(const o of W.worms){if(o===w||!o.alive||o.age<(lv.fair?8:10))continue;const d=Math.hypot(o.x-w.x,o.y-w.y)*(o.me?.8:1.2);if(d<q){q=d;v=o}}
  if(v&&lv.wise){/* meet it where it will be, a little to one side; once in front, crawl straight across */
   const c=Math.cos(v.ang),n=Math.sin(v.ang),d=Math.hypot(w.x-v.x,w.y-v.y),f=(w.x-v.x)*c+(w.y-v.y)*n,off=(w.y-v.y)*c-(w.x-v.x)*n;
   if(f>radius(v.mass)*2&&f<260&&Math.abs(off)<170)goal=v.ang+(off>0?-1:1)*1.45;
   else{const l=Math.min(420,d*.75+90);goal=Math.atan2(v.y+n*l+c*w.side*60-w.y,v.x+c*l-n*w.side*60-w.x)}
   fast=d<520&&w.mass>24}
  else if(v){const l=q*.8+70;goal=Math.atan2(v.y+Math.sin(v.ang)*l-w.y,v.x+Math.cos(v.ang)*l-w.x);fast=q<360&&w.mass>30}}
 if(lv.calm&&!w.me&&me.alive){const dx=w.x-me.x,dy=w.y-me.y,d=Math.hypot(dx,dy);if(d<240)goal=Math.atan2(dy,dx)}
 if(goal===null){let bs=0,b=null;for(const f of W.food){const dx=f.x-w.x,dy=f.y-w.y,d2=dx*dx+dy*dy;if(d2>490000)continue;const d=Math.sqrt(d2),off=Math.abs(turnTo(w.ang,Math.atan2(dy,dx)));if(d<90&&off>1)continue;const s=f.v/(d+50)/(1+off*.7);if(s>bs){bs=s;b=f}}
  goal=b?Math.atan2(b.y-w.y,b.x-w.x):Math.atan2(-w.y,-w.x);if(b&&b.glow&&w.mass>40&&!w.me&&!lv.calm)fast=true}
 if(w.me||Math.random()>=lv.slip){const reach=radius(w.mass)*2.5+lv.v*lv.look*(w.boost?1.7:1);let bd=-1,ba=goal;
  /* start from the way it is going, since a worm cannot turn on the spot */
  const base=w.ang+clamp(turnTo(w.ang,goal),-1.6,1.6);
  for(const o of TRY){const a=base+o,d=free(W,w,a,reach);if(d>reach){ba=a;bd=d;break}if(d>bd){bd=d;ba=a}}
  if(ba!==base)fast=false;goal=ba}
 w.want=goal;w.boost=fast&&w.mass>24}

/* ================= one step ================= */
export function step(W,dt,input={}){if(W.over)return;const lv=W.lv,me=W.me;W.t+=dt;W.left=Math.max(0,W.left-dt);
 const rained=W.rain;W.rain=lv.time?W.left<=RUSH:W.t>=RAIN.every&&W.t%RAIN.every<RAIN.lasts;if(W.rain!==rained)W.ev.push({k:W.rain?"rush":"dry"});
 for(const w of W.worms){
  if(!w.alive){if(w.me)continue;w.back-=dt;if(w.back<=0){const s=place(W,750),i=W.worms.indexOf(w);W.worms[i]=worm(W,{name:w.name,skin:w.skin,mass:lv.grow?rnd(.25,1)*Math.max(lv.big*.35,Math.min(1200,me.mass*lv.grow)):rnd(10,14+lv.big*.35),...s});W.worms[i].shield=1}continue}
  w.age+=dt;w.shield=Math.max(0,w.shield-dt);w.magnet=Math.max(0,w.magnet-dt);w.double=Math.max(0,w.double-dt);w.bump=Math.max(0,w.bump-dt);w.chew=Math.max(0,w.chew-dt);
  if(w.me){w.boost=!!input.boost&&w.mass>14;if(input.ang!==null&&input.ang!==undefined)w.want=input.ang;else if(lv.auto){w.think-=dt;if(w.think<=0){w.think=.15;brain(W,w);w.boost=!!input.boost&&w.mass>14}}else w.want=w.ang}
  else{w.think-=dt;if(w.think<=0){w.think=rnd(.08,.16)/lv.look;brain(W,w)}}
  const r=radius(w.mass),v=lv.v*(w.boost?1.85:1)*(w.me&&!lv.fair?1.04:1),turn=(lv.v/36)/(1+(r-12)/42)*(w.boost?1.25:1);
  w.ang+=clamp(turnTo(w.ang,w.want),-turn*dt,turn*dt);
  if(lv.hunger&&w.mass>150)w.mass-=(w.mass-150)*lv.hunger*dt;
  move(w,w.x+Math.cos(w.ang)*v*dt,w.y+Math.sin(w.ang)*v*dt);
  /* speed costs a little of the tail, which stays behind as food */
  if(w.boost){const c=dt*(2.2+w.mass*.012);w.mass=Math.max(10,w.mass-c);w.drip+=c;if(w.drip>=1.5){at(w,bodyLen(w.mass),P);W.food.push({x:P.x,y:P.y,v:1,s:0,glow:1,skin:w.skin,r:9,age:0,vx:0,vy:0});w.drip=0}}
  /* the hedge */
  const q=Math.hypot(w.x,w.y),lim=lv.R-r*.7;
  if(q>lim){if(w.me&&lv.wall&&w.shield<=0){die(W,w,null);continue}
   const nx=w.x/q,ny=w.y/q;w.x=nx*lim;w.y=ny*lim;const out=Math.atan2(ny,nx),d=turnTo(out,w.ang);if(Math.abs(d)<1.75)w.ang=out+(d<0?-1.75:1.75);
   if(w.me&&w.bump<=0){w.bump=.6;W.ev.push({k:"bump"})}}}
 rebuild(W);
 /* heads against bodies */
 for(const w of W.worms){if(!w.alive||w.shield>0)continue;const r=radius(w.mass),k=touch(W,w,w.x+Math.cos(w.ang)*r*.35,w.y+Math.sin(w.ang)*r*.35,r*(w.me&&!lv.fair?.45:.65),w.me&&!lv.fair?.75:.9);if(k<0)continue;
  const o=W.grid.w[k];
  /* two heads: the smaller worm loses; on the first levels it is never the child */
  if(W.grid.i[k]<=1&&!(o.shield>0)){const mine=w.me||o.me,lose=mine&&!lv.wall?(w.me?o:w):w.mass<=o.mass?w:o;die(W,lose,lose===w?o:w);continue}
  if(w.me&&lv.safe){w.shield=.9;if(w.bump<=0){w.bump=.9;W.ev.push({k:"bump"})}continue}
  die(W,w,o)}
 /* food */
 for(let i=W.food.length-1;i>=0;i--){const f=W.food[i];f.age+=dt;if(f.vx||f.vy){f.x+=f.vx*dt;f.y+=f.vy*dt;const k=Math.exp(-5*dt);f.vx*=k;f.vy*=k;if(Math.abs(f.vx)+Math.abs(f.vy)<2)f.vx=f.vy=0}
  if(f.age<.25)continue;
  let eater=null,bd=1e9;for(const w of W.worms){if(!w.alive)continue;const r=radius(w.mass),reach=r+(w.me?w.magnet>0?230:30:16),dx=f.x-w.x,dy=f.y-w.y,d2=dx*dx+dy*dy;if(d2<reach*reach&&d2<bd){bd=d2;eater=w}}
  if(!eater)continue;const d=Math.sqrt(bd),r=radius(eater.mass);
  if(d<r+6){const v=f.v*(eater.double>0?2:1);eater.mass+=v;eater.chew=.18;if(eater.me)W.ev.push({k:"eat",v,x:f.x,y:f.y});W.food[i]=W.food[W.food.length-1];W.food.pop()}
  else{const p=Math.min(d,(lv.v*2+260)*dt)/d;f.x+=(eater.x-f.x)*p;f.y+=(eater.y-f.y)*p}}
 for(let i=0;i<4&&W.food.length<W.max;i++)addFood(W);
 if(W.rain&&W.food.length<W.max*1.5&&me.alive&&Math.random()<dt*14){const a=rnd(0,TAU),q=rnd(120,520),x=me.x+Math.cos(a)*q,y=me.y+Math.sin(a)*q;if(Math.hypot(x,y)<lv.R-30)addFood(W,{x,y,v:3,r:14,s:8,fall:1})}
 /* helpers: magnet, shield, double */
 W.nextPow-=dt;if(W.nextPow<=0){W.nextPow=rnd(9,15);if(W.pow.length<4){const a=rnd(0,TAU),q=Math.sqrt(Math.random())*(lv.R-120);W.pow.push({x:Math.cos(a)*q,y:Math.sin(a)*q,k:pick(Object.keys(POWERS)),age:0})}}
 for(let i=W.pow.length-1;i>=0;i--){const p=W.pow[i];p.age+=dt;if(me.alive&&Math.hypot(p.x-me.x,p.y-me.y)<radius(me.mass)+30){me[p.k]=POWERS[p.k];W.ev.push({k:"power",p:p.k});W.pow.splice(i,1)}}
 if(me.alive)W.peak=Math.max(W.peak,me.mass);
 else{W.wait-=dt;if(W.wait<=0){if(W.lives<=0){W.over=true;W.ev.push({k:"over"})}else{const i=W.worms.indexOf(me);W.me=W.worms[i]=worm(W,{me:true,skin:me.skin,mass:Math.max(12,me.mass*.5),...place(W,0)});W.me.shield=3.5;W.ev.push({k:"back"})}}}
 if(W.left<=0&&!W.over){W.over=true;W.ev.push({k:"over"})}}

function move(w,x,y){const n=w.tr.length;let lx=w.tr[n-2],ly=w.tr[n-1],d=Math.hypot(x-lx,y-ly);while(d>=STEP){lx+=(x-lx)/d*STEP;ly+=(y-ly)/d*STEP;w.tr.push(lx,ly);d=Math.hypot(x-lx,y-ly)}
 w.x=x;w.y=y;w.rem=d;const need=2*(Math.ceil(bodyLen(w.mass)/STEP)+60);if(w.tr.length>need*1.5+200)w.tr.splice(0,w.tr.length-need)}

/* a worm turns into food along its whole body */
function die(W,w,by){if(!w.alive)return;w.alive=false;w.back=rnd(2.5,5);const L=bodyLen(w.mass),n=Math.round(clamp(6+w.mass/5,8,70)),v=Math.max(1,Math.round(w.mass*(W.lv.grow?.45:.65)/n)),r=radius(w.mass);
 for(let i=0;i<n;i++){at(w,L*i/n,P);const a=rnd(0,TAU);W.food.push({x:P.x,y:P.y,v,s:0,glow:1,skin:w.skin,r:Math.min(20,11+v),age:rnd(0,.1),vx:Math.cos(a)*rnd(20,r*7),vy:Math.sin(a)*rnd(20,r*7)})}
 if(w.me){W.lives--;W.wait=2.2}
 if(by?.me)W.kills++;
 W.ev.push({k:"pop",w,by,x:w.x,y:w.y})}

/* everybody, biggest first */
export function ranking(W){return W.worms.filter(w=>w.alive||w.me).sort((a,b)=>b.mass-a.mass)}
