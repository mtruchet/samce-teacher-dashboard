import type { Descarga } from "./services/sesionesService";

/**
 * Le da al navegador un archivo para guardar. El pedido lleva el ingreso en una cabecera, así que no puede ser un
 * enlace común: se trae primero y se ofrece con un enlace que dura un instante.
 */
export function descargar({ nombre, contenido }: Pick<Descarga, "nombre" | "contenido">): void {
  const direccion = URL.createObjectURL(contenido);
  const enlace = document.createElement("a");
  enlace.href = direccion;
  enlace.download = nombre;
  document.body.append(enlace);
  enlace.click();
  enlace.remove();
  // En la vuelta siguiente: algunos navegadores leen la dirección después del clic.
  window.setTimeout(() => URL.revokeObjectURL(direccion), 0);
}
