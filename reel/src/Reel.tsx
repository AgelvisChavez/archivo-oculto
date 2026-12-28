// Reel completo: escenas en serie + capas fijas (etiqueta, subtítulo, progreso) + audio.
import React from "react";
import { AbsoluteFill, CalculateMetadataFunction, Easing, interpolate, Sequence, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { Audio } from "@remotion/media";
import { C, MONO, SANS, usarPaleta } from "./tema";
import { ESCENAS, ESCENAS_OSCURAS, Escena, Palabra } from "./escenas";

export type ReelProps = {
  historia?: string;
  id: string;
  etiqueta: string;
  paleta?: string;
  audio: string;
  total: number;
  escenas: Escena[];
  gancho_pantalla?: string;
  estilo?: string; // "historia": subtítulos grandes, sin etiqueta ni barra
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
const Subtitulo: React.FC<{ palabras: Palabra[]; oscuro: boolean; grande?: boolean }> = ({ palabras, oscuro, grande }) => {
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
        top: grande ? 1150 : 1230,
        left: 70,
        right: 70,
        textAlign: "center",
        fontFamily: SANS,
        fontWeight: 800,
        fontSize: grande ? 98 : 72,
        lineHeight: 1.1,
        letterSpacing: "-0.02em",
        textShadow: oscuro ? "0 0 6px #000, 0 4px 18px rgba(0,0,0,0.9)" : undefined,
        color: oscuro ? "#ffffffdd" : "#2a2724",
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
              fontWeight: 800, display: "inline-block", scale: activa ? 1.12 : 1,
              color: p.clave ? C.rojo : activa ? (oscuro ? "#ffe14d" : C.tinta) : undefined, marginRight: "0.4em",
            }}
          >
            {p.w}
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


// Marcador tipo videojuego (oxígeno, temperatura...) que cambia con cada escena
type Hud = { oxigeno: number; temp?: string; extra?: string };
const Marcador: React.FC<{ escenas: Escena[]; titulo: string }> = ({ escenas, titulo }) => {
  const f = useCurrentFrame();
  const t = f / FPS;
  let idx = 0;
  escenas.forEach((e, i) => { if (t >= e.inicio) idx = i; });
  const hudDe = (i: number): Hud | undefined => { for (let k = i; k >= 0; k--) if (escenas[k].hud) return escenas[k].hud; return undefined; };
  const ahora = hudDe(idx);
  if (!ahora) return null;
  const antes = idx > 0 ? hudDe(idx - 1) ?? ahora : ahora;
  const ini = escenas[idx].inicio;
  const ox = interpolate(t, [ini + 0.2, ini + 1.2], [antes.oxigeno, ahora.oxigeno], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const critico = ox <= 30;
  const parpadeo = critico && Math.floor(f / 10) % 2 === 0 ? 0.45 : 1;
  const chip: React.CSSProperties = { background: C.oscuro, color: "#fff", borderRadius: 16, padding: "12px 20px", fontFamily: MONO, fontWeight: 700, fontSize: 30, display: "flex", flexDirection: "column", gap: 6 };
  const etiq: React.CSSProperties = { fontSize: 19, opacity: 0.6, letterSpacing: "0.08em" };
  return (
    <div style={{ position: "absolute", top: 40, left: 60, right: 60, display: "flex", gap: 14, alignItems: "stretch" }}>
      <div style={{ ...chip, flex: 1.6 }}>
        <div style={etiq}>{titulo}</div>
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <span style={{ color: critico ? "#ff5a5a" : "#fff", opacity: parpadeo }}>O₂ {Math.round(ox)}%</span>
          <div style={{ flex: 1, height: 10, background: "#ffffff22", borderRadius: 5, overflow: "hidden" }}>
            <div style={{ width: `${ox}%`, height: "100%", background: critico ? "#ff5a5a" : C.rojo, opacity: parpadeo }} />
          </div>
        </div>
      </div>
      {ahora.temp ? (<div style={chip}><div style={etiq}>TEMPERATURA</div><div>{ahora.temp}</div></div>) : null}
      {ahora.extra ? (<div style={chip}><div style={etiq}>AGUA</div><div>{ahora.extra}</div></div>) : null}
    </div>
  );
};

// Gancho en pantalla: el dato que sorprende, grande, desde el primer cuadro (0-2,5 s).
// Aparece de golpe (sin fundido desde negro) para frenar el scroll; *palabra* = resaltada.
const GanchoPantalla: React.FC<{ texto: string }> = ({ texto }) => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const fin = Math.round(2.5 * fps);
  if (!texto || f > fin) return null;
  const escala = interpolate(f, [0, 6], [1.12, 1], { extrapolateRight: "clamp", easing: Easing.out(Easing.cubic) });
  const opacidad = interpolate(f, [fin - 12, fin], [1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const partes = texto.split(/(\*[^*]+\*)/g).filter(Boolean);
  return (
    <div
      style={{
        position: "absolute",
        top: 300,
        left: 60,
        right: 60,
        textAlign: "center",
        fontFamily: SANS,
        fontWeight: 900,
        fontSize: 96,
        lineHeight: 1.05,
        letterSpacing: "-0.03em",
        color: "#ffffff",
        textShadow: "0 6px 0 #000, 0 0 30px #000c, 0 0 8px #000",
        transform: `scale(${escala})`,
        opacity: opacidad,
      }}
    >
      {partes.map((p, i) =>
        p.startsWith("*") ? (
          <span key={i} style={{ color: "#ffe14d" }}>{p.slice(1, -1)}</span>
        ) : (
          <span key={i}>{p}</span>
        ),
      )}
    </div>
  );
};

export const Reel: React.FC<ReelProps> = ({ escenas, etiqueta, audio, total, paleta, gancho_pantalla, estilo }) => {
  const historia = estilo === "historia";
  usarPaleta(paleta);
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = f / fps;
  const actual = escenaActual(escenas, t);
  const oscuro = ESCENAS_OSCURAS.has(actual.tipo) || !!actual.oscuro;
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
      {escenas.some((e) => e.hud) ? <Marcador escenas={escenas} titulo={etiqueta} /> : null}
      <div
        style={{
          display: historia || escenas.some((e) => e.hud) ? "none" : undefined,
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
      <Subtitulo palabras={palabras} oscuro={oscuro} grande={historia} />
      <GanchoPantalla texto={gancho_pantalla ?? ""} />
      {historia ? null : <Progreso escenas={escenas} total={total} oscuro={oscuro} />}
      {audio ? <Audio src={staticFile(audio)} /> : null}
    </AbsoluteFill>
  );
};
