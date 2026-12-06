import { ThreeCanvas } from "@remotion/three";
import { AbsoluteFill, interpolate, useCurrentFrame, useVideoConfig } from "remotion";

// Prueba mínima de 3D en Remotion: una bomba (cuerpo + aletas) girando.
export const Prueba3D: React.FC = () => {
  const frame = useCurrentFrame();
  const { width, height } = useVideoConfig();
  const giro = interpolate(frame, [0, 90], [0, Math.PI * 2]);
  return (
    <AbsoluteFill style={{ backgroundColor: "#EEE9DF" }}>
      <ThreeCanvas width={width} height={height} camera={{ position: [0, 0, 7], fov: 40 }}>
        <ambientLight intensity={0.6} />
        <directionalLight position={[3, 4, 5]} intensity={2} />
        <group rotation={[0.3, giro, 0.2]}>
          <mesh>
            <capsuleGeometry args={[0.7, 2, 16, 32]} />
            <meshStandardMaterial color="#E3202C" metalness={0.4} roughness={0.35} />
          </mesh>
          {[0, 1, 2, 3].map((i) => (
            <mesh key={i} position={[0, -1.5, 0]} rotation={[0, (i * Math.PI) / 2, 0]}>
              <boxGeometry args={[1.8, 0.7, 0.06]} />
              <meshStandardMaterial color="#151413" metalness={0.6} roughness={0.4} />
            </mesh>
          ))}
        </group>
      </ThreeCanvas>
    </AbsoluteFill>
  );
};
