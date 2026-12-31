import React, { useMemo } from "react";
import { random, useCurrentFrame } from "remotion";
import * as THREE from "three";
import { Brillo, Camara, Cielo, Cifra, Historia3D, ORO, PropsToma, Puntos, suave } from "../kit3d";

// Historia: Belle Gunness, los anuncios para buscar marido y la granja de La Porte (1908).
type V = [number, number, number];

export const Caja: React.FC<{ pos: V; dim: V; color: string; rot?: V; brilla?: number }> = ({ pos, dim, color, rot, brilla = 0 }) => (
  <mesh position={pos} rotation={rot}>
    <boxGeometry args={dim} />
    <meshStandardMaterial color={color} emissive={color} emissiveIntensity={brilla} roughness={0.75} />
  </mesh>
);

// Papel con texto dibujado (carta o periódico).
export const usePapel = (titulo: string, lineas: string[], fondo: string) => useMemo(() => {
  const c = document.createElement("canvas"); c.width = 700; c.height = 900;
  const x = c.getContext("2d")!;
  x.fillStyle = fondo; x.fillRect(0, 0, 700, 900);
  x.fillStyle = "#2a1c10"; x.textAlign = "center";
  x.font = "bold 74px serif"; x.fillText(titulo, 350, 120);
  x.fillRect(60, 155, 580, 6);
  x.font = "italic 56px serif";
  lineas.forEach((l, i) => x.fillText(l, 350, 270 + i * 80));
  x.globalAlpha = 0.35;
  for (let y = 270 + lineas.length * 80 + 20; y < 850; y += 34) x.fillRect(80, y, 480 + 60 * random("l" + y), 8);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}, [titulo, lineas, fondo]);

const CARTA = ["Saca todo tu dinero", "del banco", "y ven cuanto antes."];
const AVISO = ["Viuda con granja", "busca marido."];

export const Papel: React.FC<{ pos: V; rot?: V; titulo: string; lineas: string[]; fondo: string; e?: number }> = ({ pos, rot, titulo, lineas, fondo, e = 1 }) => {
  const mapa = usePapel(titulo, lineas, fondo);
  return (
    <mesh position={pos} rotation={rot} scale={e}>
      <planeGeometry args={[3.5, 4.5]} />
      <meshBasicMaterial map={mapa} side={THREE.DoubleSide} color="#e8e0d0" />
    </mesh>
  );
};

export const Monedas: React.FC<{ pos: V; n: number }> = ({ pos, n }) => (
  <group position={pos}>
    {Array.from({ length: n }, (_, i) => (
      <mesh key={i} position={[(i % 4) * 0.62 - 0.9 + 0.05 * random("mx" + i), Math.floor(i / 4) * 0.13, (random("mz" + i) - 0.5) * 0.2]}>
        <cylinderGeometry args={[0.29, 0.29, 0.11, 24]} />
        <meshStandardMaterial color="#ffc93c" emissive="#7a5200" emissiveIntensity={0.5} metalness={0.7} roughness={0.3} />
      </mesh>
    ))}
  </group>
);

export const Persona: React.FC<{ pos: V; e?: number; color?: string; sombrero?: boolean; falda?: boolean }> = ({ pos, e = 1, color = "#0b0d14", sombrero, falda }) => (
  <group position={pos} scale={e}>
    <mesh position={[0, falda ? 0.75 : 0.95, 0]}>
      <cylinderGeometry args={[0.22, falda ? 0.62 : 0.34, falda ? 1.5 : 1.1, 20]} /><meshStandardMaterial color={color} roughness={0.9} />
    </mesh>
    {!falda && [-0.14, 0.14].map((x) => <Caja key={x} pos={[x, 0.22, 0]} dim={[0.17, 0.5, 0.2]} color={color} />)}
    <mesh position={[0, 1.78, 0]}><sphereGeometry args={[0.24, 20, 20]} /><meshStandardMaterial color={color} roughness={0.9} /></mesh>
    {sombrero && <>
      <mesh position={[0, 1.98, 0]}><cylinderGeometry args={[0.4, 0.4, 0.05, 24]} /><meshStandardMaterial color={color} /></mesh>
      <mesh position={[0, 2.1, 0]}><cylinderGeometry args={[0.21, 0.23, 0.24, 24]} /><meshStandardMaterial color={color} /></mesh>
    </>}
  </group>
);

const Maleta: React.FC<{ pos: V }> = ({ pos }) => (
  <group position={pos}>
    <Caja pos={[0, 0, 0]} dim={[0.6, 0.42, 0.22]} color="#8a5a2b" brilla={0.15} />
    <Caja pos={[0, 0.27, 0]} dim={[0.24, 0.1, 0.06]} color="#3a2410" />
  </group>
);

export const Casa: React.FC<{ luz?: number; quemada?: boolean }> = ({ luz = 1, quemada }) => {
  const pared = quemada ? "#1a1210" : "#6b3b33";
  return (
    <group>
      <Caja pos={[0, 1.1, 0]} dim={[4, 2.2, 2.4]} color={pared} brilla={0.08} />
      {[-1, 1].map((l) => <Caja key={l} pos={[l * 1.05, 2.72, 0]} dim={[2.5, 0.16, 2.7]} color="#241a22" rot={[0, 0, -l * 0.55]} />)}
      <Caja pos={[0, 2.5, 0]} dim={[1.8, 0.7, 2.3]} color={pared} brilla={0.08} />
      <Caja pos={[1.2, 3.3, 0]} dim={[0.4, 1, 0.4]} color="#3a2620" />
      {[-1.3, 1.3].map((x) => <Caja key={x} pos={[x, 1.2, 1.22]} dim={[0.65, 0.75, 0.05]} color="#ffb545" brilla={luz} />)}
      <Caja pos={[0, 0.72, 1.22]} dim={[0.75, 1.45, 0.05]} color="#1c0f0a" />
    </group>
  );
};

export const Cerca: React.FC<{ z: number; x0?: number; x1?: number }> = ({ z, x0 = -7, x1 = 7 }) => (
  <group>
    {Array.from({ length: Math.round((x1 - x0) / 0.8) + 1 }, (_, i) => <Caja key={i} pos={[x0 + i * 0.8, 0.4, z]} dim={[0.1, 0.8, 0.1]} color="#5a4532" />)}
    {[0.35, 0.65].map((y) => <Caja key={y} pos={[(x0 + x1) / 2, y, z]} dim={[x1 - x0, 0.07, 0.06]} color="#5a4532" />)}
  </group>
);

export const Fondo: React.FC<{ rojo?: boolean }> = ({ rojo }) => (<>
  <Cielo arriba="#02030a" abajo={rojo ? "#3a1004" : "#16223f"} />
  <Puntos n={350} caja={60} tam={0.16} color="#cfe0ff" semilla="estrellas" pos={[0, 22, -30]} />
  <mesh rotation={[-Math.PI / 2, 0, 0]}><planeGeometry args={[120, 120]} /><meshStandardMaterial color="#171a22" roughness={1} /></mesh>
</>);

export const Luces: React.FC<{ fuerte?: number }> = ({ fuerte = 1 }) => (<>
  <ambientLight intensity={0.55 * fuerte} />
  <directionalLight position={[4, 8, 9]} intensity={1.5 * fuerte} color="#b9ccff" />
</>);

const Fuego: React.FC = () => {
  const f = useCurrentFrame();
  return (
    <group>
      {Array.from({ length: 70 }, (_, i) => {
        const vida = ((f + i * 7) % 34) / 34, x = (random("fx" + i) - 0.5) * 4;
        return <Brillo key={i} pos={[x * (1 - vida * 0.4), 0.8 + vida * (2.5 + 2.5 * random("fy" + i)), 1.4 - random("fz" + i)]}
          tam={1.5 * (1 - vida) + 0.3} color={i % 3 ? "#ff5a14" : "#ffc23a"} fuerza={0.75 * (1 - vida)} />;
      })}
      <pointLight position={[0, 2, 3]} intensity={40 + 14 * random("p" + Math.floor(f / 3))} color="#ff6a20" />
    </group>
  );
};

// La viuda: silueta con ojos rojos.
export const Viuda: React.FC<{ pos: V; e?: number; ojos?: number }> = ({ pos, e = 1, ojos = 1 }) => (
  <group position={pos} scale={e}>
    <Persona pos={[0, 0, 0]} falda color="#030305" />
    {ojos > 0.05 && [-0.09, 0.09].map((x) => (<group key={x}>
      <mesh position={[x, 1.8, 0.235]} scale={[1, 0.55 * ojos, 1]}><sphereGeometry args={[0.045, 12, 12]} /><meshBasicMaterial color="#ff2a1a" /></mesh>
      <Brillo pos={[x, 1.8, 0.3]} tam={0.34} color="#ff1500" fuerza={0.8 * ojos} />
    </group>))}
  </group>
);

export const Tumba: React.FC<{ pos: V; rot?: number }> = ({ pos, rot = 0 }) => (
  <group position={pos} rotation={[0, 0, rot]}>
    <Caja pos={[0, 0.7, 0]} dim={[1.2, 1.4, 0.3]} color="#4a4e5e" />
    <mesh position={[0, 1.4, 0]} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.6, 0.6, 0.3, 24]} /><meshStandardMaterial color="#4a4e5e" roughness={0.75} /></mesh>
    <Caja pos={[0, 1.15, 0.17]} dim={[0.12, 0.6, 0.02]} color="#1b1d26" />
    <Caja pos={[0, 1.27, 0.17]} dim={[0.4, 0.12, 0.02]} color="#1b1d26" />
  </group>
);

const Escena: React.FC<PropsToma> = ({ toma, k, t }) => {
  const e = suave(k);
  if (toma === "carta") return (<>
    <Camara pos={[0, 0.2, 13 - 2.5 * e]} mira={[0, -0.2, 0]} />
    <Cielo arriba="#05040a" abajo="#1d120a" />
    <Luces />
    <Papel pos={[0, -0.15, 0]} rot={[0, Math.sin(t * 0.8) * 0.12, -0.04]} titulo="La Porte" lineas={CARTA} fondo="#efe2c2" e={0.85 + 0.15 * suave(t * 2)} />
    <Viuda pos={[2.1, -3.4, -1.2]} e={2.7} ojos={suave((k - 0.35) * 3)} />
    <Monedas pos={[0, -2.2, 1]} n={4 + Math.floor(14 * suave(k * 1.4))} />
    <Puntos n={60} caja={9} tam={0.08} color="#ffcf7a" semilla="polvo" />
  </>);
  if (toma === "granja") return (<>
    <Camara pos={[3 - 3 * e, 3.2 - 1.2 * e, 14 - 6 * e]} mira={[0, 1.4, 0]} />
    <Fondo rojo /><Luces fuerte={0.75} />
    <Casa />
    <Cerca z={3.4} />
    <Viuda pos={[0, 0, 2.2]} e={1.15} ojos={suave((k - 0.55) * 3)} />
    <Brillo pos={[-7, 9, -12]} tam={6} color="#dfe8ff" />
  </>);
  if (toma === "maridos") return (<>
    <Camara pos={[0, 2.6, 12 - 2 * e]} mira={[0, 1.2, 0]} />
    <Fondo rojo /><Luces fuerte={0.7} />
    <Viuda pos={[0, 0, -1.2]} e={1.7} ojos={suave((k - 0.6) * 4)} />
    <Tumba pos={[-1.5, 0, 1]} rot={0.04} />
    <group visible={k > 0.2}><Tumba pos={[1.5, 0, 1]} rot={-0.05} /></group>
    <Monedas pos={[0, 0.1, 3]} n={Math.floor(16 * suave((k - 0.45) * 2.2))} />
  </>);
  if (toma === "anuncio") {
    const llega = (i: number) => suave((k - 0.3 - i * 0.16) / 0.35);
    return (<>
      <Camara pos={[0, 2.2, 13 - e]} mira={[0, 1, 0]} />
      <Fondo /><Luces fuerte={1.3} />
      <Papel pos={[0, 1.55 + 0.4 * e, -1]} rot={[0, Math.sin(t * 0.7) * 0.15, 0.03]} titulo="AVISOS" lineas={AVISO} fondo="#ded3bb" e={0.8} />
      {[0, 1, 2].map((i) => {
        const x = -5.5 + llega(i) * (5.6 - i * 1.6);
        return (<group key={i}>
          <Persona pos={[x, 0, 2 + i * 0.2]} e={0.85} sombrero color="#2b3150" />
          <Maleta pos={[x + 0.45, 0.65, 2.3 + i * 0.2]} />
        </group>);
      })}
      <Monedas pos={[1.6, 0.1, 3.4]} n={Math.floor(12 * suave((k - 0.45) * 2))} />
    </>);
  }
  if (toma === "puerta") {
    const entra = suave(k * 1.3);
    return (<>
      <Camara pos={[0, 1.7, 9 - 2 * e]} mira={[0, 1.5, 0]} />
      <Fondo /><Luces fuerte={0.6} />
      <Caja pos={[-2.6, 2, 0]} dim={[3.6, 4, 0.3]} color="#4a2c28" />
      <Caja pos={[2.6, 2, 0]} dim={[3.6, 4, 0.3]} color="#4a2c28" />
      <Caja pos={[0, 3.6, 0]} dim={[1.6, 0.8, 0.3]} color="#4a2c28" />
      <Caja pos={[0, 1.6, -0.9]} dim={[1.7, 3.2, 0.1]} color="#ffae45" brilla={1 - 0.9 * suave((k - 0.75) * 4)} />
      <Persona pos={[0, 0, 3 - 3.6 * entra]} sombrero />
      <group visible={k > 0.45}><Viuda pos={[0.35, 0, -0.7]} e={1.35} /></group>
      <group position={[-0.8, 1.6, 0.15]} rotation={[0, -1.9 * (1 - suave((k - 0.65) * 3.3)), 0]}>
        <Caja pos={[0.8, 0, 0]} dim={[1.6, 3.2, 0.12]} color="#2c160e" />
      </group>
    </>);
  }
  if (toma === "hermano") return (<>
    <Camara pos={[0, 1.5 - 0.5 * e, 12 - 2 * e]} mira={[0, 0.4, 0]} />
    <Cielo arriba="#04050c" abajo="#141a2c" />
    <Luces fuerte={0.8} />
    {[0, 1, 2, 3].map((i) => (
      <Papel key={i} pos={[(i - 1.5) * 0.8 * suave(k * 1.6), 0.4 - 0.35 * Math.abs(i - 1.5), i * 0.12]}
        rot={[0, 0, (1.5 - i) * 0.17]} titulo="Querido Andrew" lineas={i === 3 ? CARTA : []} fondo="#e9dab6" e={0.68} />
    ))}
    <pointLight position={[2, 2, 3]} intensity={12} color="#ffb060" />
    <Puntos n={50} caja={9} tam={0.08} color="#ffcf7a" semilla="polvo2" />
  </>);
  if (toma === "incendio") return (<>
    <Camara pos={[-3 + 3 * e, 3, 13 - e]} mira={[0, 2, 0]} />
    <Fondo rojo /><Luces fuerte={0.45} />
    <Viuda pos={[2.1, 0, 4.2]} e={1.1} ojos={suave((k - 0.3) * 3)} />
    <Casa luz={1} quemada={k > 0.5} />
    <Fuego />
    <Cerca z={3.4} />
    <Puntos n={80} caja={8} tam={0.1} color="#ffb040" semilla="chispas" pos={[0, 4 + (t % 3), 0]} />
  </>);
  if (toma === "corral") {
    const pala = Math.sin(t * 3.2);
    return (<>
      <Camara pos={[2.5 - 2.5 * e, 4, 11 - 1.5 * e]} mira={[0, 0.5, 0]} />
      <pointLight position={[-1, 3, 4]} intensity={22} color="#9fb4ff" />
      <Fondo /><Luces />
      <Cerca z={-1.5} x0={-5} x1={5} />
      {[-0.9, 0.5, 1.7].map((x, i) => (
        <mesh key={x} position={[x, 0, 1.4 - 0.5 * i]} scale={[1, 0.35, 0.65]} visible={k > i * 0.25}>
          <sphereGeometry args={[0.85, 24, 16]} /><meshStandardMaterial color="#4b3524" roughness={1} />
        </mesh>
      ))}
      <Persona pos={[-1.5, 0, 1.8]} sombrero color="#232a45" />
      <group position={[-0.8, 1, 2.1]} rotation={[0, 0, 0.55 + pala * 0.25]}>
        <Caja pos={[0, 0, 0]} dim={[0.09, 1.7, 0.09]} color="#8a6a42" />
        <Caja pos={[0, -0.95, 0]} dim={[0.42, 0.45, 0.06]} color="#9aa0ac" />
      </group>
      <Brillo pos={[1.8, 1, 2]} tam={3} color="#ffa63a" fuerza={0.8} />
      <Caja pos={[1.8, 0.75, 2]} dim={[0.3, 0.45, 0.3]} color="#ffc061" brilla={1} />
      <pointLight position={[1.8, 1.4, 2.4]} intensity={18} color="#ffa63a" />
    </>);
  }
  if (toma === "cenizas") return (<>
    <Camara pos={[0, 3.4, 11.5 - 2 * e]} mira={[0, 1.6, 0]} />
    <Fondo rojo={k < 0.3} /><Luces fuerte={0.7} />
    {Array.from({ length: 26 }, (_, i) => (
      <Caja key={i} pos={[(random("cx" + i) - 0.5) * 6, 0.15 + random("cy" + i) * 0.3, (random("cz" + i) - 0.5) * 2.5]}
        dim={[0.2 + random("cw" + i) * 1.6, 0.14, 0.18]} color="#241c1a" rot={[0, random("cr" + i) * 3, random("cs" + i) - 0.5]} />
    ))}
    {Array.from({ length: 14 }, (_, i) => {
      const v = (t * 0.18 + i / 14) % 1;
      return <Brillo key={i} pos={[Math.sin(i * 2.3) * 1.6, v * 4.5, -0.5]} tam={1.5 + v * 2.5} color="#7a8296" fuerza={0.3 * (1 - v)} />;
    })}
    <group position={[0, 0.3, 0]}>
      <Viuda pos={[0, 0, -0.5]} e={1.5} ojos={suave((k - 0.8) * 6)} />
      <Brillo pos={[0, 2.2, -1.4]} tam={5} color="#6f8cff" fuerza={0.55 * suave((k - 0.3) * 2)} />
    </group>
  </>);
  // final: una silueta se aleja hacia las luces de la ciudad
  return (<>
    <Camara pos={[0, 2.8, 12 - e]} mira={[0, 1.6, 0]} />
    <Fondo /><Luces fuerte={0.8} />
    {Array.from({ length: 16 }, (_, i) => {
      const h = 1 + 4 * random("h" + i), x = (i - 7.5) * 1.1;
      return (<group key={i} position={[x, h / 2, -14]}>
        <Caja pos={[0, 0, 0]} dim={[0.9, h, 0.8]} color="#1b2138" />
        <Caja pos={[0.15, h * 0.2, 0.42]} dim={[0.18, 0.22, 0.02]} color="#ffd27a" brilla={1} />
        <Caja pos={[-0.2, -h * 0.15, 0.42]} dim={[0.18, 0.22, 0.02]} color="#ffd27a" brilla={1} />
      </group>);
    })}
    <Caja pos={[0, 0.02, -4]} dim={[2.2, 0.02, 20]} color="#2d3040" />
    <Viuda pos={[0.2, 0, 4 - 5 * suave(k * 1.6)]} e={1.2} ojos={suave((k - 0.65) * 5)} />
    <Maleta pos={[0.85, 0.7, 4 - 5 * suave(k * 1.6)]} />
    <Brillo pos={[0, 2, -13]} tam={14} color="#ffb45a" fuerza={0.35} />
  </>);
};

const Contador: React.FC<PropsToma> = ({ toma, t }) => {
  if (toma === "carta") return <Cifra n="Secreto" d="así los atrapaba" t={t} color={ORO} />;
  if (toma === "maridos") return <Cifra n="2" d="maridos muertos" t={t} color={ORO} />;
  if (toma === "granja") return <Cifra n="Belle" d="Gunness · Indiana, EE. UU." t={t} />;
  if (toma === "anuncio") return <Cifra n="$2.000" d="llevó uno de ellos" t={t} color={ORO} />;
  if (toma === "incendio") return <Cifra n="1908" d="la granja en llamas" t={t} />;
  if (toma === "corral") return <Cifra n="11" d="personas, al menos" t={t} color={ORO} />;
  if (toma === "final") return <Cifra n="¿Viva?" d="nunca se supo" t={t} color={ORO} />;
  return null;
};

export const belleGunness: Historia3D = { Escena, Contador, fuentes: "A&E, HistoryNet, Wikipedia" };
