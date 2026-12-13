/**
 * Cómo se vuelve al historial después de abrir una sesión (HU07, criterio 3).
 *
 * Los controles ya están en la dirección del historial. Lo que no va en ella (cuántas páginas se veían y de qué
 * fila se salió) viaja en el estado de la entrada del navegador: el que Atrás devuelve solo, y el que las migas del
 * detalle vuelven a poner.
 */

export const RUTA_DEL_HISTORIAL = "/panel/historial";

/** El estado de una entrada del historial. */
export interface LugarEnElHistorial {
  /** Cuántas páginas de 50 se ven. */
  paginas: number;
  /** De qué sesión se salió, para devolverle el foco a su fila, y a qué altura estaba la página. */
  sesion?: number;
  y?: number;
}

/** El estado con que el historial abre el detalle de una sesión. */
export interface VueltaAlHistorial {
  /** La dirección del historial, con sus controles. */
  volverAlHistorial: string;
  lugar: LugarEnElHistorial;
}

const esObjeto = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null;

/** El lugar guardado en una entrada; la primera página si no hay nada o no se entiende. */
export function leerLugar(estado: unknown): LugarEnElHistorial {
  if (!esObjeto(estado) || !Number.isInteger(estado.paginas) || (estado.paginas as number) < 1) return { paginas: 1 };
  return {
    paginas: estado.paginas as number,
    ...(typeof estado.sesion === "number" ? { sesion: estado.sesion } : {}),
    ...(typeof estado.y === "number" ? { y: estado.y } : {}),
  };
}

/** La vuelta al historial, si al detalle se llegó desde ahí. */
export function leerVuelta(estado: unknown): VueltaAlHistorial | null {
  if (!esObjeto(estado) || typeof estado.volverAlHistorial !== "string") return null;
  if (!estado.volverAlHistorial.startsWith(RUTA_DEL_HISTORIAL)) return null;
  return { volverAlHistorial: estado.volverAlHistorial, lugar: leerLugar(estado.lugar) };
}
