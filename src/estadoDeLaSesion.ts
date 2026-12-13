import type { Sesion } from "./services/sesionesService";

/**
 * Cómo se llama en pantalla el estado de la sesión, en la ficha del detalle y en el historial.
 *
 * Los tres que manda el backend, cada uno con su palabra. Son las mismas que
 * usa la lista de sesiones («sin entregar», «Rindiendo ahora», «Entregó»): dos
 * pantallas del mismo dato no pueden decir cosas distintas. Van con mayúscula
 * inicial porque encabezan. Un valor que este panel todavía no conozca
 * no dice nada, porque afirmar cualquiera de los polos es peor que no mostrar
 * el rótulo.
 */
export function estadoDeLaSesion(status: Sesion["status"]): string {
  const nombres: Record<string, string> = {
    open: "Rindiendo ahora",
    closed: "Entregó",
    abandoned: "Sin entregar",
  };
  return nombres[status] ?? "";
}
