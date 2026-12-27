/* Turbo Racers: builds one circuit (road, kerbs, rails, land, trees or towers, sky) from race-tracks.js. */
import * as THREE from "./vendor/three-0.187.0.min.js";
import {merge} from "./race-cars.js?v=1798359196";

export const ROAD=7.6,WALL=12.4; /* half width of the road, distance of the rail from the centre line */
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),ss=(a,b,x)=>{const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t)};
export function hash2(x,z){let h=Math.imul(x|0,374761393)+Math.imul(z|0,668265263);h=Math.imul(h^(h>>>13),1274126177);return ((h^(h>>>16))>>>0)/4294967295}
function vnoise(x,z){const xi=Math.floor(x),zi=Math.floor(z),xf=x-xi,zf=z-zi,u=xf*xf*(3-2*xf),v=zf*zf*(3-2*zf),a=hash2(xi,zi),b=hash2(xi+1,zi),c=hash2(xi,zi+1),d=hash2(xi+1,zi+1);return a+(b-a)*u+(c-a)*v+(a-b-c+d)*u*v}
const fbm=(x,z)=>{let s=0,a=.5,f=1;for(let i=0;i<4;i++){s+=a*vnoise(x*f,z*f);f*=2.03;a*=.5}return s};
export function canvasTex(w,h,draw,{srgb=true,wrap=false,rx=1,ry=1}={}){const c=document.createElement("canvas");c.width=w;c.height=h;draw(c.getContext("2d"),w,h);const t=new THREE.CanvasTexture(c);if(srgb)t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;if(wrap){t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(rx,ry)}return t}
const speckle=(x,w,h,n,cols,r=1.4)=>{for(let i=0;i<n;i++){x.fillStyle=cols[i%cols.length];x.fillRect(hash2(i,1)*w,hash2(i,2)*h,r*(.5+hash2(i,3)),r*(.5+hash2(i,4)))}};

/* ---------- centre line: evenly spaced samples with direction, right side and bend ---------- */
export function makeLine(def){const c=new THREE.CatmullRomCurve3(def.pts.map(p=>new THREE.Vector3(...p)),true,"centripetal");c.arcLengthDivisions=3000;
 const len=c.getLength(),N=Math.round(len/2),p=c.getSpacedPoints(N).slice(0,N),T=[],R=[],K=new Float32Array(N),raw=new Float32Array(N),st=len/N;
 for(let i=0;i<N;i++){const t=p[(i+1)%N].clone().sub(p[(i+N-1)%N]).normalize();T.push(t);R.push(new THREE.Vector3(-t.z,0,t.x).normalize())}
 for(let i=0;i<N;i++){const a=T[(i+N-2)%N],b=T[(i+2)%N];raw[i]=(a.x*b.z-a.z*b.x)/(4*st)} /* + = bends right */
 for(let i=0;i<N;i++){let s=0;for(let j=-5;j<=5;j++)s+=raw[(i+j+N)%N];K[i]=s/11}
 const idx=s=>{const u=((s/st)%N+N)%N,i=Math.floor(u)%N;return [i,(i+1)%N,u-i]};
 return {len,N,step:st,p,T,R,K,
  k(s){const [i,j,f]=idx(s);return K[i]+(K[j]-K[i])*f},
  at(s,d,out){const [i,j,f]=idx(s);out.lerpVectors(p[i],p[j],f);out.x+=(R[i].x+(R[j].x-R[i].x)*f)*d;out.z+=(R[i].z+(R[j].z-R[i].z)*f)*d;return out},
  dir(s,rel,out){const [i,j,f]=idx(s);out.lerpVectors(T[i],T[j],f);const rx=-out.z,rz=out.x,c=Math.cos(rel),n=Math.sin(rel),x=out.x*c+rx*n,z=out.z*c+rz*n;out.x=x;out.z=z;return out.normalize()}}}

/* a strip along the whole circuit: cols = [side offset, height, u, colour] */
function strip(L,cols,vlen,{from=0,to=L.N}={}){const pos=[],uv=[],col=[],idx=[],C=cols.length,c=new THREE.Color();
 const reps=Math.max(1,Math.round((to-from)*L.step/vlen));
 for(let i=from;i<=to;i++){const q=((i%L.N)+L.N)%L.N,p=L.p[q],r=L.R[q];for(const [d,h,u,k] of cols){pos.push(p.x+r.x*d,p.y+h,p.z+r.z*d);uv.push(u,(i-from)/(to-from)*reps);c.set(k||"#fff");col.push(c.r,c.g,c.b)}}
 for(let i=0;i<to-from;i++)for(let j=0;j<C-1;j++){const a=i*C+j,b=a+C;idx.push(a,a+1,b,b,a+1,b+1)}
 const g=new THREE.BufferGeometry();g.setAttribute("position",new THREE.Float32BufferAttribute(pos,3));g.setAttribute("uv",new THREE.Float32BufferAttribute(uv,2));g.setAttribute("color",new THREE.Float32BufferAttribute(col,3));g.setIndex(idx);g.computeVertexNormals();return g}

/* ---------- plants, rocks and towers ---------- */
/* soft = round-looking leaves from few triangles; rocks keep their edges */
function lump(r,sx,sy,sz,seed,detail=1,amp=.35,soft=true){const g=new THREE.IcosahedronGeometry(r,detail),p=g.getAttribute("position");for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i),k=1-amp/2+amp*vnoise(x*1.7/r+seed*7.1,y*1.7/r+z*1.3/r+seed*3.3);p.setXYZ(i,x*k*sx,y*k*sy,z*k*sz)}if(soft){const n=g.getAttribute("normal");for(let i=0;i<p.count;i++){v0.fromBufferAttribute(p,i).normalize();n.setXYZ(i,v0.x,v0.y,v0.z)}}else g.computeVertexNormals();return g}
const v0=new THREE.Vector3();
/* darker underneath, lighter on top */
function tint(g,lo,hi){g=g.index?g.toNonIndexed():g;const p=g.getAttribute("position"),C=new Float32Array(p.count*3),a=new THREE.Color(lo),b=new THREE.Color(hi),c=new THREE.Color();g.computeBoundingBox();const y0=g.boundingBox.min.y,y1=g.boundingBox.max.y;
 for(let i=0;i<p.count;i++){c.copy(a).lerp(b,clamp((p.getY(i)-y0)/(y1-y0)+(hash2(i/3|0,9)-.5)*.18,0,1));C.set([c.r,c.g,c.b],i*3)}g.setAttribute("color",new THREE.BufferAttribute(C,3));return g}
const trunk=(r1,r2,h,col)=>tint(new THREE.CylinderGeometry(r1,r2,h,7).translate(0,h/2,0),col,col);
function pineGeo(snow){const P=[[trunk(.16,.26,1.6,"#5a4230")]];[[1.9,2.6,1.2],[1.5,2.3,2.7],[1.05,2,4.1],[.6,1.5,5.4]].forEach(([r,h,y],i)=>{P.push([tint(lumpCone(r,h,i).translate(0,y+h/2-.3,0),"#173f2a","#2f6b3e")]);if(snow)P.push([tint(lumpCone(r*.86,h*.72,i).translate(0,y+h*.66-.22,0),"#dfe9f3","#ffffff")])});return merge(P)}
function lumpCone(r,h,seed){const g=new THREE.ConeGeometry(r,h,11,3,true),p=g.getAttribute("position");for(let i=0;i<p.count;i++){const x=p.getX(i),z=p.getZ(i),a=Math.atan2(z,x),k=1+.16*Math.sin(a*5+seed*2);p.setXYZ(i,x*k,p.getY(i)-(k-1)*.7,z*k)}g.computeVertexNormals();return g}
const GEO={
 pine:()=>pineGeo(false),snowpine:()=>pineGeo(true),
 round:()=>merge([[trunk(.2,.32,2.4,"#6a4c34")],...[[0,3.6,0,1.7],[1,3,.4,1.2],[-.9,3.1,-.3,1.25],[.1,3,-1,1.1],[.2,4.6,.2,1.1]].map(([x,y,z,r],i)=>[tint(lump(r,1,.88,1,i+1).translate(x,y,z),"#2c5f27","#79b548")])]),
 bush:()=>merge([[0,.5,0,.9],[.8,.4,.2,.65],[-.7,.42,-.2,.7]].map(([x,y,z,r],i)=>[tint(lump(r,1,.8,1,i+5).translate(x,y,z),"#356b2c","#86bb50")])),
 palm:()=>{const P=[];for(let i=0;i<7;i++){const x=.16*i*i*.17,y=i*.95;P.push([tint(new THREE.CylinderGeometry(.17-.008*i,.23-.01*i,1.05,8).rotateZ(-.055*i).translate(x,y+.5,0),"#7a5f42","#a88a62")])}
  const top=[1.02,6.75,0];for(let i=0;i<11;i++){const a=i/11*6.283,n=9,pos=[],idx=[],len=3.1+hash2(i,5)*.6;for(let j=0;j<=n;j++){const t=j/n,r=t*len,y=.75*Math.sin(t*2.1)-t*t*2.1,w=.42*Math.sin(Math.PI*Math.min(1,t*.92+.08));for(const s of [-1,0,1])pos.push(r,y-(s?w*.5:0),s*w)}for(let j=0;j<n;j++)for(let s=0;s<2;s++){const q=j*3+s;idx.push(q,q+1,q+3,q+3,q+1,q+4)}
   const g=new THREE.BufferGeometry();g.setAttribute("position",new THREE.Float32BufferAttribute(pos,3));g.setIndex(idx);g.computeVertexNormals();g.rotateY(a).translate(...top);P.push([tint(g,"#2f6e2c","#8cc04e")])}
  for(let i=0;i<3;i++)P.push([new THREE.SphereGeometry(.17,8,6).translate(top[0]+Math.cos(i*2.1)*.25,top[1]-.2,Math.sin(i*2.1)*.25),"#6a4a2c"]);return merge(P)},
 cactus:()=>{const c=(r,h)=>{const g=new THREE.CapsuleGeometry(r,h,3,14),p=g.getAttribute("position");for(let i=0;i<p.count;i++){const a=Math.atan2(p.getZ(i),p.getX(i)),k=1+.09*Math.cos(a*7);p.setX(i,p.getX(i)*k);p.setZ(i,p.getZ(i)*k)}g.computeVertexNormals();return g},f=g=>[tint(g,"#2f6338","#6fa552")];
  return merge([f(c(.42,3.6).translate(0,2.1,0)),f(c(.24,1).rotateZ(Math.PI/2).translate(.8,2.1,0)),f(c(.25,1.2).translate(1.3,2.8,0)),f(c(.22,.8).rotateZ(Math.PI/2).translate(-.7,1.6,0)),f(c(.23,.9).translate(-1.1,2.1,0))])},
 rock:t=>merge([[tint(lump(1.2,1.2,.8,1,3,1,.6,false).translate(0,.4,0),t.id==="desert"?"#7e4327":"#5b5852",t.id==="desert"?"#cf8a58":"#a29c8e")]]),
 snowrock:()=>merge([[tint(lump(1.3,1.2,.9,1,3,1,.6,false).translate(0,.4,0),"#59616c","#8f99a6")],[tint(lump(1.2,1.12,.5,.95,3,1,.5).translate(0,.98,0),"#dfe9f3","#ffffff")]]),
 /* table mountains with bands of red stone */
 mesa:()=>{const R=[[0,17],[4,15.6],[9,12.6],[14,11.8],[20,11.2],[26,10.6],[27.5,9.4],[28,0]],g=new THREE.LatheGeometry(R.map(([y,r])=>new THREE.Vector2(r,y)),26).toNonIndexed(),p=g.getAttribute("position"),C=new Float32Array(p.count*3),c=new THREE.Color();
  for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i),a=Math.atan2(z,x),k=1+.34*(vnoise(Math.cos(a)*2.6+9,Math.sin(a)*2.6+9)-.5)+.16*(vnoise(Math.cos(a)*8+4,Math.sin(a)*8+y*.1)-.5);p.setXYZ(i,x*k,y-3,z*k);c.set(["#a5502f","#c97845","#8f4428","#d99a62"][Math.floor(y/3.4+vnoise(x*.2,z*.2)*.8)%4]);C.set([c.r,c.g,c.b],i*3)}
  p.needsUpdate=true;g.setAttribute("color",new THREE.BufferAttribute(C,3));g.computeVertexNormals();return g},
};

function windowTex(seed){return canvasTex(128,256,(x,w,h)=>{x.fillStyle="#05060c";x.fillRect(0,0,w,h);const cols=["#ffd98a","#ffe9b8","#8fd8ff","#ff9ad0","#fff"];for(let i=0;i<8;i++)for(let j=0;j<16;j++){const r=hash2(i+seed*31,j+seed*17);if(r<.42)continue;x.globalAlpha=.35+.65*hash2(i+7,j+seed);x.fillStyle=cols[Math.floor(hash2(j+seed,i+3)*4.99)];x.fillRect(i*16+3,j*16+3,10,9)}x.globalAlpha=1},{wrap:true})}

export function makeSky(def){return new THREE.Mesh(new THREE.SphereGeometry(1000,32,20),new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,fog:false,
 uniforms:{a:{value:new THREE.Color(def.sky[0])},b:{value:new THREE.Color(def.sky[1])},c:{value:new THREE.Color(def.sky[2])},g:{value:new THREE.Color(def.ground)},s:{value:new THREE.Color(def.sun)},d:{value:new THREE.Vector3(...def.sunDir).normalize()},n:{value:def.night?1:0}},
 vertexShader:`varying vec3 v;void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
 fragmentShader:`varying vec3 v;uniform vec3 a,b,c,g,s,d;uniform float n;float h(vec3 p){return fract(sin(dot(p,vec3(12.98,78.23,37.71)))*43758.54);}
 void main(){vec3 q=normalize(v);float y=q.y;vec3 k=mix(c,b,smoothstep(0.,.22,y));k=mix(k,a,smoothstep(.18,.75,y));k=mix(k,g,smoothstep(0.,-.12,y));
 float m=max(dot(q,d),0.);k+=s*(pow(m,900.)*mix(9.,3.,n)+pow(m,24.)*mix(.35,.12,n));
 if(n>.5&&y>.05){vec3 f=floor(q*190.);k+=vec3(step(.9972,h(f)))*smoothstep(.05,.4,y)*.9;}
 gl_FragColor=vec4(k,1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 }`}))}

/* ---------- the whole circuit ---------- */
export function buildWorld(def,L,{low=false}={}){
 const g=new THREE.Group(),anim=[],night=!!def.night,own=[];
 const add=(geo,mat,{cast=false,recv=true}={})=>{const m=new THREE.Mesh(geo,mat);m.castShadow=cast;m.receiveShadow=recv;g.add(m);return m};
 const sky=makeSky(def);g.add(sky);

 /* road */
 const asphalt=canvasTex(512,512,(x,w,h)=>{x.fillStyle=night?"#30323c":def.snow?"#5b626c":"#4b4d52";x.fillRect(0,0,w,h);speckle(x,w,h,9000,["#0002","#fff1","#0003","#ffffff14"],2);
  for(const u of [.3,.7]){const gr=x.createLinearGradient((u-.1)*w,0,(u+.1)*w,0);gr.addColorStop(0,"#0000");gr.addColorStop(.5,"#0000002e");gr.addColorStop(1,"#0000");x.fillStyle=gr;x.fillRect((u-.1)*w,0,.2*w,h)}
  x.fillStyle=night?"#ff4fd0":"#f2f2ee";x.fillRect(12,0,10,h);x.fillStyle=night?"#38e0ff":"#f2f2ee";x.fillRect(w-22,0,10,h);x.fillStyle=night?"#fff8":"#fffd";x.fillRect(w/2-5,0,10,h*.45)},{wrap:true});
 const roadMat=new THREE.MeshStandardMaterial({map:asphalt,roughness:night?.42:.9,metalness:night?.15:0,polygonOffset:true,polygonOffsetFactor:-1});
 if(night){roadMat.emissive=new THREE.Color("#fff");roadMat.emissiveMap=canvasTex(512,8,(x,w,h)=>{x.fillStyle="#000";x.fillRect(0,0,w,h);x.fillStyle="#ff2fc0";x.fillRect(12,0,10,h);x.fillStyle="#20c8ff";x.fillRect(w-22,0,10,h)});roadMat.emissiveIntensity=1.1}
 add(strip(L,[[-ROAD,0,0],[-ROAD/2,.05,.25],[0,.07,.5],[ROAD/2,.05,.75],[ROAD,0,1]],14),roadMat);
 /* verge: from the road edge down under the land */
 const grain=canvasTex(256,256,(x,w,h)=>{x.fillStyle="#e2e2e2";x.fillRect(0,0,w,h);speckle(x,w,h,5000,["#fff9","#0001","#0002","#fff6"],3)},{wrap:true});
 const vergeMat=new THREE.MeshStandardMaterial({map:grain,vertexColors:true,roughness:1});
 const v=def.verge;for(const s of [1,-1]){const c=[[s*ROAD,-.02,0,v],[s*WALL,-.1,1,v],[s*19,-.3,2.4,v],[s*25,-1.4,3.6,v]];add(strip(L,s>0?c:c.reverse(),6),vergeMat)}
 /* kerbs where the road bends */
 const kerbTex=canvasTex(32,64,(x,w,h)=>{x.fillStyle=night?"#22e0c8":"#d8232a";x.fillRect(0,0,w,h);x.fillStyle="#f4f4f2";x.fillRect(0,0,w,h/2)},{wrap:true}),kerbMat=new THREE.MeshStandardMaterial({map:kerbTex,roughness:.7});
 const bends=[];{let a=-1;for(let i=0;i<=L.N;i++){const on=i<L.N&&Math.abs(L.K[i])>1/95;if(on&&a<0)a=i;if(!on&&a>=0){if(i-a>6)bends.push([a,i]);a=-1}}}
 for(const [a,b] of bends)for(const s of [1,-1]){const c=[[s*(ROAD-.35),.02,0],[s*(ROAD+.35),.12,.5],[s*(ROAD+1),.02,1]];add(strip(L,s>0?c:c.reverse(),2.4,{from:a-3,to:b+3}),kerbMat)}
 /* rails */
 const railTex=canvasTex(128,64,(x,w,h)=>{x.clearRect(0,0,w,h);x.fillStyle="#8b9099";x.fillRect(6,20,9,h-20);x.fillStyle=night?"#ff48c8":"#d9dde3";x.fillRect(0,4,w,9);x.fillRect(0,20,w,9);x.fillStyle=night?"#7a1f66":"#98a0aa";x.fillRect(0,12,w,3);x.fillRect(0,28,w,3);if(!night){x.fillStyle="#d8232a";x.fillRect(w/2,4,w/4,8)}},{wrap:true});
 const railMat=new THREE.MeshStandardMaterial({map:railTex,alphaTest:.4,side:THREE.DoubleSide,roughness:.4,metalness:.3});if(night){railMat.emissive=new THREE.Color("#ff48c8");railMat.emissiveMap=railTex;railMat.emissiveIntensity=.55}
 for(const s of [1,-1]){const t=strip(L,[[s*WALL,-.2,0],[s*WALL,1.05,1]],4);const u=t.getAttribute("uv");for(let i=0;i<u.count;i++)u.setXY(i,u.getY(i),u.getX(i));add(t,railMat,{cast:!low})}

 /* land */
 const S=1500,SEG=low?110:150,near=[];for(let i=0;i<L.N;i+=4)near.push(L.p[i]);
 let cx=0,cz=0;near.forEach(p=>{cx+=p.x/near.length;cz+=p.z/near.length});
 const dist=(x,z)=>{let m=1e9;for(const p of near){const a=p.x-x,b=p.z-z,q=a*a+b*b;if(q<m)m=q}return Math.sqrt(m)};
 const height=(x,z)=>{let w=0,y=0,m=1e9;for(const p of near){const a=p.x-x,b=p.z-z,q=a*a+b*b+1,k=1/(q*q);w+=k;y+=k*p.y;if(q<m)m=q}m=Math.sqrt(m);y=y/w-.75;
  const k=ss(26,130,m),far=ss(120,420,m);let h=y+k*(fbm(x*.013+5,z*.013)-.42)*def.hill*(.45+far*1.6)+far*def.hill*.55*fbm(x*.006,z*.006+9);
  if(def.sea)h-=ss(300,430,x+fbm(z*.01,3)*60)*(h+16);if(m<30)h=Math.min(h,y);return h};
 const lg=new THREE.PlaneGeometry(S,S,SEG,SEG).rotateX(-Math.PI/2).translate(cx,0,cz),lp=lg.getAttribute("position"),lc=new Float32Array(lp.count*3),cols=def.land.map(c=>new THREE.Color(c)),vc=new THREE.Color(v),sand=new THREE.Color("#e6d3a0"),cc=new THREE.Color(),slope=[];
 for(let i=0;i<lp.count;i++)lp.setY(i,height(lp.getX(i),lp.getZ(i)));
 lg.computeVertexNormals();const ln=lg.getAttribute("normal"),lu=lg.getAttribute("uv");
 for(let i=0;i<lp.count;i++){const x=lp.getX(i),y=lp.getY(i),z=lp.getZ(i),n=vnoise(x*.03,z*.03);cc.copy(cols[0]).lerp(cols[1],n).lerp(cols[2],vnoise(x*.011+4,z*.011)*.6);cc.lerp(cols[3],ss(.82,.62,ln.getY(i)));
  if(def.sea&&y<2.2)cc.lerp(sand,ss(2.2,.6,y));cc.lerp(vc,ss(44,24,dist(x,z)));cc.multiplyScalar(.9+vnoise(x*.11,z*.11)*.2);lc.set([cc.r,cc.g,cc.b],i*3);lu.setXY(i,x/7,z/7)}
 lg.setAttribute("color",new THREE.BufferAttribute(lc,3));add(lg,new THREE.MeshStandardMaterial({map:grain,vertexColors:true,roughness:1}));
 if(def.sea){const nt=canvasTex(256,256,(x,w,h)=>{x.fillStyle="#8080ff";x.fillRect(0,0,w,h);for(let i=0;i<500;i++){x.fillStyle=`rgb(${110+hash2(i,5)*40|0},${110+hash2(i,6)*40|0},255)`;x.beginPath();x.ellipse(hash2(i,4)*w,hash2(4,i)*h,6+hash2(i,7)*10,2+hash2(i,8)*3,0,0,7);x.fill()}},{srgb:false,wrap:true,rx:90,ry:90});
  const w=add(new THREE.PlaneGeometry(2400,2400).rotateX(-Math.PI/2).translate(cx+300,-1.2,cz),new THREE.MeshStandardMaterial({color:"#2a8fb0",roughness:.14,metalness:.2,normalMap:nt,normalScale:new THREE.Vector2(.4,.4)}));anim.push(t=>{nt.offset.set(t*.01,t*.016)});
  /* sailing boats */
  for(let i=0;i<6;i++){const b=add(merge([[new THREE.SphereGeometry(2,14,8,0,6.3,1.5,1.6).scale(.9,.9,2.4).translate(0,1,0),"#ffffff"],[new THREE.CylinderGeometry(.09,.09,9,6).translate(0,5,0),"#8a6a48"],[new THREE.ConeGeometry(2.6,7.4,3,1).scale(.06,1,1).translate(0,5.6,-1),["#ff5a4a","#ffffff","#ffd34c"][i%3]]]),new THREE.MeshStandardMaterial({vertexColors:true,side:THREE.DoubleSide,roughness:.6}));b.position.set(400+hash2(i,2)*140,-1.4,cz-260+i*95);b.scale.setScalar(1.7);b.rotation.y=i;anim.push(t=>{b.rotation.z=Math.sin(t+i)*.05})}}

 /* plants, rocks, towers: many copies of a few shapes */
 const m4=new THREE.Matrix4(),q4=new THREE.Quaternion(),e4=new THREE.Euler(),p4=new THREE.Vector3(),s4=new THREE.Vector3(),kol=new THREE.Color();
 const plant=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.92,side:THREE.DoubleSide});
 let seed=11;const spots=(n,lo,hi,fn)=>{let k=0;for(let i=0;i<n*4&&k<n;i++){seed++;const q=Math.floor(hash2(seed,1)*L.N),sd=hash2(seed,2)<.5?-1:1,d=lo+Math.pow(hash2(seed,3),1.7)*(hi-lo),x=L.p[q].x+L.R[q].x*sd*d,z=L.p[q].z+L.R[q].z*sd*d;if(dist(x,z)<lo-1)continue;if((q*L.step<46||L.len-q*L.step<46)&&d<42)continue;const y=height(x,z);if(def.sea&&y<.4)continue;fn(k++,x,y,z,seed,q)}return k};
 /* sorted into squares of land, so that the squares out of view (and out of the shadow area) are never drawn */
 const CELL=180,crowds=[];
 const many=(geo,mat,n,lo,hi,size,cast,tone=true)=>{const cells=new Map();spots(n,lo,hi,(i,x,y,z,sd)=>{const s=size(sd);e4.set(0,hash2(sd,5)*6.28,0);q4.setFromEuler(e4);p4.set(x,y-.12*s,z);s4.set(s,s*(.85+hash2(sd,6)*.35),s);const id=Math.floor(x/CELL)+"|"+Math.floor(z/CELL);if(!cells.has(id))cells.set(id,[]);cells.get(id).push([m4.compose(p4,q4,s4).clone(),.78+hash2(sd,8)*.4])});
  for(const list of cells.values()){const im=new THREE.InstancedMesh(geo,mat,list.length);list.forEach(([m,l],i)=>{im.setMatrixAt(i,m);if(tone)im.setColorAt(i,kol.setHSL(0,0,l))});im.castShadow=cast&&!low;im.receiveShadow=true;g.add(im);crowds.push(im)}};
 const T=def.trees,cut=low?.6:1,R=(a,b)=>s=>a+hash2(s,4)*(b-a);
 for(const [k,lo,hi,a,b] of [["pine",16,170,.9,1.8],["snowpine",16,190,1,2.3],["round",17,170,.9,1.9],["bush",15,80,.7,1.5],["palm",15.5,60,.9,1.4],["cactus",15.5,120,.7,1.6],["rock",15.5,150,.5,2.6],["snowrock",16,130,.5,2.4]])if(T[k])many(GEO[k](def),plant,Math.round(T[k]*cut),lo,hi,R(a,b),true);
 if(T.mesa)many(GEO.mesa(),plant,T.mesa,62,300,R(.8,1.9),false,false);
 if(T.tower){for(let i=0;i<4;i++){const tx=windowTex(i+1),geo=new THREE.BoxGeometry(1,1,1).translate(0,.5,0),u=geo.getAttribute("uv"),nn=geo.getAttribute("normal"),hh=[34,52,24,72][i],wd=[15,17,20,14][i];for(let j=0;j<u.count;j++)u.setXY(j,Math.abs(nn.getY(j))>.5?0:u.getX(j)*2,Math.abs(nn.getY(j))>.5?0:u.getY(j)*hh/16);
   const mat=new THREE.MeshStandardMaterial({color:["#39405e","#2c3350","#453a5e","#2b3b52"][i],emissive:"#fff",emissiveMap:tx,emissiveIntensity:1.15,roughness:.5,metalness:.2}),n=Math.round(T.tower/4),im=new THREE.InstancedMesh(geo,mat,n);
   im.count=spots(n,30,150,(k,x,y,z,sd,q)=>{e4.set(0,Math.atan2(L.T[q].x,L.T[q].z),0);q4.setFromEuler(e4);p4.set(x,y-2,z);s4.set(wd*(.8+hash2(sd,5)*.5),hh*(.7+hash2(sd,6)*.7),wd*(.8+hash2(sd,7)*.5));im.setMatrixAt(k,m4.compose(p4,q4,s4))});im.frustumCulled=false;g.add(im)}
  /* neon signs */
  const words=["TURBO","PIZZA","GO!","NEON","RACE","SUPER"],nc=["#ff3fb4","#ffd34c","#36e0ff","#7dff5a","#ff7a3c","#b884ff"];
  words.forEach((wd,i)=>{const tx=canvasTex(512,192,(x,w,h)=>{x.fillStyle="#0a0a16";x.fillRect(0,0,w,h);x.strokeStyle=nc[i];x.lineWidth=12;x.shadowColor=nc[i];x.shadowBlur=26;x.strokeRect(22,22,w-44,h-44);x.fillStyle="#fff";x.font="800 104px 'Baloo 2',system-ui";x.textAlign="center";x.textBaseline="middle";x.fillText(wd,w/2,h/2+8);x.fillText(wd,w/2,h/2+8)});
   const q=Math.floor((i+.5)/words.length*L.N),s=L.K[q]>0?-1:1,b=add(new THREE.PlaneGeometry(13,4.9),new THREE.MeshBasicMaterial({map:tx,side:THREE.DoubleSide}),{recv:false});b.position.copy(L.p[q]).addScaledVector(L.R[q],s*20);b.position.y+=8;b.lookAt(p4.copy(L.p[(q-30+L.N)%L.N]).setY(b.position.y));
   const pole=add(new THREE.CylinderGeometry(.25,.3,8,8).translate(0,-4,0),new THREE.MeshStandardMaterial({color:"#22263a"}));pole.position.copy(b.position)})}
 if(night){const n=Math.floor(L.len/38),poles=new THREE.InstancedMesh(merge([[new THREE.CylinderGeometry(.11,.16,8,8).translate(0,4,0),"#4a5068"],[new THREE.BoxGeometry(4.6,.14,.2).translate(2.2,8,0),"#4a5068"]]),new THREE.MeshStandardMaterial({vertexColors:true,roughness:.5,metalness:.5}),n);
  const bulbs=new THREE.InstancedMesh(new THREE.BoxGeometry(1.5,.12,.4).translate(4,7.88,0),new THREE.MeshBasicMaterial({color:"#fff0cc"}),n);
  const pool=new THREE.InstancedMesh(new THREE.PlaneGeometry(17,17).rotateX(-Math.PI/2).translate(6,.17,0),new THREE.MeshBasicMaterial({map:canvasTex(128,128,(x,w)=>{const r=x.createRadialGradient(64,64,0,64,64,64);r.addColorStop(0,"#ffe2a6aa");r.addColorStop(.5,"#ffd98a33");r.addColorStop(1,"#ffd98a00");x.fillStyle=r;x.fillRect(0,0,w,w)}),transparent:true,depthWrite:false,blending:THREE.AdditiveBlending}),n);
  for(let i=0;i<n;i++){const q=Math.floor(i/n*L.N),s=i%2?1:-1,r=L.R[q];p4.copy(L.p[q]).addScaledVector(r,s*(WALL+.7));e4.set(0,Math.atan2(r.z*s,-r.x*s),0);q4.setFromEuler(e4);s4.setScalar(1);m4.compose(p4,q4,s4);poles.setMatrixAt(i,m4);bulbs.setMatrixAt(i,m4);pool.setMatrixAt(i,m4)}
  [poles,bulbs,pool].forEach(o=>{o.frustumCulled=false;g.add(o)})}

 /* arrow boards on the outside of tight bends */
 {const at=canvasTex(128,128,(x,w,h)=>{x.fillStyle="#d8232a";x.fillRect(0,0,w,h);x.fillStyle="#fff";x.beginPath();x.moveTo(30,16);x.lineTo(66,16);x.lineTo(104,64);x.lineTo(66,112);x.lineTo(30,112);x.lineTo(68,64);x.fill()});
  const list=[];for(const [a,b] of bends){for(let i=a;i<b;i+=7)if(Math.abs(L.K[i])>1/62)list.push(i)}
  for(const s of [1,-1]){const L2=list.filter(i=>Math.sign(L.K[i])===s);if(!L2.length)continue;const geo=new THREE.PlaneGeometry(2.3,2.3).translate(0,2,0);if(s<0){const u=geo.getAttribute("uv");for(let i=0;i<u.count;i++)u.setX(i,1-u.getX(i))}
   const im=new THREE.InstancedMesh(geo,new THREE.MeshStandardMaterial({map:at,side:THREE.DoubleSide,roughness:.6,emissive:"#fff",emissiveMap:at,emissiveIntensity:night?.8:.12}),L2.length);
   L2.forEach((q,i)=>{p4.copy(L.p[q]).addScaledVector(L.R[q],-s*(WALL+.8));const f=L.T[(q-8+L.N)%L.N];e4.set(0,Math.atan2(-f.x,-f.z),0);q4.setFromEuler(e4);s4.setScalar(1);im.setMatrixAt(i,m4.compose(p4,q4,s4))});im.castShadow=!low;im.frustumCulled=false;g.add(im)}}

 /* start line, gantry, grandstands with a cheering crowd */
 const place=(o,s,d)=>{L.at(s,d,o.position);L.dir(s,0,p4);o.rotation.y=Math.atan2(p4.x,p4.z);g.add(o);return o};
 {const ck=canvasTex(256,64,(x,w,h)=>{for(let i=0;i<16;i++)for(let j=0;j<4;j++){x.fillStyle=(i+j)%2?"#111":"#fff";x.fillRect(i*16,j*16,16,16)}});
  const ln=place(new THREE.Mesh(new THREE.PlaneGeometry(ROAD*2-.7,3).rotateX(-Math.PI/2),new THREE.MeshStandardMaterial({map:ck,roughness:.8,polygonOffset:true,polygonOffsetFactor:-3})),0,0);ln.position.y+=.09;ln.receiveShadow=true;
  const beam=canvasTex(1024,128,(x,w,h)=>{x.fillStyle="#11131c";x.fillRect(0,0,w,h);for(let i=0;i<8;i++)for(let j=0;j<4;j++){x.fillStyle=(i+j)%2?"#111":"#fff";x.fillRect(i*32,j*32,32,32);x.fillRect(w-256+i*32,j*32,32,32)}x.fillStyle="#ffd34c";x.font="800 96px 'Baloo 2',system-ui";x.textAlign="center";x.textBaseline="middle";x.fillText("START",w/2,h/2+8)});
  const gt=new THREE.Group(),pm=new THREE.MeshStandardMaterial({color:"#d8232a",roughness:.4,metalness:.2});for(const s of [1,-1]){const p=new THREE.Mesh(new THREE.BoxGeometry(.8,8.4,.8).translate(s*(WALL+.9),4.2,0),pm);p.castShadow=true;gt.add(p)}
  const bm=new THREE.MeshStandardMaterial({map:beam,emissive:"#fff",emissiveMap:beam,emissiveIntensity:night?.7:.15});const b=new THREE.Mesh(new THREE.BoxGeometry(WALL*2+2.6,2.3,.9).translate(0,7.6,0),[pm,pm,pm,pm,bm,bm]);b.castShadow=true;gt.add(b);place(gt,0,0);
  const crowdGeo=merge([[new THREE.CapsuleGeometry(.26,.5,2,6).translate(0,.5,0),"#fff"],[new THREE.SphereGeometry(.21,6,5).translate(0,1.18,0),"#e8b48c"]]),cm=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.9});
  const cc2=["#e0312b","#3b82f6","#2fae74","#f59e0b","#ffffff","#b45cff","#ff7ab8","#ffd34c"];
  for(const [s,d] of [[-22,-1],[24,-1],[2,1]]){const st=new THREE.Group(),bx=[];for(let r=0;r<6;r++)bx.push([new THREE.BoxGeometry(2,.8+r*.8,34).translate(-(17+r*2)*1,(.8+r*.8)/2-1,0),r%2?"#aab2be":"#c4cbd6"]);bx.push([new THREE.BoxGeometry(13,.25,35).translate(-22.5,9.6,0).rotateZ(0),"#d8232a"]);for(const z of [-16,0,16])bx.push([new THREE.BoxGeometry(.3,10,.3).translate(-28.5,4.6,z),"#e8ebf0"]);
   const m=new THREE.Mesh(merge(bx),new THREE.MeshStandardMaterial({vertexColors:true,roughness:.8}));m.castShadow=!low;m.receiveShadow=true;st.add(m);
   for(let w=0;w<3;w++){const n=54,im=new THREE.InstancedMesh(crowdGeo,cm,n);for(let i=0;i<n;i++){const k=i*3+w,r=k%6,z=-16+Math.floor(k/6)/27*32+(hash2(k,3)-.5)*.5;m4.makeTranslation(-(17+r*2),-.2+r*.8,z);im.setMatrixAt(i,m4);im.setColorAt(i,kol.set(cc2[Math.floor(hash2(k,s+40)*8)]))}im.frustumCulled=false;st.add(im);anim.push(t=>{im.position.y=Math.abs(Math.sin(t*5+w*1.4))*.3})}
   /* built on the right side (-x), facing the road; turned round for the left side */
   place(st,s,0);if(d>0)st.rotation.y+=Math.PI}}
 /* balloons, clouds, snow */
 if(!night){const cols2=[["#ff5a4a","#ffd34c"],["#3b82f6","#ffffff"],["#2fae74","#ffe9a8"],["#b45cff","#ffc0ea"]];
  cols2.forEach(([a,b],i)=>{const pr=[[0,-6],[1.2,-5.8],[3.6,-2.6],[4.8,.6],[4.4,3.2],[2.6,5],[0,5.6]].map(p=>new THREE.Vector2(...p)),lt=new THREE.LatheGeometry(new THREE.SplineCurve(pr).getPoints(18),24).toNonIndexed(),p=lt.getAttribute("position"),C=new Float32Array(p.count*3);for(let j=0;j<p.count;j+=3){const x=(p.getX(j)+p.getX(j+1)+p.getX(j+2)),z=(p.getZ(j)+p.getZ(j+1)+p.getZ(j+2));kol.set(Math.floor((Math.atan2(z,x)+3.1416)/6.2832*12)%2?a:b);for(let q=0;q<3;q++)C.set([kol.r,kol.g,kol.b],(j+q)*3)}lt.setAttribute("color",new THREE.BufferAttribute(C,3));
   const o=add(merge([[lt],[new THREE.BoxGeometry(1.5,1.2,1.5).translate(0,-8.4,0),"#8a5a32"],...[[.6,.6],[-.6,.6],[.6,-.6],[-.6,-.6]].map(([x,z])=>[new THREE.CylinderGeometry(.03,.03,2.4,4).translate(x,-6.9,z),"#5a4028"])]),new THREE.MeshStandardMaterial({vertexColors:true,roughness:.7}),{recv:false});
   const q=Math.floor((i*.25+.13)*L.N),bp=L.p[q].clone().addScaledVector(L.R[q],(i%2?1:-1)*(48+i*10));bp.y+=34+i*7;anim.push(t=>o.position.set(bp.x+Math.sin(t*.1+i)*8,bp.y+Math.sin(t*.4+i)*1.6,bp.z));o.scale.setScalar(1.3)});
  const ct=canvasTex(256,128,(x,w,h)=>{for(let i=0;i<26;i++){const px=40+hash2(i,1)*176,py=62+hash2(i,2)*34-Math.sin((px-40)/176*3.14)*26,r=14+hash2(i,3)*20,gr=x.createRadialGradient(px,py,0,px,py,r);gr.addColorStop(0,"#ffffffb0");gr.addColorStop(1,"#ffffff00");x.fillStyle=gr;x.fillRect(0,0,w,h)}});
  const cmt=new THREE.SpriteMaterial({map:ct,color:def.id==="desert"?"#ffe6cf":"#fff",depthWrite:false,fog:false,opacity:.92});for(let i=0;i<22;i++){const s=new THREE.Sprite(cmt),a=hash2(i,4)*6.28,r=420+hash2(i,5)*420,sc=130+hash2(i,6)*170;s.position.set(cx+Math.cos(a)*r,130+hash2(i,7)*170,cz+Math.sin(a)*r);s.scale.set(sc,sc*.42,1);g.add(s)}}
 let flakes=null;if(def.snow){const n=low?500:1100,p=new Float32Array(n*3);for(let i=0;i<n*3;i++)p[i]=hash2(i,8)*60;const fg=new THREE.BufferGeometry();fg.setAttribute("position",new THREE.BufferAttribute(p,3));flakes=new THREE.Points(fg,new THREE.PointsMaterial({color:"#fff",size:.22,transparent:true,opacity:.85,depthWrite:false}));flakes.frustumCulled=false;g.add(flakes)}
 const mod=(a,b)=>((a%b)+b)%b;
 /* fewer plants, for a device that turns out to be too slow in the middle of a race */
 let thin=low;const lighten=()=>{if(thin)return;thin=true;for(const im of crowds)im.count=Math.ceil(im.count*.6);if(flakes)flakes.geometry.setDrawRange(0,500)};
 return {group:g,sky,height,lighten,update(t,dt,cam){sky.position.copy(cam.position);for(const f of anim)f(t);
   if(flakes){const p=flakes.geometry.getAttribute("position");flakes.position.set(cam.position.x-30,cam.position.y-20,cam.position.z-30);const ox=cam.position.x,oy=cam.position.y,oz=cam.position.z;for(let i=0;i<p.count;i++){const a=hash2(i*3,8)*60,b=hash2(i*3+1,8)*60,c=hash2(i*3+2,8)*60;p.setXYZ(i,mod(a+Math.sin(t+i)*1.2-ox,60),mod(b-t*5-oy,60),mod(c-oz,60))}p.needsUpdate=true}},
  dispose(){g.traverse(o=>{o.geometry?.dispose();for(const m of [].concat(o.material||[])){for(const k of ["map","emissiveMap","normalMap"])m[k]?.dispose();m.dispose()}if(o.isInstancedMesh)o.dispose()})}}}
