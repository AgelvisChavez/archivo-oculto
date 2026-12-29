import React, { useMemo } from "react";
import { interpolate, random, useCurrentFrame } from "remotion";
import * as THREE from "three";
import { Brillo, Camara, Cifra, Historia3D, lim, miles, ORO, PropsToma, Puntos, suave } from "../kit3d";

// Historia: el viaje de la luz del Sol hasta tu ojo (modelo a copiar para las demás).
const VERT = `varying vec3 vP; varying vec3 vN; varying vec3 vV;
void main(){ vP = normalize(position); vN = normalize(normalMatrix*normal);
vec4 mv = modelViewMatrix*vec4(position,1.0); vV = -mv.xyz; gl_Position = projectionMatrix*mv; }`;
const RUIDO = `float h(vec3 p){ return fract(sin(dot(p,vec3(127.1,311.7,74.7)))*43758.5453); }
float n(vec3 p){ vec3 i=floor(p), f=fract(p); f=f*f*(3.0-2.0*f);
return mix(mix(mix(h(i),h(i+vec3(1,0,0)),f.x),mix(h(i+vec3(0,1,0)),h(i+vec3(1,1,0)),f.x),f.y),
mix(mix(h(i+vec3(0,0,1)),h(i+vec3(1,0,1)),f.x),mix(h(i+vec3(0,1,1)),h(i+vec3(1,1,1)),f.x),f.y),f.z); }`;
const SOL = `uniform float t; uniform float escala; varying vec3 vP; varying vec3 vN; varying vec3 vV; ${RUIDO}
void main(){ vec3 p = vP*escala;
float a = n(p+vec3(0,t*.35,0))*.55 + n(p*2.3-vec3(t*.5,0,0))*.3 + n(p*5.1+vec3(0,0,t*.7))*.15;
vec3 c = mix(vec3(.55,.08,.0), vec3(1.0,.45,.03), smoothstep(.25,.55,a));
c = mix(c, vec3(1.0,.93,.55), smoothstep(.55,.82,a));
float borde = max(dot(normalize(vN), normalize(vV)), 0.0);
c *= .62 + .55*borde; gl_FragColor = vec4(c,1.0); }`;

const Sol: React.FC<{ r: number; pos?: [number, number, number]; escala?: number }> = ({ r, pos = [0, 0, 0], escala = 7 }) => {
  const f = useCurrentFrame();
  const u = useMemo(() => ({ t: { value: 0 }, escala: { value: escala } }), [escala]);
  u.t.value = f / 30;
  return (
    <group position={pos}>
      <mesh rotation={[0, f * 0.002, 0]}>
        <sphereGeometry args={[r, 96, 96]} />
        <shaderMaterial vertexShader={VERT} fragmentShader={SOL} uniforms={u} />
      </mesh>
      <Brillo tam={r * 3.6} color="#ff8a1f" fuerza={0.75} />
    </group>
  );
};

// Camino en zigzag de la energía: cada choque la manda hacia otro lado, subiendo muy poco.
const camino = (() => {
  const p: THREE.Vector3[] = [new THREE.Vector3(0, -3.2, 0)];
  for (let i = 1; i <= 160; i++) {
    const v = p[i - 1];
    p.push(new THREE.Vector3(
      THREE.MathUtils.clamp(v.x + (random("x" + i) - 0.5) * 1.5, -2.2, 2.2),
      -3.2 + (i / 160) * 6.4 + (random("y" + i) - 0.5) * 0.9,
      THREE.MathUtils.clamp(v.z + (random("z" + i) - 0.5) * 1.5, -2, 2)));
  }
  return p;
})();

const Zigzag: React.FC<{ paso: number }> = ({ paso }) => {
  const i = Math.min(camino.length - 2, Math.floor(paso));
  const actual = camino[i].clone().lerp(camino[i + 1], Math.min(1, paso - i));
  const cola = [...camino.slice(Math.max(0, i - 14), i + 1), actual];
  return (
    <group>
      {cola.slice(1).map((b, k) => {
        const a = cola[k], d = b.clone().sub(a);
        const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize());
        return (
          <mesh key={k} position={a.clone().add(b).multiplyScalar(0.5)} quaternion={q}>
            <cylinderGeometry args={[0.022, 0.022, d.length(), 6]} />
            <meshBasicMaterial color="#ffe28a" transparent opacity={(k + 1) / cola.length} />
          </mesh>
        );
      })}
      <mesh position={actual}><sphereGeometry args={[0.11, 24, 24]} /><meshBasicMaterial color="#ffffff" /></mesh>
      <Brillo pos={[actual.x, actual.y, actual.z]} tam={1.3} color="#ffd54a" />
    </group>
  );
};

const Atomos: React.FC = () => {
  const f = useCurrentFrame();
  return (
    <group rotation={[0, f * 0.003, 0]}>
      {Array.from({ length: 90 }, (_, i) => (
        <mesh key={i} position={[(random("a" + i) - 0.5) * 7, (random("b" + i) - 0.5) * 10, (random("c" + i) - 0.5) * 6]}>
          <sphereGeometry args={[0.07 + random("d" + i) * 0.09, 16, 16]} />
          <meshStandardMaterial color="#ff7a2a" emissive="#c2320a" emissiveIntensity={0.8} />
        </mesh>
      ))}
    </group>
  );
};

export const Tierra: React.FC<{ r: number; pos: [number, number, number] }> = ({ r, pos }) => {
  const f = useCurrentFrame();
  const u = useMemo(() => ({}), []);
  return (
    <group position={pos}>
      <mesh rotation={[0.3, f * 0.006, 0]}>
        <sphereGeometry args={[r, 72, 72]} />
        <shaderMaterial uniforms={u} vertexShader={VERT} fragmentShader={`varying vec3 vP; varying vec3 vN; varying vec3 vV; ${RUIDO}
void main(){ float a = n(vP*2.4)*.65 + n(vP*6.0)*.35; vec3 c = mix(vec3(.02,.16,.45), vec3(.12,.45,.2), smoothstep(.52,.58,a));
c = mix(c, vec3(.95), smoothstep(.62,.85, n(vP*4.0+7.0)));
float luz = max(dot(normalize(vN), normalize(vec3(.5,.35,.8))),0.0);
float aro = pow(1.0-max(dot(normalize(vN),normalize(vV)),0.0),3.0);
gl_FragColor = vec4(c*(.18+luz) + vec3(.2,.5,1.0)*aro, 1.0); }`} />
      </mesh>
      <Brillo tam={r * 2.7} color="#3f8cff" fuerza={0.35} />
    </group>
  );
};

const Ojo: React.FC<{ k: number }> = ({ k }) => (
  <group>
    <mesh><circleGeometry args={[2.3, 96]} /><meshBasicMaterial color="#0d3b52" /></mesh>
    {Array.from({ length: 180 }, (_, i) => {
      const a = (i / 180) * Math.PI * 2, l = 0.9 + random("fib" + i) * 0.55;
      return (
        <mesh key={i} position={[Math.cos(a) * (0.8 + l / 2), Math.sin(a) * (0.8 + l / 2), 0.02]} rotation={[0, 0, a - Math.PI / 2]}>
          <planeGeometry args={[0.035, l]} />
          <meshBasicMaterial color={["#2fb3c9", "#7fe0d8", "#c9a24a", "#167a9c"][i % 4]} />
        </mesh>
      );
    })}
    <mesh position={[0, 0, 0.05]}><circleGeometry args={[0.95 - 0.25 * k, 64]} /><meshBasicMaterial color="#020305" /></mesh>
    <mesh position={[0, 0, 0.04]}><torusGeometry args={[2.3, 0.08, 16, 120]} /><meshBasicMaterial color="#06222f" /></mesh>
    <Brillo pos={[0.35, 0.4, 0.2]} tam={0.6} color="#ffffff" />
  </group>
);

// k = avance de la toma (0..1), t = segundos dentro de la toma
const Escena: React.FC<{ toma: string; k: number; t: number }> = ({ toma, k, t }) => {
  const e = suave(k);
  if (toma === "gancho") return (<>
    <Camara pos={[0, 0.4, 13 - 3.5 * e]} />
    <Sol r={2.3} pos={[0, 0.6, 0]} />
    <Puntos n={14} caja={0.5} tam={0.35} color="#fff2b0" semilla="hilo" pos={[0, -2.6 - e, 4]} />
  </>);
  if (toma === "nucleo") return (<>
    <Camara pos={[0, 0, interpolate(k, [0, 1], [11, 6])]} />
    {[3.4, 2.6, 1.8].map((r, i) => (
      <mesh key={r} rotation={[0, t * 0.1 * (i + 1), 0]}>
        <sphereGeometry args={[r, 40, 40, 0, Math.PI * 2, 0, Math.PI]} />
        <meshBasicMaterial color={["#7a1c05", "#c2410c", "#f97316"][i]} wireframe transparent opacity={0.22 + i * 0.1} />
      </mesh>
    ))}
    <Sol r={0.95} escala={4} />
    <Puntos n={260} caja={5} tam={0.16} color="#ffd27a" semilla="nuc" />
  </>);
  if (toma === "rebote" || toma === "tiempo") {
    const paso = toma === "rebote" ? 2 + k * 30 : 32 + e * 127;
    const i = Math.floor(paso), p = camino[i].clone().lerp(camino[Math.min(160, i + 1)], paso - i), y = p.y;
    const sigue = toma === "rebote" ? 0.9 : 0.75; // la cámara persigue la energía
    const giro = toma === "rebote" ? k * 0.8 : 0.8 + k * 1.6;
    const lejos = toma === "rebote" ? 7.5 : 11;
    const cy = toma === "rebote" ? y : y * (1 - e * 0.6);
    return (<>
      <Camara pos={[p.x * sigue + Math.sin(giro) * lejos, cy, p.z * sigue + Math.cos(giro) * lejos]} mira={[p.x * sigue, cy, p.z * sigue]} />
      <ambientLight intensity={0.7} /><pointLight position={[0, 0, 0]} intensity={30} color="#ffb257" />
      <Atomos />
      <Zigzag paso={paso} />
    </>);
  }
  if (toma === "superficie") return (<>
    <Camara pos={[0, interpolate(e, [0, 1], [0, 2.2]), 8.5]} mira={[0, interpolate(e, [0, 1], [-1, 1.5]), 0]} />
    <Sol r={9} pos={[0, -11, -3]} escala={22} />
    <Puntos n={200} caja={12} tam={0.12} color="#ffffff" semilla="sup" />
    <Brillo pos={[0, -2 + suave((k - 0.35) / 0.65) * 6, 1]} tam={1.6} color="#fff0a8" />
  </>);
  if (toma === "espacio") return (<>
    <Camara pos={[0.6 * Math.sin(k * 2), 1, 8]} />
    <Sol r={1.3} pos={[0, -2 - e * 3, -4 - e * 18]} />
    <Puntos n={350} caja={30} tam={0.14} color="#cfe3ff" semilla="est" pos={[0, 0, ((t * 9) % 15) - 7]} />
    <mesh position={[-2.6, 1.2, interpolate(k, [0, 0.55], [-16, 9], lim)]}><sphereGeometry args={[0.35, 32, 32]} /><meshBasicMaterial color="#8d8378" /></mesh>
    <mesh position={[2.7, -0.4, interpolate(k, [0.25, 0.85], [-16, 9], lim)]}><sphereGeometry args={[0.6, 32, 32]} /><meshBasicMaterial color="#d8a657" /></mesh>
    <Tierra r={1.1} pos={[0, 3.6 - e * 2.2, -22 + e * 23]} />
    <mesh position={[0, -0.9, 3]}><sphereGeometry args={[0.1, 24, 24]} /><meshBasicMaterial color="#fff" /></mesh>
    <Brillo pos={[0, -0.9, 3]} tam={1.5} color="#ffd54a" />
  </>);
  if (toma === "ojo") {
    const llega = suave(k / 0.3);
    return (<>
      <Camara pos={[0, 0, 11 - 3 * e]} />
      <Ojo k={suave((k - 0.3) / 0.4)} />
      <Brillo pos={[4 * (1 - llega), 5 * (1 - llega), 0.5]} tam={1.8 - llega} color="#ffd54a" fuerza={k < 0.45 ? 1 : 0} />
    </>);
  }
  return (<>
    <Camara pos={[Math.sin(k * 0.8) * 3, 0.5, 11 + 5 * e]} />
    <Sol r={1.7} pos={[0, 0.8, 0]} />
    <Tierra r={0.5} pos={[2 - k, -2.8, 3]} />
    <Puntos n={400} caja={40} tam={0.16} color="#cfe3ff" semilla="fin" />
  </>);
};

const Contador: React.FC<PropsToma> = ({ toma, k, t }) => {
  let n = "", u = "", d = "";
  const e = suave(k / 0.8);
  if (toma === "gancho") [n, d] = ["☀", "la luz de hoy es muy vieja"];
  if (toma === "nucleo") [n, u, d] = [miles(15000000 * e), "°C", "centro del Sol"];
  if (toma === "rebote") [n, u, d] = ["≈1", "cm", "lo que avanza antes de chocar"];
  if (toma === "tiempo") [n, u, d] = [miles(100 + 19900 * suave(k)), "años", "y sigue dentro del Sol"];
  if (toma === "espacio") {
    const s = Math.round(500 * suave(k / 0.85));
    [n, u, d] = [`${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`, "min", "del Sol a la Tierra"];
  }
  if (toma === "final") [n, u, d] = ["8:20", "min", "lo último del viaje"];
  if (!n) return null;
  const eventos = [["era de hielo", 0.34], ["escritura", 0.55], ["pirámides", 0.7]] as const;
  return (
    <Cifra n={n} u={u} d={d} t={t} color={toma === "gancho" ? ORO : "#fff"}
      extra={toma === "tiempo" && eventos.filter(([, a]) => k >= a).map(([nombre]) => (
        <div key={nombre} style={{ fontSize: 50, fontWeight: 800, color: ORO, marginTop: 18 }}>✓ {nombre}</div>
      ))} />
  );
};

export const luzDelSol: Historia3D = { Escena, Contador, fuentes: "OpenStax, UCAR" };
