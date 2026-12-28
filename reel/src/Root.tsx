import { Composition } from "remotion";
import { Historia } from "./Historia";
import { Prueba3D } from "./Prueba3D";
import { calcularMetadatos, FPS, Reel, ReelProps } from "./Reel";

const ejemplo: ReelProps = {
  id: "ejemplo",
  etiqueta: "CIENCIA · DATO VERIFICADO",
  audio: "",
  total: 6,
  escenas: [
    {
      tipo: "titulo",
      inicio: 0,
      dur: 3,
      palabras: [],
      pre: "La ciencia tiene",
      titulo: "*3 problemas*",
    },
    {
      tipo: "numero",
      inicio: 3,
      dur: 3,
      palabras: [],
      clave: 1,
      subtitulo: "La *fecha*",
      numero: 66000000,
      etiqueta: "años *extintos*",
      linea: ["HACE 66 M. AÑOS", "HOY"],
    },
  ],
};

export const RemotionRoot: React.FC = () => {
  return (
    <>
      <Composition
        id="Reel"
        component={Reel}
        durationInFrames={180}
        fps={FPS}
        width={1080}
        height={1920}
        defaultProps={ejemplo}
        calculateMetadata={calcularMetadatos}
      />
      <Composition
        id="Historia"
        component={Historia}
        durationInFrames={180}
        fps={FPS}
        width={1080}
        height={1920}
        defaultProps={ejemplo}
        calculateMetadata={calcularMetadatos}
      />
      <Composition id="Prueba3D" component={Prueba3D} durationInFrames={90} fps={FPS} width={1080} height={1920} />
    </>
  );
};
