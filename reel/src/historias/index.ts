import type { Historia3D } from "../kit3d";
import { cuevaCristales } from "./cuevaCristales";
import { luzDelSol } from "./luzDelSol";
import { reactorOklo } from "./reactorOklo";
import { tunguska } from "./tunguska";
import { tormentaSolar } from "./tormentaSolar";

// Registro: cada guion elige la suya con "historia": "<clave>".
export const HISTORIAS: Record<string, Historia3D> = {
  luzDelSol,
  cuevaCristales,
  tunguska,
  tormentaSolar,
  reactorOklo,
};
