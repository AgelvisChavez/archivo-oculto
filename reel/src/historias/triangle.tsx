import React, { useMemo } from "react";
import * as THREE from "three";
import { Camara, Historia3D, PropsToma, suave } from "../kit3d";

// Historia: el incendio de la fábrica Triangle (Nueva York, 1911). Estilo cartel: colores planos, de día, sin sombras oscuras.
type V = [number, number, number];
const TINTA = "#15121a", CREMA = "#f3e7cc", ROJO = "#d8321f", MOSTAZA = "#e9a521", AZUL = "#1f5f8b", VERDE = "#3f7d52";

const C: React.FC<{ p: V; d: V; c: string; r?: V }> = ({ p, d, c, r }) => (
  <mesh position={p} rotation={r}><boxGeometry args={d} /><meshBasicMaterial color={c} /></mesh>
);
const Disco: React.FC<{ p: V; r: number; c: string }> = ({ p, r, c }) => (
  <mesh position={p}><circleGeometry args={[r, 48]} /><meshBasicMaterial color={c} /></mesh>
);
const Fondo: React.FC<{ c: string }> = ({ c }) => <color attach="background" args={[c]} />;

const Rotulo: React.FC<{ texto: string; p: V; w: number; h: number; c?: string; fondo?: string }> = ({ texto, p, w, h, c = TINTA, fondo = CREMA }) => {
  const mapa = useMemo(() => {
    const l = document.createElement("canvas"); l.width = 1024; l.height = Math.round(1024 * h / w);
    const x = l.getContext("2d")!;
    x.fillStyle = fondo; x.fillRect(0, 0, l.width, l.height);
    x.fillStyle = c; x.textAlign = "center"; x.textBaseline = "middle";
    let s = l.height * 0.72;
    x.font = `900 ${s}px Arial`;
    while (x.measureText(texto).width > l.width * 0.9) { s -= 6; x.font = `900 ${s}px Arial`; }
    x.fillText(texto, l.width / 2, l.height / 2 + s * 0.04);
    const t = new THREE.CanvasTexture(l); t.colorSpace = THREE.SRGBColorSpace; return t;
  }, [texto, w, h, c, fondo]);
  return <mesh position={p}><planeGeometry args={[w, h]} /><meshBasicMaterial map={mapa} toneMapped={false} /></mesh>;
};

const Mujer: React.FC<{ p: V; e?: number; c?: string }> = ({ p, e = 1, c = TINTA }) => (
  <group position={p} scale={e}>
    <mesh position={[0, 0.55, 0]}><coneGeometry args={[0.45, 1.1, 24]} /><meshBasicMaterial color={c} /></mesh>
    <Disco p={[0, 1.3, 0.05]} r={0.23} c={c} />
    <Disco p={[0, 1.53, 0.02]} r={0.11} c={c} />
  </group>
);
const Jefe: React.FC<{ p: V; e?: number }> = ({ p, e = 1 }) => (
  <group position={p} scale={e}>
    <C p={[0, 0.75, 0]} d={[0.75, 1.5, 0.1]} c={TINTA} />
    <C p={[0, 1.15, 0.07]} d={[0.14, 0.55, 0.02]} c={ROJO} />
    <Disco p={[0, 1.8, 0.05]} r={0.3} c={TINTA} />
    <C p={[0, 2.08, 0.06]} d={[0.8, 0.09, 0.05]} c={TINTA} />
    <C p={[0, 2.35, 0.04]} d={[0.5, 0.5, 0.05]} c={TINTA} />
  </group>
);

const Edificio: React.FC<{ fuego?: number; t?: number }> = ({ fuego = 0, t = 0 }) => (
  <group>
    <C p={[0, 0, -0.3]} d={[5.2, 9, 0.2]} c="#8c4a35" />
    <C p={[0, 4.65, -0.2]} d={[5.6, 0.35, 0.3]} c={TINTA} />
    {Array.from({ length: 40 }, (_, i) => {
      const col = i % 4, fila = Math.floor(i / 4), arriba = fila >= 7;
      const prende = fuego > 0 && arriba && fuego > ((i * 7) % 12) / 12;
      return <C key={i} p={[(col - 1.5) * 1.15, -3.9 + fila * 0.86, -0.15]} d={[0.7, 0.55, 0.05]}
        c={prende ? (Math.sin(t * 11 + i) > 0 ? "#ffd23f" : "#ff6a1f") : arriba ? CREMA : "#3b2a33"} />;
    })}
  </group>
);

const Puerta: React.FC<{ candado: number; tiembla?: number }> = ({ candado, tiembla = 0 }) => (
  <group position={[tiembla, 0, 0]}>
    <C p={[0, 0, -0.2]} d={[3.9, 6.4, 0.1]} c={TINTA} />
    <C p={[0, 0, -0.1]} d={[3.4, 6, 0.1]} c="#6e4326" />
    {[1.45, -1.45].map((y) => <C key={y} p={[0, y, 0]} d={[2.5, 2.2, 0.05]} c="#5a341c" />)}
    <Disco p={[1.2, 0, 0.1]} r={0.22} c={MOSTAZA} />
    <group position={[0, 0.1 + (1 - candado) * 5, 0.6]} scale={candado > 0 ? 1 : 0}>
      <mesh position={[0, 0.55, 0]}><torusGeometry args={[0.55, 0.14, 12, 40, Math.PI]} /><meshBasicMaterial color="#c9ccd4" /></mesh>
      <C p={[0, -0.1, 0]} d={[1.6, 1.3, 0.3]} c={MOSTAZA} />
      <Disco p={[0, -0.02, 0.17]} r={0.17} c={TINTA} />
      <C p={[0, -0.3, 0.17]} d={[0.13, 0.4, 0.01]} c={TINTA} />
    </group>
  </group>
);

const Billetes: React.FC<{ p: V; n: number }> = ({ p, n }) => (
  <group position={p}>
    {Array.from({ length: n }, (_, i) => (
      <group key={i} position={[(i % 3 - 1) * 1.15, Math.floor(i / 3) * 0.2, i * 0.01]}>
        <C p={[0, 0, 0]} d={[1.05, 0.17, 0.1]} c={VERDE} />
        <C p={[0, 0, 0.06]} d={[0.25, 0.17, 0.01]} c={CREMA} />
      </group>
    ))}
  </group>
);

const Escena: React.FC<PropsToma> = ({ toma, k, t }) => {
  const e = suave(k);
  const cam = <Camara pos={[0, 0, 14 - 0.8 * e]} />;
  if (toma === "precio") return (<>
    {cam}<Fondo c={ROJO} />
    <group scale={1 + 0.06 * Math.max(0, 1 - t * 3)}>
      <Rotulo texto="$400" p={[0, 2.6, 0]} w={5.6} h={2.4} />
      <Rotulo texto="para los jefes" p={[0, 1.05, 0]} w={5.6} h={0.65} c={CREMA} fondo={TINTA} />
    </group>
    <group visible={k > 0.55}>
      <Rotulo texto="$75" p={[0, -0.8, 0]} w={3.2} h={1.5} />
      <Rotulo texto="para su familia" p={[0, -1.85, 0]} w={3.2} h={0.5} c={CREMA} fondo={TINTA} />
    </group>
    <Mujer p={[-2.3, -1.9, 0]} e={1.1} />
  </>);
  if (toma === "fabrica") return (<>
    <Camara pos={[0, -1 + 2.4 * e, 17 - 3 * e]} mira={[0, -0.6 + 2 * e, 0]} />
    <Fondo c={MOSTAZA} />
    <Disco p={[2.4, 4.6, -2]} r={1.3} c={CREMA} />
    <Edificio />
    <C p={[0, -4.8, 0]} d={[20, 0.6, 1]} c={TINTA} />
  </>);
  if (toma === "costura") return (<>
    {cam}<Fondo c={CREMA} />
    {[0, 1, 2].map((f) => (
      <group key={f} position={[0, 2.6 - f * 2.1, 0]}>
        <C p={[0, -0.05, 0.3]} d={[6, 0.18, 0.2]} c={TINTA} />
        {[-2, 0, 2].map((x, i) => (<group key={x} position={[x, 0, 0]}>
          <Mujer p={[0, -0.1, 0]} c={[AZUL, VERDE, ROJO][(i + f) % 3]} e={0.95} />
          <C p={[0.45, 0.25 + 0.05 * Math.sin(t * 14 + i + f), 0.4]} d={[0.6, 0.35, 0.1]} c={TINTA} />
        </group>))}
      </group>
    ))}
  </>);
  if (toma === "bolso") {
    const x = -3.4 + 2.9 * suave(k * 1.6);
    return (<>
      {cam}<Fondo c={AZUL} />
      <Jefe p={[1.5, -2.2, 0]} e={1.9} />
      <Mujer p={[x, -2.2, 0.3]} e={1.9} c={CREMA} />
      <group position={[x + 1, -0.6 + 1.4 * suave((k - 0.55) * 3), 1]}>
        <mesh position={[0, 0.3, 0]}><torusGeometry args={[0.28, 0.06, 10, 30, Math.PI]} /><meshBasicMaterial color={TINTA} /></mesh>
        <C p={[0, 0, 0]} d={[0.9, 0.62, 0.1]} c={ROJO} />
      </group>
      <Rotulo texto="REVISIÓN" p={[0, 3.3, 0]} w={4.6} h={0.95} />
    </>);
  }
  if (toma === "candado") return (<>
    <Camara pos={[0, 0, 13 - 3 * e]} /><Fondo c={MOSTAZA} />
    <Puerta candado={suave((k - 0.15) * 2.4)} />
  </>);
  if (toma === "fuego") return (<>
    <Camara pos={[0, 1 + e, 16 - 4 * e]} mira={[0, 1.2 * e, 0]} /><Fondo c={ROJO} />
    <Edificio fuego={suave(k * 1.5)} t={t} />
    <C p={[0, -4.8, 0]} d={[20, 0.6, 1]} c={TINTA} />
    {Array.from({ length: 12 }, (_, i) => {
      const v = (t * 0.22 + i / 12) % 1;
      return <Disco key={i} p={[Math.sin(i * 2.4) * 2.4 + v, 2.5 + v * 4, -1]} r={0.3 + v * 0.9} c={v > 0.5 ? "#4a3b45" : "#2b2230"} />;
    })}
  </>);
  if (toma === "noabre") return (<>
    <Camara pos={[0, 0, 12 - 2 * e]} /><Fondo c={t * 3 % 1 < 0.5 ? ROJO : "#ff6a1f"} />
    <Puerta candado={1} tiembla={Math.sin(t * 45) * 0.12 * (Math.sin(t * 6) > -0.2 ? 1 : 0)} />
    {[-2.1, 0, 2.1].map((x, i) => <Mujer key={x} p={[x * suave(k * 2) + (i - 1) * 0.3, -3.9, 1]} e={1.25} c={TINTA} />)}
  </>);
  if (toma === "cifra") {
    const n = Math.floor(146 * suave(k * 1.5));
    return (<>
      {cam}<Fondo c={TINTA} />
      {Array.from({ length: 146 }, (_, i) => (
        <Disco key={i} p={[(i % 11 - 5) * 0.52, 2.2 - Math.floor(i / 11) * 0.42, 0]} r={0.14} c={i < n ? CREMA : "#3a3342"} />
      ))}
      <Rotulo texto={String(n)} p={[0, 3.8, 0]} w={3} h={1.5} c={CREMA} fondo={TINTA} />
    </>);
  }
  if (toma === "juicio") {
    const golpe = k < 0.35 ? -0.9 + 0.9 * suave(k * 3) : 0;
    return (<>
      {cam}<Fondo c={VERDE} />
      <C p={[0, -2.6, 0]} d={[6.4, 1.2, 0.3]} c="#5a341c" />
      <Jefe p={[-1.2, -2, 0.3]} e={1.5} /><Jefe p={[1.2, -2, 0.3]} e={1.5} />
      <group position={[2.3, 2.2, 0.5]} rotation={[0, 0, golpe]}>
        <C p={[0, 0, 0]} d={[1.6, 0.7, 0.3]} c={MOSTAZA} />
        <C p={[0, -0.9, 0]} d={[0.22, 1.2, 0.2]} c={CREMA} />
      </group>
      <group visible={k > 0.45} rotation={[0, 0, 0.12]}><Rotulo texto="LIBRES" p={[0, 2.4, 1]} w={4} h={1.2} c={ROJO} /></group>
    </>);
  }
  if (toma === "seguro") return (<>
    {cam}<Fondo c={CREMA} />
    <Jefe p={[0, -1.2, 0]} e={1.6} />
    <Billetes p={[0, -2.6, 0.8]} n={Math.floor(42 * suave(k * 1.3))} />
    <Rotulo texto="SEGURO" p={[0, 4, 0]} w={4.4} h={1} c={CREMA} fondo={VERDE} />
  </>);
  if (toma === "otravez") return (<>
    <Camara pos={[0, 0, 13 - 2 * e]} /><Fondo c={ROJO} />
    <Puerta candado={suave((k - 0.1) * 3)} />
    <group visible={k > 0.6} rotation={[0, 0, -0.08]}><Rotulo texto="MULTA: $20" p={[0, -0.9, 1.4]} w={4.4} h={1.1} /></group>
  </>);
  // final: la puerta se abre
  const abre = suave((k - 0.2) * 2);
  return (<>
    {cam}<Fondo c={AZUL} />
    <C p={[0, 0, -0.5]} d={[3.9, 6.4, 0.1]} c={TINTA} />
    <C p={[0, 0, -0.4]} d={[3.4, 6, 0.1]} c={CREMA} />
    <group position={[-1.7, 0, 0]} rotation={[0, -2 * abre, 0]}><C p={[1.7, 0, 0]} d={[3.4, 6, 0.12]} c="#6e4326" /></group>
    <Rotulo texto="SALIDA" p={[0, 3.9, 0]} w={3.4} h={0.9} c={CREMA} fondo={VERDE} />
    <Mujer p={[0, -2.9, 1]} e={1.5} c={ROJO} />
  </>);
};

const Contador: React.FC<PropsToma> = () => null; // las cifras van dentro de la escena

export const triangle: Historia3D = { Escena, Contador, fuentes: "History.com, Wikipedia", cartel: true };
