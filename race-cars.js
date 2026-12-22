/* Turbo Racers: the cars, sculpted in code. Every car faces +z; its left side is +x. */
import * as THREE from "./vendor/three-0.187.0.min.js";

/* unlock = coins collected in total */
export const CARS=[
 {id:"flash",kind:"sport",en:"Red Flash",de:"Roter Blitz",need:0,paint:"#d9161f",stripe:"#ffffff",num:"1"},
 {id:"ocean",kind:"sport",en:"Blue Shark",de:"Blauer Hai",need:0,paint:"#1463d8",stripe:"#ffd34c",num:"7"},
 {id:"rally",kind:"rally",en:"Rally Bee",de:"Rallye-Biene",need:60,paint:"#f7b80c",stripe:"#1c1c22",num:"22"},
 {id:"formula",kind:"formula",en:"Green Arrow",de:"Grüner Pfeil",need:150,paint:"#0f9d58",stripe:"#ffffff",num:"9"},
 {id:"monster",kind:"monster",en:"Big Monster",de:"Großes Monster",need:300,paint:"#7a35d6",stripe:"#8dff5a",num:"3"},
 {id:"gold",kind:"sport",en:"Golden Star",de:"Goldener Stern",need:600,paint:"#f2b01e",stripe:"#2a1a00",num:"★",metal:1}];
export const RIVAL_PAINT=[["#ff7a1a","#ffffff"],["#18a6b8","#ffffff"],["#e23d8f","#ffe14c"],["#f4f5f7","#d9161f"],["#2b2f3a","#ff5a2a"],["#5fbf2a","#14320a"],["#8a4be0","#ffffff"]];

/* ---------- geometry helpers ---------- */
/* joins geometries that share one material; each part gets one vertex colour (or keeps its own) */
export function merge(parts){let n=0;const L=parts.map(([g,col])=>{const x=g.index?g.toNonIndexed():g;n+=x.getAttribute("position").count;return [x,col]});
 const P=new Float32Array(n*3),N=new Float32Array(n*3),U=new Float32Array(n*2),C=new Float32Array(n*3),c=new THREE.Color();let o=0;
 for(const [g,col] of L){const p=g.getAttribute("position"),nn=g.getAttribute("normal"),u=g.getAttribute("uv"),gc=g.getAttribute("color");P.set(p.array,o*3);N.set(nn.array,o*3);if(u)U.set(u.array,o*2);
  if(gc&&!col)C.set(gc.array,o*3);else{c.set(col||"#fff");for(let i=0;i<p.count;i++){C[(o+i)*3]=c.r;C[(o+i)*3+1]=c.g;C[(o+i)*3+2]=c.b}}o+=p.count}
 const r=new THREE.BufferGeometry();r.setAttribute("position",new THREE.BufferAttribute(P,3));r.setAttribute("normal",new THREE.BufferAttribute(N,3));r.setAttribute("uv",new THREE.BufferAttribute(U,2));r.setAttribute("color",new THREE.BufferAttribute(C,3));return r}
const box=(w,h,d,x=0,y=0,z=0,rx=0)=>new THREE.BoxGeometry(w,h,d).rotateX(rx).translate(x,y,z);
const cyl=(r1,r2,h,x,y,z,axis="x",seg=20)=>{const g=new THREE.CylinderGeometry(r1,r2,h,seg);if(axis==="x")g.rotateZ(Math.PI/2);else if(axis==="z")g.rotateX(Math.PI/2);return g.translate(x,y,z)};
const ball=(r,x,y,z,sx=1,sy=1,sz=1)=>new THREE.SphereGeometry(r,16,12).scale(sx,sy,sz).translate(x,y,z);
const cr=(a,b,c,d,t)=>.5*((2*b)+(c-a)*t+(2*a-5*b+4*c-d)*t*t+(3*b-a-3*c+d)*t*t*t);
/* a smooth hull through cross-sections [z, half width, bottom y, top y, squareness], seen from above for the paint picture */
function loft(S,{ring=36,steps=6,x=0}={}){const pos=[],uv=[],idx=[],rows=[];
 for(let i=0;i<S.length-1;i++)for(let k=0;k<steps;k++){const t=k/steps,a=S[Math.max(0,i-1)],b=S[i],c=S[i+1],d=S[Math.min(S.length-1,i+2)];rows.push(b.map((_,j)=>j===0?b[0]+(c[0]-b[0])*t:cr(a[j],b[j],c[j],d[j],t)))}
 rows.push(S[S.length-1]);
 const put=(px,py,pz)=>{pos.push(px+x,py,pz);uv.push(.5-(px+x)/2.3,.5+pz/5)};
 for(const [z,w,yb,yt,n] of rows)for(let j=0;j<=ring;j++){const f=j/ring*Math.PI*2,c=Math.cos(f),s=Math.sin(f),e=2/n;put(Math.sign(c)*Math.pow(Math.abs(c),e)*w,(yb+yt)/2+Math.sign(s)*Math.pow(Math.abs(s),e)*(yt-yb)/2,z)}
 const R=ring+1;for(let i=0;i<rows.length-1;i++)for(let j=0;j<ring;j++){const a=i*R+j,b=a+R;idx.push(a,a+1,b,b,a+1,b+1)}
 for(const [i,front] of [[0,0],[rows.length-1,1]]){const m=pos.length/3;put(0,(rows[i][2]+rows[i][3])/2,rows[i][0]);for(let j=0;j<ring;j++){const a=i*R+j;front?idx.push(m,a,a+1):idx.push(m,a+1,a)}}
 const g=new THREE.BufferGeometry();g.setAttribute("position",new THREE.Float32BufferAttribute(pos,3));g.setAttribute("uv",new THREE.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals();return g}

/* ---------- paint: stripes and start number, laid on the car from above ---------- */
function paintTex(car){const c=document.createElement("canvas");c.width=256;c.height=512;const x=c.getContext("2d");x.fillStyle=car.paint;x.fillRect(0,0,256,512);
 x.fillStyle=car.stripe;
 if(car.kind==="rally"){x.fillRect(0,96,256,26);x.fillRect(0,350,256,26)}
 else if(car.kind==="monster"){for(const s of [-1,1])for(let i=0;i<5;i++){x.beginPath();x.moveTo(128+s*20,60+i*22);x.quadraticCurveTo(128+s*80,80+i*22,128+s*118,170+i*40);x.quadraticCurveTo(128+s*70,110+i*24,128+s*20,74+i*22);x.fill()}}
 else{x.fillRect(101,0,20,512);x.fillRect(135,0,20,512)}
 for(const [y,r] of [[122,36],[300,42]]){x.beginPath();x.arc(128,y,r,0,7);x.fillStyle="#fff";x.fill();x.lineWidth=4;x.strokeStyle="#15161c";x.stroke();x.fillStyle="#15161c";x.font=`800 ${r*1.35}px system-ui,sans-serif`;x.textAlign="center";x.textBaseline="middle";x.save();x.translate(128,y+3);x.fillText(car.num||"",0,0);x.restore()}
 const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;return t}

/* ---------- wheels ---------- */
const wheelCache={};
function wheelGeo(r,w,rim){const k=r+"|"+w+"|"+rim;if(wheelCache[k])return wheelCache[k];const p=[],h=w/2;
 const prof=[[r*.62,-h],[r*.9,-h],[r,-h*.72],[r,h*.72],[r*.9,h],[r*.62,h]].map(v=>new THREE.Vector2(v[0],v[1]));
 p.push([new THREE.LatheGeometry(prof,28).rotateZ(Math.PI/2),"#17181b"]);
 for(const s of [-1,1]){p.push([cyl(r*.63,r*.63,.02,s*h*.55,0,0,"x",28),"#26282e"]);
  for(let i=0;i<5;i++)p.push([box(.05,r*.58,r*.17,s*h*.78,r*.33,0).rotateX(i/5*Math.PI*2),rim]);
  p.push([cyl(r*.15,r*.18,.08,s*h*.85,0,0,"x",12),rim]);
  p.push([new THREE.TorusGeometry(r*.62,r*.045,6,28).rotateY(Math.PI/2).translate(s*h*.9,0,0),rim])}
 return wheelCache[k]=merge(p)}

/* ---------- body shapes: paint, glass, trim (matt parts), lights ---------- */
const SHAPES={
 sport(){return {
  paint:[loft([[-2.24,.72,.5,.86,4],[-2.12,.9,.36,.93,4],[-1.5,1,.24,.98,3.6],[-.7,.94,.2,.86,4],[.2,.92,.2,.8,4],[1.1,.98,.22,.8,3.4],[1.7,.95,.22,.68,3.4],[2.12,.84,.26,.52,3.6],[2.28,.6,.3,.44,3]]),
   loft([[-1.05,.5,1.16,1.27,3],[-.7,.62,1.16,1.335,3],[-.2,.64,1.16,1.345,3],[.18,.55,1.16,1.29,3]],{steps:4}),
   box(1.86,.05,.34,0,1.22,-2.08,-.08),box(.05,.3,.42,.93,1.2,-2.08),box(.05,.3,.42,-.93,1.2,-2.08)],
  glass:[loft([[-1.75,.56,.7,.9,3],[-1.2,.7,.7,1.13,3],[-.5,.75,.7,1.31,3],[.1,.74,.7,1.28,3],[.55,.72,.66,1.05,3],[1.02,.6,.6,.76,3]])],
  trim:[[box(1.7,.07,.5,0,.24,2.06),"#15161a"],[box(1.5,.2,.2,0,.42,-2.2),"#15161a"],[box(.07,.32,.12,.55,1.06,-2.05),"#15161a"],[box(.07,.32,.12,-.55,1.06,-2.05),"#15161a"],
   [box(.12,.1,2.1,.96,.26,-.1),"#15161a"],[box(.12,.1,2.1,-.96,.26,-.1),"#15161a"],[cyl(.08,.08,.2,.4,.38,-2.3,"z",12),"#aab0ba"],[cyl(.08,.08,.2,-.4,.38,-2.3,"z",12),"#aab0ba"],
   [box(.1,.12,.2,.98,.93,.42),"#15161a"],[box(.1,.12,.2,-.98,.93,.42),"#15161a"],[box(.7,.12,.12,0,.36,2.22),"#0c0d10"]],
  head:[ball(.15,.66,.6,1.86,1.35,.55,1.3),ball(.15,-.66,.6,1.86,1.35,.55,1.3)],tail:[box(.52,.09,.06,.5,.76,-2.23),box(.52,.09,.06,-.5,.76,-2.23)],
  wheels:[.38,.3,.86,1.36,-1.36],rim:"#c9ced6",arch:.45}},
 rally(){return {
  paint:[loft([[-1.95,.78,.44,1,4.5],[-1.8,.93,.32,1.06,4.5],[-1.2,.98,.28,1.02,4.5],[0,.95,.26,.98,4.5],[1,.97,.28,.94,4.2],[1.6,.94,.3,.84,4],[1.95,.8,.34,.68,4],[2.04,.6,.38,.58,3]]),
   loft([[-1.72,.66,1.38,1.52,4],[-1.3,.74,1.38,1.6,4],[-.2,.74,1.38,1.6,4],[.25,.64,1.38,1.54,4]],{steps:4}),box(1.4,.06,.34,0,1.66,-1.82,.12)],
  glass:[loft([[-1.86,.72,.9,1.12,4.5],[-1.68,.8,.9,1.46,4.5],[-.9,.82,.9,1.54,4.5],[.1,.82,.9,1.52,4.5],[.5,.78,.88,1.24,4.5],[.86,.7,.84,.98,4]])],
  trim:[[box(1.8,.12,.3,0,.36,1.98),"#17181c"],[box(1.8,.14,.3,0,.38,-1.95),"#17181c"],[box(.12,.12,2,.95,.32,0),"#17181c"],[box(.12,.12,2,-.95,.32,0),"#17181c"],[box(1.2,.08,.1,0,1.7,.12),"#17181c"],
   [box(.1,.14,.2,.98,1.08,.42),"#17181c"],[box(.1,.14,.2,-.98,1.08,.42),"#17181c"],[box(.9,.16,.06,0,.62,2),"#0c0d10"]],
  head:[ball(.17,.62,.74,1.84,1,.8,.9),ball(.17,-.62,.74,1.84,1,.8,.9),...[-.45,-.15,.15,.45].map(x=>ball(.12,x,1.78,.18,1,1,.6))],tail:[box(.2,.34,.06,.76,.86,-1.93),box(.2,.34,.06,-.76,.86,-1.93)],
  wheels:[.42,.3,.86,1.28,-1.26],rim:"#f2f3f5",arch:.5}},
 formula(){return {
  paint:[loft([[-2.3,.2,.4,.62,3],[-1.7,.34,.26,.92,3],[-.9,.44,.2,1.02,3],[-.35,.44,.2,.72,3],[.5,.4,.2,.68,3],[1.3,.27,.24,.58,3],[2.1,.17,.28,.46,2.6],[2.5,.1,.3,.38,2.4]]),
   loft([[-1.5,.2,.24,.6,3],[-.9,.34,.2,.66,3.4],[-.1,.36,.2,.62,3.4],[.35,.28,.24,.54,3]],{x:.6}),loft([[-1.5,.2,.24,.6,3],[-.9,.34,.2,.66,3.4],[-.1,.36,.2,.62,3.4],[.35,.28,.24,.54,3]],{x:-.6}),
   box(1.9,.05,.42,0,.22,2.4,.06),box(.05,.26,.6,.96,.3,2.38),box(.05,.26,.6,-.96,.3,2.38),box(1.7,.05,.4,0,1.12,-2.2,-.16),box(.05,.62,.6,.86,.92,-2.2),box(.05,.62,.6,-.86,.92,-2.2),ball(.2,0,.98,-.1,1,1.05,1.1)],
  glass:[ball(.205,0,.99,-.07,.96,.5,1.12)],
  trim:[[box(1.5,.05,3.2,0,.17,-.3),"#15161a"],[new THREE.TorusGeometry(.34,.035,8,20,Math.PI).rotateX(Math.PI/2-.15).translate(0,1.12,.02),"#1c1d22"],[cyl(.03,.04,.42,0,.93,.36,"y",8),"#1c1d22"],[ball(.33,0,.72,-.1,1,.25,1.4),"#0c0d10"],
   ...[1.55,-1.6].flatMap(z=>[1,-1].map(s=>[box(.7,.04,.06,s*.5,.42,z),"#33363d"])),[box(.06,.5,.2,0,.85,-2.15),"#15161a"]],
  head:[],tail:[box(.2,.12,.05,0,.52,-2.33)],
  wheels:[.4,.42,.88,1.55,-1.6],rim:"#e8c24a",arch:0}},
 monster(){return {
  paint:[loft([[-2.15,.76,1,1.5,5],[-2.02,.92,.92,1.56,5],[-1,.95,.9,1.54,5],[0,.94,.9,1.52,5],[1,.95,.92,1.5,4.6],[1.75,.92,.94,1.4,4.4],[2.05,.76,1,1.26,4]]),
   loft([[-.75,.62,1.9,2.08,4],[-.5,.72,1.9,2.14,4],[.1,.72,1.9,2.14,4],[.42,.62,1.9,2.08,4]],{steps:4})],
  glass:[loft([[-.95,.72,1.44,1.66,4.5],[-.8,.79,1.44,1.98,4.5],[-.2,.8,1.44,2.08,4.5],[.3,.79,1.44,2.02,4.5],[.62,.74,1.42,1.78,4.5],[.95,.66,1.4,1.54,4]])],
  trim:[[box(1.7,.16,.24,0,1.02,2.06),"#c4c9d2"],[box(1.7,.16,.24,0,1.04,-2.14),"#c4c9d2"],[box(1.5,.05,1,0,1.56,-1.5),"#17181c"],[box(.7,.14,3,0,.82,0),"#2a2c33"],[cyl(.07,.07,1.9,0,.68,1.4,"x",10),"#8a8f99"],[cyl(.07,.07,1.9,0,.68,-1.4,"x",10),"#8a8f99"],
   ...[1.4,-1.4].flatMap(z=>[1,-1].map(s=>[cyl(.06,.06,.6,s*.55,.95,z,"y",8),"#ffd34c"])),[cyl(.07,.07,.95,.72,1.95,-1,"y",12),"#c4c9d2"],[cyl(.07,.07,.95,-.72,1.95,-1,"y",12),"#c4c9d2"],[box(1.3,.28,.06,0,1.22,2.03),"#0c0d10"]],
  head:[ball(.16,.66,1.22,1.98,1,1,.6),ball(.16,-.66,1.22,1.98,1,1,.6),...[-.45,-.15,.15,.45].map(x=>ball(.11,x,2.2,.2,1,1,.6))],tail:[box(.16,.3,.06,.8,1.28,-2.13),box(.16,.3,.06,-.8,1.28,-2.13)],
  wheels:[.72,.6,.98,1.4,-1.4],rim:"#d8dce4",arch:0}}};
const shapeCache={};
function shape(kind){if(shapeCache[kind])return shapeCache[kind];const s=SHAPES[kind](),[r,w,x,zf,zr]=s.wheels;
 /* dark wheel arches cut into the sides */
 if(s.arch)for(const z of [zf,zr])for(const sd of [1,-1])s.trim.push([cyl(s.arch,s.arch,.3,sd*(x+.005),r+.02,z,"x",28),"#0b0b0e"]);
 return shapeCache[kind]={paint:merge(s.paint.map(g=>[g,"#fff"])),glass:merge(s.glass.map(g=>[g,"#fff"])),trim:merge(s.trim),head:s.head.length?merge(s.head.map(g=>[g,"#fff"])):null,tail:merge(s.tail.map(g=>[g,"#fff"])),wheels:s.wheels,rim:s.rim}}
const M={glass:new THREE.MeshPhysicalMaterial({color:"#0a0e14",roughness:.06,metalness:.1,clearcoat:1,envMapIntensity:1.3}),trim:new THREE.MeshStandardMaterial({vertexColors:true,roughness:.55,metalness:.25}),
 wheel:new THREE.MeshStandardMaterial({vertexColors:true,roughness:.5,metalness:.35}),head:new THREE.MeshStandardMaterial({color:"#fff",emissive:"#fff3cf",emissiveIntensity:1.1,roughness:.2})};
export function carModel(car,{shadows=true}={}){const s=shape(car.kind),root=new THREE.Group(),body=new THREE.Group();root.add(body);
 const paint=new THREE.MeshPhysicalMaterial({map:paintTex(car),roughness:car.metal?.24:.34,metalness:car.metal?.85:.35,clearcoat:1,clearcoatRoughness:.06,envMapIntensity:1.1});
 const tail=new THREE.MeshStandardMaterial({color:"#7a0a10",emissive:"#ff1420",emissiveIntensity:.8,roughness:.3});
 const add=(g,m,p=body,sh=false)=>{if(!g)return null;const me=new THREE.Mesh(g,m);me.castShadow=sh&&shadows;p.add(me);return me};
 const pm=add(s.paint,paint,body,true);pm.receiveShadow=false;add(s.glass,M.glass,body,car.kind!=="formula");add(s.trim,M.trim);add(s.head,M.head);add(s.tail,tail);
 const [r,w,x,zf,zr]=s.wheels,wheels=[];
 for(const [sx,z] of [[1,zf],[-1,zf],[1,zr],[-1,zr]]){const m=add(wheelGeo(r,w,s.rim),M.wheel,root,true);m.position.set(sx*x,r,z);m.rotation.order="YXZ";wheels.push(m)}
 root.userData={body,wheels,r,tail,paint,exhaust:car.kind==="monster"?[.72,2.4,-1]:[.4,.4,-2.35]};return root}
export function freeCar(m){m.userData.paint.map.dispose();m.userData.paint.dispose();m.userData.tail.dispose()}
/* roll the wheels, steer the front pair, lean the body; right turns are positive */
export function poseCar(m,dt,speed,steer,lean,brake){const u=m.userData,a=speed*dt/u.r;u.wheels.forEach((w,i)=>{w.rotation.x=(w.rotation.x+a)%6.2832;if(i<2)w.rotation.y=-steer*.42});
 u.body.rotation.z+=(-lean*.055-u.body.rotation.z)*Math.min(1,dt*8);u.body.rotation.x+=((brake?.03:-.008)-u.body.rotation.x)*Math.min(1,dt*8);u.tail.emissiveIntensity=brake?3:.8}
