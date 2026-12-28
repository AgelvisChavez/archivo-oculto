import type { Historia3D } from "../kit3d";
import { luzDelSol } from "./luzDelSol";
import { tormentaSolar } from "./tormentaSolar";

// Registro: cada guion elige la suya con "historia": "<clave>".
export const HISTORIAS: Record<string, Historia3D> = {
  luzDelSol,
  tormentaSolar,
};
