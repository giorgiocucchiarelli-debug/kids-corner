/* Checks news/news.json before it is published: node tests/check-news.mjs [YYYY-MM-DD expected newest day] */
import {readFileSync} from "node:fs";
const bad=[],need=(ok,m)=>{if(!ok)bad.push(m)};
const {days}=JSON.parse(readFileSync(new URL("../news/news.json",import.meta.url),"utf8"));
need(Array.isArray(days)&&days.length>=1&&days.length<=7,"1 to 7 days");
const words=s=>(String(s).match(/\S+/g)||[]).length;
days.forEach((d,i)=>{
 need(/^\d{4}-\d\d-\d\d$/.test(d.date),`date ${d.date}`);
 if(i)need(d.date<days[i-1].date,`${d.date}: newest day first`);
 need(d.stories?.length===3,`${d.date}: three stories`);
 for(const s of d.stories||[]){const at=`${d.date} ${s.id}`;
  need(/^[a-z][a-z0-9-]*$/.test(s.id),`${at}: id`);need(s.icon,`${at}: icon`);
  need(s.sources?.length>=2&&s.sources.every(([n,u])=>n&&/^https:\/\//.test(u)),`${at}: two https sources`);
  for(const l of ["de","en"]){const x=s[l]||{};
   need(x.title&&x.title.length<=60,`${at} ${l}: title up to 60 characters`);
   need(words(x.text)>=60&&words(x.text)<=140,`${at} ${l}: text has ${words(x.text)} words (60 to 140)`);
   if(d.date>="2026-12-30")need(words(x.context||"")>=30&&words(x.context)<=90,`${at} ${l}: context has ${words(x.context||"")} words (30 to 90)`);
   need(words(x.germany)>=20&&words(x.germany)<=100,`${at} ${l}: Germany part has ${words(x.germany)} words (20 to 100)`);
   need(x.words?.length>=1&&x.words.every(w=>w.length===2),`${at} ${l}: words`);
   need(x.questions?.length===2&&x.questions.every(q=>q.q&&q.why&&q.o?.length===3&&new Set(q.o).size===3),`${at} ${l}: two questions with three answers and why`);
   need(!/[<>]|—/.test(JSON.stringify(x)),`${at} ${l}: no HTML, no long dashes`)}}});
if(process.argv[2])need(days[0]?.date===process.argv[2],`newest day is ${days[0]?.date}, expected ${process.argv[2]}`);
if(bad.length){console.error(bad.join("\n"));process.exit(1)}
console.log("news.json is fine:",days.map(d=>d.date).join(", "));
