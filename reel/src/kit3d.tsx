// Piezas comunes del formato "una historia en 3D hecha con código".
import React, { useMemo } from "react";
import { useThree } from "@react-three/fiber";
import { random } from "remotion";
import * as THREE from "three";
import { SANS as fontFamily } from "./tema";

// Formato "una sola historia en 3D hecho con código": cámara siempre en movimiento,
// contadores grandes y subtítulos que se encienden palabra por palabra.
export const ORO = "#ffd54a";
export const lim = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
export const suave = (x: number) => { const k = Math.min(1, Math.max(0, x)); return k * k * (3 - 2 * k); };

export const useHalo = () => useMemo(() => {
  const c = document.createElement("canvas"); c.width = c.height = 256;
  const x = c.getContext("2d")!;
  const g = x.createRadialGradient(128, 128, 0, 128, 128, 128);
  g.addColorStop(0, "rgba(255,255,255,1)"); g.addColorStop(0.3, "rgba(255,255,255,.45)"); g.addColorStop(1, "rgba(255,255,255,0)");
  x.fillStyle = g; x.fillRect(0, 0, 256, 256);
  return new THREE.CanvasTexture(c);
}, []);

export const Brillo: React.FC<{ tam: number; color: string; fuerza?: number; pos?: [number, number, number] }> = ({ tam, color, fuerza = 1, pos = [0, 0, 0] }) => {
  const mapa = useHalo();
  return (
    <sprite position={pos} scale={[tam, tam, 1]}>
      <spriteMaterial map={mapa} color={color} opacity={fuerza} transparent depthWrite={false} blending={THREE.AdditiveBlending} />
    </sprite>
  );
};

export const Puntos: React.FC<{ n: number; caja: number; tam: number; color: string; semilla: string; pos?: [number, number, number] }> = ({ n, caja, tam, color, semilla, pos = [0, 0, 0] }) => {
  const mapa = useHalo();
  const geo = useMemo(() => {
    const a = new Float32Array(n * 3);
    for (let i = 0; i < n * 3; i++) a[i] = (random(semilla + i) - 0.5) * caja;
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(a, 3)); return g;
  }, [n, caja, semilla]);
  return (
    <points geometry={geo} position={pos}>
      <pointsMaterial map={mapa} size={tam} color={color} transparent depthWrite={false} blending={THREE.AdditiveBlending} />
    </points>
  );
};

export const Camara: React.FC<{ pos: [number, number, number]; mira?: [number, number, number] }> = ({ pos, mira = [0, 0, 0] }) => {
  const camera = useThree((s) => s.camera);
  camera.position.set(...pos); camera.lookAt(...mira); camera.updateProjectionMatrix();
  return null;
};

// Material propio creado una sola vez. Con <shaderMaterial uniforms={...}> los cambios de valor después del
// primer fotograma no llegan al material; así sí. Se usa con <primitive object={mat} attach="material" />.
export const useMaterial = (crear: () => THREE.ShaderMaterialParameters) =>
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useMemo(() => new THREE.ShaderMaterial(crear()), []);

// Material de facetas con luz direccional + linterna (foco) + niebla. Sirve para rocas, cristales, árboles…
// Se ve mejor que los colores planos y funciona con mallas normales e instanciadas.
const FACETA_V = `varying vec3 vW; varying vec3 vL; void main(){ vec4 p = vec4(position,1.0); vL = position;
#ifdef USE_INSTANCING
p = instanceMatrix*p;
#endif
vec4 w = modelMatrix*p; vW = w.xyz; gl_Position = projectionMatrix*viewMatrix*w; }`;
const FACETA_F = `uniform vec3 color; uniform vec3 color2; uniform float bandas; uniform vec3 luz; uniform vec3 dir; uniform float ambiente;
uniform vec3 foco; uniform float fuerzaFoco; uniform vec3 borde; uniform vec3 niebla; uniform float cerca; uniform float lejos;
uniform float vetas; uniform float alfa; varying vec3 vW; varying vec3 vL;
float h(vec3 p){ return fract(sin(dot(p,vec3(127.1,311.7,74.7)))*43758.5453); }
float n(vec3 p){ vec3 i=floor(p), f=fract(p); f=f*f*(3.0-2.0*f);
return mix(mix(mix(h(i),h(i+vec3(1,0,0)),f.x),mix(h(i+vec3(0,1,0)),h(i+vec3(1,1,0)),f.x),f.y),
mix(mix(h(i+vec3(0,0,1)),h(i+vec3(1,0,1)),f.x),mix(h(i+vec3(0,1,1)),h(i+vec3(1,1,1)),f.x),f.y),f.z); }
void main(){ vec3 N = normalize(cross(dFdx(vW),dFdy(vW))); vec3 V = cameraPosition - vW; float dist = length(V); V /= dist;
if(dot(N,V)<0.0) N = -N;
vec3 base = color; if(bandas>0.0) base = mix(color,color2,smoothstep(.35,.65,n(vec3(vL.x*.15,vL.y*bandas,vL.z*.15))));
base *= 1.0 - vetas + 2.0*vetas*n(vec3(vL.x*7.0,vL.y*.9,vL.z*7.0));
vec3 F = foco - vW; float d2 = dot(F,F);
float l = max(dot(N,normalize(dir)),0.0); float f = fuerzaFoco*max(dot(N,F/sqrt(d2+.001)),0.0)/(1.0+d2*.05);
vec3 c = base*(ambiente + luz*l + vec3(1.0,.9,.74)*f) + borde*pow(1.0-max(dot(N,V),0.0),2.2);
c = 1.0-exp(-c*1.9); // evita blancos quemados
c = mix(c,niebla,smoothstep(cerca,lejos,dist)); gl_FragColor = vec4(c,alfa); }`;
export type PropsFaceta = {
  color: string; color2?: string; bandas?: number; luz?: string; dir?: [number, number, number]; ambiente?: number;
  foco?: [number, number, number]; fuerzaFoco?: number; borde?: string; niebla?: string; cerca?: number; lejos?: number;
  vetas?: number; alfa?: number; dentro?: boolean;
};
const crudo = (c: string) => new THREE.Color().setStyle(c, THREE.LinearSRGBColorSpace); // el shader pinta el color tal cual
export const Faceta: React.FC<PropsFaceta> = ({
  color, color2 = color, bandas = 0, luz = "#ffffff", dir = [0.5, 0.8, 0.6], ambiente = 0.25, foco = [0, 0, 0], fuerzaFoco = 0,
  borde = "#000000", niebla = "#03040a", cerca = 20, lejos = 60, vetas = 0, alfa = 1, dentro = false,
}) => {
  const mat = useMaterial(() => ({ vertexShader: FACETA_V, fragmentShader: FACETA_F, uniforms: Object.fromEntries(["color", "color2",
    "bandas", "luz", "dir", "ambiente", "foco", "fuerzaFoco", "borde", "niebla", "cerca", "lejos", "vetas", "alfa"].map((k) => [k, { value: null as unknown }])) }));
  const u = mat.uniforms;
  Object.assign(u.color, { value: crudo(color) }); Object.assign(u.color2, { value: crudo(color2) });
  Object.assign(u.luz, { value: crudo(luz) }); Object.assign(u.borde, { value: crudo(borde) }); Object.assign(u.niebla, { value: crudo(niebla) });
  Object.assign(u.dir, { value: new THREE.Vector3(...dir) }); Object.assign(u.foco, { value: new THREE.Vector3(...foco) });
  Object.entries({ bandas, ambiente, fuerzaFoco, cerca, lejos, vetas, alfa }).forEach(([k, v]) => { u[k].value = v; });
  mat.transparent = alfa < 1; mat.depthWrite = alfa >= 1; mat.side = dentro ? THREE.BackSide : THREE.FrontSide;
  return <primitive object={mat} attach="material" />;
};

// Fondo de cielo: degradado de arriba a abajo.
export const Cielo: React.FC<{ arriba: string; abajo: string; r?: number }> = ({ arriba, abajo, r = 120 }) => {
  const mat = useMaterial(() => ({
    side: THREE.BackSide, depthWrite: false, uniforms: { a: { value: null }, b: { value: null } },
    vertexShader: "varying vec3 v; void main(){ v = normalize(position); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }",
    fragmentShader: "uniform vec3 a; uniform vec3 b; varying vec3 v; void main(){ gl_FragColor = vec4(mix(b,a,smoothstep(-.05,.55,v.y)),1.0); }",
  }));
  mat.uniforms.a.value = crudo(arriba); mat.uniforms.b.value = crudo(abajo);
  return (
    <mesh renderOrder={-5}>
      <sphereGeometry args={[r, 32, 32]} />
      <primitive object={mat} attach="material" />
    </mesh>
  );
};

type Pal = { w: string; t: number; clave?: boolean };

// Frases cortas: las palabras aún no dichas van en gris; la actual o las clave, en oro.
export const Subtitulos: React.FC<{ palabras: Pal[]; t: number }> = ({ palabras, t }) => {
  const frases: Pal[][] = [[]];
  palabras.forEach((p) => {
    const f = frases[frases.length - 1];
    f.push(p);
    if (/[.?!:]$/.test(p.w) || f.length >= 7 || (f.length >= 4 && /,$/.test(p.w))) frases.push([]);
  });
  const vivas = frases.filter((f) => f.length);
  const actual = [...vivas].reverse().find((f) => t >= f[0].t - 0.08) ?? vivas[0];
  if (!actual) return null;
  return (
    <div style={{ position: "absolute", left: 70, right: 70, bottom: 430, textAlign: "center", fontSize: 66, fontWeight: 800, lineHeight: 1.22, textShadow: "0 4px 18px #000, 0 0 40px #000a" }}>
      {actual.map((p, i) => {
        const dicha = t >= p.t;
        return <span key={i} style={{ color: !dicha ? "#ffffff66" : p.clave ? ORO : "#fff" }}>{p.w} </span>;
      })}
    </div>
  );
};


export const miles = (n: number) => Math.round(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ".");

// Dato grande arriba a la izquierda (contador).
export const Cifra: React.FC<{ n: string; u?: string; d?: string; t: number; color?: string; extra?: React.ReactNode }> = ({ n, u, d, t, color = "#fff", extra }) => (
  <div style={{ position: "absolute", left: 70, top: 260, color: "#fff", textShadow: "0 4px 24px #000c", opacity: Math.min(1, t * 4) }}>
    <div style={{ fontSize: 150, fontWeight: 800, lineHeight: 1, color, fontVariantNumeric: "tabular-nums" }}>
      {n} <span style={{ fontSize: 58, color: ORO }}>{u}</span>
    </div>
    <div style={{ fontSize: 40, fontWeight: 600 }}>{d}</div>
    {extra}
  </div>
);

export type PropsToma = { toma: string; k: number; t: number };
// Cada historia aporta su mundo 3D (Escena), sus contadores (Contador) y la línea de fuentes.
export type Historia3D = { Escena: React.FC<PropsToma>; Contador: React.FC<PropsToma>; fuentes: string; cartel?: boolean };

export { fontFamily };
