import React, { useMemo } from "react";
import { random, useCurrentFrame } from "remotion";
import * as THREE from "three";
import { Brillo, Camara, Cifra, Historia3D, ORO, PropsToma, Puntos, suave } from "../kit3d";

// Historia: la tormenta solar de 1859 que hizo funcionar telégrafos sin batería.
type V = [number, number, number];
const VERT = `varying vec3 vP; varying vec3 vN; varying vec3 vV;
void main(){ vP = normalize(position); vN = normalize(normalMatrix*normal);
vec4 mv = modelViewMatrix*vec4(position,1.0); vV = -mv.xyz; gl_Position = projectionMatrix*mv; }`;
const RUIDO = `float h(vec3 p){ return fract(sin(dot(p,vec3(127.1,311.7,74.7)))*43758.5453); }
float n(vec3 p){ vec3 i=floor(p), f=fract(p); f=f*f*(3.0-2.0*f);
return mix(mix(mix(h(i),h(i+vec3(1,0,0)),f.x),mix(h(i+vec3(0,1,0)),h(i+vec3(1,1,0)),f.x),f.y),
mix(mix(h(i+vec3(0,0,1)),h(i+vec3(1,0,1)),f.x),mix(h(i+vec3(0,1,1)),h(i+vec3(1,1,1)),f.x),f.y),f.z); }`;

// El material se crea una sola vez y se cambian sus valores en cada fotograma.
const useShader = (frag: string) => useMemo(() => new THREE.ShaderMaterial({
  vertexShader: VERT, fragmentShader: `uniform float t; uniform float k; varying vec3 vP; varying vec3 vN; varying vec3 vV; ${RUIDO} ${frag}`,
  uniforms: { t: { value: 0 }, k: { value: 0 } },
}), [frag]);

const F_SOL = `void main(){ float a = n(vP*7.0+vec3(0,t*.35,0))*.55 + n(vP*16.0-vec3(t*.5,0,0))*.3 + n(vP*36.0+vec3(0,0,t*.7))*.15;
vec3 c = mix(vec3(.55,.08,.0), vec3(1.0,.45,.03), smoothstep(.25,.55,a));
c = mix(c, vec3(1.0,.93,.55), smoothstep(.55,.82,a));
vec3 m1 = normalize(vec3(.18,.12,1.0)), m2 = normalize(vec3(-.12,.02,1.0));
float mancha = max(smoothstep(.985,.993,dot(vP,m1)+.012*n(vP*30.0)), smoothstep(.992,.997,dot(vP,m2)+.01*n(vP*40.0)));
c = mix(c, vec3(.12,.02,.0), mancha);
c *= .62 + .55*max(dot(normalize(vN), normalize(vV)), 0.0);
c += vec3(1.0,.97,.85)*k*smoothstep(.96,1.0,dot(vP,normalize(vec3(.05,.14,1.0)))+.03*n(vP*18.0+t*3.0));
gl_FragColor = vec4(c,1.0); }`;

// Tierra con óvalo de auroras: k = cuánto ha bajado desde el polo.
const F_TIERRA = `void main(){ float a = n(vP*2.4)*.65 + n(vP*6.0)*.35; vec3 c = mix(vec3(.02,.14,.4), vec3(.1,.38,.18), smoothstep(.52,.58,a));
c = mix(c, vec3(.9), smoothstep(.66,.88, n(vP*4.0+7.0+t*.03)));
float luz = max(dot(normalize(vN), normalize(vec3(.6,.25,.7))),0.0);
c *= .16 + luz;
float lat = asin(clamp(vP.y,-1.0,1.0)), limite = mix(1.25,.36,k);
float onda = .09*(n(vP*7.0+vec3(t*.8))-.5)*2.0;
float banda = exp(-pow((abs(lat)+onda-limite)/.09,2.0));
float cortina = .55+.9*n(vec3(vP.x*22.0,vP.z*22.0,t*1.6));
float manto = smoothstep(limite-.05,limite+.12,abs(lat)+onda)*.25;
c += (vec3(.15,1.0,.5)*banda + vec3(.9,.15,.45)*exp(-pow((abs(lat)+onda-limite+.11)/.06,2.0))*.7 + vec3(.1,.8,.45)*manto)*cortina*step(.001,k);
c += vec3(.2,.5,1.0)*pow(1.0-max(dot(normalize(vN),normalize(vV)),0.0),3.0);
gl_FragColor = vec4(c,1.0); }`;

const Sol: React.FC<{ r: number; pos?: V; destello?: number }> = ({ r, pos = [0, 0, 0], destello = 0 }) => {
  const f = useCurrentFrame();
  const m = useShader(F_SOL);
  m.uniforms.t.value = f / 30; m.uniforms.k.value = destello;
  return (
    <group position={pos}>
      <mesh><sphereGeometry args={[r, 96, 96]} /><primitive object={m} attach="material" /></mesh>
      <Brillo tam={r * 3.4} color="#ff8a1f" fuerza={0.6} />
      <Brillo pos={[0.05 * r, 0.14 * r, r * 1.05]} tam={r * 0.9} color="#fff6d0" fuerza={destello * 0.75} />
    </group>
  );
};

const Tierra: React.FC<{ r: number; pos?: V; aurora?: number; giro?: number }> = ({ r, pos = [0, 0, 0], aurora = 0, giro = 0 }) => {
  const f = useCurrentFrame();
  const m = useShader(F_TIERRA);
  m.uniforms.t.value = f / 30; m.uniforms.k.value = aurora;
  return (
    <group position={pos}>
      <mesh rotation={[0.35, giro + f * 0.002, 0]}><sphereGeometry args={[r, 96, 96]} /><primitive object={m} attach="material" /></mesh>
      <Brillo tam={r * 2.6} color="#3f8cff" fuerza={0.28} />
    </group>
  );
};

const Caja: React.FC<{ pos: V; dim: V; color: string; rot?: V }> = ({ pos, dim, color, rot }) => (
  <mesh position={pos} rotation={rot}><boxGeometry args={dim} /><meshStandardMaterial color={color} metalness={0.35} roughness={0.5} /></mesh>
);

const Cable: React.FC<{ puntos: V[]; color: string; r?: number }> = ({ puntos, color, r = 0.04 }) => {
  const c = useMemo(() => new THREE.CatmullRomCurve3(puntos.map((p) => new THREE.Vector3(...p))), [puntos]);
  return <mesh><tubeGeometry args={[c, 64, r, 8]} /><meshStandardMaterial color={color} emissive={color} emissiveIntensity={0.25} /></mesh>;
};

const Chispas: React.FC<{ pos: V; n?: number; alcance?: number }> = ({ pos, n = 26, alcance = 1.1 }) => {
  const f = useCurrentFrame();
  return (
    <group position={pos}>
      <Brillo tam={alcance * (0.9 + 0.5 * random("br" + Math.floor(f / 2)))} color="#9fd4ff" />
      {Array.from({ length: n }, (_, i) => {
        const vida = ((f + i * 5) % 18) / 18, c = Math.floor((f + i * 5) / 18);
        const a = random(`a${i}-${c}`) * Math.PI * 2, v = 0.4 + random(`v${i}-${c}`);
        return (
          <mesh key={i} position={[Math.cos(a) * v * vida * alcance, Math.sin(a) * v * vida * alcance - vida * vida * 0.8, 0.2]} scale={1 - vida}>
            <sphereGeometry args={[0.05, 8, 8]} /><meshBasicMaterial color={i % 3 ? "#ffe28a" : "#ffffff"} />
          </mesh>
        );
      })}
    </group>
  );
};

// Mesa con el manipulador del telégrafo y la batería con su cable suelto.
const SUELTO: V[] = [[-2.3, 0.45, 0], [-1.9, 1.0, 0.5], [-1.3, 0.6, 0.9], [-1.2, 0.1, 1.2]];
const SALIDA: V[] = [[1.3, 0.2, 0], [2.2, 0.3, -0.4], [2.6, 1.6, -0.8], [2.7, 6, -1.2]];
const PUESTO: V[] = [[-2.3, 0.45, 0], [-1.6, 0.95, 0.2], [-1.0, 0.5, 0.2], [-0.55, 0.0, 0.1]];
const Telegrafo: React.FC<{ conectada?: boolean }> = ({ conectada }) => {
  const f = useCurrentFrame();
  const golpe = Math.floor(f / 5) % 3 === 0 ? 0 : 0.12; // el manipulador teclea
  return (
    <group>
      <Caja pos={[0, -0.35, 0]} dim={[7, 0.3, 3.4]} color="#5a3418" />
      <Caja pos={[0.5, -0.05, 0]} dim={[2.2, 0.3, 1.2]} color="#8a5a2b" />
      <group position={[0.5, 0.35 + golpe, 0]} rotation={[0, 0, golpe * 0.5]}>
        <Caja pos={[0, 0, 0]} dim={[1.9, 0.14, 0.22]} color="#d9a441" />
        <mesh position={[-0.9, 0.2, 0]}><cylinderGeometry args={[0.28, 0.22, 0.2, 32]} /><meshStandardMaterial color="#17110d" /></mesh>
      </group>
      <Caja pos={[0.5, 0.18, 0]} dim={[0.25, 0.3, 0.5]} color="#b8862f" />
      {[-2.6, -2].map((x) => (
        <group key={x} position={[x, 0.15, 0]}>
          <mesh><cylinderGeometry args={[0.27, 0.27, 0.7, 32]} /><meshStandardMaterial color="#2f6f6a" roughness={0.3} /></mesh>
          <mesh position={[0, 0.42, 0]}><cylinderGeometry args={[0.07, 0.07, 0.16, 16]} /><meshStandardMaterial color="#d9a441" /></mesh>
        </group>
      ))}
      <Cable puntos={conectada ? PUESTO : SUELTO} color="#c0392b" />
      <Cable puntos={SALIDA} color="#e0a030" />
    </group>
  );
};

const Energia: React.FC<{ puntos: V[]; n: number; vel: number; tam?: number }> = ({ puntos, n, vel, tam = 0.55 }) => {
  const f = useCurrentFrame();
  const c = useMemo(() => new THREE.CatmullRomCurve3(puntos.map((p) => new THREE.Vector3(...p))), [puntos]);
  return (<>{Array.from({ length: n }, (_, i) => {
    const p = c.getPoint((((i / n + f * vel) % 1) + 1) % 1);
    return <Brillo key={i} pos={[p.x, p.y, p.z]} tam={tam} color="#6dffb0" />;
  })}</>);
};

// Cortinas de aurora: barras de luz que ondulan.
const Cortinas: React.FC = () => {
  const f = useCurrentFrame();
  return (<>{Array.from({ length: 70 }, (_, i) => {
    const x = -10.5 + i * 0.3, h = 3 + 2.5 * random("h" + i) + Math.sin(f * 0.05 + i * 0.35);
    return (
      <mesh key={i} position={[x, 2.6 + h / 2 + Math.sin(i * 0.22 + f * 0.03) * 1.1, -7 + Math.sin(i * 0.4)]}>
        <planeGeometry args={[0.34, h]} />
        <meshBasicMaterial color={i % 9 < 6 ? "#2dffa0" : "#ff4f9a"} transparent opacity={0.12 + 0.2 * random("o" + i)} depthWrite={false} blending={THREE.AdditiveBlending} />
      </mesh>
    );
  })}</>);
};

const Pueblo: React.FC = () => {
  const f = useCurrentFrame();
  return (
    <group>
      <Caja pos={[0, -3.3, -2]} dim={[30, 0.4, 14]} color="#123326" />
      {[-4, -2.2, -0.4, 1.6, 3.6].map((x, i) => {
        const h = 1 + random("casa" + i) * 0.9;
        return (
          <group key={x} position={[x, -3.1, -2 - (i % 2)]}>
            <Caja pos={[0, h / 2, 0]} dim={[1.3, h, 1]} color="#2a3550" />
            <mesh position={[0, h + 0.4, 0]} rotation={[0, Math.PI / 4, 0]}><coneGeometry args={[1.05, 0.8, 4]} /><meshStandardMaterial color="#4a2b2b" /></mesh>
            <mesh position={[0, h * 0.45, 0.51]}><planeGeometry args={[0.35, 0.4]} /><meshBasicMaterial color="#ffd27a" /></mesh>
          </group>
        );
      })}
      {Array.from({ length: 7 }, (_, i) => {
        const x = ((random("px" + i) * 10 + f * 0.025) % 10) - 5, y = 0.3 + random("py" + i) * 1.8, ala = 0.35 + 0.3 * Math.sin(f * 0.5 + i);
        return (
          <group key={i} position={[x, y, 0]}>
            {[-1, 1].map((s) => (
              <mesh key={s} position={[s * 0.16, ala * 0.15, 0]} rotation={[0, 0, s * ala]}>
                <planeGeometry args={[0.34, 0.07]} /><meshBasicMaterial color="#04070c" side={THREE.DoubleSide} />
              </mesh>
            ))}
          </group>
        );
      })}
    </group>
  );
};

const LINEA: V[] = [[-2.6, 0.9, 0], [-1.3, 0.45, 0], [0, 0.35, 0], [1.3, 0.45, 0], [2.6, 0.9, 0]];
const RAYO: V[] = [[2.7, 6, -1.2], [2.6, 1.6, -0.8], [2.2, 0.3, -0.4], [1.3, 0.2, 0]];

const Luces: React.FC = () => (<><ambientLight intensity={0.9} /><directionalLight position={[4, 7, 6]} intensity={2.2} color="#ffe6c4" /></>);

const Escena: React.FC<PropsToma> = ({ toma, k, t }) => {
  const e = suave(k);
  if (toma === "gancho") return (<>
    <Camara pos={[-1 + 1.6 * e, 3, 16 - 1.5 * e]} mira={[-0.3, 0.6, 0]} />
    <Luces />
    <Telegrafo />
    <Energia puntos={RAYO} n={9} vel={0.018} />
    <Chispas pos={[-1.2, 0.1, 1.2]} />
  </>);
  if (toma === "normal") return (<>
    <Camara pos={[1.2 - 2 * e, 3, 15.5 - e]} mira={[-0.2, 0.5, 0]} />
    <Luces />
    <Telegrafo conectada />
    <Energia puntos={[[-2.3, 0.45, 0], [-0.55, 0.0, 0.1], [1.3, 0.2, 0], [2.2, 0.3, -0.4], [2.6, 1.6, -0.8], [2.7, 6, -1.2]]} n={12} vel={0.012} />
  </>);
  if (toma === "iman") {
    const sacude = suave((k - 0.15) / 0.2), tiembla = Math.sin(t * 7) * 0.12 * sacude;
    return (<>
      <Camara pos={[0, 0.6, 15 - 1.5 * e]} mira={[0, -0.2, 0]} />
      <Tierra r={1.7} pos={[0, 0.9, 0]} giro={3.6} />
      {[2.3, 3, 3.8].map((R, i) => [-1, 1].map((l) => (
        <mesh key={R * l} position={[l * R * 0.5, 0.9, 0]} rotation={[0, 0, tiembla * l * (i + 1) * 0.5]} scale={[1, 1.15 + tiembla, 1]}>
          <torusGeometry args={[R * 0.5, 0.022, 8, 120]} /><meshBasicMaterial color="#59d8ff" transparent opacity={0.75 - i * 0.15} />
        </mesh>
      )))}
      <group position={[-6 + 3.2 * suave(k / 0.3), 0.9, 0.5]}>
        <Puntos n={260} caja={2.2} tam={0.18} color="#ff9a4a" semilla="golpe" />
        <Brillo tam={2.4} color="#ff6a2a" fuerza={0.5 * (1 - suave((k - 0.3) / 0.3))} />
      </group>
      <Cable puntos={[[-5, -1.4, 1], [0, -1.7, 1.4], [5, -1.4, 1]]} color="#e0a030" r={0.05} />
      {sacude > 0.5 && <Energia puntos={[[-5, -1.4, 1], [0, -1.7, 1.4], [5, -1.4, 1]]} n={14} vel={0.02} tam={0.7} />}
    </>);
  }
  if (toma === "linea") return (<>
    <Camara pos={[-1 + 2 * e, 1, 14]} mira={[0, -0.2, 0]} />
    <Luces />
    <Caja pos={[0, -3.1, 0]} dim={[20, 0.3, 8]} color="#14301f" />
    {[-2.6, 2.6].map((x) => (
      <group key={x}>
        <Caja pos={[x, -1, 0]} dim={[0.2, 4, 0.2]} color="#6b4423" />
        <Caja pos={[x, 0.85, 0]} dim={[0.9, 0.14, 0.14]} color="#6b4423" />
        <Caja pos={[x * 0.85, -2.4, 0.8]} dim={[1.1, 1.1, 0.9]} color="#394a6b" />
        <mesh position={[x * 0.85, -1.55, 0.8]} rotation={[0, Math.PI / 4, 0]}><coneGeometry args={[0.95, 0.65, 4]} /><meshStandardMaterial color="#6b302b" /></mesh>
      </group>
    ))}
    <Cable puntos={LINEA} color="#e0a030" />
    <Energia puntos={LINEA} n={6} vel={0.012} tam={0.8} />
    <Puntos n={200} caja={22} tam={0.14} color="#9dffca" semilla="lin" pos={[0, 8, -10]} />
  </>);
  if (toma === "sol") return (<>
    <Camara pos={[0.8 * (1 - e), 0.3, 15 - 3.5 * e]} />
    <Sol r={2.6} destello={suave((k - 0.45) / 0.15) * (1 - 0.3 * suave((k - 0.8) / 0.2))} />
  </>);
  if (toma === "viaje") {
    const d = suave(k / 0.9);
    return (<>
      <Camara pos={[0.8 - 1.6 * e, 0.5, 16]} />
      <Sol r={1.6} pos={[-2.6, 3, -4]} />
      <Tierra r={0.9} pos={[1.6, -1.8, 1]} />
      <group position={[-2.6 + 3.8 * d, 3 - 4.5 * d, -4 + 4.8 * d]} scale={0.5 + d}>
        <Puntos n={420} caja={1.9} tam={0.2} color="#ff9a4a" semilla="nube" />
        <Brillo tam={2.6} color="#ff6a2a" fuerza={0.55} />
      </group>
    </>);
  }
  if (toma === "aurora") return (<>
    <Camara pos={[0, 1.4 - e * 0.6, 10.5 - e]} mira={[0, 0.2, 0]} />
    <Tierra r={2.05} aurora={0.05 + 0.95 * suave(k / 0.75)} giro={3.6} />
  </>);
  if (toma === "noche") return (<>
    <Camara pos={[-1 + 2 * e, -0.3, 11.5 - e]} mira={[0, 0, -2]} />
    <Luces />
    <Cortinas />
    <Brillo pos={[0, 3, -12]} tam={22} color="#1f9f6a" fuerza={0.45} />
    <Pueblo />
  </>);
  if (toma === "chispas") {
    const fuego = suave((k - 0.4) / 0.25);
    return (<>
      <Camara pos={[1 - 1.4 * e, 3, 15 - e]} mira={[0.1, 0.4, 0]} />
      <Luces />
      <Telegrafo />
      <Energia puntos={RAYO} n={14} vel={0.03} />
      <Chispas pos={[1.4, 0.25, 0.1]} n={40} alcance={1.6} />
      <Caja pos={[2.3, -0.16, 0.9]} dim={[1.1, 0.04, 0.8]} color="#e9dfc4" rot={[0, 0.3, 0]} />
      {Array.from({ length: 12 }, (_, i) => {
        const v = ((t * 1.3 + random("ll" + i)) % 1);
        return <Brillo key={i} pos={[2.3 + (random("lx" + i) - 0.5) * 0.7, v * 1.1, 0.95]} tam={(1 - v) * 0.8 * fuego} color={i % 2 ? "#ff6a1f" : "#ffc43d"} fuerza={fuego} />;
      })}
    </>);
  }
  return (<>
    <Camara pos={[Math.sin(k * 1.2) * 2.5, 0.8, 9.5 + 2 * e]} />
    <Tierra r={2} aurora={0.6 * suave((k - 0.45) / 0.4)} giro={3.6} />
    {Array.from({ length: 5 }, (_, i) => {
      const a = t * 0.35 + (i / 5) * Math.PI * 2, r = 2.45 + (i % 2) * 0.3;
      return (
        <group key={i} position={[Math.cos(a) * r, Math.sin(a) * r * 0.35 * (i % 2 ? -1 : 1), Math.sin(a) * r]} rotation={[0.4, -a, 0.2]}>
          <mesh><boxGeometry args={[0.18, 0.18, 0.26]} /><meshBasicMaterial color="#d8dde8" /></mesh>
          {[-1, 1].map((s) => <mesh key={s} position={[s * 0.27, 0, 0]}><boxGeometry args={[0.32, 0.14, 0.02]} /><meshBasicMaterial color="#3f7bff" /></mesh>)}
        </group>
      );
    })}
    <Puntos n={350} caja={30} tam={0.14} color="#cfe3ff" semilla="fin" />
  </>);
};

const Contador: React.FC<PropsToma> = ({ toma, k, t }) => {
  let n = "", u = "", d = "";
  if (toma === "gancho") [n, d] = ["0", "baterías conectadas"];
  if (toma === "linea") [n, d] = ["1859", "Boston ⇄ Portland"];
  if (toma === "viaje") [n, u, d] = ["<1", "día", "del Sol a la Tierra"];
  if (toma === "aurora") [n, d] = ["Cuba", "hasta ahí llegaron las auroras"];
  if (toma === "iman") [n, d] = ["Imán", "el de la Tierra, sacudido"];
  if (!n) return null;
  // el primer dato se ve desde el primer fotograma
  return <Cifra n={n} u={u} d={d} t={toma === "gancho" ? 1 : t} color={toma === "gancho" || k > 0.6 ? ORO : "#fff"} />;
};

export const tormentaSolar: Historia3D = { Escena, Contador, fuentes: "NOAA, History.com" };
