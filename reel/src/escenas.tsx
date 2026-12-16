// Biblioteca de escenas. Cada escena recibe sus datos del guion (JSON) y su duración.
import React from "react";
import { EscenaClip } from "./clips";
import { AbsoluteFill, Easing, interpolate, random, useCurrentFrame, useVideoConfig } from "remotion";
import { Acentos, C, CabeceraClave, formatoNumero, Grano, MONO, Oscuro, Papel, SANS, SERIF, suave, useEntrada } from "./tema";
import { FIGURAS, Persona, Pterosaurio } from "./figuras";
import { EscenaCine, EscenaClave, EscenaNota, Sirenas } from "./cine";
import { EscenaCerebro, EscenaEleccion, EscenaFoto, EscenaModelo3D, EscenaIcono, EscenaLavadora, EscenaOnda } from "./ciencia";

export type Palabra = { t: number; d: number; w: string; clave: boolean };
export type Escena = {
  tipo: string;
  inicio: number;
  dur: number;
  palabras: Palabra[];
  clave?: number;
  [k: string]: any;
};
export type EP = { e: Escena; totalClaves: number };

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

// ---------- piezas comunes ----------
export const Titular: React.FC<{ texto: string; tam?: number; color?: string; top?: number; desde?: number }> = ({
  texto,
  tam = 92,
  color = C.tinta,
  top = 200,
  desde = 0,
}) => {
  const e = useEntrada(desde, 0.6);
  return (
    <div
      style={{
        position: "absolute",
        top,
        left: 80,
        right: 80,
        textAlign: "center",
        fontFamily: SANS,
        fontWeight: 800,
        fontSize: tam,
        lineHeight: 1.05,
        letterSpacing: "-0.035em",
        color,
        opacity: e,
        translate: `0px ${(1 - e) * 40}px`,
      }}
    >
      <Acentos texto={texto} />
    </div>
  );
};

export const Sticker: React.FC<{ texto: string; desde: number; x: number; y: number; giro?: number; rojo?: boolean }> = ({
  texto,
  desde,
  x,
  y,
  giro = -4,
  rojo,
}) => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const s = interpolate(f, [desde * fps, (desde + 0.35) * fps], [0, 1], {
    ...clamp,
    easing: Easing.bezier(0.34, 1.56, 0.64, 1),
  });
  return (
    <div
      style={{
        position: "absolute",
        left: x,
        top: y,
        rotate: `${giro}deg`,
        scale: s,
        background: rojo ? C.rojo : "#fff",
        color: rojo ? "#fff" : C.tinta,
        fontFamily: SANS,
        fontWeight: 900,
        fontSize: 46,
        padding: "14px 26px",
        borderRadius: 14,
        boxShadow: "0 14px 30px rgba(0,0,0,0.28)",
        border: rojo ? "none" : `3px solid ${C.tinta}`,
        letterSpacing: "-0.01em",
        whiteSpace: "nowrap",
      }}
    >
      <Acentos texto={texto} colorAcento={rojo ? "#fff" : C.rojo} />
    </div>
  );
};

// Pantalla de cámara de seguridad con una silueta que cruza el cuadro
const Camara: React.FC<{ figura: string; cambioA?: string; tCambio?: number; dur: number; w?: number; h?: number; etiqueta?: string }> = ({
  figura,
  cambioA,
  tCambio = 0.5,
  dur,
  w = 860,
  h = 760,
  etiqueta = "RECREACIÓN",
}) => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const x = interpolate(f, [0, dur * fps], [-0.15, 1.0], clamp);
  const parpadeo = Math.floor(f / (fps * 0.5)) % 2 === 0 ? 1 : 0.2;
  const Fig1 = FIGURAS[figura] ?? Pterosaurio;
  const Fig2 = cambioA ? FIGURAS[cambioA] : null;
  const mezcla = cambioA
    ? interpolate(f, [tCambio * dur * fps, (tCambio * dur + 0.6) * fps], [0, 1], { ...clamp, easing: suave })
    : 0;
  const sacudida = (random(`s${Math.floor(f / 2)}`) - 0.5) * 3;
  return (
    <div
      style={{
        width: w,
        height: h,
        borderRadius: 34,
        overflow: "hidden",
        position: "relative",
        background: "linear-gradient(180deg,#2b3138 0%,#151a1f 70%,#0b0d10 100%)",
        boxShadow: "0 30px 70px rgba(0,0,0,0.35)",
        border: "10px solid #0c0c0c",
      }}
    >
      {/* cerro y luces de ciudad al fondo */}
      <svg viewBox="0 0 860 760" width={w} height={h} style={{ position: "absolute", inset: 0 }}>
        <path d="M0 610 C150 560 260 590 380 560 C520 525 640 575 860 540 V760 H0 Z" fill="#07090b" />
        {Array.from({ length: 40 }).map((_, i) => (
          <circle
            key={i}
            cx={random(`lx${i}`) * 860}
            cy={600 + random(`ly${i}`) * 140}
            r={1.5 + random(`lr${i}`) * 2.5}
            fill={random(`lc${i}`) > 0.5 ? "#ffcf7a" : "#9fc6ff"}
            opacity={0.5 + random(`lo${i}`) * 0.5}
          />
        ))}
      </svg>
      <div
        style={{
          position: "absolute",
          left: `${x * 100}%`,
          top: `${interpolate(x, [0, 1], [62, 18])}%`,
          translate: `-50% ${sacudida}px`,
          filter: "blur(2.2px)",
          rotate: "-12deg",
        }}
      >
        <div style={{ opacity: 1 - mezcla, position: "absolute" }}>
          <Fig1 ancho={300} color="#020304" />
        </div>
        {Fig2 ? (
          <div style={{ opacity: mezcla }}>
            <Fig2 ancho={300} color="#020304" />
          </div>
        ) : (
          <div style={{ width: 300, height: 120 }} />
        )}
      </div>
      <Grano opacidad={0.35} semilla={Math.floor(f / 2) % 9} />
      <div style={{ position: "absolute", inset: 0, background: "repeating-linear-gradient(0deg, rgba(255,255,255,0.03) 0 2px, transparent 2px 5px)" }} />
      <div style={{ position: "absolute", top: 26, left: 30, fontFamily: MONO, fontWeight: 700, fontSize: 30, color: "#e9e9e9" }}>CAM 02</div>
      <div style={{ position: "absolute", top: 26, right: 30, fontFamily: MONO, fontWeight: 700, fontSize: 30, color: "#ff4a4a", opacity: parpadeo }}>
        ● REC
      </div>
      <div style={{ position: "absolute", bottom: 24, left: 30, fontFamily: MONO, fontWeight: 500, fontSize: 24, color: "#bbbbbb" }}>{etiqueta}</div>
    </div>
  );
};

// ---------- escenas ----------
export const EscenaCamara: React.FC<EP> = ({ e }) => {
  const en = useEntrada(0.1, 0.6);
  return (
    <AbsoluteFill>
      <Papel />
      <Titular texto={e.titulo} tam={86} top={150} />
      <div style={{ position: "absolute", top: 440, left: 110, opacity: en, scale: interpolate(en, [0, 1], [0.92, 1]) }}>
        <Camara figura={e.figura ?? "pterosaurio"} dur={e.dur} />
      </div>
      {e.sticker ? <Sticker texto={e.sticker} desde={Math.min(1.2, e.dur * 0.35)} x={600} y={1110} giro={-5} rojo /> : null}
    </AbsoluteFill>
  );
};

export const EscenaTitulo: React.FC<EP> = ({ e }) => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const linea = interpolate(f, [0.5 * fps, 1.1 * fps], [0, 1], { ...clamp, easing: suave });
  return (
    <AbsoluteFill>
      {e.ambiente === "sirenas" ? <Sirenas intensidad={e.intensidad ?? 1} /> : <Oscuro />}
      {e.pre ? <Titular texto={e.pre} tam={52} color="#f2f2f2" top={470} /> : null}
      <Titular texto={e.titulo} tam={128} color="#fff" top={e.pre ? 560 : 520} desde={0.15} />
      <div style={{ position: "absolute", top: 900, left: 340, width: 400 * linea, height: 6, background: C.rojo, borderRadius: 3 }} />
      {e.sub ? <Titular texto={e.sub} tam={46} color="#ffffffaa" top={960} desde={0.5} /> : null}
    </AbsoluteFill>
  );
};

export const EscenaNumero: React.FC<EP> = ({ e, totalClaves }) => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const cuenta = interpolate(f, [0.25 * fps, (0.25 + Math.min(1.4, e.dur * 0.45)) * fps], [e.desde ?? 0, e.numero], {
    ...clamp,
    easing: Easing.bezier(0.2, 0.8, 0.2, 1),
  });
  const en = useEntrada(0.2, 0.5);
  const barra = interpolate(f, [0.8 * fps, (0.8 + e.dur * 0.5) * fps], [0, 1], { ...clamp, easing: suave });
  return (
    <AbsoluteFill>
      <Papel />
      {e.clave ? <CabeceraClave n={e.clave} total={totalClaves} subtitulo={e.subtitulo} /> : null}
      {!e.clave && e.titulo ? <Titular texto={e.titulo} tam={92} top={250} /> : null}
      <div
        style={{
          position: "absolute",
          top: 560,
          width: "100%",
          textAlign: "center",
          opacity: en,
          fontFamily: SANS,
          fontWeight: 900,
          fontSize: e.tamNumero ?? 150,
          color: C.tinta,
          letterSpacing: "-0.05em",
          fontVariantNumeric: "tabular-nums",
        }}
      >
        <span style={{ color: C.rojo }}>{e.prefijo ?? ""}</span>
        {e.anio ? Math.round(cuenta) : formatoNumero(cuenta)}
        {e.sufijo ? <span style={{ color: C.rojo, fontSize: e.sufijo.trim().length > 2 ? "0.42em" : "0.6em", letterSpacing: "-0.01em", marginLeft: e.sufijo.startsWith(" ") ? "0.25em" : 0 }}>{e.sufijo.trim()}</span> : null}
      </div>
      <div
        style={{
          position: "absolute",
          top: 760,
          width: "100%",
          textAlign: "center",
          fontFamily: SANS,
          fontWeight: 700,
          fontSize: 56,
          color: C.tinta,
          opacity: en,
        }}
      >
        <Acentos texto={e.etiqueta} />
      </div>
      {e.linea ? (
        <div style={{ position: "absolute", top: 960, left: 120, right: 120, opacity: en }}>
          <div style={{ height: 10, background: `${C.tinta}22`, borderRadius: 5, position: "relative" }}>
            <div style={{ width: `${barra * 100}%`, height: 10, background: C.rojo, borderRadius: 5 }} />
            <div
              style={{
                position: "absolute",
                left: `${barra * 100}%`,
                top: -13,
                width: 36,
                height: 36,
                marginLeft: -18,
                borderRadius: 18,
                background: C.rojo,
                border: "6px solid #fff",
                boxShadow: "0 6px 16px rgba(0,0,0,0.25)",
              }}
            />
          </div>
          <div style={{ display: "flex", justifyContent: "space-between", marginTop: 34, fontFamily: MONO, fontWeight: 700, fontSize: 32, color: C.tinta }}>
            <span>{e.linea[0]}</span>
            <span style={{ color: C.rojo }}>{e.linea[1]}</span>
          </div>
        </div>
      ) : null}
    </AbsoluteFill>
  );
};

export const EscenaComparar: React.FC<EP> = ({ e, totalClaves }) => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const items: { nombre: string; metros: number; figura?: string }[] = e.items;
  const maxM = Math.max(...items.map((i) => i.metros));
  const pxPorM = 800 / maxM;
  const paso = (e.dur * 0.7) / items.length;
  return (
    <AbsoluteFill>
      <Papel />
      {e.clave ? <CabeceraClave n={e.clave} total={totalClaves} subtitulo={e.subtitulo} /> : null}
      <div style={{ position: "absolute", top: 470, left: 140, right: 140 }}>
        {items.map((it, i) => {
          const a = interpolate(f, [(0.2 + i * paso) * fps, (0.2 + i * paso + 0.7) * fps], [0, 1], { ...clamp, easing: suave });
          const esPersona = it.figura === "persona";
          const medida = it.metros * pxPorM; // ancho de ala, o altura de la persona
          const altoFig = esPersona ? medida : medida * 0.4;
          const Fig = esPersona ? null : FIGURAS[it.figura ?? "pterosaurio"];
          const ultimo = i === items.length - 1;
          return (
            <div key={i} style={{ marginBottom: 34, opacity: interpolate(a, [0, 0.15], [0, 1], clamp) }}>
              <div style={{ display: "flex", alignItems: "flex-end", gap: 28, height: Math.max(altoFig, 40) }}>
                {Fig ? (
                  <Fig ancho={Math.max(medida * a, 1)} color={ultimo ? C.rojo : C.tinta} />
                ) : (
                  <Persona alto={Math.max(medida * a, 1)} ancho={0} color={C.tinta} />
                )}
                {esPersona ? (
                  <div style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", height: medida * a, borderLeft: `4px solid ${C.tinta}`, paddingLeft: 14 }} />
                ) : null}
              </div>
              {!esPersona ? (
                <div style={{ position: "relative", height: 4, width: medida * a, background: C.tinta, marginTop: 12 }}>
                  <div style={{ position: "absolute", left: 0, top: -10, width: 4, height: 24, background: C.tinta }} />
                  <div style={{ position: "absolute", right: 0, top: -10, width: 4, height: 24, background: C.tinta }} />
                </div>
              ) : null}
              <div style={{ display: "flex", justifyContent: "space-between", width: 800, marginTop: 12, fontFamily: SANS, fontWeight: 800, fontSize: 44 }}>
                <span style={{ color: C.tinta }}>
                  <Acentos texto={it.nombre} />
                </span>
                <span style={{ fontFamily: MONO, color: ultimo ? C.rojo : C.tinta }}>
                  {String(it.metros).replace(".", ",")} m
                </span>
              </div>
            </div>
          );
        })}
      </div>
    </AbsoluteFill>
  );
};

export const EscenaVeredicto: React.FC<EP> = ({ e, totalClaves }) => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const en = useEntrada(0.15, 0.6);
  const filas: { fuente: string; texto: string; icono?: string }[] = e.filas;
  const tSello = (e.tSello ?? 0.62) * e.dur;
  const sello = interpolate(f, [tSello * fps, (tSello + 0.25) * fps], [2.4, 1], { ...clamp, easing: Easing.bezier(0.5, 0, 0.75, 0) });
  const selloOp = interpolate(f, [tSello * fps, (tSello + 0.12) * fps], [0, 1], clamp);
  return (
    <AbsoluteFill>
      <Papel />
      {e.clave ? <CabeceraClave n={e.clave} total={totalClaves} subtitulo={e.subtitulo} /> : null}
      {!e.clave && e.titulo ? <Titular texto={e.titulo} tam={96} top={230} /> : null}
      <div
        style={{
          position: "absolute",
          top: 520,
          left: 110,
          width: 860,
          background: "#fff",
          borderRadius: 26,
          padding: "40px 44px",
          boxShadow: "0 24px 60px rgba(0,0,0,0.18)",
          opacity: en,
          translate: `0px ${(1 - en) * 50}px`,
        }}
      >
        <div style={{ fontFamily: MONO, fontWeight: 700, fontSize: 26, color: C.gris, marginBottom: 20 }}>{e.cabecera ?? "VERIFICACIÓN"}</div>
        {filas.map((fi, i) => {
          const a = interpolate(f, [(0.5 + i * 0.6) * fps, (0.9 + i * 0.6) * fps], [0, 1], { ...clamp, easing: suave });
          return (
            <div
              key={i}
              style={{
                display: "flex",
                gap: 22,
                alignItems: "flex-start",
                padding: "22px 0",
                borderTop: i ? `2px solid ${C.tinta}14` : "none",
                opacity: a,
                translate: `${(1 - a) * 40}px 0px`,
              }}
            >
              <div
                style={{
                  minWidth: 54,
                  height: 54,
                  borderRadius: 27,
                  background: C.rojo,
                  color: "#fff",
                  fontFamily: SANS,
                  fontWeight: 900,
                  fontSize: 34,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                {fi.icono ?? "✕"}
              </div>
              <div>
                <div style={{ fontFamily: SANS, fontWeight: 800, fontSize: 40, color: C.tinta }}>{fi.fuente}</div>
                <div style={{ fontFamily: SANS, fontWeight: 500, fontSize: 36, color: `${C.tinta}b8`, marginTop: 4 }}>
                  <Acentos texto={fi.texto} />
                </div>
              </div>
            </div>
          );
        })}
      </div>
      <div
        style={{
          position: "absolute",
          top: 1080,
          left: 560,
          rotate: "-11deg",
          scale: sello,
          opacity: selloOp,
          border: `9px solid ${C.rojo}`,
          color: C.rojo,
          fontFamily: SANS,
          fontWeight: 900,
          fontSize: 96,
          padding: "4px 34px",
          borderRadius: 18,
          letterSpacing: "0.04em",
          background: "#ffffffcc",
        }}
      >
        {e.sello ?? "FALSO"}
      </div>
    </AbsoluteFill>
  );
};

export const EscenaExplicacion: React.FC<EP> = ({ e }) => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const chips: string[] = e.chips ?? [];
  return (
    <AbsoluteFill>
      <Oscuro />
      <Titular texto={e.titulo} tam={84} color="#fff" top={170} />
      <div style={{ position: "absolute", top: 450, left: 160 }}>
        <Camara figura={e.figura ?? "pterosaurio"} cambioA={e.cambioA ?? "ave"} tCambio={0.35} dur={e.dur} w={760} h={600} etiqueta="RECREACIÓN" />
      </div>
      <div style={{ position: "absolute", top: 1110, left: 0, right: 0, display: "flex", gap: 18, justifyContent: "center", flexWrap: "wrap", padding: "0 90px" }}>
        {chips.map((c, i) => {
          const a = interpolate(f, [(0.6 + i * 0.45) * fps, (0.9 + i * 0.45) * fps], [0, 1], { ...clamp, easing: Easing.bezier(0.34, 1.56, 0.64, 1) });
          return (
            <div
              key={i}
              style={{
                scale: a,
                background: i === chips.length - 1 ? C.rojo : "#ffffff14",
                border: "2px solid #ffffff33",
                color: "#fff",
                fontFamily: SANS,
                fontWeight: 700,
                fontSize: 40,
                padding: "14px 28px",
                borderRadius: 40,
              }}
            >
              {c}
            </div>
          );
        })}
      </div>
    </AbsoluteFill>
  );
};

export const EscenaCta: React.FC<EP> = ({ e }) => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const opciones: { emoji: string; texto: string }[] = e.opciones ?? [];
  const comentario: string = e.comentario ?? "";
  const tEscribir = 0.5 + opciones.length * 0.35;
  const letras = Math.floor(interpolate(f, [tEscribir * fps, (tEscribir + 1.4) * fps], [0, comentario.length], clamp));
  const cursor = Math.floor(f / 8) % 2 === 0;
  return (
    <AbsoluteFill>
      <Papel />
      <Titular texto={e.titulo} tam={120} top={190} />
      <div style={{ position: "absolute", top: 520, left: 120, right: 120, display: "flex", flexDirection: "column", gap: 24 }}>
        {opciones.map((o, i) => {
          const a = interpolate(f, [(0.3 + i * 0.35) * fps, (0.65 + i * 0.35) * fps], [0, 1], { ...clamp, easing: suave });
          return (
            <div
              key={i}
              style={{
                opacity: a,
                translate: `${(1 - a) * -60}px 0px`,
                display: "flex",
                alignItems: "center",
                gap: 26,
                background: "#fff",
                borderRadius: 24,
                padding: "24px 32px",
                boxShadow: "0 12px 30px rgba(0,0,0,0.12)",
                border: `3px solid ${C.tinta}`,
              }}
            >
              <div style={{ fontSize: 62 }}>{o.emoji}</div>
              <div style={{ fontFamily: SANS, fontWeight: 800, fontSize: 52, color: C.tinta }}>
                <Acentos texto={o.texto} />
              </div>
            </div>
          );
        })}
      </div>
      {comentario ? (
        <div
          style={{
            position: "absolute",
            top: 1100,
            left: 120,
            right: 120,
            background: C.tarjeta,
            borderRadius: 50,
            padding: "26px 36px",
            display: "flex",
            alignItems: "center",
            gap: 20,
            opacity: interpolate(f, [(tEscribir - 0.3) * fps, tEscribir * fps], [0, 1], clamp),
          }}
        >
          <div style={{ width: 54, height: 54, borderRadius: 27, background: `linear-gradient(135deg, ${C.rojo}, #ff9a3c)` }} />
          <div style={{ fontFamily: SANS, fontWeight: 600, fontSize: 40, color: "#fff", flex: 1 }}>
            {comentario.slice(0, letras)}
            <span style={{ opacity: cursor ? 1 : 0, color: C.rojo }}>|</span>
          </div>
          <div style={{ fontFamily: SANS, fontWeight: 800, fontSize: 34, color: "#5aa2ff" }}>Publicar</div>
        </div>
      ) : null}
    </AbsoluteFill>
  );
};

export const ESCENAS: Record<string, React.FC<EP>> = {
  camara: EscenaCamara,
  titulo: EscenaTitulo,
  numero: EscenaNumero,
  comparar: EscenaComparar,
  veredicto: EscenaVeredicto,
  explicacion: EscenaExplicacion,
  cta: EscenaCta,
  cerebro: EscenaCerebro,
  onda: EscenaOnda,
  lavadora: EscenaLavadora,
  icono: EscenaIcono,
  foto: EscenaFoto,
  modelo3d: EscenaModelo3D,
  cine: EscenaCine,
  nota: EscenaNota,
  eleccion: EscenaEleccion,
  clave: EscenaClave,
  clip: EscenaClip,
};

export const ESCENAS_OSCURAS = new Set(["titulo", "explicacion", "cine", "nota", "clave", "clip"]);
export { SERIF };
