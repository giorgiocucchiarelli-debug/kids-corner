/* Shared activity catalog and attempt recorder for learning subjects.
   Start once, checkpoint the first response to each question, and finish once.
   Server writes are ordered by score progress, not request arrival time. */
(()=>{
 const F=window.FAM, key="kc-attempt-journal-v1", inflight=new Set();
 const auth=i=>{
  if(!F?.allowed(i))return null;
  if(F.sb)return {owner:F.owner||F.uid,token:null,scope:"account:"+F.owner};
  const token=F.tok(i);
  if(token){const T=F.toks(),k=T[i];if(!k.attemptScope){k.attemptScope=crypto.randomUUID();F.write(F.tokKey,T)}
   return {owner:null,token,scope:"pin:"+k.attemptScope}}
  return {owner:null,token:null,scope:"device"};
 };
 const records=()=>F?.read(key)||{};
 const rowOf=a=>({attempt_key:a.id,attempt_done:a.done,act:a.act,lang:a.lang,game:a.game,kid:a.kid,
   t:new Date(a.started).toISOString(),ok:a.ok,ko:a.ko,n:a.n,sec:a.sec});
 function write(a){
  const all=records();all[a.id]=a;
  const stale=Date.now()-30*864e5;
  for(const [id,r] of Object.entries(all))if(r.started<stale)delete all[id];
  // Keep score summaries locally; detailed answers need local storage only before sync.
  F?.write(key,all);
 }
 const body=(a,s)=>({p_owner:s.owner,p_kid:a.kid,p_token:s.token,p_attempt:a.id,p_game:a.game,
  p_act:a.act,p_lang:a.lang,p_started:a.started,p_ok:a.ok,p_ko:a.ko,p_n:a.n,p_sec:a.sec,p_done:a.done,p_stars:a.stars,p_items:a.items||[]});
 let accessToken=null;
 async function ready(){
  await F?.ready();
  flush();
  if(F?.sb){const {data}=await F.sb.auth.getSession();accessToken=data.session?.access_token||null;
   F.sb.auth.onAuthStateChange((_event,session)=>{accessToken=session?.access_token||null});}
 }
 function keepLastOnExit(){
  const config=window.KC_CONFIG;
  if(!config?.url||!config?.key||!F?.client)return;
  const candidates=Object.values(records()).reverse().filter(a=>a.pending).sort((a,b)=>b.started-a.started);
  for(const a of candidates){
   const s=auth(a.kid);
   if(!s||s.scope!==a.scope||(!s.owner&&!s.token)||(s.owner&&!accessToken))continue;
   const data=JSON.stringify(body(a,s));
   if(new TextEncoder().encode(data).length>50000)continue;
   const headers={apikey:config.key,"Content-Type":"application/json"};
   if(s.owner)headers.Authorization="Bearer "+accessToken;
   void fetch(config.url.replace(/\/$/,"")+"/rest/v1/rpc/kc_save_attempt",{method:"POST",headers,body:data,keepalive:true,credentials:"omit",referrerPolicy:"no-referrer"}).catch(()=>{});
   break;
  }
 }
 async function send(a){
  if(!a.pending)return;
  const s=auth(a.kid);
  if(!s||s.scope!==a.scope||!F.client||(!s.owner&&!s.token))return;
  const req=a.id+":"+a.ok+":"+a.ko+":"+a.done;
  if(inflight.has(req))return;
  inflight.add(req);
  try{
   const r=await F.client.rpc("kc_save_attempt",body(a,s));
   if(r.error)return;
   const all=records(),latest=all[a.id];
   if(latest&&latest.ok===a.ok&&latest.ko===a.ko&&latest.done===a.done){
    latest.pending=false;delete latest.items
    F.write(key,all);
   }
  }catch(e){}finally{inflight.delete(req)}
 }
 function flush(){Object.values(records()).forEach(a=>{if(a.pending)void send(a)})}
 function start(kid,game,act,lang,n,started=Date.now()){
  const s=auth(kid);
  const a={id:crypto.randomUUID(),scope:s?.scope,kid,game,act,lang:lang||null,n,started,ok:0,ko:0,sec:0,done:false,stars:null,items:[],pending:true};
  if(s){write(a);void send(a)}return a;
 }
 function record(a,ok,ko,items,{done=false,stars=null}={}){
  if(!a||a.done||!a.scope)return;
  const before=a.ok+a.ko;
  if(!done&&before===ok+ko)return;
  Object.assign(a,{ok,ko,items,done,stars,sec:Math.min(86400,Math.max(0,Math.round((Date.now()-a.started)/1000))),pending:true});
  const snapshot={...a,items:items.slice()};write(snapshot);void send(snapshot);
 }
 function local(kid,game,scope){
  const historical=(F?.sb?F.logs():[]).filter(a=>a.kid===kid&&a.game===game).map(a=>({...a,t:new Date(a.t).toISOString()}));
  return [...historical,...Object.values(records()).filter(a=>a.kid===kid&&a.game===game&&a.scope===scope).map(rowOf)];
 }
 function forActivity(rows,act,lang){
  const related=rows.filter(r=>r.act===act&&(!lang||r.lang===lang||(lang==="de"&&!r.lang)));
  related.sort((a,b)=>new Date(b.t)-new Date(a.t)||Number(b.attempt_done!==false)-Number(a.attempt_done!==false)||(b.ok+b.ko)-(a.ok+a.ko));
  return {last:related[0],finished:related.find(r=>r.attempt_done!==false)};
 }
 const words={
  de:{new:"Neu",seen:"Schon gespielt",done:"Abgeschlossen",partial:"Nicht beendet",play:"Spielen",replay:"Nochmal spielen",right:"richtig",answered:"bearbeitet",seenVideo:"Angesehen"},
  en:{new:"New",seen:"Already played",done:"Completed",partial:"Unfinished",play:"Play",replay:"Play again",right:"correct",answered:"answered",seenVideo:"Watched"}
 };
 const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
 let showing=null;
 function catalog(target,{kid,game,activities,lang="de",trackLang=null}){
  const s=auth(kid),ctx={};showing=ctx;
  const initial=local(kid,game,s?.scope),w=words[lang]||words.en;
  const draw=rows=>{
   if(showing!==ctx||!target.isConnected)return;
   const groups=[[],[]];
   for(const a of activities){
    const {last,finished}=forActivity(rows,a.id,trackLang);
    let state="";
    if(finished){state=finished.n===0?w.seenVideo:`✓ ${w.done} · ${finished.ok}/${finished.n} ${w.right}`;}
    else if(last){state=last.n===0||last.ok+last.ko===0?w.partial:`${w.partial} · ${last.ok}/${last.ok+last.ko} ${w.right} · ${last.ok+last.ko}/${last.n} ${w.answered}`;}
    groups[last?1:0].push(`<div class="kc-activity-tile"><div class="kc-activity-icon" aria-hidden="true">${esc(a.icon)}</div><strong>${esc(a.title)}</strong>${a.sub?`<small>${esc(a.sub)}</small>`:""}${state?`<small class="${finished?"kc-complete":""}">${esc(state)}</small>`:""}<button type="button" data-activity="${esc(a.id)}" aria-label="${esc((last?w.replay:w.play)+": "+a.title)}">${last?w.replay:w.play}</button></div>`);
   }
   target.innerHTML=groups.map((tiles,i)=>tiles.length?`<section><h2>${i?w.seen:w.new}</h2><div class="kc-activity-grid">${tiles.join("")}</div></section>`:"").join("");
  };
  draw(initial);
  if(s&&(s.owner||s.token)&&F.client){
   void F.client.rpc("kc_activity_progress",{p_owner:s.owner,p_kid:kid,p_token:s.token,p_game:game}).then(r=>{
    if(Array.isArray(r.data))draw([...r.data,...local(kid,game,s.scope)]);
   }).catch(()=>{});
  }
 }
 function activityLabel(game,act,lang,labels={}){
  const found=game==="de"&&/^(mj|cook|dino|soccer)-(\d+)$/.exec(act);
  if(found){const [,topic,i]=found,lib=(lang==="en"?window.STORIES_EN:window.STORIES)||{};
    return lib[topic]?.[Number(i)-1]?.t||((labels[topic]||topic)+" · Story "+i);}
  const names={watch:"Watch letters",sentences:"Build sentences",articles:"Articles",vocabulary:"Vocabulary",gaps:"Fill in the gaps",
   numbers:"Numbers and patterns","word-problems":"Word problems","missing-factor":"Missing factor","place-value":"Place value and rounding",
   order:"Order of operations","signed-multiplication":"Multiplying signed numbers","equations-advanced":"Equations with brackets"};
  return labels[act]||names[act]||(act?act.charAt(0).toUpperCase()+act.slice(1).replaceAll("-"," "):"—");
 }
 window.KCAttempts={start,record,catalog,flush,activityLabel};
 addEventListener("online",flush);
 addEventListener("pageshow",flush);
 addEventListener("pagehide",keepLastOnExit);
 // Start independently of the game so returning to the home page retries offline work.
 void ready().catch(()=>{});
 setInterval(flush,15000);
})();
