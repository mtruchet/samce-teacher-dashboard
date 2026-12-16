import type { Formato } from "../services/sesionesService";

export const TEXTO_PREPARANDO = "Preparando el archivo…";
export const TEXTO_FALLO = "No se pudo preparar el archivo.";

/**
 * Qué lleva el archivo, en un renglón.
 *
 * El nombre, «tal como figura en el campus» y no «como se ve en el panel»: al alumno sin nombre el panel lo muestra
 * como «Alumno 41», y el archivo, que nunca lleva el identificador del campus, dice «Sin nombre registrado» (AU67).
 * Son las palabras del criterio 3 de HU08.
 */
const LO_QUE_LLEVA = "con el nombre y apellido del alumno tal como figura en el campus, su nivel de riesgo y la explicación de sus alertas.";

export function contenidoDelArchivo(unaSola: boolean, formato: Formato): string {
  if (!unaSola) return `Una fila por sesión, ${LO_QUE_LLEVA}`;
  const que = formato === "pdf" ? "La ficha de la sesión" : "Los datos de la sesión en una fila";
  return `${que}, ${LO_QUE_LLEVA}`;
}
