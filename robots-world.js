/* Robot Storm: builds one arena (floor, cover, walls, gates, sky) from the table below. */
import * as THREE from "./vendor/three-0.187.0.min.js";
import {merge} from "./race-cars.js?v=1797932400";
import {canvasTex,hash2} from "./race-world.js?v=1797932400";
import {bx,cy} from "./robots-models.js?v=1797940000";

export const HALF=27; /* the arena reaches from -27 to 27 metres */
/* cover: [kind, x, z, turned]; everything is repeated on the opposite side, so both halves are the same */
const BOX={cont:[6.4,2.6,2.8],crate:[1.8,1.8,1.25],plat:[7,5,1.25],pil:[1.9,1.9,7],bar:[4,.8,1.15],big:[3.2,3.2,2.6]};
export const ARENAS=[
 {id:"factory",icon:"🏭",en:"Factory",de:"Fabrik",
  cover:[["cont",-14,-15,0],["crate",-9.6,-14.6,0],["plat",15,-13,0],["pil",-10,0,0],["pil",10,-6.5,0],["bar",0,-11,0],["bar",-17,-6,1],["crate",20.6,-4,0],["big",-21,-21,0],["cont",4.5,-20.5,0],["crate",-3.2,-20,0]],pads:[[-9.4,-18],[21.6,-13]],
  sky:["#070a1a","#1a2347","#7b3f55"],stars:1,fog:"#222a4a",fogD:[45,190],sun:"#a9c4ff",sunI:1.7,dir:[.45,1,.35],hemi:["#8fa2ee","#5a4038",2],env:1.2,exp:1.45,
  floor:"#4a5060",wall:"#5a6274",paint:["#c95a1e","#2f6f86","#6a7180","#8a6d2b"],glow:"#22e0ff",glow2:"#ff8a1f"},
 {id:"mars",icon:"🪐",en:"Red Planet",de:"Roter Planet",
  cover:[["plat",-13,-11,0],["pil",-5,-15,0],["cont",13,-16,1],["bar",9,-8,0],["crate",-18.6,-3,0],["crate",-17,-1.4,0],["big",20.5,-7,0],["bar",0,-21,0],["cont",-21.5,-19,1],["pil",12,-1,0],["crate",5,-13,0]],pads:[[-7.8,-9.5],[16.6,-12.4]],
  sky:["#7a4a44","#d98a58","#f6c792"],stars:0,fog:"#dc9a6c",fogD:[50,260],sun:"#ffe2b8",sunI:3.4,dir:[.6,.75,-.4],hemi:["#ffd0a0","#8a4a30",1.1],env:.6,exp:.9,
  floor:"#a8836c",wall:"#b9a596",paint:["#e6e2da","#c8572a","#d9d3c8","#4d5f74"],glow:"#4affd0",glow2:"#ff4a3c"},
 {id:"ice",icon:"❄️",en:"Ice Station",de:"Eisstation",
  cover:[["big",-12,-12,0],["bar",-5.5,-9,1],["cont",11,-13,0],["crate",15.8,-13,0],["plat",-20,-4,1],["pil",9,-5,0],["pil",-6,-20,0],["bar",3,-17.5,0],["crate",19.5,-5,0],["cont",20.8,-20,1],["crate",-15.5,-20.5,0]],pads:[[-9,-14.8],[7,-15.4]],
  sky:["#0d2450","#2c6c9e","#bfe6f2"],stars:.5,aurora:1,fog:"#9ccbe0",fogD:[45,220],sun:"#eaf6ff",sunI:2.6,dir:[-.5,.8,.45],hemi:["#cfeaff","#6f8aa8",1.2],env:.7,exp:.9,
  floor:"#8fa9bd",wall:"#c3d3e0",paint:["#eef5fb","#2f78b8","#e2682a","#9fb4c6"],glow:"#5af0ff",glow2:"#ff5cc8"}];

export function boxesOf(def){const out=[],add=(k,x,z,r)=>{const [w,d,h]=BOX[k],a=r?d:w,b=r?w:d;out.push({k,r,x0:x-a/2,x1:x+a/2,z0:z-b/2,z1:z+b/2,h,x,z})};for(const [k,x,z,r] of def.cover){add(k,x,z,r);add(k,-x,-z,r)}return out}
export const padsOf=def=>def.pads.flatMap(([x,z])=>[{x,z},{x:-x,z:-z}]);

/* ---------- pictures for the surfaces ---------- */
const noise=(x,w,h,n,a)=>{for(let i=0;i<n;i++){const d=hash2(i,3)>.5;x.fillStyle=d?`rgba(255,255,255,${a})`:`rgba(0,0,0,${a*1.5})`;const s=1+hash2(i,9)*3;x.fillRect(hash2(i,1)*w,hash2(i,2)*h,s*2,s)}};
function panels(x,w,h,bump){x.fillStyle=bump?"#808080":"#d8d8d8";x.fillRect(0,0,w,h);if(!bump)noise(x,w,h,1600,.05);
 for(let i=0;i<2;i++)for(let j=0;j<2;j++){const a=i*w/2,b=j*h/2;x.fillStyle=bump?"#8c8c8c":`rgba(${hash2(i,j)>.5?"255,255,255":"0,0,0"},.08)`;x.fillRect(a+5,b+5,w/2-10,h/2-10);x.strokeStyle=bump?"#202020":"#00000080";x.lineWidth=5;x.strokeRect(a,b,w/2,h/2);if(!bump){x.strokeStyle="#ffffff30";x.lineWidth=2;x.strokeRect(a+5,b+5,w/2-10,h/2-10)}
  for(const [p,q] of [[18,18],[w/2-18,18],[18,h/2-18],[w/2-18,h/2-18]]){x.fillStyle=bump?"#e0e0e0":"#00000055";x.beginPath();x.arc(a+p,b+q,5,0,7);x.fill()}
  if(hash2(i+3,j)>.45)for(let k=0;k<5;k++){x.fillStyle=bump?"#303030":"#00000070";x.fillRect(a+w*.14,b+h*.17+k*11,w*.22,5)}}}
function floorPic(x,w,h,bump,def){x.fillStyle=bump?"#808080":"#dcdcdc";x.fillRect(0,0,w,h);if(!bump){for(let i=0;i<26;i++){const r=30+hash2(i,5)*110,a=hash2(i,6)*w,b=hash2(i,7)*h,g=x.createRadialGradient(a,b,0,a,b,r);g.addColorStop(0,hash2(i,8)>.5?"#00000030":"#ffffff28");g.addColorStop(1,"#0000");x.fillStyle=g;x.fillRect(a-r,b-r,r*2,r*2)}noise(x,w,h,3200,.045)}
 const n=4,s=w/n;for(let i=0;i<n;i++)for(let j=0;j<n;j++){x.strokeStyle=bump?"#101010":"#00000075";x.lineWidth=4;x.strokeRect(i*s,j*s,s,s);if(hash2(i*3,j+11)>.72){for(let k=0;k<6;k++){x.fillStyle=bump?"#282828":"#00000060";x.fillRect(i*s+s*.2,j*s+s*.22+k*s*.1,s*.6,s*.045)}}}}

function skyMat(def){const t=canvasTex(2048,1024,(x)=>{x.scale(2,2);const w=1024,h=512,g=x.createLinearGradient(0,0,0,h/2+30);g.addColorStop(0,def.sky[0]);g.addColorStop(.55,def.sky[1]);g.addColorStop(1,def.sky[2]);x.fillStyle=g;x.fillRect(0,0,w,h);
  for(let i=0;i<900*def.stars;i++){x.fillStyle=`rgba(255,255,255,${.25+hash2(i,4)*.7})`;const s=hash2(i,5)>.93?.9:.5;x.fillRect(hash2(i,1)*w,Math.pow(hash2(i,2),1.4)*h*.44,s,s)}
  if(def.aurora)for(let k=0;k<3;k++)for(let i=0;i<w;i+=2){const y=165+k*24+Math.sin(i*.012+k*2)*26+Math.sin(i*.031+k)*9,l=48+26*Math.sin(i*.021+k),a=x.createLinearGradient(0,y-l,0,y);a.addColorStop(0,"#0000");a.addColorStop(1,["#3dffb055","#4ad0ff44","#b070ff40"][k]);x.fillStyle=a;x.fillRect(i,y-l,2,l)}
  if(def.id==="mars"){for(const [a,b,r,c] of [[250,120,34,"#f3c79a"],[330,86,12,"#e9b48a"]]){const q=x.createRadialGradient(a-r*.4,b-r*.4,0,a,b,r);q.addColorStop(0,c);q.addColorStop(1,"#a8654a");x.fillStyle=q;x.globalAlpha=.75;x.beginPath();x.arc(a,b,r,0,7);x.fill();x.globalAlpha=1}}
  if(def.id==="factory"){const q=x.createRadialGradient(690,110,0,690,110,90);q.addColorStop(0,"#dfe9ff");q.addColorStop(.28,"#c4d4ff");q.addColorStop(.3,"#8fa6e055");q.addColorStop(1,"#0000");x.fillStyle=q;x.fillRect(590,10,200,200)}});
 return new THREE.MeshBasicMaterial({map:t,side:THREE.BackSide,fog:false,depthWrite:false})}

/* box with the picture at the same scale on every side */
function plate(w,h,d,x,y,z,col,k=.4){const g=new THREE.BoxGeometry(w,h,d),u=g.getAttribute("uv"),S=[[d,h],[d,h],[w,d],[w,d],[w,h],[w,h]];for(let i=0;i<24;i++){const [a,b]=S[i>>2];u.setXY(i,u.getX(i)*a*k,u.getY(i)*b*k)}return [g.translate(x,y,z),col]}

export function buildArena(def,{low=false}={}){const group=new THREE.Group(),trash=[],keep=o=>{trash.push(o);return o},boxes=boxesOf(def),pads=padsOf(def);
 const mesh=(parts,mat,cast=true)=>{const m=new THREE.Mesh(keep(merge(parts)),mat);m.castShadow=cast&&!low;m.receiveShadow=true;group.add(m);return m};
 const tex=(w,f,o)=>keep(canvasTex(w,w,f,{wrap:true,...o}));
 const pT=tex(512,(x,w,h)=>panels(x,w,h,0)),pB=low?null:tex(512,(x,w,h)=>panels(x,w,h,1),{srgb:false}),fT=tex(1024,(x,w,h)=>floorPic(x,w,h,0,def),{rx:7,ry:7}),fB=low?null:tex(1024,(x,w,h)=>floorPic(x,w,h,1,def),{srgb:false,rx:7,ry:7});
 const metal=keep(new THREE.MeshStandardMaterial({map:pT,bumpMap:pB,bumpScale:1.4,vertexColors:true,metalness:.35,roughness:.55})),plain=keep(new THREE.MeshStandardMaterial({vertexColors:true,metalness:.4,roughness:.5})),glow=keep(new THREE.MeshBasicMaterial({vertexColors:true,toneMapped:false}));
 const floor=new THREE.Mesh(keep(new THREE.PlaneGeometry(HALF*2,HALF*2).rotateX(-Math.PI/2)),keep(new THREE.MeshStandardMaterial({map:fT,bumpMap:fB,bumpScale:1.2,color:def.floor,metalness:def.id==="factory"?.45:.12,roughness:def.id==="factory"?.38:def.id==="ice"?.3:.75})));floor.receiveShadow=true;group.add(floor);
 const M=[],Q=[],G=[],g1=def.glow,g2=def.glow2;
 boxes.forEach((b,i)=>{const w=b.x1-b.x0,d=b.z1-b.z0,h=b.h,c=def.paint[i>>1&3],x=b.x,z=b.z;
  if(b.k==="cont"){M.push(plate(w-.1,h-.1,d-.1,x,h/2,z,c));const L=Math.max(w,d),n=Math.floor(L/.5);for(let j=1;j<n;j++){const o=-L/2+j*L/n;Q.push([w>d?bx(.12,h-.5,d,x+o,h/2,z,.03):bx(w,h-.5,.12,x,h/2,z+o,.03),c])}
   for(const y of [.1,h-.1])for(const s of [-1,1])Q.push([w>d?bx(w,.2,.12,x,y,z+s*(d/2-.03),.04):bx(.12,.2,d,x+s*(w/2-.03),y,z,.04),"#30343d"]);for(const s of [-1,1])for(const t of [-1,1])Q.push([bx(.18,h,.18,x+s*(w/2-.06),h/2,z+t*(d/2-.06),.04),"#30343d"])}
  else if(b.k==="crate"||b.k==="big"){M.push(plate(w-.14,h-.14,d-.14,x,h/2,z,c,.55));for(const s of [-1,1])for(const t of [-1,1]){Q.push([bx(.16,h,.16,x+s*(w/2-.08),h/2,z+t*(d/2-.08),.04),"#3a3f4a"]);for(const y of [.08,h-.08])Q.push(t>0?[bx(w,.16,.16,x,y,z+s*(d/2-.08),.04),"#3a3f4a"]:[bx(.16,.16,d,x+s*(w/2-.08),y,z,.04),"#3a3f4a"])}
   for(const s of [-1,1])G.push([bx(w*.4,.07,.02,x,h*.62,z+s*(d/2-.055),.008),i%4<2?g1:g2])}
  else if(b.k==="plat"){M.push(plate(w,h,d,x,h/2,z,"#6d7482"));for(const s of [-1,1]){G.push([bx(w-.3,.06,.03,x,h-.22,z+s*(d/2+.005),.01),g1],[bx(.03,.06,d-.3,x+s*(w/2+.005),h-.22,z,.01),g1]);for(let j=0;j<Math.floor(w/.7);j++)Q.push([bx(.34,.03,.24,x-w/2+.5+j*.7,h+.012,z+s*(d/2-.16),.01),j%2?"#f2b51f":"#17181c"]);for(const t of [-1,1])Q.push([bx(.24,h+.06,.24,x+s*(w/2-.1),h/2,z+t*(d/2-.1),.05),"#30343d"])}}
  else if(b.k==="pil"){M.push(plate(w-.3,h,d-.3,x,h/2,z,def.wall));Q.push([bx(w,.6,d,x,.3,z,.08),"#30343d"],[bx(w,.5,d,x,h-.25,z,.08),"#30343d"],[bx(w-.1,.24,d-.1,x,3.2,z,.05),c]);for(const s of [-1,1]){G.push([bx(.1,3.1,.03,x,5,z+s*(d/2-.14),.01),g2],[bx(.03,3.1,.1,x+s*(w/2-.14),5,z,.01),g2])}Q.push([cy(.5,.7,.5,x,h+.2,z),"#30343d"]);G.push([cy(.35,.35,.2,x,h+.5,z),g2])}
  else{const W=w>d;Q.push([W?bx(w,h*.45,d,x,h*.22,z,.1):bx(w,h*.45,d,x,h*.22,z,.1),"#4a505c"],[W?bx(w-.1,h*.6,d*.5,x,h*.68,z,.08):bx(w*.5,h*.6,d-.1,x,h*.68,z,.08),c]);for(const s of [-1,1])G.push([W?bx(w*.7,.06,.02,x,h*.72,z+s*(d*.25+.005),.008):bx(.02,.06,d*.7,x+s*(w*.25+.005),h*.72,z,.008),g1])}});
 /* outer walls with four gates, where the robots come in */
 const WH=6.5;for(let s=0;s<4;s++){const place=(g,a,y,o)=>{g.translate(a,y,-HALF-o);g.rotateY(s*Math.PI/2);return g};
  for(const [a,w] of [[-15.25,23.5],[15.25,23.5]]){const [g,c]=plate(w,WH,1,0,0,0,def.wall,.28);M.push([place(g,a,WH/2,.5),c])}{const [g,c]=plate(7,2.2,1,0,0,0,def.wall,.28);M.push([place(g,0,5.4,.5),c])}
  M.push([place(plate(7,4.4,.3,0,0,0,"#ffffff")[0],0,2.2,1.2),"#20242e"]);
  for(const t of [-1,1]){Q.push([place(bx(.5,4.6,.7,0,0,0,.08),t*3.6,2.3,.2),"#30343d"]);G.push([place(bx(.1,4,.03,0,0,0,.01),t*3.42,2.2,-.16),g2])}Q.push([place(bx(7.7,.5,.7,0,0,0,.08),0,4.5,.2),"#30343d"]);G.push([place(bx(5.6,.12,.03,0,0,0,.01),0,4.5,-.16),g2]);
  G.push([place(bx(52,.1,.04,0,0,0,.01),0,5.6,-.02),g1]);for(let j=0;j<8;j++){const a=[-24,-18.5,-13,-7.5,7.5,13,18.5,24][j];Q.push([place(bx(.5,WH+.4,.6,0,0,0,.1),a,WH/2,.15),"#454c5a"])}Q.push([place(bx(56,.4,1.3,0,0,0,.1),0,WH+.1,.4),"#30343d"]);
  for(let j=0;j<5;j++)G.push([place(bx(2.4-.36*j,.02,.16,0,0,0,.005),0,.012,-1.2-j*.55),g2])}
 /* centre ring and jump pads */
 G.push([new THREE.RingGeometry(5.6,5.75,64).rotateX(-Math.PI/2).translate(0,.012,0),g1],[new THREE.RingGeometry(3.4,3.46,48).rotateX(-Math.PI/2).translate(0,.012,0),g1]);
 for(const p of pads){Q.push([cy(.95,1.05,.12,p.x,.06,p.z,"y",28),"#30343d"]);G.push([new THREE.RingGeometry(.62,.8,32).rotateX(-Math.PI/2).translate(p.x,.13,p.z),g1],[new THREE.CircleGeometry(.36,24).rotateX(-Math.PI/2).translate(p.x,.13,p.z),g1])}
 /* the land behind the walls */
 const F=[],FG=[];for(let i=0;i<30;i++){const a=i/30*6.283+hash2(i,1)*.15,R=48+hash2(i,2)*70,x=Math.cos(a)*R,z=Math.sin(a)*R,h0=hash2(i,3);
  if(def.id==="factory"){const h=12+h0*30,w=6+hash2(i,4)*9;if(i%4===0){F.push([cy(1.6,2.4,h+8,x,h/2,z),"#2a3048"]);FG.push([cy(1.65,1.65,.4,x,h+2,z),g2])}else{F.push([bx(w,h,w,x,h/2-2,z,.3),"#232a42"]);for(let k=0;k<9;k++)FG.push([bx(.9,.5,w+.1,x-w/2+1+hash2(i,k)*(w-2),2+hash2(k,i)*(h-5),z,.05),k%3?"#e8b860":g1])}}
  else if(def.id==="mars"){if(i%5===2){F.push([new THREE.SphereGeometry(7,20,10,0,6.283,0,1.571).translate(x*.8,2,z*.8),"#e8ddd0"]);FG.push([cy(7.05,7.05,.4,x*.8,2.4,z*.8,"y",24),g1])}else{const h=9+h0*22,r=9+hash2(i,4)*10;F.push([new THREE.LatheGeometry([[r*1.4,0],[r,h*.35],[r*.86,h*.4],[r*.8,h*.9],[r*.7,h],[0,h]].map(([p,q])=>new THREE.Vector2(p,q)),9).translate(x*1.25,-2,z*1.25),h0>.5?"#b0603e":"#9a4f34"])}}
  else{const h=12+h0*34,g=new THREE.ConeGeometry(11+hash2(i,4)*9,h,6,3),p=g.getAttribute("position");for(let k=0;k<p.count;k++){const q=1+(hash2(Math.round(p.getX(k)*9),Math.round(p.getZ(k)*9)+i)-.5)*.3;p.setX(k,p.getX(k)*q);p.setZ(k,p.getZ(k)*q)}const n=g.toNonIndexed();n.computeVertexNormals();F.push([n.translate(x*1.2,h/2-3,z*1.2),h0>.45?"#dcecf7":"#a9c9e0"])}}
 F.push([new THREE.RingGeometry(HALF+1,240,48).rotateX(-Math.PI/2).translate(0,-.4,0),{factory:"#1b2136",mars:"#a75f40",ice:"#c9deec"}[def.id]]);
 mesh(M,metal);mesh(Q,plain);mesh(G,glow,false).receiveShadow=false;const far=mesh(F,keep(new THREE.MeshStandardMaterial({vertexColors:true,roughness:.9,flatShading:def.id!=="factory"})),false);far.receiveShadow=false;if(FG.length)mesh(FG,glow,false);
 const sm=keep(skyMat(def));keep(sm.map);const sky=new THREE.Mesh(keep(new THREE.SphereGeometry(400,32,20)),sm);sky.renderOrder=-1;group.add(sky);
 /* dust, embers or snow in the air */
 const N=low?120:320,pp=new Float32Array(N*3);for(let i=0;i<N;i++)pp.set([(hash2(i,1)-.5)*54,hash2(i,2)*10,(hash2(i,3)-.5)*54],i*3);const pg=keep(new THREE.BufferGeometry());pg.setAttribute("position",new THREE.BufferAttribute(pp,3));
 const air=new THREE.Points(pg,keep(new THREE.PointsMaterial({color:{factory:"#ffb060",mars:"#ffe0c0",ice:"#ffffff"}[def.id],size:def.id==="ice"?.09:.05,transparent:true,opacity:def.id==="ice"?.9:.6,depthWrite:false})));group.add(air);const fall=def.id==="ice"?-1.3:def.id==="factory"?.35:.05;
 return {group,boxes,pads,def,sky,glow,update(t,dt){const p=pg.getAttribute("position");for(let i=0;i<N;i++){let y=p.getY(i)+fall*dt,x=p.getX(i)+(Math.sin(t*.7+i)*.4+.3)*dt;if(y<0)y+=10;if(y>10)y-=10;if(x>27)x-=54;p.setY(i,y);p.setX(i,x)}p.needsUpdate=true},dispose(){trash.forEach(o=>o.dispose())}}}
