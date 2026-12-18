import type { DemasiadosPedidos } from "../services/sesionesService";

/**
 * Qué se le dice al docente cuando el backend pide esperar (429). No «Probá de nuevo» a secas: en el acto vuelve a dar
 * lo mismo. Si el navegador pudo leer cuánto esperar se dice; si no, «unos segundos», que es lo que tarda en reponerse
 * el cupo.
 */
export function textoDeEspera({ segundos }: DemasiadosPedidos): string {
  const cuanto =
    segundos === null ? "unos segundos"
    : segundos > 60 ? "unos minutos"
    : segundos === 1 ? "un segundo"
    : `${segundos} segundos`;
  return `Hiciste muchos pedidos seguidos. Esperá ${cuanto} y probá de nuevo.`;
}
