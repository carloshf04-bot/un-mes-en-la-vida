// Texturas PBR procedurales (color, rugosidad y normales) dibujadas en un canvas: sin descargas ni licencias.
// Todas son deterministas (misma semilla → misma textura), para que cada fotograma salga igual.
import * as THREE from "three";

const cache = new Map<string, PBR>();
export type PBR = { map: THREE.Texture; roughnessMap: THREE.Texture; normalMap: THREE.Texture; aoMap?: THREE.Texture };

// ruido de valor 2D con semilla, en mosaico (se repite sin costuras)
const rnd = (s: number) => {
  let x = s | 0;
  return () => {
    x = (x + 0x6d2b79f5) | 0;
    let t = Math.imul(x ^ (x >>> 15), 1 | x);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};
const ruido = (n: number, celdas: number, semilla: number) => {
  const r = rnd(semilla);
  const g = new Float32Array(celdas * celdas).map(() => r());
  const out = new Float32Array(n * n);
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      const fx = (x / n) * celdas, fy = (y / n) * celdas;
      const x0 = Math.floor(fx), y0 = Math.floor(fy);
      const tx = fx - x0, ty = fy - y0;
      const sx = tx * tx * (3 - 2 * tx), sy = ty * ty * (3 - 2 * ty);
      const v = (i: number, j: number) => g[((j % celdas) * celdas + (i % celdas))];
      const a = v(x0, y0) + (v(x0 + 1, y0) - v(x0, y0)) * sx;
      const b = v(x0, y0 + 1) + (v(x0 + 1, y0 + 1) - v(x0, y0 + 1)) * sx;
      out[y * n + x] = a + (b - a) * sy;
    }
  return out;
};
const fbm = (n: number, base: number, oct: number, semilla: number) => {
  const out = new Float32Array(n * n);
  let amp = 0.5, tot = 0;
  for (let o = 0; o < oct; o++) {
    const r = ruido(n, base << o, semilla + o * 101);
    for (let i = 0; i < out.length; i++) out[i] += r[i] * amp;
    tot += amp;
    amp *= 0.5;
  }
  for (let i = 0; i < out.length; i++) out[i] /= tot;
  return out;
};

const lienzo = (n: number) => {
  const c = document.createElement("canvas");
  c.width = c.height = n;
  return c;
};
const aTextura = (c: HTMLCanvasElement, color: boolean, rep: [number, number]) => {
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(rep[0], rep[1]);
  t.anisotropy = 8;
  t.colorSpace = color ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  t.needsUpdate = true;
  return t;
};
// mapa de normales a partir de una altura (Sobel)
const normales = (h: Float32Array, n: number, fuerza: number) => {
  const c = lienzo(n);
  const ctx = c.getContext("2d")!;
  const img = ctx.createImageData(n, n);
  const H = (x: number, y: number) => h[((y + n) % n) * n + ((x + n) % n)];
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      const dx = (H(x + 1, y) - H(x - 1, y)) * fuerza;
      const dy = (H(x, y + 1) - H(x, y - 1)) * fuerza;
      const l = Math.hypot(dx, dy, 1);
      const i = (y * n + x) * 4;
      img.data[i] = ((-dx / l) * 0.5 + 0.5) * 255;
      img.data[i + 1] = ((dy / l) * 0.5 + 0.5) * 255;
      img.data[i + 2] = ((1 / l) * 0.5 + 0.5) * 255;
      img.data[i + 3] = 255;
    }
  ctx.putImageData(img, 0, 0);
  return c;
};
const pintar = (n: number, f: (x: number, y: number, i: number) => [number, number, number]) => {
  const c = lienzo(n);
  const ctx = c.getContext("2d")!;
  const img = ctx.createImageData(n, n);
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      const i = y * n + x;
      const [r, g, b] = f(x, y, i);
      img.data[i * 4] = Math.max(0, Math.min(255, r));
      img.data[i * 4 + 1] = Math.max(0, Math.min(255, g));
      img.data[i * 4 + 2] = Math.max(0, Math.min(255, b));
      img.data[i * 4 + 3] = 255;
    }
  ctx.putImageData(img, 0, 0);
  return c;
};
const gris = (n: number, f: (i: number) => number) => pintar(n, (_x, _y, i) => { const v = f(i) * 255; return [v, v, v]; });

// --- materiales ---

// tablas de madera pintadas de blanco (laboratorio de Menlo Park): tablas solapadas en horizontal, pintura gastada
const tablasBlancas = (rep: [number, number]): PBR => {
  const n = 512, filas = 8;
  const veta = fbm(n, 4, 5, 11);
  const manchas = fbm(n, 3, 4, 23);
  const alto = new Float32Array(n * n);
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      const f = ((y / n) * filas) % 1; // posición dentro de la tabla
      const solape = f < 0.08 ? f / 0.08 : 1 - (f - 0.08) * 0.25; // borde inferior de la tabla de arriba
      alto[y * n + x] = solape * 0.8 + veta[y * n + x] * 0.12;
    }
  const color = pintar(n, (_x, y, i) => {
    const f = ((y / n) * filas) % 1;
    const sombra = f < 0.08 ? 0.55 + f * 5 : 1;
    const sucio = 0.9 + manchas[i] * 0.1 - Math.max(0, veta[i] - 0.6) * 0.15;
    const v = 232 * sombra * sucio;
    return [v, v * 0.985, v * 0.95];
  });
  const rug = gris(n, (i) => 0.55 + manchas[i] * 0.3);
  return { map: aTextura(color, true, rep), roughnessMap: aTextura(rug, false, rep), normalMap: aTextura(normales(alto, n, 6), false, rep) };
};

// barro con charcos (camino de tierra): albedo oscuro, la rugosidad baja donde hay agua
const barro = (rep: [number, number]): PBR => {
  const n = 512;
  const base = fbm(n, 4, 6, 31);
  const piedras = fbm(n, 16, 3, 47);
  const surcos = new Float32Array(n * n);
  const roderas = fbm(n, 2, 3, 37);
  for (let i = 0; i < n * n; i++) surcos[i] = Math.max(0, roderas[i] - 0.55) * 0.8;
  const alto = new Float32Array(n * n).map((_, i) => base[i] * 0.6 + piedras[i] * 0.3 - surcos[i]);
  const color = pintar(n, (_x, _y, i) => {
    const charco = alto[i] < 0.28 ? 0.55 : 1;
    const v = (36 + base[i] * 30 + piedras[i] * 10) * charco;
    return [v * 0.92, v * 0.82, v * 0.7];
  });
  const rug = gris(n, (i) => Math.min(0.95, Math.max(0.18, 0.25 + (alto[i] - 0.25) * 1.6 + piedras[i] * 0.15)));
  return { map: aTextura(color, true, rep), roughnessMap: aTextura(rug, false, rep), normalMap: aTextura(normales(alto, n, 4), false, rep) };
};

// tejado de tejuelas de madera oscura
const tejuelas = (rep: [number, number]): PBR => {
  const n = 512, filas = 10, cols = 12;
  const veta = fbm(n, 8, 4, 53);
  const r = rnd(59);
  const tono = Array.from({ length: filas * cols * 2 }, () => r());
  const alto = new Float32Array(n * n);
  const color = pintar(n, (x, y, i) => {
    const fy = (y / n) * filas, fila = Math.floor(fy), f = fy - fila;
    const fx = (x / n) * cols + (fila % 2) * 0.5, col = Math.floor(fx), g = fx - col;
    const borde = g < 0.04 || f < 0.06 ? 0.45 : 1;
    alto[i] = (1 - f) * 0.6 + (g < 0.04 ? -0.3 : 0) + veta[i] * 0.1;
    const t = 0.65 + tono[(fila * cols + col) % tono.length] * 0.35;
    const v = 62 * t * borde * (0.85 + veta[i] * 0.3);
    return [v, v * 0.9, v * 0.85];
  });
  const rug = gris(n, (i) => 0.5 + veta[i] * 0.3);
  return { map: aTextura(color, true, rep), roughnessMap: aTextura(rug, false, rep), normalMap: aTextura(normales(alto, n, 5), false, rep) };
};

// madera vieja sin pintar (postes, tablones, mesas)
const madera = (rep: [number, number], tinte: [number, number, number] = [1, 0.78, 0.55]): PBR => {
  const n = 256;
  const veta = new Float32Array(n * n);
  const ondas = fbm(n, 2, 3, 71);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) veta[y * n + x] = 0.5 + 0.5 * Math.sin((x / n) * 60 + ondas[y * n + x] * 12);
  const fino = fbm(n, 32, 2, 79);
  const color = pintar(n, (_x, _y, i) => {
    const v = 70 + veta[i] * 40 + fino[i] * 25;
    return [v * tinte[0], v * tinte[1], v * tinte[2]];
  });
  const rug = gris(n, (i) => 0.6 + veta[i] * 0.25);
  const alto = new Float32Array(n * n).map((_, i) => veta[i] * 0.3 + fino[i] * 0.2);
  return { map: aTextura(color, true, rep), roughnessMap: aTextura(rug, false, rep), normalMap: aTextura(normales(alto, n, 3), false, rep) };
};

// ladrillo rojo con llagas de mortero
const ladrillo = (rep: [number, number]): PBR => {
  const n = 512, filas = 16, cols = 8;
  const fino = fbm(n, 24, 3, 83);
  const r = rnd(89);
  const tonos = Array.from({ length: 400 }, () => r());
  const alto = new Float32Array(n * n);
  const color = pintar(n, (x, y, i) => {
    const fy = (y / n) * filas, fila = Math.floor(fy), f = fy - fila;
    const fx = (x / n) * cols + (fila % 2) * 0.5, col = Math.floor(fx), g = fx - col;
    const junta = f < 0.1 || g < 0.05;
    alto[i] = junta ? 0 : 0.8 + fino[i] * 0.2;
    if (junta) return [150 + fino[i] * 30, 145 + fino[i] * 30, 135 + fino[i] * 30];
    const t = 0.75 + tonos[(fila * 13 + col) % 400] * 0.35;
    return [150 * t * (0.85 + fino[i] * 0.3), 62 * t, 45 * t];
  });
  const rug = gris(n, (i) => (alto[i] === 0 ? 0.95 : 0.8));
  return { map: aTextura(color, true, rep), roughnessMap: aTextura(rug, false, rep), normalMap: aTextura(normales(alto, n, 5), false, rep) };
};

// suelo de tablas de pino del laboratorio
const tarima = (rep: [number, number]): PBR => {
  const n = 512, tablas = 8;
  const veta = fbm(n, 3, 5, 97);
  const r = rnd(101);
  const tonos = Array.from({ length: 64 }, () => r());
  const alto = new Float32Array(n * n);
  const color = pintar(n, (x, y, i) => {
    const fx = (x / n) * tablas, t = Math.floor(fx), g = fx - t;
    const junta = g < 0.03;
    alto[i] = junta ? 0 : 0.7 + veta[i] * 0.2;
    const k = (0.7 + tonos[(t * 7 + Math.floor((y / n) * 2 + t * 0.5)) % 64] * 0.4) * (junta ? 0.4 : 1);
    const v = (110 + Math.sin(y / 3 + veta[i] * 6) * 8 + veta[i] * 20) * k;
    return [v * 1.05, v * 0.78, v * 0.5];
  });
  const rug = gris(n, (i) => 0.55 + veta[i] * 0.2);
  return { map: aTextura(color, true, rep), roughnessMap: aTextura(rug, false, rep), normalMap: aTextura(normales(alto, n, 4), false, rep) };
};

// paño de lana (abrigos y levitas): trama fina
const pano = (rep: [number, number]): PBR => {
  const n = 256;
  const fino = fbm(n, 64, 2, 107);
  const alto = new Float32Array(n * n);
  const color = pintar(n, (x, y, i) => {
    const trama = (Math.sin(x * 1.6) * Math.sin(y * 1.6)) * 0.5 + 0.5;
    alto[i] = trama * 0.5 + fino[i] * 0.5;
    const v = 200 + trama * 30 + fino[i] * 25;
    return [v, v, v];
  });
  const rug = gris(n, () => 0.92);
  return { map: aTextura(color, true, rep), roughnessMap: aTextura(rug, false, rep), normalMap: aTextura(normales(alto, n, 2), false, rep) };
};

export const textura = (tipo: "tablas" | "barro" | "tejuelas" | "madera" | "ladrillo" | "tarima" | "pano", rep: [number, number] = [1, 1]): PBR => {
  const k = `${tipo}:${rep.join("x")}`;
  if (!cache.has(k)) {
    const t = tipo === "tablas" ? tablasBlancas(rep) : tipo === "barro" ? barro(rep) : tipo === "tejuelas" ? tejuelas(rep) : tipo === "madera" ? madera(rep) : tipo === "ladrillo" ? ladrillo(rep) : tipo === "tarima" ? tarima(rep) : pano(rep);
    cache.set(k, t);
  }
  return cache.get(k)!;
};

export const materialPBR = (tipo: Parameters<typeof textura>[0], rep: [number, number], extra: THREE.MeshStandardMaterialParameters = {}) => {
  const t = textura(tipo, rep);
  return new THREE.MeshStandardMaterial({ map: t.map, roughnessMap: t.roughnessMap, normalMap: t.normalMap, roughness: 1, metalness: 0, ...extra });
};
