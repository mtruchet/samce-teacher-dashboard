import { cuantasSesiones, enCifras } from "../cifras";
import { SESIONES_TOPE } from "../services/sesionesService";

/**
 * El resultado de un filtro (D3): «16 de 245 sesiones», con N las que cumplen el filtro y M el total de la
 * evaluación. El sustantivo concuerda con M, como en el resumen: «0 de 1 sesión». Lo usan el renglón visible
 * (`ResultadoDelFiltro`) y su anuncio, así los dos dicen lo mismo.
 */
export function textoDelResultado(cuantas: number, deCuantas: number): string {
  return `${enCifras(cuantas)} de ${enCifras(deCuantas)} ${deCuantas === 1 ? "sesión" : "sesiones"}`;
}

/** «Exportar 23 sesiones», «Exportar 1 sesión». Sin nada para exportar, solo «Exportar». */
export function tituloDeLaExportacion(cuantas: number): string {
  return cuantas > 0 ? `Exportar ${cuantasSesiones(cuantas)}` : "Exportar";
}

/** Una evaluación con más sesiones de las que el backend lee: lo dicen la lista y el diálogo de exportar. */
export function textoDelTope(total: number): string {
  return `Se muestran las ${enCifras(SESIONES_TOPE)} sesiones más recientes de ${enCifras(total)}.`;
}
