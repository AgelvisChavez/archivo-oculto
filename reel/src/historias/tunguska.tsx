import React, { useMemo } from "react";
import { interpolate, random } from "remotion";
import * as THREE from "three";
import { Brillo, Camara, Cielo, Cifra, Faceta, Historia3D, lim, miles, ORO, PropsFaceta, PropsToma, Puntos, suave } from "../kit3d";
import { Tierra } from "./luzDelSol";

// Historia: Tunguska, 1908. El bosque cae hacia afuera desde el centro y no hay cráter.
type V3 = [number, number, number];
const NIEBLA = "#2a3550";
const alto = (x: number, z: number) => Math.sin(x * 0.22) * 0.5 + Math.cos(z * 0.19 + x * 0.07) * 0.6;

const ARBOLES = (() => {
  const l: { x: number; z: number; r: number; a: number; h: number; s: number }[] = [];
  const paso = 1.15, m = 27;
  for (let i = -m; i <= m; i++) for (let j = -m; j <= m; j++) {
    const s = `${i},${j}`, x = i * paso + (random("ax" + s) - 0.5) * 0.9, z = j * paso + (random("az" + s) - 0.5) * 0.9;
    const r = Math.hypot(x, z);
    if (r < 30) l.push({ x, z, r, a: Math.atan2(z, x) + (random("aa" + s) - 0.5) * 0.28, h: 1.5 + random("ah" + s) * 1.3, s: random("as" + s) });
  }
  return l;
})();

const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), eje = new THREE.Vector3(), pos = new THREE.Vector3(), esc = new THREE.Vector3();

// onda = radio al que ya llegó el golpe de aire; pie = radio del centro donde quedan troncos parados sin ramas.
const Bosque: React.FC<{ onda?: number; pie?: number; hojas?: number; mat?: Partial<PropsFaceta>; hoja?: string; claro?: (x: number, z: number) => boolean }> = ({ onda = -1, pie = 4, hojas = 1, mat, hoja = "#2f6b45", claro }) => {
  const [gTronco, gHoja] = useMemo(() => {
    const a = new THREE.CylinderGeometry(0.035, 0.085, 1, 6).translate(0, 0.5, 0);
    const b = new THREE.ConeGeometry(0.42, 1, 7).translate(0, 0.72, 0);
    return [a, b];
  }, []);
  const refT = React.useRef<THREE.InstancedMesh>(null), refH = React.useRef<THREE.InstancedMesh>(null);
  React.useLayoutEffect(() => {
    ARBOLES.forEach((t, i) => {
      const h = claro?.(t.x, t.z) ? 0.0001 : t.h; // claro = zona sin árboles (cámara o camino)
      const golpe = suave((onda - t.r) / 3.2), centro = t.r < pie;
      const caida = centro ? 0 : golpe * (1.46 + t.s * 0.08);
      eje.set(Math.sin(t.a), 0, -Math.cos(t.a)); // perpendicular al radio: la copa cae hacia afuera
      q.setFromAxisAngle(eje, caida);
      pos.set(t.x, alto(t.x, t.z), t.z);
      refT.current!.setMatrixAt(i, m4.compose(pos, q, esc.set(h < 0.01 ? h : 1.25, h, h < 0.01 ? h : 1.25)));
      const f = h < 0.01 ? h : Math.max(0.0001, hojas * (1 - golpe * (centro ? 1 : 0.8)));
      refH.current!.setMatrixAt(i, m4.compose(pos, q, esc.set(1.25 * f, t.h * (f > 0.01 ? 1 : 0.0001), 1.25 * f)));
    });
    refT.current!.instanceMatrix.needsUpdate = true; refH.current!.instanceMatrix.needsUpdate = true;
  });
  const comun = { niebla: NIEBLA, cerca: 20, lejos: 46, ...mat };
  return (
    <group>
      <instancedMesh ref={refT} args={[gTronco, undefined, ARBOLES.length]} frustumCulled={false}><Faceta color="#b99a78" ambiente={0.4} {...comun} /></instancedMesh>
      <instancedMesh ref={refH} args={[gHoja, undefined, ARBOLES.length]} frustumCulled={false}><Faceta color={hoja} ambiente={0.35} borde="#16324a" {...comun} /></instancedMesh>
    </group>
  );
};

const Suelo: React.FC<{ color?: string; mat?: Partial<PropsFaceta> }> = ({ color = "#3d4a35", mat }) => {
  const geo = useMemo(() => {
    const g = new THREE.PlaneGeometry(110, 110, 90, 90).rotateX(-Math.PI / 2), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) p.setY(i, alto(p.getX(i), p.getZ(i)) + (random("s" + i) - 0.5) * 0.12);
    return g;
  }, []);
  return <mesh geometry={geo}><Faceta color={color} ambiente={0.35} niebla={NIEBLA} cerca={20} lejos={46} {...mat} /></mesh>;
};

const Asteroide: React.FC<{ p: V3; r: number; giro: number; fuego?: number; dir?: V3 }> = ({ p, r, giro, fuego = 0, dir = [0.7, 0.6, 0] }) => {
  const geo = useMemo(() => {
    const g = new THREE.IcosahedronGeometry(1, 3), a = g.attributes.position, v = new THREE.Vector3();
    for (let i = 0; i < a.count; i++) {
      v.fromBufferAttribute(a, i); v.multiplyScalar(0.86 + 0.28 * random(`${v.x.toFixed(2)}${v.y.toFixed(2)}${v.z.toFixed(2)}`)); a.setXYZ(i, v.x, v.y, v.z);
    }
    return g;
  }, []);
  return (
    <group position={p}>
      <mesh geometry={geo} scale={r} rotation={[giro, giro * 0.7, 0]}><Faceta color="#7d6f63" ambiente={0.3} borde={fuego ? "#ff7a1a" : "#2b3a55"} luz="#fff1dc" cerca={60} lejos={120} /></mesh>
      {fuego > 0 && Array.from({ length: 16 }, (_, i) => (
        <Brillo key={i} pos={[dir[0] * i * r * 1.1, dir[1] * i * r * 1.1, dir[2] * i * r * 1.1]} tam={r * (6 - i * 0.3)} color={i < 4 ? "#ffe9a8" : i < 9 ? "#ff9a2e" : "#c9421a"} fuerza={fuego * (1 - i / 17)} />
      ))}
    </group>
  );
};

const Onda: React.FC<{ r: number; y?: number; fuerza: number }> = ({ r, y = 0.4, fuerza }) => (
  <mesh position={[0, y, 0]} rotation={[-Math.PI / 2, 0, 0]}>
    <ringGeometry args={[Math.max(0.01, r - 1.4), r + 0.01, 90]} />
    <meshBasicMaterial color="#ffe2a8" transparent opacity={fuerza} depthWrite={false} side={THREE.DoubleSide} blending={THREE.AdditiveBlending} />
  </mesh>
);

// Aparato de temblores: rollo de papel con la línea que se va dibujando.
const Sismografo: React.FC<{ k: number; t: number }> = ({ k, t }) => {
  const n = 170, hasta = Math.floor(n * Math.min(1, k * 1.1));
  const y = (i: number) => {
    const f = i / n, golpe = f < 0.3 ? 0.05 : 1.5 * Math.exp(-(f - 0.3) * 3.2);
    return (random("sis" + i) - 0.5) * 2 * golpe;
  };
  const x = (i: number) => -2.6 + (i / n) * 5.2;
  const pt = [x(hasta), y(hasta)] as const;
  return (
    <group rotation={[-0.12, Math.sin(t * 0.5) * 0.22, 0]}>
      <mesh position={[0, 0, -0.1]}><boxGeometry args={[6, 4.4, 0.12]} /><Faceta color="#efe6d0" ambiente={0.72} luz="#554c3c" cerca={40} lejos={80} /></mesh>
      {[-1.6, -0.8, 0, 0.8, 1.6].map((l) => <mesh key={l} position={[0, l, -0.03]}><planeGeometry args={[5.8, 0.015]} /><meshBasicMaterial color="#b9a988" /></mesh>)}
      {Array.from({ length: hasta }, (_, i) => {
        const dx = x(i + 1) - x(i), dy = y(i + 1) - y(i);
        return <mesh key={i} position={[(x(i) + x(i + 1)) / 2, (y(i) + y(i + 1)) / 2, 0]} rotation={[0, 0, Math.atan2(dy, dx)]}><planeGeometry args={[Math.hypot(dx, dy) + 0.02, 0.045]} /><meshBasicMaterial color="#b3202a" /></mesh>;
      })}
      <mesh position={[pt[0] + 0.9, pt[1] - 0.55, 0.35]} rotation={[0, 0, 1.02]}><cylinderGeometry args={[0.03, 0.06, 2.1, 10]} /><Faceta color="#3a3f48" ambiente={0.5} borde="#aab6c6" /></mesh>
      <Brillo pos={[pt[0], pt[1], 0.15]} tam={0.7} color="#ff5a3a" />
      {[-3.15, 3.15].map((l) => <mesh key={l} position={[l, 0, -0.05]}><cylinderGeometry args={[0.28, 0.28, 4.9, 24]} /><Faceta color="#8a5a34" ambiente={0.45} borde="#d9a066" /></mesh>)}
    </group>
  );
};

const Caravana: React.FC<{ x: number; t: number }> = ({ x, t }) => (
  <group>
    {[0, 1.1, 2.3, 3.2].map((d, i) => {
      const px = x - d, z = 1.2, y = alto(px, z) + Math.abs(Math.sin(t * 6 + i)) * 0.05;
      return (
        <group key={i} position={[px, y, z]}>
          {i === 2
            ? <mesh position={[0, 0.28, 0]}><boxGeometry args={[0.95, 0.35, 0.5]} /><Faceta color="#8a5a34" ambiente={0.55} /></mesh>
            : (<>
              <mesh position={[0, 0.42, 0]}><capsuleGeometry args={[0.16, 0.42, 4, 10]} /><Faceta color={["#c0392b", "#d98c2b", "", "#2f6fb0"][i]} ambiente={0.55} borde="#ffffff" /></mesh>
              <mesh position={[0, 0.88, 0]}><sphereGeometry args={[0.14, 14, 14]} /><Faceta color="#4a3324" ambiente={0.6} /></mesh>
            </>)}
        </group>
      );
    })}
    <Brillo pos={[x + 0.2, alto(x, 1.2) + 0.7, 1.4]} tam={1.4} color="#ffd98a" fuerza={0.8} />
  </group>
);

const Escena: React.FC<PropsToma> = ({ toma, k, t }) => {
  const e = suave(k);
  if (toma === "gancho") {
    const g = Math.max(0, (k - 0.22) / 0.62), onda = g > 0 ? 30 * g : -1;
    return (<>
      <Camara pos={[Math.sin(k * 0.7) * 6, 19 + 3 * e, 21]} mira={[0, 0, 1]} />
      <Cielo arriba="#16213d" abajo="#5a5f7c" /><Suelo /><Bosque onda={onda} />
      <Onda r={onda + 1} fuerza={g > 0 ? 0.55 * (1 - g * 0.7) : 0} />
      <Brillo pos={[0, 6, 0]} tam={34 * suave(g * 4) * (1 - suave(g * 1.4)) + 0.01} color="#fff0c0" />
    </>);
  }
  if (toma === "bola") {
    const f = interpolate(k, [0.18, 0.74], [0, 1], lim), flash = suave((k - 0.72) / 0.06) * (1 - 0.65 * suave((k - 0.8) / 0.2));
    const p: V3 = [9 - 11 * f, 15 - 8 * f, -16];
    return (<>
      <Camara pos={[Math.sin(k) * 0.8, 2.1, 12]} mira={[0, 6.4, -8]} />
      <Cielo arriba="#1d2c55" abajo="#c9825a" />
      <Suelo mat={{ niebla: "#7d5b55" }} /><Bosque claro={(x, z) => z > 5 && Math.abs(x) < 5} mat={{ niebla: "#7d5b55", foco: p, fuerzaFoco: 3 + 14 * flash, luz: "#8a7a86" }} />
      {f > 0 && k < 0.76 && <Asteroide p={p} r={0.42} giro={t * 3} fuego={1} dir={[0.8, 0.58, 0]} />}
      <Brillo pos={[-2, 7, -16]} tam={0.01 + 46 * flash} color="#fff6da" />
    </>);
  }
  if (toma === "temblor") return (<>
    <Camara pos={[Math.sin(t * 13) * 0.05 * (k > 0.3 ? 1 : 0), 0.1, 14 - 2 * e]} />
    <Brillo pos={[0, 0, -5]} tam={22} color="#3a5da8" fuerza={0.5} />
    <Sismografo k={k} t={t} />
  </>);
  if (toma === "expedicion") {
    const nieve = 0.5 + 0.5 * Math.cos(k * 19 * Math.PI * 0.5), x = -7 + 12 * k; // pasan inviernos y veranos
    const tono = (a: string, b: string) => `#${new THREE.Color(a).lerp(new THREE.Color(b), nieve).getHexString()}`;
    return (<>
      <Camara pos={[x + 1.5, 4.4 - e, 11.5]} mira={[x - 0.8, 0.8, 0]} />
      <Cielo arriba="#35507f" abajo={tono("#d9a679", "#cfd8ea")} />
      <Suelo color={tono("#4b5e3a", "#dfe7f2")} mat={{ niebla: "#93a0b8", ambiente: 0.5 }} />
      <Bosque claro={(_, z) => z > -0.2 && z < 13} mat={{ niebla: "#93a0b8" }} hoja={tono("#2f6b45", "#a9c3cf")} />
      <Caravana x={x} t={t} />
      <Puntos n={Math.round(420 * nieve) + 1} caja={22} tam={0.2} color="#ffffff" semilla="nieve" pos={[x, 6 - ((t * 2.2) % 4), 2]} />
    </>);
  }
  if (toma === "bosque") return (<>
    <Camara pos={[interpolate(e, [0, 1], [9, 0.1]), interpolate(e, [0, 1], [3, 36]), interpolate(e, [0, 1], [13, 9])]} mira={[0, 0, interpolate(e, [0, 1], [2, 0])]} />
    <Cielo arriba="#33456e" abajo="#8d93a8" />
    <Suelo color="#55543f" mat={{ cerca: 40, lejos: 75 }} /><Bosque onda={60} hojas={0.0001} mat={{ cerca: 40, lejos: 75, ambiente: 0.5 }} />
    <Onda r={4 + 24 * suave((k - 0.45) / 0.5)} y={1.4} fuerza={k > 0.45 ? 0.35 : 0} />
  </>);
  if (toma === "centro") {
    const a = 0.3 + k * 1.3;
    return (<>
      <Camara pos={[Math.sin(a) * 11, 3.4 + e, Math.cos(a) * 11]} mira={[0, 1.2, 0]} />
      <Cielo arriba="#26345a" abajo="#a98a78" />
      <Suelo color="#4a4636" mat={{ niebla: "#6f6466" }} /><Bosque onda={60} hojas={0.0001} pie={4.2} mat={{ niebla: "#6f6466", ambiente: 0.42, luz: "#ffe0b8" }} />
      <Brillo pos={[0, 3, 0]} tam={13} color="#ffb765" fuerza={0.28} />
    </>);
  }
  if (toma === "explosion") {
    const baja = interpolate(k, [0, 0.28], [0, 1], lim), g = Math.max(0, (k - 0.28) / 0.72), onda = 32 * Math.max(0, g - 0.16) - 1;
    const p: V3 = [5 * (1 - baja), 10 + 5 * (1 - baja), 0], bola = suave(g * 6) * (1 - suave(g * 1.5));
    return (<>
      <Camara pos={[Math.sin(k * 1.1 - 0.3) * 24, 9 + 2 * e, Math.cos(k * 1.1 - 0.3) * 24]} mira={[0, 5.2, 0]} />
      <Cielo arriba="#14203f" abajo="#7a5f66" />
      <Suelo mat={{ cerca: 26, lejos: 60 }} /><Bosque onda={onda} mat={{ cerca: 26, lejos: 60, foco: [0, 10, 0], fuerzaFoco: 9 * bola }} />
      {g === 0 && <Asteroide p={p} r={0.6} giro={t * 3} fuego={1} dir={[0.72, 0.65, 0]} />}
      {g > 0 && (<>
        <mesh position={[0, 10, 0]}><sphereGeometry args={[0.5 + g * 30, 40, 30]} /><meshBasicMaterial color="#ffe6b8" transparent opacity={0.16 * (1 - g)} depthWrite={false} side={THREE.DoubleSide} /></mesh>
        <Brillo pos={[0, 10, 0]} tam={0.01 + 30 * bola} color="#fff2cc" /><Brillo pos={[0, 10, 0]} tam={0.01 + 13 * (1 - g)} color="#ff8a2a" />
        <Onda r={Math.max(0.1, onda + 1)} fuerza={onda > 0 ? 0.5 * (1 - g) : 0} />
      </>)}
    </>);
  }
  // final: la Tierra vista desde el espacio, con asteroides que pasan cerca
  return (<>
    <Camara pos={[Math.sin(k * 0.9 - 0.4) * 11, 1.5, Math.cos(k * 0.9 - 0.4) * 11 + 2]} />
    <Puntos n={350} caja={40} tam={0.15} color="#cfe3ff" semilla="esp" />
    <Tierra r={1.7} pos={[0, 0, 0]} />
    {[[2.7, 0.35, 0.2], [3.3, -0.5, 2.4], [3.9, 0.15, 4.3]].map(([r, inc, fase], i) => {
      const a = fase + t * (0.55 - i * 0.1);
      return (
        <group key={i} rotation={[inc, 0, inc * 0.8]}>
          <mesh rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[r, 0.012, 8, 140]} /><meshBasicMaterial color={ORO} transparent opacity={0.45} /></mesh>
          <Asteroide p={[Math.cos(a) * r, 0, Math.sin(a) * r]} r={0.17 + i * 0.05} giro={t} />
          <Brillo pos={[Math.cos(a) * r, 0, Math.sin(a) * r]} tam={1} color="#ffd54a" fuerza={0.35 + 0.3 * Math.sin(t * 5 + i)} />
        </group>
      );
    })}
  </>);
};

const Contador: React.FC<PropsToma> = ({ toma, k, t }) => {
  let n = "", u = "", d = "";
  if (toma === "gancho") [n, d] = ["Millones", "de árboles, un solo golpe"];
  if (toma === "bola") [n, d] = ["1908", "Siberia, 30 de junio"];
  if (toma === "temblor") [n, d] = ["Cientos", "de kilómetros más lejos"];
  if (toma === "expedicion") [n, d] = [String(1908 + Math.round(19 * k)), `${Math.round(19 * k)} años después`];
  if (toma === "bosque") [n, u, d] = [`+${miles(2000 * suave(k / 0.8))}`, "km²", "de bosque arrasado"];
  if (toma === "centro" && k > 0.55) [n, u, d] = ["0", "cráteres", "en el centro"];
  if (toma === "explosion" && k > 0.28) [n, u, d] = ["5-10", "km", "altura estimada de la explosión"];
  return n ? <Cifra n={n} u={u} d={d} t={toma === "centro" ? t - 2 : t} color={toma === "gancho" ? ORO : "#fff"} /> : null;
};

export const tunguska: Historia3D = { Escena, Contador, fuentes: "NASA, APS" };
