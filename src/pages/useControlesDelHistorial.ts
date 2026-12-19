import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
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
  const navigate = useNavigate();
  // El día se lee al entrar y cada vez que el docente usa un control, no con un reloj: si cambiara solo, la lista se
  // volvería a pedir sola. Con la página abierta de un día para el otro, la búsqueda dejaba afuera lo de hoy.
  const [hoy, setHoy] = useState(hoyEnArgentina);
  const contexto = useMemo(() => ({ hoy, cursos }), [hoy, cursos]);
  const vigentes = useRef(parametros);
  // El control del último cambio. Cambiar otra vez el mismo reemplaza su entrada del historial del navegador:
  // una búsqueda tipeada, o una fecha escrita número por número, es un solo paso de Atrás.
  const ultimo = useRef<string | null>(null);
  // La dirección de la entrada anterior a la de ese control, para volver a ella si el docente deshace el cambio.
  const anterior = useRef(parametros);
  useEffect(() => {
    // La dirección cambió por otro lado (Atrás): el próximo cambio deja su entrada.
    if (parametros.toString() !== vigentes.current.toString()) ultimo.current = null;
    vigentes.current = parametros;
  }, [parametros]);

  const controles = useMemo(() => leerControles(parametros, contexto), [parametros, contexto]);

  const cambiar = useCallback(
    (control: keyof ControlesDelHistorial, valor: string | number | undefined) => {
      const contexto = { hoy: hoyEnArgentina(), cursos };
      setHoy(contexto.hoy);
      const actuales = vigentes.current;
      const siguiente = escribirControles(actuales, { [control]: valor }, contexto);
      if (siguiente.toString() === escribirControles(actuales, {}, contexto).toString()) return;
      const elMismo = ultimo.current === control;
      if (elMismo && siguiente.toString() === escribirControles(anterior.current, {}, contexto).toString()) {
        // Quedó como antes de tocarlo (borró la búsqueda, volvió a «Todos»): reemplazar dejaba dos entradas iguales
        // seguidas y un Atrás que no hacía nada.
        vigentes.current = anterior.current;
        ultimo.current = null;
        navigate(-1);
        return;
      }
      if (!elMismo) anterior.current = actuales;
      vigentes.current = siguiente;
      setParametros(siguiente, { replace: elMismo });
      ultimo.current = control;
    },
    [setParametros, navigate, cursos]
  );
  const ponerAlDia = useCallback(() => setHoy(hoyEnArgentina()), []);

  return { controles, hoy, cambiar, ponerAlDia };
}
