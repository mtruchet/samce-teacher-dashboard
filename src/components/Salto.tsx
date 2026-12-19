/**
 * El enlace «Ir al contenido», para quien usa teclado o lector de pantalla.
 *
 * Mueve el foco sin cambiar la dirección. Con el salto común, el navegador suma una entrada nueva, sin el estado de la
 * anterior, y ahí viven las páginas cargadas del historial y el camino de vuelta desde el detalle: se perdían.
 */
export function Salto({ destino }: { destino: string }) {
  return (
    <a
      className="salto"
      href={`#${destino}`}
      onClick={(e) => {
        const contenido = document.getElementById(destino);
        if (!contenido) return;
        e.preventDefault();
        contenido.tabIndex = -1;
        contenido.focus();
      }}
    >
      Ir al contenido
    </a>
  );
}
