import { useCallback, useEffect, useState } from "react";
import { clearSession } from "../services/authService";
import {
  SESIONES_POR_PAGINA, SesionVencida, traerHistorial, type Historial, type PedidoDeHistorial,
} from "../services/sesionesService";

/**
 * Las sesiones del historial para un pedido y una cantidad de páginas. Pide al entrar y cuando cambia el pedido,
 * y nada más: son sesiones terminadas, así que no se actualiza sola como la lista de una evaluación.
 *
 * Siempre se pide desde la primera, con las páginas que ya se veían: si mientras tanto terminó otra sesión, pedir
 * solo la página siguiente repetía una fila. Sin `pedido` (un rango al revés) no se pide nada.
 */
export function useHistorial(pedido: PedidoDeHistorial | null, paginas: number) {
  const [respuesta, setRespuesta] = useState<{ clave: string; historial: Historial } | null>(null);
  const [fallo, setFallo] = useState<string | null>(null);
  const [vencida, setVencida] = useState(false);
  const [intento, setIntento] = useState(0);

  // Como texto, así un pedido igual armado de nuevo no vuelve a preguntar.
  const clave = pedido ? JSON.stringify(pedido) : "";
  const vuelta = `${clave}|${paginas}|${intento}`;
  useEffect(() => {
    if (!clave) return;
    const corte = new AbortController();
    traerHistorial(JSON.parse(clave) as PedidoDeHistorial, paginas * SESIONES_POR_PAGINA, 0, corte.signal).then(
      (historial) => {
        if (corte.signal.aborted) return;
        setRespuesta({ clave: `${clave}|${paginas}`, historial });
        // Si este mismo pedido había fallado antes, ya no: al volver a él con Atrás, el aviso taparía la respuesta.
        setFallo((f) => (f === vuelta ? null : f));
      },
      (error: unknown) => {
        if (corte.signal.aborted) return;
        if (error instanceof SesionVencida) {
          // Como el panel: el ingreso vencido no queda guardado para cuando vuelva con Atrás.
          clearSession();
          setVencida(true);
        } else setFallo(vuelta);
      }
    );
    return () => corte.abort();
  }, [clave, paginas, vuelta]);

  return {
    /** La última respuesta, aunque sea de otro pedido: se sigue viendo mientras llega la nueva. */
    historial: respuesta?.historial ?? null,
    /** Si la respuesta es de lo que se está pidiendo. */
    alDia: respuesta?.clave === `${clave}|${paginas}`,
    fallo: fallo === vuelta,
    vencida,
    reintentar: useCallback(() => setIntento((n) => n + 1), []),
  };
}
