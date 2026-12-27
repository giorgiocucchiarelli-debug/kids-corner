/* Goal Stars: the national teams, their flags and shirts. All players' names are invented.
   shirt/shorts/socks = home colours, away = [shirt, shorts, socks, number], pat = pattern, power = small difference in speed and skill */
export const TEAMS=[
 {id:"ita",c:"ITA",en:"Italy",de:"Italien",shirt:"#1f5bd6",shorts:"#ffffff",socks:"#1f5bd6",ink:"#ffffff",away:["#f4f6fa","#1f5bd6","#f4f6fa","#1f5bd6"],power:1,names:"Portalino,Vulcani,Pastello,Tortorino,Gelatini,Ventoso,Lampone,Saltarello,Fulmini,Tempesta,Biscotti"},
 {id:"ger",c:"GER",en:"Germany",de:"Deutschland",shirt:"#f6f7f9",shorts:"#15171c",socks:"#f6f7f9",ink:"#15171c",away:["#1d2a44","#1d2a44","#1d2a44","#ffd34c"],pat:"band",pc:"#d9222a",power:1,names:"Torwald,Blitzer,Brezelmann,Donnerstein,Wirbel,Funkel,Raketowski,Sausebach,Flinkmann,Hammerschuh,Sturmvogel"},
 {id:"bra",c:"BRA",en:"Brazil",de:"Brasilien",shirt:"#ffdc2e",shorts:"#2352b8",socks:"#f6f7f9",ink:"#0f7a3c",away:["#2352b8","#f6f7f9","#2352b8","#ffffff"],pat:"collar",pc:"#0f7a3c",power:1.015,names:"Paredinho,Trovao,Coqueiro,Sambinho,Tucano,Limao,Cometa,Foguete,Relampo,Brilhante,Ventania"},
 {id:"arg",c:"ARG",en:"Argentina",de:"Argentinien",shirt:"#ffffff",shorts:"#15171c",socks:"#f6f7f9",ink:"#15171c",away:["#4a3fa8","#4a3fa8","#4a3fa8","#ffffff"],pat:"stripes",pc:"#79bdec",power:1.015,names:"Murallon,Pampero,Cordillo,Tanguero,Sombrita,Alfajor,Vientos,Chispazo,Relampaguez,Cohetero,Saltamonte"},
 {id:"fra",c:"FRA",en:"France",de:"Frankreich",shirt:"#22357e",shorts:"#ffffff",socks:"#d8262f",ink:"#ffffff",away:["#f4f6fa","#22357e","#f4f6fa","#22357e"],power:1.015,names:"Lerempart,Croissard,Fontanel,Baguettin,Montclair,Papillonet,Mistralle,Eclairon,Fuseau,Tonnerrin,Comettel"},
 {id:"esp",c:"ESP",en:"Spain",de:"Spanien",shirt:"#d3202b",shorts:"#1f2d5c",socks:"#d3202b",ink:"#ffd34c",away:["#ffe89a","#ffe89a","#ffe89a","#1f2d5c"],pat:"collar",pc:"#ffc72e",power:1.01,names:"Murallez,Churrero,Molinete,Castanuela,Abanico,Girasolo,Tormentez,Veletta,Rayodoro,Estrellado,Centellez"},
 {id:"eng",c:"ENG",en:"England",de:"England",shirt:"#ffffff",shorts:"#1c2a52",socks:"#f6f7f9",ink:"#1c2a52",away:["#c8202c","#f6f7f9","#c8202c","#ffffff"],pat:"collar",pc:"#1c2a52",power:1,names:"Gatewell,Puddlewick,Thunderby,Crumpetson,Foxbury,Marblestone,Whistlewood,Quickfoot,Sparrowhawk,Rocketson,Swiftley"},
 {id:"por",c:"POR",en:"Portugal",de:"Portugal",shirt:"#a8172a",shorts:"#146b3a",socks:"#a8172a",ink:"#ffd34c",away:["#f4f6fa","#f4f6fa","#f4f6fa","#a8172a"],pat:"collar",pc:"#146b3a",power:1,names:"Muralhao,Caravelo,Faroleiro,Azulejo,Sardinho,Ondarro,Marezo,Trovador,Vendavalo,Estrelo,Raioluz"},
 {id:"ned",c:"NED",en:"Netherlands",de:"Niederlande",shirt:"#ff7a1a",shorts:"#ffffff",socks:"#ff7a1a",ink:"#15171c",away:["#1f4fa8","#1f4fa8","#1f4fa8","#ffffff"],power:1,names:"Van Muur,De Molen,Tulpstra,Klompen,Van Dijkwater,Stormink,De Fietser,Windhoek,Bliksma,Van Raket,Sprintstra"},
 {id:"mar",c:"MAR",en:"Morocco",de:"Marokko",shirt:"#c1202f",shorts:"#c1202f",socks:"#0f6b3a",ink:"#ffffff",away:["#f4f6fa","#f4f6fa","#f4f6fa","#0f6b3a"],pat:"collar",pc:"#0f6b3a",power:.995,names:"El Jidar,Zellijo,Atlasi,Safrani,El Rih,Menthari,Dounasi,Najmi,El Barqi,Sahrawan,Chihabi"},
 {id:"usa",c:"USA",en:"USA",de:"USA",shirt:"#f6f7f9",shorts:"#1f2f66",socks:"#f6f7f9",ink:"#1f2f66",away:["#1f2f66","#1f2f66","#1f2f66","#ffffff"],pat:"hoops",pc:"#d8303a",power:.99,names:"Wallace-Wall,Pinecone,Redwood,Canyon,Prairie,Maplestreet,Skylark,Comet,Jetson,Thunderbolt,Lightfoot"},
 {id:"jpn",c:"JPN",en:"Japan",de:"Japan",shirt:"#20348f",shorts:"#20348f",socks:"#20348f",ink:"#ffffff",away:["#f6f7f9","#f6f7f9","#f6f7f9","#c8202c"],pat:"band",pc:"#6f8dff",power:1,names:"Kabezawa,Yamakaze,Hoshikawa,Takibashi,Sakurano,Mizuhara,Kazemori,Hayabusa,Inazumi,Raikomaru,Nagareboshi"}];
export const team=id=>TEAMS.find(t=>t.id===id)||TEAMS[0];

const rgb=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16));
const far=(a,b)=>{const x=rgb(a),y=rgb(b);return Math.hypot(...x.map((v,i)=>v-y[i]))};
/* the colours both teams wear today: the second team changes when the shirts are too similar */
export function kits(a,b){const home=t=>({shirt:t.shirt,shorts:t.shorts,socks:t.socks,ink:t.ink,pat:t.pat,pc:t.pc}),away=t=>({shirt:t.away[0],shorts:t.away[1],socks:t.away[2],ink:t.away[3]});
 const A=home(a),B=home(b),mix=k=>k.pat==="stripes"?"#bcdef6":k.shirt;return [A,far(mix(A),mix(B))<150?away(b):B]}

const cache={};
export function flag(id){if(cache[id])return cache[id];const c=document.createElement("canvas");c.width=90;c.height=60;const x=c.getContext("2d"),f=(k,a,b,w,h)=>{x.fillStyle=k;x.fillRect(a,b,w,h)},V=(...k)=>k.forEach((q,i)=>f(q,i*30,0,30,60)),H=(...k)=>k.forEach((q,i)=>f(q,0,i*20,90,20)),O=(k,a,b,r)=>{x.fillStyle=k;x.beginPath();x.arc(a,b,r,0,7);x.fill()};
 const star=(a,b,r,k,line)=>{x.beginPath();for(let i=0;i<5;i++){const t=-Math.PI/2+i*Math.PI*4/5;x.lineTo(a+Math.cos(t)*r,b+Math.sin(t)*r)}x.closePath();if(line){x.strokeStyle=k;x.lineWidth=line;x.stroke()}else{x.fillStyle=k;x.fill()}};
 ({ita:()=>V("#0b8c45","#fff","#cf2734"),fra:()=>V("#1d3a8f","#fff","#e0303a"),ger:()=>H("#111","#d8232a","#ffce00"),ned:()=>H("#ae1c28","#fff","#21468b"),
  esp(){f("#c8102e",0,0,90,60);f("#ffc61e",0,15,90,30);f("#a8202a",20,23,10,14)},bra(){f("#0f9b47",0,0,90,60);x.fillStyle="#ffdf1c";x.beginPath();x.moveTo(8,30);x.lineTo(45,6);x.lineTo(82,30);x.lineTo(45,54);x.fill();O("#1f3f9a",45,30,13);x.strokeStyle="#fff";x.lineWidth=3;x.beginPath();x.arc(41,48,20,-1.95,-.72);x.stroke()},
  arg(){H("#74b9ea","#fff","#74b9ea");O("#f6b40e",45,30,7)},eng(){f("#fff",0,0,90,60);f("#d1202c",38,0,14,60);f("#d1202c",0,23,90,14)},por(){f("#d3202b",0,0,90,60);f("#0c6b38",0,0,36,60);O("#ffd31c",36,30,13);O("#fff",36,30,8);O("#d3202b",36,30,5)},
  mar(){f("#c1272d",0,0,90,60);star(45,32,16,"#006233",3)},usa(){for(let i=0;i<13;i++)f(i%2?"#fff":"#c0273a",0,i*60/13,90,60/13+.5);f("#253b80",0,0,40,32.3);for(let i=0;i<4;i++)for(let j=0;j<5;j++)O("#fff",5+j*7.5,5+i*7.5,1.7)},jpn(){f("#fff",0,0,90,60);O("#c81e3a",45,30,17)}})[id]();
 return cache[id]=c.toDataURL()}

/* one picture with the shirts of all 11 players (4 x 3 squares). In every square the back is at 1/4 and the front at 3/4 of the width */
export function shirtSheet(kit,keeper,nums){const S=256,c=document.createElement("canvas");c.width=S*4;c.height=S*3;const x=c.getContext("2d");
 nums.forEach((n,i)=>{const gk=i===0,k=gk?keeper:kit;x.save();x.translate((i%4)*S,Math.floor(i/4)*S);x.beginPath();x.rect(0,0,S,S);x.clip();x.fillStyle=k.shirt;x.fillRect(0,0,S,S);
  if(k.pat==="stripes"){x.fillStyle=k.pc;for(let a=-1;a<9;a++)x.fillRect(a*32+8,0,16,S)}
  if(k.pat==="hoops"){x.fillStyle=k.pc;x.fillRect(0,120,S,14);x.fillRect(0,146,S,14)}
  if(k.pat==="band"){x.fillStyle=k.pc;x.fillRect(128,100,128,10);x.fillStyle=k.ink;x.fillRect(128,84,128,10)}
  /* darker sides, collar and hem give the shirt some shape */
  for(const a of [0,128,256]){const g=x.createLinearGradient(a-24,0,a+24,0);g.addColorStop(0,"#0000");g.addColorStop(.5,"#0003");g.addColorStop(1,"#0000");x.fillStyle=g;x.fillRect(a-24,0,48,S)}
  x.fillStyle=k.pat==="collar"?k.pc:"#0002";x.fillRect(0,0,S,30);x.fillStyle="#0002";x.fillRect(0,S-10,S,10);
  x.fillStyle=k.ink;x.textAlign="center";x.textBaseline="middle";
  if(k.pat==="stripes"){x.fillStyle="#ffffffd0";x.fillRect(28,78,72,96);x.fillStyle=k.ink}
  x.font="800 104px 'Baloo 2',system-ui,sans-serif";x.fillText(n,64,128,84);x.font="800 40px 'Baloo 2',system-ui,sans-serif";x.fillText(n,192,130);x.restore()});
 return c}
