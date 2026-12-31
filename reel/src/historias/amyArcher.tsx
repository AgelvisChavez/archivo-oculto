import React from "react";
import { Brillo, Camara, Cielo, Cifra, Historia3D, ORO, PropsToma, Puntos, suave } from "../kit3d";
import { Caja, Casa, Cerca, Fondo, Luces, Monedas, Papel, Persona, Tumba, Viuda } from "./belleGunness";

// Historia: Amy Archer-Gilligan y su casa de ancianos en Windsor, Connecticut (1907-1916).
type V = [number, number, number];
const CONTRATO = ["Cuidado de por vida:", "1.000 dólares,", "pago por adelantado."];
const TESTAMENTO = ["Todo mi dinero", "es para mi esposa,", "Amy."];
const CARTA = ["Necesito", "más dinero.", "Amy"];
const NOTICIA = ["¿Una fábrica", "de muerte?"];

const Anciano: React.FC<{ pos: V; e?: number }> = ({ pos, e = 1 }) => (
  <group position={pos} scale={e}>
    <group rotation={[0, 0, -0.1]}><Persona pos={[0, 0, 0]} e={0.85} sombrero color="#31385a" /></group>
    <Caja pos={[0.55, 0.55, 0]} dim={[0.07, 1.1, 0.07]} color="#8a6a42" />
  </group>
);

const Cama: React.FC<{ pos: V }> = ({ pos }) => (
  <group position={pos}>
    <Caja pos={[0, 0.45, 0]} dim={[1.4, 0.3, 2.4]} color="#c9c6bd" />
    <Caja pos={[0, 0.66, -0.85]} dim={[1, 0.18, 0.5]} color="#f0ede4" />
    <Caja pos={[0, 0.8, -1.25]} dim={[1.5, 1.5, 0.14]} color="#3c2a20" />
    <Caja pos={[0, 0.55, 1.22]} dim={[1.5, 1, 0.14]} color="#3c2a20" />
  </group>
);

const Frasco: React.FC<{ pos: V; t: number }> = ({ pos, t }) => (
  <group position={pos} rotation={[0, Math.sin(t) * 0.25, 0]}>
    <mesh position={[0, 0.8, 0]}><cylinderGeometry args={[0.7, 0.7, 1.6, 32]} />
      <meshStandardMaterial color="#2f8f5a" emissive="#1d7a3c" emissiveIntensity={0.6} transparent opacity={0.85} /></mesh>
    <mesh position={[0, 1.78, 0]}><cylinderGeometry args={[0.3, 0.45, 0.4, 24]} /><meshStandardMaterial color="#2f8f5a" /></mesh>
    <mesh position={[0, 2.1, 0]}><cylinderGeometry args={[0.34, 0.34, 0.28, 24]} /><meshStandardMaterial color="#7a5a36" /></mesh>
    <Caja pos={[0, 0.8, 0.7]} dim={[0.95, 0.75, 0.03]} color="#efe6c8" />
    <Caja pos={[0, 0.8, 0.73]} dim={[0.55, 0.09, 0.01]} color="#201810" rot={[0, 0, 0.7]} />
    <Caja pos={[0, 0.8, 0.73]} dim={[0.55, 0.09, 0.01]} color="#201810" rot={[0, 0, -0.7]} />
    <Brillo pos={[0, 0.9, 0]} tam={4.5} color="#3cff7a" fuerza={0.45} />
  </group>
);

const Interior: React.FC = () => (<>
  <Cielo arriba="#05030a" abajo="#2a0d0a" />
  <mesh rotation={[-Math.PI / 2, 0, 0]}><planeGeometry args={[60, 60]} /><meshStandardMaterial color="#1b1214" roughness={1} /></mesh>
</>);

const Escena: React.FC<PropsToma> = ({ toma, k, t }) => {
  const e = suave(k);
  if (toma === "trato") return (<>
    <Camara pos={[0, 0.2, 13 - 2.5 * e]} mira={[0, -0.2, 0]} />
    <Cielo arriba="#05040a" abajo="#2a0d0a" />
    <Luces />
    <Papel pos={[0, -0.15, 0]} rot={[0, Math.sin(t * 0.8) * 0.12, 0.03]} titulo="CONTRATO" lineas={CONTRATO} fondo="#efe2c2" e={0.85 + 0.15 * suave(t * 2)} />
    <Viuda pos={[2.1, -3.4, -1.2]} e={2.7} ojos={suave((k - 0.55) * 3.5)} />
    <Monedas pos={[0, -2.2, 1]} n={4 + Math.floor(14 * suave(k * 1.4))} />
  </>);
  if (toma === "angel") return (<>
    <Camara pos={[3 - 3 * e, 3, 14 - 4 * e]} mira={[0, 1.4, 0]} />
    <Fondo /><Luces />
    <Casa />
    <Cerca z={3.4} />
    <Viuda pos={[0, 0, 2.4]} e={1.15} ojos={0} />
    <mesh position={[0, 2.75, 2.4]} rotation={[Math.PI / 2.4, 0, 0]}><torusGeometry args={[0.34, 0.035, 10, 40]} /><meshBasicMaterial color="#ffe08a" /></mesh>
    <Brillo pos={[0, 2.75, 2.4]} tam={1.6} color="#ffd54a" fuerza={0.6} />
  </>);
  if (toma === "ahorros") return (<>
    <Camara pos={[0, 2.4, 12 - 2 * e]} mira={[0, 1, 0]} />
    <Fondo /><Luces fuerte={1.2} />
    <Viuda pos={[2.1, 0, 0]} e={1.25} ojos={suave((k - 0.6) * 4)} />
    {[0, 1, 2].map((i) => <Anciano key={i} pos={[-4 + suave(k * 1.3 - i * 0.12) * (3.6 - i * 1.3), 0, 1.5 + i * 0.3]} />)}
    <Monedas pos={[1.3, 0.1, 3]} n={Math.floor(16 * suave((k - 0.3) * 1.6))} />
  </>);
  if (toma === "cama") {
    const libre = k > 0.42;
    return (<>
      <Camara pos={[0, 4.2, 11 - 1.5 * e]} mira={[0, 0.8, 0]} />
      <Interior /><Luces fuerte={libre ? 0.6 : 1} />
      {[-1.9, 0, 1.9].map((x) => <Cama key={x} pos={[x, 0, 0]} />)}
      <group visible={!libre}><Caja pos={[0, 0.78, 0.2]} dim={[1, 0.35, 1.7]} color="#6d7599" /><mesh position={[0, 0.95, -0.75]}><sphereGeometry args={[0.28, 20, 20]} /><meshStandardMaterial color="#8a8fa8" /></mesh></group>
      <Brillo pos={[-1.5, 2.4, -2.4]} tam={4.5} color="#ff3a1a" fuerza={libre ? 0.55 : 0.2} />
      <Viuda pos={[-1.5, 0, -1.8]} e={1.6} ojos={libre ? suave((k - 0.45) * 5) : 0} />
      <group visible={k > 0.7}><Anciano pos={[3.3 - 2 * suave((k - 0.7) * 3), 0, 1.6]} e={1.1} /></group>
      <pointLight position={[0, 3, 2]} intensity={14} color="#ffb060" />
    </>);
  }
  if (toma === "boda") return (<>
    <Camara pos={[0, 2.2, 11 - 2.5 * e]} mira={[0, 1.4, 0]} />
    <Fondo rojo /><Luces fuerte={0.85} />
    <Viuda pos={[-0.9, 0, 0]} e={1.4} ojos={suave((k - 0.55) * 4)} />
    <Persona pos={[0.9, 0, 0]} e={1.35} sombrero color="#3a4470" />
    <Brillo pos={[0, 3.6, -2]} tam={7} color="#ff5a30" fuerza={0.45} />
    <mesh position={[0, 0.9, 2]} rotation={[0.3, t, 0]}><torusGeometry args={[0.35, 0.07, 12, 40]} /><meshStandardMaterial color="#ffc93c" metalness={0.8} roughness={0.25} emissive="#7a5200" /></mesh>
  </>);
  if (toma === "testamento") return (<>
    <Camara pos={[0, 0.6, 12 - 2 * e]} mira={[0, 0.2, 0]} />
    <Cielo arriba="#05040a" abajo="#2a0d0a" />
    <Luces fuerte={0.9} />
    <Tumba pos={[-2.4, -3.2, -2]} rot={0.06} />
    <Papel pos={[0.3, 0.4, 0]} rot={[0, Math.sin(t * 0.7) * 0.12, -0.04]} titulo="TESTAMENTO" lineas={TESTAMENTO} fondo="#e9dab6" e={0.9} />
    <Viuda pos={[2.2, -3.4, -1.2]} e={2.7} ojos={suave((k - 0.5) * 4)} />
  </>);
  if (toma === "huesped") {
    const cae = suave((k - 0.55) * 3);
    return (<>
      <Camara pos={[2 - 2 * e, 2.4, 11 - e]} mira={[0, 1, 0]} />
      <Fondo rojo={k > 0.6} /><Luces fuerte={1 - 0.45 * cae} />
      <Cerca z={-1.5} />
      <group position={[0, 0.3 * cae, 0]} rotation={[0, 0, cae * 1.45]}><Persona pos={[0, 0, 0]} e={1.3} sombrero color="#4a5480" /></group>
      <Viuda pos={[2.3, 0, -1]} e={1.3} ojos={cae} />
    </>);
  }
  if (toma === "cartas") return (<>
    <Camara pos={[0, 0.8, 12 - 2 * e]} mira={[0, 0.2, 0]} />
    <Cielo arriba="#04050c" abajo="#141a2c" />
    <Luces fuerte={0.85} />
    {k < 0.62 ? [0, 1, 2].map((i) => (
      <Papel key={i} pos={[(i - 1) * 0.9 * suave(k * 2), 0.3, i * 0.12]} rot={[0, 0, (1 - i) * 0.17]} titulo="Franklin:" lineas={CARTA} fondo="#e9dab6" e={0.75} />
    )) : <Papel pos={[0, 0.4, 0.5]} rot={[0, 0, (1 - suave((k - 0.62) * 4)) * 3]} titulo="EL DIARIO" lineas={NOTICIA} fondo="#d9d5c8" e={0.95} />}
    <pointLight position={[2, 2, 3]} intensity={10} color="#ffb060" />
  </>);
  if (toma === "veneno") return (<>
    <Camara pos={[1.5 - 1.5 * e, 2.6, 11 - 2 * e]} mira={[0, 1.3, 0]} />
    <Interior /><Luces fuerte={0.5} />
    <Tumba pos={[-2.2, 0, -1.5]} rot={0.05} /><Tumba pos={[2.2, 0, -1.5]} rot={-0.06} />
    <Frasco pos={[0, 0, 1.5]} t={t} />
    <Puntos n={60} caja={7} tam={0.09} color="#7dffa0" semilla="gas" pos={[0, 2.5, 0]} />
  </>);
  // final: la villana y las tumbas
  return (<>
    <Camara pos={[0, 3, 13 - 3.5 * e]} mira={[0, 1.6, 0]} />
    <Fondo rojo /><Luces fuerte={0.7} />
    {Array.from({ length: 24 }, (_, i) => (
      <group key={i} visible={k > i * 0.02} position={[(i % 6 - 2.5) * 1.5, 0, -2 - Math.floor(i / 6) * 2.2]}><Tumba pos={[0, 0, 0]} rot={Math.sin(i * 7) * 0.08} /></group>
    ))}
    <Viuda pos={[0, 0, 2]} e={1.45} ojos={suave(k * 3)} />
  </>);
};

const Contador: React.FC<PropsToma> = ({ toma, t }) => {
  if (toma === "trato") return <Cifra n="$1.000" d="y te cuidaba de por vida" t={t} color={ORO} />;
  if (toma === "angel") return <Cifra n="Amy" d="Archer · Connecticut, EE. UU." t={t} />;
  if (toma === "boda") return <Cifra n="1913" d="se casa con un viudo" t={t} />;
  if (toma === "testamento") return <Cifra n="3" u="meses" d="duró su marido" t={t} color={ORO} />;
  if (toma === "veneno") return <Cifra n="5" d="tumbas abiertas" t={t} color={ORO} />;
  if (toma === "final") return <Cifra n="Decenas" d="murieron en su casa" t={t} color={ORO} />;
  return null;
};

export const amyArcher: Historia3D = { Escena, Contador, fuentes: "History.com, Wikipedia" };
