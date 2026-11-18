import { expect } from "vitest";
import { choquesConLasListas } from "./listas";

export {
  choquesConLasListas,
  LISTAS_DE_LAS_RONDAS,
  MARCADOS_EN_LA_RONDA_1,
  MARCADOS_EN_LA_RONDA_2,
  MARCADOS_EN_LA_RONDA_3,
  RECHAZADOS,
  TECNICAS,
} from "./listas";

/**
 * La forma de aplicar las listas de las rondas (listas.ts) a una pantalla en las pruebas de componentes. Todo
 * texto visible del panel (y los nombres accesibles) tiene que pasar las cinco.
 */

const espacios = (texto: string) => texto.replace(/\s+/g, " ").trim();

/**
 * Los textos de una pantalla, elemento por elemento: de cada uno, sus nodos de texto propios, con los espacios
 * colapsados; y aparte su `aria-label` y su `title`. Los nodos de texto seguidos se unen sin nada en el medio,
 * tal como se leen en pantalla (React parte «{origen}: riesgo {nivel}» en varios nodos); donde hay un elemento
 * hijo entre dos nodos, se separan con un espacio, porque ese elemento se revisa aparte. Por elemento y no el
 * `textContent` entero: pegados sin espacio, el final de un renglón y el principio del siguiente forman
 * palabras que no están en la pantalla, y los nombres accesibles no figuran en el `textContent`.
 */
export function textosPorElemento(container: Element, excluir?: string): string[] {
  const textos: string[] = [];
  for (const elemento of [container, ...container.querySelectorAll("*")]) {
    if (excluir && elemento.closest(excluir)) continue;
    let unido = "";
    let hayHijoEnElMedio = false;
    for (const nodo of elemento.childNodes) {
      if (nodo.nodeType === Node.TEXT_NODE) {
        unido += (hayHijoEnElMedio && unido ? " " : "") + (nodo.textContent ?? "");
        hayHijoEnElMedio = false;
      } else if (nodo.nodeType === Node.ELEMENT_NODE) {
        hayHijoEnElMedio = true;
      }
    }
    const propio = espacios(unido);
    if (propio) textos.push(propio);
    for (const atributo of ["aria-label", "title"]) {
      const valor = espacios(elemento.getAttribute(atributo) ?? "");
      if (valor) textos.push(valor);
    }
  }
  return textos;
}

/**
 * La marca de captura de la lista, del Sprint 3, queda fuera de la revisión de las rondas (a decisión de
 * Facundo): su elemento, y también su texto dentro del nombre del botón «Ver», que suma las marcas visibles de
 * la fila («Ver la sesión de Ana Gómez, captura incompleta»).
 */
export const MARCA_DE_CAPTURA = { excluir: ".alumno__captura", quitar: /, captura incompleta/g } as const;

/**
 * Aplica las cinco listas a cada texto de la pantalla y, si alguno choca, dice cuál y con qué. `excluir` es un
 * selector: lo que esté adentro no se mira (por ejemplo, un texto del motor que el panel muestra tal cual).
 * `quitar` saca de cada texto lo que coincida antes de revisarlo.
 */
export function expectLenguajeLlano(
  container: Element,
  { excluir, quitar }: { excluir?: string; quitar?: RegExp } = {}
): void {
  const textos = textosPorElemento(container, excluir).map((t) => (quitar ? t.replace(quitar, "") : t));
  expect(choquesConLasListas(textos)).toEqual([]);
}
