/* Robot Storm: all sounds and the music are made in code. */
const LS=(k,v)=>{try{if(v===undefined)return localStorage.getItem(k);localStorage.setItem(k,v)}catch(e){return null}};
let AC=null,out=null,mus=null,nb=null,muted=LS("kc-reward-mute")==="1";
export const isMuted=()=>muted;
export function setMuted(m){muted=m;LS("kc-reward-mute",m?"1":"0");if(out)out.gain.value=m?0:1}
export function wake(){if(!AC){try{AC=new (window.AudioContext||window.webkitAudioContext)()}catch(e){return null}
  const c=AC.createDynamicsCompressor();c.threshold.value=-16;c.ratio.value=6;out=AC.createGain();out.gain.value=muted?0:1;out.connect(c).connect(AC.destination);mus=AC.createGain();mus.gain.value=.55;mus.connect(out);
  nb=AC.createBuffer(1,AC.sampleRate,AC.sampleRate);const d=nb.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1}
 if(AC.state==="suspended")AC.resume();return AC}
/* pan -1 left … 1 right, so a child hears where a robot is */
function end(pan,to){if(!pan||!AC.createStereoPanner)return to||out;const p=AC.createStereoPanner();p.pan.value=Math.max(-1,Math.min(1,pan));p.connect(to||out);return p}
function tone(f,d,type,v,slide=0,{at=0,pan=0,to=null}={}){if(!AC||muted)return;const s=(at||AC.currentTime),o=AC.createOscillator(),g=AC.createGain();o.type=type;o.frequency.setValueAtTime(f,s);if(slide)o.frequency.exponentialRampToValueAtTime(Math.max(25,f+slide),s+d);g.gain.setValueAtTime(0,s);g.gain.linearRampToValueAtTime(v,s+.005);g.gain.exponentialRampToValueAtTime(.001,s+d);o.connect(g).connect(end(pan,to));o.start(s);o.stop(s+d+.03)}
function noise(d,v,f0,f1=f0,{at=0,pan=0,type="lowpass",q=.7,to=null}={}){if(!AC||muted)return;const s=(at||AC.currentTime),n=AC.createBufferSource(),f=AC.createBiquadFilter(),g=AC.createGain();n.buffer=nb;f.type=type;f.Q.value=q;f.frequency.setValueAtTime(f0,s);f.frequency.exponentialRampToValueAtTime(Math.max(40,f1),s+d);g.gain.setValueAtTime(v,s);g.gain.exponentialRampToValueAtTime(.001,s+d);n.connect(f).connect(g).connect(end(pan,to));n.start(s,Math.random()*.5);n.stop(s+d+.02)}
const seq=(a,d,type,v,gap)=>a.forEach((f,i)=>tone(f,d,type,v,0,{at:AC?AC.currentTime+i*gap:0}));
let lastHit=0;
export const sfx={
 pulse(){tone(1250,.09,"sawtooth",.07,-950);tone(420,.07,"square",.05,-260);noise(.05,.1,5200,1500)},
 scatter(){noise(.28,.5,2600,200);tone(180,.22,"sawtooth",.22,-130);tone(900,.1,"square",.06,-700)},
 rocket(){noise(.6,.32,900,3200);tone(120,.4,"sawtooth",.16,160)},
 empty(){tone(220,.06,"square",.05)},hot(){noise(.7,.16,6000,1200,{type:"highpass"});tone(500,.3,"square",.05,-300)},
 hit(crit){const n=AC?.currentTime||0;if(n-lastHit<.03)return;lastHit=n;crit?tone(2100,.09,"triangle",.16,500):tone(1100,.05,"triangle",.1,-250)},
 boom(k=1,pan=0){noise(.5+.35*k,.5*Math.min(1.4,k),1500,70,{pan});tone(130,.45,"sine",.4*Math.min(1.2,k),-95,{pan})},
 shot(pan){tone(700,.16,"square",.055,-480,{pan});noise(.08,.06,3000,800,{pan})},heavy(pan){tone(230,.3,"sawtooth",.12,-150,{pan});noise(.2,.16,1400,200,{pan})},
 warn(pan){tone(900,.13,"square",.035,500,{pan})},leap(pan){tone(300,.3,"sawtooth",.07,520,{pan})},claw(){noise(.14,.3,5200,1200,{type:"bandpass",q:1})},
 hurt(){noise(.22,.42,900,160);tone(150,.2,"square",.16,-80)},shield(){tone(700,.18,"triangle",.14,-380);noise(.12,.14,4200,1800,{type:"bandpass"})},down(){tone(420,.9,"sawtooth",.16,-370);noise(.7,.3,1800,90)},up(){seq([330,494,659,988],.16,"square",.08,.07)},
 dash(){noise(.26,.24,700,3600,{type:"bandpass",q:.9})},jump(){tone(260,.13,"sine",.1,200)},pad(){tone(240,.4,"triangle",.2,900)},land(){noise(.09,.14,500,120)},dodge(){tone(1500,.16,"sine",.1,900)},
 pick(){seq([880,1320],.09,"triangle",.13,.06)},ammo(){seq([500,750],.07,"square",.06,.06)},power(){seq([523,784,1046,1568],.13,"square",.08,.06)},swap(){noise(.07,.14,2400,700);tone(520,.05,"square",.04,240)},
 emp(){tone(70,1.1,"sawtooth",.3,700);noise(1,.42,300,6500)},spawn(pan){tone(180,.6,"sawtooth",.05,640,{pan})},
 beep(){tone(520,.16,"square",.09)},go(){tone(1040,.5,"square",.1);noise(.4,.18,900,4000)},combo(n){tone(500+n*110,.1,"square",.07,220);tone(750+n*160,.16,"triangle",.1,0,{at:AC?AC.currentTime+.06:0})},
 heart(){tone(62,.13,"sine",.5,-18);tone(56,.14,"sine",.36,-16,{at:AC?AC.currentTime+.17:0})},stomp(k=1){tone(75,.4,"sine",.55*k,-40);noise(.3,.3*k,400,60)},charge(){tone(140,1.1,"sawtooth",.1,1000)},laser(){tone(320,.2,"sawtooth",.07,-20);noise(.2,.07,3600,2400,{type:"bandpass"})},roar(){tone(95,1.4,"sawtooth",.32,-45);tone(143,1.2,"square",.12,-80);noise(1.3,.3,700,110)},alarm(){tone(620,.42,"square",.07,260)},
 win(){seq([523,659,784,1046,784,1046,1318],.22,"square",.09,.12)},lose(){seq([392,330,262,196],.34,"triangle",.17,.2)},click(){tone(660,.07,"triangle",.1)},no(){tone(190,.12,"square",.07)}};

/* ---------- music: drums, bass and a lead that join in as the fight gets hotter ----------
   heat 0 menu, 1 pause between waves, 2 fight, 3 boss or escape */
const BPM=[104,132,152,168],ROOT=[0,0,-4,-2],BASS=[0,0,12,0,0,7,0,12,0,0,12,0,3,0,5,7],LEAD=[[0,7,12,15,12,7,3,7],[0,3,7,12,15,12,10,7]],hz=n=>55*Math.pow(2,n/12);
let heat=-1,stepN=0,next=0,timer=null;
export function music(h){if(h===heat)return;const was=heat;heat=h;if(h<0){clearInterval(timer);timer=null;return}if(was<0||!timer){stepN=0;next=0;clearInterval(timer);timer=setInterval(tick,45)}}
function tick(){if(!AC||AC.state!=="running"||heat<0)return;const now=AC.currentTime;if(next<now)next=now+.04;
 while(next<now+.16){const i=stepN%16,bar=Math.floor(stepN/16),r=ROOT[bar%4],o={at:next,to:mus},d=60/BPM[heat]/4;
  if(!muted){
   if(heat>=2?(i%4===0||(heat===3&&i===14)):i%8===0){tone(150,.16,"sine",heat?.5:.26,-108,o)}
   if(heat>=1&&i%8===4){noise(.14,.24,3200,900,{...o,type:"bandpass"});tone(210,.09,"triangle",.14,-80,o)}
   if(heat>=1&&(i%2===0||heat>=2))noise(.03,i%4===2?.13:.06,9000,7000,{...o,type:"highpass"});
   if(heat>=1||i%4===0)tone(hz(BASS[i]+r),d*.95,"sawtooth",heat>=2?.13:.08,0,o);
   if(heat>=2&&(bar%4>1||heat===3)){const l=LEAD[bar&1][i>>1];if(i%2===0||heat===3)tone(hz(36+r+l+(i%2?12:0)),d*1.3,"square",.03,0,o)}
   if(i===0&&heat!==1)for(const n of [0,3,7])tone(hz(24+r+n),d*15,"sawtooth",.016,0,o)}
  next+=d;stepN++}}
