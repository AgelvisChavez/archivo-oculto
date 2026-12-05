// Escenas de ciencia: cerebro con "lavado" de líquido y trazos tipo EEG.
import React from "react";
import { AbsoluteFill, Easing, interpolate, random, useCurrentFrame, useVideoConfig } from "remotion";
import { C, CabeceraClave, MONO, Papel, SANS } from "./tema";
import { EP, Sticker, Titular } from "./escenas";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

// Cerebro de perfil (dibujo propio). viewBox 0 0 400 300
const CONTORNO =
  "M62 168 C42 112 92 52 168 46 C226 20 318 36 350 98 C382 150 362 202 320 210 C302 232 252 230 232 220 C200 234 150 236 120 222 C82 222 64 200 62 168 Z";
const CEREBELO = "M246 214 C258 250 318 254 334 208 C318 222 280 226 246 214 Z";
const TRONCO = "M238 222 C242 240 244 252 246 266 L266 266 C264 250 262 238 262 226 Z";
const SURCOS = [
  "M100 128 C120 104 152 108 166 128",
  "M150 66 C152 88 172 98 196 100",
  "M206 62 C226 54 252 64 258 86",
  "M280 76 C300 74 322 90 326 112",
  "M232 112 C252 98 284 108 292 132",
  "M180 128 C196 116 214 122 220 140",
  "M92 172 C118 156 152 162 166 184",
  "M190 172 C210 156 240 160 250 182",
  "M282 160 C298 148 326 154 336 172",
  "M130 200 C150 190 176 194 188 208",
];

// Puntos de "basura" (proteínas) repartidos dentro del cerebro
const PARTICULAS = Array.from({ length: 46 }).map((_, i) => {
  // muestreo simple dentro de una elipse que cabe en el contorno
  const a = random(`pa${i}`) * Math.PI * 2;
  const r = Math.sqrt(random(`pr${i}`));
  return { x: 205 + Math.cos(a) * r * 125, y: 135 + Math.sin(a) * r * 70, s: 3 + random(`ps${i}`) * 3.5, d: random(`pd${i}`) };
});

const Cerebro: React.FC<{ ancho: number; periodo?: number; limpiar?: boolean }> = ({ ancho, periodo = 2.2, limpiar = true }) => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = f / fps;
  // ola de líquido: un frente que cruza de izquierda a derecha cada `periodo` segundos
  const fase = (t % periodo) / periodo;
  const frente = interpolate(fase, [0, 1], [-80, 480]);
  const ola = (x0: number) => {
    let d = `M${x0 - 260} 0 L${x0} 0`;
    for (let y = 0; y <= 300; y += 20) d += ` L${x0 + Math.sin(y / 28 + t * 5) * 14} ${y}`;
    return d + ` L${x0 - 260} 300 Z`;
  };
  const id = "cer";
  return (
    <svg viewBox="0 0 400 300" width={ancho} height={ancho * 0.75} style={{ overflow: "visible" }}>
      <defs>
        <clipPath id={id}>
          <path d={CONTORNO} />
          <path d={CEREBELO} />
        </clipPath>
        <linearGradient id="olaG" x1="0" x2="1">
          <stop offset="0" stopColor={C.rojo} stopOpacity="0" />
          <stop offset="0.8" stopColor={C.rojo} stopOpacity="0.38" />
          <stop offset="1" stopColor={C.rojo} stopOpacity="0.75" />
        </linearGradient>
      </defs>
      <path d={TRONCO} fill="#fff" stroke={C.tinta} strokeWidth={5} strokeLinejoin="round" />
      <path d={CEREBELO} fill="#fff" stroke={C.tinta} strokeWidth={5} strokeLinejoin="round" />
      <path d={CONTORNO} fill="#fff" stroke={C.tinta} strokeWidth={6} strokeLinejoin="round" />
      <g clipPath={`url(#${id})`}>
        <path d={ola(frente)} fill="url(#olaG)" />
        {PARTICULAS.map((p, i) => {
          // la partícula sale arrastrada cuando el frente la alcanza y reaparece en el siguiente ciclo
          const paso = limpiar ? interpolate(frente - p.x, [0, 120], [0, 1], clamp) : 0;
          const aparece = limpiar ? interpolate(fase, [0, 0.12], [0, 1], clamp) : 1;
          const op = (1 - paso) * aparece;
          return (
            <circle
              key={i}
              cx={p.x + paso * 90}
              cy={p.y + paso * 40 * (p.d - 0.3)}
              r={p.s}
              fill={C.tinta}
              opacity={op * 0.55}
            />
          );
        })}
      </g>
      {SURCOS.map((d, i) => (
        <path key={i} d={d} fill="none" stroke={C.tinta} strokeWidth={4.5} strokeLinecap="round" opacity={0.85} />
      ))}
    </svg>
  );
};

export const EscenaCerebro: React.FC<EP> = ({ e }) => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const en = useEntradaLocal(0.1);
  const chips: string[] = e.chips ?? [];
  return (
    <AbsoluteFill>
      <Papel />
      <Titular texto={e.titulo} tam={92} top={170} />
      <div style={{ position: "absolute", top: 440, left: 90, opacity: en, scale: interpolate(en, [0, 1], [0.9, 1]) }}>
        <Cerebro ancho={900} />
      </div>
      {e.sticker ? <Sticker texto={e.sticker} desde={Math.min(1.2, e.dur * 0.35)} x={640} y={1090} giro={-5} rojo /> : null}
      {chips.length ? (
        <div style={{ position: "absolute", top: 1150, left: 0, right: 0, display: "flex", gap: 18, justifyContent: "center", flexWrap: "wrap", padding: "0 80px" }}>
          {chips.map((c, i) => {
            const a = interpolate(f, [(0.6 + i * 0.5) * fps, (0.95 + i * 0.5) * fps], [0, 1], { ...clamp, easing: Easing.bezier(0.34, 1.56, 0.64, 1) });
            const ultimo = i === chips.length - 1;
            return (
              <div
                key={i}
                style={{
                  scale: a,
                  background: ultimo ? C.rojo : "#fff",
                  border: `3px solid ${ultimo ? C.rojo : C.tinta}`,
                  color: ultimo ? "#fff" : C.tinta,
                  fontFamily: SANS,
                  fontWeight: 800,
                  fontSize: 38,
                  padding: "12px 26px",
                  borderRadius: 40,
                }}
              >
                {c}
              </div>
            );
          })}
        </div>
      ) : null}
    </AbsoluteFill>
  );
};

const useEntradaLocal = (desde: number, dur = 0.6) => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  return interpolate(f, [desde * fps, (desde + dur) * fps], [0, 1], { ...clamp, easing: Easing.bezier(0.16, 1, 0.3, 1) });
};

// Dos trazos: ondas lentas del sueño profundo con pulsos de sonido, y la ola de líquido que crece
export const EscenaOnda: React.FC<EP> = ({ e, totalClaves }) => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = f / fps;
  const en = useEntradaLocal(0.15);
  const W = 780;
  const avance = interpolate(t, [0.3, Math.max(1.5, e.dur * 0.8)], [0, 1], clamp); // cuánto del trazo se ha dibujado
  const ciclos = 3.5;
  const xMax = W * avance;
  const pts = (fn: (x: number) => number) => {
    let d = "";
    for (let x = 0; x <= xMax; x += 4) d += `${d ? "L" : "M"}${x.toFixed(1)} ${fn(x).toFixed(1)} `;
    return d || "M0 0";
  };
  const eeg = (x: number) => 70 - Math.sin((x / W) * ciclos * Math.PI * 2) * 48 + Math.sin(x * 0.45) * 4 * random(`n${Math.floor(x / 4)}`);
  // pulsos en las crestas (después del primero, el líquido responde más fuerte)
  const crestas = Array.from({ length: Math.floor(ciclos) }).map((_, k) => ((k + 0.25) / ciclos) * W);
  const primerPulso = crestas[0];
  const liquido = (x: number) => {
    const amp = x < primerPulso ? 16 : interpolate(x, [primerPulso, primerPulso + W * 0.25], [16, 52], clamp);
    return 70 - Math.sin((x / W) * ciclos * Math.PI * 2 - 1.2) * amp;
  };
  const Tarjeta: React.FC<{ titulo: string; children: React.ReactNode; top: number }> = ({ titulo, children, top }) => (
    <div
      style={{
        position: "absolute",
        top,
        left: 110,
        width: 860,
        background: "#fff",
        borderRadius: 26,
        padding: "26px 40px 20px",
        boxShadow: "0 20px 50px rgba(0,0,0,0.14)",
        opacity: en,
        translate: `0px ${(1 - en) * 40}px`,
      }}
    >
      <div style={{ fontFamily: MONO, fontWeight: 700, fontSize: 26, color: C.gris, marginBottom: 6 }}>{titulo}</div>
      {children}
    </div>
  );
  return (
    <AbsoluteFill>
      <Papel />
      {e.clave ? <CabeceraClave n={e.clave} total={totalClaves} subtitulo={e.subtitulo} /> : null}
      <Tarjeta titulo={e.trazo1 ?? "ONDAS DEL SUEÑO PROFUNDO"} top={480}>
        <svg width={W} height={150} style={{ overflow: "visible", marginTop: 46 }}>
          <path d={pts(eeg)} fill="none" stroke={C.tinta} strokeWidth={5} strokeLinejoin="round" strokeLinecap="round" />
          {crestas.map((x, k) => {
            const a = interpolate(xMax - x, [0, 30], [0, 1], { ...clamp, easing: Easing.bezier(0.34, 1.56, 0.64, 1) });
            return (
              <g key={k} opacity={a} transform={`translate(${x} 14) scale(${a})`}>
                <rect x={-4} y={-6} width={8} height={36} rx={4} fill={C.rojo} />
                <circle r={20} cy={-30} fill={C.rojo} />
                <text y={-22} textAnchor="middle" fontFamily={SANS} fontWeight={900} fontSize={24} fill="#fff">
                  ♪
                </text>
              </g>
            );
          })}
        </svg>
        <div style={{ fontFamily: SANS, fontWeight: 700, fontSize: 32, color: C.rojo }}>{e.nota1 ?? "♪ = 50 ms de ruido rosa"}</div>
      </Tarjeta>
      <Tarjeta titulo={e.trazo2 ?? "OLA DE LÍQUIDO EN EL CEREBRO"} top={850}>
        <svg width={W} height={150} style={{ overflow: "visible" }}>
          <path d={pts(liquido)} fill="none" stroke={C.rojo} strokeWidth={7} strokeLinejoin="round" strokeLinecap="round" />
        </svg>
        <div style={{ fontFamily: MONO, fontWeight: 500, fontSize: 22, color: C.gris }}>ESQUEMA ILUSTRATIVO</div>
      </Tarjeta>
    </AbsoluteFill>
  );
};
