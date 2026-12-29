// Decorados 3D completos (escena + luces + escenario) para cada tipo de plano del guion.
// Exterior del laboratorio (noche, día y atardecer), estación con tren, calle con casas e interiores:
// laboratorio de arriba, taller de máquinas, despacho, salón de casa, casa de cristal y sala de conferencias.
import * as THREE from "three";
import { crearLluvia, crearSueloMojado, type Grading, type Luz, type Niebla } from "./efectos";
import { MAT, arbolDesnudo, caja, casaLejana, cielo, cilindro, colinas, farola, laboratorio, sueloBarro, telegrafo, unir, valla, ventana, CALIDA_LUZ } from "./mundo";
import { materialPBR } from "./texturas";

export type Hora = "noche" | "dia" | "atardecer" | "amanecer";
export type Decorado = {
  escena: THREE.Scene;
  luces: Luz[];
  actualizar: (t: number, cam: THREE.Camera) => void;
  // escenario: dónde se ponen los personajes (centro) y desde dónde mira la cámara (+z hacia la cámara)
  centro: THREE.Vector3;
  distancia: number; // distancia de cámara para el plano general
  alturaCam: number;
  niebla: Niebla;
  grading: Grading;
  bloom: { fuerza: number; radio: number; umbral: number };
};

const C = (r: number, g: number, b: number) => new THREE.Color(r, g, b);
const GRADING = {
  noche: (): Grading => ({ exposicion: 0.78, saturacion: 0.92, contraste: 1.08, vineta: 0.42, grano: 0.035, aberracion: 0.006, sombras: C(0.86, 0.97, 1.1), luces: C(1.1, 1.0, 0.86), levantar: C(0.012, 0.016, 0.026) }),
  dia: (): Grading => ({ exposicion: 0.95, saturacion: 0.82, contraste: 1.06, vineta: 0.3, grano: 0.03, aberracion: 0.004, sombras: C(0.9, 0.98, 1.08), luces: C(1.04, 1.0, 0.94), levantar: C(0.02, 0.022, 0.028) }),
  interior: (): Grading => ({ exposicion: 0.9, saturacion: 0.95, contraste: 1.1, vineta: 0.45, grano: 0.035, aberracion: 0.005, sombras: C(0.88, 0.96, 1.08), luces: C(1.12, 1.0, 0.84), levantar: C(0.01, 0.012, 0.018) }),
};
const NIEBLA = {
  noche: (): Niebla => ({ densidad: 0.034, caida: 0.2, ruidoK: 0.75, lejos: 95, alturaBase: 0, colorAmbiente: C(0.018, 0.024, 0.036) }),
  dia: (): Niebla => ({ densidad: 0.03, caida: 0.12, ruidoK: 0.6, lejos: 120, alturaBase: 0, colorAmbiente: C(0.32, 0.35, 0.4) }),
  atardecer: (): Niebla => ({ densidad: 0.03, caida: 0.14, ruidoK: 0.6, lejos: 110, alturaBase: 0, colorAmbiente: C(0.2, 0.17, 0.2) }),
  // en interiores: humo de tabaco y polvo, que hace visibles los conos de luz de las lámparas
  interior: (): Niebla => ({ densidad: 0.032, caida: 0.05, ruidoK: 0.5, lejos: 30, alturaBase: 0, colorAmbiente: C(0.006, 0.006, 0.008) }),
};
const BLOOM = { fuerza: 0.55, radio: 0.5, umbral: 1.6 };

const luzPuntual = (escena: THREE.Scene, l: Luz, alcance = 26, k = 9) => {
  const p = new THREE.PointLight(l.color, l.intensidad * k, alcance, 2);
  p.position.copy(l.pos);
  escena.add(p);
};

// cielo de día nublado (gris claro con nubes) o de atardecer
const cieloDia = (hora: Hora) => {
  const m = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, uniforms: { tiempo: { value: 0 }, tarde: { value: hora === "atardecer" ? 1 : 0 } },
    vertexShader: `varying vec3 vDir; void main(){ vDir = normalize(position); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }`,
    fragmentShader: /* glsl */ `
      uniform float tiempo, tarde; varying vec3 vDir;
      float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898,78.233)))*43758.5453); }
      float n(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.0-2.0*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x), mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x), f.y); }
      void main(){
        float y = max(vDir.y, 0.0);
        vec3 a = mix(vec3(0.62,0.66,0.72), vec3(0.85,0.55,0.4), tarde);
        vec3 b = mix(vec3(0.42,0.46,0.53), vec3(0.25,0.24,0.35), tarde);
        vec3 c = mix(a, b, pow(y, 0.5));
        vec2 p = vDir.xz/(vDir.y+0.25)*2.0 + vec2(tiempo*0.02, 0.0);
        float nub = n(p)*0.5 + n(p*2.1)*0.3 + n(p*4.3)*0.2;
        c *= 0.85 + 0.25*smoothstep(0.3, 0.8, nub);
        gl_FragColor = vec4(c*1.4, 1.0);
      }`,
  });
  return { mesh: new THREE.Mesh(new THREE.SphereGeometry(400, 32, 16), m), actualizar: (t: number) => { m.uniforms.tiempo.value = t; } };
};

// ---------- EXTERIOR DEL LABORATORIO ----------
export const exteriorLaboratorio = (hora: Hora): Decorado => {
  const noche = hora === "noche";
  const escena = new THREE.Scene();
  const luces: Luz[] = [];
  const c = noche ? cielo() : cieloDia(hora);
  escena.add(c.mesh);
  escena.add(sueloBarro());
  const suelo = crearSueloMojado(120, 120, 960);
  escena.add(suelo.reflector);
  const lab = laboratorio(noche || hora === "atardecer");
  lab.grupo.position.set(0, 0, -12);
  escena.add(lab.grupo);
  if (noche) lab.luces.forEach((l) => luces.push({ ...l, pos: l.pos.clone().add(lab.grupo.position) }));
  [-22, -11, 6, 13, 24].forEach((x, i) => { const f = farola(x, 2.2, noche, i); escena.add(f.grupo); if (f.luz) luces.push(f.luz); });
  [-16, 5, 16].forEach((x, i) => { const f = farola(x, 9, noche, 10 + i); escena.add(f.grupo); if (f.luz) luces.push(f.luz); });
  escena.add(valla(-15, -4.2, 0.2), valla(4.2, 15, 0.2));
  escena.add(arbolDesnudo(-19, -4, 3, 1.1), arbolDesnudo(18.5, -3, 7, 0.95), arbolDesnudo(27, -16, 11, 1.2), arbolDesnudo(-29, -15, 13, 1.0), arbolDesnudo(-8, 14, 17, 0.9));
  escena.add(telegrafo([[-60, -1.2], [-38, -1.2], [-17, -1.2], [17, -1.2], [38, -1.2], [60, -1.2]]));
  [[-45, -30, 0.3, 2], [40, -34, -0.4, 4], [-60, 20, 1.2, 6], [62, 15, -1.1, 3], [10, 48, 3.1, 8]].forEach(([x, z, r, s]) => escena.add(casaLejana(x, z, r, s)));
  escena.add(colinas());
  for (const l of luces) luzPuntual(escena, l);
  if (noche) {
    const v = new THREE.RectAreaLight(0xffb36a, 1.6, 28, 6);
    v.position.set(0, 4, -7.2); v.lookAt(0, 0, 4); escena.add(v);
    const luna = new THREE.DirectionalLight(0x8ea4c8, 0.35); luna.position.set(-30, 40, 20);
    escena.add(luna, new THREE.HemisphereLight(0x223048, 0x0c0a08, 0.25));
  } else {
    const sol = new THREE.DirectionalLight(hora === "atardecer" ? 0xffb080 : 0xdfe6f0, hora === "atardecer" ? 1.2 : 1.6);
    sol.position.set(-20, 30, 25);
    escena.add(sol, new THREE.HemisphereLight(hora === "atardecer" ? 0x9a7a8a : 0xb8c4d4, 0x3a3428, hora === "atardecer" ? 0.8 : 1.4));
  }
  const lluvia = crearLluvia(noche ? 14000 : 9000, new THREE.Vector3(0, 6, 4), new THREE.Vector3(60, 14, 44));
  escena.add(lluvia.mesh);
  return {
    escena, luces, centro: new THREE.Vector3(0, 0, 4.5), distancia: 9, alturaCam: 1.7,
    niebla: noche ? NIEBLA.noche() : hora === "atardecer" ? NIEBLA.atardecer() : NIEBLA.dia(),
    grading: noche ? GRADING.noche() : GRADING.dia(), bloom: BLOOM,
    actualizar: (t, cam) => { c.actualizar(t); suelo.actualizar(t); lluvia.actualizar(t, cam, luces); },
  };
};

// ---------- ESTACIÓN Y TREN ----------
const locomotora = (noche: boolean) => {
  const g = new THREE.Group();
  const negro = new THREE.MeshStandardMaterial({ color: 0x18191c, roughness: 0.35, metalness: 0.7 });
  const laton = new THREE.MeshStandardMaterial({ color: 0xc8a050, roughness: 0.25, metalness: 1 });
  const rojo = materialPBR("madera", [1, 1], { color: 0x8a2a22 });
  const verde = new THREE.MeshStandardMaterial({ color: 0x2a3a30, roughness: 0.4, metalness: 0.5 });
  // caldera
  const cal = new THREE.Mesh(new THREE.CylinderGeometry(0.72, 0.72, 5.2, 28), verde);
  cal.rotation.z = Math.PI / 2; cal.position.set(0, 2.1, 0); g.add(cal);
  for (const x of [-1.6, -0.2, 1.2]) { const aro = new THREE.Mesh(new THREE.TorusGeometry(0.73, 0.03, 8, 28), laton); aro.rotation.y = Math.PI / 2; aro.position.set(x, 2.1, 0); g.add(aro); }
  const caja2 = new THREE.Mesh(new THREE.CylinderGeometry(0.78, 0.78, 1.0, 28), negro); caja2.rotation.z = Math.PI / 2; caja2.position.set(3.0, 2.1, 0); g.add(caja2);
  // chimenea de embudo (quemaba leña)
  const chim = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.22, 1.4, 20, 1, true), negro); chim.position.set(3.0, 3.4, 0); g.add(chim);
  const dom = new THREE.Mesh(new THREE.SphereGeometry(0.36, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2), laton); dom.position.set(0.4, 2.8, 0); g.add(dom);
  const cab = unir([caja(1.9, 2.0, 2.3, -3.1, 2.6, 0)], rojo); g.add(cab);
  const techo = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.12, 2.6), negro); techo.position.set(-3.1, 3.66, 0); g.add(techo);
  for (const z of [-1.16, 1.16]) { const vc = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.7), new THREE.MeshStandardMaterial({ color: 0x223040, emissive: CALIDA_LUZ, emissiveIntensity: noche ? 1.2 : 0 })); vc.position.set(-3.1, 2.9, z); if (z < 0) vc.rotation.y = Math.PI; g.add(vc); }
  // farol delantero: gran caja con reflector
  const farolC = unir([caja(0.7, 0.75, 0.7, 3.55, 3.1, 0)], negro); g.add(farolC);
  const cristal = new THREE.Mesh(new THREE.CircleGeometry(0.26, 24), new THREE.MeshStandardMaterial({ color: 0xffeeaa, emissive: new THREE.Color(1, 0.85, 0.5), emissiveIntensity: noche ? 16 : 2 }));
  cristal.rotation.y = Math.PI / 2; cristal.position.set(3.91, 3.1, 0); g.add(cristal);
  // ruedas motrices y bielas
  const ruedas = new THREE.Group();
  for (const [x, r] of [[-1.6, 0.85], [0.3, 0.85], [2.1, 0.45], [3.0, 0.45]] as const)
    for (const z of [-0.85, 0.85]) {
      const w = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 0.12, 24), rojo); w.rotation.x = Math.PI / 2; w.position.set(x, r, z); ruedas.add(w);
      const llanta = new THREE.Mesh(new THREE.TorusGeometry(r, 0.05, 8, 24), negro); llanta.position.set(x, r, z * 1.06); ruedas.add(llanta);
    }
  g.add(ruedas);
  for (const z of [-0.92, 0.92]) { const b = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.09, 0.05), laton); b.position.set(-0.65, 0.85, z); g.add(b); }
  // quitapiedras
  const qp = new THREE.Mesh(new THREE.ConeGeometry(0.9, 1.2, 4), rojo); qp.rotation.z = -Math.PI / 2; qp.rotation.x = Math.PI / 4; qp.scale.set(1, 1, 0.5); qp.position.set(4.1, 0.45, 0); g.add(qp);
  // ténder
  const tender = unir([caja(3.2, 1.7, 2.3, -5.9, 1.6, 0)], rojo); g.add(tender);
  return { grupo: g, faro: new THREE.Vector3(4.0, 3.1, 0) };
};
const coche = (noche: boolean, semilla: number) => {
  const g = new THREE.Group();
  const madera = MAT.c("cocheBarniz", () => materialPBR("madera", [3, 1], { color: 0xc8963c, roughness: 0.5 }));
  g.add(unir([caja(11, 2.4, 2.7, 0, 2.2, 0)], madera));
  const marcos: THREE.BufferGeometry[] = [caja(11.2, 0.12, 2.8, 0, 1.0, 0), caja(11.2, 0.1, 2.8, 0, 3.35, 0)];
  for (let i = 0; i <= 10; i++) marcos.push(caja(0.08, 1.0, 2.76, -5.1 + i * 1.02, 2.7, 0));
  for (const x of [-5.8, 5.8]) marcos.push(caja(0.6, 0.1, 2.4, x, 1.0, 0), caja(0.06, 1.6, 0.06, x, 1.8, 1.1), caja(0.06, 1.6, 0.06, x, 1.8, -1.1));
  g.add(unir(marcos, MAT.c("verdeOscuro", () => new THREE.MeshStandardMaterial({ color: 0x24302a, roughness: 0.5 }))));
  const techo = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 1.5, 11.2, 20, 1, false, -Math.PI / 2 + 0.8, Math.PI - 1.6), MAT.tejado()); techo.rotation.z = Math.PI / 2; techo.position.set(0, 2.85, 0); g.add(techo);
  for (let i = 0; i < 10; i++)
    for (const z of [-1.36, 1.36]) {
      const v = new THREE.Mesh(new THREE.PlaneGeometry(0.6, 0.8), new THREE.MeshStandardMaterial({ color: 0x223040, emissive: CALIDA_LUZ, emissiveIntensity: noche ? 1.0 + ((i * 7 + semilla) % 3) * 0.4 : 0.05 }));
      v.position.set(-4.6 + i * 1.02, 2.7, z); if (z < 0) v.rotation.y = Math.PI; g.add(v);
    }
  for (const x of [-3.8, 3.8]) for (const z of [-0.85, 0.85]) { const w = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.12, 20), MAT.hierro()); w.rotation.x = Math.PI / 2; w.position.set(x, 0.45, z); g.add(w); }
  return g;
};
export const estacion = (hora: Hora): Decorado => {
  const noche = hora === "noche";
  const escena = new THREE.Scene();
  const luces: Luz[] = [];
  const c = noche ? cielo() : cieloDia(hora);
  escena.add(c.mesh, sueloBarro());
  const suelo = crearSueloMojado(120, 120, 960);
  escena.add(suelo.reflector);
  // andén de tablas y caseta de la estación
  escena.add(unir([caja(40, 0.45, 5, 0, 0.225, 1.5)], MAT.c("anden", () => materialPBR("tarima", [0.5, 0.5], { color: 0x8a7a68 }))));
  const caseta = new THREE.Group();
  caseta.add(unir([caja(8, 3.6, 4.5, 0, 2.25, 0)], MAT.c("tablasRojas", () => materialPBR("tablas", [0.6, 0.6], { color: 0xa86a4a }))));
  const t2 = new THREE.Mesh(new THREE.ConeGeometry(6.4, 2, 4), MAT.tejado()); t2.rotation.y = Math.PI / 4; t2.scale.set(1, 1, 0.62); t2.position.y = 5.05; caseta.add(t2);
  for (const x of [-2.5, 0, 2.5]) { const v = ventana(0.9, 1.3, noche, x + 9); v.position.set(x, 2.3, 2.26); caseta.add(v); }
  caseta.position.set(-9, 0.45, 3.4);
  escena.add(caseta);
  // vías: carriles y traviesas
  const tr: THREE.BufferGeometry[] = [];
  for (let x = -60; x < 60; x += 0.8) tr.push(caja(0.25, 0.12, 2.6, x, 0.06, -3));
  escena.add(unir(tr, MAT.madera()));
  for (const z of [-3.72, -2.28]) { const r = new THREE.Mesh(new THREE.BoxGeometry(120, 0.12, 0.08), new THREE.MeshStandardMaterial({ color: 0x5a5a60, roughness: 0.25, metalness: 0.95 })); r.position.set(0, 0.18, z); escena.add(r); }
  const loco = locomotora(noche);
  loco.grupo.position.set(6, 0.12, -3);
  escena.add(loco.grupo, ...[0, 1].map((i) => { const k = coche(noche, i); k.position.set(-7.5 - i * 11.6, 0.12, -3); return k; }));
  if (noche) luces.push({ pos: loco.faro.clone().add(loco.grupo.position), color: new THREE.Color(1, 0.85, 0.5), intensidad: 6 });
  [-16, -6, 4, 14].forEach((x, i) => { const f = farola(x, -0.6, noche, 20 + i); escena.add(f.grupo); if (f.luz) luces.push(f.luz); });
  escena.add(arbolDesnudo(18, 8, 21, 1.1), arbolDesnudo(-22, 10, 23, 1.0), colinas(), telegrafo([[-60, -6.5], [-30, -6.5], [0, -6.5], [30, -6.5], [60, -6.5]]));
  for (const l of luces) luzPuntual(escena, l);
  if (noche) escena.add(new THREE.HemisphereLight(0x34405a, 0x0c0a08, 0.5));
  else { const sol = new THREE.DirectionalLight(0xdfe6f0, 1.6); sol.position.set(-20, 30, 25); escena.add(sol, new THREE.HemisphereLight(0xb8c4d4, 0x3a3428, 1.4)); }
  // vapor de la locomotora: bocanadas que suben y se deshacen
  const humoMat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, uniforms: { t: { value: 0 }, noche: { value: noche ? 1 : 0 } },
    vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }`,
    fragmentShader: /* glsl */ `uniform float t, noche; varying vec2 vUv;
      float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898,78.233)))*43758.5453); }
      float n(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.0-2.0*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x), mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x), f.y); }
      void main(){ vec2 p = vUv-0.5; float r = length(p); float d = smoothstep(0.5, 0.1, r)*(0.55+0.45*n(vUv*5.0+t*0.4));
        vec3 col = mix(vec3(0.75,0.76,0.78), vec3(0.22,0.2,0.2), noche); gl_FragColor = vec4(col, d*0.55); }`,
  });
  const humos: THREE.Mesh[] = [];
  for (let i = 0; i < 10; i++) { const s = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), humoMat); escena.add(s); humos.push(s); }
  const lluvia = crearLluvia(noche ? 14000 : 9000, new THREE.Vector3(0, 6, 3), new THREE.Vector3(60, 14, 40));
  escena.add(lluvia.mesh);
  return {
    escena, luces, centro: new THREE.Vector3(0, 0.45, 2.2), distancia: 9, alturaCam: 2.0,
    niebla: noche ? NIEBLA.noche() : NIEBLA.dia(), grading: noche ? { ...GRADING.noche(), exposicion: 1.05 } : GRADING.dia(), bloom: BLOOM,
    actualizar: (t, cam) => {
      c.actualizar(t); suelo.actualizar(t); lluvia.actualizar(t, cam, luces);
      humoMat.uniforms.t.value = t;
      humos.forEach((s, i) => {
        const k = (t * 0.35 + i / humos.length) % 1;
        s.position.set(9 - k * 3, 3.6 + 0.45 + k * 5, -3 + Math.sin(i) * 0.4);
        s.scale.setScalar(0.8 + k * 4);
        s.quaternion.copy(cam.quaternion);
      });
    },
  };
};

// ---------- CALLE CON CASAS (casa de huéspedes, casa de Edison) ----------
const casaGrande = (encendida: boolean, color: number) => {
  const g = new THREE.Group();
  const W = 10, D = 8, H = 6.4;
  g.add(unir([caja(W, H, D, 0, H / 2, 0)], MAT.c(`casa${color}`, () => materialPBR("tablas", [0.6, 0.6], { color }))));
  const t = new THREE.Mesh(new THREE.ConeGeometry(W * 0.76, 3, 4), MAT.tejado()); t.rotation.y = Math.PI / 4; t.scale.set(1, 1, D / W); t.position.y = H + 1.5; g.add(t);
  let s = 0;
  for (const y of [1.8, 4.6]) for (const x of [-3.3, -1.1, 1.1, 3.3]) { const v = ventana(0.9, 1.5, encendida && (s * 5) % 3 !== 1, 30 + s++); v.position.set(x, y, D / 2 + 0.01); g.add(v); }
  const porche: THREE.BufferGeometry[] = [caja(W, 0.2, 2.2, 0, 0.6, D / 2 + 1.1)];
  for (const x of [-4.8, -1.6, 1.6, 4.8]) porche.push(cilindro(0.09, 2.6, x, 0.7, D / 2 + 2.1, 10));
  g.add(unir(porche, MAT.molduras()));
  const tj = new THREE.Mesh(new THREE.BoxGeometry(W + 0.6, 0.12, 2.6), MAT.tejado()); tj.position.set(0, 3.4, D / 2 + 1.2); tj.rotation.x = 0.2; g.add(tj);
  return g;
};
export const calle = (hora: Hora): Decorado => {
  const noche = hora === "noche";
  const escena = new THREE.Scene();
  const luces: Luz[] = [];
  const c = noche ? cielo() : cieloDia(hora);
  escena.add(c.mesh, sueloBarro());
  const suelo = crearSueloMojado(120, 120, 960);
  escena.add(suelo.reflector);
  const casa = casaGrande(noche || hora === "atardecer", 0xe8e0d0);
  casa.position.set(-2, 0, -10);
  escena.add(casa);
  const casa2 = casaGrande(noche, 0xc9b89a);
  casa2.position.set(16, 0, -14); casa2.rotation.y = -0.3;
  escena.add(casa2);
  // la casa de Edison también lucía bombillas en la Nochevieja
  [-12, -1, 10].forEach((x, i) => { const f = farola(x, 2.2, noche, 30 + i); escena.add(f.grupo); if (f.luz) luces.push(f.luz); });
  escena.add(valla(-12, -3, -3), valla(1, 9, -3), arbolDesnudo(-14, -6, 31, 1.15), arbolDesnudo(9, -5, 37, 1.0), telegrafo([[-50, 6], [-25, 6], [0, 6], [25, 6], [50, 6]]), colinas());
  [[-40, -30, 0.3, 5], [38, -36, -0.4, 7]].forEach(([x, z, r, s]) => escena.add(casaLejana(x, z, r, s)));
  for (const l of luces) luzPuntual(escena, l);
  if (noche) escena.add(new THREE.HemisphereLight(0x223048, 0x0c0a08, 0.25));
  else { const sol = new THREE.DirectionalLight(hora === "atardecer" ? 0xffb080 : 0xdfe6f0, hora === "atardecer" ? 1.2 : 1.6); sol.position.set(-20, 30, 25); escena.add(sol, new THREE.HemisphereLight(hora === "atardecer" ? 0x9a7a8a : 0xb8c4d4, 0x3a3428, hora === "atardecer" ? 0.8 : 1.4)); }
  const lluvia = crearLluvia(noche ? 14000 : 9000, new THREE.Vector3(0, 6, 3), new THREE.Vector3(60, 14, 40));
  escena.add(lluvia.mesh);
  return {
    escena, luces, centro: new THREE.Vector3(0, 0, 3), distancia: 9, alturaCam: 1.7,
    niebla: noche ? NIEBLA.noche() : hora === "atardecer" ? NIEBLA.atardecer() : NIEBLA.dia(), grading: noche ? GRADING.noche() : GRADING.dia(), bloom: BLOOM,
    actualizar: (t, cam) => { c.actualizar(t); suelo.actualizar(t); lluvia.actualizar(t, cam, luces); },
  };
};

// ---------- INTERIORES ----------
// caja de habitación: suelo de tarima, paredes, techo con vigas y ventanas a los lados con la noche o el día lluvioso
const habitacion = (escena: THREE.Scene, W: number, D: number, H: number, pared: THREE.Material, hora: Hora, ventanasLado = 3) => {
  const suelo = new THREE.Mesh(new THREE.PlaneGeometry(W, D), MAT.c("tarima", () => materialPBR("tarima", [7, 7], { roughness: 0.9 })));
  suelo.rotation.x = -Math.PI / 2; suelo.receiveShadow = true; escena.add(suelo);
  escena.add(unir([caja(W, H, 0.2, 0, H / 2, -D / 2), caja(0.2, H, D, -W / 2, H / 2, 0), caja(0.2, H, D, W / 2, H / 2, 0), caja(W, 0.2, D, 0, H, 0)], pared));
  const vigas: THREE.BufferGeometry[] = [];
  for (let x = -W / 2 + 1; x < W / 2; x += 2) vigas.push(caja(0.22, 0.3, D, x, H - 0.15, 0));
  escena.add(unir(vigas, MAT.madera()));
  const zocalo: THREE.BufferGeometry[] = [caja(W, 0.18, 0.05, 0, 0.09, -D / 2 + 0.12), caja(0.05, 0.18, D, -W / 2 + 0.12, 0.09, 0), caja(0.05, 0.18, D, W / 2 - 0.12, 0.09, 0)];
  escena.add(unir(zocalo, MAT.madera()));
  const fuera = hora === "noche" ? new THREE.Color(0.02, 0.03, 0.05) : new THREE.Color(0.5, 0.55, 0.62);
  for (const lado of [-1, 1])
    for (let i = 0; i < ventanasLado; i++) {
      const z = -D / 2 + (D * (i + 1)) / (ventanasLado + 1);
      const v = ventana(1.0, 1.7, false, i);
      (v.children[1] as THREE.Mesh).material = new THREE.MeshStandardMaterial({ color: 0x000000, emissive: fuera, emissiveIntensity: hora === "noche" ? 1 : 1.6, roughness: 0.1 });
      v.rotation.y = (lado * -Math.PI) / 2;
      v.position.set(lado * (W / 2 - 0.12), 1.9, z);
      escena.add(v);
    }
};
// lámpara colgante de Edison: cable, portalámparas y bombilla que da luz
const colgante = (escena: THREE.Scene, luces: Luz[], x: number, y: number, z: number, techo: number, intensidad = 2.2, conLuz = true) => {
  escena.add(new THREE.Mesh(cilindro(0.006, techo - y, x, y, z, 4), MAT.hierro()));
  const pl = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.03, 0.06, 10), MAT.c("laton", () => new THREE.MeshStandardMaterial({ color: 0xb08a40, roughness: 0.3, metalness: 1 })));
  pl.position.set(x, y + 0.03, z); escena.add(pl);
  const b = new THREE.Mesh(new THREE.SphereGeometry(0.055, 16, 12), MAT.bombilla());
  b.scale.y = 1.4; b.position.set(x, y - 0.06, z); escena.add(b);
  const l = { pos: new THREE.Vector3(x, y - 0.06, z), color: CALIDA_LUZ, intensidad };
  luces.push(l);
  if (conLuz) luzPuntual(escena, l, 14, 5);
};
// mesa de laboratorio con aparatos: frascos, bobinas, pilas de Bunsen, campana de vacío, lámparas de prueba encendidas
const mesaLaboratorio = (escena: THREE.Scene, luces: Luz[], x: number, z: number, largo: number, semilla: number) => {
  escena.add(unir([caja(largo, 0.08, 1.0, x, 0.92, z), ...[-largo / 2 + 0.1, largo / 2 - 0.1].flatMap((dx) => [caja(0.09, 0.9, 0.09, x + dx, 0.45, z - 0.42), caja(0.09, 0.9, 0.09, x + dx, 0.45, z + 0.42)])], MAT.madera()));
  const vidrio = MAT.c("vidrio", () => new THREE.MeshPhysicalMaterial({ color: 0xdfeee8, roughness: 0.05, transmission: 0.85, thickness: 0.05, transparent: true, opacity: 0.6, ior: 1.5 }));
  const ambar = MAT.c("ambar", () => new THREE.MeshPhysicalMaterial({ color: 0x8a5a20, roughness: 0.1, transmission: 0.5, transparent: true, opacity: 0.8 }));
  const cobre = MAT.c("cobre", () => new THREE.MeshStandardMaterial({ color: 0xb06a3a, roughness: 0.3, metalness: 1 }));
  let s = semilla;
  const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < Math.floor(largo * 2.4); i++) {
    const px = x - largo / 2 + 0.2 + r() * (largo - 0.4), pz = z - 0.35 + r() * 0.5;
    const k = r();
    if (k < 0.35) { const f = new THREE.Mesh(new THREE.CylinderGeometry(0.04 + r() * 0.03, 0.05 + r() * 0.03, 0.15 + r() * 0.2, 14), r() < 0.5 ? vidrio : ambar); f.position.set(px, 1.04 + 0.08, pz); escena.add(f); }
    else if (k < 0.55) { const b = new THREE.Mesh(new THREE.TorusGeometry(0.06, 0.03, 8, 16), cobre); b.rotation.x = Math.PI / 2; b.position.set(px, 1.0, pz); b.scale.z = 2.5; escena.add(b); }
    else if (k < 0.7) { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.2, 16), MAT.c("gres", () => new THREE.MeshStandardMaterial({ color: 0x8a7a64, roughness: 0.6 }))); p.position.set(px, 1.06, pz); escena.add(p); }
    else if (k < 0.82) {
      // lámpara de prueba sobre su pie, encendida
      escena.add(new THREE.Mesh(cilindro(0.012, 0.18, px, 0.96, pz, 6), MAT.madera()));
      const b = new THREE.Mesh(new THREE.SphereGeometry(0.045, 14, 10), MAT.bombilla()); b.scale.y = 1.4; b.position.set(px, 1.2, pz); escena.add(b);
      luces.push({ pos: b.position.clone(), color: CALIDA_LUZ, intensidad: 0.8 });
    } else { const c = new THREE.Mesh(new THREE.SphereGeometry(0.12, 18, 12, 0, Math.PI * 2, 0, Math.PI / 2), vidrio); c.position.set(px, 0.96, pz); escena.add(c); }
  }
};
// estantería de pared con frascos y botellas de cristal de colores
const estanteriaFrascos = (escena: THREE.Scene, x: number, z: number, ancho: number, semilla: number) => {
  const gs: THREE.BufferGeometry[] = [caja(ancho, 2.6, 0.06, x, 1.3, z - 0.2)];
  for (let k = 0; k < 6; k++) gs.push(caja(ancho, 0.04, 0.42, x, 0.25 + k * 0.45, z));
  gs.push(caja(0.06, 2.6, 0.42, x - ancho / 2, 1.3, z), caja(0.06, 2.6, 0.42, x + ancho / 2, 1.3, z));
  escena.add(unir(gs, MAT.madera()));
  const colores = [0xd8e8e0, 0x6a8a5a, 0x8a5a20, 0x3a4a6a, 0xe0d8c0];
  let s = semilla;
  const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  const mats = colores.map((c) => new THREE.MeshPhysicalMaterial({ color: c, roughness: 0.08, transmission: 0.6, transparent: true, opacity: 0.75, thickness: 0.04 }));
  for (let k = 0; k < 5; k++)
    for (let xx = x - ancho / 2 + 0.12; xx < x + ancho / 2 - 0.1; xx += 0.1 + r() * 0.06) {
      const h = 0.12 + r() * 0.22;
      const b = new THREE.Mesh(new THREE.CylinderGeometry(0.03 + r() * 0.02, 0.035 + r() * 0.02, h, 10), mats[Math.floor(r() * mats.length)]);
      b.position.set(xx, 0.27 + k * 0.45 + h / 2, z + (r() - 0.5) * 0.15);
      escena.add(b);
    }
};

const interiorBase = (escena: THREE.Scene, luces: Luz[], hora: Hora, centro: THREE.Vector3, distancia = 6): Decorado => {
  escena.add(new THREE.HemisphereLight(hora === "noche" ? 0x3a4050 : 0x8a96a8, 0x2a1a10, hora === "noche" ? 0.45 : 0.9));
  if (hora !== "noche") { const d = new THREE.DirectionalLight(0xb8c8dc, 0.8); d.position.set(-8, 6, 2); escena.add(d); }
  return {
    escena, luces, centro, distancia, alturaCam: 1.65,
    niebla: NIEBLA.interior(), grading: GRADING.interior(), bloom: { fuerza: 0.6, radio: 0.5, umbral: 1.5 },
    actualizar: () => {},
  };
};

// laboratorio de la planta alta: la sala larga de las lámparas
export const salaLampara = (hora: Hora): Decorado => {
  const escena = new THREE.Scene();
  const luces: Luz[] = [];
  const W = 14, D = 10, H = 4.2;
  habitacion(escena, W, D, H, MAT.c("paredLab", () => materialPBR("tablas", [0.6, 0.6], { color: 0xd8d2c4 })), hora);
  mesaLaboratorio(escena, luces, -2, -3.2, 6, 3);
  mesaLaboratorio(escena, luces, 4.2, -1.5, 3.2, 9);
  estanteriaFrascos(escena, -2, -4.75, 5, 5);
  estanteriaFrascos(escena, 4.5, -4.75, 3.5, 7);
  // órgano de tubos al fondo (regalo para las noches de trabajo)
  const org: THREE.BufferGeometry[] = [caja(2.2, 1.1, 0.8, -5.8, 0.55, -4.4)];
  for (let i = 0; i < 9; i++) org.push(cilindro(0.06, 1.2 + Math.sin(i / 8 * Math.PI) * 0.9, -6.6 + i * 0.2, 1.1, -4.7, 10));
  escena.add(unir(org, MAT.c("laton", () => new THREE.MeshStandardMaterial({ color: 0xb08a40, roughness: 0.3, metalness: 1 }))));
  // estufa de hierro con su tubo
  escena.add(unir([cilindro(0.35, 1.0, 5.8, 0, 2.5, 16), cilindro(0.08, 3.2, 5.8, 1.0, 2.5, 10)], MAT.hierro()));
  for (const x of [-4.5, -1.5, 1.5, 4.5]) for (const z of [-2.8, 0.5]) colgante(escena, luces, x, 2.9, z, H, 2.2, z < 0);
  return interiorBase(escena, luces, hora, new THREE.Vector3(0, 0, 0.8));
};

// taller de máquinas: la máquina de vapor mueve la dinamo «Mary Ann» con una correa
export const taller = (hora: Hora): Decorado => {
  const escena = new THREE.Scene();
  const luces: Luz[] = [];
  const W = 14, D = 10, H = 4.6;
  habitacion(escena, W, D, H, MAT.ladrillo(), hora, 2);
  const negro = new THREE.MeshStandardMaterial({ color: 0x1e1f22, roughness: 0.35, metalness: 0.8 });
  const cobre = MAT.c("cobre", () => new THREE.MeshStandardMaterial({ color: 0xb06a3a, roughness: 0.3, metalness: 1 }));
  // dinamo: dos electroimanes altos con hilo de cobre, inducido abajo
  const din = new THREE.Group();
  for (const x of [-0.35, 0.35]) {
    din.add(new THREE.Mesh(cilindro(0.2, 1.6, x, 0.6, 0, 20), negro));
    for (let k = 0; k < 14; k++) { const t = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.025, 6, 20), cobre); t.rotation.x = Math.PI / 2; t.position.set(x, 0.75 + k * 0.1, 0); din.add(t); }
  }
  din.add(unir([caja(1.3, 0.25, 0.7, 0, 2.3, 0), caja(1.6, 0.4, 0.9, 0, 0.2, 0)], negro));
  const inducido = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.6, 16), cobre); inducido.rotation.x = Math.PI / 2; inducido.position.set(0, 0.6, 0); din.add(inducido);
  din.position.set(2.2, 0, -3.2);
  escena.add(din);
  // máquina de vapor horizontal con volante
  const vol = new THREE.Group();
  const rueda = new THREE.Mesh(new THREE.TorusGeometry(1.0, 0.08, 10, 40), negro); vol.add(rueda);
  for (let k = 0; k < 6; k++) { const r = new THREE.Mesh(new THREE.BoxGeometry(0.06, 1.9, 0.06), negro); r.rotation.z = (k * Math.PI) / 6; vol.add(r); }
  vol.position.set(-2.6, 1.3, -3.4);
  escena.add(vol);
  escena.add(unir([cilindro(0.32, 1.6, -4.2, 0.6, -3.4, 18), caja(2.4, 0.5, 0.9, -3.6, 0.25, -3.4)], negro));
  const correa = new THREE.Mesh(new THREE.BoxGeometry(4.9, 0.02, 0.18), MAT.c("cuero", () => new THREE.MeshStandardMaterial({ color: 0x4a3020, roughness: 0.7 })));
  correa.position.set(-0.2, 0.95, -3.3); correa.rotation.z = 0.07; escena.add(correa);
  // banco de trabajo y torno
  escena.add(unir([caja(3.2, 0.1, 0.9, -4.5, 0.95, 0.6), caja(0.1, 0.9, 0.8, -6, 0.45, 0.6), caja(0.1, 0.9, 0.8, -3, 0.45, 0.6)], MAT.madera()));
  escena.add(unir([caja(1.6, 0.25, 0.3, -4.6, 1.15, 0.5), cilindro(0.12, 0.3, -5.3, 1.0, 0.5, 14)], negro));
  for (const x of [-3, 0, 3]) colgante(escena, luces, x, 3.2, -1, H, 2.4);
  const d = interiorBase(escena, luces, hora, new THREE.Vector3(0, 0, 0.5));
  d.actualizar = (t) => { vol.rotation.z = -t * 3; inducido.rotation.z = -t * 12; };
  return d;
};

// despacho y biblioteca: escritorio con papeles, tintero, reloj de pared y estanterías de libros
export const despacho = (hora: Hora): Decorado => {
  const escena = new THREE.Scene();
  const luces: Luz[] = [];
  const W = 10, D = 8, H = 4;
  habitacion(escena, W, D, H, MAT.c("paredDesp", () => materialPBR("madera", [1.5, 1.5], { color: 0x8a6a4a })), hora, 2);
  // librerías del suelo al techo
  let s = 11;
  const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  const colLibros = [0x5a2a22, 0x2a3a2a, 0x3a2a1a, 0x6a5a3a, 0x2a2a3a, 0x7a3a2a];
  const mLibros = colLibros.map((c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.8 }));
  for (const bx of [-3.2, 0, 3.2]) {
    const gs: THREE.BufferGeometry[] = [caja(2.8, 3.4, 0.06, bx, 1.7, -3.8)];
    for (let k = 0; k < 7; k++) gs.push(caja(2.8, 0.04, 0.4, bx, 0.15 + k * 0.5, -3.65));
    escena.add(unir(gs, MAT.madera()));
    for (let k = 0; k < 6; k++) for (let x = bx - 1.3; x < bx + 1.3; x += 0.06 + r() * 0.03) {
      const h = 0.28 + r() * 0.12;
      const l = new THREE.Mesh(new THREE.BoxGeometry(0.05 + r() * 0.03, h, 0.26), mLibros[Math.floor(r() * mLibros.length)]);
      l.position.set(x, 0.17 + k * 0.5 + h / 2, -3.6); l.rotation.z = (r() - 0.5) * 0.06; escena.add(l);
    }
  }
  // escritorio con papeles, tintero y pluma
  escena.add(unir([caja(2.4, 0.08, 1.1, 0, 0.92, -1.6), caja(0.5, 0.88, 1.0, -0.9, 0.44, -1.6), caja(0.5, 0.88, 1.0, 0.9, 0.44, -1.6)], MAT.c("escritorio", () => materialPBR("madera", [1, 1], { color: 0x6a4028 }))));
  const papel = new THREE.MeshStandardMaterial({ color: 0xece4d0, roughness: 0.9 });
  for (let i = 0; i < 7; i++) { const p = new THREE.Mesh(new THREE.BoxGeometry(0.21, 0.002, 0.29), papel); p.position.set(-0.5 + r() * 1.0, 0.965 + i * 0.002, -1.6 + (r() - 0.5) * 0.5); p.rotation.y = (r() - 0.5) * 0.6; escena.add(p); }
  const tintero = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.045, 0.06, 14), MAT.c("vidrioOscuro", () => new THREE.MeshPhysicalMaterial({ color: 0x1a1a2a, roughness: 0.05, transmission: 0.3, transparent: true, opacity: 0.9 })));
  tintero.position.set(0.6, 1.0, -1.8); escena.add(tintero);
  // reloj de pared
  const reloj = new THREE.Group();
  reloj.add(unir([caja(0.5, 1.2, 0.18, 0, 0, 0)], MAT.madera()));
  const esfera = new THREE.Mesh(new THREE.CircleGeometry(0.18, 32), new THREE.MeshStandardMaterial({ color: 0xf0e8d8, roughness: 0.5 })); esfera.position.set(0, 0.3, 0.1); reloj.add(esfera);
  reloj.position.set(4.7, 2.3, -2); reloj.rotation.y = -Math.PI / 2; escena.add(reloj);
  // lámpara de escritorio encendida
  escena.add(new THREE.Mesh(cilindro(0.015, 0.35, -0.8, 0.96, -1.9, 6), MAT.c("laton", () => new THREE.MeshStandardMaterial({ color: 0xb08a40, roughness: 0.3, metalness: 1 }))));
  const b = new THREE.Mesh(new THREE.SphereGeometry(0.05, 14, 10), MAT.bombilla()); b.scale.y = 1.4; b.position.set(-0.8, 1.37, -1.9); escena.add(b);
  const l = { pos: b.position.clone(), color: CALIDA_LUZ, intensidad: 2 }; luces.push(l); luzPuntual(escena, l, 10, 5);
  colgante(escena, luces, 0, 2.9, 0.3, H, 1.8);
  return interiorBase(escena, luces, hora, new THREE.Vector3(0, 0, 0.6), 5.5);
};

// salón de la casa de Edison: chimenea con fuego, cuadro, butaca, alfombra, reloj sobre la repisa
export const salon = (hora: Hora): Decorado => {
  const escena = new THREE.Scene();
  const luces: Luz[] = [];
  const W = 10, D = 8, H = 3.8;
  habitacion(escena, W, D, H, MAT.c("papelPintado", () => materialPBR("pano", [6, 6], { color: 0x6a3a3a })), hora, 2);
  // chimenea de ladrillo con repisa de madera y fuego
  escena.add(unir([caja(2.2, 1.4, 0.6, 2.2, 0.7, -3.7)], MAT.ladrillo()));
  escena.add(unir([caja(2.5, 0.1, 0.7, 2.2, 1.45, -3.65)], MAT.madera()));
  const hogar = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.7, 0.1), new THREE.MeshStandardMaterial({ color: 0x050403 })); hogar.position.set(2.2, 0.45, -3.38); escena.add(hogar);
  const llamas: THREE.Mesh[] = [];
  const mFuego = new THREE.MeshStandardMaterial({ color: 0xff8030, emissive: new THREE.Color(1, 0.45, 0.12), emissiveIntensity: 6, transparent: true, opacity: 0.9 });
  for (let i = 0; i < 5; i++) { const f = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.35, 8), mFuego); f.position.set(1.95 + i * 0.12, 0.3, -3.3); escena.add(f); llamas.push(f); }
  const fuego = { pos: new THREE.Vector3(2.2, 0.5, -3.1), color: new THREE.Color(1, 0.5, 0.2), intensidad: 2.4 };
  luces.push(fuego);
  const pFuego = new THREE.PointLight(fuego.color, 20, 10, 2); pFuego.position.copy(fuego.pos); escena.add(pFuego);
  // cuadro con marco dorado
  const marco = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.95, 0.06), MAT.c("oro", () => new THREE.MeshStandardMaterial({ color: 0xb08a40, roughness: 0.35, metalness: 1 }))); marco.position.set(2.2, 2.4, -3.95); escena.add(marco);
  const lienzo = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 0.75), new THREE.MeshStandardMaterial({ color: 0x4a5a48, roughness: 0.8 })); lienzo.position.set(2.2, 2.4, -3.91); escena.add(lienzo);
  // butaca, mesa con lámpara y alfombra
  escena.add(unir([caja(0.9, 0.45, 0.85, -2.2, 0.35, -2.6), caja(0.9, 0.8, 0.15, -2.2, 0.85, -3.0), caja(0.15, 0.3, 0.85, -2.65, 0.7, -2.6), caja(0.15, 0.3, 0.85, -1.75, 0.7, -2.6)], MAT.c("tapiceria", () => materialPBR("pano", [2, 2], { color: 0x3a4a3a }))));
  escena.add(unir([cilindro(0.4, 0.05, -0.6, 0.75, -2.8, 24), cilindro(0.04, 0.75, -0.6, 0, -2.8, 10)], MAT.madera()));
  const b = new THREE.Mesh(new THREE.SphereGeometry(0.05, 14, 10), MAT.bombilla()); b.scale.y = 1.4; b.position.set(-0.6, 1.15, -2.8); escena.add(b);
  escena.add(new THREE.Mesh(cilindro(0.015, 0.35, -0.6, 0.8, -2.8, 6), MAT.madera()));
  const lm = { pos: b.position.clone(), color: CALIDA_LUZ, intensidad: 2 }; luces.push(lm); luzPuntual(escena, lm, 10, 5);
  const alf = new THREE.Mesh(new THREE.PlaneGeometry(4.5, 3), MAT.c("alfombra", () => materialPBR("pano", [3, 2], { color: 0x6a2a2a }))); alf.rotation.x = -Math.PI / 2; alf.position.set(0, 0.005, -0.5); escena.add(alf);
  const relleno = new THREE.PointLight(0xffc890, 9, 14, 1.6); relleno.position.set(0, 3.3, 0.5); escena.add(relleno);
  escena.add(new THREE.HemisphereLight(0x8a6a58, 0x2a1810, 0.55));
  const d = interiorBase(escena, luces, hora, new THREE.Vector3(0, 0, 0.6), 5.5);
  d.actualizar = (t) => {
    llamas.forEach((f, i) => { const k = 0.8 + Math.sin(t * 9 + i * 1.7) * 0.15 + Math.sin(t * 17 + i) * 0.08; f.scale.set(1, k, 1); });
    pFuego.intensity = 20 * (0.85 + Math.sin(t * 11) * 0.08 + Math.sin(t * 23) * 0.05);
  };
  return d;
};

// casa de cristal: el horno del soplador de vidrio, tubos y ampollas sobre el banco
export const casaCristal = (hora: Hora): Decorado => {
  const escena = new THREE.Scene();
  const luces: Luz[] = [];
  habitacion(escena, 10, 8, 3.8, MAT.c("tablasViejas", () => materialPBR("madera", [1.2, 1.2], { color: 0x7a6a58 })), hora, 2);
  escena.add(unir([caja(1.6, 1.6, 1.2, -2.6, 0.8, -3.2), caja(0.5, 1.6, 0.5, -2.6, 2.4, -3.4)], MAT.ladrillo()));
  const boca = new THREE.Mesh(new THREE.CircleGeometry(0.28, 24), new THREE.MeshStandardMaterial({ color: 0xff7020, emissive: new THREE.Color(1, 0.4, 0.08), emissiveIntensity: 9 }));
  boca.position.set(-2.6, 0.9, -2.59); escena.add(boca);
  const horno = { pos: new THREE.Vector3(-2.6, 0.9, -2.3), color: new THREE.Color(1, 0.45, 0.12), intensidad: 3 };
  luces.push(horno);
  const pH = new THREE.PointLight(horno.color, 30, 12, 2); pH.position.copy(horno.pos); escena.add(pH);
  escena.add(unir([caja(3.6, 0.08, 0.9, 1.6, 0.92, -2.6), caja(0.08, 0.9, 0.8, 0, 0.45, -2.6), caja(0.08, 0.9, 0.8, 3.3, 0.45, -2.6)], MAT.madera()));
  const vidrio = MAT.c("vidrio", () => new THREE.MeshPhysicalMaterial({ color: 0xdfeee8, roughness: 0.05, transmission: 0.85, thickness: 0.05, transparent: true, opacity: 0.6, ior: 1.5 }));
  for (let i = 0; i < 14; i++) { const a = new THREE.Mesh(new THREE.SphereGeometry(0.05, 14, 10), vidrio); a.scale.y = 1.5; a.position.set(0.3 + i * 0.22, 1.03, -2.5 + Math.sin(i) * 0.15); escena.add(a); }
  for (let i = 0; i < 6; i++) { const tb = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.9, 8), vidrio); tb.rotation.z = Math.PI / 2; tb.position.set(1.8, 0.98, -2.9 + i * 0.05); escena.add(tb); }
  colgante(escena, luces, 1.5, 2.7, -1, 3.8, 1.6);
  const d = interiorBase(escena, luces, hora, new THREE.Vector3(0, 0, 0.4), 5.5);
  d.actualizar = (t) => { pH.intensity = 30 * (0.9 + Math.sin(t * 7) * 0.06 + Math.sin(t * 19) * 0.04); };
  return d;
};

// sala de conferencias de Newcastle (Swan, febrero de 1879): columnas, atril y una lámpara encendida
export const salaConferencias = (hora: Hora): Decorado => {
  const escena = new THREE.Scene();
  const luces: Luz[] = [];
  habitacion(escena, 14, 12, 6, MAT.c("estuco", () => new THREE.MeshStandardMaterial({ color: 0xb8ac98, roughness: 0.85 })), "noche", 0);
  const marmol = MAT.c("marmol", () => new THREE.MeshStandardMaterial({ color: 0xe0dccf, roughness: 0.35 }));
  for (const x of [-5.5, -3.2, 3.2, 5.5]) escena.add(unir([cilindro(0.3, 5.2, x, 0.4, -5.2, 20, 0.26), caja(0.8, 0.4, 0.8, x, 0.2, -5.2), caja(0.8, 0.4, 0.8, x, 5.8, -5.2)], marmol));
  escena.add(unir([caja(9, 0.4, 4, 0, 0.2, -3.0)], MAT.c("tarimaOscura", () => materialPBR("tarima", [6, 6], { color: 0x8a6a50 }))));
  escena.add(unir([caja(14, 1.4, 0.08, 0, 0.7, -5.9)], MAT.madera()));
  escena.add(unir([caja(0.7, 1.1, 0.5, 1.5, 0.95, -3.2)], MAT.madera()));
  // pizarra con el dibujo de la lámpara y cortinaje de terciopelo
  escena.add(unir([caja(3, 1.8, 0.06, -3.4, 2.6, -5.85)], MAT.c("pizarra", () => new THREE.MeshStandardMaterial({ color: 0x1e2422, roughness: 0.9 }))));
  for (const x of [-6.4, 6.4]) escena.add(unir([caja(1.2, 5.6, 0.2, x, 2.8, -5.7)], MAT.c("terciopelo", () => materialPBR("pano", [2, 4], { color: 0x5a1a22 }))));
  const b = new THREE.Mesh(new THREE.SphereGeometry(0.07, 16, 12), MAT.bombilla()); b.scale.y = 1.4; b.position.set(-1.3, 1.6, -3.0); escena.add(b);
  escena.add(unir([cilindro(0.3, 0.05, -1.3, 0.9, -3.0, 20), cilindro(0.02, 0.6, -1.3, 0.95, -3.0, 6), caja(0.8, 0.5, 0.6, -1.3, 0.65, -3.0)], MAT.madera()));
  const l = { pos: b.position.clone(), color: CALIDA_LUZ, intensidad: 3 }; luces.push(l); luzPuntual(escena, l, 16, 6);
  const d = interiorBase(escena, luces, hora, new THREE.Vector3(0, 0.4, -2.2), 6);
  return d;
};

// elige el decorado de una escena del guion (lugar, hora y props del fondo)
export const elegirDecorado = (fondo: { lugar?: string; hora?: string; props?: (string | { tipo: string })[] } | undefined): { clave: string; crear: () => Decorado } => {
  const lugar = fondo?.lugar ?? "interior";
  const hora = (fondo?.hora ?? "noche") as Hora;
  const props = (fondo?.props ?? []).map((p) => (typeof p === "string" ? p : p.tipo));
  const h: Hora = hora === "amanecer" ? "dia" : hora;
  if (lugar !== "interior") {
    if (props.includes("tren") && !props.includes("laboratorio-menlo")) return { clave: `estacion-${h}`, crear: () => estacion(h) };
    if (props.includes("casa") && !props.includes("laboratorio-menlo")) return { clave: `calle-${h}`, crear: () => calle(h) };
    return { clave: `exterior-${h}`, crear: () => exteriorLaboratorio(h) };
  }
  if (props.includes("dinamo") || props.includes("maquina")) return { clave: `taller-${h}`, crear: () => taller(h) };
  if (props.includes("chimenea") && props.includes("cuadro")) return { clave: `salon-${h}`, crear: () => salon(h) };
  if (props.includes("🔥") || props.includes("🫙")) return { clave: `cristal-${h}`, crear: () => casaCristal(h) };
  if (props.includes("columna")) return { clave: `swan-${h}`, crear: () => salaConferencias(h) };
  if (props.includes("📜") || props.includes("🖋️") || props.includes("reloj")) return { clave: `despacho-${h}`, crear: () => despacho(h) };
  return { clave: `lab-${h}`, crear: () => salaLampara(h) };
};
