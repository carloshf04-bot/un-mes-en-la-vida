// Escena 3D para Remotion: sustituye a EscenaMundo (2D) cuando el guion lleva "graficos": "3d".
// Un WebGLRenderer por plano; decorado según fondo (decorados.ts), personajes 3D articulados (personaje3D.ts)
// y la cadena de efectos (efectos.ts): reflejos planos, bloom emisivo, niebla volumétrica, etalonaje y lluvia.
// Los personajes se colocan para que su x en pantalla coincida con la del 2D (960 + x·600 px en plano general),
// así el troceado de Shorts y las hojas de planos siguen funcionando igual.
import React, { useEffect, useLayoutEffect, useRef, useState } from "react";
import { AbsoluteFill, continueRender, delayRender, useCurrentFrame, useVideoConfig } from "remotion";
import * as THREE from "three";
import { RectAreaLightUniformsLib } from "three/examples/jsm/lights/RectAreaLightUniformsLib.js";
import { Postpro } from "./efectos";
import { elegirDecorado, type Decorado } from "./decorados";
import { Personaje3D, type Look3D } from "./personaje3D";
import type { Escena } from "../tipos";

RectAreaLightUniformsLib.init();

type Estado = { r: THREE.WebGLRenderer; post: Postpro; dec: Decorado; cam: THREE.PerspectiveCamera; clave: THREE.PointLight; relleno: THREE.PointLight; pjs: { p: Personaje3D; base: THREE.Vector3; rotY: number; accion: string; habla: boolean }[] };

const FOV = 38;

export const Escena3D: React.FC<{
  escena: Escena; reparto: Record<string, Look3D>; dur: number; env: number[]; adelanto?: number;
  desenfoque?: boolean; desenfoqueDesde?: number; fondoEf?: Escena["fondo"];
}> = ({ escena, reparto, dur, env, adelanto = 0, desenfoque, desenfoqueDesde, fondoEf }) => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const canvas = useRef<HTMLCanvasElement>(null);
  const estado = useRef<Estado | null>(null);
  const [listo] = useState(() => delayRender("montando escena 3D"));

  useLayoutEffect(() => {
    const r = new THREE.WebGLRenderer({ canvas: canvas.current!, antialias: false, preserveDrawingBuffer: true, powerPreference: "high-performance" });
    r.setPixelRatio(1);
    r.setSize(width, height, false);
    r.toneMapping = THREE.NoToneMapping;
    r.outputColorSpace = THREE.LinearSRGBColorSpace;
    const dec = elegirDecorado((fondoEf ?? escena.fondo) as never).crear();
    const cam = new THREE.PerspectiveCamera(FOV, width / height, 0.05, 600);
    const post = new Postpro(r, width, height, dec.bloom);
    // metros por unidad de x del guion, para que en plano general x·600 px caiga donde en 2D
    const halfW = dec.distancia * Math.tan(THREE.MathUtils.degToRad(FOV / 2)) * (width / height);
    const lateral = (600 * halfW) / (width / 2);
    const pjs = (escena.personajes ?? []).map((pj, i) => {
      const look = reparto[pj.quien];
      const p = new Personaje3D(look ?? { piel: "#e0c0a0", pelo: "#3a2a20", ropa: { tipo: "camisa", color: "#ccc", color2: "#333", detalle: "#555" } }, i + 1);
      const base = dec.centro.clone().add(new THREE.Vector3((pj.x ?? 0) * lateral, 0, -Math.abs(pj.x ?? 0) * 0.4));
      const mirar = pj.mirar ?? ((pj.x ?? 0) > 0.2 ? -1 : 1);
      const rotY = escena.camara === "retrato" ? -0.25 : mirar * 0.5; // de cara a la cámara, girado un poco hacia donde mira
      p.raiz.position.copy(base);
      p.raiz.rotation.y = rotY;
      dec.escena.add(p.raiz);
      const accion = pj.accion ?? (pj.habla ?? i === 0 ? "hablar" : "quieto");
      return { p, base, rotY, accion, habla: pj.habla ?? i === 0 };
    });
    // luz de rostro: una fuente suave que acompaña a la cámara (como la luz principal de un rodaje),
    // para que las caras se lean aunque el decorado esté a contraluz
    const interior = (fondoEf ?? escena.fondo)?.lugar === "interior" || !(fondoEf ?? escena.fondo)?.lugar;
    const clave = new THREE.PointLight(interior ? 0xffd2a0 : 0xffc890, interior ? 7 : 5, 9, 1.6);
    const relleno = new THREE.PointLight(0x9ab0d0, 1.5, 9, 1.6);
    dec.escena.add(clave, relleno);
    estado.current = { r, post, dec, cam, pjs, clave, relleno };
    continueRender(listo);
    return () => { post.dispose(); r.dispose(); r.forceContextLoss(); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const s = estado.current;
    if (!s) return;
    const h = delayRender(`fotograma 3D ${frame}`);
    const t = frame / fps + (escena.dia ?? 0) * 3.7;
    const k = Math.min(1, Math.max(0, frame / Math.max(1, dur - 1)));
    const e = k * k * (3 - 2 * k);
    const { centro, distancia: D, alturaCam } = s.dec;
    const cam = escena.camara ?? "lenta";
    const pos = new THREE.Vector3(), mira = new THREE.Vector3();
    const prota = s.pjs[0];
    if (cam === "retrato" && prota) {
      // miniatura: plano de pecho; en horizontal el personaje queda en el tercio derecho, en vertical abajo en el centro
      const vertical = height > width;
      const cab = prota.base.clone().add(new THREE.Vector3(0, 1.5 * prota.p.escala, 0));
      pos.copy(cab).add(vertical ? new THREE.Vector3(0, 0.35, 2.6) : new THREE.Vector3(-0.85, 0.05, 2.5));
      mira.copy(cab).add(vertical ? new THREE.Vector3(0, 0.55, 0) : new THREE.Vector3(-0.85, -0.05, 0));
    } else if (cam === "cerca" && prota) {
      const cab = prota.base.clone().add(new THREE.Vector3(0, 1.55 * prota.p.escala, 0));
      pos.copy(cab).add(new THREE.Vector3(Math.sin(prota.rotY) * 0.4 + 0.15, 0.05, 2.3 - e * 0.25));
      mira.copy(cab).add(new THREE.Vector3(0, -0.12, 0));
    } else if (cam === "general") {
      pos.copy(centro).add(new THREE.Vector3(-0.4 + e * 0.8, alturaCam + 0.25, D - e * 0.5));
      mira.copy(centro).add(new THREE.Vector3(0, 1.3, -2));
    } else if (cam === "paneo") {
      pos.copy(centro).add(new THREE.Vector3(-2.2 + e * 4.4, alturaCam + 0.1, D * 0.85));
      mira.copy(centro).add(new THREE.Vector3(-1.2 + e * 2.4, 1.6, -3));
    } else if (cam === "subir") {
      pos.copy(centro).add(new THREE.Vector3(0, 0.8 + e * 3.5, D * 0.9 + e * 1.5));
      mira.copy(centro).add(new THREE.Vector3(0, 1.6 + e * 1.8, -4));
    } else {
      // lenta: acercamiento suave
      pos.copy(centro).add(new THREE.Vector3(0.3 - e * 0.6, alturaCam + 0.1, D * 0.78 - e * D * 0.12));
      mira.copy(centro).add(new THREE.Vector3(0, 1.35, -1.5));
    }
    pos.y += Math.sin(t * 0.7) * 0.02;
    s.cam.position.copy(pos);
    s.cam.lookAt(mira);
    s.cam.updateMatrixWorld();
    // la luz de rostro va arriba a la derecha de la cámara; el relleno frío, a la izquierda
    const dcha = new THREE.Vector3(1, 0, 0).applyQuaternion(s.cam.quaternion);
    const del = mira.clone().sub(pos).normalize();
    s.clave.position.copy(pos).addScaledVector(dcha, 1.4).addScaledVector(del, 1.2).add(new THREE.Vector3(0, 0.9, 0));
    s.relleno.position.copy(pos).addScaledVector(dcha, -1.6).addScaledVector(del, 0.8);
    // voz → boca
    const fv = frame - adelanto;
    const v = env[Math.min(env.length - 1, Math.max(0, fv))] ?? 0;
    const voz = fv >= 0 && fv < env.length ? Math.min(1, v * 1.6) : 0;
    for (const q of s.pjs) {
      q.p.animar(q.accion, t, q.habla ? voz : 0);
      if (q.accion === "caminar") q.p.raiz.position.copy(q.base).add(new THREE.Vector3((e - 0.5) * 1.2 * Math.sign(Math.sin(q.rotY) || 1), 0, 0));
    }
    s.dec.actualizar(t, s.cam);
    s.post.render(s.dec.escena, s.cam, t, s.dec.luces, s.dec.niebla, s.dec.grading);
    continueRender(h);
  }, [frame, fps, dur, escena, env, adelanto, width, height]);

  const borroso = desenfoque || (desenfoqueDesde !== undefined && frame >= desenfoqueDesde);
  return (
    <AbsoluteFill style={{ filter: borroso ? "blur(14px) brightness(0.55)" : undefined }}>
      <canvas ref={canvas} width={width} height={height} style={{ width: "100%", height: "100%" }} />
    </AbsoluteFill>
  );
};
