// Reel completo: escenas en serie + capas fijas (etiqueta, subtítulo, progreso) + audio.
import React from "react";
import { AbsoluteFill, CalculateMetadataFunction, Easing, interpolate, Sequence, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { Audio } from "@remotion/media";
import { C, MONO, SANS, usarPaleta } from "./tema";
import { ESCENAS, ESCENAS_OSCURAS, Escena, Palabra } from "./escenas";

export type ReelProps = {
  id: string;
  etiqueta: string;
  paleta?: string;
  audio: string;
  total: number;
  escenas: Escena[];
};

export const FPS = 30;

export const calcularMetadatos: CalculateMetadataFunction<ReelProps> = ({ props }) => ({
  durationInFrames: Math.max(1, Math.ceil(props.total * FPS)),
});

const escenaActual = (escenas: Escena[], t: number) => {
  let actual = escenas[0];
  for (const e of escenas) if (t >= e.inicio) actual = e;
  return actual;
};

// Subtítulo corto: el grupo de 1-4 palabras que suena ahora, palabra activa más grande
const Subtitulo: React.FC<{ palabras: Palabra[]; oscuro: boolean }> = ({ palabras, oscuro }) => {
  const f = useCurrentFrame();
  const t = f / FPS;
  // agrupa en bloques de hasta 4 palabras o hasta una pausa/puntuación
  const grupos: Palabra[][] = [];
  let g: Palabra[] = [];
  palabras.forEach((p) => {
    if (g.length && p.t - (g[g.length - 1].t + g[g.length - 1].d) > 0.25) {
      grupos.push(g);
      g = [];
    }
    g.push(p);
    if (g.length === 4 || /[.,;:?!…]$/.test(p.w) || g.map((x) => x.w).join(" ").length > 22) {
      grupos.push(g);
      g = [];
    }
  });
  if (g.length) grupos.push(g);
  const grupo = grupos.find((gr, i) => {
    const fin = i + 1 < grupos.length ? grupos[i + 1][0].t : gr[gr.length - 1].t + gr[gr.length - 1].d + 0.5;
    return t >= gr[0].t && t < fin;
  });
  if (!grupo) return null;
  const aparicion = interpolate(t, [grupo[0].t, grupo[0].t + 0.12], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: Easing.out(Easing.quad) });
  return (
    <div
      style={{
        position: "absolute",
        top: 1330,
        left: 90,
        right: 90,
        textAlign: "center",
        fontFamily: SANS,
        fontWeight: 600,
        fontSize: 50,
        lineHeight: 1.15,
        color: oscuro ? "#ffffffcc" : "#2a2724",
        opacity: aparicion,
        translate: `0px ${(1 - aparicion) * 10}px`,
      }}
    >
      {grupo.map((p, i) => {
        const activa = t >= p.t && t < p.t + Math.max(p.d, 0.15) + 0.08;
        return (
          <span
            key={i}
            style={{
              fontWeight: activa || p.clave ? 800 : 600,
              color: p.clave ? C.rojo : activa ? (oscuro ? "#fff" : C.tinta) : undefined,
            }}
          >
            {p.w}{" "}
          </span>
        );
      })}
    </div>
  );
};

// Barra de progreso por segmentos (uno por escena), como las referencias
const Progreso: React.FC<{ escenas: Escena[]; total: number; oscuro: boolean }> = ({ escenas, total, oscuro }) => {
  const f = useCurrentFrame();
  const t = f / FPS;
  return (
    <div style={{ position: "absolute", top: 1480, left: 110, right: 110, display: "flex", gap: 10 }}>
      {escenas.map((e, i) => {
        const p = interpolate(t, [e.inicio, e.inicio + e.dur], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
        return (
          <div key={i} style={{ flex: e.dur / total, height: 8, borderRadius: 4, background: oscuro ? "#ffffff2a" : `${C.tinta}22`, overflow: "hidden" }}>
            <div style={{ width: `${p * 100}%`, height: "100%", background: C.rojo }} />
          </div>
        );
      })}
    </div>
  );
};

export const Reel: React.FC<ReelProps> = ({ escenas, etiqueta, audio, total, paleta }) => {
  usarPaleta(paleta);
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = f / fps;
  const actual = escenaActual(escenas, t);
  const oscuro = ESCENAS_OSCURAS.has(actual.tipo);
  const claves = escenas.filter((e) => e.clave).length;
  const palabras = escenas.flatMap((e) => e.palabras.map((p) => ({ ...p, t: p.t + e.inicio })));
  return (
    <AbsoluteFill style={{ backgroundColor: C.papel }}>
      {escenas.map((e, i) => {
        const Comp = ESCENAS[e.tipo];
        const desde = Math.round(e.inicio * fps);
        const hasta = i + 1 < escenas.length ? Math.round(escenas[i + 1].inicio * fps) : Math.ceil(total * fps);
        return (
          <Sequence key={i} from={desde} durationInFrames={Math.max(1, hasta - desde)} name={`${i + 1}. ${e.tipo}`}>
            {Comp ? <Comp e={e} totalClaves={claves} /> : null}
          </Sequence>
        );
      })}
      <div
        style={{
          position: "absolute",
          top: 80,
          left: 80,
          fontFamily: MONO,
          fontWeight: 700,
          fontSize: 26,
          letterSpacing: "0.08em",
          color: oscuro ? "#ffffffb0" : `${C.tinta}b0`,
        }}
      >
        <span style={{ color: C.rojo }}>●</span> {etiqueta}
      </div>
      <Subtitulo palabras={palabras} oscuro={oscuro} />
      <Progreso escenas={escenas} total={total} oscuro={oscuro} />
      {audio ? <Audio src={staticFile(audio)} /> : null}
    </AbsoluteFill>
  );
};
