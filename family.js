/* Shared family profiles, activity log and time in app.
   Always kept in this browser (localStorage). When config.js has a Supabase URL and key,
   the family must sign in, and everything is also synced online so all devices share it. */
window.FAM={
 key:"family-v1",logKey:"kids-log-v1",usageKey:"kids-usage-v1",pinKey:"parent-pin-v1",
 colors:["#e0312b","#3b82f6","#2fae74","#f59e0b"],
 defaults:[{name:"G",age:12},{name:"P",age:9},{name:"A",age:6},{name:"D",age:3}],
 sb:null,uid:null,

 /* ---------- local storage ---------- */
 read(k){try{return JSON.parse(localStorage.getItem(k))}catch(e){return null}},
 write(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}},
 get(){const f=this.read(this.key);return f&&f.kids&&f.kids.length?f:{kids:this.defaults.map(k=>({...k}))}},
 set(f){this.write(this.key,f);this.pushKV("family",f)},
 setKid(i,name,age){const f=this.get();if(f.kids[i]){f.kids[i].name=name;f.kids[i].age=age;this.set(f)}},
 apply(kids){const f=this.get();kids.forEach((k,i)=>{if(f.kids[i]){k.name=f.kids[i].name;k.age=f.kids[i].age}})},
 logs(){return this.read(this.logKey)||[]},
 usage(){return this.read(this.usageKey)||{}},
 dayKey(d=new Date()){return `${d.getFullYear()}-${d.getMonth()+1}-${d.getDate()}`},
 isoDay(d=new Date()){return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`},

 addLog(e){const L=this.logs();L.push(e);if(L.length>5000)L.splice(0,L.length-5000);this.write(this.logKey,L);
  if(this.sb)this.sb.from("activity_log").insert({user_id:this.uid,t:new Date(e.t).toISOString(),kid:e.kid,game:e.game,act:e.act,lang:e.lang||null,ok:e.ok,ko:e.ko,n:e.n,sec:e.sec,stars:e.stars??null}).then(()=>{})},

 /* game state: pushed per child so two devices don't overwrite each other */
 _t:{},
 pushState(game,S){if(!this.sb)return;clearTimeout(this._t[game]);this._t[game]=setTimeout(()=>{
  const rows=S.kids.map((k,i)=>({key:`${game}:${i}`,data:k}));rows.push({key:`${game}:meta`,data:{lang:S.lang}});
  this.sb.from("kv").upsert(rows.map(r=>({...r,user_id:this.uid,updated_at:new Date().toISOString()})),{onConflict:"user_id,key"}).then(()=>{})},800)},
 pushKV(key,data){if(this.sb)this.sb.from("kv").upsert({user_id:this.uid,key,data,updated_at:new Date().toISOString()},{onConflict:"user_id,key"}).then(()=>{})},
 setPin(h){try{localStorage.setItem(this.pinKey,h)}catch(e){}this.pushKV("pin",{h})},

 /* time in app: counted every 10 s while the page is visible and the child touched it in the last 2 minutes */
 cur:null,lastAct:Date.now(),timer:null,
 track(kid,game){this.cur=(kid===null||kid===undefined||kid<0)?null:{kid,game};this.lastAct=Date.now();
  if(!this.timer){this.timer=setInterval(()=>this.tick(10),10000);
   ["pointerdown","keydown","touchstart"].forEach(e=>addEventListener(e,()=>{this.lastAct=Date.now()},{passive:true,capture:true}))}},
 tick(sec){if(!this.cur||document.hidden||Date.now()-this.lastAct>120000)return;
  const k=`${this.dayKey()}|${this.cur.kid}|${this.cur.game}`;const u=this.usage();u[k]=(u[k]||0)+sec;this.write(this.usageKey,u);
  if(this.sb)this.sb.rpc("add_usage",{p_day:this.isoDay(),p_kid:this.cur.kid,p_game:this.cur.game,p_sec:sec}).then(()=>{})},

 /* ---------- online ---------- */
 _ready:null,
 ready(){if(this._ready)return this._ready;return this._ready=(async()=>{
  const c=window.KC_CONFIG;if(!c||!c.url||!c.key||!window.supabase)return;
  this.sb=window.supabase.createClient(c.url,c.key,{auth:{persistSession:true,autoRefreshToken:true}});
  let s=(await this.sb.auth.getSession()).data.session;
  if(!s)s=await this.loginUI();
  this.uid=s.user.id;
  try{await this.pull()}catch(e){console.warn("sync failed",e)}
 })()},
 async pull(){
  const sb=this.sb;
  const kv=(await sb.from("kv").select("key,data")).data||[];
  const map=Object.fromEntries(kv.map(r=>[r.key,r.data]));
  if(map.family)this.write(this.key,map.family);
  if(map.pin?.h){try{localStorage.setItem(this.pinKey,map.pin.h)}catch(e){}}
  for(const [g,key] of [["math","dino-math-v1"],["de","pop-star-deutsch-v1"]]){
   const rows=[0,1,2,3].map(i=>map[`${g}:${i}`]);if(!rows.some(Boolean))continue;
   const S=this.read(key)||{kids:[]};S.lang=map[`${g}:meta`]?.lang||S.lang||"en";
   rows.forEach((k,i)=>{if(k)S.kids[i]=k});
   if(S.kids.length>=4&&S.kids.every(Boolean))this.write(key,S);
  }
  const since=new Date(Date.now()-180*864e5).toISOString();
  const logs=(await sb.from("activity_log").select("t,kid,game,act,lang,ok,ko,n,sec,stars").gte("t",since).order("t").limit(5000)).data;
  if(logs)this.write(this.logKey,logs.map(l=>({...l,t:new Date(l.t).getTime()})));
  const use=(await sb.from("usage").select("day,kid,game,sec").gte("day",since.slice(0,10))).data;
  if(use){const u={};use.forEach(r=>{const [y,m,d]=r.day.split("-").map(Number);u[`${y}-${m}-${d}|${r.kid}|${r.game}`]=r.sec});this.write(this.usageKey,u)}
 },
 async signOut(){try{await this.sb?.auth.signOut()}catch(e){}
  [this.key,this.logKey,this.usageKey,this.pinKey,"dino-math-v1","pop-star-deutsch-v1"].forEach(k=>{try{localStorage.removeItem(k)}catch(e){}});
  try{sessionStorage.clear()}catch(e){}location.href="index.html"},
 loginUI(){return new Promise(done=>{
  const st=document.createElement("style");st.textContent=`.kc-login{position:fixed;inset:0;z-index:9999;background:#16204a;display:grid;place-items:center;padding:20px;font:17px/1.45 "Baloo 2",system-ui,sans-serif}
  .kc-login form{background:#fff6e6;color:#1b1730;border-radius:24px;padding:24px;width:min(100%,380px);display:grid;gap:10px;box-shadow:0 8px 0 #0005}
  .kc-login h1{margin:0;font-size:30px;line-height:1.1}.kc-login p{margin:0;font-size:15px;color:#5b5466}
  .kc-login input{font:inherit;font-size:17px;padding:12px;border-radius:12px;border:2px solid #cfc6b5;background:#fff;color:#1b1730}
  .kc-login button{font:inherit;font-weight:800;font-size:19px;min-height:52px;border:0;border-radius:14px;background:#e0312b;color:#fff;cursor:pointer}
  .kc-login .alt{background:none;color:#16204a;font-size:15px;min-height:40px;text-decoration:underline}.kc-login .msg{min-height:22px;font-weight:700;color:#c2361b}`;
  document.head.appendChild(st);
  const w=document.createElement("div");w.className="kc-login";
  w.innerHTML=`<form><h1>Kids' Corner</h1><p id="kc-sub">Sign in with the family account. You only need to do this once on each device.</p>
   <label>Email<br><input id="kc-email" type="email" autocomplete="username" required style="width:100%"></label>
   <label>Password<br><input id="kc-pass" type="password" autocomplete="current-password" minlength="8" required style="width:100%"></label>
   <div class="msg" id="kc-msg"></div><button id="kc-go" type="submit">Sign in</button><button class="alt" type="button" id="kc-mode">First time? Create the family account</button></form>`;
  document.body.appendChild(w);let signup=false;const $=i=>w.querySelector("#"+i);
  $("kc-mode").onclick=()=>{signup=!signup;$("kc-go").textContent=signup?"Create account":"Sign in";$("kc-mode").textContent=signup?"I already have an account":"First time? Create the family account";$("kc-pass").autocomplete=signup?"new-password":"current-password";$("kc-msg").textContent=""};
  w.querySelector("form").onsubmit=async e=>{e.preventDefault();$("kc-msg").textContent="";$("kc-go").disabled=true;
   const email=$("kc-email").value.trim(),password=$("kc-pass").value;
   try{
    if(signup){const r=await this.sb.auth.signUp({email,password,options:{emailRedirectTo:location.origin+location.pathname}});
     if(r.error)throw r.error;if(r.data.session){w.remove();return done(r.data.session)}
     $("kc-msg").style.color="#1f7d52";$("kc-msg").textContent="Check your email and tap the link to confirm. Then sign in here.";signup=true;$("kc-mode").click()}
    else{const r=await this.sb.auth.signInWithPassword({email,password});if(r.error)throw r.error;w.remove();done(r.data.session)}
   }catch(err){$("kc-msg").style.color="";$("kc-msg").textContent=err.message||"Something went wrong. Try again."}
   $("kc-go").disabled=false};
 })}
};
