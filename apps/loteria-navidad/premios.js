// Reglas de la Lotería de Navidad 2026. Importes por décimo (20 €).
const CATS = {
  gordo:   {nombre:"El Gordo",       total:1, decimo:400000, aprox:2000},
  segundo: {nombre:"Segundo premio", total:1, decimo:125000, aprox:1250},
  tercero: {nombre:"Tercer premio",  total:1, decimo:50000,  aprox:960},
  cuarto:  {nombre:"Cuarto premio",  total:2, decimo:20000},
  quinto:  {nombre:"Quinto premio",  total:8, decimo:6000}
};
const PEDREA_TOTAL = 1794, PEDREA_DECIMO = 100, EXENTO = 40000;
const vecino = (n, d) => String((+n + d + 100000) % 100000).padStart(5, "0");

// Devuelve todos los premios que acumula un número con lo que ha salido hasta ahora.
function premiosDe(num, mayores, pedrea) {
  const r = [], add = (txt, eur) => r.push({txt, eur});
  for (const p of mayores) {
    const c = CATS[p.cat];
    if (!c) continue;
    if (p.num === num) { add(c.nombre, c.decimo); continue; }
    const de = p.cat === "gordo" ? "del Gordo" : "del " + c.nombre.toLowerCase();
    if (c.aprox && (vecino(p.num, 1) === num || vecino(p.num, -1) === num)) add("Aproximación " + de, c.aprox);
    if (p.cat !== "quinto" && p.num.slice(0, 3) === num.slice(0, 3)) add("Centena " + de, 100);
    if (c.aprox && p.num.slice(3) === num.slice(3)) add("Dos últimas cifras " + de, 100);
    if (p.cat === "gordo" && p.num[4] === num[4]) add("Reintegro", 20);
  }
  if (pedrea.has(num)) add("Pedrea", PEDREA_DECIMO);
  return r;
}
// Bruto y neto según los euros jugados: tributa al 20 % lo que pase de 40.000 € por décimo.
function importe(lista, euros) {
  const b = lista.reduce((s, x) => s + x.eur, 0), t = Math.max(0, b - EXENTO) * .2, f = euros / 20;
  return {bruto: b * f, impuesto: t * f, neto: (b - t) * f};
}
if (typeof module !== "undefined") module.exports = {CATS, premiosDe, importe, vecino};
