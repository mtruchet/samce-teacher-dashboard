import type { Formato } from "../services/sesionesService";

export const TEXTO_PREPARANDO = "Preparando el archivo…";
export const TEXTO_FALLO = "No se pudo preparar el archivo.";

/** Qué lleva el archivo, en un renglón. */
export function contenidoDelArchivo(unaSola: boolean, formato: Formato): string {
  if (!unaSola) {
    return "Una fila por sesión, con el nombre del alumno, su nivel de riesgo y la explicación de sus alertas, como se ven en el panel.";
  }
  const que = formato === "pdf" ? "La ficha de la sesión" : "Los datos de la sesión en una fila";
  return `${que}, con el nombre del alumno, su nivel de riesgo y la explicación de sus alertas, como se ven en el panel.`;
}
