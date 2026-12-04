// Guarda los vídeos terminados en la carpeta videos/ (en la raíz del estudio) con nombres legibles:
//   LARGO <TEMA>.mp4  y  SHORT <TEMA> (1∕4).mp4 … (el «∕» es la barra de división U+2215: «/» no vale en un nombre de archivo)
// El TEMA sale de "tema" en guiones/<slug>.json o, si no está, de oficina/temas.json.
// Uso (desde app/): node scripts/carpeta.mjs <slug> [<slug>…]   ·   node scripts/carpeta.mjs --todos
// Usa enlaces duros (no ocupa espacio de más); si no se puede, copia.
import { existsSync, mkdirSync, readFileSync, readdirSync, linkSync, copyFileSync, rmSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const ESTUDIO = join(dirname(fileURLToPath(import.meta.url)), "..", "..");
const SALIDA = join(ESTUDIO, "salida");
const DEST = join(ESTUDIO, "videos");
const temas = JSON.parse(readFileSync(join(ESTUDIO, "oficina", "temas.json"), "utf8"));

const temaDe = (slug) => {
  const g = join(ESTUDIO, "guiones", `${slug}.json`);
  const t = existsSync(g) ? JSON.parse(readFileSync(g, "utf8")).tema : undefined;
  return (t ?? temas[slug] ?? slug).toUpperCase();
};
const poner = (de, a) => {
  rmSync(a, { force: true });
  try { linkSync(de, a); } catch { copyFileSync(de, a); }
};

let slugs = process.argv.slice(2);
if (slugs[0] === "--todos") slugs = readdirSync(SALIDA).filter((s) => existsSync(join(SALIDA, s, "largo.mp4")));
if (!slugs.length) { console.error("Uso: node scripts/carpeta.mjs <slug> [<slug>…] | --todos"); process.exit(1); }
mkdirSync(DEST, { recursive: true });
for (const slug of slugs) {
  const tema = temaDe(slug);
  const largo = join(SALIDA, slug, "largo.mp4");
  if (!existsSync(largo)) { console.log(`⚠️  ${slug}: no hay largo.mp4`); continue; }
  poner(largo, join(DEST, `LARGO ${tema}.mp4`));
  const dir = join(SALIDA, slug, "shorts");
  const shorts = existsSync(dir) ? readdirSync(dir).filter((f) => /^short-\d+\.mp4$/.test(f)).sort() : [];
  shorts.forEach((f, i) => poner(join(dir, f), join(DEST, `SHORT ${tema} (${i + 1}∕${shorts.length}).mp4`)));
  console.log(`📁 ${slug} → LARGO ${tema} + ${shorts.length} shorts`);
}
