import { Check, Info, Reloj, SelloRoto, type Icon } from "./iconos";
import { fechaCorta, horaCorta } from "./eventos";
import type { Verificacion } from "./services/sesionesService";

/**
 * Qué dice el apartado «Integridad de los registros» con cada resultado (HU09). Puro, sin React, para probarlo
 * aparte.
 *
 * Solo «Alterado» dice que algo cambió, y habla de los datos guardados, nunca del alumno. Que no se haya podido
 * consultar la red no dice nada de los registros, y el texto lo aclara.
 */

export interface LecturaDeIntegridad {
  icono: Icon;
  frase: string;
  bajadas: string[];
  /** Solo los dos resultados firmes llevan un tono propio. Ninguno es el de un nivel de riesgo. */
  tono?: "integro" | "alterado";
  /** Si hay algo para verificar. Sin sello no hay con qué comparar. */
  sePuedeVerificar: boolean;
}

const cuando = (iso: string) => `el ${fechaCorta(iso)} a las ${horaCorta(iso)}`;

/** Las razones que hablan de los registros; las demás, de la referencia que quedó guardada. */
const DE_LOS_REGISTROS = ["registros_cambiados", "registros_ilegibles"];

export function leerIntegridad(v: Verificacion, ahora = Date.now()): LecturaDeIntegridad {
  const red = v.network_name ? `la ${v.network_name}` : "la red";
  switch (v.result) {
    case "intact":
      return {
        icono: Check, tono: "integro", frase: "Íntegro", sePuedeVerificar: true,
        bajadas: ["Los registros de esta sesión son los mismos que se sellaron."],
      };
    case "altered":
      return {
        icono: SelloRoto, tono: "alterado", frase: "Alterado", sePuedeVerificar: true,
        bajadas: [
          v.reason && DE_LOS_REGISTROS.includes(v.reason)
            ? "Los registros guardados cambiaron después de que se sellaron."
            : "La referencia guardada del sello no coincide con lo publicado.",
          "Habla de los datos guardados en el sistema, no de lo que hizo el alumno en el examen.",
        ],
      };
    case "unavailable":
      return {
        icono: Reloj, frase: "No se pudo consultar la red", sePuedeVerificar: v.digest !== null,
        bajadas: ["Probá más tarde. No quiere decir que los registros hayan cambiado."],
      };
    case "pending":
      return {
        icono: Reloj, frase: "Sellado en curso", sePuedeVerificar: false,
        bajadas: [`La huella de los registros ya está guardada. Falta que la confirme ${red}.`],
      };
    case "purged":
      return {
        icono: Info, frase: "Los registros de esta sesión ya no se conservan", sePuedeVerificar: false,
        bajadas: ["La huella sigue publicada."],
      };
    case "":
      return {
        icono: Info, frase: "Registros sellados", sePuedeVerificar: true,
        bajadas: [`«Verificar» comprueba que sean los mismos que se sellaron en ${red}.`],
      };
    default: {
      // Sin sellar, o un resultado que este panel no conoce: no se afirma nada.
      const desde = v.seal_expected_from;
      return {
        icono: Reloj, frase: "Todavía sin sellar", sePuedeVerificar: false,
        bajadas: [
          "Los registros se sellan después de que termina el examen, a partir de los 15 minutos y cuando está su análisis.",
          ...(desde === null ? [] : Date.parse(desde) > ahora ? [`Se sella desde las ${horaCorta(desde)}.`] : ["Se sella en cuanto esté el análisis de la sesión."]),
        ],
      };
    }
  }
}

/**
 * Si el resultado nuevo es una caída de la red y el anterior era «Alterado» del mismo sello. No haber podido consultar
 * no desmiente lo que la red ya contestó: se sigue mostrando «Alterado», aclarando que este intento no la consultó.
 */
export function tapariaUnAlterado(nueva: Pick<Verificacion, "result" | "digest">, anterior: Pick<Verificacion, "result" | "digest"> | null): boolean {
  return nueva.result === "unavailable" && anterior?.result === "altered" && anterior.digest === nueva.digest;
}

export const SIN_RED_TRAS_ALTERADO =
  "En este intento no se pudo consultar la red. Se sigue mostrando «Alterado», de una verificación anterior. Probá más tarde.";

/**
 * Los renglones chicos de una verificación: cuándo se hizo, cuándo se selló y qué conviene saber de ese sello.
 *
 * `propia`: es la que hizo este docente y la recuerda su navegador. Con el relevo, cada docente ve solo las suyas
 * (AU77, AU81), y el renglón lo aclara.
 */
export function detallesDeIntegridad(v: Verificacion, propia = false): string[] {
  const lineas: string[] = [];
  // Si la red no contestó no se verificó nada: la fecha es la del intento.
  if (v.verified_at && v.result === "unavailable") {
    lineas.push(propia ? `Lo intentaste vos ${cuando(v.verified_at)}, desde este navegador.` : `Último intento: ${cuando(v.verified_at)}.`);
  } else if (v.verified_at) {
    lineas.push(propia ? `Lo verificaste vos ${cuando(v.verified_at)}, desde este navegador.` : `Verificado ${cuando(v.verified_at)}.`);
  }
  if (v.published_at) {
    lineas.push(`Huella sellada ${cuando(v.published_at)}${v.network_name ? ` en la ${v.network_name}` : ""}.`);
    if (v.sealed_after_close) {
      lineas.push("Se selló bastante después de que terminó el examen: no dice nada de lo que pasó entre los dos momentos.");
    }
    if (!v.analysis_complete) lineas.push("Se selló sin el análisis del final del examen.");
    if (v.later_analyses) lineas.push("Hay análisis posteriores al sellado, que la huella no cubre.");
  }
  return lineas;
}

/**
 * Con el relevo, a la red le pregunta el navegador de quien verifica, y el backend cree lo que trae. No es una prueba
 * independiente de esa persona: para eso está la página de la red (docs/sealing-network.md §1 del backend).
 */
export const QUIEN_PREGUNTA =
  "La consulta a la red la hace este navegador. Una comprobación que no dependa de él se hace en la página de la red, con el documento de la sesión.";

/** Qué prueba un sello y qué no. Va siempre que haya algo sellado. */
export const ALCANCE =
  "El sello permite saber si los registros guardados cambiaron desde que se sellaron. No prueba que lo registrado sea cierto, ni dice nada de antes de esa fecha.";
