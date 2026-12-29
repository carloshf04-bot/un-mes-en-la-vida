// Cadena de efectos del 3D: escena HDR → niebla volumétrica (mitad de resolución) → bloom emisivo → etalonaje.
// También la lluvia (rayas instanciadas iluminadas por las farolas) y el suelo mojado con reflejo plano.
import * as THREE from "three";
import { UnrealBloomPass } from "three/examples/jsm/postprocessing/UnrealBloomPass.js";
import { Reflector } from "three/examples/jsm/objects/Reflector.js";

export type Luz = { pos: THREE.Vector3; color: THREE.Color; intensidad: number };
export const MAX_LUCES = 12;

const quad = () => {
  const s = new THREE.Scene();
  const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const m = new THREE.Mesh(new THREE.PlaneGeometry(2, 2));
  m.frustumCulled = false;
  s.add(m);
  return { s, cam, m };
};

const RUIDO3 = /* glsl */ `
float h13(vec3 p){ p = fract(p*0.1031); p += dot(p, p.zyx+31.32); return fract((p.x+p.y)*p.z); }
float ruido3(vec3 p){
  vec3 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f);
  return mix(mix(mix(h13(i),h13(i+vec3(1,0,0)),f.x), mix(h13(i+vec3(0,1,0)),h13(i+vec3(1,1,0)),f.x),f.y),
             mix(mix(h13(i+vec3(0,0,1)),h13(i+vec3(1,0,1)),f.x), mix(h13(i+vec3(0,1,1)),h13(i+vec3(1,1,1)),f.x),f.y), f.z);
}`;

// --- niebla volumétrica: marcha de rayos por la profundidad, con densidad por altura + ruido 3D
// y dispersión de cada farola (fase hacia delante). Devuelve rgb = luz dispersada, a = transmitancia.
const nieblaFrag = /* glsl */ `
precision highp float;
uniform sampler2D tDepth;
uniform mat4 projInv, viewInv;
uniform vec3 camPos;
uniform float tiempo, densidad, caida, ruidoK, lejos, alturaBase;
uniform vec3 colorAmbiente;
uniform vec3 lucesPos[${MAX_LUCES}];
uniform vec3 lucesColor[${MAX_LUCES}];
uniform int nLuces;
varying vec2 vUv;
${RUIDO3}
float hash12(vec2 p){ vec3 p3 = fract(vec3(p.xyx)*0.1031); p3 += dot(p3, p3.yzx+33.33); return fract((p3.x+p3.y)*p3.z); }
void main(){
  float d = texture2D(tDepth, vUv).x;
  vec4 ndc = vec4(vUv*2.0-1.0, d*2.0-1.0, 1.0);
  vec4 v = projInv*ndc; v /= v.w;
  vec3 w = (viewInv*v).xyz;
  vec3 dir = w - camPos;
  float L = length(dir); dir /= L;
  L = min(L, lejos);
  const int N = 20;
  float paso = L/float(N);
  float t = paso*hash12(gl_FragCoord.xy + tiempo*7.0);
  float T = 1.0; vec3 S = vec3(0.0);
  for(int i=0;i<N;i++){
    vec3 p = camPos + dir*t;
    float n = ruido3(p*0.18 + vec3(tiempo*0.25, -tiempo*0.05, tiempo*0.12))*0.65 + ruido3(p*0.55 - vec3(0.0, tiempo*0.2, 0.0))*0.35;
    float sigma = densidad*exp(-caida*max(p.y-alturaBase, 0.0))*mix(1.0, n*1.8, ruidoK);
    vec3 luz = colorAmbiente;
    for(int k=0;k<${MAX_LUCES};k++){
      if(k>=nLuces) break;
      vec3 q = lucesPos[k]-p; float r2 = dot(q,q);
      float fase = 0.6 + 0.9*pow(max(dot(normalize(q), -dir), 0.0), 6.0);
      luz += lucesColor[k]*0.9*fase/(1.0 + r2*1.8);
    }
    float a = exp(-sigma*paso);
    S += T*(1.0-a)*luz;
    T *= a;
    t += paso;
  }
  gl_FragColor = vec4(S, T);
}`;

const componerFrag = /* glsl */ `
precision highp float;
uniform sampler2D tColor, tNiebla;
varying vec2 vUv;
void main(){
  vec4 n = texture2D(tNiebla, vUv);
  vec3 c = texture2D(tColor, vUv).rgb;
  gl_FragColor = vec4(c*n.a + n.rgb, 1.0);
}`;

// --- etalonaje: exposición, ACES, separación de tonos (sombras frías, luces cálidas), contraste, saturación,
// aberración cromática en los bordes, vineta y grano de película
const gradingFrag = /* glsl */ `
precision highp float;
uniform sampler2D tColor;
uniform float exposicion, saturacion, contraste, vineta, grano, tiempo, aberracion;
uniform vec3 sombras, luces, levantar;
varying vec2 vUv;
vec3 aces(vec3 x){ return clamp((x*(2.51*x+0.03))/(x*(2.43*x+0.59)+0.14), 0.0, 1.0); }
float h12(vec2 p){ vec3 p3 = fract(vec3(p.xyx)*0.1031); p3 += dot(p3, p3.yzx+33.33); return fract((p3.x+p3.y)*p3.z); }
void main(){
  vec2 c0 = vUv-0.5;
  vec2 off = c0*dot(c0,c0)*aberracion;
  vec3 col = vec3(texture2D(tColor, vUv+off).r, texture2D(tColor, vUv).g, texture2D(tColor, vUv-off).b);
  col = aces(col*exposicion);
  float l = dot(col, vec3(0.2126,0.7152,0.0722));
  col *= mix(sombras, luces, smoothstep(0.05, 0.6, l));
  col = mix(vec3(l), col, saturacion);
  col = (col-0.5)*contraste+0.5;
  col = col + levantar*(1.0-col);
  col = pow(max(col, 0.0), vec3(1.0/2.2));
  float v = smoothstep(0.85, 0.2, length(c0*vec2(1.0, 0.78)));
  col *= mix(1.0-vineta, 1.0, v);
  col += (h12(vUv*1931.0 + tiempo*17.0)-0.5)*grano;
  gl_FragColor = vec4(col, 1.0);
}`;

const vert = /* glsl */ `varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`;

export type Grading = { exposicion: number; saturacion: number; contraste: number; vineta: number; grano: number; aberracion: number; sombras: THREE.Color; luces: THREE.Color; levantar: THREE.Color };
export type Niebla = { densidad: number; caida: number; ruidoK: number; lejos: number; alturaBase: number; colorAmbiente: THREE.Color };

export class Postpro {
  rtEscena: THREE.WebGLRenderTarget;
  rtNiebla: THREE.WebGLRenderTarget;
  rtMezcla: THREE.WebGLRenderTarget;
  bloom: UnrealBloomPass;
  q = quad();
  mNiebla: THREE.ShaderMaterial;
  mComponer: THREE.ShaderMaterial;
  mGrading: THREE.ShaderMaterial;
  constructor(public renderer: THREE.WebGLRenderer, w: number, h: number, bloom: { fuerza: number; radio: number; umbral: number }) {
    const hdr = { type: THREE.HalfFloatType, format: THREE.RGBAFormat, samples: 0 };
    this.rtEscena = new THREE.WebGLRenderTarget(w, h, { ...hdr, depthTexture: new THREE.DepthTexture(w, h, THREE.UnsignedIntType) });
    this.rtNiebla = new THREE.WebGLRenderTarget(Math.round(w / 2), Math.round(h / 2), hdr);
    this.rtMezcla = new THREE.WebGLRenderTarget(w, h, hdr);
    this.bloom = new UnrealBloomPass(new THREE.Vector2(w, h), bloom.fuerza, bloom.radio, bloom.umbral);
    const lucesPos = Array.from({ length: MAX_LUCES }, () => new THREE.Vector3());
    const lucesColor = Array.from({ length: MAX_LUCES }, () => new THREE.Vector3());
    this.mNiebla = new THREE.ShaderMaterial({
      vertexShader: vert, fragmentShader: nieblaFrag, depthTest: false, depthWrite: false,
      uniforms: { tDepth: { value: this.rtEscena.depthTexture }, projInv: { value: new THREE.Matrix4() }, viewInv: { value: new THREE.Matrix4() }, camPos: { value: new THREE.Vector3() },
        tiempo: { value: 0 }, densidad: { value: 0.05 }, caida: { value: 0.25 }, ruidoK: { value: 0.7 }, lejos: { value: 90 }, alturaBase: { value: 0 }, colorAmbiente: { value: new THREE.Color() },
        lucesPos: { value: lucesPos }, lucesColor: { value: lucesColor }, nLuces: { value: 0 } },
    });
    this.mComponer = new THREE.ShaderMaterial({ vertexShader: vert, fragmentShader: componerFrag, depthTest: false, depthWrite: false, uniforms: { tColor: { value: this.rtEscena.texture }, tNiebla: { value: this.rtNiebla.texture } } });
    this.mGrading = new THREE.ShaderMaterial({
      vertexShader: vert, fragmentShader: gradingFrag, depthTest: false, depthWrite: false,
      uniforms: { tColor: { value: this.rtMezcla.texture }, exposicion: { value: 1 }, saturacion: { value: 1 }, contraste: { value: 1 }, vineta: { value: 0.3 }, grano: { value: 0.03 }, tiempo: { value: 0 }, aberracion: { value: 0.004 },
        sombras: { value: new THREE.Color(1, 1, 1) }, luces: { value: new THREE.Color(1, 1, 1) }, levantar: { value: new THREE.Color(0, 0, 0) } },
    });
  }
  pasada(m: THREE.Material, destino: THREE.WebGLRenderTarget | null) {
    this.q.m.material = m;
    this.renderer.setRenderTarget(destino);
    this.renderer.render(this.q.s, this.q.cam);
  }
  render(escena: THREE.Scene, cam: THREE.PerspectiveCamera, tiempo: number, luces: Luz[], niebla: Niebla, g: Grading) {
    const r = this.renderer;
    r.setRenderTarget(this.rtEscena);
    r.render(escena, cam);
    const u = this.mNiebla.uniforms;
    u.projInv.value.copy(cam.projectionMatrixInverse);
    u.viewInv.value.copy(cam.matrixWorld);
    u.camPos.value.setFromMatrixPosition(cam.matrixWorld);
    u.tiempo.value = tiempo;
    u.densidad.value = niebla.densidad; u.caida.value = niebla.caida; u.ruidoK.value = niebla.ruidoK; u.lejos.value = niebla.lejos; u.alturaBase.value = niebla.alturaBase;
    u.colorAmbiente.value.copy(niebla.colorAmbiente);
    const ls = luces.slice(0, MAX_LUCES);
    ls.forEach((l, i) => { u.lucesPos.value[i].copy(l.pos); u.lucesColor.value[i].set(l.color.r * l.intensidad, l.color.g * l.intensidad, l.color.b * l.intensidad); });
    u.nLuces.value = ls.length;
    this.pasada(this.mNiebla, this.rtNiebla);
    this.pasada(this.mComponer, this.rtMezcla);
    this.bloom.render(r, this.rtMezcla, this.rtMezcla, 0, false);
    const gu = this.mGrading.uniforms;
    gu.exposicion.value = g.exposicion; gu.saturacion.value = g.saturacion; gu.contraste.value = g.contraste; gu.vineta.value = g.vineta; gu.grano.value = g.grano; gu.aberracion.value = g.aberracion;
    gu.sombras.value.copy(g.sombras); gu.luces.value.copy(g.luces); gu.levantar.value.copy(g.levantar); gu.tiempo.value = tiempo;
    this.pasada(this.mGrading, null);
  }
  dispose() {
    this.rtEscena.dispose(); this.rtNiebla.dispose(); this.rtMezcla.dispose(); this.bloom.dispose();
    this.mNiebla.dispose(); this.mComponer.dispose(); this.mGrading.dispose();
  }
}

// --- lluvia: rayas finas que caen en una caja alrededor de un centro; cada gota brilla más cerca de las farolas
const lluviaVert = /* glsl */ `
attribute vec4 semilla;
uniform float tiempo, alto, velocidad;
uniform vec3 centro, caja;
uniform vec3 camPos;
varying float vBrillo;
varying vec2 vUv;
varying vec3 vPos;
void main(){
  vec3 base = centro + (semilla.xyz-0.5)*caja;
  base.y = centro.y - caja.y*0.5 + mod(semilla.y*caja.y - tiempo*velocidad*(0.85+semilla.w*0.3), caja.y);
  vec3 haciaCam = normalize(vec3(camPos.x-base.x, 0.0, camPos.z-base.z));
  vec3 lado = normalize(cross(vec3(0.0,1.0,0.0), haciaCam));
  vec3 viento = vec3(0.12, 0.0, 0.04);
  vec3 p = base + lado*position.x + (vec3(0.0,1.0,0.0)+viento)*position.y*alto;
  vUv = uv;
  vPos = p;
  vBrillo = 0.35 + semilla.w*0.5;
  gl_Position = projectionMatrix*viewMatrix*vec4(p, 1.0);
}`;
const lluviaFrag = /* glsl */ `
precision highp float;
uniform vec3 lucesPos[${MAX_LUCES}];
uniform vec3 lucesColor[${MAX_LUCES}];
uniform int nLuces;
uniform vec3 ambiente;
varying float vBrillo;
varying vec2 vUv;
varying vec3 vPos;
void main(){
  float bordes = (1.0-abs(vUv.x*2.0-1.0)) * smoothstep(0.0, 0.25, vUv.y) * smoothstep(1.0, 0.6, vUv.y);
  vec3 c = ambiente;
  for(int k=0;k<${MAX_LUCES};k++){ if(k>=nLuces) break; vec3 q = lucesPos[k]-vPos; c += lucesColor[k]*2.5/(1.0+dot(q,q)*1.2); }
  gl_FragColor = vec4(c*vBrillo, bordes*0.55);
}`;

export const crearLluvia = (n: number, centro: THREE.Vector3, caja: THREE.Vector3, semilla = 7) => {
  const g = new THREE.InstancedBufferGeometry();
  const base = new THREE.PlaneGeometry(0.014, 1, 1, 1);
  base.translate(0, 0.5, 0);
  g.index = base.index;
  g.setAttribute("position", base.getAttribute("position"));
  g.setAttribute("uv", base.getAttribute("uv"));
  let s = semilla;
  const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  const sem = new Float32Array(n * 4).map(() => r());
  g.setAttribute("semilla", new THREE.InstancedBufferAttribute(sem, 4));
  g.instanceCount = n;
  const lucesPos = Array.from({ length: MAX_LUCES }, () => new THREE.Vector3());
  const lucesColor = Array.from({ length: MAX_LUCES }, () => new THREE.Vector3());
  const m = new THREE.ShaderMaterial({
    vertexShader: lluviaVert, fragmentShader: lluviaFrag, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    uniforms: { tiempo: { value: 0 }, alto: { value: 0.55 }, velocidad: { value: 9 }, centro: { value: centro.clone() }, caja: { value: caja.clone() }, camPos: { value: new THREE.Vector3() },
      lucesPos: { value: lucesPos }, lucesColor: { value: lucesColor }, nLuces: { value: 0 }, ambiente: { value: new THREE.Color(0.05, 0.06, 0.08) } },
  });
  const mesh = new THREE.Mesh(g, m);
  mesh.frustumCulled = false;
  const actualizar = (t: number, cam: THREE.Camera, luces: Luz[]) => {
    m.uniforms.tiempo.value = t;
    m.uniforms.camPos.value.setFromMatrixPosition(cam.matrixWorld);
    const ls = luces.slice(0, MAX_LUCES);
    ls.forEach((l, i) => { m.uniforms.lucesPos.value[i].copy(l.pos); m.uniforms.lucesColor.value[i].set(l.color.r * l.intensidad, l.color.g * l.intensidad, l.color.b * l.intensidad); });
    m.uniforms.nLuces.value = ls.length;
  };
  return { mesh, actualizar };
};

// --- suelo mojado: reflector plano semitransparente con charcos (máscara de ruido) y ondas de gotas animadas
const reflectorShader = {
  name: "ReflectorMojado",
  uniforms: { color: { value: null }, tDiffuse: { value: null }, textureMatrix: { value: null }, tiempo: { value: 0 }, mojado: { value: 0.75 }, escala: { value: 0.35 } },
  vertexShader: /* glsl */ `
    uniform mat4 textureMatrix;
    varying vec4 vUv;
    varying vec3 vMundo;
    void main(){
      vUv = textureMatrix*vec4(position, 1.0);
      vMundo = (modelMatrix*vec4(position,1.0)).xyz;
      gl_Position = projectionMatrix*modelViewMatrix*vec4(position, 1.0);
    }`,
  fragmentShader: /* glsl */ `
    uniform vec3 color;
    uniform sampler2D tDiffuse;
    uniform float tiempo, mojado, escala;
    varying vec4 vUv;
    varying vec3 vMundo;
    ${RUIDO3}
    float h21(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7)))*43758.5453); }
    vec2 ondas(vec2 p, float t){
      vec2 acc = vec2(0.0);
      for(int capa=0; capa<3; capa++){
        float s = 1.6 + float(capa)*0.9;
        vec2 q = p*s + float(capa)*7.3;
        vec2 c = floor(q), f = fract(q)-0.5;
        float semilla = h21(c+float(capa)*3.1);
        float fase = fract(t*0.9 + semilla);
        vec2 centro = vec2(h21(c+1.7), h21(c+4.3))-0.5;
        vec2 dlt = f - centro*0.6;
        float r = length(dlt);
        float onda = sin((r - fase*0.45)*60.0)*smoothstep(0.45, 0.0, r)*(1.0-fase)*smoothstep(0.0, 0.05, fase);
        acc += normalize(dlt+1e-4)*onda;
      }
      return acc;
    }
    void main(){
      float charco = smoothstep(0.42, 0.58, ruido3(vec3(vMundo.xz*escala, 0.0))*0.7 + ruido3(vec3(vMundo.xz*escala*3.1, 5.0))*0.3);
      vec2 dist = ondas(vMundo.xz, tiempo)*0.012;
      vec4 uv = vUv; uv.xy += dist*uv.w;
      vec3 refl = texture2DProj(tDiffuse, uv).rgb;
      float a = mix(0.18, 0.92, charco)*mojado;
      gl_FragColor = vec4(refl*color, a);
    }`,
};

export const crearSueloMojado = (ancho: number, largo: number, resolucion: number) => {
  const r = new Reflector(new THREE.PlaneGeometry(ancho, largo), {
    textureWidth: resolucion, textureHeight: Math.round(resolucion * 0.5625), color: 0xb8c0cc, shader: reflectorShader, clipBias: 0.003,
  });
  const m = r.material as THREE.ShaderMaterial;
  m.transparent = true;
  m.depthWrite = false;
  r.rotation.x = -Math.PI / 2;
  r.position.y = 0.004;
  r.renderOrder = 1;
  return { reflector: r, actualizar: (t: number) => { m.uniforms.tiempo.value = t; } };
};
