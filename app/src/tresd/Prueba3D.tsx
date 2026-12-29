// Composición de prueba: una escena 3D suelta (fondo, personajes y cámara como en el guion) sin voz ni manifiesto.
// npx remotion still Prueba3D x.png --gl=swangle --props='{"escena":{...},"reparto":{...}}'
import React from "react";
import { useVideoConfig } from "remotion";
import { Escena3D } from "./Escena3D";
import type { Escena } from "../tipos";
import type { Look3D } from "./personaje3D";

export const Prueba3D: React.FC<{ escena: Escena; reparto: Record<string, Look3D> }> = ({ escena, reparto }) => {
  const { durationInFrames } = useVideoConfig();
  return <Escena3D escena={escena} reparto={reparto} dur={durationInFrames} env={Array.from({ length: durationInFrames }, (_, i) => 0.4 + 0.4 * Math.sin(i * 0.9))} />;
};
