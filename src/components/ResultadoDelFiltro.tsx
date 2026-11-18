import { textoDelResultado } from "./textoDelResultado";
import "./ResultadoDelFiltro.css";

interface Props {
  /** Si la dirección tiene un filtro. Sin filtro el renglón queda vacío, pero sigue ocupando su lugar. */
  conFiltro: boolean;
  /** Cuántas sesiones cumplen el filtro en toda la evaluación (X-Total-Count). Null mientras no se sabe. */
  cuantas: number | null;
  /** Cuántas sesiones tiene la evaluación, sin filtro: el total del resumen de la misma respuesta. */
  deCuantas: number;
  /**
   * La vista pedida no llegó y el canal está sin conexión: lo que se ve abajo es la vista anterior. El renglón lo
   * dice en lugar de la cifra, que todavía no se sabe.
   */
  sinTraer?: boolean;
  /** Borra los filtros y conserva el orden. */
  onQuitar: () => void;
}

/** Lo que dice el renglón mientras la vista pedida no se pudo traer (QA1-2). */
export const TEXTO_SIN_TRAER = "Todavía no se pudo traer esta búsqueda. Abajo se ve la anterior.";

/**
 * El renglón del resultado de un filtro, debajo de la barra: «N de M sesiones» y «Quitar filtros».
 *
 * Está siempre, con o sin filtro, y mide lo mismo: si apareciera solo con un filtro, la lámina de control
 * crecía al tocar una tarjeta y todo lo de abajo bajaba un renglón, justo cuando el docente iba a mirar la
 * lista. Sin filtro va vacío y oculto para los lectores de pantalla: «N sesiones» sin filtro no dice nada que
 * el resumen no diga.
 *
 * Es el único lugar con el total de la evaluación filtrada y el único «Quitar filtros» de la pantalla: está
 * a la vista siempre que hay un filtro, no solo cuando no coincide ninguna sesión. Mientras la respuesta
 * del filtro no llegó, la cifra no se muestra (mostrar la del pedido anterior daba «M de M»), pero su lugar
 * sí, así «Quitar filtros» no se corre cuando llega. Ese lugar mide lo que la cifra más larga posible, «M de M
 * sesiones», y no un ancho fijo: así el botón queda pegado a la cifra, con el hueco del renglón. No es una región viva: el anuncio va aparte, una vez por
 * vista (`AnuncioVivo`).
 *
 * Si la vista pedida no llega porque el canal está sin conexión, el renglón dice que lo de abajo es la vista
 * anterior: sin eso, la tarjeta marcada y la lista sin filtrar se contradecían sin explicación. Tampoco se
 * anuncia: el corte ya lo anuncia el pulso.
 */
export function ResultadoDelFiltro({ conFiltro, cuantas, deCuantas, sinTraer = false, onQuitar }: Props) {
  if (!conFiltro && !sinTraer) return <div className="control__resultado" aria-hidden="true" />;
  const texto = sinTraer ? TEXTO_SIN_TRAER : cuantas !== null ? textoDelResultado(cuantas, deCuantas) : null;
  return (
    <div className="control__resultado">
      <p className="control__cifra cifra" aria-hidden={texto === null || undefined}>
        <span className="control__cifra-texto">{texto}</span>
        {/* El molde del lugar: la cifra más larga que puede haber («M de M sesiones»), invisible y debajo del
            texto. Con 17ch fijos el lugar era más ancho que la cifra y el botón quedaba lejos, suelto. */}
        <span className="control__cifra-molde" aria-hidden="true">
          {textoDelResultado(deCuantas, deCuantas)}
        </span>
      </p>
      {conFiltro ? (
        <button type="button" className="boton-texto" onClick={onQuitar}>
          Quitar filtros
        </button>
      ) : null}
    </div>
  );
}
