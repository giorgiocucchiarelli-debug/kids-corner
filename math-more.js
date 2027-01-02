/* More Dino Math: level 4 for ages 9 and 10 (MORE4) and level 2 for ages 11 and up (TEEN).
   Same question format as hardQ and expertQ in math.html, which passes in its helpers.
   Answers are typed unless a question has neg (minus possible), show (comma) or choose (options). */
window.MathMore=({W,dec,rnd,pick,shuffle,qTools})=>{
const MORE4=["fracmul4","compare4","lcm4","both4","code4","prob4","convert4","puzzle4","digits4","shape4","story4"];
const TEEN=["pct7","signed7","eq7","terms7","frac7","func7","power7","stats7","prob7","angle7","solid7","story7"];
const gcd=(a,b)=>b?gcd(b,a%b):Math.abs(a),lcm=(a,b)=>a*b/gcd(a,b);
const fr=(n,d)=>{const g=gcd(n,d);return d/g==1?String(n/g):`${n/g}/${d/g}`};
const sup=n=>String(n).replace(/\d/g,c=>"⁰¹²³⁴⁵⁶⁷⁸⁹"[c]);
const lin=(a,b)=>(a==1?"x":a==-1?"-x":a+"x")+(b>0?` + ${b}`:b<0?` − ${-b}`:"");
const par=n=>n<0?`(${n})`:String(n);
/* options that are texts; the right one comes first in "all" */
function textQ(en,de,right,wrong,expr){
 const all=[...new Set([right,...wrong])].slice(0,4);
 return {prompt:W(en,de),...(expr?{expr,raw:1}:{}),choose:1,ans:0,names:all,list:shuffle(all.map((_,i)=>i)),opts:4};
}
function moreTools(){
 const T=qTools();
 return {...T,neg:q=>({...q,neg:1}),find:(expr,ans,near)=>({prompt:W("Find x","Finde x")+" …",expr,ans,near,opts:4}),
  fill:(expr,ans)=>({prompt:W("Which digit is missing?","Welche Ziffer fehlt?"),say:W("Which digit is missing?","Welche Ziffer fehlt?"),expr,raw:1,ans,opts:4}),
  frac:(expr,right,wrong)=>({...textQ("What is the result?","Was kommt heraus?",right,wrong.filter(x=>x!==right),expr+" = ?")})};
}
/* fractions: shared by both levels, "big" makes the numbers larger */
function fracOps(big){
 let q;do q=fracOp(big);while(q.names.length<4); /* small fractions can leave too few different options */
 return q;
}
function fracOp(big){
 const {k,frac}=moreTools(),proper=m=>{const d=rnd(2,m);return [rnd(1,d-1),d]},M=big?9:6;
 return k(
  ()=>{const [a,b]=proper(M),[c,d]=proper(M);return frac(`${a}/${b} × ${c}/${d}`,fr(a*c,b*d),[fr(a+c,b+d),fr(a*d,b*c),fr(a*d+b*c,b*d),fr(a*c,b+d),fr(a*c+1,b*d)])},
  ()=>{const [a,b]=proper(M),[c,d]=proper(M);return frac(`${a}/${b} ÷ ${c}/${d}`,fr(a*d,b*c),[fr(a*c,b*d),fr(b*c,a*d),fr(a+d,b+c),fr(a*d+1,b*c),fr(a*d,b*c+1)])},
  ()=>{const [a,b]=proper(M);let [c,d]=proper(M);if(d==b){d=b+1}return frac(`${a}/${b} + ${c}/${d}`,fr(a*d+b*c,b*d),[fr(a+c,b+d),fr(a+c,b*d),fr(a*d+b*c+1,b*d),fr(a*c,b*d),fr(a*d+b*c,b*d+1)])},
  ()=>{const b=rnd(2,M),d=b+rnd(1,3),a=b-1,c=rnd(1,Math.max(1,Math.floor(d/2)-1)),n=a*d-b*c;if(n<=0)return fracOp(big);return frac(`${a}/${b} − ${c}/${d}`,fr(n,b*d),[fr(Math.max(1,a-c),d-b),fr(n+1,b*d),fr(n,b*d+1),fr(a*d+b*c,b*d),fr(n+2,b*d)])});
}
function moreQ(code){
 const {what,nm,eur,sum,ask,clock,k,neg,find,fill,frac}=moreTools();
 /* ---------- level 4 ---------- */
 if(code=="fracmul4")return Math.random()<.7?fracOps(false):k(
  ()=>{const d=rnd(3,9),n=rnd(2,12);return sum(`${n} ÷ 1/${d}`,n*d,[n,d])},
  ()=>{const d=rnd(3,8),n=rnd(2,d-1),u=rnd(2,9);return ask(`One portion is ${n}/${d} of a litre. How many portions are in ${n*u} litres?`,`Eine Portion ist ${n}/${d} Liter. Wie viele Portionen sind in ${n*u} Litern?`,u*d,[])});
 if(code=="compare4"){
  const P=[["1/2",.5],["1/3",1/3],["2/3",2/3],["1/4",.25],["3/4",.75],["2/5",.4],["3/5",.6],["4/5",.8],["1/6",1/6],["5/6",5/6],["3/8",.375],["5/8",.625],["7/8",.875],["2/9",2/9],["7/9",7/9],["3/10",.3],["7/10",.7],["9/10",.9],["45%",.45],["55%",.55],["72%",.72],["28%",.28],["85%",.85],[dec(.09),.09],[dec(.35),.35],[dec(.58),.58],[dec(.65),.65],[dec(.78),.78],[dec(.205),.205],[dec(.95),.95]];
  return k(()=>{const four=[];for(const p of shuffle([...P]))if(four.length<4&&four.every(f=>Math.abs(f[1]-p[1])>.02))four.push(p);four.sort((a,b)=>b[1]-a[1]);
    const big=Math.random()<.5,o=(big?four:[...four].reverse()).map(x=>x[0]);return textQ(big?"Which number is the biggest?":"Which number is the smallest?",big?"Welche Zahl ist am größten?":"Welche Zahl ist am kleinsten?",o[0],o.slice(1))},
   ()=>{const d=pick([4,5,8,20,25]),n=pick([...Array(d-1)].map((_,i)=>i+1).filter(x=>gcd(x,d)==1)),v=n/d;return textQ(`Which fraction is the same as ${dec(v)}?`,`Welcher Bruch ist so viel wie ${dec(v)}?`,`${n}/${d}`,[fr(n+1,d),fr(n,d+1),fr(n+1,d+2),fr(n+2,d+1),fr(1,d+3)].filter(x=>x!==`${n}/${d}`))})}
 if(code=="lcm4")return k(
  ()=>{let a=rnd(4,15),b=rnd(6,18);if(a==b)b+=2;return ask(`Two buses leave together. One comes every ${a} minutes, the other every ${b} minutes. After how many minutes do they leave together again?`,`Zwei Busse fahren gleichzeitig ab. Der eine kommt alle ${a} Minuten, der andere alle ${b} Minuten. Nach wie vielen Minuten fahren sie wieder gleichzeitig ab?`,lcm(a,b),[])},
  ()=>{const [a,b,c]=pick([[2,3,5],[3,4,6],[4,5,6],[2,5,7],[3,5,6],[4,6,9],[3,4,7],[6,8,12],[5,6,9]]);return ask(`What is the smallest number that you can divide by ${a}, by ${b} and by ${c} without a rest?`,`Was ist die kleinste Zahl, die man ohne Rest durch ${a}, durch ${b} und durch ${c} teilen kann?`,lcm(lcm(a,b),c),[])},
  ()=>{const g=rnd(4,15),[x,y]=pick([[2,3],[3,4],[3,5],[4,5],[5,7],[2,7]]);return ask(`Two ropes are ${g*x} m and ${g*y} m long. They are cut into pieces that are all equally long, with nothing left over. How long can a piece be at most (in m)?`,`Zwei Seile sind ${g*x} m und ${g*y} m lang. Man schneidet sie in gleich lange Stücke, ohne Rest. Wie lang kann ein Stück höchstens sein (in m)?`,g,[])},
  ()=>{const [a,b,c]=pick([[2,3,5],[3,4,5],[4,5,6],[3,4,6],[2,5,6]]);return ask(`${nm} has more than one egg. In boxes of ${a}, of ${b} or of ${c}, one egg is always left over. How many eggs are there at least?`,`${nm} hat mehr als ein Ei. In Schachteln zu ${a}, zu ${b} oder zu ${c} bleibt immer genau ein Ei übrig. Wie viele Eier sind es mindestens?`,lcm(lcm(a,b),c)+1,[])});
 if(code=="both4"){const x=rnd(2,14),c=rnd(1,6),a=c+rnd(1,5);return k(
  ()=>{const b=rnd(1,20);return find(`${lin(a,b)} = ${lin(c,(a-c)*x+b)}`,x,[])},
  ()=>{const b=rnd(1,a*x-1);return find(`${lin(a,-b)} = ${lin(c,(a-c)*x-b)}`,x,[])},
  ()=>{const d=rnd(1,x-1);return find(`${a}(x − ${d}) = ${lin(c,(a-c)*x-a*d)}`,x,[])},
  ()=>{const m=rnd(3,8),b=(m-1)*x-rnd(1,x),n=(m-1)*x-b;return ask(`I multiply my number by ${m} and take away ${b}. I get ${n} more than my number. What is my number?`,`Ich nehme meine Zahl mal ${m} und ziehe ${b} ab. Ich bekomme ${n} mehr als meine Zahl. Wie heißt meine Zahl?`,x,[])})}
 if(code=="code4")return k(
  ()=>{const n=rnd(9,63);return ask(`Computers only use 0 and 1. The places are worth 32, 16, 8, 4, 2 and 1. Which number is ${n.toString(2).padStart(6,"0")}?`,`Computer benutzen nur 0 und 1. Die Stellen sind 32, 16, 8, 4, 2 und 1 wert. Welche Zahl ist ${n.toString(2).padStart(6,"0")}?`,n,[])},
  ()=>{const n=rnd(9,31),b=v=>v.toString(2);return textQ(`How does a computer write ${n}? The places are worth 16, 8, 4, 2 and 1.`,`Wie schreibt ein Computer die Zahl ${n}? Die Stellen sind 16, 8, 4, 2 und 1 wert.`,b(n),shuffle([n-1,n+1,n+2,n-2,n^4].filter(v=>v>0&&v!=n)).map(b))},
  ()=>{const L=W(["BIRD","FISH","WOLF","BEAR","LION","FROG","MOON","STAR","SNOW","RAIN"],["HUND","BALL","MOND","BAUM","HAUS","TIER","WOLF","BROT","ZAHN"]),w=pick(L),s=rnd(2,5),c=[...w].map(l=>String.fromCharCode((l.charCodeAt(0)-65+s)%26+65)).join("");
   const q=textQ(`Secret code: every letter was moved ${s} places forward in the alphabet, so A became ${String.fromCharCode(65+s)}. After Z comes A. What does ${c} mean?`,`Geheimschrift: Jeder Buchstabe wurde im Alphabet um ${s} Stellen nach vorn geschoben, also zum Beispiel A zu ${String.fromCharCode(65+s)}. Nach Z kommt A. Was heißt ${c}?`,w,shuffle(L.filter(v=>v!=w)));return q},
  ()=>{const a=rnd(2,9),b=rnd(2,9),c=rnd(2,9),d=rnd(2,9);return ask(`A robot calculates like this: a ★ b = a × b + a. What is ${a} ★ ${b} + ${c} ★ ${d}? Work out the stars first.`,`Ein Roboter rechnet so: a ★ b = a × b + a. Was ist ${a} ★ ${b} + ${c} ★ ${d}? Rechne zuerst die Sterne aus.`,a*b+a+c*d+c,[])});
 if(code=="prob4")return k(
  ()=>{const r=rnd(1,7),b=rnd(1,7),g=rnd(1,5),n=r+b+g;return textQ(`A bag holds ${r} red, ${b} blue and ${g} green balls. You take one without looking. How likely is a red one?`,`In einem Beutel sind ${r} rote, ${b} blaue und ${g} grüne Kugeln. Du ziehst eine, ohne hinzusehen. Wie wahrscheinlich ist eine rote?`,fr(r,n),[fr(r,b+g),fr(b,n),fr(g,n),fr(1,n),fr(r+1,n),fr(r,n+1)].filter(x=>x!==fr(r,n)))},
  ()=>{const s=rnd(3,11);return ask(`You throw a red and a blue dice. In how many different ways can you get ${s} in total?`,`Du wirfst einen roten und einen blauen Würfel. Auf wie viele verschiedene Arten kannst du zusammen ${s} bekommen?`,6-Math.abs(7-s),[])},
  ()=>{const n=pick([5,6,8,10]),r=rnd(1,n-1),m=rnd(4,20);return ask(`A wheel has ${n} equal fields, ${r} of them win. It is turned ${n*m} times. About how many wins do you expect?`,`Ein Glücksrad hat ${n} gleich große Felder, ${r} davon gewinnen. Es wird ${n*m}-mal gedreht. Mit wie vielen Gewinnen rechnest du ungefähr?`,r*m,[])},
  ()=>{const [en,de,c]=pick([["an even number","eine gerade Zahl",3],["a number bigger than 4","eine Zahl größer als 4",2],["a prime number","eine Primzahl",3],["a number smaller than 6","eine Zahl kleiner als 6",5],["a number that can be divided by 3","eine durch 3 teilbare Zahl",2]]);return textQ(`You throw one dice. How likely is ${en}?`,`Du wirfst einen Würfel. Wie wahrscheinlich ist ${de}?`,fr(c,6),shuffle(["1/6","1/3","1/2","2/3","5/6"].filter(x=>x!==fr(c,6))))});
 if(code=="convert4")return k(
  ()=>{const m=rnd(1,9);return ask(`How many km/h are ${m*5} metres per second?`,`Wie viele km/h sind ${m*5} Meter pro Sekunde?`,m*18,[])},
  ()=>{const m=rnd(1,8);return ask(`A car drives at ${m*18} km/h. How many metres does it travel in one second?`,`Ein Auto fährt ${m*18} km/h. Wie viele Meter schafft es in einer Sekunde?`,m*5,[])},
  ()=>{const n=rnd(3,19);return ask(`How many seconds are ${dec(n/2)} hours?`,`Wie viele Sekunden sind ${dec(n/2)} Stunden?`,n*1800,[])},
  ()=>{const n=rnd(11,95);return ask(`How many litres are ${dec(n/10)} m³? One m³ is 1000 litres.`,`Wie viele Liter sind ${dec(n/10)} m³? Ein m³ sind 1000 Liter.`,n*100,[])},
  ()=>{const n=rnd(11,95);return ask(`How many cm² are ${dec(n/10)} m²?`,`Wie viele cm² sind ${dec(n/10)} m²?`,n*1000,[])},
  ()=>{const d=rnd(2,6),h=rnd(1,23);return ask(`How many minutes are ${d} days and ${h} hours?`,`Wie viele Minuten sind ${d} Tage und ${h} Stunden?`,(d*24+h)*60,[])});
 if(code=="puzzle4")return k(
  ()=>{const h=rnd(1,11),m=pick([0,30]),d=Math.abs(30*h+m/2-6*m),a=Math.min(d,360-d);return ask(`It is ${h}:${m||"00"}. How big is the smaller angle between the two hands of the clock (in °)?`,`Es ist ${h}:${m||"00"} Uhr. Wie groß ist der kleinere Winkel zwischen den beiden Uhrzeigern (in °)?`,a,[])},
  ()=>{const n=pick([30,40,50,60,80,100,120]),g=rnd(1,9);let c=0;for(let i=1;i<=n;i++)c+=String(i).split(String(g)).length-1;return ask(`You write down all numbers from 1 to ${n}. How many times do you write the digit ${g}?`,`Du schreibst alle Zahlen von 1 bis ${n} auf. Wie oft schreibst du die Ziffer ${g}?`,c,[])},
  ()=>{const c=rnd(8,14),y=rnd(21-c,24-c),f=2*c+y;return ask(`${nm} is ${c}, the mother is ${f}. In how many years will she be exactly twice as old as ${nm}?`,`${nm} ist ${c}, die Mutter ist ${f}. In wie vielen Jahren ist sie genau doppelt so alt wie ${nm}?`,y,[])},
  ()=>{const c=rnd(3,7),p=rnd(2,4);return ask(`In a dark drawer there are many socks in ${c} colours. How many do you have to take out to be sure that ${p} have the same colour?`,`In einer dunklen Schublade liegen viele Socken in ${c} Farben. Wie viele musst du herausnehmen, damit sicher ${p} die gleiche Farbe haben?`,c*(p-1)+1,[])},
  ()=>{const n=pick([10,12,15,20,24,30,40,50,100]);return ask(`What is 1 + 2 + 3 + … + ${n}? There is a trick: put the first and the last number together.`,`Was ist 1 + 2 + 3 + … + ${n}? Es gibt einen Trick: Nimm immer die erste und die letzte Zahl zusammen.`,n*(n+1)/2,[])},
  ()=>{const n=rnd(5,12);return ask(`At a party everybody shakes hands once with everybody else. There are ${n*(n-1)/2} handshakes. How many people are there?`,`Auf einer Feier gibt jeder jedem einmal die Hand. Das sind ${n*(n-1)/2} Handschläge. Wie viele Leute sind da?`,n,[])},
  ()=>{const [a,b,r]=pick([[3,6,2],[4,12,3],[6,12,4],[10,15,6],[12,24,8],[20,30,12],[5,20,4],[6,30,5]]);return ask(`One tap fills a tub in ${a} minutes, another one in ${b} minutes. How many minutes do both need together?`,`Ein Hahn füllt eine Wanne in ${a} Minuten, ein anderer in ${b} Minuten. Wie viele Minuten brauchen beide zusammen?`,r,[])},
  ()=>{const c=rnd(5,60);return ask(`A bat and a ball cost ${eur(100+2*c)} together. The bat costs exactly €1 more than the ball. How many cents does the ball cost?`,`Ein Schläger und ein Ball kosten zusammen ${eur(100+2*c)}. Der Schläger kostet genau 1 € mehr als der Ball. Wie viele Cent kostet der Ball?`,c,[])});
 if(code=="digits4")return k(
  ()=>{const a=rnd(123,689),b=rnd(123,289),s=String(a),i=rnd(0,2);return fill(`${s.slice(0,i)}?${s.slice(i+1)} + ${b} = ${a+b}`,+s[i])},
  ()=>{const a=rnd(401,989),b=rnd(112,389),s=String(b),i=rnd(0,2);return fill(`${a} − ${s.slice(0,i)}?${s.slice(i+1)} = ${a-b}`,+s[i])},
  ()=>{const a=rnd(12,98),m=rnd(3,9),s=String(a),i=rnd(0,1);return fill(`${s.slice(0,i)}?${s.slice(i+1)} × ${m} = ${a*m}`,+s[i])},
  ()=>{const u=rnd(0,6),d=rnd(1,9-u),z=u+d;return ask(`A number has two digits. They add up to ${z+u}, and the first digit is ${d} bigger than the second. What is the number?`,`Eine Zahl hat zwei Ziffern. Zusammen ergeben sie ${z+u}, und die erste Ziffer ist um ${d} größer als die zweite. Wie heißt die Zahl?`,z*10+u,[])},
  ()=>{const a=rnd(1,8),b=rnd(0,9),r=(9-(a+b+3)%9)%9;if(r==0)return ask("What is the biggest three-digit number that you can divide by 9 and whose digits are all different?","Was ist die größte dreistellige Zahl mit lauter verschiedenen Ziffern, die man durch 9 teilen kann?",981,[]);return ask(`You can divide the number ${a}${b}3? by 9 without a rest. Which digit is the question mark?`,`Die Zahl ${a}${b}3? kann man ohne Rest durch 9 teilen. Welche Ziffer steht für das Fragezeichen?`,r,[])});
 if(code=="shape4")return k(
  ()=>{const b=rnd(3,12)*2,h=rnd(5,19);return ask(`A triangle has a base of ${b} cm and a height of ${h} cm. It is half of a rectangle. What is its area in cm²?`,`Ein Dreieck hat eine Grundseite von ${b} cm und eine Höhe von ${h} cm. Es ist halb so groß wie das Rechteck. Wie groß ist seine Fläche in cm²?`,b*h/2,[])},
  ()=>{const a=rnd(8,25),b=rnd(3,a-1);return ask(`A rectangle has a perimeter of ${2*(a+b)} cm. One side is ${a} cm long. What is its area in cm²?`,`Ein Rechteck hat einen Umfang von ${2*(a+b)} cm. Eine Seite ist ${a} cm lang. Wie groß ist die Fläche in cm²?`,a*b,[])},
  ()=>{const a=rnd(4,16);return ask(`A square has an area of ${a*a} m². How long is the fence all around it (in m)?`,`Ein Quadrat hat eine Fläche von ${a*a} m². Wie lang ist ein Zaun rundherum (in m)?`,4*a,[])},
  ()=>{const a=rnd(3,8),b=rnd(2,6);return ask(`A floor is ${a} m long and ${b} m wide. The tiles are squares with sides of 50 cm. How many tiles are needed?`,`Ein Boden ist ${a} m lang und ${b} m breit. Die Fliesen sind Quadrate mit 50 cm langen Seiten. Wie viele Fliesen braucht man?`,a*b*4,[])},
  ()=>{const a=rnd(6,20),b=rnd(4,12),p=rnd(1,2);return ask(`A pool is ${a} m long and ${b} m wide. A path ${p} m wide goes all around it. How many m² does the path cover?`,`Ein Becken ist ${a} m lang und ${b} m breit. Rundherum führt ein ${p} m breiter Weg. Wie viele m² hat der Weg?`,(a+2*p)*(b+2*p)-a*b,[])},
  ()=>{const a=rnd(3,6),b=rnd(3,6),c=rnd(3,5);return ask(`A big block is ${a} small cubes long, ${b} wide and ${c} high. It is painted red on the outside. How many small cubes have no red side at all?`,`Ein großer Block ist ${a} kleine Würfel lang, ${b} breit und ${c} hoch. Er wird außen rot angemalt. Wie viele kleine Würfel haben gar keine rote Seite?`,(a-2)*(b-2)*(c-2),[])});
 if(code=="story4")return k(
  ()=>{const v=rnd(5,12)*10,w=rnd(4,11)*10,h=rnd(2,5);return ask(`Two trains start ${(v+w)*h} km apart and travel towards each other at ${v} km/h and ${w} km/h. After how many hours do they meet?`,`Zwei Züge starten ${(v+w)*h} km voneinander entfernt und fahren mit ${v} km/h und ${w} km/h aufeinander zu. Nach wie vielen Stunden treffen sie sich?`,h,[])},
  ()=>{const l=rnd(5,9),c=rnd(2,9);return ask(`A car needs ${l} litres of petrol for 100 km. One litre costs €2. How many euros does the petrol for ${c*100} km and back cost?`,`Ein Auto braucht ${l} Liter Benzin für 100 km. Ein Liter kostet 2 €. Wie viele Euro kostet das Benzin für ${c*100} km hin und wieder zurück?`,l*c*4,[])},
  ()=>{const p=pick([40,60,80,120,160,200]),s=pick([10,20,25]),d=pick([4,5,6,7]),r=p-p*s/100+d;return ask(`Football boots cost €${p}. They are ${s}% cheaper today, but sending them costs €${d}. How many euros does ${nm} pay?`,`Fußballschuhe kosten ${p} €. Heute sind sie ${s}% billiger, aber der Versand kostet ${d} €. Wie viele Euro bezahlt ${nm}?`,r,[])},
  ()=>{const m=rnd(2,4),n=rnd(3,5),r=(m+1)*(n+1)-m*n;return ask(`${nm} scored ${m} goals per match on average in ${n} matches. How many goals are needed in the next match for an average of ${m+1}?`,`${nm} hat in ${n} Spielen im Durchschnitt ${m} Tore geschossen. Wie viele Tore sind im nächsten Spiel nötig, damit der Durchschnitt ${m+1} ist?`,r,[])},
  ()=>{const a=rnd(4,12),b=a+rnd(2,9),n=rnd(20,60),x=rnd(5,n-5);return ask(`Children pay €${a} for a concert, adults €${b}. ${n} tickets were sold for €${a*x+b*(n-x)} in total. How many of them were for children?`,`Kinder bezahlen ${a} € für ein Konzert, Erwachsene ${b} €. Es wurden ${n} Karten für zusammen ${a*x+b*(n-x)} € verkauft. Wie viele davon waren für Kinder?`,x,[])},
  ()=>{const w=rnd(2,5),d=rnd(4,9),n=w+rnd(1,4),e=rnd(2,7),r=w*d*e;return ask(`${w} diggers find ${r} bones in ${d} days. How many bones do ${n} diggers find in ${d+2} days if they all work equally fast?`,`${w} Forscher finden in ${d} Tagen ${r} Knochen. Wie viele Knochen finden ${n} Forscher in ${d+2} Tagen, wenn alle gleich schnell arbeiten?`,n*(d+2)*e,[])},
  ()=>{const u=rnd(6,14),f=pick([3,4,5]),s=rnd(2,9),l=(f-1)*u-s;return ask(`${nm} spends 1/${f} of the pocket money on a book and then €${s} on ice cream. €${l} are left. How much pocket money was there (in €)?`,`${nm} gibt 1/${f} vom Taschengeld für ein Buch aus und dann noch ${s} € für Eis. Es bleiben ${l} € übrig. Wie viel Taschengeld war es (in €)?`,f*u,[])});
 /* ---------- level 2 for ages 11 and up ---------- */
 if(code=="pct7")return k(
  ()=>{const p=pick([5,10,15,20,25,30,40,60]),g=rnd(3,20)*20;return ask(`${p}% of a number is ${g*p/100}. What is the number?`,`${p}% einer Zahl sind ${g*p/100}. Wie heißt die Zahl?`,g,[])},
  ()=>{const g=pick([20,25,40,50,80,200]),p=rnd(2,15)*5,v=g*p/100;if(!Number.isInteger(v))return ask(`A class has 25 pupils, 7 of them play an instrument. How many percent is that?`,`Eine Klasse hat 25 Schüler, 7 davon spielen ein Instrument. Wie viel Prozent sind das?`,28,[]);return ask(`A jacket costs €${g}. Its price goes up by €${v}. By how many percent does it go up?`,`Eine Jacke kostet ${g} €. Der Preis steigt um ${v} €. Um wie viel Prozent steigt er?`,p,[])},
  ()=>{const p=pick([10,20,25,30,40]),o=rnd(2,12)*20;return ask(`After a discount of ${p}% a game costs €${o-o*p/100}. How much did it cost before (in €)?`,`Nach einem Rabatt von ${p}% kostet ein Spiel ${o-o*p/100} €. Wie viel hat es vorher gekostet (in €)?`,o,[])},
  ()=>{const g=rnd(1,9)*100,p=pick([10,20,50]),r=g*(100+p)*(100-p)/10000;return ask(`A price of €${g} first goes up by ${p}%, then it goes down by ${p}%. What is the price in the end (in €)?`,`Ein Preis von ${g} € steigt zuerst um ${p}%, danach sinkt er um ${p}%. Wie hoch ist er am Ende (in €)?`,r,[])},
  ()=>{const c=rnd(2,20)*200,p=rnd(1,6),y=rnd(2,4);return ask(`${nm} has €${c} in the bank and gets ${p}% interest a year. The interest is paid out every year. How many euros of interest is that in ${y} years?`,`${nm} hat ${c} € auf der Bank und bekommt ${p}% Zinsen im Jahr. Die Zinsen werden jedes Jahr ausgezahlt. Wie viele Euro Zinsen sind das in ${y} Jahren?`,c*p/100*y,[])});
 if(code=="signed7")return neg(k(
  ()=>{const a=rnd(-15,15)||4,b=rnd(2,15),r=a+b;return sum(`${a} − (-${b})`,r,[a-b,b-a,-r,r+2].filter(v=>v!==r))},
  ()=>{const a=rnd(2,9),b=rnd(2,9),c=rnd(3,30),r=c-a*b;return sum(`-${a} × ${b} + ${c}`,r,[-a*(b+c),a*b+c,-a*b-c,r-2].filter(v=>v!==r))},
  ()=>{const a=rnd(2,12),b=rnd(2,9),s=pick([1,-1]),r=-a*s;return sum(`${-a*b} ÷ ${par(b*s)}`,r,[-r,r-1,r+1,-a-b].filter(v=>v!==r))},
  ()=>{const a=rnd(2,5),r=-(a**3);return sum(`(-${a}) × (-${a}) × (-${a})`,r,[-r,-3*a,a*a,r+a].filter(v=>v!==r))},
  ()=>{const a=rnd(2,9),b=rnd(2,12),c=b+rnd(1,10),r=-a*(b-c);return sum(`-${a} × (${b} − ${c})`,r,[-r,-a*b-c,a*b-c,r+a].filter(v=>v!==r))},
  ()=>{const a=rnd(3,30),b=rnd(3,30),c=rnd(3,30),r=-a-b+c;return sum(`-${a} − ${b} + ${c}`,r,[a-b+c,-a+b+c,-r,-a-b-c].filter(v=>v!==r))}));
 if(code=="eq7"){const x=(rnd(-9,12)||5),c=rnd(1,6),a=c+rnd(1,6);return k(
  ()=>{const b=rnd(-20,20)||7;return neg(find(`${lin(a,b)} = ${lin(c,(a-c)*x+b)}`,x,[-x,x+1,x-1,x+2].filter(v=>v!==x)))},
  ()=>{const d=rnd(1,8);return neg(find(`${a}(x + ${d}) = ${lin(c,(a-c)*x+a*d)}`,x,[-x,x+d,x+1,x-1].filter(v=>v!==x)))},
  ()=>{const b=rnd(2,9),y=rnd(-8,10)||3,d=rnd(1,15);return neg(find(`x ÷ ${b} − ${d} = ${y-d}`,b*y,[y,-b*y,b*(y-d),b*y+b].filter(v=>v!==b*y)))},
  ()=>{const m=rnd(8,40),n=rnd(2,m-1);return ask(`Two numbers add up to ${m+n}. Their difference is ${m-n}. What is the bigger one?`,`Zwei Zahlen ergeben zusammen ${m+n}. Ihr Unterschied ist ${m-n}. Wie heißt die größere?`,m,[])},
  ()=>{const w=rnd(3,15),d=rnd(1,9);return ask(`A rectangle is ${d} cm longer than it is wide. Its perimeter is ${4*w+2*d} cm. How wide is it (in cm)?`,`Ein Rechteck ist ${d} cm länger als breit. Sein Umfang ist ${4*w+2*d} cm. Wie breit ist es (in cm)?`,w,[])})}
 if(code=="terms7"){const a=rnd(3,9),c=rnd(1,a-1),b=rnd(1,12),d=rnd(1,12);return k(
  ()=>textQ("Simplify.","Fasse zusammen.",lin(a+c,b-d),[lin(a+c,b+d),lin(a-c,b-d),lin(a+c,d-b),lin(a+c+1,b-d),(a+b+c)+"x"],`${a}x + ${b} + ${lin(c,0)} − ${d}`),
  ()=>textQ("Simplify.","Fasse zusammen.",lin(a-c,b+d),[lin(a+c,b+d),lin(a-c,b-d),lin(a-c,d-b),lin(a-c+1,b+d)],`${a}x + ${b} − ${lin(c,0)} + ${d}`),
  ()=>textQ("Get rid of the brackets.","Löse die Klammer auf.",lin(a,-a*b),[lin(a,-b),lin(a,a*b),lin(1,-a*b),lin(a+1,-a*b)],`${a}(x − ${b})`),
  ()=>textQ("Get rid of the brackets and simplify.","Löse die Klammer auf und fasse zusammen.",lin(a-c,-b),[lin(a-c,b),lin(a+c,-b),lin(a+c,b),lin(a-c,-b-1)],`${a}x − (${lin(c,b)})`),
  ()=>{const g=rnd(2,7),m=rnd(2,5),n=pick([1,3,5,7].filter(v=>gcd(v,m)==1));return textQ("Write it as a product.","Schreibe es als Produkt.",`${g}(${lin(m,n)})`,[`${g}(${lin(m,g*n)})`,`${g*m}(x + ${n})`,`${g}(${lin(m+1,n)})`,`${g+1}(${lin(m,n)})`].filter(v=>v!==`${g}(${lin(m,n)})`),lin(g*m,g*n))},
  ()=>{const x=rnd(2,9);return ask(`What is ${a}x² − ${b} for x = ${x}?`,`Wie groß ist ${a}x² − ${b} für x = ${x}?`,a*x*x-b>0?a*x*x-b:0,[])})}
 if(code=="frac7")return Math.random()<.65?fracOps(true):k(
  ()=>{const a=rnd(2,12),b=rnd(2,12),r=a*b;return {...sum(`${dec(a/10)} × ${dec(b/10)}`,r,[r*10,r+10,r+1,a+b,r-1].filter(v=>v!==r&&v>0)),show:v=>dec(+(v/100).toFixed(2))}},
  ()=>{const b=rnd(2,9),q=rnd(3,40);return sum(`${dec(+(b*q/10).toFixed(1))} ÷ ${dec(b/10)}`,q,[])},
  ()=>{const d=rnd(3,7),w=rnd(1,4),n=rnd(1,d-1),m=rnd(2,5),t2=(w*d+n)*m;return textQ(`What is ${m} times ${w} and ${n}/${d}?`,`Was ist ${m} mal ${w} und ${n}/${d}?`,fr(t2,d),[fr(t2+1,d),fr(w*m*d+n,d),fr(t2-1,d),fr(t2,d*m)].filter(v=>v!==fr(t2,d)))});
 if(code=="func7")return k(
  ()=>{const a=rnd(2,9),b=rnd(1,15),x=rnd(3,12);return ask(`y = ${lin(a,b)}. What is y when x = ${x}?`,`y = ${lin(a,b)}. Wie groß ist y für x = ${x}?`,a*x+b,[])},
  ()=>{const a=rnd(2,9),b=rnd(1,15),x=rnd(3,12);return ask(`y = ${lin(a,-b)}. For which x is y = ${a*x-b}?`,`y = ${lin(a,-b)}. Für welches x ist y = ${a*x-b}?`,x,[])},
  ()=>{const a=rnd(2,6),b=rnd(1,9),T=[1,2,3].map(x=>`x = ${x} → y = ${a*x+b}`).join(", ");return textQ(`Which rule fits? ${T}`,`Welche Regel passt? ${T}`,"y = "+lin(a,b),["y = "+lin(b,a),"y = "+lin(a+b,0),"y = "+lin(a,b+1),"y = "+lin(a+1,b-1),"y = "+lin(a+1,b)].filter(v=>v!=="y = "+lin(a,b)))},
  ()=>{const b=rnd(3,6),p=rnd(2,4),x=rnd(4,20);return ask(`A taxi costs €${b} at the start and €${p} for every kilometre. ${nm} pays €${b+p*x}. How many km was the ride?`,`Ein Taxi kostet ${b} € Grundpreis und ${p} € pro Kilometer. ${nm} bezahlt ${b+p*x} €. Wie viele km war die Fahrt lang?`,x,[])},
  ()=>{const a=rnd(2,7),x1=rnd(1,4),d=rnd(2,5),y1=rnd(1,15);return ask(`A straight line goes through the points (${x1} | ${y1}) and (${x1+d} | ${y1+a*d}). By how much does y go up when x goes up by 1?`,`Eine Gerade geht durch die Punkte (${x1} | ${y1}) und (${x1+d} | ${y1+a*d}). Um wie viel steigt y, wenn x um 1 größer wird?`,a,[])});
 if(code=="power7")return k(
  ()=>{const b=pick([2,2,3,4,5]),n=b==2?rnd(4,10):b==3?rnd(3,5):rnd(3,4);return {...sum(b+sup(n),b**n,[]),say:W(`What is ${b} to the power of ${n}?`,`Was ist ${b} hoch ${n}?`)}},
  ()=>{const n=rnd(2,5),m=rnd(11,99);return {...sum(`${dec(m/10)} × 10${sup(n)}`,Math.round(m*10**(n-1)),[]),say:W(`What is ${dec(m/10)} times 10 to the power of ${n}?`,`Was ist ${dec(m/10)} mal 10 hoch ${n}?`)}},
  ()=>{const a=pick([2,3,5,7,10]),m=rnd(2,7),n=rnd(2,7);return {...ask(`${a}${sup(m)} × ${a}${sup(n)} = ${a} to the power of …? Type the missing number.`,`${a}${sup(m)} × ${a}${sup(n)} = ${a} hoch …? Tippe die fehlende Zahl.`,m+n,[]),say:W("Which power is missing?","Welche Hochzahl fehlt?")}},
  ()=>{const a=rnd(3,15),b=rnd(2,12);return k(()=>sum(`√${a*a} + √${b*b}`,a+b,[]),()=>sum(`√${a*a} × ${b}²`,a*b*b,[]))},
  ()=>{const a=rnd(3,14),n=a*a+rnd(1,2*a);return ask(`√${n} lies between two whole numbers that are next to each other. What is the smaller one?`,`√${n} liegt zwischen zwei ganzen Zahlen, die direkt nebeneinander liegen. Wie heißt die kleinere?`,a,[])});
 if(code=="stats7"){const L=Array.from({length:5},()=>rnd(3,40)),so=[...L].sort((a,b)=>a-b);return k(
  ()=>ask(`What is the median, the number in the middle, of ${L.join(", ")}?`,`Was ist der Median, also der mittlere Wert, von ${L.join(", ")}?`,so[2],[]),
  ()=>ask(`What is the range, the biggest minus the smallest value, of ${L.join(", ")}?`,`Wie groß ist die Spannweite, also der größte minus der kleinste Wert, von ${L.join(", ")}?`,so[4]-so[0],[]),
  ()=>{const [a,b]=[rnd(14,40),rnd(1,9)],M=shuffle([a-b,a+b,a-b-rnd(1,4),a+b+rnd(1,9)]);return ask(`What is the median of ${M.join(", ")}? With four values it lies halfway between the two in the middle.`,`Was ist der Median von ${M.join(", ")}? Bei vier Werten liegt er genau zwischen den beiden mittleren.`,a,[])},
  ()=>{const m=rnd(16,40),o=[m-rnd(1,8),m+rnd(1,8),m-rnd(1,6),m+rnd(1,6)],x=5*m-o.reduce((a,b)=>a+b);return ask(`The average of five numbers is ${m}. Four of them are ${o.join(", ")}. What is the fifth?`,`Der Durchschnitt von fünf Zahlen ist ${m}. Vier davon sind ${o.join(", ")}. Wie heißt die fünfte?`,x,[])})}
 if(code=="prob7")return k(
  ()=>{const r=rnd(2,6),b=rnd(2,6),n=r+b,A=fr(r*(r-1),n*(n-1));return textQ(`A bag holds ${r} red and ${b} blue balls. You take two, one after the other, and do not put the first one back. How likely are two red ones?`,`In einem Beutel sind ${r} rote und ${b} blaue Kugeln. Du ziehst nacheinander zwei und legst die erste nicht zurück. Wie wahrscheinlich sind zwei rote?`,A,[fr(r*r,n*n),fr(r,n),fr(r-1,n-1),fr(b*(b-1),n*(n-1)),fr(r*b,n*(n-1)),fr(1,n)].filter(v=>v!==A))},
  ()=>{const r=rnd(1,5),b=rnd(2,6),n=r+b,A=fr(r*r,n*n);return textQ(`A bag holds ${r} red and ${b} blue balls. You take one, put it back and take one again. How likely is red both times?`,`In einem Beutel sind ${r} rote und ${b} blaue Kugeln. Du ziehst eine, legst sie zurück und ziehst noch einmal. Wie wahrscheinlich ist zweimal Rot?`,A,[fr(r,n),fr(2*r,n),fr(r,n*n),fr(b*b,n*n),fr(r*b,n*n)].filter(v=>v!==A))},
  ()=>{const n=rnd(3,8);return ask(`You throw a coin ${n} times and write down heads or tails each time. How many different results are possible?`,`Du wirfst eine Münze ${n}-mal und schreibst jedes Mal Kopf oder Zahl auf. Wie viele verschiedene Ergebnisse sind möglich?`,2**n,[])},
  ()=>{const p=rnd(3,18)*5;return ask(`The chance of rain is ${p}%. What is the chance that it stays dry (in %)?`,`Die Regenwahrscheinlichkeit ist ${p}%. Wie wahrscheinlich bleibt es trocken (in %)?`,100-p,[])},
  ()=>{const s=pick([2,3,4,5,6,7,8,9,10,11,12]),c=6-Math.abs(7-s);return textQ(`You throw two dice. How likely is a total of ${s}?`,`Du wirfst zwei Würfel. Wie wahrscheinlich ist die Summe ${s}?`,fr(c,36),shuffle([1,2,3,4,5,6].map(v=>fr(v,36)).concat("1/11").filter(v=>v!==fr(c,36))))},
  ()=>{const n=rnd(3,6);let r=1;for(let i=2;i<=n;i++)r*=i;return ask(`In how many different orders can ${n} people stand in a queue?`,`In wie vielen verschiedenen Reihenfolgen können ${n} Leute in einer Schlange stehen?`,r,[])});
 if(code=="angle7")return k(
  ()=>{const a=rnd(20,80);return ask(`A triangle has two equal sides. The angle between them is ${180-2*a}°. How big is each of the other two angles (in °)?`,`Ein Dreieck hat zwei gleich lange Seiten. Der Winkel dazwischen ist ${180-2*a}°. Wie groß ist jeder der beiden anderen Winkel (in °)?`,a,[])},
  ()=>{const n=rnd(5,10);return ask(`What do all the inside angles of a shape with ${n} corners add up to (in °)? Cut it into triangles.`,`Wie groß sind alle Innenwinkel eines ${n}-Ecks zusammen (in °)? Zerlege es in Dreiecke.`,(n-2)*180,[])},
  ()=>{const n=pick([5,6,8,9,10,12]);return ask(`All ${n} sides and angles of a shape are equal. How big is one inside angle (in °)?`,`In einem ${n}-Eck sind alle Seiten und Winkel gleich. Wie groß ist ein Innenwinkel (in °)?`,(n-2)*180/n,[])},
  ()=>{const a=rnd(35,85);return ask(`In a parallelogram one angle is ${a}°. How big is the angle next to it (in °)?`,`In einem Parallelogramm ist ein Winkel ${a}° groß. Wie groß ist der Winkel daneben (in °)?`,180-a,[])},
  ()=>{const a=rnd(25,80),b=rnd(25,80);return ask(`Two inside angles of a triangle are ${a}° and ${b}°. How big is the outside angle at the third corner (in °)?`,`Zwei Innenwinkel eines Dreiecks sind ${a}° und ${b}°. Wie groß ist der Außenwinkel an der dritten Ecke (in °)?`,a+b,[])},
  ()=>{const [p,q]=pick([[2,3],[1,2],[3,4],[1,3],[3,2],[2,1],[3,5],[5,3]]),s=180/(p+q+1);if(!Number.isInteger(s))return ask(`The angles of a triangle are in the ratio 2 : 3 : 4. How big is the biggest one (in °)?`,`Die Winkel eines Dreiecks stehen im Verhältnis 2 : 3 : 4. Wie groß ist der größte (in °)?`,80,[]);return ask(`The angles of a triangle are in the ratio 1 : ${p} : ${q}. How big is the biggest one (in °)?`,`Die Winkel eines Dreiecks stehen im Verhältnis 1 : ${p} : ${q}. Wie groß ist der größte (in °)?`,s*Math.max(p,q),[])});
 if(code=="solid7")return k(
  ()=>{const a=rnd(5,20),h=rnd(3,15);return ask(`A parallelogram has a side of ${a} cm. The height on this side is ${h} cm. What is its area in cm²?`,`Ein Parallelogramm hat eine Seite von ${a} cm. Die Höhe auf dieser Seite ist ${h} cm. Wie groß ist die Fläche in cm²?`,a*h,[])},
  ()=>{const a=rnd(6,20),c=rnd(2,a-1),h=rnd(2,8)*2;return ask(`In a trapezium the two parallel sides are ${a} cm and ${c} cm long. They are ${h} cm apart. What is its area in cm²?`,`In einem Trapez sind die parallelen Seiten ${a} cm und ${c} cm lang. Ihr Abstand ist ${h} cm. Wie groß ist die Fläche in cm²?`,(a+c)*h/2,[])},
  ()=>{const g=rnd(3,10)*2,h=rnd(3,9),l=rnd(5,15);return ask(`A tent is a prism. Its front is a triangle with a base of ${g} dm and a height of ${h} dm, and it is ${l} dm long. What is its volume in dm³?`,`Ein Zelt ist ein Prisma. Vorn ist es ein Dreieck mit ${g} dm Grundseite und ${h} dm Höhe, und es ist ${l} dm lang. Wie groß ist das Volumen in dm³?`,g*h/2*l,[])},
  ()=>{const a=rnd(2,9);return ask(`A cube has a volume of ${a**3} cm³. How long is one edge (in cm)?`,`Ein Würfel hat ein Volumen von ${a**3} cm³. Wie lang ist eine Kante (in cm)?`,a,[])},
  ()=>{const a=rnd(3,12),b=rnd(2,9),c=rnd(2,9);return ask(`A box is ${a} cm long, ${b} cm wide and ${c} cm high. How much paper covers all six sides (in cm²)?`,`Eine Schachtel ist ${a} cm lang, ${b} cm breit und ${c} cm hoch. Wie viel Papier bedeckt alle sechs Seiten (in cm²)?`,2*(a*b+b*c+a*c),[])},
  ()=>{const d=rnd(1,8)*50;return ask(`A round pond is ${d} m across. How long is the way around it (in m)? Use 3.14 for π.`,`Ein runder Teich hat einen Durchmesser von ${d} m. Wie lang ist der Weg rundherum (in m)? Rechne mit 3,14 für π.`,Math.round(d*3.14),[])});
 return k( /* story7 */
  ()=>{const p=rnd(1,4),x=rnd(4,15),b=rnd(5,12),q=p+rnd(1,4);return ask(`Gym A costs €${b+(q-p)*x} once and then €${p} per visit. Gym B costs €${b} once and €${q} per visit. After how many visits do both cost the same?`,`Studio A kostet einmalig ${b+(q-p)*x} € und dann ${p} € pro Besuch. Studio B kostet einmalig ${b} € und ${q} € pro Besuch. Nach wie vielen Besuchen kosten beide gleich viel?`,x,[])},
  ()=>{const v=rnd(3,6),h=rnd(1,4),w=v*rnd(2,4),t2=v*h/(w-v);if(!Number.isInteger(t2))return ask(`${nm} walks at 4 km/h. Two hours later a friend follows by bike at 12 km/h. After how many km does the friend catch up?`,`${nm} wandert mit 4 km/h los. Zwei Stunden später fährt ein Freund mit 12 km/h hinterher. Nach wie vielen km holt er auf?`,12,[]);return ask(`${nm} walks at ${v} km/h. ${h} h later a friend follows by bike at ${w} km/h. How many hours does the friend need to catch up?`,`${nm} wandert mit ${v} km/h los. ${h} h später fährt ein Freund mit ${w} km/h hinterher. Wie viele Stunden braucht er, bis er aufgeholt hat?`,t2,[])},
  ()=>{const w=rnd(2,6),d=rnd(2,5)*4;return ask(`${w} painters need ${d} days for a school. After ${d/2} days just as many painters join them. How many days does the whole job take?`,`${w} Maler brauchen für eine Schule ${d} Tage. Nach ${d/2} Tagen kommen noch einmal so viele Maler dazu. Wie viele Tage dauert die ganze Arbeit?`,d/2+d/4,[])},
  ()=>{const a=rnd(1,4),b=rnd(1,4)+a,u=rnd(6,25);return ask(`${nm} and a friend share €${(a+b)*u} in the ratio ${a} : ${b}. How many euros does the friend get, who has the bigger part?`,`${nm} und ein Freund teilen ${(a+b)*u} € im Verhältnis ${a} : ${b}. Wie viele Euro bekommt der Freund, der den größeren Teil hat?`,b*u,[])},
  ()=>{const f=rnd(4,9)*50,p=pick([4,6]),n=pick([6,8,10,12,15].filter(v=>v*f%p==0&&v!=p));return ask(`For ${p} pizzas you need ${f} g of flour. How many grams do you need for ${n} pizzas?`,`Für ${p} Pizzen braucht man ${f} g Mehl. Wie viele Gramm braucht man für ${n} Pizzen?`,n*f/p,[])},
  ()=>{const s=rnd(2,9)*100,p=pick([10,20,25]),q=pick([10,20]),r=s*(100-p)*(100-q)/10000;if(!Number.isInteger(r))return ask(`A guitar costs €200. First it gets 25% cheaper, then another 20% cheaper. What does it cost in the end (in €)?`,`Eine Gitarre kostet 200 €. Zuerst wird sie 25% billiger, dann noch einmal 20% billiger. Was kostet sie am Ende (in €)?`,120,[]);return ask(`A concert ticket for €${s} gets ${p}% cheaper, then the new price drops by another ${q}%. What does it cost in the end (in €)?`,`Eine Konzertkarte für ${s} € wird ${p}% billiger, dann sinkt der neue Preis noch einmal um ${q}%. Was kostet sie am Ende (in €)?`,r,[])},
  ()=>{const a=rnd(9,30),c=rnd(3,8);return ask(`Three friends are ${a*3+c} years old together. Two are the same age, the third one is ${c} years older. How old is the third one?`,`Drei Freunde sind zusammen ${a*3+c} Jahre alt. Zwei sind gleich alt, der dritte ist ${c} Jahre älter. Wie alt ist der dritte?`,a+c,[])});
}
return {MORE4,TEEN,moreQ};
};
