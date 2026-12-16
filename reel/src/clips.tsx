// Escena "clip": video real que se mueve (stock libre de Pixabay o propio) a pantalla completa.
// Campos: clip ("clips/<archivo>.mp4"), titulo (opcional, con *asteriscos*), credito, desde (segundo del clip
// donde empieza, 0 por defecto), velocidad (0.5-1.5, 1 por defecto), encuadre (object-position, "center").
import React from "react";
import { AbsoluteFill, Easing, interpolate, OffthreadVideo, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { Acentos, MONO, SANS } from "./tema";
import { EP } from "./escenas";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

export const EscenaClip: React.FC<EP> = ({ e }) => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const primera = e.inicio === 0;
  // corte seco al entrar (en la primera escena no hay entrada: se ve desde el cuadro 0)
  const golpe = interpolate(f, [0, 0.3 * fps], [primera ? 1.0 : 1.08, 1], { ...clamp, easing: Easing.bezier(0.16, 1, 0.3, 1) });
  const zoom = interpolate(f, [0, e.dur * fps], [1.0, 1.07], clamp);
  const titulo = interpolate(f, [0.1 * fps, 0.45 * fps], [0, 1], { ...clamp, easing: Easing.bezier(0.34, 1.56, 0.64, 1) });
  return (
    <AbsoluteFill style={{ background: "#000" }}>
      <AbsoluteFill style={{ scale: golpe * zoom }}>
        <OffthreadVideo
          src={staticFile(e.clip)}
          muted
          startFrom={Math.round((e.desde ?? 0) * fps)}
          playbackRate={e.velocidad ?? 1}
          style={{ width: "100%", height: "100%", objectFit: "cover", objectPosition: e.encuadre ?? "center" }}
        />
      </AbsoluteFill>
      {/* sombra arriba para que el título se lea sobre cualquier video */}
      <AbsoluteFill style={{ background: "linear-gradient(180deg, rgba(0,0,0,0.55) 0%, rgba(0,0,0,0) 32%, rgba(0,0,0,0) 62%, rgba(0,0,0,0.45) 100%)" }} />
      {e.titulo && !primera ? (
        <div style={{ position: "absolute", top: 190, left: 70, right: 70, textAlign: "center", fontFamily: SANS, fontWeight: 900, fontSize: e.tamTitulo ?? 84, lineHeight: 1.04, letterSpacing: "-0.03em", color: "#fff", textShadow: "0 6px 24px rgba(0,0,0,0.6)", opacity: titulo, scale: interpolate(titulo, [0, 1], [0.9, 1]) }}>
          <Acentos texto={e.titulo} />
        </div>
      ) : null}
      {e.credito ? (
        <div style={{ position: "absolute", bottom: 70, left: 80, right: 80, textAlign: "center", fontFamily: MONO, fontSize: 20, color: "rgba(255,255,255,0.7)" }}>{e.credito}</div>
      ) : null}
    </AbsoluteFill>
  );
};
