import { useCallback, useEffect, useRef, useState } from "react";
import {
  SesionVencida, traerVerificacion, verificar as pedirVerificacion, type SesionNumerada, type Verificacion,
} from "../services/sesionesService";
import { tapariaUnAlterado } from "../integridad";
import { modoDeLaRed } from "../services/relevo";
import { conLaVerificacionPropia, recordarVerificacion } from "../verificacionPropia";

/** Cada cuánto se vuelve a mirar el sello mientras la sesión no está sellada: el backend sella una vez por minuto. */
export const CADENCIA_DEL_SELLO_MS = 60_000;

export interface EstadoDeIntegridad {
  /** Lo último que se sabe. Nulo mientras no llegó, o si no se pudo traer. */
  verificacion: Verificacion | null;
  /**
   * Si la que se muestra es la que hizo este docente y la recuerda su navegador: con el relevo, el backend no le
   * muestra a nadie una verificación guardada (AU77, AU81).
   */
  propia: boolean;
  /** Si la primera consulta ya contestó, bien o mal. */
  resuelta: boolean;
  verificando: boolean;
  /**
   * Por qué el último pedido de verificar no tuvo respuesta del servidor, o null. Que la red no conteste es un
   * resultado, no esto. Un DemasiadosPedidos dice que hay que esperar antes de volver a pedir.
   */
  fallo: Error | null;
  /**
   * Si el último intento no pudo consultar la red y por eso se sigue mostrando un «Alterado» anterior del mismo sello.
   */
  sinRed: boolean;
  verificar: () => void;
}

/**
 * El estado del sello de una sesión y su verificación. Al abrir el detalle trae la última verificación, sin consultar
 * la red. Mientras la sesión no está sellada vuelve a mirar cada minuto, así el docente que se queda en la pantalla la
 * ve sellarse. Si ya terminó y el backend no dice desde cuándo se sella, no hay ningún sello que esperar y no insiste.
 *
 * Con el relevo, el backend da la sesión sellada como nunca verificada (AU77). Si este docente la verificó desde este
 * navegador, se muestra esa verificación, marcada como suya (AU81).
 */
export function useIntegridad(sesion: SesionNumerada, onVencida: () => void): EstadoDeIntegridad {
  const { examenId, id, status } = sesion;
  const [verificacion, setVerificacion] = useState<Verificacion | null>(null);
  const [propia, setPropia] = useState(false);
  const [resuelta, setResuelta] = useState(false);
  const [verificando, setVerificando] = useState(false);
  const [fallo, setFallo] = useState<Error | null>(null);
  const [sinRed, setSinRed] = useState(false);
  const alVencer = useRef(onVencida);
  const mostrada = useRef(verificacion);
  useEffect(() => {
    alVencer.current = onVencida;
    mostrada.current = verificacion;
  });

  useEffect(() => {
    const corte = new AbortController();
    let proxima: number | undefined;
    const mirar = async () => {
      let sigue = true;
      try {
        const v = await traerVerificacion(examenId, id, corte.signal);
        if (corte.signal.aborted) return;
        const recordada = modoDeLaRed() === "directo" ? null : conLaVerificacionPropia(examenId, id, v);
        setVerificacion(recordada ?? v);
        setPropia(recordada !== null);
        sigue = v.result === "pending" ||
          (v.result === "not_sealed_yet" && (status === "open" || v.seal_expected_from !== null));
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
    setSinRed(false);
    // Con la conexión directa, lo que verificó otro solo se sabe preguntando antes: el backend guarda también el intento
    // que no llega a la red, y después devuelve ese.
    const pedido = modoDeLaRed() === "directo"
      ? traerVerificacion(examenId, id, corte.signal).catch(() => null)
        .then(async (previa) => ({ v: await pedirVerificacion(examenId, id, corte.signal), previa }))
      : pedirVerificacion(examenId, id, corte.signal).then((v) => ({ v, previa: null }));
    pedido
      .then(({ v, previa }) => {
        // Con la conexión directa el backend ya la guarda y la devuelve al volver: no hace falta recordarla.
        const conRelevo = modoDeLaRed() !== "directo";
        // Lo último que se sabe de antes de este intento. Otra pestaña, u otro docente con la conexión directa, pudo
        // haber verificado después de abrir esta: su resultado es el más reciente y gana sobre el que está en pantalla.
        // Se lee antes de recordar este intento, que lo pisa.
        const ajena = conRelevo
          ? conLaVerificacionPropia(examenId, id, { ...v, result: "" })
          : previa && previa.result !== "" && previa.result !== "unavailable" ? previa : null;
        const base = ajena ?? mostrada.current;
        if (conRelevo) recordarVerificacion(examenId, id, v);
        if (tapariaUnAlterado(v, base)) {
          setVerificacion(base);
          if (ajena) setPropia(conRelevo);
          setSinRed(true);
          return;
        }
        setVerificacion(v);
        setPropia(conRelevo && v.verified_at !== null);
      }, (error: unknown) => {
        if (corte.signal.aborted) return;
        if (error instanceof SesionVencida) alVencer.current();
        else setFallo(error instanceof Error ? error : new Error(String(error)));
      })
      .finally(() => {
        enVuelo.current = null;
        if (!corte.signal.aborted) setVerificando(false);
      });
  }, [examenId, id]);

  return { verificacion, propia, resuelta, verificando, fallo, sinRed, verificar };
}
