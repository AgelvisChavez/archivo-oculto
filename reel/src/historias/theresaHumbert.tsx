import React from "react";
import { random } from "remotion";
import { Brillo, Camara, Cielo, Cifra, Historia3D, ORO, PropsToma, Puntos, suave } from "../kit3d";
import { Caja, Fondo, Luces, Monedas, Papel, Persona, Viuda } from "./belleGunness";

// Historia: Thérèse Humbert y la herencia Crawford (Francia, 1881-1902).
type V = [number, number, number];

// Caja fuerte sellada con lacre; "abre" va de 0 (cerrada) a 1 (puerta abierta).
const CajaFuerte: React.FC<{ pos?: V; e?: number; abre?: number; sello?: boolean }> = ({ pos = [0, 0, 0], e = 1, abre = 0, sello = true }) => (
  <group position={pos} scale={e}>
    <Caja pos={[0, 0, -0.75]} dim={[2.8, 3.4, 0.15]} color="#14161d" />
    {[-1.4, 1.4].map((x) => <Caja key={x} pos={[x, 0, 0]} dim={[0.22, 3.4, 1.6]} color="#3b4254" />)}
    {[-1.7, 1.7].map((y) => <Caja key={y} pos={[0, y, 0]} dim={[3.02, 0.22, 1.6]} color="#3b4254" />)}
    <group position={[-1.3, 0, 0.85]} rotation={[0, -2 * abre, 0]}>
      <group position={[1.3, 0, 0]}>
        <Caja pos={[0, 0, 0]} dim={[2.6, 3.2, 0.2]} color="#515a70" />
        <mesh position={[0, 0.35, 0.17]} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.46, 0.46, 0.14, 32]} /><meshStandardMaterial color="#c9a04a" metalness={0.7} roughness={0.3} /></mesh>
        <Caja pos={[0, 0.35, 0.27]} dim={[0.08, 0.7, 0.05]} color="#1b1d26" />
        <Caja pos={[0.75, -0.25, 0.18]} dim={[0.18, 0.8, 0.14]} color="#c9a04a" brilla={0.25} />
        {sello && <group position={[0, -0.9, 0.14]}>
          <Caja pos={[-0.18, -0.25, 0]} dim={[0.18, 0.7, 0.02]} color="#8f1010" rot={[0, 0, -0.35]} brilla={0.3} />
          <Caja pos={[0.18, -0.25, 0]} dim={[0.18, 0.7, 0.02]} color="#8f1010" rot={[0, 0, 0.35]} brilla={0.3} />
          <mesh position={[0, 0, 0.05]} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.3, 0.3, 0.09, 20]} /><meshStandardMaterial color="#c0181a" emissive="#5a0000" roughness={0.4} /></mesh>
        </group>}
      </group>
    </group>
  </group>
);

export const Billetes: React.FC<{ n: number; t: number; ancho?: number }> = ({ n, t, ancho = 8 }) => (
  <group>
    {Array.from({ length: n }, (_, i) => {
      const v = (t * (0.18 + 0.1 * random("bv" + i)) + random("by" + i)) % 1;
      return <Caja key={i} pos={[(random("bx" + i) - 0.5) * ancho, 6 - 7 * v, (random("bz" + i) - 0.5) * 3 + 0.5]}
        dim={[0.7, 0.34, 0.02]} color="#6fbf86" brilla={0.35} rot={[t + i, t * 0.6 + i * 2, i]} />;
    })}
  </group>
);

export const Sala: React.FC<{ calida?: boolean }> = ({ calida }) => (<>
  <Cielo arriba="#040308" abajo={calida ? "#2a1508" : "#2a0608"} />
  <Luces fuerte={0.85} />
  <mesh rotation={[-Math.PI / 2, 0, 0]}><planeGeometry args={[120, 120]} /><meshStandardMaterial color="#191218" roughness={1} /></mesh>
  <Puntos n={60} caja={10} tam={0.08} color="#ffcf7a" semilla="polvoH" pos={[0, 2, 0]} />
</>);

const Escena: React.FC<PropsToma> = ({ toma, k, t }) => {
  const e = suave(k);
  if (toma === "caja") return (<>
    <Camara pos={[1.5 - 1.5 * e, 2.6, 11.5 - 3 * e]} mira={[0, 1.8, 0]} />
    <Sala />
    <Viuda pos={[0.45, 0, -1.5]} e={2.2} ojos={0.6 + 0.4 * suave(k * 5)} />
    <CajaFuerte pos={[-0.15, 1.38, 0]} e={0.76} />
    <Brillo pos={[0, 2, -2]} tam={8} color="#ff2a10" fuerza={0.4} />
    <pointLight position={[-2, 3, 4]} intensity={24} color="#ffb060" />
  </>);
  if (toma === "tren") {
    const avanza = (t * 3) % 3;
    return (<>
      <Camara pos={[-2 + 3 * e, 2.6, 12 - 2 * e]} mira={[0, 1.5, 0]} />
      <Fondo rojo /><Luces fuerte={0.8} />
      {[-4.4, 0, 4.4].map((x, i) => (
        <group key={x} position={[x, 0, -0.5]}>
          <Caja pos={[0, 1.6, 0]} dim={[4.1, 2.3, 1.4]} color={i === 1 ? "#5a2a2a" : "#2b3150"} brilla={0.1} />
          <Caja pos={[0, 2.85, 0]} dim={[4.2, 0.2, 1.6]} color="#15131c" />
          {[-1.3, 0, 1.3].map((w) => <Caja key={w} pos={[w, 1.9, 0.72]} dim={[0.9, 0.9, 0.04]} color="#ffc060" brilla={0.9} />)}
          {[-1.4, 1.4].map((w) => (
            <mesh key={w} position={[w, 0.42, 0.6]} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.4, 0.4, 0.2, 20]} /><meshStandardMaterial color="#0b0b10" /></mesh>
          ))}
        </group>
      ))}
      {Array.from({ length: 14 }, (_, i) => <Caja key={i} pos={[-14 + i * 2 - avanza * 0.66, 0.05, 1.8]} dim={[0.3, 0.06, 1.6]} color="#5a4532" />)}
      <Persona pos={[0, 1.3, 0.35]} e={0.55} sombrero />
      <Viuda pos={[1.3, 1.25, 0.35]} e={0.6} ojos={suave((k - 0.55) * 3)} />
    </>);
  }
  if (toma === "herencia") return (<>
    <Camara pos={[0, 2.8, 10 - 1.5 * e]} mira={[0, 1.8, 0]} />
    <Sala calida />
    <CajaFuerte pos={[0, 1.81, 0]} e={1 + 0.06 * e} />
    <Brillo pos={[0, 2, -1]} tam={7 + Math.sin(t * 3)} color="#ffc93c" fuerza={0.6 * e} />
    {[-1.5, 1.7].map((x) => <Monedas key={x} pos={[x, 0.1, 1.5]} n={Math.floor(24 * suave(k * 1.5))} />)}
  </>);
  if (toma === "pleito") return (<>
    <Camara pos={[-1.5 + 1.5 * e, 3, 12 - 2 * e]} mira={[0, 1.6, 0]} />
    <Sala />
    <CajaFuerte pos={[0, 1.81, -0.5]} />
    {[-1.45, 1.45].map((x, i) => (
      <Persona key={x} pos={[x * (1 + 0.5 * (1 - suave(k * 2))), 0, 1.6]} e={1.1} sombrero color={i ? "#3f4a78" : "#4d3a66"} />
    ))}
    {[-1, 1].map((l) => <Caja key={l} pos={[0, 1.7, 1.4]} dim={[4.4 * suave((k - 0.45) * 2.5), 0.2, 0.08]} color="#c0181a" brilla={0.5} rot={[0, 0, l * 0.6]} />)}
  </>);
  if (toma === "prestamos") return (<>
    <Camara pos={[2 - 2 * e, 3.4, 12 - 2 * e]} mira={[0, 1.6, 0]} />
    <Sala calida />
    <Viuda pos={[0, 0, 0]} e={1.6} ojos={suave((k - 0.6) * 4)} />
    {[-1.8, 1.8, -2.5, 2.5].map((x, i) => (
      <group key={x} visible={k > i * 0.14}><Persona pos={[x, 0, 0.8 - (i > 1 ? 1.4 : 0)]} sombrero color="#2b3150" /></group>
    ))}
    <Billetes n={Math.floor(10 + 50 * e)} t={t} />
    <Monedas pos={[0, 0.1, 2.6]} n={Math.floor(28 * e)} />
  </>);
  if (toma === "hermanos") {
    const cae = suave((k - 0.4) * 3);
    return (<>
      <Camara pos={[0, 2.4, 10.5 - 2 * e]} mira={[0, 1.7, 0]} />
      <Sala />
      <Viuda pos={[0, 0, -0.8]} e={1.75} ojos={suave((k - 0.35) * 3)} />
      {[-1.45, 1.45].map((x) => (<group key={x}>
        <Persona pos={[x, 0, 0.8]} e={1.15} sombrero color="#4d3a66" />
        {/* antifaz que se cae: no eran quienes decían ser */}
        <group position={[x + Math.sign(x) * cae * 0.5, 2.05 - 0.75 * cae, 1.15]} rotation={[0, 0, Math.sign(x) * cae * 2]}>
          <Caja pos={[0, 0, 0]} dim={[0.6, 0.28, 0.06]} color="#e8e0d0" brilla={0.35} />
          {[-0.13, 0.13].map((o) => <Caja key={o} pos={[o, 0.02, 0.04]} dim={[0.13, 0.08, 0.02]} color="#0b0d14" />)}
        </group>
      </group>))}
      <Billetes n={36} t={t} ancho={7} />
    </>);
  }
  if (toma === "orden") return (<>
    <Camara pos={[0, 2.6, 11 - 2.5 * e]} mira={[0, 1.8, 0]} />
    <Sala />
    <CajaFuerte pos={[0, 1.81, -1.2]} sello={k < 0.75} abre={0.12 * suave((k - 0.8) * 5)} />
    <group visible={k < 0.72}>
      <Papel pos={[0, 2.5 + 2 * (1 - suave(k * 2.5)), 1]} rot={[0, Math.sin(t) * 0.1, -0.05]} titulo="TRIBUNAL" lineas={["Se ordena", "abrir la caja", "fuerte."]} fondo="#e9dab6" e={0.62} />
    </group>
    <pointLight position={[2, 3, 4]} intensity={22} color="#9fb4ff" />
  </>);
  if (toma === "abierta") return (<>
    <Camara pos={[1.2 - 1.2 * e, 2.6, 11 - 3.5 * e]} mira={[0, 1.7, 0]} />
    <Sala />
    <CajaFuerte pos={[0, 1.81, 0]} abre={suave(k * 3)} sello={false} />
    <group visible={k > 0.35}>
      <Caja pos={[-0.35, 0.47, 0.2]} dim={[0.9, 0.4, 0.5]} color="#a4452c" brilla={0.25} rot={[0, 0.4, 0]} />
    </group>
    <group visible={k > 0.55}>
      <mesh position={[0.65, 0.37, 0.5]} rotation={[0.5, 0, 0]}><cylinderGeometry args={[0.18, 0.18, 0.07, 24]} /><meshStandardMaterial color="#c9a04a" emissive="#5a4000" /></mesh>
    </group>
    <pointLight position={[0.5, 2.5, 3]} intensity={20} color="#ffd9a0" />
    <Puntos n={40} caja={3} tam={0.09} color="#b8b0a0" semilla="polvoCaja" pos={[0, 1.8, 0.5]} />
  </>);
  // final: barrotes y, detrás, la silueta que no confiesa
  return (<>
    <Camara pos={[0, 2.4, 10.5 - 2.5 * e]} mira={[0, 1.9, 0]} />
    <Sala />
    <Viuda pos={[0, 0, -0.8]} e={1.7} ojos={suave((k - 0.3) * 3)} />
    {Array.from({ length: 9 }, (_, i) => (
      <Caja key={i} pos={[(i - 4) * 0.85, 2.5 + 5 * (1 - suave((k - 0.1 - Math.abs(i - 4) * 0.02) * 4)), 1.2]} dim={[0.12, 5, 0.12]} color="#6a7086" />
    ))}
    <Brillo pos={[0, 2.6, -2.5]} tam={9} color="#ff2a10" fuerza={0.45 * e} />
    <Billetes n={Math.floor(30 * suave((k - 0.6) * 2.5))} t={t} />
  </>);
};

const Contador: React.FC<PropsToma> = ({ toma, t }) => {
  if (toma === "caja") return <Cifra n="SELLADA" d="y valía millones" t={t} color={ORO} />;
  if (toma === "tren") return <Cifra n="Thérèse" d="Humbert · Francia" t={t} />;
  if (toma === "herencia") return <Cifra n="100" u="millones" d="de francos" t={t} color={ORO} />;
  if (toma === "orden") return <Cifra n="1902" d="se acabó la espera" t={t} />;
  if (toma === "abierta") return <Cifra n="¿100 millones?" d="no estaban" t={t} color={ORO} />;
  if (toma === "final") return <Cifra n="5" d="años de condena" t={t} color={ORO} />;
  return null;
};

export const theresaHumbert: Historia3D = { Escena, Contador, fuentes: "Cambridge, Edwardian Promenade, Wikipedia" };
