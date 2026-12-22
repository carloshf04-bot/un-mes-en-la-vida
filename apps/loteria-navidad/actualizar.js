// Baja el feed y escribe datos.json (para la página) y loteria.html (versión de un solo archivo que se actualiza sola).
const fs = require("fs"), {execFileSync} = require("child_process"), {leerFeed} = require("./premios.js");
const F = "https://api-loteria.pabloclementeperez.com/output/", en = f => __dirname + "/" + f;
const baja = f => JSON.parse(execFileSync("curl", ["-sSfL", "-m", "25", F + f], {encoding: "utf8"}));
const d = leerFeed(baja("LoteriaNavidad.json"), baja("LoteriaNavidadResumen.json"));
let v = {mayores: [], pedrea: []}; try { v = JSON.parse(fs.readFileSync(en("datos.json"))); } catch {}
if (d.pedrea.length < v.pedrea.length || d.mayores.length < v.mayores.length) throw Error("El feed trae menos premios que antes: no se toca datos.json");
const cambia = JSON.stringify([d.mayores, d.pedrea]) !== JSON.stringify([v.mayores, v.pedrea]);
fs.writeFileSync(en("datos.json"), JSON.stringify(d));
fs.writeFileSync(en("loteria.html"), fs.readFileSync(en("index.html"), "utf8").replace('<script src="premios.js"></script>', () => "<script>" + fs.readFileSync(en("premios.js"), "utf8") + "</script>"));
console.log(JSON.stringify({cambia, hora: new Date(d.actualizado).toISOString(), pedrea: d.pedrea.length, completa: d.completa, mayores: d.mayores.map(p => p.cat + " " + p.num)}));
