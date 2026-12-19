import { ZONA_HORARIA } from "./eventos";
import { normalizarBusqueda } from "./filtrosDeLaDireccion";

/**
 * Los controles del historial (HU07) tal como viven en la dirección de la página: `desde`, `hasta`, `q` y
 * `curso`. Como los filtros de la lista (`filtrosDeLaDireccion.ts`), sobreviven a la recarga, al botón Atrás y a
 * la vuelta desde el detalle. No usa React: el gancho `useControlesDelHistorial` lo conecta con la navegación.
 *
 * Lo predeterminado no se escribe: los últimos 90 días, sin búsqueda y con todos los cursos. Un valor que no se
 * conoce (una fecha que no existe, un curso que no es del docente) se ignora y queda el predeterminado.
 */

/** Cuántos días para atrás muestra el historial si el docente no elige otra fecha. */
export const DIAS_DEL_HISTORIAL = 90;

/** Los parámetros de la dirección, en el orden en que se escriben. */
const PARAMETROS = ["desde", "hasta", "q", "curso"] as const;

export interface ControlesDelHistorial {
  /** Día de Argentina, «AAAA-MM-DD». Siempre hay uno. */
  desde: string;
  hasta: string;
  q?: string;
  curso?: number;
}

/** Lo que hace falta para leer los controles: qué día es hoy y qué cursos puede elegir el docente. */
export interface Contexto {
  hoy: string;
  cursos: readonly number[];
}

/**
 * El día de hoy en Argentina, «AAAA-MM-DD», esté donde esté el navegador: el backend corta los días con esa
 * hora. El formato sueco es el que escribe la fecha así.
 */
export function hoyEnArgentina(ahora = new Date()): string {
  return ahora.toLocaleDateString("sv-SE", { timeZone: ZONA_HORARIA });
}

/** El día que cae `dias` antes de `dia`. Se cuenta en UTC, donde todos los días duran lo mismo. */
export function diasAntes(dia: string, dias: number): string {
  const fecha = new Date(`${dia}T00:00:00Z`);
  fecha.setUTCDate(fecha.getUTCDate() - dias);
  return fecha.toISOString().slice(0, 10);
}

/**
 * Si es un día que existe, entre los años que admite el backend (2000 a 2999). Mientras se teclea el año, el
 * navegador va dando «0002-09-21», «0020-09-21»…: son fechas completas, y sin el límite se buscaba con ellas.
 */
export function esDia(valor: string | null | undefined): valor is string {
  if (!valor || !/^2\d{3}-\d{2}-\d{2}$/.test(valor)) return false;
  const fecha = new Date(`${valor}T00:00:00Z`);
  // «2026-02-31» no falla: Date lo corre a marzo. Por eso se compara con lo que quedó.
  return !Number.isNaN(fecha.getTime()) && fecha.toISOString().slice(0, 10) === valor;
}

/** Los controles que dice la dirección, con lo predeterminado donde no dice nada o dice algo que no vale. */
export function leerControles(parametros: URLSearchParams, { hoy, cursos }: Contexto): ControlesDelHistorial {
  const desde = parametros.get("desde");
  const hasta = parametros.get("hasta");
  const curso = parametros.get("curso");
  return {
    desde: esDia(desde) ? desde : diasAntes(hoy, DIAS_DEL_HISTORIAL),
    hasta: esDia(hasta) ? hasta : hoy,
    q: normalizarBusqueda(parametros.get("q")),
    curso: cursos.find((id) => String(id) === curso),
  };
}

/** La dirección nueva después de cambiar algunos controles. Lo predeterminado no se escribe. */
export function escribirControles(
  actuales: URLSearchParams,
  parciales: Partial<ControlesDelHistorial>,
  contexto: Contexto
): URLSearchParams {
  const nuevos = { ...leerControles(actuales, contexto), ...parciales };
  const porOmision = leerControles(new URLSearchParams(), contexto);
  const siguiente = new URLSearchParams();
  for (const p of PARAMETROS) {
    const valor = p === "q" ? normalizarBusqueda(nuevos.q) : nuevos[p];
    if (valor !== undefined && valor !== porOmision[p]) siguiente.set(p, String(valor));
  }
  return siguiente;
}
