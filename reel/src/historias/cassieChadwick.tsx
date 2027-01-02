import React from "react";
import { Brillo, Camara, Cifra, Historia3D, ORO, PropsToma, suave } from "../kit3d";
import { Caja, Fondo, Luces, Monedas, Papel, Persona, Viuda } from "./belleGunness";
import { Billetes, Sala } from "./theresaHumbert";

// Historia: Cassie Chadwick, la falsa hija de Andrew Carnegie (Ohio, 1897-1907).
type V = [number, number, number];

const Pagare: React.FC<{ pos: V; e?: number; rot?: V; sinFirma?: boolean }> = ({ pos, e = 1, rot, sinFirma }) => (
  <Papel pos={pos} e={e} rot={rot} fondo="#e9dab6" titulo="PAGARÉ" lineas={["$2.000.000", "Firmado:", sinFirma ? "¿ ?" : "A. Carnegie"]} />
);

const Columnas: React.FC<{ cae?: number }> = ({ cae = 0 }) => (
  <group position={[0, 0, -3]}>
    <Caja pos={[0, 0.2, 0]} dim={[8.4, 0.4, 2]} color="#6d6a78" />
    {[-3, -1, 1, 3].map((x, i) => (
      <group key={x} position={[x, 0.4, 0]} rotation={[0, 0, (i % 2 ? -1 : 1) * cae * (0.5 + 0.2 * i)]}>
        <mesh position={[0, 2, 0]}><cylinderGeometry args={[0.35, 0.42, 4, 14]} /><meshStandardMaterial color="#a9a4b4" roughness={0.7} /></mesh>
      </group>
    ))}
    <group position={[0, 4.65 - 2.6 * cae, 0]} rotation={[0, 0, -0.22 * cae]}>
      <Caja pos={[0, 0, 0]} dim={[8.4, 0.5, 2]} color="#8b8798" />
      <mesh position={[0, 0.9, 0]} rotation={[0, Math.PI / 4, 0]} scale={[1, 1, 0.3]}><coneGeometry args={[5.4, 1.4, 4]} /><meshStandardMaterial color="#7c788a" /></mesh>
    </group>
  </group>
);

const Mansion: React.FC = () => (
  <group position={[0, 0, -3.5]}>
    <Caja pos={[0, 2.2, 0]} dim={[7, 4.4, 2]} color="#262b44" />
    <mesh position={[0, 5.3, 0]} rotation={[0, Math.PI / 4, 0]} scale={[1, 1, 0.35]}><coneGeometry args={[5.2, 2, 4]} /><meshStandardMaterial color="#15131c" /></mesh>
    {[-2.5, -1.2, 1.2, 2.5].map((x) => [1.5, 3.2].map((y) => <Caja key={x + "-" + y} pos={[x, y, 1.02]} dim={[0.6, 0.85, 0.05]} color="#ffc060" brilla={0.9} />))}
    <Caja pos={[0, 0.9, 1.04]} dim={[1.1, 1.8, 0.08]} color="#4a2a18" />
  </group>
);

const Escena: React.FC<PropsToma> = ({ toma, k, t }) => {
  const e = suave(k);
  if (toma === "pagare") return (<>
    {/* el papel ya va cayendo en el primer fotograma */}
    <Camara pos={[0.8 - 0.8 * e, 2.6, 11 - 2.5 * e]} mira={[0, 1.9, 0]} />
    <Sala />
    <Viuda pos={[0, 0, -2]} e={2.2} ojos={0.5 + 0.5 * suave(k * 4)} />
    <Pagare pos={[0, 2.5 - suave(k * 2.5), 1]} e={0.68} rot={[0, Math.sin(t * 3) * 0.15, 0.25 * (1 - suave(k * 2))]} />
    <Brillo pos={[0, 2, -1]} tam={7} color="#ff2a10" fuerza={0.4} />
    <Billetes n={22} t={t} />
  </>);
  if (toma === "mansion") return (<>
    <Camara pos={[-3 + 3 * e, 3, 13 - 2.5 * e]} mira={[0, 2, 0]} />
    <Fondo /><Luces fuerte={0.8} />
    <Mansion />
    <group position={[-2, 0, 1.5]}>
      <Caja pos={[0, 1.1, 0]} dim={[1.8, 1.3, 1]} color="#14121a" />
      <Persona pos={[0, 1, 0.55]} e={0.45} sombrero />
      {[-0.7, 0.7].map((x) => <mesh key={x} position={[x, 0.5, 0.6]}><torusGeometry args={[0.45, 0.07, 8, 24]} /><meshStandardMaterial color="#c9a04a" /></mesh>)}
    </group>
    <Viuda pos={[-0.2 + 0.4 * e, 0, 1.4 - 3 * suave(k * 1.2)]} e={1.05} />
  </>);
  if (toma === "caida") {
    const cae = suave((k - 0.45) * 2.5);
    return (<>
      <Camara pos={[0, 2.6, 11 - 2.5 * e]} mira={[0, 1.5, 0]} />
      <Sala calida />
      <Persona pos={[-1.9, 0, -0.6]} e={1.2} color="#3f4a78" />
      <Viuda pos={[0.2 + 1.4 * e, 0, 0]} e={1.4} ojos={cae} />
      <group visible={k > 0.45}>
        <Pagare pos={[-0.2, 2 - 1.5 * cae, 1.6]} e={0.34} rot={[-0.6 * cae, 0, 0.5 * cae]} />
        <Brillo pos={[-0.2, 0.8, 1.6]} tam={2.6} color="#ffc93c" fuerza={0.5 * cae} />
      </group>
    </>);
  }
  if (toma === "firma") return (<>
    <Camara pos={[0.6 - 0.6 * e, 2.4, 9.5 - 2 * e]} mira={[0, 1.9, 0]} />
    <Sala calida />
    <Pagare pos={[0, 2, 0.5]} e={0.95} rot={[0, Math.sin(t) * 0.1, -0.04]} />
    <Brillo pos={[0, 2, -1]} tam={9} color="#ffc93c" fuerza={0.5} />
    {[-1.6, 1.6].map((x) => <Monedas key={x} pos={[x, 0.1, 2]} n={Math.floor(20 * e)} />)}
  </>);
  if (toma === "secreto") return (<>
    <Camara pos={[-1.2 + 1.2 * e, 2.6, 10.5 - 2 * e]} mira={[0, 1.7, 0]} />
    <Sala />
    <Viuda pos={[-1, 0, 0.4]} e={1.6} ojos={suave((k - 0.4) * 3)} />
    <Persona pos={[1.2, 0, 0.6]} e={1.35} sombrero color="#3f4a78" />
    {/* el secreto corre: van apareciendo oyentes detrás */}
    {[-2.8, 2.8, -1.6, 1.9, 0.3].map((x, i) => (
      <group key={x} visible={k > 0.5 + i * 0.09}><Persona pos={[x, 0, -2 - (i % 2)]} e={1.2} sombrero color="#4d3a66" /></group>
    ))}
    <Brillo pos={[0, 2, -3]} tam={9} color="#ff2a10" fuerza={0.35} />
  </>);
  if (toma === "bancos") return (<>
    <Camara pos={[2.5 - 2.5 * e, 4, 14 - 2.5 * e]} mira={[0, 2, 0]} />
    <Sala calida />
    <Columnas />
    {[0, 1, 2, 3, 4].map((i) => <Persona key={i} pos={[3.2 - i * 0.9 - 0.8 * e, 0, 0.3]} sombrero color={i % 2 ? "#2b3150" : "#3f4a78"} />)}
    <Viuda pos={[-1.9, 0, 1]} e={1.35} ojos={suave((k - 0.5) * 3)} />
    <Billetes n={Math.floor(10 + 50 * e)} t={t} />
  </>);
  if (toma === "cobro") return (<>
    <Camara pos={[-1 + e, 2.6, 11 - 2.5 * e]} mira={[0, 1.6, 0]} />
    <Sala />
    <Persona pos={[-1.5 + 0.5 * suave(k * 2), 0, 0.5]} e={1.5} sombrero color="#3f4a78" />
    <Viuda pos={[1.4, 0, -0.2]} e={1.55} ojos={suave((k - 0.5) * 3)} />
    <Monedas pos={[0, 0.1, 2]} n={Math.floor(30 * (1 - suave((k - 0.3) * 1.6)))} />
  </>);
  if (toma === "carnegie") return (<>
    <Camara pos={[0, 2.6, 11.5 - 2.5 * e]} mira={[0, 1.9, 0]} />
    <Fondo rojo={k > 0.55} /><Luces fuerte={0.85} />
    <Mansion />
    <group visible={k < 0.55}><Persona pos={[0, 0, 0.8]} e={1.7} sombrero color="#3b4254" /></group>
    <group visible={k >= 0.55}>
      <Pagare pos={[0, 2, 1.5]} e={0.65} sinFirma />
      {[-1, 1].map((l) => <Caja key={l} pos={[0, 2, 1.9]} dim={[4 * suave((k - 0.65) * 4), 0.22, 0.08]} color="#c0181a" brilla={0.6} rot={[0, 0, l * 0.7]} />)}
    </group>
  </>);
  // final: el banco se derrumba y bajan los barrotes
  return (<>
    <Camara pos={[0, 3, 13 - 3 * e]} mira={[0, 2, 0]} />
    <Sala />
    <Columnas cae={suave(k * 2.5)} />
    <Viuda pos={[0, 0, 0]} e={1.6} ojos={suave((k - 0.4) * 3)} />
    {Array.from({ length: 9 }, (_, i) => (
      <Caja key={i} pos={[(i - 4) * 0.8, 2.5 + 6 * (1 - suave((k - 0.35 - Math.abs(i - 4) * 0.02) * 4)), 1.6]} dim={[0.11, 5, 0.11]} color="#6a7086" />
    ))}
    <Brillo pos={[0, 2.6, -2]} tam={9} color="#ff2a10" fuerza={0.4 * e} />
  </>);
};

const Contador: React.FC<PropsToma> = ({ toma, t }) => {
  if (toma === "pagare") return <Cifra n="$2" u="millones" d="en un papel" t={t} color={ORO} />;
  if (toma === "mansion") return <Cifra n="Cassie" d="Chadwick · Ohio" t={t} />;
  if (toma === "cobro") return <Cifra n="1904" d="llegó el cobro" t={t} />;
  if (toma === "carnegie") return <Cifra n="FALSA" d="la firma" t={t} color={ORO} />;
  if (toma === "final") return <Cifra n="1907" d="murió en prisión" t={t} color={ORO} />;
  return null;
};

export const cassieChadwick: Historia3D = { Escena, Contador, fuentes: "Wikipedia, Museum of Hoaxes, FinHist" };
