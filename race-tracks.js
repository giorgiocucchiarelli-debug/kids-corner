/* Turbo Racers: the four circuits (centre line as [x, height, z] points, closed loop) and how each one looks. */
export const TRACKS=[
 {id:"coast",icon:"🌴",en:"Sunny Coast",de:"Sonnenküste",
  pts:[[0,3,150],[0,3,40],[5,4,-70],[40,6,-170],[120,9,-215],[205,9,-185],[235,7,-100],[190,5,-30],[175,4,40],[230,3,100],[245,2,180],[185,2,250],[90,2,262],[22,3,225]],
  sky:["#1f6fd0","#8fc8f2","#e6f3fb"],ground:"#7fae5a",fog:"#d3e8f4",fogNear:220,fogFar:900,sun:"#fff1d6",sunI:3.4,sunDir:[.5,.72,.35],hemi:["#cfe8ff","#8a9a60",1.1],
  land:["#5f9e3e","#7bb24c","#4c8a38","#8d8570"],verge:"#6ba544",hill:46,sea:true,trees:{palm:90,round:260,bush:220,rock:60}},
 {id:"desert",icon:"🌵",en:"Dino Canyon",de:"Dino-Schlucht",
  pts:[[0,4,170],[0,4,70],[-12,5,-30],[-70,8,-95],[-80,12,-180],[-10,15,-240],[90,14,-235],[150,11,-170],[120,9,-90],[150,8,-15],[240,7,10],[270,6,95],[215,5,165],[145,5,185],[105,4,245],[45,4,262],[8,4,225]],
  sky:["#4a78b8","#f0b98a","#ffe2b8"],ground:"#c98a55",fog:"#f3cda2",fogNear:180,fogFar:820,sun:"#ffd19a",sunI:3.6,sunDir:[-.62,.42,.4],hemi:["#ffe6c8","#b06a3a",1],
  land:["#cf8d52","#dba264","#b9713f","#9a5232"],verge:"#d39a60",hill:74,trees:{cactus:190,rock:240,mesa:26,bush:60}},
 {id:"snow",icon:"❄️",en:"Snow Mountain",de:"Schneeberg",
  pts:[[0,2,160],[0,3,60],[-30,8,-30],[-105,14,-62],[-185,20,-40],[-248,24,-88],[-245,26,-170],[-165,24,-215],[-70,20,-190],[10,16,-160],[90,12,-190],[165,9,-145],[160,6,-55],[110,4,10],[125,3,95],[120,2,185],[60,2,235],[15,2,215]],
  sky:["#3f7fc6","#b9d7ee","#f3f8fd"],ground:"#dfe9f2",fog:"#dfeaf4",fogNear:140,fogFar:720,sun:"#fff6e6",sunI:3,sunDir:[.4,.55,-.5],hemi:["#dcecff","#a9b8c8",1.2],
  land:["#eef4fa","#ffffff","#dbe6f0","#8c949e"],verge:"#e6eef6",hill:92,snow:true,trees:{snowpine:430,snowrock:90}},
 {id:"city",icon:"🌃",en:"Neon City",de:"Neonstadt",night:true,
  pts:[[0,2,160],[0,2,50],[0,2,-70],[30,3,-150],[110,5,-175],[170,6,-120],[160,6,-35],[205,5,35],[290,4,40],[330,3,110],[290,2,185],[200,2,190],[140,2,235],[70,2,262],[16,2,225]],
  sky:["#070a20","#1c1f4d","#5a3a78"],ground:"#1a1c2c",fog:"#2a2450",fogNear:130,fogFar:640,sun:"#9db4ff",sunI:1.7,sunDir:[-.3,.7,-.45],hemi:["#8f9cf0","#4a3a68",2.1],
  land:["#23283a","#2b3044","#1d2232","#30364c"],verge:"#30364a",hill:6,trees:{tower:230,lamp:1,round:70}}];
