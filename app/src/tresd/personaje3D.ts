// Personaje 3D articulado a partir del «Look» del reparto (el mismo que usa el muñeco 2D):
// cuerpo con articulaciones, ropa de época por tipo, cabeza con cara (ojos que parpadean, boca que habla),
// peinados, barbas, gafas y sombreros. Materiales PBR (paño con trama, piel satinada).
import * as THREE from "three";
import { textura } from "./texturas";

export type Look3D = {
  piel: string; pelo: string; peinado?: string; barba?: string; gafas?: boolean; altura?: number; zapatos?: string;
  ropa: { tipo: string; color: string; color2: string; detalle: string };
  sombrero?: string; colorSombrero?: string;
};

const matPano = (c: string, rug = 0.92) => {
  const t = textura("pano", [6, 6]);
  return new THREE.MeshStandardMaterial({ color: new THREE.Color(c), map: t.map, normalMap: t.normalMap, normalScale: new THREE.Vector2(0.6, 0.6), roughness: rug, metalness: 0 });
};
const matPiel = (c: string) => new THREE.MeshPhysicalMaterial({ color: new THREE.Color(c), roughness: 0.55, sheen: 0.35, sheenColor: new THREE.Color(1, 0.6, 0.5), clearcoat: 0.08, clearcoatRoughness: 0.6 });
const matLiso = (c: string, rug = 0.6, metal = 0) => new THREE.MeshStandardMaterial({ color: new THREE.Color(c), roughness: rug, metalness: metal });

const mesh = (g: THREE.BufferGeometry, m: THREE.Material) => { const x = new THREE.Mesh(g, m); x.castShadow = x.receiveShadow = true; return x; };
const capsula = (r: number, largo: number, m: THREE.Material, r2?: number) => {
  // cápsula que cuelga hacia -y desde su articulación
  const g = r2 === undefined ? new THREE.CapsuleGeometry(r, largo, 6, 14) : new THREE.CylinderGeometry(r2, r, largo, 14, 1);
  g.translate(0, -largo / 2, 0);
  return mesh(g, m);
};
const elipsoide = (rx: number, ry: number, rz: number, m: THREE.Material, seg = 24) => { const x = mesh(new THREE.SphereGeometry(1, seg, Math.round(seg * 0.75)), m); x.scale.set(rx, ry, rz); return x; };
// tronco por revolución (perfil [radio, altura]), aplastado en profundidad
const tronco = (perfil: [number, number][], m: THREE.Material, prof = 0.72) => {
  const g = new THREE.LatheGeometry(perfil.map(([r, y]) => new THREE.Vector2(r, y)), 28);
  g.scale(1, 1, prof);
  return mesh(g, m);
};

export class Personaje3D {
  raiz = new THREE.Group();
  cadera = new THREE.Group();
  pecho = new THREE.Group();
  cuello = new THREE.Group();
  cabeza = new THREE.Group();
  hombro: THREE.Group[] = [new THREE.Group(), new THREE.Group()];
  codo: THREE.Group[] = [new THREE.Group(), new THREE.Group()];
  muslo: THREE.Group[] = [new THREE.Group(), new THREE.Group()];
  rodilla: THREE.Group[] = [new THREE.Group(), new THREE.Group()];
  parpados: THREE.Mesh[] = [];
  boca!: THREE.Mesh;
  escala: number;
  mujer: boolean;
  constructor(public look: Look3D, public semilla = 1) {
    this.escala = (look.altura ?? 1) * 1.0;
    this.mujer = look.ropa.tipo === "vestido";
    this.construir();
    this.raiz.scale.setScalar(this.escala);
  }

  private construir() {
    const L = this.look, r = L.ropa;
    const piel = matPiel(L.piel);
    const pelo = matLiso(L.pelo, 0.7);
    const zap = matLiso(L.zapatos ?? "#1a1a1a", 0.35, 0.1);
    const camisa = matPano(r.tipo === "traje" || r.tipo === "abrigo" ? "#ece6da" : r.color, 0.85);
    const pantalon = matPano(r.tipo === "vestido" ? r.color2 : r.color2);
    const chaqueta = matPano(r.color);
    const chaleco = matPano(r.tipo === "camisa" ? r.color2 : r.color2);
    const detalle = matPano(r.detalle);

    this.raiz.add(this.cadera);
    this.cadera.position.y = 0.95;
    // piernas (en vestido van ocultas, pero las dejamos para caminar)
    for (const s of [0, 1]) {
      const lado = s === 0 ? -1 : 1;
      const m = this.muslo[s], rod = this.rodilla[s];
      m.position.set(lado * 0.1, 0, 0);
      this.cadera.add(m);
      m.add(capsula(0.088, 0.36, pantalon));
      rod.position.y = -0.45;
      m.add(rod);
      rod.add(capsula(0.072, 0.37, pantalon));
      rod.add(elipsoide(0.078, 0.078, 0.078, pantalon, 12));
      const pie = mesh(new THREE.CapsuleGeometry(0.05, 0.14, 4, 10), zap);
      pie.rotation.x = Math.PI / 2;
      pie.position.set(0, -0.46, 0.05);
      pie.scale.set(1.1, 1, 0.75);
      rod.add(pie);
    }
    // pelvis
    this.cadera.add(elipsoide(0.19, 0.12, 0.135, pantalon));
    // pecho (gira sobre la cintura)
    this.cadera.add(this.pecho);
    this.pecho.position.y = 0.05;
    const torso: [number, number][] = [[0.0, -0.02], [0.17, 0.0], [0.172, 0.12], [0.19, 0.3], [0.21, 0.42], [0.19, 0.5], [0.08, 0.55], [0.0, 0.56]];
    if (this.mujer) {
      this.pecho.add(tronco([[0.0, -0.02], [0.13, 0.0], [0.125, 0.12], [0.16, 0.32], [0.165, 0.42], [0.15, 0.5], [0.06, 0.55], [0.0, 0.56]], chaqueta));
      // falda larga hasta el suelo, con vuelo
      const falda = tronco([[0.0, 0.05], [0.14, 0.05], [0.2, -0.25], [0.3, -0.6], [0.38, -0.93], [0.0, -0.93]], matPano(r.color2), 0.85);
      this.cadera.add(falda);
      // cuello alto de encaje
      const cuelloE = mesh(new THREE.CylinderGeometry(0.06, 0.07, 0.06, 18), detalle);
      cuelloE.position.y = 0.56;
      this.pecho.add(cuelloE);
    } else {
      this.pecho.add(tronco(torso, camisa));
      if (r.tipo === "camisa") {
        // chaleco abotonado
        const ch = tronco([[0.0, 0.02], [0.185, 0.02], [0.185, 0.14], [0.197, 0.3], [0.217, 0.42], [0.13, 0.49], [0.0, 0.47]], chaleco);
        this.pecho.add(ch);
        for (let k = 0; k < 5; k++) { const b = elipsoide(0.008, 0.008, 0.005, matLiso("#c8b070", 0.3, 0.8), 8); b.position.set(0, 0.08 + k * 0.07, 0.13); this.pecho.add(b); }
        // cadena del reloj de bolsillo
        const cad = new THREE.Mesh(new THREE.TorusGeometry(0.07, 0.003, 4, 16, Math.PI), matLiso("#d4b46a", 0.25, 1));
        cad.position.set(0.05, 0.16, 0.12); cad.rotation.z = Math.PI;
        this.pecho.add(cad);
      } else {
        // levita o abrigo largo, con solapas
        const largo = r.tipo === "abrigo" ? -0.55 : -0.25;
        this.pecho.add(tronco([[0.0, largo], [0.26, largo], [0.22, -0.1], [0.192, 0.05], [0.2, 0.3], [0.225, 0.42], [0.205, 0.5], [0.09, 0.555], [0.0, 0.56]], chaqueta));
        for (const lado of [-1, 1]) {
          const sol = mesh(new THREE.BoxGeometry(0.05, 0.22, 0.012), detalle === chaqueta ? chaqueta : matPano(r.color2));
          sol.position.set(lado * 0.06, 0.38, 0.145); sol.rotation.z = lado * -0.35; sol.rotation.x = -0.25;
          this.pecho.add(sol);
        }
        // pechera blanca y corbata
        const pech = mesh(new THREE.BoxGeometry(0.07, 0.12, 0.01), camisa);
        pech.position.set(0, 0.44, 0.13); pech.rotation.x = -0.3;
        this.pecho.add(pech);
      }
      // cuello de camisa y lazo
      const cuelloC = mesh(new THREE.CylinderGeometry(0.058, 0.064, 0.05, 18), camisa);
      cuelloC.position.y = 0.56;
      this.pecho.add(cuelloC);
      const lazo = elipsoide(0.035, 0.014, 0.012, matPano(r.tipo === "camisa" ? "#2a2420" : "#141414"), 10);
      lazo.position.set(0, 0.55, 0.065);
      this.pecho.add(lazo);
    }
    // brazos
    for (const s of [0, 1]) {
      const lado = s === 0 ? -1 : 1;
      const h = this.hombro[s], c = this.codo[s];
      h.position.set(lado * 0.225, 0.47, 0);
      this.pecho.add(h);
      const manga = this.mujer ? matPano(r.color) : r.tipo === "camisa" ? camisa : chaqueta;
      h.add(capsula(0.068, 0.25, manga));
      h.add(elipsoide(0.075, 0.07, 0.075, manga, 14));
      c.position.y = -0.3;
      h.add(c);
      c.add(capsula(0.058, 0.21, manga));
      c.add(elipsoide(0.062, 0.062, 0.062, manga, 12));
      if (r.tipo !== "camisa" && !this.mujer) { const puno = mesh(new THREE.CylinderGeometry(0.044, 0.046, 0.03, 12), camisa); puno.position.y = -0.255; c.add(puno); }
      const mano = elipsoide(0.045, 0.065, 0.03, piel, 14);
      mano.position.y = -0.31;
      c.add(mano);
      const pulgar = capsula(0.012, 0.03, piel);
      pulgar.position.set(lado * -0.03, -0.29, 0.015); pulgar.rotation.z = lado * 0.6;
      c.add(pulgar);
    }
    // cuello y cabeza
    this.cuello.position.y = 0.57;
    this.pecho.add(this.cuello);
    this.cuello.add(capsula(0.045, 0.06, piel, 0.045).translateY(0.08));
    this.cabeza.position.y = 0.1;
    this.cuello.add(this.cabeza);
    const craneo = elipsoide(0.098, 0.118, 0.108, piel, 32);
    craneo.position.y = 0.11;
    this.cabeza.add(craneo);
    const mandibula = elipsoide(0.082, 0.07, 0.09, piel, 24);
    mandibula.position.set(0, 0.06, 0.012);
    this.cabeza.add(mandibula);
    const nariz = mesh(new THREE.ConeGeometry(0.018, 0.05, 10), piel);
    nariz.rotation.x = Math.PI / 2 + 0.35; nariz.position.set(0, 0.1, 0.112);
    this.cabeza.add(nariz);
    const punta = elipsoide(0.016, 0.014, 0.014, piel, 10); punta.position.set(0, 0.085, 0.128); this.cabeza.add(punta);
    for (const lado of [-1, 1]) {
      const oreja = elipsoide(0.013, 0.026, 0.01, piel, 10); oreja.position.set(lado * 0.096, 0.11, -0.005); this.cabeza.add(oreja);
      const ojo = elipsoide(0.017, 0.014, 0.01, matLiso("#f4f0ea", 0.15), 12); ojo.position.set(lado * 0.038, 0.128, 0.094); this.cabeza.add(ojo);
      const iris = elipsoide(0.009, 0.009, 0.006, matLiso("#3a2c22", 0.1), 10); iris.position.set(lado * 0.038, 0.128, 0.102); this.cabeza.add(iris);
      const brillo = elipsoide(0.0025, 0.0025, 0.002, new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xffffff, emissiveIntensity: 0.6 }), 6); brillo.position.set(lado * 0.038 + 0.003, 0.131, 0.106); this.cabeza.add(brillo);
      const parp = elipsoide(0.019, 0.016, 0.012, piel, 12); parp.position.set(lado * 0.038, 0.14, 0.095); parp.scale.y = 0.001; this.cabeza.add(parp); this.parpados.push(parp);
      const ceja = mesh(new THREE.BoxGeometry(0.035, 0.007, 0.01), pelo); ceja.position.set(lado * 0.04, 0.152, 0.1); ceja.rotation.z = lado * -0.12; this.cabeza.add(ceja);
    }
    this.boca = elipsoide(0.022, 0.006, 0.008, matLiso("#6a2e2a", 0.4), 12);
    this.boca.position.set(0, 0.052, 0.098);
    this.cabeza.add(this.boca);
    // pelo
    const p = L.peinado ?? "corto";
    const casquete = mesh(new THREE.SphereGeometry(1, 28, 18, 0, Math.PI * 2, 0, Math.PI * (this.mujer ? 0.56 : 0.44)), pelo);
    casquete.scale.set(0.104, 0.128, 0.116); casquete.position.y = 0.118; casquete.rotation.x = -0.35;
    const nuca = elipsoide(0.095, 0.075, 0.06, pelo, 16); nuca.position.set(0, 0.12, -0.06); this.cabeza.add(nuca);
    const tupe = elipsoide(0.07, 0.03, 0.05, pelo, 14); tupe.position.set(0.015, 0.215, 0.04); tupe.rotation.z = -0.2; this.cabeza.add(tupe);
    this.cabeza.add(casquete);
    if (!this.mujer) for (const lado of [-1, 1]) { const pat = elipsoide(0.01, 0.03, 0.02, pelo, 8); pat.position.set(lado * 0.093, 0.1, 0.03); this.cabeza.add(pat); }
    if (p === "mono") { const mono = elipsoide(0.05, 0.045, 0.045, pelo); mono.position.set(0, 0.17, -0.09); this.cabeza.add(mono); }
    if (p === "trenzas") for (const lado of [-1, 1]) { const tr = capsula(0.018, 0.18, pelo); tr.position.set(lado * 0.08, 0.08, -0.04); this.cabeza.add(tr); }
    // barba y bigote
    if (L.barba === "corta" || L.barba === "larga") {
      const b = mesh(new THREE.SphereGeometry(1, 24, 16, Math.PI * 0.1, Math.PI * 0.8, Math.PI * 0.45, Math.PI * 0.5), pelo);
      b.scale.set(0.095, L.barba === "larga" ? 0.14 : 0.09, 0.105); b.position.set(0, 0.075, 0.0); b.rotation.y = Math.PI / 2 + Math.PI;
      b.rotation.y = 0;
      this.cabeza.add(b);
      const bb = elipsoide(0.06, 0.04, 0.05, pelo, 14); bb.position.set(0, 0.025, 0.06); this.cabeza.add(bb);
    }
    if (L.barba === "bigote" || L.barba === "corta") { const big = capsula(0.011, 0.045, pelo); big.rotation.z = Math.PI / 2; big.position.set(0.0225, 0.072, 0.108); this.cabeza.add(big); }
    // gafas de alambre
    if (L.gafas) {
      const metal = matLiso("#b8a070", 0.25, 1);
      for (const lado of [-1, 1]) { const aro = mesh(new THREE.TorusGeometry(0.022, 0.0025, 6, 20), metal); aro.position.set(lado * 0.038, 0.128, 0.112); this.cabeza.add(aro); }
      const puente = mesh(new THREE.CylinderGeometry(0.002, 0.002, 0.03, 4), metal); puente.rotation.z = Math.PI / 2; puente.position.set(0, 0.13, 0.114); this.cabeza.add(puente);
    }
    // sombreros
    const cs = L.colorSombrero ?? "#161616";
    if (L.sombrero === "copa") {
      const ms = matLiso(cs, 0.45);
      const c = mesh(new THREE.CylinderGeometry(0.1, 0.095, 0.17, 24), ms); c.position.y = 0.3; this.cabeza.add(c);
      const ala = mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.01, 28), ms); ala.position.y = 0.215; this.cabeza.add(ala);
      const cinta = mesh(new THREE.CylinderGeometry(0.0975, 0.0975, 0.03, 24), matLiso("#2a2a2a", 0.3)); cinta.position.y = 0.23; this.cabeza.add(cinta);
    } else if (L.sombrero === "ala") {
      const ms = matLiso(cs, 0.6);
      const c = mesh(new THREE.SphereGeometry(0.105, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2), ms); c.position.y = 0.2; c.scale.y = 0.9; this.cabeza.add(c);
      const ala = mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.01, 28), ms); ala.position.y = 0.2; this.cabeza.add(ala);
    } else if (L.sombrero === "panuelo") {
      const c = mesh(new THREE.SphereGeometry(0.112, 20, 12, 0, Math.PI * 2, 0, Math.PI * 0.55), matPano(cs)); c.position.y = 0.12; c.rotation.x = -0.25; this.cabeza.add(c);
    }
  }

  // pose y gesto: accion como en el 2D; habla de 0 a 1 (amplitud de la voz); t en segundos
  animar(accion: string, t: number, habla: number) {
    const s = this.semilla;
    const respira = Math.sin(t * 1.6 + s) * 0.012;
    const P = (g: THREE.Group, x = 0, y = 0, z = 0) => g.rotation.set(x, y, z);
    // reposo
    this.raiz.position.y = 0;
    this.cadera.position.y = 0.95;
    P(this.cadera); P(this.pecho, respira, Math.sin(t * 0.4 + s) * 0.03, 0); P(this.cuello); P(this.cabeza, Math.sin(t * 0.7 + s) * 0.03, Math.sin(t * 0.33 + s * 2) * 0.12, 0);
    for (const k of [0, 1]) { const lado = k === 0 ? -1 : 1; P(this.hombro[k], 0.05, 0, lado * 0.12); P(this.codo[k], -0.15, 0, 0); P(this.muslo[k]); P(this.rodilla[k]); }
    const brazoD = 1, brazoI = 0; // índices: 1 = derecho (lado +x), 0 = izquierdo
    switch (accion) {
      case "hablar": {
        const g = Math.sin(t * 2.3 + s) * 0.5 + 0.5;
        P(this.hombro[brazoD], -0.5 - g * 0.3, 0.2, 0.25); P(this.codo[brazoD], -0.9 - g * 0.3, 0, 0);
        P(this.hombro[brazoI], -0.25, 0, -0.2); P(this.codo[brazoI], -0.6, 0, 0);
        break;
      }
      case "senalar": P(this.hombro[brazoD], -1.45, 0.25, 0.15); P(this.codo[brazoD], -0.1, 0, 0); this.cabeza.rotation.y += 0.25; break;
      case "pensar": P(this.hombro[brazoD], -1.2, 0.5, 0.35); P(this.codo[brazoD], -2.2, 0, 0); P(this.hombro[brazoI], -0.4, 0, -0.1); P(this.codo[brazoI], -1.3, 0, 0); this.cabeza.rotation.x += 0.12; this.cabeza.rotation.z = 0.08; break;
      case "celebrar": {
        const b = Math.sin(t * 6) * 0.1;
        P(this.hombro[brazoD], -2.6 + b, 0, 0.35); P(this.codo[brazoD], -0.3, 0, 0); P(this.hombro[brazoI], -2.6 - b, 0, -0.35); P(this.codo[brazoI], -0.3, 0, 0);
        this.raiz.position.y = Math.max(0, Math.sin(t * 6)) * 0.03; break;
      }
      case "saludar": { const w = Math.sin(t * 7) * 0.35; P(this.hombro[brazoD], -2.5, 0, 0.5); P(this.codo[brazoD], -0.6, 0, w); break; }
      case "escribir": case "trabajar": {
        const w = Math.sin(t * (accion === "escribir" ? 9 : 4)) * 0.08;
        P(this.pecho, 0.25, 0, 0); P(this.cabeza, 0.35, 0, 0);
        P(this.hombro[brazoD], -0.7 + w, 0.2, 0.1); P(this.codo[brazoD], -1.2, 0, 0); P(this.hombro[brazoI], -0.6, -0.2, -0.1); P(this.codo[brazoI], -1.3 - w, 0, 0);
        break;
      }
      case "caminar": {
        const f = t * 5.2;
        for (const k of [0, 1]) { const fase = k === 0 ? 0 : Math.PI; P(this.muslo[k], Math.sin(f + fase) * 0.45); P(this.rodilla[k], Math.max(0, -Math.sin(f + fase + 0.6)) * 0.8); P(this.hombro[k], -Math.sin(f + fase) * 0.35, 0, (k === 0 ? -1 : 1) * 0.1); }
        this.cadera.position.y = 0.95 - Math.abs(Math.cos(f)) * 0.025; break;
      }
      case "sentado": for (const k of [0, 1]) { P(this.muslo[k], -1.5); P(this.rodilla[k], 1.5); P(this.hombro[k], -0.5, 0, 0); P(this.codo[k], -0.8); } this.cadera.position.y = 0.5; break;
      case "asustado": P(this.pecho, -0.15, 0, 0); for (const k of [0, 1]) { const lado = k === 0 ? -1 : 1; P(this.hombro[k], -1.6, 0, lado * 0.4); P(this.codo[k], -1.4); } break;
      case "cargar": for (const k of [0, 1]) { P(this.hombro[k], -0.9, 0, 0); P(this.codo[k], -1.2); } break;
      default: break;
    }
    // parpadeo cada 3-6 s
    const ciclo = 3 + (s % 3);
    const fase = (t + s * 1.7) % ciclo;
    const cerrado = fase < 0.12 ? Math.sin((fase / 0.12) * Math.PI) : 0;
    for (const p of this.parpados) p.scale.y = 0.001 + cerrado * 0.016;
    // boca: se abre con la voz
    this.boca.scale.set(0.022 * (1 - habla * 0.2), 0.006 + habla * 0.018, 0.008);
  }
}
