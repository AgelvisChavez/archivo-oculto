import type { Historia3D } from "../kit3d";
import { amyArcher } from "./amyArcher";
import { belleGunness } from "./belleGunness";
import { cassieChadwick } from "./cassieChadwick";
import { cuevaCristales } from "./cuevaCristales";
import { helioSol } from "./helioSol";
import { luzDelSol } from "./luzDelSol";
import { reactorOklo } from "./reactorOklo";
import { theresaHumbert } from "./theresaHumbert";
import { tunguska } from "./tunguska";
import { tormentaSolar } from "./tormentaSolar";

// Registro: cada guion elige la suya con "historia": "<clave>".
export const HISTORIAS: Record<string, Historia3D> = {
  luzDelSol,
  cuevaCristales,
  tunguska,
  tormentaSolar,
  reactorOklo,
  helioSol,
  belleGunness,
  amyArcher,
  theresaHumbert,
  cassieChadwick,
};
