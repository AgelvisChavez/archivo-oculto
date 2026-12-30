import React from "react";
import { random, useCurrentFrame } from "remotion";
import { Brillo, Camara, Cielo, Cifra, Faceta, Historia3D, ORO, PropsToma, Puntos, suave } from "../kit3d";

// Historia: el reactor nuclear que se encendió solo en la roca (Oklo, Gabón).
type V = [number, number, number];
const NIEBLA = "#0a0705";

const Roca: React.FC<{ pos: V; dim: V; color: string; color2: string }> = ({ pos, dim, color, color2 }) => (
  <mesh position={pos}>
    <boxGeometry args={dim} />
    <Faceta color={color} color2={color2} bandas={2.2} vetas={0.35} ambiente={0.55} luz="#9a8a70" niebla={NIEBLA} cerca={18} lejos={40} />
  </mesh>
);

const Piedras: React.FC<{ n: number; y: number; semilla: string }> = ({ n, y, semilla }) => (
  <>{Array.from({ length: n }, (_, i) => (
    <mesh key={i} position={[(random(semilla + "x" + i) - 0.5) * 9, y + (random(semilla + "y" + i) - 0.5) * 0.9, 0.6 + random(semilla + "z" + i) * 0.9]}
      rotation={[i, i * 2, i * 3]} scale={0.18 + random(semilla + "s" + i) * 0.34}>
      <dodecahedronGeometry args={[1]} />
      <Faceta color="#6a4a32" ambiente={0.35} luz="#c9a57a" niebla={NIEBLA} />
    </mesh>
  ))}</>
);

// Bolsa de uranio entre las rocas. calor = 0 apagado, 1 encendido.
const Nucleo: React.FC<{ calor: number; pos?: V; escala?: number }> = ({ calor, pos = [0, 0, 1], escala = 1 }) => {
  const f = useCurrentFrame();
  const latido = 1 + 0.08 * Math.sin(f * 0.35) * calor;
  return (
    <group position={pos} scale={escala}>
      {Array.from({ length: 34 }, (_, i) => (
        <mesh key={i} position={[(random("nx" + i) - 0.5) * 3.6, (random("ny" + i) - 0.5) * 1.1, random("nz" + i) * 0.7]}
          rotation={[i + f * 0.004, i * 2, 0]} scale={(0.17 + random("ns" + i) * 0.2) * latido}>
          <dodecahedronGeometry args={[1]} />
          <meshBasicMaterial color={calor > 0.5 ? (i % 3 ? "#35c46f" : "#a9d94a") : i % 3 ? "#3d5c46" : "#566b3f"} />
        </mesh>
      ))}
      <Brillo tam={6 * latido} color="#3dff8a" fuerza={0.1 + 0.25 * calor} pos={[0, 0, 0.9]} />
    </group>
  );
};

// Neutrones saltando: la reacción en cadena.
const Cadena: React.FC<{ fuerza: number; pos?: V }> = ({ fuerza, pos = [0, 0, 1.8] }) => {
  const f = useCurrentFrame();
  return (
    <group position={pos}>{Array.from({ length: 40 }, (_, i) => {
      const vida = ((f + i * 7) % 22) / 22, c = Math.floor((f + i * 7) / 22);
      const a = random(`a${i}-${c}`) * Math.PI * 2, x = (random(`x${i}-${c}`) - 0.5) * 3, r = vida * 1.3;
      return i / 40 < fuerza ? <Brillo key={i} pos={[x + Math.cos(a) * r, Math.sin(a) * r * 0.6, 0]} tam={0.42 * (1 - vida)} color="#ffffff" /> : null;
    })}</group>
  );
};

const Agua: React.FC<{ n?: number; fuerza?: number }> = ({ n = 70, fuerza = 1 }) => {
  const f = useCurrentFrame();
  return (<>{Array.from({ length: n }, (_, i) => {
    const v = (f / 45 + random("g" + i)) % 1;
    return (
      <mesh key={i} position={[(random("gx" + i) - 0.5) * 4.6 + Math.sin(v * 9 + i) * 0.12, 4.6 - v * 4.4, 1.2 + random("gz" + i) * 0.8]} scale={[1, 1.9, 1]}>
        <sphereGeometry args={[0.07 * fuerza, 10, 10]} /><meshBasicMaterial color="#5cc8ff" />
      </mesh>
    );
  })}</>);
};

const Vapor: React.FC<{ fuerza: number }> = ({ fuerza }) => {
  const f = useCurrentFrame();
  return (<>{Array.from({ length: 36 }, (_, i) => {
    const v = (f / 60 + random("v" + i)) % 1;
    return <Brillo key={i} pos={[(random("vx" + i) - 0.5) * (3 + v * 2), 0.3 + v * 4, 2]} tam={0.6 + v * 1.6} color="#dfe8f2" fuerza={fuerza * 0.4 * (1 - v)} />;
  })}</>);
};

// Corte de la montaña: selva arriba, capas de roca y la bolsa de uranio en medio.
const Corte: React.FC<{ calor: number; selva?: boolean }> = ({ calor, selva = true }) => (
  <group>
    <Roca pos={[0, 3.4, 0]} dim={[12, 1.5, 1]} color="#8a5b34" color2="#6b4428" />
    <Roca pos={[0, 1.8, -0.4]} dim={[12, 1.8, 1]} color="#5d4130" color2="#3f2d24" />
    <Roca pos={[0, 0, -0.9]} dim={[12, 2, 1]} color="#2e2119" color2="#1f1712" />
    <Roca pos={[0, -2, -0.4]} dim={[12, 2.2, 1]} color="#4c3a33" color2="#2f2624" />
    <Roca pos={[0, -5.6, 0]} dim={[12, 5, 1]} color="#3a2a22" color2="#241a16" />
    <Piedras n={16} y={-1.35} semilla="abajo" />
    <Piedras n={14} y={1.45} semilla="arriba" />
    {selva && Array.from({ length: 17 }, (_, i) => {
      const h = 0.8 + random("ar" + i) * 0.8;
      return (
        <mesh key={i} position={[-5 + i * 0.62, 4.15 + h / 2, (random("az" + i) - 0.5) * 0.6]}>
          <coneGeometry args={[0.45, h, 6]} />
          <Faceta color="#2f7a4a" ambiente={0.45} luz="#d6ffd0" />
        </mesh>
      );
    })}
    <Nucleo calor={calor} />
  </group>
);

// Muestra de mineral que gira sobre una mesa de laboratorio.
const Muestra: React.FC = () => {
  const f = useCurrentFrame();
  return (
    <group>
      <mesh position={[0, -2.2, 0]}><cylinderGeometry args={[2.8, 3, 0.35, 48]} /><Faceta color="#3a4a66" ambiente={0.5} /></mesh>
      <group position={[0, 0, 0]} rotation={[0.2, f * 0.018, 0.1]}>
        <mesh scale={[1.7, 1.45, 1.5]}><dodecahedronGeometry args={[1]} /><Faceta color="#4a4238" color2="#6a5a34" bandas={3} vetas={0.4} ambiente={0.45} /></mesh>
        {Array.from({ length: 14 }, (_, i) => {
          const a = random("m" + i) * 6.28, b = (random("mm" + i) - 0.5) * 2.6;
          return (
            <mesh key={i} position={[Math.cos(a) * Math.cos(b) * 1.55, Math.sin(b) * 1.3, Math.sin(a) * Math.cos(b) * 1.4]} rotation={[a, b, 0]} scale={0.2}>
              <octahedronGeometry args={[1]} /><meshBasicMaterial color="#b9ff6a" />
            </mesh>
          );
        })}
      </group>
      <Brillo pos={[0, 0, -1]} tam={9} color="#3dff8a" fuerza={0.25} />
    </group>
  );
};

// Rejilla de átomos: en oro los de uranio-235. `dorados` = cuántos se ven; `perdidos` = cuántos se apagan.
const Atomos: React.FC<{ dorados: number; perdidos?: number }> = ({ dorados, perdidos = 0 }) => {
  const f = useCurrentFrame();
  // los dorados van en el centro de la rejilla, donde no los tapa ningún texto
  const primeros = [49, 66, 33, 57, 42, 76, 30, 52, 68, 60, 39, 74];
  const orden = [...primeros, ...Array.from({ length: 99 }, (_, i) => i).filter((i) => !primeros.includes(i))];
  return (
    <group>{orden.map((idx, puesto) => {
      const x = (idx % 9 - 4) * 0.62, y = (Math.floor(idx / 9) - 5) * 0.62;
      const oro = puesto < dorados, ido = puesto < perdidos;
      return (
        <group key={idx} position={[x, y + Math.sin(f * 0.05 + idx) * 0.06, Math.sin(f * 0.04 + idx * 2) * 0.25]}>
          <mesh scale={ido ? 0.55 : oro ? 1.25 : 1}>
            <sphereGeometry args={[0.19, 20, 20]} />
            <Faceta color={ido ? "#3a1418" : oro ? "#ffc629" : "#3f5f9a"} ambiente={oro && !ido ? 0.8 : 0.4} />
          </mesh>
          {oro && !ido && <Brillo tam={1} color="#ffb000" fuerza={0.6} />}
          {ido && <Brillo tam={0.7} color="#ff3b4a" fuerza={0.7} />}
        </group>
      );
    })}</group>
  );
};

// Vista desde arriba: dieciséis bolsas que se van encendiendo.
const Zonas: React.FC<{ cuantas: number }> = ({ cuantas }) => {
  const f = useCurrentFrame();
  return (
    <group rotation={[-0.75, 0, 0]}>
      <mesh position={[0, 0, -0.6]}><boxGeometry args={[9, 11, 0.6]} /><Faceta color="#4c3425" color2="#2c1f18" bandas={1.5} vetas={0.5} ambiente={0.6} /></mesh>
      {Array.from({ length: 16 }, (_, i) => {
        const x = (i % 4 - 1.5) * 1.5 + (random("zx" + i) - 0.5) * 0.6, y = (Math.floor(i / 4) - 1.5) * 1.7 + (random("zy" + i) - 0.5) * 0.7;
        const on = i < cuantas;
        return (
          <group key={i} position={[x, y, 0]}>
            <mesh rotation={[i, i, 0]}><dodecahedronGeometry args={[0.32]} /><meshBasicMaterial color={on ? "#b9ff8a" : "#35402f"} /></mesh>
            {on && <Brillo tam={1.6 + 0.25 * Math.sin(f * 0.25 + i)} color="#3dff8a" fuerza={0.75} pos={[0, 0, 0.4]} />}
          </group>
        );
      })}
    </group>
  );
};

const Escena: React.FC<PropsToma> = ({ toma, k, t }) => {
  const e = suave(k);
  if (toma === "gancho") return (<>
    <Cielo arriba="#10234a" abajo={NIEBLA} />
    <Camara pos={[-1.2 + 2.4 * e, 1 - e, 17 - 4.5 * e]} mira={[0, 0, 0]} />
    <Corte calor={1} />
    <Cadena fuerza={1} />
  </>);
  if (toma === "muestra") return (<>
    <Camara pos={[0, 1.6 - 0.8 * e, 10.5 - 2 * e]} />
    <Muestra />
  </>);
  if (toma === "atomos") return (<>
    <Camara pos={[-1.2 + 2.4 * e, 0, 14 - 1.5 * e]} />
    <Atomos dorados={Math.round(3 * suave((k - 0.25) / 0.5))} />
  </>);
  if (toma === "falta") return (<>
    <Camara pos={[1.2 - 2.4 * e, 0, 12.5 - 1.5 * e]} />
    <Atomos dorados={3} perdidos={k > 0.45 ? 1 : 0} />
  </>);
  if (toma === "antes") return (<>
    <Camara pos={[Math.sin(k * 2) * 1.5, 0, 14 - 2 * e]} />
    <Atomos dorados={3 + Math.round(9 * suave((k - 0.3) / 0.55))} />
  </>);
  if (toma === "agua") {
    const calor = suave((k - 0.55) / 0.25);
    return (<>
      <Cielo arriba="#10234a" abajo={NIEBLA} />
      <Camara pos={[1 - 2 * e, 1.5 - e, 14 - 2 * e]} mira={[0, 0.5, 0]} />
      <Corte calor={calor} />
      <Agua />
      <Cadena fuerza={calor} />
    </>);
  }
  if (toma === "ciclo") {
    const calor = 1 - suave((k - 0.45) / 0.12) + suave((k - 0.82) / 0.08);
    const vapor = suave((k - 0.3) / 0.15) * (1 - suave((k - 0.65) / 0.15));
    return (<>
      <Camara pos={[-1 + 2 * e, 0.6, 13 - e]} mira={[0, 0.4, 0]} />
      <Corte calor={calor} selva={false} />
      {(k < 0.35 || k > 0.68) && <Agua />}
      <Vapor fuerza={vapor} />
      <Cadena fuerza={calor} />
    </>);
  }
  if (toma === "zonas") return (<>
    <Camara pos={[-1.5 + 3 * e, 0, 16 - 2 * e]} />
    <Zonas cuantas={Math.round(16 * suave(k / 0.7))} />
  </>);
  return (<>
    <Cielo arriba="#050a1c" abajo="#0a0705" />
    <Camara pos={[Math.sin(k * 1.4) * 2, 0.5, 10 + 3 * e]} />
    <group rotation={[0.2, t * 0.12, 0]}>
      <mesh><icosahedronGeometry args={[2.3, 12]} /><Faceta color="#1d5fa8" color2="#2f7a4a" bandas={9} ambiente={0.45} borde="#3f8cff" /></mesh>
    </group>
    <Brillo pos={[0, 0, 2.5]} tam={1.6 + 0.3 * Math.sin(t * 4)} color="#7dffb0" />
    <Brillo tam={8} color="#3f8cff" fuerza={0.25} />
    <Puntos n={350} caja={30} tam={0.14} color="#cfe3ff" semilla="fin" />
  </>);
};

const Contador: React.FC<PropsToma> = ({ toma, k, t }) => {
  let n = "", u = "", d = "";
  if (toma === "gancho") [n, d] = ["0", "personas lo construyeron"];
  if (toma === "muestra") [n, d] = ["1972", "Francia · uranio de Gabón"];
  if (toma === "atomos") [n, d] = ["720", "de cada 100.000 átomos: lo normal"];
  if (toma === "falta") [n, d] = ["717", "de cada 100.000: faltaban"];
  if (toma === "antes") [n, d] = ["≈3 %", "de uranio-235 hace casi 2.000 millones de años"];
  if (toma === "ciclo") [n, u, d] = k < 0.48 || k > 0.86 ? ["30", "min", "encendido"] : ["2,5", "h", "apagado"];
  if (toma === "zonas") [n, d] = [String(Math.round(16 * suave(k / 0.7))), "reactores naturales"];
  if (!n) return null;
  // el primer dato se ve desde el primer fotograma
  return <Cifra n={n} u={u} d={d} t={toma === "gancho" ? 1 : t} color={toma === "gancho" || k > 0.6 ? ORO : "#fff"} />;
};

export const reactorOklo: Historia3D = { Escena, Contador, fuentes: "Scientific American, Washington University" };
