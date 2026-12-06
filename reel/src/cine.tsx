// Escenas de estilo cinematográfico (historias de crimen y misterio): imagen a pantalla completa y notas.
import React from "react";
import { AbsoluteFill, Easing, Img, interpolate, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { Acentos, MONO, SANS, SERIF } from "./tema";
import { EP, Sticker } from "./escenas";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

// Toma a pantalla completa: secuencia 3D (carpeta + frames) o foto fija, con zoom lento y título encima.
export const EscenaCine: React.FC<EP> = ({ e }) => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const n: number = e.frames ?? 1;
  const paso = Math.floor((f / fps) * (e.fps3d ?? 15));
  const idx = e.bucle ? paso % n : Math.min(paso, n - 1);
  const src = e.carpeta ? `${e.carpeta}/${String(idx).padStart(4, "0")}.png` : e.foto;
  const zoom = interpolate(f, [0, e.dur * fps], [e.zoomDesde ?? 1.0, e.zoomHasta ?? 1.08], clamp);
  const entra = e.inicio === 0 ? 1 : interpolate(f, [0, 0.25 * fps], [0, 1], clamp);
  const golpe = interpolate(f, [0, 0.4 * fps], [1.08, 1], { ...clamp, easing: Easing.bezier(0.16, 1, 0.3, 1) });
  return (
    <AbsoluteFill style={{ background: "#050505" }}>
      <Img src={staticFile(src)} style={{ width: "100%", height: "100%", objectFit: "cover", objectPosition: e.encuadre ?? "center", scale: zoom, opacity: entra }} />
      <AbsoluteFill style={{ background: "linear-gradient(180deg, rgba(0,0,0,0.75) 0%, rgba(0,0,0,0) 28%, rgba(0,0,0,0) 55%, rgba(0,0,0,0.85) 78%, rgba(0,0,0,0.9) 100%)" }} />
      {e.titulo ? (
        <div style={{ position: "absolute", top: 150, left: 70, right: 70, textAlign: "center", fontFamily: SANS, fontWeight: 800, fontSize: e.tamTitulo ?? 92, lineHeight: 1.02, letterSpacing: "-0.035em", color: "#fff", scale: golpe, textShadow: "0 6px 30px rgba(0,0,0,0.6)" }}>
          <Acentos texto={e.titulo} />
        </div>
      ) : null}
      {e.credito ? (
        <div style={{ position: "absolute", top: 1250, left: 100, right: 100, textAlign: "center", fontFamily: MONO, fontSize: 20, color: "#ffffff70" }}>{e.credito}</div>
      ) : null}
      {e.sticker ? <Sticker texto={e.sticker} desde={Math.min(1.0, e.dur * 0.3)} x={e.stickerX ?? 560} y={e.stickerY ?? 1110} giro={-5} rojo /> : null}
    </AbsoluteFill>
  );
};

// Nota escrita a mano que aparece letra por letra sobre fondo oscuro.
export const EscenaNota: React.FC<EP> = ({ e }) => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const texto: string = e.nota ?? "";
  const letras = Math.floor(interpolate(f, [0.3 * fps, (0.3 + (e.escribir ?? e.dur * 0.7)) * fps], [0, texto.length], clamp));
  const entra = interpolate(f, [0, 0.4 * fps], [0, 1], { ...clamp, easing: Easing.bezier(0.16, 1, 0.3, 1) });
  return (
    <AbsoluteFill style={{ background: "radial-gradient(circle at 50% 40%, #2a2522 0%, #0b0a09 70%)" }}>
      {e.titulo ? (
        <div style={{ position: "absolute", top: 160, left: 70, right: 70, textAlign: "center", fontFamily: SANS, fontWeight: 800, fontSize: 84, lineHeight: 1.04, letterSpacing: "-0.035em", color: "#fff" }}>
          <Acentos texto={e.titulo} />
        </div>
      ) : null}
      <div
        style={{
          position: "absolute",
          top: 440,
          left: 120,
          width: 840,
          minHeight: 640,
          padding: "70px 70px",
          background: "#F1E9D6",
          boxShadow: "0 40px 90px rgba(0,0,0,0.6)",
          rotate: `${e.giro ?? -3}deg`,
          opacity: entra,
          translate: `0px ${(1 - entra) * 80}px`,
          backgroundImage: "repeating-linear-gradient(180deg, transparent 0 86px, #c9b99a55 86px 88px)",
        }}
      >
        <div style={{ fontFamily: SERIF, fontStyle: "italic", fontSize: 76, lineHeight: "88px", color: "#1d2a6b" }}>
          {texto.slice(0, letras)}
          <span style={{ opacity: letras < texto.length && Math.floor(f / 8) % 2 === 0 ? 1 : 0 }}>|</span>
        </div>
      </div>
      {e.sticker ? <Sticker texto={e.sticker} desde={Math.min(1.2, e.dur * 0.4)} x={e.stickerX ?? 600} y={1080} giro={6} rojo /> : null}
    </AbsoluteFill>
  );
};

