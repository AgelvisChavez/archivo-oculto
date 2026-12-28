// Piezas comunes del formato "una historia en 3D hecha con código".
import React, { useMemo } from "react";
import { useThree } from "@react-three/fiber";
import { random } from "remotion";
import * as THREE from "three";
import { SANS as fontFamily } from "./tema";

// Formato "una sola historia en 3D hecho con código": cámara siempre en movimiento,
// contadores grandes y subtítulos que se encienden palabra por palabra.
export const ORO = "#ffd54a";
export const lim = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
export const suave = (x: number) => { const k = Math.min(1, Math.max(0, x)); return k * k * (3 - 2 * k); };

export const useHalo = () => useMemo(() => {
  const c = document.createElement("canvas"); c.width = c.height = 256;
  const x = c.getContext("2d")!;
  const g = x.createRadialGradient(128, 128, 0, 128, 128, 128);
  g.addColorStop(0, "rgba(255,255,255,1)"); g.addColorStop(0.3, "rgba(255,255,255,.45)"); g.addColorStop(1, "rgba(255,255,255,0)");
  x.fillStyle = g; x.fillRect(0, 0, 256, 256);
  return new THREE.CanvasTexture(c);
}, []);

export const Brillo: React.FC<{ tam: number; color: string; fuerza?: number; pos?: [number, number, number] }> = ({ tam, color, fuerza = 1, pos = [0, 0, 0] }) => {
  const mapa = useHalo();
  return (
    <sprite position={pos} scale={[tam, tam, 1]}>
      <spriteMaterial map={mapa} color={color} opacity={fuerza} transparent depthWrite={false} blending={THREE.AdditiveBlending} />
    </sprite>
  );
};

export const Puntos: React.FC<{ n: number; caja: number; tam: number; color: string; semilla: string; pos?: [number, number, number] }> = ({ n, caja, tam, color, semilla, pos = [0, 0, 0] }) => {
  const mapa = useHalo();
  const geo = useMemo(() => {
    const a = new Float32Array(n * 3);
    for (let i = 0; i < n * 3; i++) a[i] = (random(semilla + i) - 0.5) * caja;
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(a, 3)); return g;
  }, [n, caja, semilla]);
  return (
    <points geometry={geo} position={pos}>
      <pointsMaterial map={mapa} size={tam} color={color} transparent depthWrite={false} blending={THREE.AdditiveBlending} />
    </points>
  );
};

export const Camara: React.FC<{ pos: [number, number, number]; mira?: [number, number, number] }> = ({ pos, mira = [0, 0, 0] }) => {
  const camera = useThree((s) => s.camera);
  camera.position.set(...pos); camera.lookAt(...mira); camera.updateProjectionMatrix();
  return null;
};

type Pal = { w: string; t: number; clave?: boolean };

// Frases cortas: las palabras aún no dichas van en gris; la actual o las clave, en oro.
export const Subtitulos: React.FC<{ palabras: Pal[]; t: number }> = ({ palabras, t }) => {
  const frases: Pal[][] = [[]];
  palabras.forEach((p) => {
    const f = frases[frases.length - 1];
    f.push(p);
    if (/[.?!:]$/.test(p.w) || f.length >= 7 || (f.length >= 4 && /,$/.test(p.w))) frases.push([]);
  });
  const vivas = frases.filter((f) => f.length);
  const actual = [...vivas].reverse().find((f) => t >= f[0].t - 0.08) ?? vivas[0];
  if (!actual) return null;
  return (
    <div style={{ position: "absolute", left: 70, right: 70, bottom: 430, textAlign: "center", fontSize: 66, fontWeight: 800, lineHeight: 1.22, textShadow: "0 4px 18px #000, 0 0 40px #000a" }}>
      {actual.map((p, i) => {
        const dicha = t >= p.t;
        return <span key={i} style={{ color: !dicha ? "#ffffff66" : p.clave ? ORO : "#fff" }}>{p.w} </span>;
      })}
    </div>
  );
};


export const miles = (n: number) => Math.round(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ".");

// Dato grande arriba a la izquierda (contador).
export const Cifra: React.FC<{ n: string; u?: string; d?: string; t: number; color?: string; extra?: React.ReactNode }> = ({ n, u, d, t, color = "#fff", extra }) => (
  <div style={{ position: "absolute", left: 70, top: 260, color: "#fff", textShadow: "0 4px 24px #000c", opacity: Math.min(1, t * 4) }}>
    <div style={{ fontSize: 150, fontWeight: 800, lineHeight: 1, color, fontVariantNumeric: "tabular-nums" }}>
      {n} <span style={{ fontSize: 58, color: ORO }}>{u}</span>
    </div>
    <div style={{ fontSize: 40, fontWeight: 600 }}>{d}</div>
    {extra}
  </div>
);

export type PropsToma = { toma: string; k: number; t: number };
// Cada historia aporta su mundo 3D (Escena), sus contadores (Contador) y la línea de fuentes.
export type Historia3D = { Escena: React.FC<PropsToma>; Contador: React.FC<PropsToma>; fuentes: string };

export { fontFamily };
