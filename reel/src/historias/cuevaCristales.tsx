import React, { useMemo } from "react";
import { interpolate, random } from "remotion";
import * as THREE from "three";
import { Brillo, Camara, Cifra, Faceta, Historia3D, lim, miles, ORO, PropsFaceta, PropsToma, Puntos, suave } from "../kit3d";

// Historia: los cristales gigantes de Naica, de la entrada a la cueva hasta que el agua vuelve a la mina.
type V3 = [number, number, number];
const azar = (s: string, a: number, b: number) => a + random(s) * (b - a);

// Prisma de seis caras terminado en punta. h = de punta a punta.
const Cristal: React.FC<{ pos: V3; giro: V3; h: number; r: number; mat?: Partial<PropsFaceta>; crece?: number }> = ({ pos, giro, h, r, mat, crece = 1 }) => {
  const geo = useMemo(() => {
    const punta = Math.min(h * 0.2, r * 1.6);
    const g = new THREE.LatheGeometry([[0.001, 0], [r, punta], [r * 0.94, h - punta], [0.001, h]].map(([x, y]) => new THREE.Vector2(x, y)), 6);
    g.scale(1, 1, 0.68);
    return g;
  }, [h, r]);
  return (
    <mesh geometry={geo} position={pos} rotation={giro} scale={[0.12 + 0.88 * crece, crece, 0.12 + 0.88 * crece]}>
      <Faceta color="#dfe9f2" luz="#9fb6cf" ambiente={0.2} borde="#7fb4d8" vetas={0.2} niebla="#0b0d14" cerca={14} lejos={34} {...mat} />
    </mesh>
  );
};

// Los de la cueva nacen en el suelo, el techo y las paredes y se cruzan; el pasillo central queda libre.
const LISTA = Array.from({ length: 34 }, (_, i) => {
  const lado = i % 2 ? 1 : -1, arriba = i % 3 === 0;
  const z = azar("z" + i, -11, 0.5);
  return {
    pos: [lado * azar("x" + i, 1.6, 6.5), arriba ? 7.2 : -6.4, z] as V3,
    giro: [azar("gx" + i, -0.35, 0.35), azar("gy" + i, 0, 3), (arriba ? Math.PI : 0) + (arriba ? -1 : 1) * lado * azar("gz" + i, 0.15, 0.95)] as V3,
    h: azar("h" + i, 5, 12), r: azar("r" + i, 0.28, 0.85),
  };
});

const Roca: React.FC<{ mat?: Partial<PropsFaceta> }> = ({ mat }) => {
  const geo = useMemo(() => {
    const g = new THREE.IcosahedronGeometry(1, 14), p = g.attributes.position, v = new THREE.Vector3();
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i);
      const q = `${v.x.toFixed(3)},${v.y.toFixed(3)},${v.z.toFixed(3)}`;
      const onda = Math.sin(v.x * 7 + v.y * 5) * 0.05 + Math.sin(v.z * 11 - v.y * 6) * 0.04;
      v.multiplyScalar(1 + onda + (random(q) - 0.5) * 0.07);
      p.setXYZ(i, v.x * 11, v.y * 8.2, v.z * 19);
    }
    return g;
  }, []);
  return <mesh geometry={geo}><Faceta color="#6d4f3a" color2="#8a6a4c" bandas={0.5} dentro ambiente={0.12} luz="#5a4a40" niebla="#0b0d14" cerca={14} lejos={34} {...mat} /></mesh>;
};

const Cueva: React.FC<{ cristal?: Partial<PropsFaceta>; roca?: Partial<PropsFaceta>; crece?: number }> = ({ cristal, roca, crece = 1 }) => (
  <group>
    <Roca mat={roca} />
    {LISTA.map((c, i) => <Cristal key={i} {...c} mat={cristal} crece={suave(crece * 1.25 - random("c" + i) * 0.25)} />)}
  </group>
);

const Autobus: React.FC = () => (
  <group>
    <mesh><boxGeometry args={[2.3, 10.4, 2.3]} /><Faceta color="#f2b21c" ambiente={0.45} luz="#ffffff" borde="#6b4300" /></mesh>
    {Array.from({ length: 7 }, (_, i) => (
      <mesh key={i} position={[0.35, 4.1 - i * 1.3, 1.16]}><planeGeometry args={[0.95, 0.95]} /><meshBasicMaterial color="#16324a" /></mesh>
    ))}
    <mesh position={[-0.5, 0, 1.16]}><planeGeometry args={[0.12, 10.2]} /><meshBasicMaterial color="#3a2800" /></mesh>
    {[3.2, -3.2].map((y) => (
      <mesh key={y} position={[-1.15, y, 0.95]} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.62, 0.62, 0.5, 28]} /><meshBasicMaterial color="#111318" /></mesh>
    ))}
  </group>
);

const Persona: React.FC<{ pos: V3 }> = ({ pos }) => {
  const m = <Faceta color="#e8641b" ambiente={0.4} luz="#ffd9b0" borde="#ffb35c" />;
  return (
    <group position={pos}>
      {[-0.17, 0.17].map((x) => <mesh key={x} position={[x, 0.42, 0]}><capsuleGeometry args={[0.12, 0.6, 4, 12]} />{m}</mesh>)}
      <mesh position={[0, 1.15, 0]}><capsuleGeometry args={[0.27, 0.5, 4, 14]} />{m}</mesh>
      {[-0.38, 0.38].map((x) => <mesh key={x} position={[x, 1.1, 0]} rotation={[0, 0, x * 0.6]}><capsuleGeometry args={[0.08, 0.6, 4, 10]} />{m}</mesh>)}
      <mesh position={[0, 1.75, 0]}><sphereGeometry args={[0.2, 20, 20]} /><Faceta color="#d8dde2" ambiente={0.5} /></mesh>
      <mesh position={[0, 1.85, 0]}><sphereGeometry args={[0.24, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2]} /><Faceta color="#ffd54a" ambiente={0.6} /></mesh>
      <Brillo pos={[0, 1.9, 0.3]} tam={1.1} color="#fff3c4" />
    </group>
  );
};

const Pozo: React.FC<{ y: number }> = ({ y }) => {
  const geo = useMemo(() => {
    const g = new THREE.CylinderGeometry(3.4, 3.4, 100, 22, 90, true), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const a = i % 23 === 22 ? i - 22 : i, k = 1 + (random("pz" + a) - 0.5) * 0.24; // la costura debe cerrar
      p.setXYZ(i, p.getX(i) * k, p.getY(i), p.getZ(i) * k);
    }
    return g;
  }, []);
  return (
    <group>
      <mesh geometry={geo} position={[0, -48, 0]}>
        <Faceta color="#5b3f2e" color2="#a9825a" bandas={0.28} dentro ambiente={0.12} luz="#3a3028" foco={[0.4, y - 3, 0.6]} fuerzaFoco={1.9} niebla="#050507" cerca={10} lejos={34} />
      </mesh>
      {Array.from({ length: 14 }, (_, i) => (
        <group key={i} position={[Math.cos(i * 2.4) * 2.7, -4 - i * 6, Math.sin(i * 2.4) * 2.7]}>
          <mesh><sphereGeometry args={[0.12, 12, 12]} /><meshBasicMaterial color="#fff1c0" /></mesh>
          <Brillo tam={2.2} color="#ffb347" fuerza={0.7} />
        </group>
      ))}
    </group>
  );
};

// Corte del terreno: la cueva con agua arriba y el magma muy abajo.
const Corte: React.FC<{ t: number }> = ({ t }) => {
  const [roca, hueco] = useMemo(() => {
    const borde = Array.from({ length: 40 }, (_, i) => {
      const a = (i / 40) * Math.PI * 2, r = 1 + (random("hc" + i) - 0.5) * 0.16;
      return new THREE.Vector2(Math.cos(a) * 2.5 * r, 3.2 + Math.sin(a) * 1.7 * r);
    });
    const s = new THREE.Shape([[-14, -9], [14, -9], [14, 16], [-14, 16]].map(([x, y]) => new THREE.Vector2(x, y)));
    s.holes.push(new THREE.Path(borde));
    return [new THREE.ExtrudeGeometry(s, { depth: 3, bevelEnabled: false }), new THREE.ShapeGeometry(new THREE.Shape(borde))];
  }, []);
  return (
    <group>
      <mesh geometry={roca} position={[0, 0, -3]}><Faceta color="#4a3428" color2="#7d5b42" bandas={0.9} ambiente={0.55} luz="#5b4a3c" foco={[0, -8, 3]} fuerzaFoco={1.2} cerca={30} lejos={60} /></mesh>
      <mesh geometry={hueco} position={[0, 0, -2.6]}><meshBasicMaterial color="#0f4f7c" /></mesh>
      {Array.from({ length: 13 }, (_, i) => (
        <Cristal key={i} pos={[-1.9 + i * 0.32, i % 3 ? 1.9 : 4.5, -1.6 + random("cz" + i) * 0.7]} giro={[0, i, (i % 3 ? 0 : Math.PI) + azar("cg" + i, -0.6, 0.6)]}
          h={azar("ch" + i, 0.8, 2)} r={azar("cr" + i, 0.07, 0.17)} mat={{ color: "#bfe6ff", ambiente: 0.55, cerca: 30, lejos: 60 }} />
      ))}
      <mesh geometry={hueco} position={[0, 0, -0.4]}><meshBasicMaterial color="#2aa7e0" transparent opacity={0.22} depthWrite={false} /></mesh>
      <mesh position={[0, -13.4, -2]} scale={[1.5, 1, 1]}><sphereGeometry args={[6.2, 60, 60]} /><Faceta color="#8f1f02" color2="#ff8a14" bandas={1.3} ambiente={0.8} luz="#552200" vetas={0.25} cerca={40} lejos={80} /></mesh>
      <Brillo pos={[0, -9, 1]} tam={19} color="#ff6a1a" fuerza={0.6} />
      {Array.from({ length: 26 }, (_, i) => {
        const f = (random("ca" + i) + t * 0.13) % 1; // calor que sube
        return <Brillo key={i} pos={[azar("cx" + i, -2.4, 2.4) * (1 - f * 0.3), -7 + f * 8.6, 0.4]} tam={0.5} color="#ff9a3d" fuerza={0.9 * Math.sin(f * Math.PI)} />;
      })}
    </group>
  );
};

const Agua: React.FC<{ y: number; t: number }> = ({ y, t }) => {
  const geo = useMemo(() => new THREE.PlaneGeometry(26, 40, 60, 90).rotateX(-Math.PI / 2), []);
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) p.setY(i, Math.sin(p.getX(i) * 1.1 + t * 1.7) * 0.09 + Math.cos(p.getZ(i) * 0.9 - t * 1.3) * 0.09);
  p.needsUpdate = true;
  return <mesh geometry={geo} position={[0, y, -4]}><Faceta color="#1d86bd" ambiente={0.5} luz="#7fd2ff" borde="#a6e4ff" alfa={0.72} niebla="#06283d" cerca={12} lejos={34} dir={[0.3, 0.7, -0.6]} /></mesh>;
};

const Escena: React.FC<PropsToma> = ({ toma, k, t }) => {
  const e = suave(k);
  if (toma === "gancho") {
    const z = 15 - 3.2 * e, ver = suave((k - 0.45) / 0.2);
    return (<>
      <Camara pos={[Math.sin(k * 1.2) * 1.4, -0.4, z]} mira={[0, 0, -2]} />
      <Roca mat={{ foco: [1, 1, 8], fuerzaFoco: 2 }} />
      {LISTA.map((c, i) => <Cristal key={i} {...c} pos={[c.pos[0] * 1.15, c.pos[1], c.pos[2] - 3.5]} mat={{ foco: [1, 1, 9], fuerzaFoco: 1.8 }} />)}
      <group position={[0, 0.3, 1]} rotation={[0, 0, -0.1]} scale={0.74}>
        <Cristal pos={[-1.5 * ver, -5.4, 0]} giro={[0, 0.5, 0]} h={10.8} r={1.05} mat={{ foco: [2, 2, 9], fuerzaFoco: 2.6 }} />
        <group position={[1.45 + 7 * (1 - ver), 0, 0]}>{ver > 0.01 && <Autobus />}</group>
      </group>
    </>);
  }
  if (toma === "descenso") {
    const y = 2 - e * 78;
    return (<>
      <Camara pos={[Math.sin(t * 0.7) * 0.7, y, Math.cos(t * 0.7) * 0.7 + 0.2]} mira={[0, y - 10, -1.2]} />
      <Pozo y={y} />
      <Brillo pos={[0, -92, 0]} tam={16} color="#dff3ff" fuerza={e} />
    </>);
  }
  if (toma === "calor") {
    const calor = suave((k - 0.25) / 0.4), a = -0.45 + k * 0.9, lampara: V3 = [0, -1.6, 4];
    return (<>
      <Camara pos={[Math.sin(a) * 7.5, -1.6 + e * 0.8, 3 + Math.cos(a) * 7]} mira={[0.2, -3.5, 1.5]} />
      <Cueva cristal={{ foco: lampara, fuerzaFoco: 1.5, borde: calor > 0.5 ? "#e08a4a" : "#7fb4d8", niebla: "#170d0a" }} roca={{ foco: lampara, fuerzaFoco: 1.8, niebla: "#170d0a" }} />
      <Cristal pos={[-2.9, -5.6, 0.6]} giro={[0, 0.4, -0.75]} h={10} r={0.95} mat={{ foco: lampara, fuerzaFoco: 1.3 }} />
      <mesh position={[0, -5.1, 2]}><cylinderGeometry args={[3.2, 4.4, 1.8, 9]} /><Faceta color="#6d4f3a" foco={lampara} fuerzaFoco={1.6} niebla="#170d0a" /></mesh>
      <Persona pos={[0.3, -4.2, 2.6]} />
      <Brillo pos={[0, -3, -4]} tam={24} color="#ff5a1f" fuerza={0.42 * calor} />
      <Puntos n={120} caja={12} tam={0.3} color="#ffc9a0" semilla="vapor" pos={[0, (t * 0.35) % 3, 0]} />
    </>);
  }
  if (toma === "agua") {
    const y = interpolate(k, [0, 0.35, 0.72, 1], [3, 3, -7.4, -5], lim), z = interpolate(k, [0, 0.35, 0.72, 1], [8, 9.5, 13, 19], lim);
    return (<><Camara pos={[Math.sin(k * 2) * 1.2, y, z]} mira={[0, y, 0]} /><Corte t={t} /></>);
  }
  if (toma === "crecer") {
    const capas = 5;
    return (<>
      <Camara pos={[Math.sin(k * 1.5 - 0.6) * 8.4, 1.2, Math.cos(k * 1.5 - 0.6) * 8.4]} mira={[0, 0.2, 0]} />
      <Brillo pos={[0, 0, -4]} tam={18} color="#1677b0" fuerza={0.6} />
      <Cristal pos={[0, -2.9, 0]} giro={[0, 0, 0.1]} h={5.2} r={0.8} mat={{ ambiente: 0.4, luz: "#cfe6f7" }} />
      {Array.from({ length: capas }, (_, i) => {
        const a = suave(k * capas - i), r = 0.8 + (i + 1) * 0.15; // cada capa nueva envuelve a la anterior
        return a > 0.01 && <Cristal key={i} pos={[0, -2.9 - (i + 1) * 0.12, 0]} giro={[0, 0, 0.1]} h={5.2 + (i + 1) * 0.26} r={r} mat={{ alfa: 0.2 * a, ambiente: 0.5, borde: "#bfeaff" }} />;
      })}
      {Array.from({ length: 60 }, (_, i) => {
        const f = (random("pa" + i) + t * 0.22) % 1, an = random("an" + i) * 6.28, d = 1.1 + (1 - f) * 3.4;
        return <Brillo key={i} pos={[Math.cos(an) * d, azar("py" + i, -2.6, 2.6), Math.sin(an) * d]} tam={0.26} color="#aee6ff" fuerza={Math.sin(f * Math.PI)} />;
      })}
    </>);
  }
  if (toma === "millon") return (<>
    <Camara pos={[Math.sin(k * 0.9 - 0.4) * 3, -2.5 + 2.5 * e, 8 + 5 * e]} mira={[0, -3.8 + 3.4 * e, -1]} />
    <Cueva crece={0.3 + 0.7 * e} cristal={{ foco: [0, 2, 6], fuerzaFoco: 2, niebla: "#05263b", borde: "#8fd6ff" }}
      roca={{ color: "#2c4a58", color2: "#3f6372", foco: [0, 2, 6], fuerzaFoco: 1.6, niebla: "#05263b" }} />
    <Cristal pos={[0.9, -6.2, 1.5]} giro={[0, 0.5, 0.2]} h={8.6} r={0.95} crece={0.1 + 0.9 * e} mat={{ foco: [0, 2, 8], fuerzaFoco: 1.8, borde: "#8fd6ff" }} />
    <Puntos n={220} caja={16} tam={0.14} color="#9fe0ff" semilla="mm" pos={[0, t * 0.2, 0]} />
  </>);
  if (toma === "bombas") {
    const y = interpolate(suave((k - 0.45) / 0.5), [0, 1], [-5.6, 1.6]), bomba = 1 - suave((k - 0.4) / 0.12);
    return (<>
      <Camara pos={[Math.sin(k * 1.1 - 0.5) * 2.6, 1.9, 13 - 2 * e]} mira={[0, -0.8, -3]} />
      <Cueva cristal={{ foco: [2, 3, 7], fuerzaFoco: 2.2 }} roca={{ foco: [2, 3, 7], fuerzaFoco: 1.8 }} />
      {[-1.55, 1.75].map((x) => (
        <group key={x} position={[x, 0, 3]}>
          <mesh><cylinderGeometry args={[0.24, 0.24, 18, 16]} /><Faceta color="#9aa4ad" ambiente={0.45} borde="#dfe8ee" /></mesh>
          {Array.from({ length: 9 }, (_, i) => <Brillo key={i} pos={[0, ((i * 1.8 + t * 5) % 16) - 8, 0.3]} tam={0.9} color="#45c3ff" fuerza={bomba} />)}
        </group>
      ))}
      <Agua y={y} t={t} />
    </>);
  }
  // final: la luz se apaga y solo queda el contorno de los cristales
  const luz = 1 - suave(k / 0.55);
  return (<>
    <Camara pos={[Math.sin(k) * 1.2, 0.3, 9 + 6 * e]} mira={[0, -0.2, -3]} />
    <Cueva cristal={{ foco: [0, 1, 9], fuerzaFoco: 0.15 + 2 * luz, ambiente: 0.07 + 0.1 * luz, luz: "#2c4a66", borde: "#6cc4ff", niebla: "#02060c" }}
      roca={{ foco: [0, 1, 9], fuerzaFoco: 1.6 * luz, ambiente: 0.03 + 0.08 * luz, luz: "#101820", niebla: "#02060c" }} />
    <Puntos n={160} caja={18} tam={0.16} color="#7fd0ff" semilla="osc" pos={[0, t * 0.15, 0]} />
  </>);
};

const Contador: React.FC<PropsToma> = ({ toma, k, t }) => {
  const e = suave(k / 0.8);
  let n = "", u = "", d = "";
  if (toma === "gancho") [n, u, d] = [`≈${Math.max(1, Math.round(11 * suave(k / 0.6)))}`, "metros", "un solo cristal"];
  if (toma === "descenso") [n, u, d] = [`≈${miles(300 * suave(k))}`, "m", "bajo tierra · Naica, México"];
  if (toma === "calor") [n, u, d] = [`≈${Math.round(20 + 30 * suave((k - 0.25) / 0.4))}`, "°C", "y más de 90 % de humedad"];
  if (toma === "crecer") [n, u, d] = [`+${miles(2000 * e)}`, "años", "para crecer 1 milímetro"];
  if (toma === "millon") [n, u, d] = [miles(1000000 * e), "años", "los más gruesos (estimado)"];
  if (toma === "bombas" && k > 0.45) [n, d] = ["2015", "la mina se inunda"];
  return n ? <Cifra n={n} u={u} d={d} t={t} color={toma === "gancho" ? ORO : "#fff"} /> : null;
};

export const cuevaCristales: Historia3D = { Escena, Contador, fuentes: "National Geographic, PNAS, ACS" };
