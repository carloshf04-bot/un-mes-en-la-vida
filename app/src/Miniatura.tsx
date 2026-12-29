import React from "react";
import { AbsoluteFill, useVideoConfig } from "remotion";
import type { Manifiesto, Escena } from "./tipos";
import type { Accion, Emocion } from "./personajes/tipos";
import { Escena3D } from "./tresd/Escena3D";
import { EscenaMundo } from "./mundo/EscenaMundo";
import { Prop } from "./mundo/Props";
import { emoji, sans, serif } from "./fuentes";
import "./fuentes";

// encuadre de cada decorado cuando va en la miniatura
const VISTA: Record<string, string> = { bergantin: "-520 -820 1180 880", "faro-apagado": "-470 -700 1040 780", "faro-blanco": "-470 -700 1040 780", escombros: "-400 -500 800 600", anteojo: "-240 -770 480 360", "flyer-vuelo": "-850 -720 1700 620", norseman: "-620 -460 1240 520", "barca-durham": "-660 -600 1320 660" };

// decorados que van en el hueco libre entre el gancho y el personaje (abajo, en el centro), sin taparle la cara
const EN_HUECO = ["faro-apagado", "faro-blanco", "escombros", "anteojo", "barca-durham"];

// Miniatura diseñada: fondo de la escena más potente, protagonista en primer plano y un gancho enorme.
export const Miniatura: React.FC<{ slug: string; manifiesto?: Manifiesto }> = ({ manifiesto: m }) => {
  const { width, height } = useVideoConfig();
  if (!m) return null;
  const vertical = height > width;
  const u = Math.min(width, height) / 720;
  const cfg = m.publicacion?.miniatura ?? { texto: m.titulo.toUpperCase() };
  const escenas = m.pieza.escenas;
  const base: Escena = escenas[Math.min(escenas.length - 1, Math.max(0, cfg.escena ?? 0))];
  // fondo efectivo de la escena elegida (las escenas sin fondo heredan el anterior)
  let fondoMini = base.fondo;
  for (let j = Math.min(escenas.length - 1, Math.max(0, cfg.escena ?? 0)); !fondoMini && j >= 0; j--) fondoMini = escenas[j].fondo;
  const quien = cfg.quien ?? base.personajes?.[0]?.quien ?? Object.keys(m.reparto)[0];
  const escena: Escena = {
    ...base,
    insercion: undefined,
    camara: "retrato",
    personajes: [{ quien, x: 0, accion: (cfg.accion as Accion) ?? "quieto", emocion: (cfg.emocion as Emocion) ?? "sorpresa", mirar: vertical ? 1 : -1, habla: false }],
  };
  const palabras = cfg.texto.split(/\s+/);
  // el tamaño lo marca la palabra más larga, para que nunca se corte
  const maxPalabra = Math.max(...palabras.map((p) => p.length));
  const anchoDisponible = vertical ? width * 0.88 : 640 * u;
  // en vertical el gancho cabe en dos líneas como mucho, para no taparle la cara al personaje
  const mitad = Math.ceil(cfg.texto.length / 2);
  const tam = Math.min((vertical ? 170 : 118) * u, anchoDisponible / (maxPalabra * 0.74), vertical ? anchoDisponible / (mitad * 0.74) : Infinity);
  const trazo = { WebkitTextStroke: `${10 * u}px #0b0b0f`, paintOrder: "stroke fill" as const, textShadow: `0 ${10 * u}px ${30 * u}px rgba(0,0,0,0.6)` };

  return (
    <AbsoluteFill style={{ background: "#000" }}>
      {/* en la miniatura, niños y personajes bajos a tamaño adulto: el encuadre "retrato" está pensado para altura 1 */}
      {m.graficos === "3d" ? (
        <Escena3D escena={escena} reparto={m.reparto as never} dur={60} env={[]} fondoEf={fondoMini} />
      ) : (
      <EscenaMundo escena={escena} reparto={{ ...m.reparto, [quien]: { ...m.reparto[quien], altura: Math.max(1, m.reparto[quien]?.altura ?? 1) } }} dur={60} id="mini" env={[]} />
      )}
      <AbsoluteFill
        style={{
          background: vertical
            ? "linear-gradient(180deg, rgba(0,0,0,0.75) 0%, rgba(0,0,0,0.35) 38%, rgba(0,0,0,0) 55%)"
            : "linear-gradient(90deg, rgba(0,0,0,0.82) 0%, rgba(0,0,0,0.55) 38%, rgba(0,0,0,0) 62%)",
        }}
      />
      <AbsoluteFill style={{ boxShadow: `inset 0 0 ${120 * u}px rgba(0,0,0,0.7)` }} />
      {cfg.prop === "flyer-vuelo" && (
        <svg style={{ position: "absolute", ...(vertical ? { left: 120 * u, top: 462 * u, width: 480 * u, height: 175 * u } : { right: 10 * u, top: 70 * u, width: 600 * u, height: 219 * u }), filter: "drop-shadow(0 12px 24px rgba(0,0,0,0.5))" }} viewBox={VISTA["flyer-vuelo"]}>
          <Prop tipo="flyer-vuelo" f={30} noche={false} />
        </svg>
      )}
      {cfg.prop === "norseman" && (
        // avión pequeño en el cielo, entre la niebla, sin tocar al personaje
        <svg style={{ position: "absolute", ...(vertical ? { left: 70 * u, top: 492 * u, width: 280 * u, height: 117 * u } : { left: 690 * u, top: 30 * u, width: 300 * u, height: 126 * u }), opacity: 0.85, filter: "blur(0.6px) drop-shadow(0 8px 16px rgba(0,0,0,0.4))" }} viewBox={VISTA.norseman}>
          <Prop tipo="norseman" f={30} noche={false} />
        </svg>
      )}
      {m.graficos !== "3d" && cfg.prop && cfg.prop !== "flyer-vuelo" && cfg.prop !== "norseman" && !(vertical && cfg.prop === "bergantin") && (
        <svg style={{ position: "absolute", ...(cfg.prop === "barca-durham" ? (vertical ? { left: -230 * u, top: 1060 * u, width: 440 * u, height: 220 * u } : { left: 250 * u, top: 440 * u, width: 620 * u, height: 310 * u }) : EN_HUECO.includes(cfg.prop) ? (vertical ? { left: 10 * u, top: 1040 * u, width: 300 * u, height: 225 * u } : { left: 410 * u, top: 465 * u, width: 340 * u, height: 255 * u }) : vertical ? (cfg.prop === "bergantin" ? { left: 0, top: 860 * u, width: 400 * u, height: 300 * u } : { left: 140 * u, top: 1040 * u, width: 440 * u, height: 330 * u }) : cfg.prop === "bergantin" ? { left: 520 * u, top: 300 * u, width: 420 * u, height: 320 * u } : { right: 6 * u, top: 440 * u, width: 360 * u, height: 270 * u }), filter: "drop-shadow(0 12px 24px rgba(0,0,0,0.6))" }} viewBox={VISTA[cfg.prop] ?? "-280 -600 560 420"}>
          <Prop tipo={cfg.prop} f={30} noche={false} />
        </svg>
      )}
      {cfg.icono && (
        <div style={{ position: "absolute", fontFamily: emoji, fontSize: (vertical ? 210 : 170) * u, ...(vertical ? { right: 40 * u, top: 760 * u } : { right: 60 * u, top: 40 * u }), rotate: "12deg", filter: "drop-shadow(0 12px 24px rgba(0,0,0,0.6))" }}>
          {cfg.icono}
        </div>
      )}
      <div
        style={{
          position: "absolute",
          ...(vertical ? { left: 50 * u, right: 50 * u, top: 120 * u, textAlign: "center" as const } : { left: 52 * u, top: 0, bottom: 0, width: 640 * u, display: "flex", flexDirection: "column" as const, justifyContent: "center" }),
        }}
      >
        <div style={{ display: "inline-block", alignSelf: "flex-start", background: m.paleta.acento, color: "#111", fontFamily: sans, fontWeight: 900, fontSize: Math.min(26 * u, (anchoDisponible - 40 * u) / (("UN MES EN LA VIDA DE " + m.titulo).length * 0.78)), letterSpacing: 3 * u, whiteSpace: "nowrap", padding: `${8 * u}px ${18 * u}px`, borderRadius: 8 * u, marginBottom: 18 * u, rotate: "-2deg" }}>
          UN MES EN LA VIDA DE {m.titulo.toUpperCase()}
        </div>
        <div style={{ fontFamily: sans, fontWeight: 900, fontSize: tam, lineHeight: 0.98, textTransform: "uppercase", letterSpacing: -1 * u }}>
          {palabras.map((p, i) => (
            <span key={i} style={{ color: i === palabras.length - 1 || palabras.length === 1 ? m.paleta.acento : "#fff", ...trazo, marginRight: 22 * u, display: "inline-block" }}>
              {p}
            </span>
          ))}
        </div>
        <div style={{ fontFamily: serif, fontWeight: 900, fontSize: 34 * u, color: "#fff", marginTop: 18 * u, ...trazo, WebkitTextStroke: `${6 * u}px #0b0b0f` }}>
          {m.epoca}
        </div>
      </div>
    </AbsoluteFill>
  );
};
