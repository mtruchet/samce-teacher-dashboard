import { useCallback, useLayoutEffect, useRef } from "react";
import { aLaVista, centrar } from "../enfoque";

/**
 * El foco después de «Ver más sesiones» (WCAG 2.4.3), en la lista de una evaluación y en el historial. Cuando llega la
 * última página el botón desaparece y el foco caía al cuerpo de la página: quien usa el teclado volvía a empezar desde
 * arriba. En ese caso pasa al «Ver» de la primera fila nueva. Mientras el botón sigue, el foco se queda en él.
 */
export function useFocoAlVerMas(cuantas: number) {
  const boton = useRef<HTMLButtonElement>(null);
  // Cuántas filas había al pedir más, o null si no se pidió nada.
  const habia = useRef<number | null>(null);
  useLayoutEffect(() => {
    if (habia.current === null || cuantas === habia.current) return;
    const nueva = document.querySelectorAll<HTMLButtonElement>("button[data-sesion]")[habia.current];
    habia.current = null;
    if (boton.current || !nueva || document.activeElement !== document.body) return;
    if (!aLaVista(nueva)) centrar(nueva);
    nueva.focus({ preventScroll: true });
  }, [cuantas]);
  const alPedirMas = useCallback(() => {
    habia.current = cuantas;
  }, [cuantas]);
  return { boton, alPedirMas };
}
