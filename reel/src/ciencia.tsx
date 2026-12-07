// Escenas de ciencia: cerebro con "lavado" de líquido y trazos tipo EEG.
import React from "react";
import { AbsoluteFill, Easing, Img, interpolate, random, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { Acentos, C, CabeceraClave, MONO, Papel, SANS } from "./tema";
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

const Cerebro: React.FC<{ ancho: number; periodo?: number; limpiar?: boolean; conOla?: boolean }> = ({ ancho, periodo = 2.2, limpiar = true, conOla = true }) => {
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
        {conOla ? <path d={ola(frente)} fill="url(#olaG)" /> : null}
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

// Gancho: lavadora de carga frontal con el cerebro dando vueltas adentro
const Lavadora: React.FC<{ texto?: string }> = ({ texto = "CICLO · NOCHE" }) => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = f / fps;
  const W = 720, H = 860, cx = 360, cy = 505, R = 220;
  const giro = t * 260 + Math.sin(t * 3) * 25; // el tambor gira con tirones
  const sacudida = Math.sin(t * 38) * 3 + (random(`lv${Math.floor(f / 2)}`) - 0.5) * 2;
  const nivel = cy + 40 + Math.sin(t * 4) * 10; // altura del agua
  const agua = (() => {
    let d = `M${cx - R - 20} ${H}`;
    for (let x = cx - R - 20; x <= cx + R + 20; x += 12) {
      const y = nivel + Math.sin(x / 40 + t * 7) * 14 + Math.sin(x / 17 - t * 5) * 5 + ((x - cx) / R) * Math.sin(t * 3) * 40;
      d += ` L${x} ${y.toFixed(1)}`;
    }
    return d + ` L${cx + R + 20} ${H} Z`;
  })();
  const burbujas = Array.from({ length: 26 }).map((_, i) => {
    const vel = 0.6 + random(`bv${i}`) * 0.8;
    const fase = (t * vel + random(`bf${i}`)) % 1;
    const x = cx - R + random(`bx${i}`) * 2 * R + Math.sin(t * 4 + i) * 8;
    const y = cy + R - fase * R * 1.9;
    return { x, y, r: 5 + random(`br${i}`) * 12, op: interpolate(fase, [0, 0.15, 0.8, 1], [0, 0.9, 0.7, 0]) };
  });
  const segundos = Math.max(0, 8 * 3600 - Math.floor(t * 60 * 7));
  const reloj = `${Math.floor(segundos / 3600)}:${String(Math.floor((segundos % 3600) / 60)).padStart(2, "0")}`;
  return (
    <div style={{ width: W, height: H, position: "relative", translate: `${sacudida}px 0px` }}>
      <svg viewBox={`0 0 ${W} ${H}`} width={W} height={H} style={{ position: "absolute", inset: 0, overflow: "visible" }}>
        <defs>
          <clipPath id="tambor">
            <circle cx={cx} cy={cy} r={R} />
          </clipPath>
          <radialGradient id="vidrio" cx="0.35" cy="0.3" r="0.9">
            <stop offset="0" stopColor="#ffffff" stopOpacity="0.55" />
            <stop offset="0.5" stopColor={C.rojo} stopOpacity="0.08" />
            <stop offset="1" stopColor={C.oscuro} stopOpacity="0.35" />
          </radialGradient>
        </defs>
        {/* cuerpo */}
        <rect x={6} y={6} width={W - 12} height={H - 12} rx={54} fill="#fff" stroke={C.tinta} strokeWidth={8} />
        <line x1={6} y1={170} x2={W - 6} y2={170} stroke={C.tinta} strokeWidth={6} />
        {/* panel */}
        <rect x={50} y={50} width={390} height={76} rx={14} fill={C.oscuro} />
        <text x={74} y={99} fontFamily={MONO} fontWeight={700} fontSize={27} fill="#7d8cff">{texto}</text>
        <text x={418} y={99} textAnchor="end" fontFamily={MONO} fontWeight={700} fontSize={27} fill="#fff">{reloj}</text>
        <circle cx={590} cy={88} r={44} fill="#fff" stroke={C.tinta} strokeWidth={7} />
        <line x1={590} y1={88} x2={590 + Math.cos(t * 2) * 30} y2={88 + Math.sin(t * 2) * 30} stroke={C.rojo} strokeWidth={8} strokeLinecap="round" />
        <circle cx={480} cy={88} r={13} fill={C.rojo} opacity={Math.floor(t * 2) % 2 ? 1 : 0.35} />
        {/* tambor */}
        <circle cx={cx} cy={cy} r={R + 48} fill="#e4e7ee" stroke={C.tinta} strokeWidth={8} />
        <circle cx={cx} cy={cy} r={R} fill={C.tarjeta} />
        <g clipPath="url(#tambor)">
          {Array.from({ length: 10 }).map((_, i) => (
            <line
              key={i}
              x1={cx}
              y1={cy}
              x2={cx + Math.cos((giro / 180) * Math.PI + (i * Math.PI) / 5) * R}
              y2={cy + Math.sin((giro / 180) * Math.PI + (i * Math.PI) / 5) * R}
              stroke="#ffffff10"
              strokeWidth={30}
            />
          ))}
          <path d={agua} fill={C.rojo} opacity={0.55} />
        </g>
      </svg>
      {/* el cerebro gira dentro del tambor */}
      <div
        style={{
          position: "absolute",
          left: cx - 170,
          top: cy - 128 + Math.sin(t * 5) * 18,
          width: 340,
          height: 255,
          rotate: `${giro}deg`,
          clipPath: "circle(100%)",
        }}
      >
        <Cerebro ancho={340} conOla={false} limpiar={false} />
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} width={W} height={H} style={{ position: "absolute", inset: 0, overflow: "visible" }}>
        <defs>
          <clipPath id="tambor2">
            <circle cx={cx} cy={cy} r={R} />
          </clipPath>
        </defs>
        <g clipPath="url(#tambor2)">
          <path d={agua} fill={C.rojo} opacity={0.28} />
          {burbujas.map((b, i) => (
            <circle key={i} cx={b.x} cy={b.y} r={b.r} fill="none" stroke="#fff" strokeWidth={3} opacity={b.op} />
          ))}
        </g>
        <circle cx={cx} cy={cy} r={R} fill="url(#vidrio)" stroke={C.tinta} strokeWidth={10} />
        <path d={`M${cx - 150} ${cy - 120} A ${R - 40} ${R - 40} 0 0 1 ${cx - 40} ${cy - 175}`} stroke="#fff" strokeWidth={14} strokeLinecap="round" fill="none" opacity={0.7} />
        <rect x={cx + R + 20} y={cy - 60} width={22} height={120} rx={11} fill={C.tinta} />
      </svg>
    </div>
  );
};

export const EscenaLavadora: React.FC<EP> = ({ e }) => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  // el gancho tiene que verse completo desde el primer cuadro (portada del reel)
  const golpe = interpolate(f, [0, 0.35 * fps], [1.08, 1], { ...clamp, easing: Easing.bezier(0.16, 1, 0.3, 1) });
  return (
    <AbsoluteFill>
      <Papel />
      <div style={{ position: "absolute", top: 150, left: 70, right: 70, textAlign: "center", fontFamily: SANS, fontWeight: 800, fontSize: 92, lineHeight: 1.04, letterSpacing: "-0.035em", color: C.tinta, scale: golpe }}>
        <Acentos texto={e.titulo} />
      </div>
      <div style={{ position: "absolute", top: 410, left: 180, scale: 0.98, transformOrigin: "top center" }}>
        <Lavadora texto={e.pantalla} />
      </div>
      {e.sticker ? <Sticker texto={e.sticker} desde={Math.min(1.4, e.dur * 0.4)} x={620} y={1200} giro={-6} rojo /> : null}
    </AbsoluteFill>
  );
};

// Escena genérica: un ícono (emoji) grande flotando con ondas de color, título, sticker y chips
export const EscenaIcono: React.FC<EP> = ({ e }) => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = f / fps;
  const golpe = interpolate(f, [0, 0.35 * fps], [e.inicio === 0 ? 1.08 : 0.6, 1], { ...clamp, easing: Easing.bezier(0.34, 1.56, 0.64, 1) });
  const chips: string[] = e.chips ?? [];
  return (
    <AbsoluteFill>
      <Papel />
      <div style={{ position: "absolute", top: 150, left: 70, right: 70, textAlign: "center", fontFamily: SANS, fontWeight: 800, fontSize: e.tamTitulo ?? 92, lineHeight: 1.04, letterSpacing: "-0.035em", color: C.tinta }}>
        <Acentos texto={e.titulo} />
      </div>
      <div style={{ position: "absolute", top: 820, left: 540, width: 0, height: 0 }}>
        {[0, 1, 2].map((k) => {
          const fase = ((t * 0.6 + k / 3) % 1);
          return (
            <div
              key={k}
              style={{
                position: "absolute",
                left: -260,
                top: -260,
                width: 520,
                height: 520,
                borderRadius: 260,
                border: `6px solid ${C.rojo}`,
                opacity: (1 - fase) * 0.5,
                scale: 0.6 + fase * 0.8,
              }}
            />
          );
        })}
        <div style={{ position: "absolute", left: -230, top: -230, width: 460, height: 460, borderRadius: 230, background: "#fff", boxShadow: "0 30px 70px rgba(0,0,0,0.15)", scale: golpe }} />
        <div
          style={{
            position: "absolute",
            left: -200,
            top: -215 + Math.sin(t * 2.2) * 14,
            width: 400,
            textAlign: "center",
            fontSize: 300,
            lineHeight: 1.2,
            rotate: `${Math.sin(t * 1.7) * 6}deg`,
            scale: golpe,
          }}
        >
          {e.icono}
        </div>
      </div>
      {e.sticker ? <Sticker texto={e.sticker} desde={Math.min(1.2, e.dur * 0.35)} x={e.stickerX ?? 600} y={1110} giro={-5} rojo /> : null}
      {chips.length ? (
        <div style={{ position: "absolute", top: 1150, left: 0, right: 0, display: "flex", gap: 18, justifyContent: "center", flexWrap: "wrap", padding: "0 80px" }}>
          {chips.map((c, i) => {
            const a = interpolate(f, [(0.6 + i * 0.5) * fps, (0.95 + i * 0.5) * fps], [0, 1], { ...clamp, easing: Easing.bezier(0.34, 1.56, 0.64, 1) });
            const ultimo = i === chips.length - 1;
            return (
              <div key={i} style={{ scale: a, background: ultimo ? C.rojo : "#fff", border: `3px solid ${ultimo ? C.rojo : C.tinta}`, color: ultimo ? "#fff" : C.tinta, fontFamily: SANS, fontWeight: 800, fontSize: 38, padding: "12px 26px", borderRadius: 40 }}>
                {c}
              </div>
            );
          })}
        </div>
      ) : null}
    </AbsoluteFill>
  );
};

// Escena con foto real (licencia libre): tarjeta grande con zoom lento, título, sticker y crédito
export const EscenaFoto: React.FC<EP> = ({ e }) => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const primera = e.inicio === 0;
  const en = primera ? 1 : interpolate(f, [0, 0.45 * fps], [0, 1], { ...clamp, easing: Easing.bezier(0.16, 1, 0.3, 1) });
  const zoom = interpolate(f, [0, e.dur * fps], [1.0, 1.12], clamp);
  const golpe = interpolate(f, [0, 0.35 * fps], [primera ? 1.06 : 1, 1], { ...clamp, easing: Easing.bezier(0.34, 1.56, 0.64, 1) });
  return (
    <AbsoluteFill>
      <Papel />
      <div style={{ position: "absolute", top: 150, left: 70, right: 70, textAlign: "center", fontFamily: SANS, fontWeight: 800, fontSize: e.tamTitulo ?? 88, lineHeight: 1.04, letterSpacing: "-0.035em", color: C.tinta, scale: golpe }}>
        <Acentos texto={e.titulo} />
      </div>
      <div
        style={{
          position: "absolute",
          top: 400,
          left: 100,
          width: 880,
          height: 800,
          borderRadius: 36,
          overflow: "hidden",
          border: "10px solid #fff",
          boxShadow: "0 30px 70px rgba(0,0,0,0.25)",
          opacity: en,
          translate: `0px ${(1 - en) * 50}px`,
          rotate: `${e.giro ?? -1.5}deg`,
          background: C.tarjeta,
        }}
      >
        <Img src={staticFile(e.foto)} style={{ width: "100%", height: "100%", objectFit: "cover", objectPosition: e.encuadre ?? "center", scale: zoom }} />
      </div>
      {e.credito ? (
        <div style={{ position: "absolute", top: 1222, left: 100, right: 100, textAlign: "center", fontFamily: MONO, fontWeight: 500, fontSize: 20, color: C.gris, opacity: en }}>
          {e.credito}
        </div>
      ) : null}
      {e.sticker ? <Sticker texto={e.sticker} desde={Math.min(1.2, e.dur * 0.35)} x={e.stickerX ?? 560} y={1090} giro={-5} rojo /> : null}
    </AbsoluteFill>
  );
};

// Decisión del espectador: dos opciones grandes, una "se elige" con un toque y queda marcada
export const EscenaEleccion: React.FC<EP> = ({ e }) => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const opciones: { emoji: string; texto: string }[] = e.opciones ?? [];
  const tElegir = (e.tElegir ?? 0.65) * e.dur;
  const marca = interpolate(f, [tElegir * fps, (tElegir + 0.3) * fps], [0, 1], { ...clamp, easing: Easing.bezier(0.34, 1.56, 0.64, 1) });
  const reloj = Math.max(0, Math.ceil(tElegir - f / fps));
  const os = !!e.oscuro; // versión nocturna para las historias de crimen
  const tinta = os ? "#fff" : C.tinta;
  return (
    <AbsoluteFill>
      {os ? <AbsoluteFill style={{ background: "radial-gradient(circle at 50% 40%, #2a2522 0%, #0b0a09 70%)" }} /> : <Papel />}
      <div style={{ position: "absolute", top: 190, left: 70, right: 70, textAlign: "center", fontFamily: SANS, fontWeight: 800, fontSize: 88, lineHeight: 1.04, letterSpacing: "-0.035em", color: tinta }}>
        <Acentos texto={e.titulo} />
      </div>
      <div style={{ position: "absolute", top: 430, width: "100%", textAlign: "center", fontFamily: MONO, fontWeight: 700, fontSize: 34, color: marca > 0 ? C.rojo : C.gris }}>
        {marca > 0 ? "✓ ELEGISTE" : `ELIGE · ${reloj}s`}
      </div>
      <div style={{ position: "absolute", top: 510, left: 110, right: 110, display: "flex", flexDirection: "column", gap: 40 }}>
        {opciones.map((o, i) => {
          const a = interpolate(f, [(0.2 + i * 0.3) * fps, (0.55 + i * 0.3) * fps], [0, 1], { ...clamp, easing: Easing.bezier(0.16, 1, 0.3, 1) });
          const elegida = i === (e.elegida ?? 0);
          const activa = elegida ? marca : 0;
          const apagada = !elegida ? marca : 0;
          return (
            <div
              key={i}
              style={{
                opacity: a * (1 - apagada * 0.6),
                translate: `${(1 - a) * (i % 2 ? 80 : -80)}px 0px`,
                scale: 1 + activa * 0.05,
                display: "flex",
                alignItems: "center",
                gap: 30,
                background: activa > 0.5 ? C.rojo : os ? "#1c1916" : "#fff",
                color: activa > 0.5 ? "#fff" : tinta,
                borderRadius: 30,
                padding: "42px 44px",
                border: `4px solid ${activa > 0.5 ? C.rojo : os ? "#ffffff55" : C.tinta}`,
                boxShadow: "0 20px 50px rgba(0,0,0,0.15)",
                position: "relative",
              }}
            >
              <div style={{ fontFamily: MONO, fontWeight: 800, fontSize: 40, opacity: 0.6 }}>{String.fromCharCode(65 + i)}</div>
              <div style={{ fontSize: 84 }}>{o.emoji}</div>
              <div style={{ fontFamily: SANS, fontWeight: 800, fontSize: 56, letterSpacing: "-0.02em" }}>
                <Acentos texto={o.texto} colorAcento={activa > 0.5 ? "#fff" : C.rojo} />
              </div>
            </div>
          );
        })}
      </div>
    </AbsoluteFill>
  );
};

// Toma 3D renderizada en Blender (secuencia PNG con fondo transparente en public/<carpeta>/0000.png…)
// Props: carpeta, frames (cuántos PNG), fps3d (fps del render, 15 por defecto), bucle, titulo, sticker, credito
export const EscenaModelo3D: React.FC<EP> = ({ e }) => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const primera = e.inicio === 0;
  const n: number = e.frames ?? 1;
  const paso = Math.floor((f / fps) * (e.fps3d ?? 15));
  const idx = e.bucle ? paso % n : Math.min(paso, n - 1);
  const en = primera ? 1 : interpolate(f, [0, 0.4 * fps], [0, 1], { ...clamp, easing: Easing.bezier(0.16, 1, 0.3, 1) });
  const golpe = interpolate(f, [0, 0.35 * fps], [primera ? 1.06 : 1, 1], { ...clamp, easing: Easing.bezier(0.34, 1.56, 0.64, 1) });
  const flota = Math.sin((f / fps) * 2.2) * 10;
  return (
    <AbsoluteFill>
      <Papel />
      <div style={{ position: "absolute", top: 150, left: 70, right: 70, textAlign: "center", fontFamily: SANS, fontWeight: 800, fontSize: e.tamTitulo ?? 88, lineHeight: 1.04, letterSpacing: "-0.035em", color: C.tinta, scale: golpe }}>
        <Acentos texto={e.titulo} />
      </div>
      <div style={{ position: "absolute", top: 1180, left: 290, width: 500, height: 60, borderRadius: "50%", background: "radial-gradient(closest-side, rgba(0,0,0,0.22), rgba(0,0,0,0))", opacity: en }} />
      <Img
        src={staticFile(`${e.carpeta}/${String(idx).padStart(4, "0")}.png`)}
        style={{ position: "absolute", top: 330, left: 60, width: 960, height: 960, opacity: en, translate: `0px ${(1 - en) * 60 + flota}px` }}
      />
      {e.credito ? (
        <div style={{ position: "absolute", top: 1262, left: 100, right: 100, textAlign: "center", fontFamily: MONO, fontWeight: 500, fontSize: 20, color: C.gris, opacity: en }}>
          {e.credito}
        </div>
      ) : null}
      {e.sticker ? <Sticker texto={e.sticker} desde={Math.min(1.2, e.dur * 0.35)} x={e.stickerX ?? 600} y={1120} giro={-5} rojo /> : null}
    </AbsoluteFill>
  );
};
