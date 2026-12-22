/* Pictures for the Pop Star Puzzle (puzzle.html). Everything is drawn in code and shows Leo, the site's
   own pop star character: no photos and no real person's likeness.
   Every scene is 1200 x 900 units: bg(c) is the still part, fg(c,t) the part that moves once the puzzle is solved. */
(()=>{
const W=1200,H=900,TAU=Math.PI*2;
const rng=s=>()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
const canvas=(w,h)=>{const c=document.createElement("canvas");c.width=Math.max(1,Math.round(w));c.height=Math.max(1,Math.round(h));return c};
const lin=(c,x0,y0,x1,y1,...st)=>{const g=c.createLinearGradient(x0,y0,x1,y1);st.forEach((s,i)=>Array.isArray(s)?g.addColorStop(s[0],s[1]):g.addColorStop(i/(st.length-1),s));return g};
const rgba=(h,a)=>`rgba(${parseInt(h.slice(1,3),16)},${parseInt(h.slice(3,5),16)},${parseInt(h.slice(5,7),16)},${a})`;
function glow(c,x,y,r,col,a=1){c.save();c.globalCompositeOperation="lighter";const g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,rgba(col,a));g.addColorStop(.35,rgba(col,a*.38));g.addColorStop(1,rgba(col,0));c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r);c.restore()}
function beam(c,x,y,ang,len,w,col,a){c.save();c.globalCompositeOperation="lighter";c.translate(x,y);c.rotate(ang);const g=c.createLinearGradient(0,0,0,len);g.addColorStop(0,rgba(col,a));g.addColorStop(1,rgba(col,0));c.fillStyle=g;
 for(const k of [1,.55]){c.beginPath();c.moveTo(-5,0);c.lineTo(5,0);c.lineTo(w*k,len);c.lineTo(-w*k,len);c.fill()}c.restore()}
const poly=(c,p,f)=>{c.beginPath();p.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();if(f){c.fillStyle=f;c.fill()}};
const disc=(c,x,y,r,f,ry=r,rot=0)=>{c.beginPath();c.ellipse(x,y,r,ry,rot,0,TAU);if(f){c.fillStyle=f;c.fill()}};
const rr=(c,x,y,w,h,r,f)=>{c.beginPath();c.roundRect?c.roundRect(x,y,w,h,r):c.rect(x,y,w,h);if(f){c.fillStyle=f;c.fill()}};
function star(c,x,y,r,f,rot=0,n=5,k=.45){c.beginPath();for(let i=0;i<n*2;i++){const a=rot-Math.PI/2+i*Math.PI/n,q=i%2?r*k:r;c[i?"lineTo":"moveTo"](x+Math.cos(a)*q,y+Math.sin(a)*q)}c.closePath();c.fillStyle=f;c.fill()}
function taper(c,x1,y1,r1,x2,y2,r2,f){const a=Math.atan2(y2-y1,x2-x1)+Math.PI/2,s=Math.sin(a),k=Math.cos(a);c.fillStyle=f;
 c.beginPath();c.moveTo(x1+k*r1,y1+s*r1);c.lineTo(x2+k*r2,y2+s*r2);c.arc(x2,y2,r2,a,a-Math.PI,true);c.lineTo(x1-k*r1,y1-s*r1);c.arc(x1,y1,r1,a+Math.PI,a,true);c.closePath();c.fill()}

/* ---------- the dancer: joints in units, standing on y=0, about 470 tall ---------- */
const LEO={jacket:["#ff5040","#a30f1c"],legs:["#2b2c3c","#0d0d16"],skin:["#d9a070","#8f5c3c"],hat:1,glove:1,gold:1};
const POSES={
 moonwalk:{hip:[-6,-212],sh:[22,-356],head:[40,-408],tilt:.2,
  legB:[[-48,-118],[-92,-14],.05],legF:[[52,-128],[38,-34],.95],armB:[[-44,-300],[-88,-236]],armF:[[84,-352],[72,-424]]},
 toes:{hip:[0,-236],sh:[-6,-384],head:[-10,-440],tilt:-.16,
  legB:[[-34,-132],[-26,-36],1.2],legF:[[40,-138],[24,-36],1.2],armB:[[-92,-428],[-168,-468]],armF:[[78,-362],[156,-402]]},
 lean:{hip:[0,-214],sh:[0,-364],head:[4,-418],tilt:.05,
  legB:[[-12,-112],[-20,-14],.03],legF:[[16,-112],[14,-14],.03],armB:[[-46,-300],[-42,-226]],armF:[[48,-298],[44,-222]]},
 cheer:{hip:[0,-212],sh:[0,-362],head:[0,-416],tilt:0,
  legB:[[-40,-112],[-62,-14],-.05],legF:[[40,-112],[62,-14],.05],armB:[[-86,-416],[-118,-498]],armF:[[88,-412],[112,-498]]},
 claw:{hip:[-8,-200],sh:[10,-342],head:[24,-394],tilt:.22,
  legB:[[-52,-112],[-76,-14],-.02],legF:[[48,-116],[70,-14],.03],armB:[[-10,-440],[44,-490]],armF:[[92,-392],[140,-446]]}
};
function body(c,p,o){
 const [hx,hy]=p.hip,[sx,sy]=p.sh,ang=Math.atan2(sx-hx,hy-sy);
 const J=lin(c,-60,sy-40,60,hy,o.jacket[0],o.jacket[1]),JD=lin(c,-60,sy,60,hy,o.jacket[1],o.jacket[1]),T=lin(c,-50,hy,50,0,o.legs[0],o.legs[1]),SK=lin(c,-20,sy-90,40,sy,o.skin[0],o.skin[1]);
 const leg=(l,dx,f)=>{const [k,a,toe]=l;taper(c,hx+dx,hy,24,k[0],k[1],17,f);taper(c,k[0],k[1],17,a[0]+(k[0]-a[0])*.18,a[1]+(k[1]-a[1])*.18,11.5,f);
  taper(c,a[0]+(k[0]-a[0])*.17,a[1]+(k[1]-a[1])*.17,9,a[0],a[1],8,"#f3f4ff");
  c.save();c.translate(a[0],a[1]);c.rotate(toe);c.beginPath();c.moveTo(-14,-4);c.quadraticCurveTo(-16,14,-10,14);c.lineTo(42,14);c.quadraticCurveTo(44,4,26,0);c.quadraticCurveTo(12,-3,8,-8);c.closePath();c.fillStyle=lin(c,0,-8,0,14,"#4a4b60","#08080e");c.fill();c.restore()};
 const arm=(a,dx,f,glove)=>{const [e,h]=a,s=[sx+dx,sy+8];taper(c,s[0],s[1],18,e[0],e[1],14,f);taper(c,e[0],e[1],14,h[0]+(e[0]-h[0])*.14,h[1]+(e[1]-h[1])*.14,11,f);
  if(o.gold){const q=.24;taper(c,h[0]+(e[0]-h[0])*q,h[1]+(e[1]-h[1])*q,13,h[0]+(e[0]-h[0])*(q-.06),h[1]+(e[1]-h[1])*(q-.06),12.4,"#ffc94a")}
  const d=Math.atan2(h[1]-e[1],h[0]-e[0]),col=glove?lin(c,h[0]-12,h[1]-12,h[0]+12,h[1]+12,"#ffffff","#b9c6ea"):SK;disc(c,h[0],h[1],11,col,9,d);
  c.save();c.translate(h[0],h[1]);c.rotate(d);const sp=o.claw?.42:.2;for(let i=-1.5;i<2;i++){c.save();c.rotate(i*sp);taper(c,6,i*3,3.8,o.claw?21:24,i*3.2,2.9,col);c.restore()}c.restore();
  if(glove)for(let i=0;i<7;i++)disc(c,h[0]+Math.cos(i*2.4)*7,h[1]+Math.sin(i*2.4)*6,1.3,i%2?"#fff":"#8fb4ff")};
 arm(p.armB,-34,JD,false);leg(p.legB,-13,lin(c,-50,hy,50,0,o.legs[1],o.legs[1]));leg(p.legF,13,T);
 /* torso */
 c.save();c.translate(hx,hy);c.rotate(ang);const L=Math.hypot(sx-hx,sy-hy);
 c.beginPath();c.moveTo(-30,14);c.quadraticCurveTo(-28,-L*.45,-47,-L+10);c.quadraticCurveTo(-40,-L-9,-12,-L-13);c.lineTo(12,-L-13);c.quadraticCurveTo(40,-L-9,47,-L+10);c.quadraticCurveTo(28,-L*.45,30,14);c.quadraticCurveTo(0,24,-30,14);c.closePath();
 c.fillStyle=lin(c,-46,0,46,0,o.jacket[1],[.45,o.jacket[0]],[1,o.jacket[1]]);c.fill();
 if(o.back){star(c,0,-L*.6,27,"#ffc94a",0);star(c,0,-L*.6,15,o.jacket[1],0)}
 else{poly(c,[[-13,-L-13],[13,-L-13],[4,-L*.52],[-4,-L*.52]],"#f4f4ff");c.strokeStyle=rgba("#000000",.35);c.lineWidth=2;c.beginPath();c.moveTo(0,-L*.52);c.lineTo(0,17);c.stroke();
  if(o.gold){c.strokeStyle="#ffc94a";c.lineWidth=3.4;c.lineCap="round";for(const s of [-1,1])for(const k of [.72,.5,.3]){c.beginPath();c.moveTo(s*13,-L*k);c.lineTo(s*31,-L*k-10);c.stroke()}
   c.fillStyle="#ffc94a";for(const s of [-1,1]){c.beginPath();c.ellipse(s*41,-L+3,15,6,s*.42,0,TAU);c.fill()}}
  if(o.tie)poly(c,[[-4,-L-6],[4,-L-6],[6,-L*.6],[0,-L*.52],[-6,-L*.6]],o.tie)}
 rr(c,-30,4,60,9,3,"#101018");rr(c,-8,3,16,11,3,o.gold?"#ffd873":"#9aa");c.restore();
 /* head */
 const [x,y]=p.head;taper(c,sx+(x-sx)*.2,sy-6,12,x-2,y+16,11,SK);
 c.save();c.translate(x,y);c.rotate(p.tilt);
 if(o.back){disc(c,0,0,26,"#1a1013",30);}
 else{disc(c,-6,-3,27,o.hair||"#1a1013",29);
  c.beginPath();c.moveTo(-17,-12);c.quadraticCurveTo(-18,18,2,30);c.quadraticCurveTo(12,32,19,18);c.quadraticCurveTo(24,4,22,-14);c.closePath();c.fillStyle=SK;c.fill();
  if(o.eyes){disc(c,2,-1,5.5,"#fff");disc(c,16,-1,5,"#fff");disc(c,3.5,0,2.2,"#200");disc(c,17,0,2.2,"#200");c.fillStyle="#2a0d12";c.beginPath();c.ellipse(9,17,8,5,.1,0,TAU);c.fill();c.fillStyle="#f5f2d5";c.fillRect(4,13,4,4);c.fillRect(11,13,4,4)}
  else{c.strokeStyle="#3a1c14";c.lineWidth=2.4;c.lineCap="round";c.beginPath();c.moveTo(-1,1);c.quadraticCurveTo(3,4,7,1);c.moveTo(13,1);c.quadraticCurveTo(16,4,20,1);c.stroke();c.lineWidth=2;c.beginPath();c.moveTo(11,4);c.lineTo(14,11);c.lineTo(10,12);c.stroke();c.strokeStyle="#8d2f34";c.lineWidth=2.6;c.beginPath();c.moveTo(4,20);c.quadraticCurveTo(11,24,17,18);c.stroke()}
  if(!o.hat){c.fillStyle=o.hair||"#1a1013";c.beginPath();c.moveTo(-32,2);c.quadraticCurveTo(-38,-40,2,-36);c.quadraticCurveTo(30,-34,24,-9);c.lineTo(14,-17);c.lineTo(6,-9);c.lineTo(-4,-18);c.lineTo(-14,-7);c.closePath();c.fill()}}
 if(o.hat){const D=o.hatCol||["#3a3b52","#07070d"];c.beginPath();c.moveTo(-25,-12);c.quadraticCurveTo(-30,-50,-14,-50);c.quadraticCurveTo(2,-42,14,-51);c.quadraticCurveTo(30,-48,27,-12);c.closePath();c.fillStyle=lin(c,-28,-50,28,-10,D[0],D[1]);c.fill();
  c.beginPath();c.moveTo(-26.5,-24);c.quadraticCurveTo(0,-15,28,-24);c.lineTo(28,-13);c.quadraticCurveTo(0,-4,-26,-13);c.closePath();c.fillStyle=o.band||"#f4f4ff";c.fill();
  c.beginPath();c.ellipse(3,-10,47,9.5,.07,0,TAU);c.fillStyle=lin(c,0,-20,0,0,D[0],D[1]);c.fill()}
 c.restore();
 arm(p.armF,34,J,o.glove);
}
/* draws the dancer on a layer first, so a thin rim of stage light can be added around the edge */
const layers={};
function dancer(c,x,y,s,pose,opt={}){
 const o={...LEO,...opt},p=typeof pose==="string"?POSES[pose]:pose;
 const m=c.getTransform(),k=Math.min(2,Math.max(.3,s*Math.hypot(m.a,m.b))),LW=520,LH=640,w=Math.ceil(LW*k),h=Math.ceil(LH*k);
 const get=n=>{const q=layers[n]||(layers[n]=canvas(1,1));q.width=w;q.height=h;return q};
 const a=get("a"),b=get("b"),ca=a.getContext("2d"),cb=b.getContext("2d");
 ca.setTransform(k,0,0,k,LW/2*k,(LH-40)*k);body(ca,p,o);
 const rim=(dx,dy,col,al)=>{cb.setTransform(1,0,0,1,0,0);cb.globalCompositeOperation="copy";cb.drawImage(a,0,0);cb.globalCompositeOperation="destination-out";cb.drawImage(a,dx*k,dy*k);cb.globalCompositeOperation="source-in";cb.fillStyle=col;cb.fillRect(0,0,w,h);
  ca.setTransform(1,0,0,1,0,0);ca.globalCompositeOperation="source-atop";ca.globalAlpha=al;ca.drawImage(b,0,0);ca.globalAlpha=1};
 if(o.shade){ca.setTransform(1,0,0,1,0,0);ca.globalCompositeOperation="source-atop";ca.fillStyle=o.shade;ca.fillRect(0,0,w,h)}
 if(o.rimL)rim(4,3,o.rimL,.85);if(o.rimR)rim(-4,3,o.rimR,.85);
 c.save();c.translate(x,y);if(o.rot)c.rotate(o.rot);
 if(o.mirror){c.save();c.scale(o.flip?-s:s,-s*.8);c.globalAlpha*=o.mirror;c.drawImage(a,-LW/2,-(LH-40),LW,LH);c.restore()}
 c.scale(o.flip?-s:s,s);c.drawImage(a,-LW/2,-(LH-40),LW,LH);c.restore();
}
/* moves a pose a little: b swings with the beat */
function groove(p,t,amt=1){if(!t)return p;const q=JSON.parse(JSON.stringify(p)),b=Math.sin(t*TAU*.95)*amt,u=Math.abs(b);
 q.hip[0]+=b*7;q.hip[1]+=u*7;q.sh[0]-=b*5;q.sh[1]+=u*9;q.head[0]-=b*8;q.head[1]+=u*11;q.tilt+=b*.1;
 for(const a of ["armB","armF"])q[a].forEach((j,i)=>{j[0]+=b*(i?16:7);j[1]+=u*(i?18:10)});q.legB[0][0]-=b*7;q.legF[0][0]-=b*7;return q}

function crowd(c,y,n,seed,col,size,lights){const r=rng(seed);for(let i=0;i<n;i++){const x=(i+.5)/n*W+(r()-.5)*20,s=size*(.8+r()*.45),yy=y+r()*size*.4;
 c.fillStyle=col[i%col.length];c.beginPath();c.arc(x,yy,s*.34,0,TAU);c.fill();c.beginPath();c.moveTo(x-s*.62,yy+s*1.8);c.quadraticCurveTo(x-s*.6,yy+s*.4,x,yy+s*.34);c.quadraticCurveTo(x+s*.6,yy+s*.4,x+s*.62,yy+s*1.8);c.fill();
 const q=r();if(q<.5){const d=q<.25?-1:1;taper(c,x+d*s*.45,yy+s*.7,s*.13,x+d*s*(.5+r()*.3),yy-s*(.4+r()*.5),s*.1,col[i%col.length]);if(lights&&r()<.6){const lx=x+d*s*.6,ly=yy-s*.85;rr(c,lx-s*.12,ly-s*.2,s*.24,s*.36,2,"#e9f4ff");glow(c,lx,ly,s*.9,lights[i%lights.length],.5)}}}}
function sparkle(c,x,y,r,col="#ffffff",a=1){c.save();c.globalAlpha*=a;star(c,x,y,r,col,0,4,.16);c.restore()}
function shadow(c,x,y,w,a=.5){c.save();c.translate(x,y);c.scale(1,.16);const g=c.createRadialGradient(0,0,0,0,0,w);g.addColorStop(0,`rgba(0,0,0,${a})`);g.addColorStop(1,"rgba(0,0,0,0)");c.fillStyle=g;c.fillRect(-w,-w,2*w,2*w);c.restore()}

/* ---------- 1 moonwalk ---------- */
const moonwalk={id:"moonwalk",en:"Moonwalk",de:"Moonwalk",
 bg(c){const r=rng(11);c.fillStyle=lin(c,0,0,0,H,"#1c0a4a","#5a1692",[.62,"#e0377e"],[.63,"#160830"],[1,"#2b0f56"]);c.fillRect(0,0,W,H);
  /* sunburst wall of light bulbs */
  c.save();c.beginPath();c.rect(0,0,W,566);c.clip();for(let i=0;i<36;i++){const a=i/36*TAU;poly(c,[[600,430],[600+Math.cos(a)*1100,430+Math.sin(a)*1100],[600+Math.cos(a+TAU/72)*1100,430+Math.sin(a+TAU/72)*1100]],i%2?"rgba(255,170,80,.17)":"rgba(80,220,255,.15)")}
  for(let k=1;k<8;k++)for(let i=0;i<k*14;i++){const a=i/(k*14)*TAU+k*.2,x=600+Math.cos(a)*k*88,y=430+Math.sin(a)*k*88;if(y<560&&x>0&&x<W){const col=["#ffd34c","#ff7ab8","#7cf0ff","#ffffff"][(i+k)%4];disc(c,x,y,4.5,col);glow(c,x,y,22,col,.5)}}
  disc(c,600,400,236,lin(c,400,200,800,640,"#fff6cf","#ffc24a","#ff7a59"));for(let i=0;i<16;i++)disc(c,440+r()*320,250+r()*300,8+r()*30,"rgba(214,110,50,.2)");c.restore();
  /* truss and lamps */
  c.fillStyle="#120726";c.fillRect(0,0,W,54);c.strokeStyle="#7d63c9";c.lineWidth=5;c.beginPath();for(let x=-20;x<W+40;x+=48){c.moveTo(x,6);c.lineTo(x+24,48);c.lineTo(x+48,6)}c.moveTo(0,6);c.lineTo(W,6);c.moveTo(0,48);c.lineTo(W,48);c.stroke();
  for(let i=0;i<9;i++){const x=75+i*131;rr(c,x-18,46,36,38,7,"#26124e");disc(c,x,84,15,["#ffd34c","#7cf0ff","#ff7ab8"][i%3])}
  /* speaker towers */
  for(const x of [18,1032]){rr(c,x,250,150,316,8,"#140a2c");c.strokeStyle="#58419c";c.lineWidth=3;c.stroke();for(let i=0;i<3;i++){const y=302+i*102;disc(c,x+75,y,44,"#2c1a58");disc(c,x+75,y,35,lin(c,x+40,y-30,x+110,y+30,"#8168c8","#160b30"));disc(c,x+75,y,13,"#ffc94a");c.strokeStyle="#ff7ab8";c.lineWidth=2;c.beginPath();c.arc(x+75,y,40,0,TAU);c.stroke()}}
  /* glossy floor with stripes */
  for(let i=-14;i<=14;i++){poly(c,[[600+i*52,566],[600+(i+1)*52,566],[600+(i+1)*150,H],[600+i*150,H]],["rgba(255,90,160,.32)","rgba(90,60,220,.4)","rgba(60,200,255,.22)","rgba(20,6,50,.4)"][(i+16)%4])}
  c.strokeStyle="rgba(255,255,255,.16)";c.lineWidth=2;for(let i=0;i<7;i++){const y=566+i*i*7.2+6;c.beginPath();c.moveTo(0,y);c.lineTo(W,y);c.stroke()}
  c.save();c.globalAlpha=.5;disc(c,600,650,300,lin(c,0,566,0,740,"rgba(255,220,130,.75)","rgba(255,150,100,0)"),80);c.restore();
  for(let i=0;i<24;i++){const x=(i+.5)*50;disc(c,x,566,6,"#fff3c0");glow(c,x,566,26,i%2?"#ffb347":"#ff5fa2",.7)}},
 fg(c,t){for(let i=0;i<9;i++)beam(c,75+i*131,84,Math.sin(t*.9+i*1.7)*.4-(i-4)*.08,640,95,["#ffd34c","#7cf0ff","#ff7ab8"][i%3],.23);
  const x=600-(t?Math.sin(t*.8)*170:0),y=770;shadow(c,x,y+6,190,.55);
  for(let i=1;i<4;i++){c.save();c.globalAlpha=.13*(4-i);dancer(c,x+i*66,y,1.17,"moonwalk",{shade:"rgba(124,240,255,.55)"});c.restore()}
  dancer(c,x,y,1.17,groove(POSES.moonwalk,t,.6),{rimL:"#7cf0ff",rimR:"#ffe08a",mirror:.22});
  const r=rng(5);for(let i=0;i<46;i++){const a=.4+.6*Math.abs(Math.sin(t*3+i));sparkle(c,r()*W,90+r()*760,5+r()*15,["#fff","#ffe9a6","#bdf3ff"][i%3],a)}
  crowd(c,836,22,3,["#0d0420","#160730"],62,["#7cf0ff","#ff7ab8","#ffd34c"])}};

/* ---------- 2 monster party ---------- */
function tree(c,x,y,a,l,w,r){if(l<14)return;const x2=x+Math.cos(a)*l,y2=y+Math.sin(a)*l;taper(c,x,y,w,x2,y2,w*.68,"#0c0a1c");const n=2+(r()<.3?1:0);for(let i=0;i<n;i++)tree(c,x2,y2,a+(r()-.5)*1.7,l*(.62+r()*.2),w*.62,r)}
const ZOM=[["#5d7f6a","#24453c","#6b4a7e"],["#7a5b8c","#33244c","#476b4a"],["#8a6a3e","#40301f","#5a2f3a"],["#4b6a94","#1f2f50","#7c6a2e"],["#94504f","#46212a","#2f4a5c"],["#5f8a4f","#2a4427","#553a6d"]];
const monsters={id:"monsters",en:"Monster Party",de:"Monsterparty",
 bg(c){const r=rng(31);c.fillStyle=lin(c,0,0,0,H,"#0a1440","#2a2a78",[.5,"#7b3f98"],[.72,"#e8684a"],[1,"#26143c"]);c.fillRect(0,0,W,H);
  for(let i=0;i<150;i++)disc(c,r()*W,r()*430,.8+r()*2,`rgba(255,255,${200+r()*55|0},${.3+r()*.7})`);
  glow(c,820,240,430,"#ffe9a8",.7);disc(c,820,240,178,lin(c,700,90,940,400,"#fffbe0","#ffd98a"));for(const [x,y,q] of [[770,190,34],[860,170,20],[890,270,42],[790,300,26],[730,260,16],[840,350,18],[930,200,12]]){disc(c,x,y,q,"rgba(206,146,84,.42)");disc(c,x+3,y+3,q*.8,"rgba(255,232,170,.35)")}
  c.fillStyle="rgba(24,18,70,.55)";for(let i=0;i<11;i++){const x=r()*W,y=120+r()*330;for(let k=0;k<6;k++)disc(c,x+k*32-80,y+Math.sin(k*2)*9,44-Math.abs(k-2.5)*8,"rgba(66,44,120,.36)",15)}
  /* house on the hill */
  poly(c,[[0,560],[120,470],[330,440],[520,520],[760,560],[1000,500],[1200,470],[1200,900],[0,900]],"#1b1140");
  const HS="#0f0a28";c.fillStyle=HS;c.fillRect(150,300,170,170);c.fillRect(110,350,60,120);c.fillRect(296,260,66,210);poly(c,[[135,305],[235,205],[335,305]],HS);poly(c,[[282,264],[329,160],[376,264]],HS);poly(c,[[98,354],[140,290],[182,354]],HS);c.fillRect(190,220,20,50);
  for(const [x,y,w,h] of [[172,328,26,40],[218,328,26,40],[264,328,26,40],[172,398,26,40],[264,398,26,40],[316,290,26,44],[316,366,26,40],[126,376,24,32]]){rr(c,x,y,w,h,[12,12,2,2],"#ffcf4a");glow(c,x+w/2,y+h/2,46,"#ffb02e",.5);c.fillStyle=HS;c.fillRect(x+w/2-1.5,y,3,h);c.fillRect(x,y+h/2,w,3)}rr(c,218,404,28,66,[14,14,0,0],"#e2622c");
  for(let i=0;i<13;i++){const x=70+r()*1060,y=90+r()*250,s=9+r()*17;c.fillStyle="#0c0722";c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(x-s,y-s*1.1,x-s*2.2,y-s*.2);c.quadraticCurveTo(x-s*1.3,y-s*.1,x-s*.8,y+s*.5);c.quadraticCurveTo(x-s*.3,y+s*.1,x,y+s*.6);c.quadraticCurveTo(x+s*.3,y+s*.1,x+s*.8,y+s*.5);c.quadraticCurveTo(x+s*1.3,y-s*.1,x+s*2.2,y-s*.2);c.quadraticCurveTo(x+s,y-s*1.1,x,y);c.fill()}
  tree(c,40,720,-1.42,150,25,rng(8));tree(c,1165,730,-1.72,158,26,rng(17));tree(c,560,560,-1.5,60,8,rng(4));
  poly(c,[[0,620],[300,585],[640,610],[930,580],[1200,612],[1200,900],[0,900]],lin(c,0,580,0,900,"#34246a","#160c34"));
  /* gravestones */
  const G=[[120,640,74,"HOME","WORK"],[285,612,54,"SOCKS",""],[455,616,50,"WIFI",""],[770,612,52,"DISCO",""],[935,606,58,"MONDAY",""],[1086,640,76,"MATH","TEST"]];
  for(const [x,y,s,a,b] of G){c.save();c.translate(x,y);c.rotate((r()-.5)*.16);rr(c,-s*.62,-s*1.3,s*1.24,s*1.7,[s*.6,s*.6,4,4],lin(c,-s,-s,s,s,"#9d97c4","#4a4378"));c.strokeStyle="#2a2350";c.lineWidth=3;c.stroke();c.fillStyle="#251d4a";c.textAlign="center";c.font=`800 ${s*.3}px "Baloo 2",system-ui,sans-serif`;c.fillText("R.I.P.",0,-s*.7);c.font=`800 ${s*.25}px "Baloo 2",system-ui,sans-serif`;c.fillText(a,0,-s*.36);c.fillText(b,0,-s*.1);c.restore()}
  /* cobbles, grass, pumpkins */
  for(let j=0;j<9;j++)for(let i=0;i<19;i++){const y=690+j*25,x=i*68+(j%2)*34-10+(r()-.5)*12;disc(c,x,y,29,["#4b3a86","#57418f","#3d2f74","#654a96"][r()*4|0],10+j*.5);disc(c,x-6,y-3,15,"rgba(200,170,255,.13)",4)}
  for(let i=0;i<120;i++){const x=r()*W,y=642+r()*36;c.strokeStyle=["#3f7a55","#2f5d4c","#6a9a4d"][i%3];c.lineWidth=3;c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(x+4,y-14,x+(r()-.5)*24,y-20-r()*18);c.stroke()}
  for(const [x,y,s] of [[62,812,52],[1136,818,56],[204,868,34],[1010,872,36]]){for(const d of [-.6,.6,-.3,.3,0])disc(c,x+d*s,y,s*.52,d?lin(c,x-s,y-s,x+s,y+s,"#ff9a2e","#c14a12"):"#ff8a22",s*.72);rr(c,x-5,y-s,11,s*.36,3,"#4c7a34");glow(c,x,y,s*1.3,"#ffd34c",.5);c.fillStyle="#fff3a0";poly(c,[[x-s*.5,y-s*.1],[x-s*.28,y-s*.42],[x-s*.1,y-s*.1]],"#fff3a0");poly(c,[[x+s*.5,y-s*.1],[x+s*.28,y-s*.42],[x+s*.1,y-s*.1]],"#fff3a0");poly(c,[[x-s*.55,y+s*.12],[x-s*.2,y+s*.22],[x-s*.1,y+s*.12],[x+s*.1,y+s*.24],[x+s*.25,y+s*.13],[x+s*.55,y+s*.12],[x+s*.2,y+s*.48],[x-s*.2,y+s*.48]],"#fff3a0")}},
 fg(c,t){const Z=[[205,716,.68],[995,716,.68],[350,742,.77],[850,742,.77],[105,806,.86],[1095,806,.86]];
  Z.forEach(([x,y,s],i)=>{const z=ZOM[i];shadow(c,x,y+4,100*s*1.4,.5);dancer(c,x+(t?Math.sin(t*3)*9:0),y,s,groove(POSES.claw,t?t+.02*i:0),{jacket:[z[0],z[1]],legs:[z[2],"#1a1426"],skin:["#a8cf86","#4f7a52"],hair:["#2c2038","#584a24","#6e2f2f"][i%3],hat:0,glove:0,gold:0,eyes:1,claw:1,rimR:"#ffb27a",rimL:"#9ab4ff",tie:i%2?"#a33":null})});
  shadow(c,600,832,190,.6);glow(c,600,800,300,"#ff7a3c",.36);dancer(c,600,826,1.16,groove(POSES.claw,t),{rimL:"#ffe9a8",rimR:"#ffb347",claw:1});
  const r=rng(77);for(let i=0;i<20;i++){const x=(r()*1500-150+t*14*(1+r()))%1500-150,y=690+r()*200,w=110+r()*150;const g=c.createRadialGradient(0,0,0,0,0,w);g.addColorStop(0,"rgba(188,214,255,.2)");g.addColorStop(1,"rgba(188,214,255,0)");c.save();c.translate(x,y);c.scale(1,.2);c.fillStyle=g;c.fillRect(-w,-w,2*w,2*w);c.restore()}}};

/* ---------- 3 street of light ---------- */
const street={id:"street",en:"Street of Light",de:"Straße aus Licht",
 bg(c){const r=rng(51);c.fillStyle=lin(c,0,0,0,H,"#0b1035","#23205f",[.48,"#b3447f"],[.49,"#181232"],[1,"#0b0a20"]);c.fillRect(0,0,W,H);
  for(let i=0;i<70;i++)disc(c,300+r()*600,r()*250,.8+r()*1.8,"rgba(255,255,255,.8)");disc(c,640,120,42,"#fff2c9");disc(c,658,110,37,"#171943");
  /* skyline */
  for(let i=0;i<15;i++){const x=300+i*42,h=110+r()*190,w=36+r()*14;c.fillStyle=["#1b1748","#241c58","#2f2163"][i%3];c.fillRect(x,440-h,w,h);for(let y=452-h;y<430;y+=17)for(let k=5;k<w-8;k+=12)if(r()<.6){c.fillStyle=["#ffd36a","#ff9f6a","#8fe3ff"][r()*3|0];c.fillRect(x+k,y,6,9)}}
  /* brick walls in perspective: side -1 is left */
  const V=[600,430];for(const s of [-1,1]){const X=u=>600+s*(600-u*400),P=(u,v)=>{const x=X(u),k=1-u*.72;return [x,V[1]+(v-V[1])*k]};
   poly(c,[P(0,-300),P(1,-300),P(1,920),P(0,920)],lin(c,X(0),0,X(1),0,"#8a3b4d","#3c1d4c"));
   for(let j=0;j<44;j++){const v0=-300+j*28;for(let i=0;i<9;i++){const o=(j%2)*.055,u0=Math.min(1,i/9+o),u1=Math.min(1,(i+1)/9+o-.008);if(u1<=u0)continue;poly(c,[P(u0,v0),P(u1,v0),P(u1,v0+24),P(u0,v0+24)],["rgba(210,100,95,.45)","rgba(150,66,90,.5)","rgba(236,140,104,.35)","rgba(96,44,84,.55)"][r()*4|0])}}
   /* windows, doors */
   for(const [u,v,uw,vh,l] of [[.08,-130,.15,150,1],[.34,-130,.15,150,0],[.62,-130,.15,150,1],[.34,130,.15,150,1],[.62,130,.15,150,1],[.06,560,.2,330,2],[.52,560,.2,330,3]]){poly(c,[P(u-.012,v-12),P(u+uw+.012,v-12),P(u+uw+.012,v+vh+10),P(u-.012,v+vh+10)],"#e2b08a");poly(c,[P(u,v),P(u+uw,v),P(u+uw,v+vh),P(u,v+vh)],["#23285e",lin(c,0,v,0,v+vh,"#fff0a8","#ffa94d"),"#1f7a70","#5b2f8e"][l]);
    c.strokeStyle="#3a1a3a";c.lineWidth=4;c.beginPath();c.moveTo(...P(u+uw/2,v));c.lineTo(...P(u+uw/2,v+vh));c.moveTo(...P(u,v+vh*.45));c.lineTo(...P(u+uw,v+vh*.45));c.stroke();if(l==1)glow(c,...P(u+uw/2,v+vh/2),110,"#ffb04a",.34)}
   /* pavement */
   poly(c,[P(0,900),P(1,900),P(1,960),P(0,960)],"#5c4a82")}
  /* neon signs */
  const neon=(txt,x,y,sz,col,rot,w)=>{c.save();c.translate(x,y);c.transform(1,rot,0,1,0,0);rr(c,-w/2,-sz*.82,w,sz*1.5,12,"rgba(12,6,34,.85)");c.strokeStyle=col;c.lineWidth=4;c.shadowColor=col;c.shadowBlur=24;c.stroke();c.fillStyle="#fff";c.font=`800 ${sz}px "Baloo 2",system-ui,sans-serif`;c.textAlign="center";c.fillText(txt,0,sz*.3);c.strokeStyle=col;c.lineWidth=2;c.strokeText(txt,0,sz*.3);c.restore();glow(c,x,y,w*.9,col,.3)};
  neon("DANCE",150,440,52,"#ff4fa0",.09,190);neon("♪ LEO ♪",1048,440,46,"#43e0ff",-.09,200);neon("24h",372,322,30,"#ffe14a",.18,74);neon("KINO",834,330,28,"#8dff7a",-.18,86);
  /* the lamp and a cat */
  for(const [x,h] of [[262,430],[940,430]]){rr(c,x-6,760-h,12,h,5,"#0e0b26");rr(c,x-17,742,34,20,5,"#0e0b26");poly(c,[[x-20,760-h],[x+20,760-h],[x+13,722-h],[x-13,722-h]],"#fff2b0");glow(c,x,742-h,170,"#ffd97a",.75);rr(c,x-24,714-h,48,9,4,"#0e0b26")}},
 fg(c,t){const y0=478,rows=8,R=rng(9),step=Math.floor(t*3.8);
  for(let j=0;j<rows;j++){const a=Math.pow(j/rows,1.7),b=Math.pow((j+1)/rows,1.7),ya=y0+a*(H-y0),yb=y0+b*(H-y0),wa=205+a*560,wb=205+b*560;for(let i=0;i<8;i++){const u0=i/8*2-1,u1=(i+1)/8*2-1,q=R();
    const hue=["#ffd84a","#ff5fa8","#46e2ff","#9a7bff","#7dff8a","#ff9a4a"][(i*2+j*3+(t?step:0))%6],lit=t?(Math.sin(i*2.1+j*1.3+step*1.9)>-.25):q<.72;
    poly(c,[[600+u0*wa,ya],[600+u1*wa,ya],[600+u1*wb,yb],[600+u0*wb,yb]],lit?hue:"#2a2158");c.save();c.globalAlpha=lit?.62:.25;poly(c,[[600+u0*wa,ya],[600+u1*wa,ya],[600+(u0*.6+u1*.4)*wb,yb],[600+u0*wb,yb]],"rgba(255,255,255,.45)");c.restore();
    if(lit){const cx=600+(u0+u1)/2*(wa+wb)/2,cy=(ya+yb)/2;disc(c,cx,cy,(wb/8)*.42,"rgba(255,255,255,.35)",(yb-ya)*.28)}
    c.strokeStyle="#140d34";c.lineWidth=3+j*.6;c.beginPath();c.moveTo(600+u0*wa,ya);c.lineTo(600+u1*wa,ya);c.lineTo(600+u1*wb,yb);c.lineTo(600+u0*wb,yb);c.closePath();c.stroke()}}
  glow(c,600,790,420,"#ffe28a",.34);const up=t?Math.abs(Math.sin(t*3))*16:0;shadow(c,600,806,150,.55);dancer(c,600,806-up,1.2,groove(POSES.toes,t,.7),{rimL:"#ff8ac4",rimR:"#7cf0ff"});
  /* cat on a bin */
  rr(c,1052,690,92,132,8,lin(c,1052,0,1144,0,"#8f97c4","#3b3f6e"));c.strokeStyle="#262a52";c.lineWidth=3;for(let i=1;i<6;i++){c.beginPath();c.moveTo(1052+i*15.5,704);c.lineTo(1052+i*15.5,816);c.stroke()}rr(c,1044,678,108,16,6,"#b4bbe2");
  c.fillStyle="#120c26";disc(c,1098,648,26,"#120c26",32);disc(c,1098,608,20,"#120c26");poly(c,[[1080,602],[1083,576],[1096,592]],"#120c26");poly(c,[[1116,602],[1113,576],[1100,592]],"#120c26");c.strokeStyle="#120c26";c.lineWidth=8;c.lineCap="round";c.beginPath();c.moveTo(1120,672);c.quadraticCurveTo(1160,660,1144+Math.sin(t*3)*10,618);c.stroke();disc(c,1091,606,4,"#b8ff5a");disc(c,1106,606,4,"#b8ff5a");
  const r=rng(3);for(let i=0;i<16;i++){const x=60+r()*1080,y=(420+r()*420-t*30*(1+r()))%860;c.save();c.globalAlpha=.85;c.fillStyle=["#fff","#ffe14a","#7cf0ff","#ff8ac4"][i%4];c.font=`800 ${26+r()*26}px system-ui,sans-serif`;c.fillText("♪♫♩"[i%3],x,y<60?y+800:y);c.restore()}}};

/* ---------- 4 the big lean ---------- */
const lean={id:"lean",en:"The Impossible Lean",de:"Der unmögliche Winkel",
 bg(c){const r=rng(71);c.fillStyle=lin(c,0,0,0,620,"#0f3b4a","#1f6d6b","#c9863d");c.fillRect(0,0,W,620);
  /* art deco wallpaper */
  for(let j=0;j<11;j++)for(let i=0;i<21;i++){const x=i*60+(j%2)*30,y=30+j*54;for(let k=4;k>0;k--){c.beginPath();c.arc(x,y,k*8,Math.PI,TAU);c.strokeStyle=["rgba(255,214,120,.55)","rgba(120,230,214,.4)","rgba(255,160,90,.45)","rgba(255,240,190,.4)"][(k+i+j)%4];c.lineWidth=2.6;c.stroke()}disc(c,x,y-3,3,"#ffdf90")}
  /* tall windows with moonlight */
  for(const x of [92,392,692,992]){rr(c,x-14,92,144,372,[72,72,4,4],"#6b3a1e");rr(c,x,106,116,350,[58,58,2,2],lin(c,0,106,0,456,"#15296e","#4a6fd0","#ffa66b"));for(let i=0;i<10;i++)disc(c,x+10+r()*96,140+r()*120,1.6,"#fff");for(let i=0;i<6;i++){const h=40+r()*80;c.fillStyle="#131b4c";c.fillRect(x+i*19.4,456-h,19.5,h);for(let q=0;q<5;q++)if(r()<.7){c.fillStyle="#ffdc7a";c.fillRect(x+i*19.4+4+(q%2)*7,462-h+q*13,4,6)}}
   c.fillStyle="#6b3a1e";c.fillRect(x+55,106,6,350);for(const y of [200,290,380])c.fillRect(x,y,116,6)}
  /* pillars */
  for(const x of [268,568,868]){c.fillStyle=lin(c,x,0,x+66,0,"#7c3b22","#f0b35c",[.7,"#a65a2c"],[1,"#57250f"]);c.fillRect(x,60,66,520);for(const y of [60,556]){rr(c,x-12,y,90,26,5,"#ffd37a");rr(c,x-6,y+7,78,5,2,"#a45e25")}for(let k=1;k<4;k++){c.fillStyle="rgba(70,25,10,.4)";c.fillRect(x+k*16,92,4,460)}}
  c.fillStyle="#4d1f22";c.fillRect(0,0,W,46);for(let i=0;i<30;i++){poly(c,[[i*40,46],[i*40+40,46],[i*40+20,82]],i%2?"#ffcf6b":"#c9353a");disc(c,i*40+20,30,6,"#ffe9b0")}
  c.fillStyle=lin(c,0,470,0,600,"#8e2f2d","#4c1422");c.fillRect(0,500,W,100);for(let i=0;i<16;i++){rr(c,i*76+8,512,60,66,4,"rgba(255,180,90,.24)");c.strokeStyle="#ffbe62";c.lineWidth=2;c.stroke()}c.fillStyle="#ffcf7a";c.fillRect(0,494,W,8);
  /* checkerboard floor */
  c.save();c.beginPath();c.rect(0,592,W,308);c.clip();for(let j=0;j<9;j++){const a=Math.pow(j/9,1.6),b=Math.pow((j+1)/9,1.6),ya=592+a*308,yb=592+b*308+1,wa=70+a*120,wb=70+b*120;for(let i=-10;i<10;i++)poly(c,[[600+i*wa,ya],[600+(i+1)*wa,ya],[600+(i+1)*wb,yb],[600+i*wb,yb]],(i+j)&1?lin(c,0,592,0,900,"#f7d9a4","#fff0d0"):lin(c,0,592,0,900,"#7a2734","#3d0f27"))}
  c.restore();const g=c.createRadialGradient(600,760,60,600,760,560);g.addColorStop(0,"rgba(255,226,150,.5)");g.addColorStop(1,"rgba(30,6,40,.5)");c.fillStyle=g;c.fillRect(0,592,W,308);
  /* chandeliers */
  for(const x of [301,901]){c.strokeStyle="#ffd37a";c.lineWidth=5;c.beginPath();c.moveTo(x,44);c.lineTo(x,120);c.stroke();for(let k=0;k<3;k++){disc(c,x,120+k*30,88-k*26,"#a9682a",11);disc(c,x,117+k*30,86-k*26,"#ffdc8c",8);for(let i=0;i<9-k*2;i++){const q=(i/(8-k*2)-.5)*2*(82-k*26);poly(c,[[x+q-4,124+k*30],[x+q+4,124+k*30],[x+q,146+k*30]],i%2?"#c8f4ff":"#fff");disc(c,x+q,108+k*30,5,"#fff8d0")}}glow(c,x,130,240,"#ffd27a",.6)}
  /* piano with player on the left, bar tables right */
  poly(c,[[10,520],[190,520],[214,560],[214,612],[10,612]],"#140b18");poly(c,[[24,520],[172,520],[132,414],[24,440]],lin(c,24,414,172,520,"#4a2440","#120812"));c.fillStyle="#fff";c.fillRect(132,560,82,14);c.fillStyle="#000";for(let i=0;i<11;i++)c.fillRect(136+i*7.4,560,3.6,8);c.fillRect(26,612,10,66);c.fillRect(186,612,10,66);
  for(const [x,y] of [[1050,640],[1150,690]]){disc(c,x,y,60,"#fff2d8",15);disc(c,x,y+5,60,"#c9353a",15);disc(c,x,y,58,"#fff7e6",13);c.fillStyle="#36121f";c.fillRect(x-5,y+14,10,72);disc(c,x,y+88,28,"#36121f",8);poly(c,[[x-22,y-28],[x+22,y-28],[x+13,y-58],[x-13,y-58]],"#ff9a4a");c.fillStyle="#6b3a1e";c.fillRect(x-3,y-28,6,26);glow(c,x,y-36,95,"#ffc06a",.7);poly(c,[[x+28,y-28],[x+46,y-28],[x+37,y-12]],"#a5efff");c.strokeStyle="#dff";c.lineWidth=2;c.beginPath();c.moveTo(x+37,y-12);c.lineTo(x+37,y);c.stroke()}},
 fg(c,t){const a=t?.38+Math.sin(t*1.3)*.34:.7;
  for(const [x,col,k] of [[300,"#ffe3a0",.1],[900,"#ffe3a0",-.1],[600,"#fff3cf",0]])beam(c,x,-40,-k*2+(t?Math.sin(t+x)*.1:0),960,190,col,.26);
  const S=[[330,742,.86,["#f4efe2","#a99f96"],["#f1ecdf","#9c948c"],"#26408c"],[780,738,.86,["#6fd0c4","#1f6f70"],["#66c4b9","#1b5f62"],"#c9353a"],[130,828,.98,["#f2c14e","#a1641a"],["#e6b445","#8d5615"],"#5b2470"],[868,846,.98,["#8f7be0","#43309a"],["#8270d2","#382885"],"#ffcf6b"]];
  for(const [x,y,s,j,l,b] of S){shadow(c,x+60,y+4,190*s,.5);dancer(c,x,y,s,"lean",{rot:a,jacket:j,legs:l,hatCol:j,band:b,tie:b,glove:0,gold:0,rimL:"#fff0c0",rimR:"#ffb36a"})}
  shadow(c,560,850,270,.6);dancer(c,462,846,1.2,"lean",{rot:a,rimL:"#fff0c0",rimR:"#8fe9ff"});
  const r=rng(6);for(let i=0;i<60;i++){const x=r()*W,y=(r()*900+t*42*(.6+r()))%900;c.save();c.translate(x,y);c.rotate(r()*6+t*2);c.fillStyle=["#ffe08a","#fff","#ff9a5a","#8fe9ff"][i%4];c.fillRect(-5,-2.5,10,5);c.restore()}}};

/* ---------- 5 the stadium ---------- */
const stadium={id:"stadium",en:"Stadium Night",de:"Nacht im Stadion",
 bg(c){const r=rng(91);c.fillStyle=lin(c,0,0,0,H,"#050b30","#123a86",[.42,"#1fa0b8"],[.5,"#0c1444"],[1,"#070826"]);c.fillRect(0,0,W,H);
  for(let i=0;i<110;i++)disc(c,r()*W,r()*270,.7+r()*1.8,"rgba(255,255,255,.75)");
  /* roof ring and stands */
  c.strokeStyle="#8fb7ff";c.lineWidth=5;for(let i=0;i<=24;i++){const x=i*50;c.beginPath();c.moveTo(x,330-Math.sin(i/24*Math.PI)*90);c.lineTo(x+(x-600)*.05,250-Math.sin(i/24*Math.PI)*90);c.stroke()}c.beginPath();c.moveTo(0,330);c.quadraticCurveTo(600,152,W,330);c.moveTo(-10,250);c.quadraticCurveTo(600,72,W+10,250);c.stroke();
  for(let i=0;i<=12;i++){const u=i/12,x=u*W,y=(1-u)*(1-u)*250+2*u*(1-u)*72+u*u*250;rr(c,x-20,y-10,40,18,4,"#eaf6ff");glow(c,x,y,74,"#cfeaff",.75)}
  const cols=["#ff5fa8","#ffd84a","#46e2ff","#9a7bff","#7dff8a","#ffffff","#ff8a4a"];
  for(let j=0;j<21;j++){const y=350+j*13.5,k=Math.sin;for(let i=0;i<112;i++){const x=i*10.8+(j%2)*5+r()*3,bend=-k(x/W*Math.PI)*58*(1-j/28),q=r(),band=Math.floor(j/5);disc(c,x,y+bend,5.4,["#2a2f7a","#3a2a80","#234a90","#4a2f86","#1d3f7a"][band],6);disc(c,x,y+bend-5,3.2,"#c99a7c");if(q<.3){disc(c,x+3,y+bend-9,2.4,cols[(q*100|0)%7]);if(q<.09)glow(c,x+3,y+bend-9,15,cols[(q*300|0)%7],.9)}}if(j%5==4){c.strokeStyle="rgba(150,220,255,.8)";c.lineWidth=4;c.beginPath();for(let x=0;x<=W;x+=40){const b=-k(x/W*Math.PI)*58*(1-j/28);c.lineTo(x,y+b+8)}c.stroke()}}
  /* banners in the crowd */
  for(const [x,y,s,tx,col] of [[250,560,1,"LEO!","#ff4f8b"],[905,540,.9,"♥ LEO","#ffcf3a"],[600,470,.7,"WOW","#7dff8a"],[92,470,.7,"DANKE","#ffffff"],[1100,610,.9,"MEHR!","#46e2ff"],[420,430,.6,"BERLIN","#ffcf3a"]]){c.save();c.translate(x,y);c.rotate((r()-.5)*.2);c.scale(s,s);rr(c,-66,-26,132,50,6,col);c.fillStyle="#14123c";c.font='800 36px "Baloo 2",system-ui,sans-serif';c.textAlign="center";c.fillText(tx,0,12);c.restore()}
  /* big screens */
  for(const x of [30,950]){rr(c,x,300,220,150,8,"#0a0a24");rr(c,x+8,308,204,134,4,lin(c,x,308,x+204,442,"#ff4fa0","#7a3cff","#2bd2ff"));c.save();c.beginPath();c.rect(x+8,308,204,134);c.clip();for(let i=0;i<12;i++)star(c,x+20+r()*180,320+r()*110,5+r()*9,"rgba(255,255,255,.7)");dancer(c,x+110,640,.74,"cheer",{rimL:"#fff",glove:1});c.restore();c.strokeStyle="#bfe0ff";c.lineWidth=5;c.strokeRect(x+4,304,212,142)}
  /* stage */
  poly(c,[[190,672],[1010,672],[1200,900],[0,900]],lin(c,0,672,0,900,"#51309e","#1a0f46"));for(let i=-9;i<=9;i++){c.strokeStyle=i%2?"rgba(255,120,200,.6)":"rgba(110,230,255,.6)";c.lineWidth=4;c.beginPath();c.moveTo(600+i*45,672);c.lineTo(600+i*66,900);c.stroke()}for(const y of [694,730,790,864]){c.strokeStyle="rgba(255,255,255,.2)";c.beginPath();c.moveTo(0,y);c.lineTo(W,y);c.stroke()}
  c.fillStyle="#10082e";c.fillRect(186,662,828,15);for(let i=0;i<26;i++){const x=200+i*32;disc(c,x,669,6,cols[i%7]);glow(c,x,669,26,cols[i%7],.7)}
  star(c,600,802,118,"rgba(255,208,80,.35)");disc(c,600,800,170,null,60);c.strokeStyle="#ffd34c";c.lineWidth=6;c.stroke()
  for(const x of [330,870]){poly(c,[[x-50,790],[x+50,790],[x+38,740],[x-38,740]],"#0c0724");c.fillStyle="#8b6fe0";for(let i=0;i<8;i++)c.fillRect(x-34+i*9,746,4,38)}},
 fg(c,t){const cols=["#ff5fa8","#ffd84a","#46e2ff","#9a7bff"];for(let i=0;i<8;i++)beam(c,95+i*144,190,(i-3.5)*-.09+Math.sin(t*1.1+i)*.3,560,70,cols[i%4],.27);
  const F=[[190,130,92,"#ff7ab8"],[430,88,72,"#ffd84a"],[770,92,80,"#7cf0ff"],[1010,128,96,"#a98bff"],[600,56,56,"#8dff9a"]];
  F.forEach(([x,y,R,col],i)=>{const ph=t?((t*.6+i*.37)%1):.72+i*.05,q=R*(.25+ph*.9),al=t?1-ph*ph:1;c.save();c.globalAlpha=al;for(let k=0;k<26;k++){const a=k/26*TAU,l=k%2?q:q*.68;c.strokeStyle=k%3?col:"#fff";c.lineWidth=2.6;c.beginPath();c.moveTo(x+Math.cos(a)*l*.4,y+Math.sin(a)*l*.4);c.lineTo(x+Math.cos(a)*l,y+Math.sin(a)*l+ph*7);c.stroke();disc(c,x+Math.cos(a)*l,y+Math.sin(a)*l+ph*7,3.4,"#fff")}c.restore();glow(c,x,y,q*1.5,col,.42*al)});
  glow(c,600,640,360,"#fff0b0",.42);shadow(c,600,832,190,.6);dancer(c,600,830,1.12,groove(POSES.cheer,t),{back:1,rimL:"#8ff0ff",rimR:"#ffd0f0",mirror:.18});
  const r=rng(44);for(let i=0;i<130;i++){const x=(r()*W+Math.sin(t+i)*16),y=(r()*900+t*62*(.5+r()))%900;c.save();c.translate(x,y);c.rotate(r()*6+t*3*(r()-.5));c.fillStyle=["#ff5fa8","#ffd84a","#46e2ff","#7dff8a","#fff"][i%5];c.fillRect(-6,-3,12,6);c.restore()}}};

/* ---------- 6 pop art ---------- */
const OBJ=[
 (c)=>{c.beginPath();c.moveTo(-62,32);c.quadraticCurveTo(-74,-66,-34,-66);c.quadraticCurveTo(0,-46,34,-68);c.quadraticCurveTo(74,-62,64,32);c.closePath();c.fillStyle="#1b1b2c";c.fill();c.stroke();poly(c,[[-65,4],[66,4],[64,32],[-62,32]],"#fff");c.stroke();disc(c,0,38,112,"#1b1b2c",22,.04);c.stroke()},
 (c)=>{c.save();c.rotate(-.12);rr(c,-46,-6,92,72,24,"#fff");c.stroke();for(let i=0;i<4;i++){c.save();c.translate(-34+i*23,2);c.rotate((i-1.5)*.13);rr(c,-11,-80+Math.abs(i-1.3)*9,22,88,11,"#fff");c.stroke();c.restore()}c.save();c.translate(44,34);c.rotate(.75);rr(c,-12,-58,24,70,12,"#fff");c.stroke();c.restore();rr(c,-38,0,76,60,16,"#fff");rr(c,-46,64,92,24,6,"#ffd23a");c.stroke();for(let i=0;i<16;i++)star(c,-32+(i%4)*21,-48+(i>>2)*32,6,["#3aa0ff","#ff5fa8"][i%2],0,4,.3);c.restore()},
 (c)=>{c.save();c.rotate(.6);poly(c,[[-19,-10],[19,-10],[12,104],[-12,104]],"#2c2c40");c.stroke();disc(c,0,-46,44,"#e9e9f6",48);c.stroke();c.save();c.lineWidth=3;for(let i=-2;i<3;i++){c.beginPath();c.moveTo(-40,-46+i*17);c.lineTo(40,-46+i*17);c.moveTo(i*16,-88);c.lineTo(i*16,-6);c.stroke()}c.restore();rr(c,-32,-14,64,20,8,"#ffd23a");c.stroke();c.restore()},
 (c,t)=>{c.save();c.rotate(t*1.5);disc(c,0,0,98,"#17172a");c.stroke();c.save();c.strokeStyle="#5a5a86";c.lineWidth=2.5;for(let i=0;i<6;i++){c.beginPath();c.arc(0,0,44+i*9,0,TAU);c.stroke()}c.restore();poly(c,[[0,0],[92,-26],[88,-44]],"rgba(255,255,255,.4)");poly(c,[[0,0],[-92,26],[-88,44]],"rgba(255,255,255,.4)");disc(c,0,0,36,"#ff4f5e");c.stroke();star(c,0,-1,20,"#ffd23a");disc(c,0,0,5,"#fff");c.restore()},
 (c)=>{for(const [x,y,k] of [[-20,-42,1],[14,34,1]]){c.save();c.translate(x,y);c.scale(k,k);rr(c,-58,-54,40,60,4,"#fff");c.stroke();c.save();c.lineWidth=3;for(let i=0;i<4;i++){c.beginPath();c.moveTo(-56,-44+i*11);c.lineTo(-20,-44+i*11);c.stroke()}c.restore();c.beginPath();c.moveTo(-64,-6);c.lineTo(-10,-6);c.quadraticCurveTo(8,10,48,12);c.quadraticCurveTo(82,18,78,40);c.lineTo(-66,40);c.closePath();c.fillStyle="#1a1a2c";c.fill();c.stroke();c.beginPath();c.moveTo(-24,2);c.quadraticCurveTo(-4,24,30,16);c.strokeStyle="#fff";c.lineWidth=5;c.stroke();c.restore();c.strokeStyle="#151022";c.lineWidth=6}},
 (c,t)=>{rr(c,-104,-66,208,132,14,"#ffd23a");c.stroke();rr(c,-86,-50,172,72,6,"#fff");c.stroke();rr(c,-58,-26,116,38,18,"#23233a");c.stroke();for(const x of [-34,34]){c.save();c.translate(x,-7);c.rotate(t*3);disc(c,0,0,14,"#fff");for(let i=0;i<3;i++){c.rotate(TAU/3);c.fillStyle="#23233a";c.fillRect(-2,4,4,9)}c.restore()}poly(c,[[-62,66],[62,66],[48,38],[-48,38]],"#ff4f8b");c.stroke();c.fillStyle="#151022";c.font='800 20px "Baloo 2",system-ui,sans-serif';c.textAlign="center";c.fillText("LEO MIX",0,-31)},
 (c)=>{c.beginPath();c.arc(0,-4,76,Math.PI,TAU);c.lineWidth=26;c.stroke();c.strokeStyle="#ff4f8b";c.lineWidth=14;c.stroke();c.strokeStyle="#151022";c.lineWidth=6;for(const s of [-1,1]){rr(c,s*78-26,-14,52,92,22,"#2bd2ff");c.stroke();rr(c,s*66-10,-4,20,72,9,"#fff");c.stroke()}},
 (c)=>{poly(c,[[24,-104],[-62,14],[-10,14],[-30,104],[64,-22],[10,-22]],"#ffe03a");c.stroke()},
 (c)=>{c.beginPath();c.moveTo(-34,-82);c.lineTo(34,-82);c.lineTo(76,-62);c.lineTo(108,54);c.lineTo(74,66);c.lineTo(58,8);c.lineTo(58,92);c.lineTo(-58,92);c.lineTo(-58,8);c.lineTo(-74,66);c.lineTo(-108,54);c.lineTo(-76,-62);c.closePath();c.fillStyle="#f03440";c.fill();c.stroke();poly(c,[[-30,-82],[30,-82],[0,-18]],"#fff");c.stroke();c.beginPath();c.moveTo(0,-18);c.lineTo(0,92);c.stroke();for(const s of [-1,1])for(let i=0;i<3;i++){c.save();c.strokeStyle="#ffd23a";c.lineWidth=7;c.beginPath();c.moveTo(s*14,14+i*24);c.lineTo(s*44,4+i*24);c.stroke();c.restore()}},
 (c)=>{for(const s of [-1,1]){c.beginPath();c.moveTo(s*8,-26);c.lineTo(s*104,-34);c.quadraticCurveTo(s*108,42,s*58,42);c.quadraticCurveTo(s*14,40,s*8,-26);c.closePath();c.fillStyle=lin(c,0,-34,0,42,"#5a2fd0","#ff5fa8");c.fill();c.stroke();poly(c,[[s*30,-22],[s*50,-24],[s*34,16],[s*22,8]],"rgba(255,255,255,.65)")}rr(c,-14,-30,28,13,6,"#151022")},
 (c)=>{star(c,0,4,112,"#ffd23a");c.stroke();star(c,0,4,66,"#ff5a3a");c.stroke();star(c,-6,-4,24,"#fff")},
 (c,t)=>{rr(c,-112,-50,224,120,12,"#2ec7a6");c.stroke();c.beginPath();c.moveTo(-70,-50);c.lineTo(-62,-84);c.lineTo(62,-84);c.lineTo(70,-50);c.lineWidth=12;c.stroke();c.lineWidth=6;const k=t?1+.09*Math.sin(t*12):1;for(const s of [-1,1]){disc(c,s*66,18,38,"#23233a");c.stroke();disc(c,s*66,18,25*k,"#ff4f8b");c.stroke();disc(c,s*66,18,9,"#fff")}rr(c,-24,-36,48,28,4,"#ffd23a");c.stroke();for(let i=0;i<4;i++)rr(c,-22+i*12,6,8,26,2,i%2?"#fff":"#ff4f5e");c.fillStyle="#fff"}
];
const PAL=[["#ffd23a","#ff8a1f"],["#ff4f8b","#c81f74"],["#2bd2ff","#1a78e0"],["#8dea5a","#24a46a"],["#ff7a3c","#e0312b"],["#8a5cff","#5030c4"],["#ffe9c4","#ff9fb8"],["#18b9a8","#0b6f8f"],["#4fa8ff","#2f45d8"],["#ffef6a","#7ad03a"],["#6a2fd0","#e03fa8"],["#ffb0d8","#ff5a6a"]];
const popart={id:"popart",en:"Pop Art",de:"Pop-Art",
 bg(c){for(let n=0;n<12;n++){const x=(n%4)*300,y=(n/4|0)*300,[a,b]=PAL[n];c.save();c.translate(x,y);c.beginPath();c.rect(0,0,300,300);c.clip();c.fillStyle=a;c.fillRect(0,0,300,300);c.translate(150,150);c.fillStyle=b;
   if(n%4==0||n==7)for(let j=-11;j<12;j++)for(let i=-11;i<12;i++){const px=i*17+(j&1)*8.5,py=j*15;disc(c,px,py,Math.max(.6,8.4*(.5+(px*(n%3-1||1)+py)/420)),b)}
   else if(n%4==1)for(let i=0;i<20;i+=2){const p=i/20*TAU+.1,q=(i+1)/20*TAU+.1;poly(c,[[0,0],[Math.cos(p)*260,Math.sin(p)*260],[Math.cos(q)*260,Math.sin(q)*260]],b)}
   else if(n%4==2)for(let i=-12;i<12;i++)poly(c,[[i*40,-150],[i*40+20,-150],[i*40+170,150],[i*40+150,150]],b)
   else for(let i=9;i>0;i--)disc(c,0,0,i*24,i%2?b:a);
   for(const [sx,sy] of [[-1,-1],[1,-1],[-1,1],[1,1]]){const k=(n*7+sx*2+sy)&3;const px=sx*118,py=sy*118;k==0?star(c,px,py,20,"#fff"):k==1?disc(c,px,py,13,"#fff"):k==2?star(c,px,py,24,"#151022",0,4,.25):(c.fillStyle="#fff",c.font="800 40px system-ui,sans-serif",c.textAlign="center",c.fillText("♫",px,py+13))}
   c.restore()}},
 fg(c,t){for(let n=0;n<12;n++){const x=(n%4)*300+150,y=(n/4|0)*300+150,b=t?1+.07*Math.sin(t*6+n*1.7):1;c.save();c.translate(x,y);c.rotate((t?Math.sin(t*3+n)*.1:0)+[-.08,.05,0,.06][n%4]);c.scale(b,b);
   c.lineJoin="round";c.lineCap="round";c.strokeStyle="#151022";c.lineWidth=6;OBJ[n](c,t);c.restore()}
  c.fillStyle="#151022";for(let i=0;i<=4;i++)c.fillRect(i*300-5,0,10,H);for(let j=0;j<=3;j++)c.fillRect(0,j*300-5,W,10)}};

const SCENES=[moonwalk,monsters,street,lean,stadium,popart];
/* t=0 is the still picture used for the puzzle */
const stills={};
function draw(c,scene,w,t=0){const k=w/W,key=scene.id+":"+Math.round(w);let b=stills[key];
 if(!b){b=canvas(w,w*H/W);const q=b.getContext("2d");q.scale(k,k);scene.bg(q);if(t)stills[key]=b}
 c.save();c.setTransform(1,0,0,1,0,0);c.drawImage(b,0,0);c.setTransform(k,0,0,k,0,0);scene.fg(c,t);c.restore()}
function forget(){for(const k in stills)delete stills[k]}
window.KCPuzzleArt={W,H,SCENES,draw,forget,canvas,rng};
})();
