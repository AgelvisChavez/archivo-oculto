import React from "react";
import { ThreeCanvas } from "@remotion/three";
import { Audio } from "@remotion/media";
import { AbsoluteFill, interpolate, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { HISTORIAS } from "./historias";
import { fontFamily, lim, Puntos, Subtitulos } from "./kit3d";
import type { ReelProps } from "./Reel";

type Pal = { w: string; t: number; clave?: boolean };

export const Historia: React.FC<ReelProps> = ({ audio, escenas, historia }) => {
  const h = HISTORIAS[historia ?? ""];
  if (!h) throw new Error(`Historia 3D no registrada en historias/index.ts: ${historia}`);
  const { Escena, Contador, fuentes, cartel } = h; // cartel: colores planos, sin estrellas y corte blanco
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const seg = frame / fps;
  const e = ([...escenas].reverse().find((x) => seg >= x.inicio) ?? escenas[0]) as ReelProps["escenas"][number] & { toma?: string };
  const t = seg - e.inicio, k = Math.min(1, t / e.dur), toma = e.toma ?? "final";
  // destello cálido en cada cambio de toma, para que se sienta un solo viaje
  const destello = e.inicio > 0 ? interpolate(t, [0, 0.35], [0.85, 0], lim) : 0;
  return (
    <AbsoluteFill style={{ fontFamily, background: "radial-gradient(circle at 50% 40%, #101a35 0%, #03040a 70%)" }}>
      <ThreeCanvas width={width} height={height} camera={{ fov: 45, position: [0, 0, 10] }}>
        {cartel ? null : <Puntos n={500} caja={90} tam={0.22} color="#8fb2ff" semilla="fondo" />}
        <Escena toma={toma} k={k} t={t} />
      </ThreeCanvas>
      <AbsoluteFill style={{ background: cartel ? "#fff" : "#ffb547", opacity: cartel ? destello * 0.6 : destello, mixBlendMode: "screen" }} />
      {/* sombra detrás del contador y de los subtítulos, para que se lean también sobre escenas claras */}
      <AbsoluteFill style={{ background: cartel
        ? "linear-gradient(180deg, #0000 0%, #0000 62%, #00000099 72%, #00000099 82%, #0000 92%)"
        : "linear-gradient(180deg, #00000080 0%, #00000070 22%, #0000 36%, #0000 60%, #00000088 74%, #00000088 100%)" }} />
      <Contador toma={toma} k={k} t={t} />
      <Subtitulos palabras={e.palabras as Pal[]} t={t} />
      <div style={{ position: "absolute", bottom: 330, width: "100%", textAlign: "center", color: "#ffffff77", fontSize: 26 }}>
        Recreación ilustrativa · fuentes: {fuentes}
      </div>
      {audio ? <Audio src={staticFile(audio)} /> : null}
    </AbsoluteFill>
  );
};
