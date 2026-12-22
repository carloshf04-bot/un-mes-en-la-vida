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
// Convierte los JSON de api-loteria.pabloclementeperez.com (importes por serie) al formato de la app.
function leerFeed(lista, resumen) {
  if (+lista.year !== 2026 || +resumen.year !== 2026 || +lista.error || +resumen.error) throw Error("El feed no es del sorteo de 2026");
  const mayores = [];
  for (let i = 1; i <= 13; i++) {
    const n = +resumen["numero" + i];
    if (Number.isInteger(n) && n >= 0 && n <= 99999) mayores.push({num: String(n).padStart(5, "0"), cat: i === 1 ? "gordo" : i === 2 ? "segundo" : i === 3 ? "tercero" : i <= 5 ? "cuarto" : "quinto", feed: true});
  }
  const todos = Object.entries(lista).filter(([k]) => /^\d{1,5}$/.test(k)).map(([k, v]) => [k.padStart(5, "0"), +v / 10]);
  // Cuando sale un premio alto, el feed añade también sus centenas, terminaciones y aproximaciones.
  // Se mira premio a premio si ya están (su centena casi entera en la lista) y se restan. El reintegro no cuenta.
  const valor = new Map(todos), grandes = new Set(mayores.map(p => p.num));
  const sumados = mayores.filter(p => {
    let hay = 0;
    for (let i = 0; i < 100; i++) if (valor.has(p.num.slice(0, 3) + String(i).padStart(2, "0"))) hay++;
    return p.cat !== "quinto" && hay >= 90;
  });
  const resto = (n, v) => v - premiosDe(n, sumados, new Set).reduce((s, x) => s + (x.txt === "Reintegro" ? 0 : x.eur), 0);
  const pedrea = todos.filter(([n, v]) => !grandes.has(n) && resto(n, v) >= PEDREA_DECIMO).map(x => x[0]).sort();
  if (pedrea.length > PEDREA_TOTAL) throw Error("Pedrea imposible: " + pedrea.length);
  return {mayores, pedrea, completa: pedrea.length === PEDREA_TOTAL, actualizado: (+resumen.timestamp || 0) * 1000};
}
if (typeof module !== "undefined") module.exports = {CATS, premiosDe, importe, vecino, leerFeed};
