import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { escribirControles, hoyEnArgentina, leerControles, type ControlesDelHistorial } from "../controlesDelHistorial";

/**
 * Los controles del historial, leídos de la dirección y escritos en ella, con el mismo molde que
 * `useFiltrosDeLaDireccion`: se lee la dirección vigente de una referencia que se adelanta al navegar, porque
 * react-router confirma cada navegación un rato después y dos cambios seguidos no pueden pisarse.
 *
 * `cursos` son los que el docente puede elegir: los demás se ignoran, sin pedirle al backend algo que va a
 * rechazar.
 */
export function useControlesDelHistorial(cursos: readonly number[]) {
  const [parametros, setParametros] = useSearchParams();
  // El día se lee una vez, al entrar: si cambiara con la página abierta, la lista se volvería a pedir sola.
  const [hoy] = useState(hoyEnArgentina);
  const contexto = useMemo(() => ({ hoy, cursos }), [hoy, cursos]);
  const vigentes = useRef(parametros);
  // El control del último cambio. Cambiar otra vez el mismo reemplaza su entrada del historial del navegador:
  // una búsqueda tipeada, o una fecha escrita número por número, es un solo paso de Atrás.
  const ultimo = useRef<string | null>(null);
  useEffect(() => {
    // La dirección cambió por otro lado (Atrás): el próximo cambio deja su entrada.
    if (parametros.toString() !== vigentes.current.toString()) ultimo.current = null;
    vigentes.current = parametros;
  }, [parametros]);

  const controles = useMemo(() => leerControles(parametros, contexto), [parametros, contexto]);

  const cambiar = useCallback(
    (control: keyof ControlesDelHistorial, valor: string | number | undefined) => {
      const actuales = vigentes.current;
      const siguiente = escribirControles(actuales, { [control]: valor }, contexto);
      if (siguiente.toString() === escribirControles(actuales, {}, contexto).toString()) return;
      vigentes.current = siguiente;
      setParametros(siguiente, { replace: ultimo.current === control });
      ultimo.current = control;
    },
    [setParametros, contexto]
  );

  return { controles, hoy, cambiar };
}
