/* Dino Sky Rescue: shared tickets, daily limit and flyers for the 2D (reward.html) and 3D (reward3d.html) games.
   Tickets are earned in the learning games and stored with the child's Dino Math save, which syncs per child. */
(()=>{
const MK="dino-math-v1",DK="pop-star-deutsch-v1";
const RIDERS=[
 {id:"pip",en:"Pip",de:"Pip",need:0,body:"#f08a3c",belly:"#ffd7a8",wing:"#d4572a",crest:"#e0312b",trail:null},
 {id:"blue",en:"Splash",de:"Splash",need:40,body:"#3b9be0",belly:"#c8ecff",wing:"#2563b8",crest:"#ffd34c",trail:"#8fd4ff"},
 {id:"jade",en:"Jungle",de:"Dschungel",need:120,body:"#3fae5c",belly:"#d8f5b8",wing:"#21733f",crest:"#ff7ab8",trail:"#9cf27a"},
 {id:"night",en:"Midnight",de:"Mitternacht",need:250,body:"#5a4bb0",belly:"#cfc4ff",wing:"#2e2370",crest:"#7cf0ff",trail:"#b49cff"},
 {id:"gold",en:"Goldie",de:"Goldi",need:500,body:"#f2c230",belly:"#fff3b8",wing:"#d08a12",crest:"#ff4d6d",trail:"rainbow"}];

/* ---------- tickets: earned in the learning games, stored with the child's Dino Math save (synced per child) ---------- */
let me=null;
function readKid(){const M=FAM.read(MK),D=FAM.read(DK);
 const mk=M?.kids?.[me]||(FAM._seedKid===me?FAM._seed.math:null),dk=D?.kids?.[me]||(FAM._seedKid===me?FAM._seed.de:null);
 return {mk,dk,earned:(Number(mk?.stars)||0)+(Number(dk?.rounds)||0)}}
function saveKid(mut){
 let M=FAM.read(MK);
 if(!M?.kids||M.kids.length<4||!M.kids.every(Boolean)){const fam=FAM.get().kids,old=M?.kids||[];
  M={...(M||{}),lang:M?.lang||"en",kids:[12,9,6,3].map((age,i)=>old[i]||{name:fam[i]?.name||"GPAD"[i],age:fam[i]?.age||age,dinos:[]})};
  if(FAM._seedKid===me&&FAM._seed.math&&!old[me])M.kids[me]={...FAM._seed.math}}
 const k=M.kids[me];mut(k);FAM.write(MK,M);
 if(FAM.sb)FAM.pushState("math",M);
 else{const tk=FAM.tok(me);if(tk&&FAM.client)FAM.client.rpc("kid_save",{p_token:tk,p_game:"math",p_data:k}).then(()=>{},()=>{})}}
/* daily limit: set by a parent on the Parents page (0 = no limit), 5 flights a day until then */
function limit(){const srv=FAM.sb?undefined:FAM.read("kc-reward-limit"),fam=FAM.get().rewardLimit;
 for(const v of [srv,fam]){if(v!==null&&v!==undefined&&v!==""&&Number.isFinite(Number(v)))return Math.max(0,Math.round(Number(v)))}return 5}
function flownToday(r){return r?.day?.d===FAM.isoDay()?Number(r.day.n)||0:0}
function canFly(w){const L=limit();return w.tickets>=1&&(L===0||flownToday(w.r)<L)}
function wallet(){const {mk,earned}=readKid();let r=mk?.reward;
 /* first visit: start with 3 tickets, then 1 for every new star or German round */
 if(!r){const spent=Math.max(0,earned-3);saveKid(k=>{k.reward={spent,best:0,eggs:0,rider:"pip"}});r=readKid().mk?.reward||{spent,best:0,eggs:0,rider:"pip"}}
 return {r,earned,tickets:Math.max(0,earned-(Number(r.spent)||0))}}


/* difficulty: Easy is the default (slower, 5 hearts, fewer hazards); the child's choice is saved */
const LEVELS={
 easy:{icon:"🐣",en:"Easy",de:"Leicht",lives:5,speed:.72,maxSpeed:.62,accel:.5,haz:1.9,rivalAfter:45,storm:false,hit:.75,aim:9},
 normal:{icon:"🦖",en:"Normal",de:"Normal",lives:3,speed:1,maxSpeed:1,accel:1,haz:1,rivalAfter:18,storm:true,hit:1,aim:5},
 hard:{icon:"🔥",en:"Hard",de:"Schwer",lives:3,speed:1.25,maxSpeed:1.25,accel:1.4,haz:.65,rivalAfter:8,storm:true,hit:1.1,aim:3}};
function level(){const id=readKid().mk?.reward?.level;return LEVELS[id]?id:"easy"}
function setLevel(id){if(LEVELS[id])saveKid(k=>{k.reward={...(k.reward||{}),level:id}})}
window.KCReward={LEVELS,level,setLevel,RIDERS,readKid,saveKid,limit,flownToday,canFly,wallet,setMe(i){me=i},get me(){return me}};
})();
