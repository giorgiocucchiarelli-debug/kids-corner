/* Goal Stars: stadium, ball and players, all made in code.
   Light on purpose: every kind of body part is one InstancedMesh for all 22 players, shadows are flattened copies of the players
   (no shadow map), and nothing is added to the scene during a match, so no shader has to be built in the middle of one. */
import * as THREE from "./vendor/three-0.187.0.min.js";
import {HL,HW,GW,GH,BOX,BOXW,SPOT} from "./football-sim.js?v=1798530000";
import {shirtSheet} from "./football-teams.js?v=1798530000";
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),hash=(a,b=0)=>{const s=Math.sin(a*127.1+b*311.7)*43758.5453;return s-Math.floor(s)};
const canvasTex=(w,h,fn,o={})=>{const c=document.createElement("canvas");c.width=w;c.height=h;fn(c.getContext("2d"),w,h);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;if(o.wrap)t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=o.an||4;return t};

/* need = coins collected in total */
export const BALLS=[
 {id:"classic",en:"Classic",de:"Klassik",need:0,a:"#ffffff",b:"#17191f",s:"#9aa3b0"},
 {id:"sky",en:"Sky",de:"Himmel",need:40,a:"#ffffff",b:"#2f8df0",s:"#8cc4ff"},
 {id:"dino",en:"Dino",de:"Dino",need:120,a:"#b9ec6b",b:"#1f7a3a",s:"#4fa84c"},
 {id:"fire",en:"Fire",de:"Feuer",need:260,a:"#ffd34c",b:"#e8301c",s:"#ff8a20"},
 {id:"neon",en:"Neon",de:"Neon",need:480,a:"#1a1238",b:"#ff4df0",s:"#3bf0ff"},
 {id:"gold",en:"Gold",de:"Gold",need:800,a:"#ffcf3a",b:"#fff6cf",s:"#a86c00"}];
export const PARTIES=[
 {id:"arms",icon:"🙌",en:"Hooray",de:"Hurra",need:0},{id:"plane",icon:"✈️",en:"Plane",de:"Flieger",need:0},{id:"knees",icon:"🛝",en:"Knee slide",de:"Knierutscher",need:70},
 {id:"robot",icon:"🤖",en:"Robot",de:"Roboter",need:180},{id:"flip",icon:"🤸",en:"Backflip",de:"Salto",need:360}];
export const PLACES=[
 {id:"day",icon:"☀️",en:"Sunny day",de:"Sonnentag",sky:["#3f8fe0","#cfe9ff"],sun:"#fff4dc",si:2.5,dir:[-.45,1,.35],hemi:["#dff0ff","#5f8a4a",1.5],crowd:"#ffffff",roof:"#c9d2de",glow:0,exp:1},
 {id:"sunset",icon:"🌇",en:"Sunset",de:"Abendrot",sky:["#4a3a8c","#ff9a5a"],sun:"#ffc489",si:2.6,dir:[-1.1,1,.45],hemi:["#ffd9c4","#6a6a4a",1.25],crowd:"#e8bfa8",roof:"#7a5a72",glow:.6,exp:1},
 {id:"night",icon:"🌙",en:"Floodlights",de:"Flutlicht",sky:["#050817","#18264d"],sun:"#eef4ff",si:2.5,dir:[.3,1,.3],hemi:["#c4d4ff","#3a5a3a",1.15],crowd:"#7f8bb0",roof:"#1b2440",glow:1,exp:1.05}];

/* ================= ball ================= */
const PHI=(1+Math.sqrt(5))/2,norm=v=>{const l=Math.hypot(...v);return v.map(x=>x/l)};
const PENT=[];for(const a of [1,-1])for(const b of [PHI,-PHI])PENT.push([0,a,b],[a,b,0],[b,0,a]);const PN=PENT.map(norm);
const HEX=[];for(let i=0;i<12;i++)for(let j=i+1;j<12;j++)for(let k=j+1;k<12;k++){const d=(a,b)=>PN[a][0]*PN[b][0]+PN[a][1]*PN[b][1]+PN[a][2]*PN[b][2];if(d(i,j)>.4&&d(j,k)>.4&&d(i,k)>.4)HEX.push(norm([0,1,2].map(q=>PN[i][q]+PN[j][q]+PN[k][q])))}
function ballSheet(s,W=256,H=128){const c=document.createElement("canvas");c.width=W;c.height=H;const x=c.getContext("2d"),im=x.createImageData(W,H),col=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)),A=col(s.a),B=col(s.b),S=col(s.s);
 for(let j=0;j<H;j++)for(let i=0;i<W;i++){const u=(i+.5)/W*Math.PI*2,v=(j+.5)/H*Math.PI,p=[-Math.cos(u)*Math.sin(v),Math.cos(v),Math.sin(u)*Math.sin(v)];let b=9,b2=9,pent=false;const go=(L,off,pe)=>{for(const q of L){const d=Math.acos(clamp(p[0]*q[0]+p[1]*q[1]+p[2]*q[2],-1,1))+off;if(d<b){b2=b;b=d;pent=pe}else if(d<b2)b2=d}};go(PN,.055,true);go(HEX,0,false);
  const k=b2-b<.045?S:pent?B:A,o=(j*W+i)*4;im.data[o]=k[0];im.data[o+1]=k[1];im.data[o+2]=k[2];im.data[o+3]=255}
 x.putImageData(im,0,0);return c}
export const ballPicture=s=>{const src=ballSheet(s,192,96),sd=src.getContext("2d").getImageData(0,0,192,96).data,c=document.createElement("canvas"),N=96;c.width=c.height=N;const x=c.getContext("2d"),im=x.createImageData(N,N);
 for(let j=0;j<N;j++)for(let i=0;i<N;i++){const a=(i-47.5)/45,b=(47.5-j)/45,r=a*a+b*b;if(r>1)continue;const z=Math.sqrt(1-r),y=b*.92+z*.39,zz=z*.92-b*.39,u=(Math.atan2(zz,-a)/Math.PI/2+1)%1,v=Math.acos(clamp(y,-1,1))/Math.PI,o=(Math.min(95,v*96|0)*192+(u*192|0))*4,l=clamp(.5+.62*(a*-.4+b*.6+z*.7),.3,1.1),q=(j*N+i)*4;for(let k=0;k<3;k++)im.data[q+k]=sd[o+k]*l;im.data[q+3]=r>.94?(1-r)/.06*255:255}
 x.putImageData(im,0,0);return c.toDataURL()};

/* ================= stadium ================= */
function pitchTex(size){const w=size,h=Math.round(size*84/116),k=w/116;return canvasTex(w,h,(x)=>{x.scale(k,k);x.translate(58,42);x.fillStyle="#3c8f3a";x.fillRect(-58,-42,116,84);
  for(let i=-6;i<6;i++){x.fillStyle=i%2?"#46a142":"#3a8f38";x.fillRect(i*100/12,-42,100/12,84)}x.fillStyle="#2f7a34";x.fillRect(-58,-42,5.5,84);x.fillRect(52.5,-42,5.5,84);
  for(let i=0;i<9000;i++){x.fillStyle=i%2?"#ffffff09":"#0000000a";x.fillRect(hash(i)*116-58,hash(i,3)*84-42,.07+hash(i,5)*.1,.2+hash(i,7)*.3)}
  x.strokeStyle="#f4fbf4";x.fillStyle="#f4fbf4";x.lineWidth=.16;x.strokeRect(-HL,-HW,HL*2,HW*2);x.beginPath();x.moveTo(0,-HW);x.lineTo(0,HW);x.stroke();x.beginPath();x.arc(0,0,9.15,0,7);x.stroke();const dot=(a,b)=>{x.beginPath();x.arc(a,b,.28,0,7);x.fill()};dot(0,0);
  for(const s of [1,-1]){x.strokeRect(s>0?HL-BOX:-HL,-BOXW,BOX,BOXW*2);x.strokeRect(s>0?HL-5.5:-HL,-9.2,5.5,18.4);dot(s*(HL-SPOT),0);const a=Math.acos((BOX-SPOT)/9.15);x.beginPath();x.arc(s*(HL-SPOT),0,9.15,s>0?Math.PI-a:-a,s>0?Math.PI+a:a);x.stroke();for(const t of [1,-1]){x.beginPath();const c=s>0?(t>0?Math.PI:Math.PI/2):(t>0?-Math.PI/2:0);x.arc(s*HL,t*HW,1,c,c+Math.PI/2);x.stroke()}}},{an:8})}
/* a rounded rectangle around the pitch, as points with a direction outwards */
const PATH=(()=>{const a=HL+6,b=HW+5.5,r=7,P=[];for(const [sx,sz,t0] of [[1,1,0],[-1,1,1],[-1,-1,2],[1,-1,3]])for(let i=0;i<=8;i++){const t=(t0+i/8)*Math.PI/2;P.push([sx*(a-r)+Math.cos(t)*r,sz*(b-r)+Math.sin(t)*r,Math.cos(t),Math.sin(t)])}P.push(P[0]);let l=0;P.forEach((p,i)=>{if(i)l+=Math.hypot(p[0]-P[i-1][0],p[1]-P[i-1][1]);p[4]=l});return P})();
const AROUND=PATH[PATH.length-1][4];
function strip(o0,y0,o1,y1,rep,back){const p=[],u=[],ix=[];PATH.forEach((q,i)=>{p.push(q[0]+q[2]*o0,y0,q[1]+q[3]*o0,q[0]+q[2]*o1,y1,q[1]+q[3]*o1);const t=q[4]/AROUND;u.push(t*rep,0,t*rep,1);if(i){const a=i*2-2;back?ix.push(a,a+1,a+2,a+2,a+1,a+3):ix.push(a,a+2,a+1,a+2,a+3,a+1)}});const g=new THREE.BufferGeometry();g.setAttribute("position",new THREE.Float32BufferAttribute(p,3));g.setAttribute("uv",new THREE.Float32BufferAttribute(u,2));g.setIndex(ix);g.computeVertexNormals();return g}
const ADS=[["KIDS' CORNER","#e0312b","#fff"],["DINO MATH","#14503f","#b6f36b"],["TURBO RACERS","#ff7a1a","#231008"],["POP STAR DEUTSCH","#16204a","#ffd34c"],["WIGGLE WORMS","#8bd13c","#123a1e"],["ROBOT STORM","#2a1466","#5ff0ff"]];
export function makeStadium(scene,{low}={}){const g=new THREE.Group();scene.add(g);const mats={};
 const grass=new THREE.MeshLambertMaterial({map:pitchTex(low?1024:2048)}),field=new THREE.Mesh(new THREE.PlaneGeometry(116,84).rotateX(-Math.PI/2),grass);g.add(field);
 const rim=new THREE.Mesh(new THREE.PlaneGeometry(150,120).rotateX(-Math.PI/2),new THREE.MeshLambertMaterial({color:"#8a4a3a"}));rim.position.y=-.05;g.add(rim);
 const ads=canvasTex(2048,64,(x,w,h)=>{const k=w/ADS.length;ADS.forEach(([t,b,c],i)=>{x.fillStyle=b;x.fillRect(i*k,0,k,h);x.fillStyle=c;x.font="800 42px 'Baloo 2',system-ui,sans-serif";x.textAlign="center";x.textBaseline="middle";x.fillText(t,i*k+k/2,h/2+3,k-20)})},{wrap:true});
 g.add(new THREE.Mesh(strip(0,0,.12,1.05,5),new THREE.MeshBasicMaterial({map:ads})));
 /* two layers of people; they bounce in turns when somebody scores */
 const people=document.createElement("canvas");people.width=1024;people.height=256;const mk=()=>{const t=new THREE.CanvasTexture(people);t.colorSpace=THREE.SRGBColorSpace;t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=4;return t},T=[mk(),mk()];
 const cm=T.map(map=>new THREE.MeshBasicMaterial({map}));mats.crowd=cm;g.add(new THREE.Mesh(strip(.8,1.3,17,10.5,17),cm[0]),new THREE.Mesh(strip(16.6,13,33,27,17),cm[1]));
 const wall=mats.wall=new THREE.MeshLambertMaterial({color:"#8d97a6"}),face=mats.face=new THREE.MeshBasicMaterial({color:"#1f5bd6"});
 g.add(new THREE.Mesh(strip(.12,1.05,.8,1.3,1),wall),new THREE.Mesh(strip(17,10.5,17,11.2,1),wall),new THREE.Mesh(strip(16.4,11.2,16.4,13,1),face),new THREE.Mesh(strip(33,27,33.5,34,1),wall));
 const roof=mats.roof=new THREE.MeshBasicMaterial({color:"#c9d2de"});g.add(new THREE.Mesh(strip(13,36,34,33,1,true),roof),new THREE.Mesh(strip(13,36,13,37.4,1,true),roof));
 const lamp=mats.lamp=new THREE.MeshBasicMaterial({color:"#ffffff"}),lamps=new THREE.InstancedMesh(new THREE.BoxGeometry(3.2,.5,.5),lamp,24),m4=new THREE.Matrix4(),q=new THREE.Quaternion(),up=new THREE.Vector3(0,1,0);for(let i=0;i<24;i++){const p=PATH[Math.round(i/24*(PATH.length-1))];const a=(i%12)/12*92-42,s=i<12?1:-1;q.setFromAxisAngle(up,0);m4.compose(new THREE.Vector3(a,35.4,s*(HW+5.5+13)),q,new THREE.Vector3(1,1,1));lamps.setMatrixAt(i,m4)}lamps.frustumCulled=false;g.add(lamps);
 /* goals */
 const white=new THREE.MeshLambertMaterial({color:"#ffffff",emissive:"#555"}),netTex=canvasTex(64,64,x=>{x.clearRect(0,0,64,64);x.strokeStyle="#ffffffd0";x.lineWidth=5;x.strokeRect(0,0,64,64)},{wrap:true}),nets=[];
 const posts=new THREE.InstancedMesh(new THREE.CylinderGeometry(.075,.075,1,10),white,6),pv=new THREE.Vector3(),sc=new THREE.Vector3(),ax=new THREE.Vector3(1,0,0);let pi=0;
 for(const s of [1,-1]){for(const z of [GW,-GW])posts.setMatrixAt(pi++,m4.compose(pv.set(s*HL,GH/2,z),q.identity(),sc.set(1,GH,1)));posts.setMatrixAt(pi++,m4.compose(pv.set(s*HL,GH,0),q.setFromAxisAngle(ax,Math.PI/2),sc.set(1,GW*2+.15,1)));
  const P=(d,y,z)=>[s*(HL+d),y,z],quad=(a,b,c,d,u,v)=>[[a,b,c,a,c,d],[[0,0],[u,0],[u,v],[0,0],[u,v],[0,v]]],D=2,Q=[quad(P(D,0,-GW),P(D,0,GW),P(1.1,GH,GW),P(1.1,GH,-GW),26,9),quad(P(0,GH,-GW),P(0,GH,GW),P(1.1,GH,GW),P(1.1,GH,-GW),26,4),quad(P(0,0,GW),P(D,0,GW),P(1.1,GH,GW),P(0,GH,GW),7,9),quad(P(0,0,-GW),P(D,0,-GW),P(1.1,GH,-GW),P(0,GH,-GW),7,9)];
  const ng=new THREE.BufferGeometry();ng.setAttribute("position",new THREE.Float32BufferAttribute(Q.flatMap(k=>k[0].flat()),3));ng.setAttribute("uv",new THREE.Float32BufferAttribute(Q.flatMap(k=>k[1].flat()),2));
  const n=new THREE.Mesh(ng,new THREE.MeshBasicMaterial({map:netTex,transparent:true,side:THREE.DoubleSide,depthWrite:false,opacity:.8}));n.renderOrder=3;nets.push(n);g.add(n)}
 posts.frustumCulled=false;g.add(posts);
 const flags=new THREE.InstancedMesh(new THREE.ConeGeometry(.28,.5,3),new THREE.MeshLambertMaterial({color:"#ff5a1f"}),4),poles=new THREE.InstancedMesh(new THREE.CylinderGeometry(.03,.03,1.5,6),white,4);[[1,1],[1,-1],[-1,1],[-1,-1]].forEach(([a,b],i)=>{poles.setMatrixAt(i,m4.compose(pv.set(a*HL,.75,b*HW),q.identity(),sc.set(1,1,1)));flags.setMatrixAt(i,m4.compose(pv.set(a*HL+.2,1.4,b*HW),q.setFromAxisAngle(new THREE.Vector3(0,0,1),-Math.PI/2),sc.set(1,1,.3)))});g.add(poles,flags);
 let bounce=0,shake=[0,0];
 return {
  /* fill the stands with the colours of both teams */
  fans(a,b){const x=people.getContext("2d"),rows=11,cols=40,cw=1024/cols,rh=256/rows,mix=[a.shirt,a.shirt,a.shirt,b.shirt,a.shorts,"#e8e8ee","#30343f","#c9a23a","#7c8794"],skin=["#f1c9a5","#d9a074","#a86f47","#6b4228"];x.fillStyle="#20242e";x.fillRect(0,0,1024,256);
   for(let r=0;r<rows;r++)for(let c=0;c<cols;c++){const h=hash(c+r*57,9);if(h<.05)continue;const px=(c+.5+(hash(c,r)-.5)*.3)*cw,py=r*rh+rh*.35;x.fillStyle=mix[Math.floor(hash(c*3+1,r)*mix.length)];x.beginPath();x.roundRect(px-cw*.38,py+rh*.12,cw*.76,rh*.62,5);x.fill();if(h>.72)for(const s of [1,-1]){x.fillRect(px+s*cw*.34-2,py-rh*.28,5,rh*.5)}x.fillStyle=skin[Math.floor(hash(r*5,c)*4)];x.beginPath();x.arc(px,py,cw*.23,0,7);x.fill();x.fillStyle=["#2a1a12","#5a3a1c","#111","#c9a050"][Math.floor(hash(r,c*7)*4)];x.beginPath();x.arc(px,py-1.5,cw*.23,Math.PI,0);x.fill()}
   T.forEach(t=>t.needsUpdate=true);mats.team=a.shirt;mats.face.color.set(a.shirt).multiplyScalar(mats.dim||.8)},
  look(p){mats.dim=p.glow===1?.35:.8;if(mats.team)mats.face.color.set(mats.team).multiplyScalar(mats.dim);cm.forEach((m,i)=>{m.color.set(p.crowd);if(i)m.color.multiplyScalar(.85)});roof.color.set(p.roof);wall.color.set(p.glow===1?"#3a4460":"#8d97a6");lamp.color.set(p.glow?"#ffffff":"#dfe6ee")},
  cheer(s){bounce=s},net(i){shake[i]=1},
  update(t,dt){bounce=Math.max(0,bounce-dt);const k=Math.min(1,bounce)*.022;T[0].offset.y=Math.abs(Math.sin(t*9))*k;T[1].offset.y=Math.abs(Math.sin(t*9+1.3))*k;nets.forEach((n,i)=>{shake[i]=Math.max(0,shake[i]-dt*1.3);n.position.x=(i?-1:1)*Math.sin(shake[i]*14)*.18*shake[i]})}}}

/* ================= players ================= */
export const NF=23;/* numbers per player: x y z heading, lift pitch roll yaw, torso pitch yaw, head, arms 6, legs 6 */
const SK=["#f3cba8","#e6b48a","#c98d5f","#9a623c","#6b4128"],HR=["#1b1512","#3a2415","#6b4322","#c79a4b","#111116","#8a3d1c"];
const TONES={ita:[0,1,1,2],ger:[0,0,1,3],bra:[1,2,3,4],arg:[0,1,1,2],fra:[0,2,3,4],esp:[0,1,1,2],eng:[0,0,2,4],por:[1,1,2,3],ned:[0,0,1,4],mar:[1,2,2,3],usa:[0,1,3,4],jpn:[0,1,1,1]};
const cap=(r,l,x=0,y=0,z=0,s=8)=>new THREE.CapsuleGeometry(r,l,3,s).translate(x,y,z);
/* geometry with its own colours, used for faces */
function painted(list){const p=[],n=[],c=[],k=new THREE.Color();for(const [g0,h] of list){const g=g0.index?g0.toNonIndexed():g0;p.push(...g.attributes.position.array);n.push(...g.attributes.normal.array);k.set(h);for(let i=0;i<g.attributes.position.count;i++)c.push(k.r,k.g,k.b)}const g=new THREE.BufferGeometry();g.setAttribute("position",new THREE.Float32BufferAttribute(p,3));g.setAttribute("normal",new THREE.Float32BufferAttribute(n,3));g.setAttribute("color",new THREE.Float32BufferAttribute(c,3));return g}
const join=l=>{const g=painted(l.map(x=>[x,"#ffffff"]));g.deleteAttribute("color");return g};
export function makeCast(scene,{low}={}){
 const lam=new THREE.MeshLambertMaterial({color:"#fff"}),gloss=new THREE.MeshPhongMaterial({color:"#fff",shininess:60,specular:"#555"}),S=1.18,parts=[];
 const add=(geo,n,mat=lam)=>{const m=new THREE.InstancedMesh(geo,mat,n);m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);m.setColorAt(0,new THREE.Color("#fff"));m.frustumCulled=false;scene.add(m);parts.push(m);return m};
 /* shirt: a turned shape, flattened front to back; the seam is on the left side */
 const torsoG=()=>{const g=new THREE.LatheGeometry([[.148,-.07],[.152,.02],[.15,.12],[.17,.26],[.193,.38],[.188,.45],[.13,.505],[.062,.53]].map(q=>new THREE.Vector2(...q)),14,Math.PI/2);g.scale(1.06,1,.66);const uv=g.attributes.uv,ps=g.attributes.position;for(let i=0;i<uv.count;i++)uv.setY(i,clamp((ps.getY(i)+.07)/.6,0,1));g.computeVertexNormals();return g};
 const shirts=[0,1].map(()=>{const mat=new THREE.MeshLambertMaterial({map:canvasTex(4,4,x=>{x.fillStyle="#fff";x.fillRect(0,0,4,4)})});
  mat.onBeforeCompile=s=>{s.vertexShader=s.vertexShader.replace("#include <common>","#include <common>\nattribute vec2 cell;").replace("#include <uv_vertex>","#include <uv_vertex>\nvMapUv=vec2((cell.x+uv.x)*.25,1.-(cell.y+1.-uv.y)/3.);")};mat.customProgramCacheKey=()=>"shirt";
  const g=torsoG();const cell=new Float32Array(22);for(let i=0;i<11;i++){cell[i*2]=i%4;cell[i*2+1]=Math.floor(i/4)}g.setAttribute("cell",new THREE.InstancedBufferAttribute(cell,2));return add(g,11,mat)});
 const pelvis=add(new THREE.SphereGeometry(.16,12,8).scale(1.04,.78,.76).translate(0,-.03,0),22),shorts=add(new THREE.CylinderGeometry(.093,.118,.27,10).translate(0,-.1,0),44),thigh=add(join([cap(.073,.3,0,-.22,0),new THREE.SphereGeometry(.066,8,6).translate(0,-.43,.008)]),44);
 const shin=add(join([cap(.056,.25,0,-.2,-.004),new THREE.SphereGeometry(.064,8,6).scale(1,1.7,1).translate(0,-.14,-.018)]),44),boot=add(join([cap(.05,.13,0,0,0).rotateX(Math.PI/2).scale(1,.86,1).translate(0,-.415,.055),new THREE.SphereGeometry(.052,8,6).translate(0,-.39,-.01)]),44,gloss);
 const sleeve=add(new THREE.CapsuleGeometry(.066,.13,3,8).translate(0,-.075,0),44),arm=add(cap(.043,.2,0,-.15,0),44),fore=add(join([cap(.037,.17,0,-.11,0)]),44),hand=add(new THREE.SphereGeometry(.05,8,6).scale(.8,1.15,.9).translate(0,-.27,0),44);
 const head=add(join([new THREE.SphereGeometry(.125,14,11).scale(.9,1.1,.98).translate(0,.135,.01),new THREE.CylinderGeometry(.05,.055,.12,8).translate(0,0,-.005),new THREE.SphereGeometry(.022,6,5).translate(0,.12,.135),new THREE.SphereGeometry(.028,6,5).scale(.5,1,1).translate(.113,.125,0),new THREE.SphereGeometry(.028,6,5).scale(.5,1,1).translate(-.113,.125,0)]),22);
 const E=[];for(const s of [1,-1])E.push([new THREE.SphereGeometry(.023,8,6).scale(1,1,.5).translate(s*.043,.155,.118),"#ffffff"],[new THREE.SphereGeometry(.0125,6,5).scale(1,1,.6).translate(s*.042,.154,.128),"#20150f"],[new THREE.BoxGeometry(.042,.01,.012).rotateZ(s*-.12).translate(s*.044,.19,.119),"#2a1a12"]);E.push([new THREE.TorusGeometry(.03,.007,5,8,Math.PI).rotateZ(Math.PI).rotateX(-.25).translate(0,.085,.116),"#8a3a34"]);
 const face=add(painted(E),22,new THREE.MeshLambertMaterial({vertexColors:true}));
 /* three hair styles; each player shows one of them */
 const dome=(t,o)=>new THREE.SphereGeometry(.133,14,8,0,Math.PI*2,0,t).scale(.92,1.1,1).rotateX(o).translate(0,.142,-.002);
 const hair=[dome(1.35,-.45),join([dome(1.45,-.5),new THREE.SphereGeometry(.05,8,6).scale(1.5,.8,1.4).translate(0,.27,.075),new THREE.SphereGeometry(.05,8,6).scale(1.5,.9,1.5).translate(0,.285,.01)]),join([0,1,2,3,4,5,6,7,8].map(i=>new THREE.SphereGeometry(.062,7,5).translate(Math.cos(i*2.4)*.075*Math.sqrt(i/3),.235-i*.006,Math.sin(i*2.4)*.075*Math.sqrt(i/3)-.03)).concat(dome(1.5,-.55)))].map(g=>add(g,22));
 /* flat dark copies on the grass. The stencil keeps overlapping parts from getting darker */
 const shMat=new THREE.MeshBasicMaterial({color:"#001a06",transparent:true,opacity:.36,depthWrite:false,side:THREE.DoubleSide,stencilWrite:true,stencilFunc:THREE.EqualStencilFunc,stencilRef:0,stencilZPass:THREE.IncrementStencilOp,polygonOffset:true,polygonOffsetFactor:-2}),shade=new THREE.Group();shade.matrixAutoUpdate=false;scene.add(shade);
 for(const m of [...parts]){if(m===face||m===hand||hair.includes(m))continue;const s=new THREE.InstancedMesh(m.geometry,shMat,m.count);s.instanceMatrix=m.instanceMatrix;s.frustumCulled=false;s.renderOrder=1;shade.add(s)}
 const ball=new THREE.Mesh(new THREE.SphereGeometry(.16,20,14),new THREE.MeshPhongMaterial({shininess:50,specular:"#444"}));scene.add(ball);const bs=new THREE.Mesh(ball.geometry,shMat);bs.matrixAutoUpdate=false;bs.renderOrder=1;shade.add(bs);shade.visible=!low;
 /* soft spots under everybody, always there */
 const spotTex=canvasTex(64,64,x=>{const g=x.createRadialGradient(32,32,2,32,32,31);g.addColorStop(0,"#000c");g.addColorStop(1,"#0000");x.fillStyle=g;x.fillRect(0,0,64,64)}),spots=new THREE.InstancedMesh(new THREE.PlaneGeometry(1,1).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({map:spotTex,transparent:true,opacity:.55,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1}),23);spots.frustumCulled=false;scene.add(spots);
 const trail=new THREE.InstancedMesh(new THREE.SphereGeometry(.15,8,6),new THREE.MeshBasicMaterial({color:"#fff",transparent:true,opacity:.22,depthWrite:false}),10);trail.frustumCulled=false;trail.renderOrder=4;scene.add(trail);const tp=[];
 /* ---------- one frame of numbers → matrices ---------- */
 const M=()=>new THREE.Matrix4(),root=M(),tor=M(),hd=M(),up=M(),lo=M(),tmp=M(),eu=new THREE.Euler(0,0,0,"YXZ"),qt=new THREE.Quaternion(),ps=new THREE.Vector3(),one=new THREE.Vector3(1,1,1),zero=new THREE.Matrix4().makeScale(0,0,0);
 const joint=(o,p,x,y,z,rx,ry,rz)=>o.multiplyMatrices(p,tmp.compose(ps.set(x,y,z),qt.setFromEuler(eu.set(rx,ry,rz)),one));
 const styles=new Uint8Array(22);
 function write(F){for(let i=0;i<22;i++){const o=i*NF,f=k=>F[o+k];
   root.compose(ps.set(f(0),f(1)+(.9+f(4))*S,f(2)),qt.setFromEuler(eu.set(f(5),f(3)+f(7),f(6))),one.set(S,S,S));one.set(1,1,1);pelvis.setMatrixAt(i,root);
   joint(tor,root,0,.06,0,f(8),f(9),0);shirts[i<11?0:1].setMatrixAt(i%11,tor);joint(hd,tor,0,.555,0,f(10),0,0);head.setMatrixAt(i,hd);face.setMatrixAt(i,hd);hair.forEach((h,k)=>h.setMatrixAt(i,styles[i]===k?hd:zero));
   for(const L of [0,1]){const s=L?-1:1,a=11+L*3,l=17+L*3,j=i*2+L;joint(up,tor,s*.2,.43,0,f(a),0,s*f(a+1));sleeve.setMatrixAt(j,up);arm.setMatrixAt(j,up);joint(lo,up,0,-.27,0,f(a+2),0,0);fore.setMatrixAt(j,lo);hand.setMatrixAt(j,lo);
    joint(up,root,s*.085,-.05,0,f(l),0,s*f(l+1));shorts.setMatrixAt(j,up);thigh.setMatrixAt(j,up);joint(lo,up,0,-.43,0,f(l+2),0,0);shin.setMatrixAt(j,lo);boot.setMatrixAt(j,lo)}
   spots.setMatrixAt(i,tmp.compose(ps.set(f(0),.012,f(2)),qt.identity(),one.set(1.25,1,1.25)));one.set(1,1,1)}
  for(const m of parts)m.instanceMatrix.needsUpdate=true}
 const ax=new THREE.Vector3(),dq=new THREE.Quaternion();let bx=0,by=0,bz=0;
 function setBall(x,y,z,hot){const dx=x-bx,dz=z-bz,d=Math.hypot(dx,dz);if(d>.001&&d<3){ball.quaternion.premultiply(dq.setFromAxisAngle(ax.set(dz/d,0,-dx/d),d/.16))}ball.position.set(x,y+.05,z);bx=x;by=y;bz=z;ball.updateMatrix();bs.matrix.copy(ball.matrix);bs.matrixWorldNeedsUpdate=true;
  const k=.55+y*.12;spots.setMatrixAt(22,tmp.compose(ps.set(x,.014,z),qt.identity(),one.set(k,1,k)));one.set(1,1,1);spots.instanceMatrix.needsUpdate=true;tp.unshift([x,y+.05,z]);tp.length=Math.min(tp.length,10);for(let i=0;i<10;i++){const q=hot&&tp[i]&&i?tp[i]:null,w=1-i/11;q?trail.setMatrixAt(i,tmp.compose(ps.set(...q),qt.identity(),one.set(w,w,w))):trail.setMatrixAt(i,zero)}one.set(1,1,1);trail.instanceMatrix.needsUpdate=true}
 const F=new Float32Array(22*NF),T=new Float32Array(NF),ph=new Float32Array(22);let fresh=true,party="arms";
 const setT=(...a)=>{for(let i=0;i<a.length;i+=2)T[a[i]]=a[i+1]};
 /* ---------- how everybody stands, runs, kicks, dives ---------- */
 function animate(W,dt){for(const p of W.P){const o=p.id*NF,v=Math.hypot(p.vx,p.vz),a=Math.min(1,v/8.2),dirn=p.vx*Math.sin(p.h)+p.vz*Math.cos(p.h)<-.3?-1:1;ph[p.id]+=dirn*v*dt/(.42+v*.036);const c=ph[p.id],s=Math.sin(c),k=Math.cos(c),mv=Math.min(1,v/1.2);let rate=18,t=p.at,raw=false;T.fill(0);
   /* running or standing */
   const A=mv*(.28+.62*a);setT(4,mv*(Math.abs(k)*.055*a-.035)-.012,5,.05+a*.16*dirn,8,.05*a,9,s*.22*A,10,-.06,11,s*A*1.05,12,.16+.08*a,13,-(.25+1.15*a*mv),14,-s*A*1.05,15,.16+.08*a,16,-(.25+1.15*a*mv),17,-s*A-.06-a*.1,18,.05*(1-mv)+.02,19,.12+mv*a*1.75*Math.max(0,k*dirn)+.1*mv,20,s*A-.06-a*.1,21,.05*(1-mv)+.02,22,.12+mv*a*1.75*Math.max(0,-k*dirn)+.1*mv);
   if(!mv){const q=Math.sin(W.t*2+p.id);T[4]-=.01+q*.006;T[11]+=q*.04;T[14]-=q*.04}
   if(p.role==="gk"&&!p.act&&v<2){setT(4,-.12,5,.2,17,-.5,19,.75,20,-.5,22,.75,18,.18,21,.18,11,-.5,14,-.5,12,.45,15,.45,13,-.7,16,-.7)}
   switch(p.act){
    case "kick":{const w=t<.1;rate=w?34:30;setT(5,w?.12:-.08,8,w?0:.16,9,w?.3:-.35,12,.9,15,.5,13,-.3,20,w?.75:-1.25,22,w?1.35:.12,17,.08,19,.28);break}
    case "slide":rate=16;if(t<.72)setT(4,-.66,5,-1.12,6,.18,8,.5,10,.4,20,-.32,22,.05,21,.05,17,-.55,19,1.5,18,.3,11,.5,12,1.1,14,.6,15,.9,13,-.3,16,-.3);else setT(4,-.3,5,.35,17,-1,19,1.6,20,-.3,22,1.2);break;
    case "fall":rate=13;if(t<p.al-.4)setT(4,-.76,5,1.42,10,-.5,11,-2.5,14,-2.2,12,.5,15,.6,13,-.6,16,-.8,17,.05,20,-.2,19,.4,22,.9);else setT(4,-.35,5,.5,17,-1.1,19,1.7,20,-.2,22,1.3);break;
    case "dive":{const side=p.dir*-Math.sin(p.h);rate=15;if(t<.85){const q=clamp(t/.4,0,1);setT(4,-.72*q*q+Math.sin(q*Math.PI)*.35,6,-side*(.5+.98*q),11,-2.85,14,-2.85,12,.12,15,.12,13,-.05,16,-.05,17,side>0?.1:-.5,20,side>0?-.5:.1,19,.3,22,.5,10,-.2)}else setT(4,-.4,5,.6,17,-1.1,19,1.7,20,-.4,22,1.3);break}
    case "save":rate=22;setT(4,-.16,5,.12,11,-1.5,14,-1.5,12,-.1,15,-.1,13,-.5,16,-.5,17,-.5,19,.8,20,-.5,22,.8);break;
    case "hold":setT(11,-.95,14,-.95,12,-.22,15,-.22,13,-.95,16,-.95);break;
    case "head":rate=20;setT(5,.1,8,t<.16?-.35:.4,10,t<.16?-.3:.35,11,-.7,14,-.7,12,.9,15,.9,13,-.8,16,-.8,17,.25,19,.9,20,.3,22,1);break;
    case "throw":rate=26;setT(8,.3,11,-1.5,14,-1.5,13,-.2,16,-.2);break;
    case "trick":{const q=t/p.al;rate=26;F[o+7]=p.dir*Math.PI*2*q;T[7]=F[o+7];if(q>.93)F[o+7]=T[7]=0;setT(12,1.1,15,1.1,13,-.3,16,-.3,20,-.7*Math.sin(q*9),22,.9);break}
    case "sad":rate=5;setT(8,.35,10,.55,11,-.1,14,-.1,4,-.03);if(p.id%3===0)setT(11,-2.5,14,-2.5,12,-.2,15,-.2,13,-1.9,16,-1.9,10,.2);break;
    case "cheer":{rate=16;const j=Math.abs(Math.sin(W.t*7+p.id));T[4]+=j*.22;setT(11,-2.8+j*.3,14,-2.8+j*.3,12,.35,15,.35,13,-.2,16,-.2);break}
    case "party":rate=14;if(party==="knees")setT(4,-.47,5,-.12,8,-.3,10,-.3,17,.12,20,.12,19,2.05,22,2.05,18,.15,21,.15,11,-1.2,14,-1.2,12,1.3,15,1.3,13,-.1,16,-.1);
     else if(party==="plane")setT(5,.35,6,Math.sin(t*4)*.38,12,1.5,15,1.5,11,0,14,0,13,0,16,0,17,-Math.sin(t*11)*.6,20,Math.sin(t*11)*.6,19,.8,22,.8,7,Math.sin(t*2)*.9);
     else if(party==="robot"){rate=40;const q=Math.floor(t*4)%4;setT(11,q%2?-1.57:0,13,q%2?0:-1.57,14,q%2?0:-1.57,16,q%2?-1.57:0,12,.2,15,.2,9,[-.5,0,.5,0][q],10,[0,.2,0,-.2][q],7,[-.4,0,.4,0][q])}
     else if(party==="flip"){const c1=(t%1.5)/.8;if(c1<1){raw=true;T[4]=Math.sin(c1*Math.PI)*.95-.1;T[5]=-Math.PI*2*(c1*c1*(3-2*c1));setT(17,-1.5*Math.sin(c1*Math.PI),20,-1.5*Math.sin(c1*Math.PI),19,1.9*Math.sin(c1*Math.PI),22,1.9*Math.sin(c1*Math.PI),11,-2.4+c1*2,14,-2.4+c1*2)}else{if(F[o+5]<-4)F[o+5]=0;setT(11,-2.7,14,-2.7,12,.5,15,.5,4,-.08,17,-.2,20,-.2,19,.4,22,.4)}}
     else{const j=Math.abs(Math.sin(t*5.5));T[4]+=j*.4;setT(11,-2.9,14,-2.9,12,.3,15,.3,13,-.15,16,-.15,17,-.3*j,20,-.3*j,19,.9*j,22,.9*j)}}
   if(W.set?.kind==="throw"&&W.set.taker===p&&W.ball.y>1.5)setT(11,-2.75,14,-2.75,12,-.05,15,-.05,13,-.5,16,-.5,8,-.12);
   if(raw||fresh){for(let i=4;i<NF;i++)F[o+i]=T[i]}else{const q=1-Math.exp(-dt*rate);for(let i=4;i<NF;i++)F[o+i]+=(T[i]-F[o+i])*q}
   F[o]=p.x;F[o+1]=p.y;F[o+2]=p.z;F[o+3]=p.h}
  fresh=false}
 return {F,write,setBall,animate,snap(){fresh=true;tp.length=0},
  party(id){party=id},shadows(on){shade.visible=on},
  sunFrom(d){const [x,y,z]=d;shade.matrix.set(1,-x/y,0,0, 0,.0001,0,.02, 0,-z/y,1,0, 0,0,0,1);shade.matrixWorldNeedsUpdate=true},
  ballLook(s){const m=ball.material;m.map?.dispose();m.map=new THREE.CanvasTexture(ballSheet(s));m.map.colorSpace=THREE.SRGBColorSpace;m.map.anisotropy=4;m.emissive.set(s.id==="neon"?"#ffffff":"#000");m.emissiveMap=m.map;m.emissiveIntensity=s.id==="neon"?.7:0;trail.material.color.set(s.id==="classic"?"#ffffff":s.id==="neon"?s.b:s.a)},
  /* put on the shirts: two kits, two team ids, the numbers */
  dress(kits,ids,nums,seed=1){const c=new THREE.Color(),keep=[{shirt:"#35cfe6",shorts:"#12414f",socks:"#35cfe6",ink:"#0b2a33"},{shirt:"#ff8fc8",shorts:"#8a2f66",socks:"#ff8fc8",ink:"#3a0f2a"}];
   for(const t of [0,1]){const K=kits[t],m=shirts[t].material;m.map.dispose();m.map=new THREE.CanvasTexture(shirtSheet(K,keep[t],nums));m.map.colorSpace=THREE.SRGBColorSpace;m.map.anisotropy=8;
    for(let i=0;i<11;i++){const id=t*11+i,k=i?K:keep[t],h=hash(i*7+3,ids[t].charCodeAt(0)+ids[t].charCodeAt(1)*3+t*seed),tn=TONES[ids[t]]||[0,1,2,3],sk=SK[tn[Math.floor(h*tn.length)]],hc=tn[Math.floor(h*tn.length)]>1?HR[Math.floor(hash(i,5)*2)*4]:HR[Math.floor(hash(i*3,h*9)*HR.length)];styles[id]=Math.floor(hash(i*11,h*31)*3);
     shirts[t].setColorAt(i,c.set("#fff"));pelvis.setColorAt(id,c.set(k.shorts));head.setColorAt(id,c.set(sk));face.setColorAt(id,c.set("#fff"));hair.forEach(m=>m.setColorAt(id,c.set(hc)));
     for(const j of [id*2,id*2+1]){shorts.setColorAt(j,c.set(k.shorts));thigh.setColorAt(j,c.set(sk));shin.setColorAt(j,c.set(k.socks));sleeve.setColorAt(j,c.set(k.shirt));arm.setColorAt(j,c.set(i?sk:k.shirt));fore.setColorAt(j,c.set(i?sk:k.shirt));hand.setColorAt(j,c.set(i?sk:"#f4f6fa"));boot.setColorAt(j,c.set(["#ffd34c","#ff4d3a","#15171c","#35e0ff","#f4f6fa"][Math.floor(hash(i*13,h*3)*5)]))}}}
   for(const m of parts)m.instanceColor.needsUpdate=true}}}

/* ================= rings, arrow, aim, confetti ================= */
export function makeMarks(scene){const flat=(r,w,c,o)=>{const m=new THREE.Mesh(new THREE.RingGeometry(r-w,r,28).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({color:c,transparent:true,opacity:o,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-3}));m.position.y=.03;m.renderOrder=2;scene.add(m);return m};
 const me=flat(.85,.17,"#ffd34c",1),mate=flat(.75,.12,"#8ff0ff",.9),arrow=new THREE.Mesh(new THREE.ConeGeometry(.24,.42,4).rotateX(Math.PI),new THREE.MeshBasicMaterial({color:"#ffd34c"})),aim=new THREE.Mesh(new THREE.RingGeometry(.26,.4,24).rotateY(-Math.PI/2),new THREE.MeshBasicMaterial({color:"#ff3b30",transparent:true,opacity:.95,side:THREE.DoubleSide,depthTest:false}));aim.renderOrder=6;scene.add(arrow,aim);
 const N=220,g=new THREE.BufferGeometry(),pos=new Float32Array(N*3).fill(-50),col=new Float32Array(N*3),vel=new Float32Array(N*3),c=new THREE.Color();for(let i=0;i<N;i++){c.set(["#ffd34c","#ff4d6d","#3ddc97","#7cf0ff","#ffffff"][i%5]);c.toArray(col,i*3)}g.setAttribute("position",new THREE.BufferAttribute(pos,3));g.setAttribute("color",new THREE.BufferAttribute(col,3));const conf=new THREE.Points(g,new THREE.PointsMaterial({size:.24,vertexColors:true}));conf.frustumCulled=false;scene.add(conf);let live=0;
 return {me,mate,arrow,aim,hide(){me.visible=mate.visible=arrow.visible=aim.visible=false},
  confetti(x,z){live=5;for(let i=0;i<N;i++){pos[i*3]=x+(Math.random()-.5)*16;pos[i*3+1]=5+Math.random()*8;pos[i*3+2]=z+(Math.random()-.5)*16;vel[i*3]=(Math.random()-.5)*2;vel[i*3+1]=-1.2-Math.random()*1.4;vel[i*3+2]=(Math.random()-.5)*2}},
  clear(){live=0;pos.fill(-50);g.attributes.position.needsUpdate=true},
  update(t,dt){if(live<=0)return;live-=dt;for(let i=0;i<N;i++){pos[i*3]+=(vel[i*3]+Math.sin(t*5+i))*dt;pos[i*3+1]=live<=0?-50:Math.max(.05,pos[i*3+1]+vel[i*3+1]*dt);pos[i*3+2]+=vel[i*3+2]*dt}g.attributes.position.needsUpdate=true}}}
