// Estilo visual común: colores, fuentes, fondo y texto con *acentos*.
import React from "react";
import { AbsoluteFill, Easing, interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import { loadFont } from "@remotion/fonts";
import { staticFile } from "remotion";

// Fuentes guardadas en public/fuentes (licencia OFL): no dependen de internet al renderizar
export const SANS = "Inter Tight";
export const SERIF = "Instrument Serif";
export const MONO = "JetBrains Mono";
loadFont({ family: SANS, url: staticFile("fuentes/InterTight.woff2"), weight: "100 900" });
loadFont({ family: SERIF, url: staticFile("fuentes/InstrumentSerif-Italic.woff2"), style: "italic", weight: "400" });
loadFont({ family: MONO, url: staticFile("fuentes/JetBrainsMono.woff2"), weight: "100 800" });

// Paletas: "rojo" es el color de acento de cada paleta (se llama así por la primera versión)
export const PALETAS = {
  papel: { papel: "#EEE9DF", tinta: "#151413", rojo: "#E3202C", gris: "#8A847A", oscuro: "#0D0C0C", tarjeta: "#1A1817", brillo: "#3a0b0e" },
  menta: { papel: "#E6EEE8", tinta: "#0C241C", rojo: "#00A36C", gris: "#7C8C84", oscuro: "#06120D", tarjeta: "#0F1F18", brillo: "#0a3d2a" },
  cobalto: { papel: "#EEF0F4", tinta: "#0E1220", rojo: "#2B45FF", gris: "#7F8597", oscuro: "#060818", tarjeta: "#121633", brillo: "#16207a" },
  lavanda: { papel: "#E8E4F6", tinta: "#16122A", rojo: "#6B2DFF", gris: "#857F9C", oscuro: "#0C0918", tarjeta: "#1B1533", brillo: "#2e1870" },
  ambar: { papel: "#E7E9EC", tinta: "#111316", rojo: "#FF5B1A", gris: "#80868F", oscuro: "#0D0E10", tarjeta: "#191B1F", brillo: "#4a1a08" },
};
export type NombrePaleta = keyof typeof PALETAS;
// C es mutable: Reel la ajusta a la paleta del guion antes de dibujar las escenas
export const C = { ...PALETAS.cobalto };
export const usarPaleta = (nombre?: string) => Object.assign(C, PALETAS[(nombre as NombrePaleta) ?? "cobalto"] ?? PALETAS.cobalto);

export const suave = Easing.bezier(0.16, 1, 0.3, 1);

// Entrada con resorte: devuelve 0→1 a partir de `desde` (en segundos)
export const useEntrada = (desde = 0, dur = 0.55) => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  return interpolate(f, [desde * fps, (desde + dur) * fps], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: suave,
  });
};

// "Texto con *acento*" → el acento sale en cursiva serif roja
export const Acentos: React.FC<{ texto: string; colorAcento?: string; escalaAcento?: number }> = ({
  texto,
  colorAcento = C.rojo,
  escalaAcento = 1.12,
}) => {
  const partes = texto.split(/(\*[^*]+\*)/g).filter(Boolean);
  return (
    <>
      {partes.map((p, i) =>
        p.startsWith("*") ? (
          <span
            key={i}
            style={{
              fontFamily: SERIF,
              fontStyle: "italic",
              fontWeight: 400,
              color: colorAcento,
              fontSize: `${escalaAcento}em`,
              letterSpacing: "-0.01em",
            }}
          >
            {p.slice(1, -1)}
          </span>
        ) : (
          <span key={i}>{p}</span>
        ),
      )}
    </>
  );
};

// Fondo de papel con trama de puntos en las esquinas y grano fijo
export const Papel: React.FC = () => (
  <AbsoluteFill style={{ backgroundColor: C.papel }}>
    <AbsoluteFill
      style={{
        backgroundImage: `radial-gradient(${C.rojo}55 1.6px, transparent 1.8px)`,
        backgroundSize: "14px 14px",
        maskImage: "radial-gradient(ellipse 55% 30% at 100% 100%, black 0%, transparent 100%)",
        WebkitMaskImage: "radial-gradient(ellipse 55% 30% at 100% 100%, black 0%, transparent 100%)",
      }}
    />
    <AbsoluteFill
      style={{
        backgroundImage: `radial-gradient(${C.tinta}30 1.4px, transparent 1.6px)`,
        backgroundSize: "12px 12px",
        maskImage: "radial-gradient(ellipse 50% 22% at 0% 0%, black 0%, transparent 100%)",
        WebkitMaskImage: "radial-gradient(ellipse 50% 22% at 0% 0%, black 0%, transparent 100%)",
      }}
    />
    <Grano opacidad={0.09} />
  </AbsoluteFill>
);

export const Oscuro: React.FC = () => (
  <AbsoluteFill
    style={{
      background: `radial-gradient(ellipse 90% 55% at 50% 38%, ${C.brillo} 0%, ${C.oscuro} 62%)`,
    }}
  >
    <Grano opacidad={0.12} />
  </AbsoluteFill>
);

export const Grano: React.FC<{ opacidad: number; semilla?: number }> = ({ opacidad, semilla = 3 }) => (
  <AbsoluteFill style={{ opacity: opacidad, mixBlendMode: "multiply" }}>
    <svg width="100%" height="100%">
      <filter id={`g${semilla}`}>
        <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed={semilla} />
        <feColorMatrix type="saturate" values="0" />
      </filter>
      <rect width="100%" height="100%" filter={`url(#g${semilla})`} />
    </svg>
  </AbsoluteFill>
);

// Cabecera de cada "clave": ● ● ━ ●  CLAVE 02 / subtítulo
export const CabeceraClave: React.FC<{ n: number; total: number; subtitulo: string; oscuro?: boolean }> = ({
  n,
  total,
  subtitulo,
  oscuro,
}) => {
  const e = useEntrada(0, 0.5);
  return (
    <div
      style={{
        position: "absolute",
        top: 190,
        width: "100%",
        textAlign: "center",
        opacity: e,
        translate: `0px ${(1 - e) * 30}px`,
      }}
    >
      <div style={{ display: "flex", gap: 10, justifyContent: "center", marginBottom: 14 }}>
        {Array.from({ length: total }).map((_, i) => (
          <div
            key={i}
            style={{
              width: i + 1 === n ? 34 : 12,
              height: 12,
              borderRadius: 6,
              background: i + 1 === n ? C.rojo : oscuro ? "#ffffff55" : `${C.tinta}44`,
            }}
          />
        ))}
      </div>
      <div style={{ fontFamily: SANS, fontWeight: 900, fontSize: 96, color: C.rojo, letterSpacing: "-0.03em", lineHeight: 1 }}>
        CLAVE {String(n).padStart(2, "0")}
      </div>
      <div
        style={{
          fontFamily: SANS,
          fontWeight: 700,
          fontSize: 58,
          color: oscuro ? "#fff" : C.tinta,
          marginTop: 10,
          letterSpacing: "-0.02em",
        }}
      >
        <Acentos texto={subtitulo} />
      </div>
    </div>
  );
};

export const formatoNumero = (n: number) => Math.round(n).toLocaleString("es-MX").replace(/,/g, ".");
