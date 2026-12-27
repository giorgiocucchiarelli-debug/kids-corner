/* Goal Stars: the crowd, whistle and kicks, all made in code. */
const LS=(k,v)=>{try{if(v===undefined)return localStorage.getItem(k);localStorage.setItem(k,v)}catch(e){return null}};
let AC=null,out=null,nb=null,crowd=null,muted=LS("kc-reward-mute")==="1",clapT=0;
export const isMuted=()=>muted;
export function setMuted(m){muted=m;LS("kc-reward-mute",m?"1":"0");if(out)out.gain.value=m?0:1}
export function wake(){if(!AC){try{AC=new (window.AudioContext||window.webkitAudioContext)()}catch(e){return}
  out=AC.createGain();out.gain.value=muted?0:1;out.connect(AC.destination);nb=AC.createBuffer(1,AC.sampleRate*2,AC.sampleRate);const d=nb.getChannelData(0);let l=0;for(let i=0;i<d.length;i++){l=l*.6+(Math.random()*2-1)*.4;d[i]=l*1.6}}
 if(AC.state!=="running")AC.resume()}
/* the murmur of the stadium: on=false fades it out, heat 0 … 1 makes it louder and brighter */
export function murmur(on,heat=0){if(!AC)return;if(!crowd){const s=AC.createBufferSource(),f=AC.createBiquadFilter(),g=AC.createGain();s.buffer=nb;s.loop=true;f.type="bandpass";f.frequency.value=480;f.Q.value=.6;g.gain.value=0;s.connect(f).connect(g).connect(out);s.start();crowd={f,g}}
 const T=AC.currentTime;crowd.g.gain.setTargetAtTime(on?.07+heat*.16:0,T,.5);crowd.f.frequency.setTargetAtTime(430+heat*420,T,.5)}
function tone(f,d,type,v,slide=0,at=0){if(!AC||muted)return;const s=AC.currentTime+at,o=AC.createOscillator(),g=AC.createGain();o.type=type;o.frequency.setValueAtTime(f,s);if(slide)o.frequency.exponentialRampToValueAtTime(Math.max(30,f+slide),s+d);g.gain.setValueAtTime(0,s);g.gain.linearRampToValueAtTime(v,s+.01);g.gain.setValueAtTime(v,s+d*.7);g.gain.exponentialRampToValueAtTime(.001,s+d);o.connect(g).connect(out);o.start(s);o.stop(s+d+.03)}
function noise(d,v,f,type="lowpass",at=0,rise=0){if(!AC||muted)return;const s=AC.currentTime+at,b=AC.createBufferSource(),q=AC.createBiquadFilter(),g=AC.createGain();b.buffer=nb;b.loop=true;q.type=type;q.frequency.value=f;q.Q.value=.7;g.gain.setValueAtTime(rise?.001:v,s);if(rise)g.gain.linearRampToValueAtTime(v,s+rise);g.gain.exponentialRampToValueAtTime(.001,s+d);b.connect(q).connect(g).connect(out);b.start(s,Math.random());b.stop(s+d)}
const blow=(d,at=0)=>{tone(2350,d,"square",.035,0,at);tone(2440,d,"square",.03,0,at);noise(d,.05,2400,"bandpass",at)};
export const sfx={
 kick(v){noise(.09,Math.min(.5,.12+v*.014),500+v*22);tone(150,.08,"sine",Math.min(.4,.08+v*.012),-80)},trap(){noise(.05,.1,420)},bounce(v){noise(.06,Math.min(.2,v*.02),380)},post(){tone(620,.5,"triangle",.3,-30);tone(1240,.35,"sine",.14);noise(.1,.3,1800)},
 tackle(){noise(.14,.26,700)},slide(){noise(.45,.14,1500)},whistle(n=1){for(let i=0;i<n;i++)blow(i===n-1?.55:.2,i*.32)},
 goal(){noise(4.6,.62,900,"bandpass",0,.25);noise(4,.3,1700,"bandpass",.1,.4);[392,523,659,784,659,784,1046].forEach((f,i)=>tone(f,.22,"square",.045,0,.3+i*.14))},
 ohh(){noise(1.5,.36,560,"bandpass",0,.3)},save(){noise(.12,.3,800);noise(1.7,.32,950,"bandpass",.05,.25)},boo(){noise(1.4,.24,300,"bandpass",0,.3)},
 clap(){for(let i=0;i<5;i++)noise(.07,.16,1700,"bandpass",[0,.32,.64,.8,.96][i])},
 click(){tone(660,.08,"triangle",.12)},no(){tone(200,.12,"square",.07)},tick(){tone(900,.05,"triangle",.08)},trick(){tone(500,.18,"triangle",.1,500)},
 win(){[523,659,784,1046,784,1046,1318].forEach((f,i)=>tone(f,.24,"square",.06,0,i*.15));noise(4,.4,1000,"bandpass",0,.3)},end(){[523,587,659].forEach((f,i)=>tone(f,.28,"triangle",.14,0,i*.18))}};
/* now and then the crowd claps a rhythm */
export function chants(dt){if((clapT-=dt)<0){clapT=9+Math.random()*12;if(Math.random()<.6)sfx.clap()}}
