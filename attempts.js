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
 const idleMs=120000;
 let clock=null;
 const foreground=()=>!document.hidden&&document.hasFocus();
 function sampleClock(){
  if(!clock)return;
  const now=performance.now();
  if(clock.running)clock.elapsed+=Math.max(0,Math.min(now,clock.input+idleMs)-clock.at);
  clock.at=now;
 }
 function clockInput(event){
  if(!event.isTrusted||!clock||!foreground())return;
  sampleClock();
  clock.input=clock.at;clock.running=true;
 }
 function clockVisibility(){
  if(!clock)return;
  sampleClock();
  clock.running=foreground();
 }
 function stop(a){
  if(clock?.id===a?.id)clock=null;
 }
 function practiceSeconds(row){
  if(row.attempt_done===false&&row.game!=="puzzle"&&!(Number(row.ok)+Number(row.ko)>0))return 0;
  const sec=Number(row.sec);
  return Number.isFinite(sec)&&sec>0?sec:0;
 }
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
   if(latest&&latest.ok===a.ok&&latest.ko===a.ko&&latest.done===a.done&&latest.sec===a.sec){
    latest.pending=false;delete latest.items
    F.write(key,all);
   }
  }catch(e){}finally{inflight.delete(req)}
 }
 function flush(){Object.values(records()).forEach(a=>{if(a.pending)void send(a)})}
 function start(kid,game,act,lang,n,started=Date.now()){
  const s=auth(kid);
  const a={id:crypto.randomUUID(),scope:s?.scope,kid,game,act,lang:lang||null,n,started,ok:0,ko:0,sec:0,done:false,stars:null,items:[],pending:true};
  const now=performance.now();
  clock={id:a.id,at:now,input:now,elapsed:0,running:foreground()};
  if(s){write(a);void send(a)}return a;
 }
 function record(a,ok,ko,items,{done=false,stars=null}={}){
  if(!a||a.done||!a.scope)return;
  const before=a.ok+a.ko;
  if(!done&&before===ok+ko)return;
  if(clock?.id===a.id)sampleClock();
  const sec=clock?.id===a.id?Math.min(86400,Math.round(clock.elapsed/1000)):a.sec;
  Object.assign(a,{ok,ko,items,done,stars,sec,pending:true});
  if(done)stop(a);
  const snapshot={...a,items:items.slice()};write(snapshot);void send(snapshot);
 }
 /* carry on with an unfinished round after the page was closed (long puzzles): same record, time keeps adding up */
 function resume(a,kid){
  const s=auth(kid);
  if(!a||a.done||a.kid!==kid||!s||s.scope!==a.scope||a.started<Date.now()-170*864e5)return null;
  const b={...a,items:[]},now=performance.now();
  clock={id:b.id,at:now,input:now,elapsed:(b.sec||0)*1000,running:foreground()};
  return b;
 }
 /* save the time so far of a round that has no answers to count */
 function tick(a,items=[]){
  if(!a||a.done||!a.scope||clock?.id!==a.id)return;
  sampleClock();
  const sec=Math.min(86400,Math.round(clock.elapsed/1000));
  if(sec===a.sec)return;
  Object.assign(a,{sec,items,pending:true});
  const snapshot={...a,items:items.slice()};write(snapshot);void send(snapshot);
 }
 /* this child's rounds of one game, from this device and the server */
 async function progress(kid,game){
  const s=auth(kid),mine=local(kid,game,s?.scope);
  if(!s||!(s.owner||s.token)||!F.client)return mine;
  try{const r=await F.client.rpc("kc_activity_progress",{p_owner:s.owner,p_kid:kid,p_token:s.token,p_game:game});
   return Array.isArray(r.data)?[...r.data,...mine]:mine}catch(e){return mine}
 }
 function local(kid,game,scope){
  const historical=(F?.sb?F.logs():[]).filter(a=>a.kid===kid&&a.game===game).map(a=>({...a,t:new Date(a.t).toISOString()}));
  return [...historical,...Object.values(records()).filter(a=>a.kid===kid&&a.game===game&&a.scope===scope).map(rowOf)];
 }
 function forActivity(rows,activity,lang){
  const inLang=r=>!lang||r.lang===lang||(lang==="de"&&!r.lang);
  const key=s=>String(s||"").normalize("NFC").trim().toLowerCase();
  const related=rows.filter(r=>!r.legacy_title&&r.act===activity.id&&inLang(r));
  const legacy=activity.historyTitle&&rows.filter(r=>r.act===activity.topic&&inLang(r)&&key(r.legacy_title)===key(activity.historyTitle))
   .sort((a,b)=>new Date(b.t)-new Date(a.t))[0];
  related.sort((a,b)=>new Date(b.t)-new Date(a.t)||Number(b.attempt_done!==false)-Number(a.attempt_done!==false)||(b.ok+b.ko)-(a.ok+a.ko));
  return {last:related[0]||legacy,finished:related.find(r=>r.attempt_done!==false),legacy};
 }
 const illustration=(shapes)=>`<svg viewBox="0 0 112 78" width="112" height="78" focusable="false" aria-hidden="true"><ellipse cx="56" cy="69" rx="36" ry="5" fill="#241749" opacity=".15"/>${shapes}</svg>`;
 const art={
  mic:illustration('<g transform="rotate(35 55 42)"><rect x="49" y="27" width="13" height="41" rx="6" fill="#3b2057"/><path d="M49 41h13v8H49z" fill="#b891e9"/><ellipse cx="56" cy="27" rx="15" ry="18" fill="#ece7fa" stroke="#3b2057" stroke-width="3"/><path d="M43 23h26M42 30h28M50 13l1 28m10-28-1 28" stroke="#a17ed5" stroke-width="2"/></g><path d="M18 18l4 5 6 1-5 4 1 6-6-3-5 3 1-6-5-4 6-1zm71 9 3 4 5 1-4 3 1 5-5-3-4 3 1-5-4-3 5-1z" fill="#ffbf43"/>'),
  moon:illustration('<path d="M72 13a24 24 0 1 0 24 33A23 23 0 0 1 72 13" fill="#ffca55"/><path d="M27 42h22l9 13 18 4 5 8H28c-5 0-8-3-8-8z" fill="#291d4e"/><path d="M19 62h57l5 5H28c-4 0-8-2-9-5" fill="#fff"/><path d="M50 49l7 2m-10 4 10 2" stroke="#fff" stroke-width="2"/>'),
  thrill:illustration('<path d="M48 11l-8 6-18 14 12 17 11-7-3 24h38l-4-24 10 7 11-17-18-14-8-6-10 13z" fill="#e84358" stroke="#741f44" stroke-width="3"/><path d="M47 13l13 14 13-14m-13 14v36M30 28l9 11m47-11-7 11" fill="none" stroke="#662044" stroke-width="4"/><path d="M47 48l11 4m16-4-11 4" stroke="#ffd4cf" stroke-width="3"/>'),
  stage:illustration('<path d="M21 61h70v7H21z" fill="#513181"/><path d="M22 12h15l16 44H17zm53 0h15l5 44H59z" fill="#ffd34c" opacity=".7"/><path d="M49 35h14l8 12-7 7 4 11H45l4-11-7-7z" fill="#6f4baa"/><circle cx="56" cy="29" r="8" fill="#f08872"/><path d="M44 27h26l-7-9H54z" fill="#34204f"/>'),
  apple:illustration('<path d="M57 30c-17-16-38-5-35 17 2 17 14 24 25 20l8-3 9 3c12 4 23-5 25-21 3-22-18-31-32-16z" fill="#ee4e54" stroke="#a52a47" stroke-width="3"/><path d="M56 32c-1-11 3-19 11-24" fill="none" stroke="#563c49" stroke-width="5" stroke-linecap="round"/><path d="M58 23C44 22 39 17 37 8c12-2 20 4 21 15z" fill="#4db879"/><path d="M32 41c2-5 4-7 9-8" stroke="#ffabb5" fill="none" stroke-width="5" stroke-linecap="round"/>'),
  fries:illustration('<g fill="#ffd252" stroke="#e8a12b" stroke-width="2"><rect x="35" y="11" width="10" height="41" rx="3" transform="rotate(-16 40 31)"/><rect x="47" y="8" width="11" height="43" rx="3" transform="rotate(-4 52 30)"/><rect x="59" y="9" width="10" height="41" rx="3" transform="rotate(8 64 29)"/><rect x="70" y="15" width="10" height="36" rx="3" transform="rotate(18 75 33)"/></g><path d="M30 36q26 10 53 0l-8 31H40z" fill="#ed4c50" stroke="#ae324b" stroke-width="3"/><path d="M56 46l4 6 7 2-5 4 1 6-7-3-6 3 1-6-5-4 7-2z" fill="#ffd36a"/>'),
  risotto:illustration('<path d="M20 43q9-21 38-21t36 21" fill="#ffe29c" stroke="#bd7a54" stroke-width="3"/><path d="M15 45h83Q89 69 57 69T15 45z" fill="#f8f2df" stroke="#91518c" stroke-width="3"/><path d="M23 51q33 8 65 0" fill="none" stroke="#d588c3" stroke-width="4"/><path d="M66 33q17-2 20-11" stroke="#496c36" stroke-width="2" fill="none"/><path d="M72 32q-3-12 11-16c1 9-3 14-11 16m-36 3q3-9 13-7c-2 7-7 9-13 7" fill="#57a75f"/><g fill="#f8b45f"><ellipse cx="53" cy="34" rx="4" ry="2"/><ellipse cx="62" cy="39" rx="4" ry="2"/><ellipse cx="38" cy="40" rx="4" ry="2"/></g>'),
  chef:illustration('<path d="M27 53l9-19a11 11 0 0 1-10-13c1-6 6-9 12-9 5-10 17-11 25-3 10-4 21 1 24 10 2 8-4 14-12 16l9 18z" fill="#fff7e4" stroke="#d9784f" stroke-width="3"/><path d="M34 54h44v10H34z" fill="#ec985d"/><path d="M44 34l-4 13m26-13 5 13" stroke="#ecc9a8" stroke-width="4"/>')
 };
 const words={
  de:{new:"Neu",seen:"Schon gespielt",done:"Abgeschlossen",partial:"Nicht beendet",play:"Spielen",replay:"Nochmal spielen",right:"richtig",answered:"bearbeitet",seenVideo:"Angesehen",earlier:"Frühere gemischte Runde",played:"Gespielt",score:"Letzte Runde",jump:"Zu schon gespielt"},
  en:{new:"New",seen:"Already played",done:"Completed",partial:"Unfinished",play:"Play",replay:"Play again",right:"correct",answered:"answered",seenVideo:"Watched",earlier:"Earlier mixed round",played:"Played",score:"Last round",jump:"Go to already played"}
 };
 const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
 let showing=null;
 function catalog(target,{kid,game,activities,lang="de",trackLang=null,onProgress}){
  const s=auth(kid),ctx={};showing=ctx;
  const initial=local(kid,game,s?.scope),w={...(words[lang]||words.en),...(game==="news"?(lang==="de"?{play:"Lesen",replay:"Noch mal lesen",seen:"Schon gelesen"}:{play:"Read",replay:"Read again",seen:"Already read"}):{})};
  const draw=rows=>{
   if(showing!==ctx||!target.isConnected)return;
   const groups=[[],[]];
   for(const a of activities){
    const {last,finished,legacy}=forActivity(rows,a,a.trackLang||trackLang);
    if(a.historyOnly&&!last)continue;
    const storyLang=game==="de"&&a.topic&&a.topic!=="language"&&(a.trackLang||trackLang);
    const languageLabel=storyLang==="de"?"Deutsch":storyLang==="en"?"English":"";
    let state="";
    if(finished){state=finished.n===0?w.seenVideo:`✓ ${w.done} · ${finished.ok}/${finished.n} ${w.right}`;}
    else if(legacy){state=`✓ ${w.played} · ${w.earlier}: ${legacy.ok}/${legacy.n}`;}
    else if(last){state=last.n===0||last.ok+last.ko===0?w.partial:`${w.partial} · ${last.ok}/${last.ok+last.ko} ${w.right} · ${last.ok+last.ko}/${last.n} ${w.answered}`;}
    const visual=art[a.art]||"";
    groups[last?1:0].push({t:last?new Date(last.t).getTime():0,html:`<div class="kc-activity-tile ${a.art?"kc-illustrated":""}" data-palette="${esc(a.palette||"iris")}"><div class="kc-activity-icon" aria-hidden="true">${visual||esc(a.icon)}</div><strong>${esc(a.title)}</strong>${last&&languageLabel?`<small class="kc-story-lang">${languageLabel}</small>`:""}${a.sub?`<small>${esc(a.sub)}</small>`:""}${state?`<small class="${finished||legacy?"kc-complete":""}">${esc(state)}</small>`:""}<button type="button" data-activity="${esc(a.playKey||a.id)}" aria-label="${esc((last?w.replay:w.play)+": "+a.title)}">${last?w.replay:w.play}</button></div>`});
   }
   const historyId=target.id+"-played";
   target.innerHTML=(game==="de"&&groups[1].length?`<a class="kc-played-jump" href="#${esc(historyId)}">✓ ${w.jump}</a>`:"")+groups.map((tiles,i)=>tiles.length?`<section class="kc-activity-section"><h2${i?` id="${esc(historyId)}" tabindex="-1"`:""}>${i?w.seen:w.new}</h2><div class="kc-activity-grid">${(i?tiles.sort((a,b)=>b.t-a.t):tiles).map(x=>x.html).join("")}</div></section>`:"").join("");
   if(onProgress)onProgress(rows,forActivity);
  };
  draw(initial);
  if(s&&(s.owner||s.token)&&F.client){
   void F.client.rpc("kc_activity_progress",{p_owner:s.owner,p_kid:kid,p_token:s.token,p_game:game}).then(r=>{
    if(Array.isArray(r.data))draw([...r.data,...local(kid,game,s.scope)]);
   }).catch(()=>{});
  }
 }
 const puzzles={moonwalk:"Moonwalk",monsters:"Monster Party",street:"Street of Light",lean:"The Impossible Lean",stadium:"Stadium Night",popart:"Pop Art"};
 function activityLabel(game,act,lang,labels={}){
  const puzzle=game==="puzzle"&&/^([a-z]+)-(\d+)$/.exec(act);
  if(puzzle)return `${puzzles[puzzle[1]]||puzzle[1]} · ${puzzle[2]} pieces`;
  const news=game==="news"&&/^news-(\d+)-(\d+)-(\d+)$/.exec(act);
  if(news)return "News "+new Date(+news[1],news[2]-1,+news[3]).toLocaleDateString("en-GB",{day:"numeric",month:"short"});
  const found=game==="de"&&/^(mj|cook|dino|soccer)-(\d+)$/.exec(act);
  if(found){const [,topic,i]=found,lib=(lang==="en"?window.STORIES_EN:window.STORIES)||{};
    return lib[topic]?.[Number(i)-1]?.t||((labels[topic]||topic)+" · Story "+i);}
  const names={watch:"Watch letters",sentences:"Build sentences",articles:"Articles",vocabulary:"Vocabulary",gaps:"Fill in the gaps",
   numbers:"Numbers and patterns","word-problems":"Word problems","missing-factor":"Missing factor","place-value":"Place value and rounding",
   order:"Order of operations","signed-multiplication":"Multiplying signed numbers","equations-advanced":"Equations with brackets",
   champion:"Champion round","fraction-basics":"Fractions","big-rounding":"Big numbers and rounding",area:"Area and sides",divisibility:"Dividing without a rest","two-step-problems":"Tricky word problems",brackets:"Brackets and order",patterns:"Number patterns",units:"Lengths, weights, litres",
   "language-mix":"Champion round","sentences-2":"Longer sentences","gaps-2":"Fill in the gaps, level 2","articles-2":"Articles, level 2","vocabulary-2":"Harder words","odd-one-out":"Odd one out",
   "champion-3":"Master round","brackets-3":"Tricky brackets","fractions-3":"Calculating with fractions","decimals-3":"Decimals, level 3","percent-3":"Percent",primes:"Primes and divisors","squares-3":"Square numbers",volume:"Volume and surfaces","angles-3":"Angles","find-x":"Find x","speed-3":"Speed and travel time","averages-3":"Averages, level 3",proportions:"Maps, prices, mixtures",logic:"Logic puzzles","patterns-3":"Hard number patterns",millions:"Millions and Roman numbers","three-step-problems":"Three-step problems",
   "language-master":"Master round","sentences-3":"Very long sentences","gaps-3":"Tricky gaps",idioms:"Sayings",synonyms:"Same meaning","spelling-3":"Spelling",
   "champion-4":"Star round","fractions-4":"Multiply and divide fractions",compare:"Fractions, decimals, percent",multiples:"Common multiples","find-x-4":"Find x on both sides","secret-codes":"Secret codes",chance:"Chance and luck",convert:"Tricky units","brain-teasers":"Brain teasers","missing-digits":"Missing digits","shapes-4":"Shapes and areas","story-4":"Very tricky word problems",
   "champion-teen":"Champion round, level 2","percent-teen":"Percent, interest, discounts","signed-teen":"Calculating with minus","equations-teen":"Harder equations",terms:"Terms with x","fractions-teen":"Fractions and decimals",functions:"Rules and straight lines","powers-teen":"Powers and roots",statistics:"Median, range, average",probability:"Probability","angles-teen":"Angles in shapes",solids:"Areas and solids","story-teen":"Tricky word problems",
   "star-round-4":"Star round","reading-riddles":"Reading riddles","foreign-words":"Foreign words",proverbs:"Proverbs","das-dass":"das or dass","what-if":"What if (Konjunktiv)","word-types":"Kinds of words",cases:"The four cases",passive:"Active and passive",
   "sentences-teen":"Longer sentences, level 2",connectors:"Connecting words","verbs-prepositions":"Verbs with prepositions","where-to":"Where or where to","relative-clauses":"Relative clauses","simple-past":"Past tense (Präteritum)","passive-teen":"Passive","school-words":"Words for school tasks"};
  return labels[act]||names[act]||(act?act.charAt(0).toUpperCase()+act.slice(1).replaceAll("-"," "):"—");
 }
 window.KCAttempts={start,stop,record,resume,tick,progress,catalog,flush,activityLabel,practiceSeconds,art};
 for(const event of ["pointerdown","keydown","touchstart","wheel"])addEventListener(event,clockInput,{capture:true,passive:true});
 document.addEventListener("visibilitychange",clockVisibility);
 addEventListener("focus",clockVisibility);
 addEventListener("blur",()=>{if(clock){sampleClock();clock.running=false}});
 addEventListener("pagehide",()=>{if(clock){sampleClock();clock.running=false}});
 addEventListener("pageshow",clockVisibility);
 addEventListener("online",flush);
 addEventListener("pageshow",flush);
 addEventListener("pagehide",keepLastOnExit);
 // Start independently of the game so returning to the home page retries offline work.
 void ready().catch(()=>{});
 setInterval(flush,15000);
})();
