/* Robot Storm: sparks, smoke, light trails, shock rings, target marks and flying robot parts. */
import * as THREE from "./vendor/three-0.187.0.min.js";
const rnd=(a,b)=>a+Math.random()*(b-a),UP=new THREE.Vector3(0,1,0),FW=new THREE.Vector3(0,0,1);

export function makeFX(scene,{low=false}={}){
 /* small dots; kind 1 = smoke (covers), 0 = light (adds) */
 const PM=low?500:1100,geo=new THREE.BufferGeometry(),A={position:3,color:3,size:1,alpha:1,kind:1};for(const k in A){A[k]=new THREE.BufferAttribute(new Float32Array(PM*A[k]),A[k]);A[k].setUsage(THREE.DynamicDrawUsage);geo.setAttribute(k,A[k])}
 const mat=new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.CustomBlending,blendSrc:THREE.OneFactor,blendDst:THREE.OneMinusSrcAlphaFactor,uniforms:{pr:{value:1}},
  vertexShader:`attribute float size,alpha,kind;attribute vec3 color;varying vec3 c;varying vec2 a;uniform float pr;void main(){c=color;a=vec2(alpha,kind);vec4 m=modelViewMatrix*vec4(position,1.);gl_PointSize=min(400.*pr,size*pr*(620./max(.6,-m.z)));gl_Position=projectionMatrix*m;}`,
  fragmentShader:`varying vec3 c;varying vec2 a;void main(){float d=length(gl_PointCoord-.5);float q=a.x*mix(smoothstep(.5,.0,d)*smoothstep(.5,.0,d)*1.6,smoothstep(.5,.05,d),a.y);gl_FragColor=vec4(c*q,q*a.y);
  #include <colorspace_fragment>
  }`});
 const pts=new THREE.Points(geo,mat);pts.frustumCulled=false;pts.renderOrder=6;scene.add(pts);let parts=[];const kc=new THREE.Color();
 function emit(x,y,z,vx,vy,vz,col,size,life,kind=0,grow=0,grav=0,bounce=0){if(parts.length>=PM)return;kc.set(col);parts.push({x,y,z,vx,vy,vz,r:kc.r,g:kc.g,b:kc.b,s:size,l:life,m:life,kind,grow,grav,bounce})}
 const sparks=(x,y,z,n,col,v=6,size=.12)=>{for(let i=0;i<n;i++){const a=rnd(0,6.28),e=rnd(-.4,1.2),s=rnd(.3,1)*v;emit(x,y,z,Math.cos(a)*s*Math.cos(e),Math.sin(e)*s+1,Math.sin(a)*s*Math.cos(e),i%4?col:"#ffffff",size*rnd(.6,1.3),rnd(.25,.7),0,0,14,.4)}};
 const smoke=(x,y,z,n,size=.8,col="#3c3f48")=>{for(let i=0;i<n;i++)emit(x+rnd(-.3,.3)*size,y+rnd(-.2,.3)*size,z+rnd(-.3,.3)*size,rnd(-1,1)*size,rnd(.6,2.2),rnd(-1,1)*size,col,size*rnd(.7,1.2),rnd(.7,1.5),.75,size*1.4)};
 /* glowing shots and trails, drawn as stretched shapes in one go */
 const inst=(g,n)=>{const m=new THREE.InstancedMesh(g,new THREE.MeshBasicMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,toneMapped:false}),n);m.frustumCulled=false;m.count=0;m.setColorAt(0,kc.set("#fff"));m.renderOrder=5;scene.add(m);return m};
 const beams=inst(new THREE.CylinderGeometry(1,1,1,6,1,true).rotateX(Math.PI/2),90),balls=inst(new THREE.IcosahedronGeometry(1,2),160);
 let trails=[];const m4=new THREE.Matrix4(),q=new THREE.Quaternion(),v=new THREE.Vector3(),s3=new THREE.Vector3(),p3=new THREE.Vector3();
 const tracer=(a,b,col,w=.025,life=.09)=>{if(trails.length<88)trails.push({ax:a.x,ay:a.y,az:a.z,bx:b.x,by:b.y,bz:b.z,col,w,l:life,m:life})};
 /* flat rings and marks on the floor */
 const ringG=new THREE.RingGeometry(.86,1,56).rotateX(-Math.PI/2),discG=new THREE.CircleGeometry(1,40).rotateX(-Math.PI/2),/* used again and again: throwing a ring's material away also threw its shader away, and building that anew stopped slow tablets in the middle of a fight */
  spare=[],flat=(g,col,o)=>{const m=spare.pop()||new THREE.Mesh(g,new THREE.MeshBasicMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,toneMapped:false,side:THREE.DoubleSide,polygonOffset:true,polygonOffsetFactor:-3}));m.geometry=g;m.material.color.set(col);m.material.opacity=o;m.scale.setScalar(1);m.renderOrder=4;scene.add(m);return m},free=m=>{scene.remove(m);spare.push(m)};
 let rings=[],marks=[];
 const ring=(x,y,z,r0,r1,col,life)=>{const m=flat(ringG,col,.9);m.position.set(x,y,z);rings.push({m,r0,r1,l:life,m0:life})};
 const mark=(x,z,r,t,col="#ff3b30")=>{const a=flat(ringG,col,.9),b=flat(discG,col,.18);a.position.set(x,.05,z);b.position.set(x,.04,z);a.scale.setScalar(r);marks.push({a,b,r,t,m:t})};
 /* two spare lamps for flashes, so that the number of lights never changes */
 const lamps=[0,1].map(()=>{const l=new THREE.PointLight("#fff",0,16,1.6);l.userData.t=0;scene.add(l);return l});let li=0;
 const flash=(x,y,z,col,power=60,t=.12)=>{const l=lamps[li=(li+1)%2];l.position.set(x,y,z);l.color.set(col);l.userData.p=power;l.userData.t=l.userData.m=t};
 const boom=(x,y,z,k=1,col="#ff9a2e")=>{sparks(x,y,z,Math.round(26*k),col,8*Math.sqrt(k)+2,.15);for(let i=0;i<8*k;i++)emit(x,y,z,rnd(-3,3)*k,rnd(-1,4)*k,rnd(-3,3)*k,i%2?"#ffd34c":col,rnd(.7,1.4)*k,rnd(.18,.4),0,2*k);emit(x,y,z,0,0,0,"#ffffff",2.6*k,.14,0,6);smoke(x,y,z,Math.round(7*k),.8*k);ring(x,Math.max(.08,y-.8),z,.3,3*k,col,.4);flash(x,y+2.8,z,col,26*k,.25)};
 /* parts of a broken robot fly off and roll away */
 let junk=[];
 function shatter(bot,x,y,z,force=1,from=null){bot.mat.emissive.set("#200c02");let ax=0,az=0;if(from){const d=Math.hypot(x-from.x,z-from.z)||1;ax=(x-from.x)/d*3.5;az=(z-from.z)/d*3.5}/* away from the player */for(const n in bot.b){const g=bot.b[n];if(junk.length>54)break;for(const c of [...g.children])if(c.isMesh&&c.castShadow!==undefined){scene.attach(c);const sz=c.scale.x;junk.push({m:c,vx:(c.position.x-x)*rnd(2,5)+rnd(-3,3)*force+ax,vy:rnd(3,8)*Math.sqrt(force),vz:(c.position.z-z)*rnd(2,5)+rnd(-3,3)*force+az,wx:rnd(-9,9),wz:rnd(-9,9),l:rnd(1.8,2.8),sz})}}}
 function step(dt,top,eye){let n=0;
  for(const o of parts){o.l-=dt;if(o.l<=0)continue;o.vy-=o.grav*dt;o.x+=o.vx*dt;o.y+=o.vy*dt;o.z+=o.vz*dt;if(o.bounce&&o.y<.05&&o.vy<0){o.y=.05;o.vy*=-o.bounce;o.vx*=.7;o.vz*=.7}o.s+=o.grow*dt;A.position.setXYZ(n,o.x,o.y,o.z);A.color.setXYZ(n,o.r,o.g,o.b);A.size.setX(n,o.s);A.alpha.setX(n,Math.min(1,o.l/o.m*1.5)*(o.kind?.4:1));A.kind.setX(n,o.kind);parts[n++]=o}parts.length=n;geo.setDrawRange(0,n);for(const k in A)A[k].needsUpdate=true;
  n=0;let k=0;for(const t of trails){t.l-=dt;if(t.l<=0)continue;v.set(t.bx-t.ax,t.by-t.ay,t.bz-t.az);const L=v.length()||.01;q.setFromUnitVectors(FW,v.divideScalar(L));const f=t.l/t.m;m4.compose(p3.set((t.ax+t.bx)/2,(t.ay+t.by)/2,(t.az+t.bz)/2),q,s3.set(t.w*f,t.w*f,L));beams.setMatrixAt(k,m4);beams.setColorAt(k,kc.set(t.col).multiplyScalar(f));k++;trails[n++]=t}trails.length=n;beams.count=k;beams.instanceMatrix.needsUpdate=true;beams.instanceColor.needsUpdate=true;
  rings=rings.filter(r=>{r.l-=dt;if(r.l<=0){free(r.m);return false}const f=1-r.l/r.m0;r.m.scale.setScalar(r.r0+(r.r1-r.r0)*f);r.m.material.opacity=.9*(1-f);return true});
  marks=marks.filter(r=>{r.t-=dt;if(r.t<=0){free(r.a);free(r.b);return false}const f=1-r.t/r.m;r.b.scale.setScalar(r.r*f);r.b.material.opacity=.2+.3*f;r.a.material.opacity=.6+.4*Math.sin(r.t*30);return true});
  for(const l of lamps){l.userData.t-=dt;l.intensity=l.userData.t>0?l.userData.p*l.userData.t/l.userData.m:0}
  junk=junk.filter(j=>{j.l-=dt;const m=j.m;if(j.l<=0){scene.remove(m);return false}j.vy-=16*dt;m.position.x+=j.vx*dt;m.position.y+=j.vy*dt;m.position.z+=j.vz*dt;const g=top(m.position.x,m.position.z)+.12;if(m.position.y<g&&j.vy<0){m.position.y=g;j.vy*=-.35;j.vx*=.6;j.vz*=.6;j.wx*=.6;j.wz*=.6}m.visible=!eye||m.position.distanceToSquared(eye)>2.6;m.rotation.x+=j.wx*dt;m.rotation.z+=j.wz*dt;if(j.l<.5)m.scale.setScalar(j.sz*j.l*2);if(Math.random()<dt*3)emit(m.position.x,m.position.y,m.position.z,0,rnd(1,3),0,"#ffb040",.1,.4,0,0,9);return true})}
 /* list = shots in the air: {x,y,z,r,col,vx,vy,vz} */
 function drawShots(list){let n=0;for(const b of list){if(n>=158)break;v.set(b.vx,b.vy,b.vz);const L=v.length()||1;q.setFromUnitVectors(FW,v.divideScalar(L));for(const [k,c] of [[1,b.col],[.55,"#ffffff"]]){m4.compose(p3.set(b.x,b.y,b.z),q,s3.set(b.r*k,b.r*k,b.r*k*(b.long||2.4)));balls.setMatrixAt(n,m4);balls.setColorAt(n++,kc.set(c))}}balls.count=n;balls.instanceMatrix.needsUpdate=true;balls.instanceColor.needsUpdate=true}
 function clear(){parts=[];trails=[];for(const r of rings)free(r.m);for(const r of marks){free(r.a);free(r.b)}for(const j of junk)scene.remove(j.m);rings=[];marks=[];junk=[];for(const l of lamps){l.userData.t=0;l.intensity=0}balls.count=beams.count=0}
 return {emit,sparks,smoke,tracer,ring,mark,flash,boom,shatter,step,drawShots,clear,mat}}
