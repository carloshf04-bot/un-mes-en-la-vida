// Decorados 3D de «Un mes en la vida de Thomas Edison» (Menlo Park, diciembre de 1879).
// Geometría construida por código; materiales PBR de texturas.ts; luces emisivas para el bloom.
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { materialPBR } from "./texturas";
import type { Luz } from "./efectos";

const CALIDA = new THREE.Color(1.0, 0.72, 0.38); // filamento de carbón: luz anaranjada

// caja con UV en metros (para que las texturas no se estiren)
export const caja = (w: number, h: number, d: number, x = 0, y = 0, z = 0) => {
  const g = new THREE.BoxGeometry(w, h, d);
  const uv = g.getAttribute("uv") as THREE.BufferAttribute;
  const pos = g.getAttribute("position") as THREE.BufferAttribute;
  const nor = g.getAttribute("normal") as THREE.BufferAttribute;
  for (let i = 0; i < uv.count; i++) {
    const nx = Math.abs(nor.getX(i)), ny = Math.abs(nor.getY(i));
    const px = pos.getX(i), py = pos.getY(i), pz = pos.getZ(i);
    if (nx > 0.5) uv.setXY(i, pz, py);
    else if (ny > 0.5) uv.setXY(i, px, pz);
    else uv.setXY(i, px, py);
  }
  g.translate(x, y, z);
  return g;
};
export const cilindro = (r: number, h: number, x = 0, y = 0, z = 0, lados = 10, r2 = r) => {
  const g = new THREE.CylinderGeometry(r2, r, h, lados);
  g.translate(x, y + h / 2, z);
  return g;
};
export const unir = (gs: THREE.BufferGeometry[], m: THREE.Material) => {
  const mesh = new THREE.Mesh(mergeGeometries(gs.map((g) => (g.index ? g.toNonIndexed() : g))), m);
  mesh.castShadow = mesh.receiveShadow = true;
  return mesh;
};

// ventana: marco, travesaños de la guillotina y cristal con luz cálida del interior
export const ventana = (anchoV: number, altoV: number, enc: boolean, semilla: number) => {
  const g = new THREE.Group();
  const marco: THREE.BufferGeometry[] = [];
  const e = 0.07;
  marco.push(caja(anchoV + e * 2, e, 0.12, 0, altoV / 2 + e / 2, 0.02), caja(anchoV + e * 3, e * 1.4, 0.2, 0, -altoV / 2 - e * 0.7, 0.06));
  marco.push(caja(e, altoV, 0.12, -anchoV / 2 - e / 2, 0, 0.02), caja(e, altoV, 0.12, anchoV / 2 + e / 2, 0, 0.02));
  marco.push(caja(anchoV, 0.045, 0.08, 0, 0, 0.04)); // encuentro de las dos hojas
  for (const f of [-1 / 3, 1 / 3]) marco.push(caja(0.025, altoV, 0.05, (anchoV * f) / 1, 0, 0.035));
  for (const f of [-0.25, 0.25]) marco.push(caja(anchoV, 0.025, 0.05, 0, altoV * f, 0.035));
  marco.push(caja(anchoV * 1.25, 0.06, 0.12, 0, altoV / 2 + e + 0.06, 0.03)); // dintel
  g.add(unir(marco, MAT.molduras()));
  const r = Math.sin(semilla * 91.7) * 0.5 + 0.5;
  const cristal = new THREE.Mesh(
    new THREE.PlaneGeometry(anchoV, altoV),
    new THREE.MeshStandardMaterial({ color: 0x223040, roughness: 0.05, metalness: 0.2, emissive: CALIDA, emissiveIntensity: enc ? 1.1 + r * 1.4 : 0.02 }),
  );
  g.add(cristal);
  return g;
};

// materiales compartidos (se crean una vez)
export const MAT = {
  _c: new Map<string, THREE.Material>(),
  c(k: string, f: () => THREE.Material) { if (!this._c.has(k)) this._c.set(k, f()); return this._c.get(k)!; },
  tablas() { return this.c("tablas", () => materialPBR("tablas", [0.6, 0.6], { color: 0xf2f0ea })); },
  molduras() { return this.c("molduras", () => new THREE.MeshStandardMaterial({ color: 0xece8de, roughness: 0.55 })); },
  tejado() { return this.c("tejado", () => materialPBR("tejuelas", [0.5, 0.5], { color: 0x9a8f86 })); },
  madera() { return this.c("madera", () => materialPBR("madera", [0.5, 2])); },
  ladrillo() { return this.c("ladrillo", () => materialPBR("ladrillo", [0.8, 0.8])); },
  barro() { return this.c("barro", () => materialPBR("barro", [10, 10])); },
  hierro() { return this.c("hierro", () => new THREE.MeshStandardMaterial({ color: 0x2a2a2c, roughness: 0.45, metalness: 0.85 })); },
  bombilla() { return this.c("bombilla", () => new THREE.MeshStandardMaterial({ color: 0xfff1d0, emissive: CALIDA, emissiveIntensity: 14, roughness: 0.1 })); },
  cristalLampara() { return this.c("cristalLampara", () => new THREE.MeshPhysicalMaterial({ color: 0xffffff, transmission: 0.9, roughness: 0.05, thickness: 0.02, transparent: true, opacity: 0.35 })); },
  hierba() { return this.c("hierba", () => new THREE.MeshStandardMaterial({ color: 0x2a3326, roughness: 0.95 })); },
};

// el laboratorio de Menlo Park: dos plantas de tablas blancas, tejado a dos aguas, porche y balcón
export const laboratorio = (luzDentro = true) => {
  const g = new THREE.Group();
  const L = 30, A = 9, H1 = 3.6, H2 = 3.4, H = H1 + H2;
  g.add(unir([caja(L, H, A, 0, H / 2 + 0.5, 0)], MAT.tablas()));
  // zócalo de ladrillo
  g.add(unir([caja(L + 0.2, 0.5, A + 0.2, 0, 0.25, 0)], MAT.ladrillo()));
  // molduras: esquineras, cornisa, faja entre plantas
  const mold: THREE.BufferGeometry[] = [];
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) mold.push(caja(0.22, H, 0.22, (sx * L) / 2, H / 2 + 0.5, (sz * A) / 2));
  mold.push(caja(L + 0.4, 0.18, A + 0.4, 0, H1 + 0.5, 0), caja(L + 0.6, 0.3, A + 0.6, 0, H + 0.5, 0));
  g.add(unir(mold, MAT.molduras()));
  // tejado a dos aguas con alero
  const alto = 3.2, sobre = 0.6;
  const faldon = (lado: number) => {
    const ancho = Math.hypot(A / 2 + sobre, alto);
    const p = caja(L + 1.2, 0.18, ancho, 0, 0, 0);
    const m = new THREE.Mesh(p, MAT.tejado());
    m.rotation.x = lado * Math.atan2(alto, A / 2 + sobre);
    m.position.set(0, H + 0.5 + alto / 2, (lado * -(A / 2 + sobre)) / 2);
    m.castShadow = m.receiveShadow = true;
    return m;
  };
  g.add(faldon(1), faldon(-1));
  // hastiales (triángulos de tablas)
  const hast = new THREE.Shape([new THREE.Vector2(-A / 2, 0), new THREE.Vector2(A / 2, 0), new THREE.Vector2(0, alto)]);
  for (const sx of [-1, 1]) {
    const m = new THREE.Mesh(new THREE.ShapeGeometry(hast), MAT.tablas());
    m.rotation.y = (sx * Math.PI) / 2;
    m.position.set((sx * L) / 2 + sx * 0.01, H + 0.5, 0);
    g.add(m);
    // ventana del desván en el hastial
    const v = ventana(0.9, 1.1, luzDentro, sx * 3);
    v.rotation.y = (sx * Math.PI) / 2;
    v.position.set((sx * L) / 2 + sx * 0.06, H + 0.5 + 1.2, 0);
    g.add(v);
  }
  // chimeneas de ladrillo
  g.add(unir([caja(0.9, 2.2, 0.9, -8, H + 0.5 + alto - 0.2, 0.8), caja(1.1, 0.2, 1.1, -8, H + 0.5 + alto + 0.95, 0.8), caja(0.9, 2.2, 0.9, 9, H + 0.5 + alto - 0.2, -0.8), caja(1.1, 0.2, 1.1, 9, H + 0.5 + alto + 0.95, -0.8)], MAT.ladrillo()));
  // ventanas de las dos fachadas largas
  let s = 1;
  for (const lado of [1, -1])
    for (let i = 0; i < 11; i++) {
      const x = -L / 2 + 1.6 + i * 2.7;
      for (const [y, h] of [[0.5 + H1 * 0.52, 1.7], [0.5 + H1 + H2 * 0.5, 1.6]] as const) {
        if (lado === 1 && Math.abs(x) < 1.6 && y < 3) continue; // puerta
        const v = ventana(1.0, h, luzDentro && (s * 37) % 11 !== 3, s++);
        v.position.set(x, y, lado * (A / 2 + 0.01));
        if (lado === -1) v.rotation.y = Math.PI;
        g.add(v);
      }
    }
  // puerta principal con montante iluminado
  const puerta = unir([caja(1.5, 2.6, 0.12, 0, 1.8, A / 2 + 0.02)], MAT.c("puerta", () => materialPBR("madera", [1, 1], { color: 0x6a4a34 })));
  g.add(puerta);
  const montante = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 0.45), new THREE.MeshStandardMaterial({ color: 0x223040, emissive: CALIDA, emissiveIntensity: luzDentro ? 2 : 0 }));
  montante.position.set(0, 3.4, A / 2 + 0.03);
  g.add(montante);
  // porche: tejadillo, columnas torneadas, barandilla con balaustres y escalones
  const porche: THREE.BufferGeometry[] = [];
  const PW = 7, PD = 2.6;
  for (const x of [-PW / 2, -PW / 6, PW / 6, PW / 2]) {
    porche.push(cilindro(0.1, 3.1, x, 0.5, A / 2 + PD, 12), caja(0.3, 0.2, 0.3, x, 0.6, A / 2 + PD), caja(0.32, 0.18, 0.32, x, 3.55, A / 2 + PD));
  }
  porche.push(caja(PW + 0.6, 0.2, PD + 0.3, 0, 0.45, A / 2 + PD / 2)); // suelo del porche
  porche.push(caja(PW + 0.6, 0.12, 0.12, 0, 1.45, A / 2 + PD)); // pasamanos
  for (let i = 0; i < 30; i++) {
    const x = -PW / 2 + 0.2 + (i * (PW - 0.4)) / 29;
    if (Math.abs(x) < 1.1) continue;
    porche.push(cilindro(0.035, 0.85, x, 0.55, A / 2 + PD, 6));
  }
  for (let k = 0; k < 3; k++) porche.push(caja(2.2, 0.16, 0.4, 0, 0.08 + k * 0.16, A / 2 + PD + 0.9 - k * 0.35));
  g.add(unir(porche, MAT.molduras()));
  const tejadillo = new THREE.Mesh(caja(PW + 1.2, 0.14, PD + 0.8), MAT.tejado());
  tejadillo.rotation.x = 0.22;
  tejadillo.position.set(0, 3.9, A / 2 + PD / 2 + 0.2);
  tejadillo.castShadow = true;
  g.add(tejadillo);
  // farol del porche (lámpara de Edison bajo el tejadillo)
  const luces: Luz[] = [];
  if (luzDentro) {
    const b = new THREE.Mesh(new THREE.SphereGeometry(0.09, 16, 12), MAT.bombilla());
    b.position.set(0, 3.45, A / 2 + PD - 0.6);
    g.add(b);
    luces.push({ pos: b.position.clone(), color: CALIDA, intensidad: 2.6 });
  }
  return { grupo: g, luces };
};

// farola de Menlo Park: poste de madera, brazo y lámpara incandescente desnuda bajo un platillo de hierro
export const farola = (x: number, z: number, encendida = true, semilla = 1) => {
  const g = new THREE.Group();
  const inc = Math.sin(semilla * 12.9) * 0.03;
  const poste = unir([cilindro(0.11, 5.2, 0, 0, 0, 10, 0.08), caja(1.1, 0.1, 0.1, 0.45, 4.9, 0)], MAT.madera());
  poste.rotation.z = inc;
  g.add(poste);
  const plato = new THREE.Mesh(new THREE.ConeGeometry(0.26, 0.12, 20, 1, true), MAT.hierro());
  plato.position.set(0.95, 4.82, 0);
  g.add(plato);
  const cable = new THREE.Mesh(cilindro(0.008, 0.3, 0.95, 4.52, 0, 4), MAT.hierro());
  g.add(cable);
  const bomb = new THREE.Mesh(new THREE.SphereGeometry(0.075, 16, 12), encendida ? MAT.bombilla() : MAT.cristalLampara());
  bomb.scale.y = 1.35;
  bomb.position.set(0.95, 4.42, 0);
  g.add(bomb);
  g.position.set(x, 0, z);
  const luz: Luz | null = encendida ? { pos: new THREE.Vector3(x + 0.95, 4.42, z), color: CALIDA, intensidad: 3.2 } : null;
  return { grupo: g, luz };
};

// valla de estacas blancas
export const valla = (x0: number, x1: number, z: number) => {
  const gs: THREE.BufferGeometry[] = [];
  for (let x = x0; x <= x1; x += 0.22) {
    const h = 1.0 + Math.sin(x * 3.1) * 0.02;
    gs.push(caja(0.08, h, 0.03, x, h / 2, z));
    const punta = new THREE.ConeGeometry(0.057, 0.1, 4);
    punta.rotateY(Math.PI / 4);
    punta.translate(x, h + 0.05, z);
    gs.push(punta);
  }
  for (const y of [0.3, 0.8]) gs.push(caja(x1 - x0, 0.07, 0.05, (x0 + x1) / 2, y, z - 0.04));
  return unir(gs, MAT.molduras());
};

// árbol desnudo de invierno: ramas recursivas (cilindros fusionados)
export const arbolDesnudo = (x: number, z: number, semilla: number, escala = 1) => {
  let s = semilla * 9301 + 49297;
  const r = () => ((s = (s * 9301 + 49297) % 233280) / 233280);
  const gs: THREE.BufferGeometry[] = [];
  const rama = (p: THREE.Vector3, dir: THREE.Vector3, largo: number, grosor: number, nivel: number) => {
    const g = new THREE.CylinderGeometry(grosor * 0.62, grosor, largo, 7);
    g.translate(0, largo / 2, 0);
    const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.clone().normalize());
    g.applyQuaternion(q);
    g.translate(p.x, p.y, p.z);
    gs.push(g);
    if (nivel === 0) return;
    const fin = p.clone().add(dir.clone().normalize().multiplyScalar(largo));
    const n = nivel > 2 ? 2 : 3;
    for (let i = 0; i < n; i++) {
      const d = dir.clone().normalize().add(new THREE.Vector3((r() - 0.5) * 1.4, r() * 0.5, (r() - 0.5) * 1.4)).normalize();
      rama(fin, d, largo * (0.62 + r() * 0.15), grosor * 0.62, nivel - 1);
    }
  };
  rama(new THREE.Vector3(0, 0, 0), new THREE.Vector3(0, 1, 0), 2.6 * escala, 0.22 * escala, 5);
  const m = unir(gs, MAT.c("corteza", () => materialPBR("madera", [0.3, 1], { color: 0x5a5048 })));
  m.position.set(x, 0, z);
  return m;
};

// postes del telégrafo con cables combados
export const telegrafo = (puntos: [number, number][]) => {
  const g = new THREE.Group();
  const gs: THREE.BufferGeometry[] = [];
  for (const [x, z] of puntos) gs.push(cilindro(0.12, 7.5, x, 0, z, 8, 0.09), caja(2.2, 0.12, 0.12, x, 7.0, z));
  g.add(unir(gs, MAT.madera()));
  for (let k = 0; k < puntos.length - 1; k++)
    for (const off of [-0.9, -0.3, 0.3, 0.9]) {
      const [x0, z0] = puntos[k], [x1, z1] = puntos[k + 1];
      const a = new THREE.Vector3(x0 + off, 7.08, z0), b = new THREE.Vector3(x1 + off, 7.08, z1);
      const m = a.clone().lerp(b, 0.5);
      m.y -= 0.5;
      const curva = new THREE.QuadraticBezierCurve3(a, m, b);
      g.add(new THREE.Mesh(new THREE.TubeGeometry(curva, 16, 0.012, 4), MAT.hierro()));
    }
  return g;
};

// casas lejanas de madera con alguna ventana de quinqué (las demás de Menlo Park aún no tenían luz eléctrica)
export const casaLejana = (x: number, z: number, rot: number, semilla: number) => {
  const g = new THREE.Group();
  const w = 7 + (semilla % 3), d = 6, h = 5;
  g.add(unir([caja(w, h, d, 0, h / 2, 0)], MAT.c("casaGris", () => materialPBR("tablas", [0.6, 0.6], { color: 0x9b958a }))));
  const t = new THREE.Mesh(new THREE.ConeGeometry(w * 0.75, 2.6, 4, 1), MAT.tejado());
  t.rotation.y = Math.PI / 4;
  t.scale.set(1, 1, d / w);
  t.position.y = h + 1.3;
  g.add(t);
  const v = ventana(0.8, 1.2, semilla % 2 === 0, semilla);
  (v.children[1] as THREE.Mesh).material = new THREE.MeshStandardMaterial({ color: 0x223040, emissive: new THREE.Color(1, 0.55, 0.2), emissiveIntensity: semilla % 2 === 0 ? 1.5 : 0 });
  v.position.set(-w / 4, h * 0.4, d / 2 + 0.01);
  g.add(v);
  g.position.set(x, 0, z);
  g.rotation.y = rot;
  return g;
};

// cielo nocturno nublado: degradado con nubes que se mueven despacio
export const cielo = () => {
  const m = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false,
    uniforms: { tiempo: { value: 0 } },
    vertexShader: `varying vec3 vDir; void main(){ vDir = normalize(position); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }`,
    fragmentShader: /* glsl */ `
      uniform float tiempo; varying vec3 vDir;
      float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898,78.233)))*43758.5453); }
      float n(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.0-2.0*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x), mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x), f.y); }
      void main(){
        float y = max(vDir.y, 0.0);
        vec3 c = mix(vec3(0.045,0.05,0.07), vec3(0.012,0.014,0.022), pow(y, 0.6));
        vec2 p = vDir.xz/(vDir.y+0.25)*2.0 + vec2(tiempo*0.02, 0.0);
        float nub = n(p)*0.5 + n(p*2.1)*0.3 + n(p*4.3)*0.2;
        c += vec3(0.05,0.055,0.065)*smoothstep(0.45, 0.8, nub)*(1.0-y);
        gl_FragColor = vec4(c, 1.0);
      }`,
  });
  const s = new THREE.Mesh(new THREE.SphereGeometry(400, 32, 16), m);
  return { mesh: s, actualizar: (t: number) => { m.uniforms.tiempo.value = t; } };
};

// suelo de barro con hierba en los bordes
export const sueloBarro = () => {
  const g = new THREE.PlaneGeometry(220, 220, 1, 1);
  g.rotateX(-Math.PI / 2);
  const uv = g.getAttribute("uv") as THREE.BufferAttribute;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 22, uv.getY(i) * 22);
  const m = new THREE.Mesh(g, MAT.barro());
  m.receiveShadow = true;
  return m;
};

// colinas oscuras al fondo
export const colinas = () => {
  const g = new THREE.Group();
  for (let i = 0; i < 9; i++) {
    const m = new THREE.Mesh(new THREE.SphereGeometry(30 + (i % 3) * 12, 20, 10), MAT.hierba());
    m.scale.y = 0.22;
    const a = -0.9 + i * 0.25;
    m.position.set(Math.sin(a) * 140, -2, -Math.cos(a) * 140);
    g.add(m);
  }
  return g;
};

export const CALIDA_LUZ = CALIDA;
