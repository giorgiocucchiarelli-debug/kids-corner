/* Shared family profiles and activity log, kept in this browser only. */
window.FAM={
 key:"family-v1",logKey:"kids-log-v1",
 colors:["#e0312b","#3b82f6","#2fae74","#f59e0b"],
 defaults:[{name:"G",age:12},{name:"P",age:9},{name:"A",age:6},{name:"D",age:3}],
 get(){try{const f=JSON.parse(localStorage.getItem(this.key));if(f&&f.kids&&f.kids.length)return f}catch(e){}return {kids:this.defaults.map(k=>({...k}))}},
 set(f){try{localStorage.setItem(this.key,JSON.stringify(f))}catch(e){}},
 setKid(i,name,age){const f=this.get();if(f.kids[i]){f.kids[i].name=name;f.kids[i].age=age;this.set(f)}},
 apply(kids){const f=this.get();kids.forEach((k,i)=>{if(f.kids[i]){k.name=f.kids[i].name;k.age=f.kids[i].age}})},
 addLog(e){try{const L=this.logs();L.push(e);if(L.length>5000)L.splice(0,L.length-5000);localStorage.setItem(this.logKey,JSON.stringify(L))}catch(x){}},
 logs(){try{return JSON.parse(localStorage.getItem(this.logKey)||"[]")}catch(e){return []}},
 read(k){try{return JSON.parse(localStorage.getItem(k))}catch(e){return null}},
 /* time in app: counted every 10 s while the page is visible and the child touched it in the last 2 minutes */
 usageKey:"kids-usage-v1",cur:null,lastAct:Date.now(),timer:null,
 usage(){return this.read(this.usageKey)||{}},
 track(kid,game){this.cur=(kid===null||kid===undefined||kid<0)?null:{kid,game};this.lastAct=Date.now();
  if(!this.timer){this.timer=setInterval(()=>this.tick(10),10000);
   ["pointerdown","keydown","touchstart"].forEach(e=>addEventListener(e,()=>{this.lastAct=Date.now()},{passive:true,capture:true}))}},
 tick(sec){if(!this.cur||document.hidden||Date.now()-this.lastAct>120000)return;
  const d=new Date(),k=`${d.getFullYear()}-${d.getMonth()+1}-${d.getDate()}|${this.cur.kid}|${this.cur.game}`;
  try{const u=this.usage();u[k]=(u[k]||0)+sec;localStorage.setItem(this.usageKey,JSON.stringify(u))}catch(e){}}
};
