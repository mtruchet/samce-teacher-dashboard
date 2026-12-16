import { useCallback, useEffect, useRef, useState } from "react";
import {
  SesionVencida, traerVerificacion, verificar as pedirVerificacion, type SesionNumerada, type Verificacion,
} from "../services/sesionesService";

/** Cada cuánto se vuelve a mirar el sello mientras la sesión no está sellada: el backend sella una vez por minuto. */
export const CADENCIA_DEL_SELLO_MS = 60_000;

export interface EstadoDeIntegridad {
  /** Lo último que se sabe. Nulo mientras no llegó, o si no se pudo traer. */
  verificacion: Verificacion | null;
  /** Si la primera consulta ya contestó, bien o mal. */
  resuelta: boolean;
  verificando: boolean;
  /**
   * Por qué el último pedido de verificar no tuvo respuesta del servidor, o null. Que la red no conteste es un
   * resultado, no esto. Un DemasiadosPedidos dice que hay que esperar antes de volver a pedir.
   */
  fallo: Error | null;
  verificar: () => void;
}

/**
 * El estado del sello de una sesión y su verificación. Al abrir el detalle trae la última verificación, sin consultar
 * la red. Mientras la sesión no está sellada vuelve a mirar cada minuto, así el docente que se queda en la pantalla la
 * ve sellarse.
 */
export function useIntegridad(sesion: SesionNumerada, onVencida: () => void): EstadoDeIntegridad {
  const { examenId, id, status } = sesion;
  const [verificacion, setVerificacion] = useState<Verificacion | null>(null);
  const [resuelta, setResuelta] = useState(false);
  const [verificando, setVerificando] = useState(false);
  const [fallo, setFallo] = useState<Error | null>(null);
  const alVencer = useRef(onVencida);
  useEffect(() => {
    alVencer.current = onVencida;
  });

  useEffect(() => {
    const corte = new AbortController();
    let proxima: number | undefined;
    const mirar = async () => {
      let sigue = true;
      try {
        const v = await traerVerificacion(examenId, id, corte.signal);
        if (corte.signal.aborted) return;
        setVerificacion(v);
        sigue = v.result === "not_sealed_yet" || v.result === "pending";
      } catch (error) {
        if (corte.signal.aborted) return;
        if (error instanceof SesionVencida) {
          alVencer.current();
          return;
        }
      }
      setResuelta(true);
      if (sigue) proxima = window.setTimeout(() => void mirar(), CADENCIA_DEL_SELLO_MS);
    };
    void mirar();
    return () => {
      corte.abort();
      window.clearTimeout(proxima);
    };
  }, [examenId, id, status]);

  // El pedido en vuelo se corta al salir de la sesión. La referencia evita además dos pedidos por un doble clic.
  const enVuelo = useRef<AbortController | null>(null);
  useEffect(() => () => enVuelo.current?.abort(), []);
  const verificar = useCallback(() => {
    if (enVuelo.current) return;
    const corte = new AbortController();
    enVuelo.current = corte;
    setVerificando(true);
    setFallo(null);
    pedirVerificacion(examenId, id, corte.signal)
      .then(setVerificacion, (error: unknown) => {
        if (corte.signal.aborted) return;
        if (error instanceof SesionVencida) alVencer.current();
        else setFallo(error instanceof Error ? error : new Error(String(error)));
      })
      .finally(() => {
        enVuelo.current = null;
        if (!corte.signal.aborted) setVerificando(false);
      });
  }, [examenId, id]);

  return { verificacion, resuelta, verificando, fallo, verificar };
}
