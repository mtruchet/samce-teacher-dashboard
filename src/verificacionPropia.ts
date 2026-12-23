import { tapariaUnAlterado } from "./integridad";
import { getStoredSession } from "./services/authService";
import type { ResultadoDeVerificacion, Verificacion } from "./services/sesionesService";

/**
 * La última verificación que hizo este docente de una sesión, guardada en su navegador (HU09, AU81).
 *
 * Con el relevo, lo que contesta la red en una verificación lo trae el navegador de quien la pidió, y el backend no se
 * la muestra a nadie al abrir el detalle (AU77, M1): la guarda sin quién la pidió. Sin esto, el docente que verificó
 * volvía al detalle y la veía «sin verificar». El panel se la recuerda solo a él, en su navegador, con la clave de la
 * sesión y la suya. Con la conexión directa no hace falta: el backend devuelve la última verificación guardada.
 *
 * Lo guardado es lo que dijo la red y cuándo, nada del alumno. La huella va para no mezclar la verificación con la de
 * otro sello de la misma sesión.
 */

const PREFIJO = "samce_verificacion";

/** Los resultados de una verificación. Los demás son el estado del sello, no algo que se haya verificado. */
const VERIFICADOS: ResultadoDeVerificacion[] = ["intact", "altered", "unavailable"];

interface Recordada {
  result: ResultadoDeVerificacion;
  reason: string | null;
  verified_at: string;
  published_at: string | null;
  sealed_after_close: boolean;
  later_analyses: boolean;
  digest: string;
}

function clave(examenId: number, sesionId: number): string | null {
  const docente = getStoredSession()?.username;
  return docente ? `${PREFIJO}:${encodeURIComponent(docente)}:${examenId}:${sesionId}` : null;
}

function leer(k: string): Recordada | null {
  try {
    const r: unknown = JSON.parse(localStorage.getItem(k) ?? "null");
    return esRecordada(r) ? r : null;
  } catch {
    return null;
  }
}

/**
 * Guarda la verificación que acaba de pedir el docente, si es una verificación de verdad. Una caída de la red no pisa
 * un «Alterado» guardado del mismo sello.
 */
export function recordarVerificacion(examenId: number, sesionId: number, v: Verificacion): void {
  const k = clave(examenId, sesionId);
  if (!k || !VERIFICADOS.includes(v.result) || !v.verified_at || !v.digest) return;
  if (tapariaUnAlterado(v, leer(k))) return;
  const r: Recordada = {
    result: v.result, reason: v.reason, verified_at: v.verified_at, published_at: v.published_at,
    sealed_after_close: v.sealed_after_close, later_analyses: v.later_analyses, digest: v.digest,
  };
  try {
    localStorage.setItem(k, JSON.stringify(r));
  } catch {
    // Sin lugar o sin permiso: se pierde el recuerdo, no la verificación.
  }
}

function esRecordada(x: unknown): x is Recordada {
  const r = x as Recordada;
  return typeof r === "object" && r !== null && VERIFICADOS.includes(r.result) && typeof r.verified_at === "string" &&
    typeof r.digest === "string" && (r.published_at === null || typeof r.published_at === "string") &&
    (r.reason === null || typeof r.reason === "string");
}

/**
 * Lo que trajo el backend, con la última verificación de este docente encima si el backend la muestra como nunca
 * verificada y es del mismo sello. Null si no hay nada que recordar.
 */
export function conLaVerificacionPropia(examenId: number, sesionId: number, v: Verificacion): Verificacion | null {
  const k = clave(examenId, sesionId);
  if (!k || v.result !== "" || !v.digest) return null;
  const r = leer(k);
  if (!r || r.digest !== v.digest) return null;
  return {
    ...v, result: r.result, reason: r.reason, verified_at: r.verified_at, published_at: r.published_at,
    sealed_after_close: r.sealed_after_close, later_analyses: r.later_analyses,
  };
}
