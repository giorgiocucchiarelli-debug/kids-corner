/* Shared family profiles, activity log and time in app.
   Always kept in this browser (localStorage). When config.js has a Supabase URL and key,
   the family must sign in, and everything is also synced online so all devices share it. */
window.FAM={
 key:"family-v1",logKey:"kids-log-v1",pinKey:"parent-pin-v1",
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
 /* ---------- which games each child sees, flights per day and bonus flights (Parents page → Games) ----------
    Saved in family.rewardLimit, because kid_pull already sends that field to the children's devices:
    {flights, kids:[{games:{id:true|false},flights,bonus}]}. Before this it was a plain number (flights for everyone).
    bonus = all bonus flights ever given; the ones used are counted in the child's own save (reward.bonusUsed). */
 GAMES:[{id:"math",name:"Dino Math",on:[0,1,2,3],page:/math\.html$/},{id:"de",name:"Pop Star Deutsch",on:[0,1,2,3],page:/deutsch\.html$/},
  {id:"news",name:"Daily News",on:[0],page:/news\.html$/},
  {id:"puzzle",name:"Pop Star Puzzle",on:[0],page:/puzzle\.html$/},{id:"sky",name:"Dino Sky Rescue",on:[1],page:/reward(3d)?\.html$/},
  {id:"race",name:"Turbo Racers",on:[0,1,2,3],page:/race\.html$/},{id:"bots",name:"Robot Storm",on:[0,1],page:/robots\.html$/},
  {id:"worm",name:"Wiggle Worms",on:[0,1,2,3],page:/worms\.html$/},{id:"foot",name:"Goal Stars",on:[1],page:/football\.html$/}],
 rulesKey:"kc-reward-limit",bonusKey:"kc-bonus-used-v1",
 rules(){let v=this.sb?null:this.read(this.rulesKey);if(v===null||v===undefined)v=this.get().rewardLimit;
  const num=(x,d)=>x!==null&&x!==undefined&&x!==""&&Number.isFinite(Number(x))?Math.max(0,Math.round(Number(x))):d;
  const o=v&&typeof v==="object"?v:{flights:v},all=num(o.flights,5);
  return {flights:all,kids:[0,1,2,3].map(i=>{const k=o.kids?.[i]||{};
   return {games:Object.fromEntries(this.GAMES.map(g=>[g.id,typeof k.games?.[g.id]==="boolean"?k.games[g.id]:g.on.includes(i)])),flights:num(k.flights,all),bonus:num(k.bonus,0)}})}},
 canSee(i,game){return this.rules().kids[i]?.games[game]!==false},
 /* true when saved (online, or on this device when the site has no server) */
 async saveRules(r){const put=()=>{const f=this.get();f.rewardLimit=r;this.write(this.key,f);this.write(this.rulesKey,r);return f},f=put();
  let res=null;
  try{if(this.sb)res=await this.sb.from("kv").upsert({user_id:this.uid,key:"family",data:f,updated_at:new Date().toISOString()},{onConflict:"user_id,key"});
   else if(this.client){if(!this.ptok())return false;res=await this.client.rpc("parent_save",{p_token:this.ptok(),p_key:"family",p_data:f})}}
  catch(e){return false}
  return !res?.error},
 /* a parent may change the rules while the child has the page open */
 async refreshRules(){if(this.guest||document.hidden)return;if(this.sb)return this.refreshFamily();
  const tk=this.tok(this.me());if(!tk)return;
  try{const r=await this.client.rpc("kid_pull",{p_token:tk});if(r.data&&"reward_limit" in r.data)this.write(this.rulesKey,r.data.reward_limit)}catch(e){}},
 watchRules(fn){let last=JSON.stringify(this.rules());const go=async()=>{await this.refreshRules();const s=JSON.stringify(this.rules());if(s!==last){last=s;fn()}};
  setInterval(go,20000);document.addEventListener("visibilitychange",()=>{if(!document.hidden)go()})},
 /* a game that is switched off for this child goes back to the home page */
 gameGuard(){const i=this.me(),g=this.GAMES.find(g=>g.page.test(location.pathname));if(i===null||!g||this.canSee(i,g.id))return false;location.replace("index.html");return true},
 bonusUsed(i){return Number((this.read(this.bonusKey)||{})[i])||0},
 logs(){return this.read(this.logKey)||[]},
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

 /* Keep the child selection alive on real input without counting open tabs. */
 track(kid){if(kid==null||kid<0||this.trackingInput)return;
  this.trackingInput=true;
  ["pointerdown","keydown","touchstart"].forEach(e=>addEventListener(e,event=>{if(event.isTrusted)this.touchMe()},{passive:true,capture:true}))},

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
 _kt:{},
 kidPush(game,S){if(!this.client)return;S.kids.forEach((k,i)=>{const tk=this.tok(i);if(!tk||!k)return;
  clearTimeout(this._kt[game+i]);this._kt[game+i]=setTimeout(()=>this.client.rpc("kid_save",{p_token:tk,p_game:game,p_data:k}).then(()=>{}),800)})},
 dropTok(i){const T=this.toks();delete T[i];this.write(this.tokKey,T)},
 /* bring this child's dinosaurs / dance moves from the server, or send this device's if it has more */
 async syncKid(i){const tk=this.tok(i);if(!tk)return;
  try{const r=await this.client.rpc("kid_pull",{p_token:tk});if(!r.data){if(!r.error)this.dropTok(i);return}
   if("reward_limit" in r.data)this.write(this.rulesKey,r.data.reward_limit);
   const score={math:k=>(k?.dinos?.length||0)*1000+(k?.stars||0),de:k=>(k?.moves?.length||0)*1000+(k?.rounds||0)};
   for(const [g,key] of [["math","dino-math-v1"],["de","pop-star-deutsch-v1"]]){const S=this.read(key);const srv=r.data[g];
    const mine=S?.kids?.[i];
    if(srv&&(!mine||score[g](srv)>score[g](mine))){if(S&&S.kids){S.kids[i]={...srv,name:mine?.name||srv.name,age:mine?.age||srv.age};this.write(key,S)}else{this._seed[g]=srv;this._seedKid=i}}
    else if(mine&&(!srv||score[g](mine)>score[g](srv)))await this.client.rpc("kid_save",{p_token:tk,p_game:g,p_data:mine})
    if(g==="math"&&srv)await this.mergeReward(i,key,srv,tk)}}catch(e){}
  this.sendLogs(i)},
 /* reward game (reward.html): tickets spent and eggs rescued only ever grow, so keep the larger of each */
 async mergeReward(i,key,srv,tk){const S=this.read(key),k=S?.kids?.[i];if(!k)return;
  const a=k.reward||{},b=srv.reward||{},m={...b,...a};let up=false,down=false;
  for(const f of ["spent","best","eggs","bonusUsed"]){const x=Number(a[f])||0,y=Number(b[f])||0;m[f]=Math.max(x,y);if(m[f]>x)down=true;if(m[f]>y)up=true}
  /* flights today: the later day wins, the same day keeps the larger count */
  const da=a.day||{},db=b.day||{},dd=String(da.d||"")>String(db.d||"")?da:String(db.d||"")>String(da.d||"")?db:{d:da.d||db.d,n:Math.max(Number(da.n)||0,Number(db.n)||0)};
  if(dd.d){m.day=dd;if(dd.d!==da.d||dd.n!==da.n)down=true;if(dd.d!==db.d||dd.n!==db.n)up=true}
  /* car race (race.html): coins only grow, best times and places only get better */
  if(a.race||b.race){const x=a.race||{},y=b.race||{},low=(p={},q={})=>{const o={...q};for(const i in p)o[i]=i in q?Math.min(p[i],q[i]):p[i];return o};
   const r={...y,...x,coins:Math.max(Number(x.coins)||0,Number(y.coins)||0),best:low(x.best,y.best),cup:low(x.cup,y.cup)},same=(p={})=>p.coins===r.coins&&["best","cup"].every(g=>Object.keys(r[g]).every(i=>p[g]?.[i]===r[g][i]));
   m.race=r;if(!same(a.race))down=true;if(!same(b.race))up=true}
  /* robot game (robots.html): bolts only grow, best scores only go up */
  if(a.bots||b.bots){const x=a.bots||{},y=b.bots||{},r={...y,...x,bolts:Math.max(Number(x.bolts)||0,Number(y.bolts)||0),best:{...y.best}};for(const i in x.best||{})r.best[i]=Math.max(Number(x.best[i])||0,Number(y.best?.[i])||0);
   const same=(p={})=>p.bolts===r.bolts&&Object.keys(r.best).every(i=>p.best?.[i]===r.best[i]);m.bots=r;if(!same(a.bots))down=true;if(!same(b.bots))up=true}
  /* worm game (worms.html): candies only grow, longest worms only get longer */
  if(a.worm||b.worm){const x=a.worm||{},y=b.worm||{},r={...y,...x,coins:Math.max(Number(x.coins)||0,Number(y.coins)||0),best:{...y.best}};for(const i in x.best||{})r.best[i]=Math.max(Number(x.best[i])||0,Number(y.best?.[i])||0);
   const same=(p={})=>p.coins===r.coins&&Object.keys(r.best).every(i=>p.best?.[i]===r.best[i]);m.worm=r;if(!same(a.worm))down=true;if(!same(b.worm))up=true}
  /* football game (football.html): coins, matches, goals, wins and cups only grow; a cup that is going on comes from the device with more matches */
  if(a.foot||b.foot){const x=a.foot||{},y=b.foot||{},n=v=>Number(v)||0,r={...y,...x};for(const f of ["coins","games","goals"])r[f]=Math.max(n(x[f]),n(y[f]));if(n(y.games)>n(x.games))r.cup=y.cup||null;
   for(const f of ["wins","cups"]){r[f]={...y[f]};for(const i in x[f]||{})r[f][i]=Math.max(n(x[f][i]),n(y[f]?.[i]))}
   const same=(p={})=>["coins","games","goals"].every(f=>n(p[f])===r[f])&&["wins","cups"].every(f=>Object.keys(r[f]).every(i=>p[f]?.[i]===r[f][i]));m.foot=r;if(!same(a.foot))down=true;if(!same(b.foot))up=true}
  if(!k.reward&&!srv.reward)return;
  if(down){k.reward=m;this.write(key,S)}
  if(up)await this.client.rpc("kid_save",{p_token:tk,p_game:"math",p_data:{...k,reward:m}})},
 /* rounds in progress on any device (the games keep them in each child's saved game) */
 liveKey:"kc-live-v1",
 keepLive(map){const L={};for(const [k,v] of Object.entries(map))if(/^(math|de):\d$/.test(k)&&v?.live)L[k]=v.live;this.write(this.liveKey,L);
  const B={};[0,1,2,3].forEach(i=>B[i]=Number(map[`math:${i}`]?.reward?.bonusUsed)||0);this.write(this.bonusKey,B)},
 lives(){const L=this.read(this.liveKey)||{};return Object.entries(L).map(([k,v])=>({...v,kid:+k.split(":")[1]})).filter(v=>Date.now()-v.at<4*60000)},
 /* Parents page on a device without the family account: the parent PIN is checked on the server */
 async parentLogin(pin){if(!this.client||this.sb)return null;const r=await this.client.rpc("parent_login",{p_pin:pin});if(r.error)return null;if(!r.data)return "no";if(r.data.error)return r.data.error;
  try{localStorage.setItem(this.ptokKey,r.data.token)}catch(e){}await this.parentPull();return true},
 async parentPull(){const tk=this.ptok();if(!tk||!this.client)return false;const r=await this.client.rpc("parent_pull",{p_token:tk});
  if(!r.data){if(!r.error)try{localStorage.removeItem(this.ptokKey)}catch(e){}return false}
  const map=r.data.kv||{};this.keepLive(map);if(map.family){this.write(this.key,map.family);this.write(this.rulesKey,map.family.rewardLimit??null)}if(map.pin?.h)try{localStorage.setItem(this.pinKey,map.pin.h)}catch(e){}
  const mine={};this.logs().forEach(l=>{if(!l.attempt_key&&l.items)mine[l.t+"|"+l.kid]=l.items});
  this.write(this.logKey,(r.data.logs||[]).map(l=>{const t=new Date(l.t).getTime(),x={...l,t};if(mine[t+"|"+l.kid])x.items=mine[t+"|"+l.kid];return x}));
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
 ready(){if(this._ready)return this._ready;this.watchVersion();return this._ready=this._start().then(()=>this.gameGuard()?new Promise(()=>{}):undefined)},
 async _start(){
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
   if(this.me()===null&&!onHome&&/(math|deutsch|news|scores|reward|puzzle|race|robots|worms|football)\.html$/.test(location.pathname)){location.replace("index.html");return new Promise(()=>{})}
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
 },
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
 },
 async signOut(){try{await this.sb?.auth.signOut()}catch(e){}
  [this.key,this.logKey,"kids-usage-v1",this.pinKey,this.meKey,this.rulesKey,this.bonusKey,"kc-attempt-journal-v1","kc-puzzle-v1","dino-math-v1","pop-star-deutsch-v1"].forEach(k=>{try{localStorage.removeItem(k)}catch(e){}});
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
