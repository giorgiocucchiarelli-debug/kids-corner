/* Wiggle Worms: sounds and a small tune, all made in code. */
const LS=(k,v)=>{try{if(v===undefined)return localStorage.getItem(k);localStorage.setItem(k,v)}catch(e){return null}};
let AC=null,out=null,nb=null,muted=LS("kc-reward-mute")==="1",timer=null,next=0,n=0,fast=false,lastEat=0,run=0;
export const isMuted=()=>muted;
export function setMuted(m){muted=m;LS("kc-reward-mute",m?"1":"0");if(out)out.gain.value=m?0:1}
export function wake(){if(!AC){try{AC=new (window.AudioContext||window.webkitAudioContext)()}catch(e){return}
  out=AC.createGain();out.gain.value=muted?0:1;out.connect(AC.destination);nb=AC.createBuffer(1,AC.sampleRate,AC.sampleRate);const d=nb.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1}
 if(AC.state!=="running")AC.resume()}
function tone(f,d,type,v,slide=0,at=0){if(!AC||muted)return;const s=at||AC.currentTime,o=AC.createOscillator(),g=AC.createGain();o.type=type;o.frequency.setValueAtTime(f,s);if(slide)o.frequency.exponentialRampToValueAtTime(Math.max(30,f+slide),s+d);g.gain.setValueAtTime(0,s);g.gain.linearRampToValueAtTime(v,s+.008);g.gain.exponentialRampToValueAtTime(.001,s+d);o.connect(g).connect(out);o.start(s);o.stop(s+d+.03)}
function noise(d,v,f,at=0){if(!AC||muted)return;const s=at||AC.currentTime,b=AC.createBufferSource(),q=AC.createBiquadFilter(),g=AC.createGain();b.buffer=nb;q.type="lowpass";q.frequency.value=f;g.gain.setValueAtTime(v,s);g.gain.exponentialRampToValueAtTime(.001,s+d);b.connect(q).connect(g).connect(out);b.start(s);b.stop(s+d)}
const seq=(a,d,type,v,gap)=>{if(AC)a.forEach((f,i)=>tone(f,d,type,v,0,AC.currentTime+i*gap))};
export const sfx={
 /* eating several things in a row climbs a little scale */
 eat(){const t=AC?.currentTime||0;if(t-lastEat<.045)return;run=t-lastEat<.6?Math.min(run+1,14):0;lastEat=t;const s=[0,2,4,7,9][run%5]+12*Math.floor(run/5);tone(440*Math.pow(2,s/12),.09,"triangle",.1,120)},
 pop(near){tone(300,.25,"square",.07*near,-220);noise(.3,.3*near,1500)},yum(){seq([523,659,784,1046],.14,"square",.06,.07)},
 lose(){seq([440,370,311,220],.25,"triangle",.16,.13);noise(.4,.3,900)},back(){seq([392,523,659],.13,"triangle",.13,.08)},bump(){tone(170,.28,"sine",.25,160)},
 power(){seq([659,880,1175,1568],.12,"triangle",.12,.06)},rush(){seq([784,988,784,988,1318],.16,"square",.06,.12)},tick(){tone(880,.08,"square",.05)},
 win(){seq([523,659,784,1046,784,1046,1318],.22,"square",.07,.13)},end(){seq([523,587,659,784],.25,"triangle",.13,.15)},click(){tone(660,.07,"triangle",.1)},no(){tone(190,.12,"square",.06)}};
const TUNE=[0,4,7,4,9,7,4,2, 0,4,7,12,9,7,4,7, 5,9,12,9,7,4,2,4, 7,5,4,2,0,2,4,7],BASS=[0,0,5,7];
export function music(on,quick=false){fast=quick;if(!on){clearInterval(timer);timer=null;return}if(timer)return;n=0;next=0;timer=setInterval(()=>{if(!AC||AC.state!=="running")return;if(next<AC.currentTime)next=AC.currentTime+.05;
 while(next<AC.currentTime+.2){const f=s=>261.6*Math.pow(2,s/12),bar=Math.floor(n/8)%4;if(!muted){if(n%2===0)tone(f(BASS[bar]-24+(n%4?7:0)),.22,"triangle",.09,0,next);if(Math.floor(n/32)%2||n%3!==1)tone(f(TUNE[n%32]),.13,"sine",.045,0,next);if(n%4===2)noise(.05,.05,5000,next)}n++;next+=fast?.14:.19}},60)}
