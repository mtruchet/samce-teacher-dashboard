// Para devolver al docente a la fila de la que salió: los usan la lista de una evaluación y el historial.

/**
 * Si el «Ver» de una fila se ve entero: debajo de la barra del panel y del encabezado fijo de columnas de su
 * tabla, y por encima del borde inferior de la pantalla.
 */
export function aLaVista(ver: HTMLElement): boolean {
  const r = ver.getBoundingClientRect();
  const barra = parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--panel-barra")) || 0;
  const columnas = ver.closest("table")?.querySelector("thead")?.getBoundingClientRect().height ?? 0;
  return r.top >= barra + columnas && r.bottom <= window.innerHeight;
}

/** Lleva el «Ver» al centro de la pantalla, de una vez y sin deslizar. */
export function centrar(ver: HTMLElement) {
  const r = ver.getBoundingClientRect();
  window.scrollTo({ top: window.scrollY + r.top + r.height / 2 - window.innerHeight / 2, behavior: "instant" });
}
