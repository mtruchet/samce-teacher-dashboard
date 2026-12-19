import { useEffect, useId, useImperativeHandle, useLayoutEffect, useRef, useState, type Ref } from "react";
import { LARGO_MAXIMO_BUSQUEDA, normalizarBusqueda } from "../filtrosDeLaDireccion";

/** Cuánto se espera después de la última tecla antes de buscar: no se pide en cada letra. */
export const ESPERA_BUSQUEDA_MS = 300;

/** Lo que la barra deja hacer desde afuera. */
export interface ControlBusqueda {
  /**
   * Descarta la búsqueda que se estaba esperando escribir y vacía el campo. Lo llama quien borra la búsqueda
   * antes de que llegue a la dirección (una tarjeta del resumen, «Quitar filtros»): sin esto, la espera
   * vencía después y sumaba una búsqueda que el docente ya había descartado.
   */
  cancelarBusqueda: () => void;
}

interface Props {
  /** La búsqueda de la dirección; vacía si no hay. */
  q: string;
  /** Recibe lo que el docente buscó, cuando deja de escribir. Sin nada, se borró la búsqueda. */
  onBuscar: (q: string | undefined) => void;
  /** Para cancelar desde afuera una búsqueda que todavía no llegó a la dirección. */
  controlRef?: Ref<ControlBusqueda>;
  /**
   * Avisa si el campo dice algo que la lista todavía no buscó: desde la primera tecla hasta que la búsqueda
   * llega a la dirección. Quien lo monta marca la lista como ocupada mientras tanto.
   */
  onEspera?: (esperando: boolean) => void;
}

/**
 * «Buscar alumno»: el mismo campo en la lista de una evaluación (HU04) y en el historial (HU07). La búsqueda vive
 * en la dirección; el campo solo guarda el texto mientras espera que el docente deje de escribir.
 */
export function BusquedaDeAlumno({ q, onBuscar, controlRef, onEspera }: Props) {
  const id = useId();
  const [texto, setTexto] = useState(q);
  const espera = useRef<ReturnType<typeof setTimeout> | null>(null);
  // La espera llama siempre a la última función recibida, no a la de la vuelta en que se tecleó: si en esos
  // 300 ms el docente eligió un nivel, la función vieja lo borraba al escribir la búsqueda.
  const alCambiar = useRef(onBuscar);
  useEffect(() => {
    alCambiar.current = onBuscar;
  }, [onBuscar]);

  // Si la búsqueda cambia desde afuera (Atrás, «Quitar filtros», una tarjeta), el campo la sigue y lo que se
  // estaba esperando escribir ya no vale. Pero no todo cambio de `q` viene de afuera: react-router confirma
  // la navegación en una transición, así que la búsqueda que mandó el propio campo llega un rato después, y
  // el docente pudo seguir tecleando en el medio. Por eso se recuerda lo último que mandó el campo
  // (`enviada`): si `q` llega con eso, es la vuelta de lo propio y no se toca ni el texto ni la espera.
  // Con un cambio de afuera, el texto se pisa solo si dice otra cosa: la dirección guarda la búsqueda sin
  // espacios en los bordes, y pisar «Juan » con «Juan» le borraba al docente el espacio que acababa de escribir.
  const enviada = useRef(q);
  const [ultimaQ, setUltimaQ] = useState(q);
  // Si el campo dice algo que la lista todavía no buscó. Empieza con la tecla y no cuando vence la espera:
  // durante esos 300 ms el campo ya mostraba el texto nuevo y la lista seguía entera y sin marcar, con filas
  // que no cumplían la búsqueda. Termina cuando la búsqueda llega a la dirección, y no cuando se manda:
  // react-router la confirma un rato después, y en el medio la lista quedaba un cuadro sin marcar.
  const [enEspera, setEnEspera] = useState(false);
  const qActual = useRef(q);
  useEffect(() => {
    qActual.current = q;
  }, [q]);
  // El último cambio de afuera, con la búsqueda que trajo. La referencia se asienta en el efecto y no en el
  // render: un render descartado no puede dejarla adelantada.
  const [deAfuera, setDeAfuera] = useState<{ vez: number; q: string } | null>(null);
  if (q !== ultimaQ) {
    setUltimaQ(q);
    // Llegó la búsqueda: sigue en espera solo si el docente siguió tecleando en el medio.
    setEnEspera(q === enviada.current && espera.current !== null);
    if (q !== enviada.current) {
      if (texto.trim() !== q) setTexto(q);
      setDeAfuera((d) => ({ vez: (d?.vez ?? 0) + 1, q }));
    }
  }

  useEffect(() => {
    if (!deAfuera) return;
    enviada.current = deAfuera.q;
    if (espera.current) clearTimeout(espera.current);
    espera.current = null;
  }, [deAfuera]);

  useEffect(() => () => {
    if (espera.current) clearTimeout(espera.current);
  }, []);

  useImperativeHandle(
    controlRef,
    () => ({
      cancelarBusqueda() {
        if (espera.current) clearTimeout(espera.current);
        espera.current = null;
        enviada.current = "";
        setTexto("");
        // El campo ya quedó vacío, pero la lista sigue buscando lo de antes hasta que la dirección pierda la
        // búsqueda (la borra quien llamó).
        setEnEspera(qActual.current !== "");
      },
    }),
    []
  );

  // Antes de pintar: con un efecto común, el primer cuadro con la tecla nueva salía con la lista sin marcar.
  useLayoutEffect(() => {
    onEspera?.(enEspera);
  }, [enEspera, onEspera]);
  useLayoutEffect(() => () => onEspera?.(false), [onEspera]);

  function escribir(valor: string) {
    setTexto(valor);
    setEnEspera(true);
    if (espera.current) clearTimeout(espera.current);
    espera.current = setTimeout(() => {
      espera.current = null;
      // Como la escribe la dirección, que también junta los espacios del medio.
      const buscada = normalizarBusqueda(valor);
      enviada.current = buscada ?? "";
      // Si lo escrito ya es la búsqueda de la dirección («Juan» y un espacio, o dos espacios entre el nombre y el
      // apellido), la dirección no cambia y no hay nada que esperar.
      if (enviada.current === qActual.current) setEnEspera(false);
      alCambiar.current(buscada);
    }, ESPERA_BUSQUEDA_MS);
  }

  return (
    <div className="filtros__campo filtros__campo--busqueda">
      <label htmlFor={id}>Buscar alumno</label>
      <input
        id={id}
        type="search"
        placeholder="Nombre o apellido"
        maxLength={LARGO_MAXIMO_BUSQUEDA}
        value={texto}
        onChange={(e) => escribir(e.target.value)}
      />
    </div>
  );
}
