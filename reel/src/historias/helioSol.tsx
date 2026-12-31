import React from "react";
import { random, useCurrentFrame } from "remotion";
import { Brillo, Camara, Cielo, Cifra, Faceta, Historia3D, ORO, PropsToma, Puntos, suave } from "../kit3d";

// Historia: el helio se vio en la luz del Sol antes de tenerlo en la Tierra.
type V = [number, number, number];
const NEGRO = "#03040a";

const Sol: React.FC<{ pos?: V; r?: number; corona?: number }> = ({ pos = [0, 0, 0], r = 2, corona = 1 }) => {
  const f = useCurrentFrame();
  return (
    <group position={pos}>
      <mesh rotation={[0, f * 0.006, 0]}><icosahedronGeometry args={[r, 10]} /><Faceta color="#ff6a00" color2="#ffb320" bandas={1.7} vetas={0.22} ambiente={0.9} luz="#402000" niebla={NEGRO} /></mesh>
      <Brillo tam={r * (4.2 + 0.15 * Math.sin(f * 0.12)) * corona} color="#ff9a20" fuerza={0.55} />
    </group>
  );
};

const Globo: React.FC<{ pos?: V; escala?: number; color?: string }> = ({ pos = [0, 0, 0], escala = 1, color = "#e8354f" }) => {
  const f = useCurrentFrame();
  return (
    <group position={[pos[0] + Math.sin(f * 0.04) * 0.08, pos[1] + Math.sin(f * 0.07) * 0.14, pos[2]]} scale={escala} rotation={[0, 0, Math.sin(f * 0.05) * 0.05]}>
      <mesh scale={[1, 1.22, 1]}><sphereGeometry args={[1, 40, 40]} /><Faceta color={color} ambiente={0.45} luz="#ffd0d0" dir={[-0.4, 0.6, 0.8]} borde="#ff8a6a" /></mesh>
      <mesh position={[0, -1.3, 0]}><coneGeometry args={[0.17, 0.24, 8]} /><Faceta color={color} ambiente={0.5} /></mesh>
      {Array.from({ length: 22 }, (_, i) => (
        <mesh key={i} position={[Math.sin(i * 0.45 + f * 0.06) * 0.1 * (i / 8), -1.45 - i * 0.13, 0]}>
          <boxGeometry args={[0.03, 0.15, 0.03]} /><meshBasicMaterial color="#dfe6f5" />
        </mesh>
      ))}
    </group>
  );
};

// La luz del borde del Sol abierta en colores; `raya` = cuánto brilla la línea amarilla.
const Espectro: React.FC<{ raya: number; pos?: V; abre?: number }> = ({ raya, pos = [0, 0, 0], abre = 1 }) => {
  const f = useCurrentFrame();
  const colores = ["#7a2cff", "#3f55ff", "#1fa8ff", "#16d6a0", "#6fe03a", "#d8ec2a", "#ffd21a", "#ff9a14", "#ff5a14", "#ee2a2a", "#b0121e"];
  return (
    <group position={pos} scale={[abre, 1, 1]}>
      {colores.map((c, i) => (
        <mesh key={c} position={[(i - 5) * 0.52, 0, 0]}><boxGeometry args={[0.5, 2.1, 0.12]} /><meshBasicMaterial color={c} transparent opacity={0.55 - 0.25 * raya} /></mesh>
      ))}
      {raya > 0 && (<>
        <mesh position={[0.9, 0, 0.2]}><boxGeometry args={[0.11, 2.7, 0.1]} /><meshBasicMaterial color="#fff7a8" /></mesh>
        <Brillo pos={[0.9, 0, 0.4]} tam={2.6 + 0.4 * Math.sin(f * 0.3)} color="#ffe23a" fuerza={0.85 * raya} />
      </>)}
    </group>
  );
};

// Átomo de helio: núcleo de 2 protones y 2 neutrones con 2 electrones.
const Helio: React.FC<{ pos: V; escala?: number; fase?: number }> = ({ pos, escala = 1, fase = 0 }) => {
  const f = useCurrentFrame();
  return (
    <group position={pos} scale={escala}>
      {([[-0.16, 0.1, 0, "#ff5a5a"], [0.16, 0.1, 0, "#9fb4d8"], [-0.1, -0.16, 0.1, "#9fb4d8"], [0.14, -0.14, 0.1, "#ff5a5a"]] as const).map(([x, y, z, c], i) => (
        <mesh key={i} position={[x, y, z]}><sphereGeometry args={[0.2, 18, 18]} /><Faceta color={c} ambiente={0.6} /></mesh>
      ))}
      {[0, 1].map((i) => {
        const a = f * 0.14 + fase + i * Math.PI;
        return <Brillo key={i} pos={[Math.cos(a) * 0.75, Math.sin(a) * 0.75 * (i ? 0.5 : -0.5), Math.sin(a) * 0.4]} tam={0.34} color="#7fe8ff" />;
      })}
    </group>
  );
};

const Mineral: React.FC<{ pos?: V; escala?: number }> = ({ pos = [0, 0, 0], escala = 1 }) => {
  const f = useCurrentFrame();
  return (
    <group position={pos} scale={escala} rotation={[0.2, f * 0.014, 0.1]}>
      <mesh scale={[1.6, 1.35, 1.4]}><dodecahedronGeometry args={[1]} /><Faceta color="#4a4238" color2="#6a5a34" bandas={3} vetas={0.4} ambiente={0.5} /></mesh>
      {Array.from({ length: 12 }, (_, i) => {
        const a = random("h" + i) * 6.28, b = (random("hh" + i) - 0.5) * 2.6;
        return (
          <mesh key={i} position={[Math.cos(a) * Math.cos(b) * 1.45, Math.sin(b) * 1.2, Math.sin(a) * Math.cos(b) * 1.3]} rotation={[a, b, 0]} scale={0.19}>
            <octahedronGeometry args={[1]} /><meshBasicMaterial color="#b9ff6a" />
          </mesh>
        );
      })}
    </group>
  );
};

const Estrellas = () => <Puntos n={450} caja={50} tam={0.13} color="#cfe3ff" semilla="helio" />;

const Escena: React.FC<PropsToma> = ({ toma, k, t }) => {
  const e = suave(k);
  if (toma === "gancho") return (<>
    <Cielo arriba="#0b1030" abajo={NEGRO} />
    <Camara pos={[-1 + 2 * e, 0, 13 - 2 * e]} />
    <Estrellas />
    <Sol pos={[1.7, 2.3, -3]} r={1.9} />
    <Globo pos={[-0.9, -0.2, 1]} escala={1.25} />
  </>);
  if (toma === "eclipse") {
    const tapa = suave(k / 0.5);
    return (<>
      <Camara pos={[0, 0, 14 - 1.5 * e]} />
      <Estrellas />
      <Sol pos={[0, 0.9, 0]} r={2.1} corona={1.25} />
      <mesh position={[6 * (1 - tapa), 0.74, 2.6]}><sphereGeometry args={[1.55, 48, 48]} /><meshBasicMaterial color="#05060c" /></mesh>
      {k > 0.55 && <Espectro raya={0} pos={[0, -2, 1]} abre={0.75 * suave((k - 0.55) / 0.25)} />}
    </>);
  }
  if (toma === "raya") return (<>
    <Camara pos={[-1 + 2 * e, 0, 14 - 3 * e]} />
    <Estrellas />
    <Espectro raya={suave((k - 0.05) / 0.3)} abre={0.9} />
  </>);
  if (toma === "nombre") return (<>
    <Camara pos={[1.5 - 3 * e, 0, 14 - 2 * e]} />
    <Estrellas />
    <Sol pos={[0, 2.3, -3]} r={2} />
    <Espectro raya={1} pos={[0, -0.8, 1]} abre={0.75} />
    {k > 0.55 && <Helio pos={[0, 1, 2.5]} escala={1.2 * suave((k - 0.55) / 0.2)} />}
  </>);
  if (toma === "espera") return (<>
    <Cielo arriba="#10234a" abajo={NEGRO} />
    <Camara pos={[Math.sin(k * 2) * 1.5, 0, 13 - e]} />
    <Estrellas />
    <Sol pos={[0, 3, -4]} r={1.4} />
    {/* frasco de laboratorio vacío */}
    <group position={[0, -1.3, 0]} rotation={[0.1, t * 0.4, 0]}>
      <mesh><sphereGeometry args={[1.5, 24, 16]} /><meshBasicMaterial color="#8fd4ff" wireframe transparent opacity={0.35} /></mesh>
      <mesh position={[0, 2, 0]}><cylinderGeometry args={[0.42, 0.42, 1.3, 20, 3, true]} /><meshBasicMaterial color="#8fd4ff" wireframe transparent opacity={0.45} /></mesh>
    </group>
  </>);
  if (toma === "roca") return (<>
    <Camara pos={[0, 1.4 - e, 11.5 - 2 * e]} />
    <Mineral />
    <Brillo pos={[0, 0, -1]} tam={8} color="#3dff8a" fuerza={0.22} />
    {k > 0.45 && Array.from({ length: 4 }, (_, i) => {
      const s = suave((k - 0.45 - i * 0.07) / 0.3);
      return s > 0 ? <Helio key={i} pos={[(i - 1.5) * 1.1 * s, -0.5 + (2.4 + (i % 2) * 0.9) * s, 2]} escala={0.6 * s} fase={i} /> : null;
    })}
  </>);
  if (toma === "atomos") return (<>
    <Cielo arriba="#2a1c14" abajo="#0a0705" />
    <Camara pos={[-1.2 + 2.4 * e, 0.4, 14 - 1.5 * e]} />
    {/* bóveda de roca que retiene el gas */}
    {Array.from({ length: 24 }, (_, i) => {
      const a = (i / 23) * Math.PI;
      return (
        <mesh key={i} position={[Math.cos(a) * 3.6, Math.sin(a) * 2.2 + 1, 0]} rotation={[i, i * 2, i]} scale={0.6 + random("b" + i) * 0.35}>
          <dodecahedronGeometry args={[1]} /><Faceta color="#6a4a32" color2="#4a3224" bandas={2} ambiente={0.45} luz="#c9a57a" />
        </mesh>
      );
    })}
    <Mineral pos={[0, -2.4, 0]} escala={0.8} />
    {Array.from({ length: 8 }, (_, i) => {
      const s = suave((k - 0.1 - i * 0.08) / 0.3);
      return s > 0 ? <Helio key={i} pos={[((i % 4) - 1.5) * 1.35 * s, -2.4 + (3 + Math.floor(i / 4) * 1.1) * s, 0.8]} escala={0.5} fase={i} /> : null;
    })}
  </>);
  if (toma === "escapa") return (<>
    <Cielo arriba={NEGRO} abajo="#12386a" />
    <Camara pos={[0, -1 + 2 * e, 14]} />
    <Estrellas />
    <mesh position={[0, -12, -2]} rotation={[0, t * 0.04, 0]}><icosahedronGeometry args={[8.5, 14]} /><Faceta color="#1d5fa8" color2="#2f7a4a" bandas={1.4} ambiente={0.55} borde="#3f8cff" /></mesh>
    {Array.from({ length: 14 }, (_, i) => {
      const v = (k * 0.9 + random("s" + i)) % 1;
      return <Helio key={i} pos={[(random("sx" + i) - 0.5) * 6, -4 + v * 11, 1 + random("sz" + i)]} escala={0.45 * (1 - 0.6 * v)} fase={i} />;
    })}
  </>);
  return (<>
    <Cielo arriba="#10234a" abajo={NEGRO} />
    <Camara pos={[Math.sin(k * 1.5) * 1.5, 0, 12 + 2.5 * e]} />
    <Estrellas />
    <Sol pos={[1.9, 2.6, -4]} r={1.8} />
    <Globo pos={[-0.8, -0.8 + 1.2 * e, 1]} escala={1.1} />
  </>);
};

const Contador: React.FC<PropsToma> = ({ toma, k, t }) => {
  let n = "", u = "", d = "";
  if (toma === "gancho") [n, d] = ["SOL", "donde se descubrió primero"];
  if (toma === "eclipse") [n, d] = ["1868", "un eclipse visto desde la India"];
  if (toma === "raya" && k > 0.3) [n, d] = ["¿?", "una raya que no era de nadie"];
  if (toma === "nombre" && k > 0.6) [n, d] = ["Helio", "de «helios»: Sol, en griego"];
  if (toma === "espera") [n, u, d] = [String(Math.round(27 * suave(k / 0.8))), "años", "hasta tenerlo en un laboratorio"];
  if (toma === "roca") [n, d] = ["1895", "sale de un mineral con uranio"];
  if (toma === "escapa") [n, d] = ["2.º", "elemento más abundante del universo"];
  if (!n) return null;
  // el primer dato se ve desde el primer fotograma
  return <Cifra n={n} u={u} d={d} t={toma === "gancho" ? 1 : t} color={toma === "gancho" || k > 0.6 ? ORO : "#fff"} />;
};

export const helioSol: Historia3D = { Escena, Contador, fuentes: "Royal Society of Chemistry, Science Museum" };
