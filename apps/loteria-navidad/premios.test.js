const a=require("assert"),{CATS,premiosDe,importe}=require("./premios.js");
const m=[["gordo","12345"],["segundo","00000"],["tercero","70999"],["cuarto","33300"],["cuarto","44400"],["quinto","55555"]].map(([cat,num])=>({cat,num}));
const s=n=>premiosDe(n,m,new Set(["12346"])).reduce((x,y)=>x+y.eur,0);
a.equal(s("12345"),400000);a.equal(s("12346"),2000+100+100);a.equal(s("99999"),1250+100);
a.equal(s("00001"),1350);a.equal(s("71000"),960+100);a.equal(s("88845"),120);a.equal(s("88885"),20);a.equal(s("55556"),0);
a.equal(importe([{eur:400000}],20).neto,328000);a.equal(importe([{eur:400000}],5).neto,82000);
// Recuento oficial de premios: 15.304 por serie (13 grandes + 1.794 de pedrea + resto)
let c=0;for(let i=0;i<1e5;i++)c+=premiosDe(String(i).padStart(5,"0"),m,new Set).length;
a.equal(c+1794+7,15304);console.log("ok");
