const a=require("assert"),{CATS,premiosDe,importe}=require("./premios.js");
const m=[["gordo","12345"],["segundo","00000"],["tercero","70999"],["cuarto","33300"],["cuarto","44400"],["quinto","55555"]].map(([cat,num])=>({cat,num}));
const s=n=>premiosDe(n,m,new Set(["12346"])).reduce((x,y)=>x+y.eur,0);
a.equal(s("12345"),400000);a.equal(s("12346"),2000+100+100);a.equal(s("99999"),1250+100);
a.equal(s("00001"),1350);a.equal(s("71000"),960+100);a.equal(s("88845"),120);a.equal(s("88885"),20);a.equal(s("55556"),0);
a.equal(importe([{eur:400000}],20).neto,328000);a.equal(importe([{eur:400000}],5).neto,82000);
// Recuento oficial de premios: 15.304 por serie (13 grandes + 1.794 de pedrea + resto)
let c=0;for(let i=0;i<1e5;i++)c+=premiosDe(String(i).padStart(5,"0"),m,new Set).length;
a.equal(c+1794+7,15304);console.log("ok");
{ // El feed: durante el sorteo solo cantados; al final, lista completa con todo sumado.
const {leerFeed}=require("./premios.js"),R={year:2026,error:0,timestamp:1};
[12345,0,70999,33300,44400,55555,55556,55557,55558,55559,55560,55561,55562].forEach((n,i)=>R["numero"+(i+1)]=n);
const may=leerFeed({year:"2026"},R).mayores,g=new Set(may.map(p=>p.num)),P=new Set;
for(let i=7;P.size<1794;i+=53){const n=String(i%1e5).padStart(5,"0");if(!g.has(n))P.add(n)}
const vivo={year:"2026"},fin={year:"2026"};
P.forEach(n=>vivo[+n]="1000");may.forEach(p=>vivo[+p.num]=CATS[p.cat].decimo*10+"");
for(let i=0;i<1e5;i++){const n=String(i).padStart(5,"0"),t=premiosDe(n,may,P).reduce((x,y)=>x+y.eur,0);if(t)fin[i]=t*10+""}
for(const l of [vivo,fin]){const d=leerFeed(l,R);a.deepEqual(d.pedrea,[...P].sort());a.ok(d.completa)}
// A mitad de sorteo: unos premios altos con sus derivados ya en la lista y otros (el Gordo) todavía sin ellos.
const medio={year:"2026"},con=may.filter(p=>p.cat!=="gordo");
for(let i=0;i<1e5;i++){const n=String(i).padStart(5,"0"),t=premiosDe(n,con,P).reduce((x,y)=>x+y.eur,0);if(t)medio[i]=t*10+""}
medio[12345]="4000000";a.deepEqual(leerFeed(medio,R).pedrea,[...P].sort());
a.throws(()=>leerFeed({year:"2025"},R));console.log("feed ok");}
