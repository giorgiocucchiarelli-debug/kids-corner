/* Shared family profiles, activity log and time in app.
   Always kept in this browser (localStorage). When config.js has a Supabase URL and key,
   the family must sign in, and everything is also synced online so all devices share it. */
window.FAM={
 key:"family-v1",logKey:"kids-log-v1",usageKey:"kids-usage-v1",pinKey:"parent-pin-v1",
 colors:["#e0312b","#3b82f6","#2fae74","#f59e0b"],
 defaults:[{name:"G",age:12},{name:"P",age:9},{name:"A",age:6},{name:"D",age:3}],
 sb:null,uid:null,owner:null,guest:null,_seed:{},
 /* tutor mode: a tutor's own login plays as one child only, saving to that family */
 allowed(i){if(this.guest)return i===this.guest.kid;const m=this.me();return m===null||i===m},
 /* the child who signed in on the home page (name + PIN); forgotten after 30 minutes without use */
 meKey:"kc-me",
 me(){const v=this.read(this.meKey);if(!v||typeof v.kid!=="number"||Date.now()-v.t>30*60000)return this.guest?this.guest.kid:null;return v.kid},
 /* fetch the latest names and PINs (a parent may have just changed them on another device) */
 async refreshFamily(){if(!this.sb||this.guest)return;try{const r=await this.sb.from("kv").select("data").eq("user_id",this.owner||this.uid).eq("key","family").maybeSingle();if(r.data?.data)this.write(this.key,r.data.data)}catch(e){}},
 setMe(i,local){this.write(this.meKey,{kid:i,t:Date.now(),local:local?1:0})},
 meLocal(){return !!this.read(this.meKey)?.local},
 touchMe(){const v=this.read(this.meKey);if(v&&Date.now()-v.t<=30*60000){v.t=Date.now();this.write(this.meKey,v)}},
 clearMe(){try{localStorage.removeItem(this.meKey)}catch(e){}},

 /* ---------- local storage ---------- */
 read(k){try{return JSON.parse(localStorage.getItem(k))}catch(e){return null}},
 write(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}},
 get(){const f=this.read(this.key);return f&&f.kids&&f.kids.length?f:{kids:this.defaults.map(k=>({...k}))}},
 set(f){this.write(this.key,f);this.pushKV("family",f)},
 setKid(i,name,age){const f=this.get();if(f.kids[i]){f.kids[i].name=name;f.kids[i].age=age;this.set(f)}},
 apply(kids){const f=this.get();kids.forEach((k,i)=>{if(f.kids[i]){k.name=f.kids[i].name;k.age=f.kids[i].age}});
  const gk=this.guest?this.guest.kid:this._seedKid;
  if(gk!==undefined&&gk!==null){const k=kids[gk];if(k){const seed=("moves" in k)?this._seed.de:("dinos" in k)?this._seed.math:null;
   if(seed&&!this._used?.has(seed)){(this._used=this._used||new Set()).add(seed);const nm=k.name,ag=k.age;Object.assign(k,seed);k.name=nm;k.age=ag}if(this.guest){k.name=this.guest.name;k.age=this.guest.age}}}},
 logs(){return this.read(this.logKey)||[]},
 usage(){return this.read(this.usageKey)||{}},
 dayKey(d=new Date()){return `${d.getFullYear()}-${d.getMonth()+1}-${d.getDate()}`},
 isoDay(d=new Date()){return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`},

 addLog(e){const L=this.logs();L.push(e);if(L.length>5000)L.splice(0,L.length-5000);
  /* keep the exercise details only for the latest 150 rounds on the device; all of them online */
  let c=0;for(let j=L.length-1;j>=0;j--)if(L[j].items&&++c>150)delete L[j].items;
  this.write(this.logKey,L);
  if(this.sb&&this.allowed(e.kid)){const row={user_id:this.owner||this.uid,t:new Date(e.t).toISOString(),kid:e.kid,game:e.game,act:e.act,lang:e.lang||null,ok:e.ok,ko:e.ko,n:e.n,sec:e.sec,stars:e.stars??null,items:e.items||null};
   this.sb.from("activity_log").insert(row).then(r=>{if(r.error&&/items/.test(r.error.message||"")){delete row.items;this.sb.from("activity_log").insert(row).then(()=>{})}})}
  else if(this.tok(e.kid))this.sendLogs(e.kid)},
 async details(l){if(l.items)return l.items;if(!l.id)return null;
  if(!this.sb&&this.ptok()&&this.client){const r=await this.client.rpc("parent_items",{p_token:this.ptok(),p_id:l.id});return r.data||null}
  if(!this.sb)return null;
  const r=await this.sb.from("activity_log").select("items").eq("id",l.id).maybeSingle();return r.data?.items||null},

 /* game state: pushed per child so two devices don't overwrite each other */
 _t:{},
 pushState(game,S){if(!this.sb){this.kidPush(game,S);return}clearTimeout(this._t[game]);this._t[game]=setTimeout(()=>{
  const rows=S.kids.map((k,i)=>({key:`${game}:${i}`,data:k})).filter((r,i)=>this.allowed(i));if(!this.guest)rows.push({key:`${game}:meta`,data:{lang:S.lang}});
  this.sb.from("kv").upsert(rows.map(r=>({...r,user_id:this.owner||this.uid,updated_at:new Date().toISOString()})),{onConflict:"user_id,key"}).then(()=>{})},800)},
 pushKV(key,data){if(!this.sb&&this.ptok()&&this.client&&(key=="family"||key=="pin")){this.client.rpc("parent_save",{p_token:this.ptok(),p_key:key,p_data:data}).then(()=>{});return}
  if(this.sb&&!this.guest)this.sb.from("kv").upsert({user_id:this.uid,key,data,updated_at:new Date().toISOString()},{onConflict:"user_id,key"}).then(()=>{})},
 setPin(h){try{localStorage.setItem(this.pinKey,h)}catch(e){}this.pushKV("pin",{h})},

 /* time in app: counted every 10 s while the page is visible and the child touched it in the last 2 minutes */
 cur:null,lastAct:Date.now(),timer:null,
 track(kid,game){this.cur=(kid===null||kid===undefined||kid<0)?null:{kid,game};this.lastAct=Date.now();
  if(!this.timer){this.timer=setInterval(()=>this.tick(10),10000);
   ["pointerdown","keydown","touchstart"].forEach(e=>addEventListener(e,()=>{this.lastAct=Date.now();this.touchMe()},{passive:true,capture:true}))}},
 tick(sec){if(!this.cur||document.hidden||Date.now()-this.lastAct>120000)return;
  const k=`${this.dayKey()}|${this.cur.kid}|${this.cur.game}`;const u=this.usage();u[k]=(u[k]||0)+sec;this.write(this.usageKey,u);
  if(this.sb&&this.guest)this.sb.rpc("add_usage_for",{p_owner:this.owner,p_day:this.isoDay(),p_kid:this.cur.kid,p_game:this.cur.game,p_sec:sec}).then(()=>{});
  else if(this.sb)this.sb.rpc("add_usage",{p_day:this.isoDay(),p_kid:this.cur.kid,p_game:this.cur.game,p_sec:sec}).then(()=>{});
  else if(this.tok(this.cur.kid))this.sendUsage(this.cur.kid)},

 /* ---------- no family account on this device: the child's name + PIN (checked on the server) ---------- */
 tokKey:"kc-kidtok-v1",sentKey:"kc-sent-v1",ptokKey:"kc-ptok-v1",
 toks(){return this.read(this.tokKey)||{}},
 tok(i){return this.client&&!this.sb?this.toks()[i]?.token:null},
 ptok(){try{return localStorage.getItem(this.ptokKey)}catch(e){return null}},
 async kidLogin(name,pin){if(!this.client||this.sb)return null;
  /* returns the child's number, "no" (name/PIN not right), "wait" (too many tries) or null (offline / not set up) */
  const r=await this.client.rpc("kid_login",{p_name:name,p_pin:pin||""});if(r.error)return null;if(!r.data)return "no";if(r.data.error)return r.data.error;
  const d=r.data,T=this.toks();T[d.kid]={token:d.token,name:d.name,age:d.age};this.write(this.tokKey,T);
  const f=this.get();if(f.kids[d.kid]){f.kids[d.kid].name=d.name;if(d.age)f.kids[d.kid].age=d.age;this.write(this.key,f)}
  await this.syncKid(d.kid);return d.kid},
 _sending:{},
 /* send every round of this child that the server hasn't got yet (also rounds played before this version) */
 async sendLogs(i){const tk=this.tok(i);if(!tk||this._sending["l"+i])return;this._sending["l"+i]=1;
  try{const sent=this.read(this.sentKey)||{};const done=new Set(sent["l"+i]||[]);
   const L=this.logs().filter(l=>l.kid===i&&!done.has(l.t));
   for(let a=0;a<L.length;a+=100){const part=L.slice(a,a+100);
    const r=await this.client.rpc("kid_add_logs",{p_token:tk,p_rows:part.map(l=>({t:l.t,game:l.game,act:l.act,lang:l.lang||null,ok:l.ok,ko:l.ko,n:l.n,sec:l.sec,stars:l.stars??null,items:l.items||null}))});
    if(r.error){if(/bad token/.test(r.error.message||""))this.dropTok(i);break}
    part.forEach(l=>done.add(l.t));sent["l"+i]=[...done].slice(-6000);this.write(this.sentKey,sent)}}
  finally{this._sending["l"+i]=0}},
 /* time in the app: send what this device counted and the server hasn't got yet */
 async sendUsage(i){const tk=this.tok(i);if(!tk||this._sending["u"+i])return;this._sending["u"+i]=1;
  try{const sent=this.read(this.sentKey)||{};const su=sent["u"+i]||{};const U=this.usage();
   for(const [k,v] of Object.entries(U)){const [d,ki,g]=k.split("|");if(+ki!==i)continue;const delta=v-(su[d+"|"+g]||0);if(delta<=0)continue;
    const [y,m,dd]=d.split("-").map(Number);const day=`${y}-${String(m).padStart(2,"0")}-${String(dd).padStart(2,"0")}`;
    const r=await this.client.rpc("kid_add_usage",{p_token:tk,p_day:day,p_game:g,p_sec:delta});
    if(r.error){if(/bad token/.test(r.error.message||""))this.dropTok(i);break}
    su[d+"|"+g]=v;sent["u"+i]=su;this.write(this.sentKey,sent)}}
  finally{this._sending["u"+i]=0}},
 _kt:{},
 kidPush(game,S){if(!this.client)return;S.kids.forEach((k,i)=>{const tk=this.tok(i);if(!tk||!k)return;
  clearTimeout(this._kt[game+i]);this._kt[game+i]=setTimeout(()=>this.client.rpc("kid_save",{p_token:tk,p_game:game,p_data:k}).then(()=>{}),800)})},
 dropTok(i){const T=this.toks();delete T[i];this.write(this.tokKey,T)},
 /* bring this child's dinosaurs / dance moves from the server, or send this device's if it has more */
 async syncKid(i){const tk=this.tok(i);if(!tk)return;
  try{const r=await this.client.rpc("kid_pull",{p_token:tk});if(!r.data){if(!r.error)this.dropTok(i);return}
   const score={math:k=>(k?.dinos?.length||0)*1000+(k?.stars||0),de:k=>(k?.moves?.length||0)*1000+(k?.rounds||0)};
   for(const [g,key] of [["math","dino-math-v1"],["de","pop-star-deutsch-v1"]]){const S=this.read(key);const srv=r.data[g];
    const mine=S?.kids?.[i];
    if(srv&&(!mine||score[g](srv)>score[g](mine))){if(S&&S.kids){S.kids[i]={...srv,name:mine?.name||srv.name,age:mine?.age||srv.age};this.write(key,S)}else{this._seed[g]=srv;this._seedKid=i}}
    else if(mine&&(!srv||score[g](mine)>score[g](srv)))await this.client.rpc("kid_save",{p_token:tk,p_game:g,p_data:mine})}}catch(e){}
  this.sendLogs(i);this.sendUsage(i)},
 /* rounds in progress on any device (the games keep them in each child's saved game) */
 liveKey:"kc-live-v1",
 keepLive(map){const L={};for(const [k,v] of Object.entries(map))if(/^(math|de):\d$/.test(k)&&v?.live)L[k]=v.live;this.write(this.liveKey,L)},
 lives(){const L=this.read(this.liveKey)||{};return Object.entries(L).map(([k,v])=>({...v,kid:+k.split(":")[1]})).filter(v=>Date.now()-v.at<4*60000)},
 /* Parents page on a device without the family account: the parent PIN is checked on the server */
 async parentLogin(pin){if(!this.client||this.sb)return null;const r=await this.client.rpc("parent_login",{p_pin:pin});if(r.error)return null;if(!r.data)return "no";if(r.data.error)return r.data.error;
  try{localStorage.setItem(this.ptokKey,r.data.token)}catch(e){}await this.parentPull();return true},
 async parentPull(){const tk=this.ptok();if(!tk||!this.client)return false;const r=await this.client.rpc("parent_pull",{p_token:tk});
  if(!r.data){if(!r.error)try{localStorage.removeItem(this.ptokKey)}catch(e){}return false}
  const map=r.data.kv||{};this.keepLive(map);if(map.family)this.write(this.key,map.family);if(map.pin?.h)try{localStorage.setItem(this.pinKey,map.pin.h)}catch(e){}
  const mine={};this.logs().forEach(l=>{if(!l.attempt_key&&l.items)mine[l.t+"|"+l.kid]=l.items});
  this.write(this.logKey,(r.data.logs||[]).map(l=>{const t=new Date(l.t).getTime(),x={...l,t};if(mine[t+"|"+l.kid])x.items=mine[t+"|"+l.kid];return x}));
  const u={};(r.data.usage||[]).forEach(x=>{const [y,m,d]=x.day.split("-").map(Number);u[`${y}-${m}-${d}|${x.kid}|${x.game}`]=x.sec});this.write(this.usageKey,u);
  for(const [g,key] of [["math","dino-math-v1"],["de","pop-star-deutsch-v1"]]){const S=this.read(key);if(!S?.kids)continue;[0,1,2,3].forEach(i=>{if(map[`${g}:${i}`])S.kids[i]=map[`${g}:${i}`]});this.write(key,S)}
  return true},

 /* ---------- optional PIN per child ---------- */
 async hashPin(i,p){const s="kids-corner:kid"+i+":"+p;try{const b=await crypto.subtle.digest("SHA-256",new TextEncoder().encode(s));return [...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,"0")).join("")}catch(e){let h=0;for(const c of s)h=(h*31+c.charCodeAt(0))|0;return "x"+h}},
 async setKidPin(i,pin){const f=this.get();if(!f.kids[i])return;if(pin)f.kids[i].pin=await this.hashPin(i,pin);else delete f.kids[i].pin;this.set(f)},
 kidGate(i){const k=this.get().kids[i];if(!k||!k.pin||(this.me()===i&&!this.guest))return Promise.resolve(true);
  return new Promise(done=>{
   if(!document.getElementById("kc-pin-st")){const st=document.createElement("style");st.id="kc-pin-st";st.textContent=`.kc-pin{position:fixed;inset:0;z-index:9998;background:#000a;display:grid;place-items:center;padding:16px;font:18px/1.4 "Baloo 2",system-ui,sans-serif}
   .kc-pin>div{background:#fff6e6;color:#1b1730;border-radius:26px;padding:20px;width:min(100%,330px);text-align:center;box-shadow:0 8px 0 #0005}
   .kc-pin .ini{width:72px;height:72px;border-radius:50%;margin:0 auto 6px;display:grid;place-items:center;color:#fff;font-size:40px;font-weight:800}
   .kc-pin .dots{display:flex;gap:12px;justify-content:center;margin:10px 0}.kc-pin .dots i{width:18px;height:18px;border-radius:50%;border:3px solid #1b1730}.kc-pin .dots i.f{background:#1b1730}
   .kc-pin .pad{display:grid;grid-template-columns:repeat(3,1fr);gap:10px}.kc-pin button{font:inherit;font-weight:800;font-size:26px;min-height:62px;border:0;border-radius:16px;background:#fff;color:#1b1730;box-shadow:0 4px 0 #0002;cursor:pointer}
   .kc-pin .x{background:none;box-shadow:none;font-size:17px;min-height:44px;text-decoration:underline;margin-top:8px}.kc-pin .m{min-height:26px;color:#c2361b;font-weight:800}
   .kc-pin.shake>div{animation:kcsh .3s}@keyframes kcsh{25%{transform:translateX(-10px)}75%{transform:translateX(10px)}}`;document.head.appendChild(st)}
   const w=document.createElement("div");w.className="kc-pin";let e="";
   const ini=String(k.name||"?")[0].toUpperCase();
   w.innerHTML=`<div role="dialog" aria-label="PIN"><div class="ini" style="background:${this.colors[i%4]}">${ini.replace(/[<>&"]/g,"")}</div><b>PIN</b><div class="dots"><i></i><i></i><i></i><i></i></div><div class="m"></div>
    <div class="pad">${["1","2","3","4","5","6","7","8","9","","0","⌫"].map(x=>x?`<button type="button" data-p="${x}">${x}</button>`:"<span></span>").join("")}</div><button type="button" class="x">✕</button></div>`;
   document.body.appendChild(w);
   const dots=()=>w.querySelectorAll(".dots i").forEach((d,j)=>d.classList.toggle("f",j<e.length));
   const close=r=>{w.remove();removeEventListener("keydown",kd,true);done(r)};
   const press=async x=>{w.querySelector(".m").textContent="";if(x=="⌫"){e=e.slice(0,-1);return dots()}if(e.length>=4)return;e+=x;dots();if(e.length<4)return;
    if(await this.hashPin(i,e)===k.pin)return close(true);
    w.classList.add("shake");w.querySelector(".m").textContent="✗";setTimeout(()=>{w.classList.remove("shake");e="";dots()},350)};
   const kd=ev=>{if(/^[0-9]$/.test(ev.key)){ev.stopPropagation();press(ev.key)}else if(ev.key=="Backspace"){ev.stopPropagation();press("⌫")}else if(ev.key=="Escape")close(false)};
   addEventListener("keydown",kd,true);
   w.addEventListener("click",ev=>{ev.stopPropagation();const b=ev.target.closest("button");if(!b)return;if(b.classList.contains("x"))return close(false);press(b.dataset.p)});
  })},

 /* ---------- always run the newest version: check every 2 minutes, reload when nobody is mid-round ---------- */
 ver:null,
 watchVersion(){const chk=async()=>{try{const r=await fetch("version.txt?"+Date.now(),{cache:"no-store"});const v=(await r.text()).trim();
   if(!this.ver)this.ver=v;else if(v&&v!==this.ver){this._newVer=true;this.maybeReload()}}catch(e){}};
  chk();setInterval(chk,120000);document.addEventListener("visibilitychange",()=>{if(!document.hidden)chk()});
  document.addEventListener("click",()=>setTimeout(()=>this.maybeReload(),50),true)},
 maybeReload(){if(!this._newVer)return;const play=document.getElementById("s-play");
  if(play&&!play.classList.contains("hidden"))return; /* never interrupt a round */
  location.reload()},

 /* ---------- online ---------- */
 _ready:null,
 ready(){if(this._ready)return this._ready;this.watchVersion();return this._ready=(async()=>{
  const c=window.KC_CONFIG;if(!c||!c.url||!c.key||!window.supabase)return;
  this.client=window.supabase.createClient(c.url,c.key,{auth:{persistSession:true,autoRefreshToken:true}});
  /* the kids never see a sign-in: without the family account the site simply works on this device.
     A parent can connect the device once from the Parents page to sync everything online. */
  let s=null;try{s=(await this.client.auth.getSession()).data.session}catch(e){}
  if(!s){const m=this.me();const ks=Object.keys(this.toks()).map(Number);
   /* a child who got in before the server check existed signs in once more, so the rounds can be sent */
   const onHome=/(^|\/)(index\.html)?$/.test(location.pathname);
   if(m!==null&&!ks.includes(m)&&!this.meLocal())this.clearMe();
   /* games are played only after the child signed in on the home page (so the scores reach the parents) */
   if(this.me()===null&&!onHome&&/(math|deutsch|scores)\.html$/.test(location.pathname)){location.replace("index.html");return new Promise(()=>{})}
   if(m!==null&&ks.includes(m))await this.syncKid(m);ks.filter(i=>i!==m).forEach(i=>this.syncKid(i));
   if(this.ptok())await this.parentPull();return}
  this.sb=this.client;
  this.uid=s.user.id;
  this.owner=this.uid;
  /* a tutor's own account has no family data: it plays as the one child it was given */
  try{const email=(s.user.email||"").toLowerCase();
   const g=(await this.sb.from("viewers").select("owner,kid,kid_name,kid_age").eq("email",email).neq("owner",this.uid).limit(1)).data;
   if(g&&g.length){const own=(await this.sb.from("kv").select("key").eq("user_id",this.uid).limit(1)).data;
    if(!own||!own.length){const d=this.defaults[g[0].kid]||{name:"?",age:12};
     this.guest={kid:g[0].kid,name:g[0].kid_name||d.name,age:g[0].kid_age||d.age};this.owner=g[0].owner}}}catch(e){}
  try{await this.pull()}catch(e){console.warn("sync failed",e)}
 })()},
 async pull(){
  const sb=this.sb;
  const kv=(await sb.from("kv").select("key,data").eq("user_id",this.owner)).data||[];
  const map=Object.fromEntries(kv.map(r=>[r.key,r.data]));this.keepLive(map);
  if(this.guest){const gk=this.guest.kid,f={kids:this.defaults.map(k=>({...k}))};f.kids[gk]={name:this.guest.name,age:this.guest.age};this.write(this.key,f);
   this._seed={math:map[`math:${gk}`]||null,de:map[`de:${gk}`]||null};
   try{localStorage.removeItem(this.pinKey)}catch(e){}}
  else{
  if(map.family)this.write(this.key,map.family);
  if(map.pin?.h){try{localStorage.setItem(this.pinKey,map.pin.h)}catch(e){}}
  for(const [g,key] of [["math","dino-math-v1"],["de","pop-star-deutsch-v1"]]){
   const rows=[0,1,2,3].map(i=>map[`${g}:${i}`]);if(!rows.some(Boolean))continue;
   const S=this.read(key)||{kids:[]};S.lang=map[`${g}:meta`]?.lang||S.lang||"en";
   rows.forEach((k,i)=>{if(k)S.kids[i]=k});
   if(S.kids.length>=4&&S.kids.every(Boolean))this.write(key,S);
  }}
  const since=new Date(Date.now()-180*864e5).toISOString();
  const logs=(await sb.from("activity_log").select("id,t,kid,game,act,lang,ok,ko,n,sec,stars,attempt_key,attempt_done").eq("user_id",this.owner).gte("t",since).order("t").limit(5000)).data;
  if(logs){const mine={};this.logs().forEach(l=>{if(!l.attempt_key&&l.items)mine[l.t+"|"+l.kid]=l.items});
   this.write(this.logKey,logs.map(l=>{const t=new Date(l.t).getTime(),x={...l,t};if(mine[t+"|"+l.kid])x.items=mine[t+"|"+l.kid];return x}))}
  const use=(await sb.from("usage").select("day,kid,game,sec").eq("user_id",this.owner).gte("day",since.slice(0,10))).data;
  if(use){const u={};use.forEach(r=>{const [y,m,d]=r.day.split("-").map(Number);u[`${y}-${m}-${d}|${r.kid}|${r.game}`]=r.sec});this.write(this.usageKey,u)}
 },
 async signOut(){try{await this.sb?.auth.signOut()}catch(e){}
  [this.key,this.logKey,this.usageKey,this.pinKey,this.meKey,"kc-attempt-journal-v1","dino-math-v1","pop-star-deutsch-v1"].forEach(k=>{try{localStorage.removeItem(k)}catch(e){}});
  try{sessionStorage.clear()}catch(e){}location.href="index.html"},
 /* Parents page: connect this device to the family account (online sync) */
 async connect(){if(!this.client)return;if(await this.loginUI({cancel:true}))location.reload()},
 loginUI(o={}){const tx={title:"Kids' Corner",sub:"Sign in with the family account. You only need to do this once on each device.",mode:"First time? Create the family account",...o};return new Promise(done=>{
  const st=document.createElement("style");st.textContent=`.kc-login{position:fixed;inset:0;z-index:9999;background:#16204a;display:grid;place-items:center;padding:20px;font:17px/1.45 "Baloo 2",system-ui,sans-serif}
  .kc-login form{background:#fff6e6;color:#1b1730;border-radius:24px;padding:24px;width:min(100%,380px);display:grid;gap:10px;box-shadow:0 8px 0 #0005}
  .kc-login h1{margin:0;font-size:30px;line-height:1.1}.kc-login p{margin:0;font-size:15px;color:#5b5466}
  .kc-login input{font:inherit;font-size:17px;padding:12px;border-radius:12px;border:2px solid #cfc6b5;background:#fff;color:#1b1730}
  .kc-login button{font:inherit;font-weight:800;font-size:19px;min-height:52px;border:0;border-radius:14px;background:#e0312b;color:#fff;cursor:pointer}
  .kc-login .alt{background:none;color:#16204a;font-size:15px;min-height:40px;text-decoration:underline}.kc-login .msg{min-height:22px;font-weight:700;color:#c2361b}`;
  document.head.appendChild(st);
  const w=document.createElement("div");w.className="kc-login";
  w.innerHTML=`<form><h1>${tx.title}</h1><p id="kc-sub">${tx.sub}</p>
   <label>Email<br><input id="kc-email" type="email" autocomplete="username" required style="width:100%"></label>
   <label>Password<br><input id="kc-pass" type="password" autocomplete="current-password" minlength="8" required style="width:100%"></label>
   <div class="msg" id="kc-msg"></div><button id="kc-go" type="submit">Sign in</button>${tx.existingOnly?"":`<button class="alt" type="button" id="kc-mode">${tx.mode}</button>`}${tx.cancel?'<button class="alt" type="button" id="kc-x">Cancel</button>':""}</form>`;
  document.body.appendChild(w);let signup=false;const $=i=>w.querySelector("#"+i);
  if(tx.cancel)$("kc-x").onclick=()=>{w.remove();done(null)};
  if($("kc-mode"))$("kc-mode").onclick=()=>{signup=!signup;$("kc-go").textContent=signup?"Create account":"Sign in";$("kc-mode").textContent=signup?"I already have an account":tx.mode;$("kc-pass").autocomplete=signup?"new-password":"current-password";$("kc-msg").textContent=""};
  w.querySelector("form").onsubmit=async e=>{e.preventDefault();$("kc-msg").textContent="";$("kc-go").disabled=true;
   const email=$("kc-email").value.trim(),password=$("kc-pass").value;
   try{
    if(signup){const r=await this.client.auth.signUp({email,password,options:{emailRedirectTo:location.origin+location.pathname}});
     if(r.error)throw r.error;if(r.data.session){w.remove();return done(r.data.session)}
     $("kc-msg").style.color="#1f7d52";$("kc-msg").textContent="Check your email and tap the link to confirm. Then sign in here.";signup=true;$("kc-mode").click()}
    else{const r=await this.client.auth.signInWithPassword({email,password});if(r.error)throw r.error;w.remove();done(r.data.session)}
   }catch(err){$("kc-msg").style.color="";$("kc-msg").textContent=err.message||"Something went wrong. Try again."}
   $("kc-go").disabled=false};
 })}
};
