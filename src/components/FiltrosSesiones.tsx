import { useId, type Ref } from "react";
import { NIVELES_FILTRO, type FiltrosSesiones as Filtros } from "../filtrosDeLaDireccion";
import { NIVELES } from "../lenguajeAlerta";
import { CaretDown } from "../iconos";
import { BusquedaDeAlumno, type ControlBusqueda } from "./BusquedaDeAlumno";
import "./FiltrosSesiones.css";

interface Props {
  filtros: Filtros;
  /** Recibe solo lo que cambió; quien lo monta lo escribe en la dirección de la página. */
  onCambio: (parciales: Partial<Filtros>) => void;
  /** El selector de nivel, el primer control de la barra: adonde vuelve el foco después de «Quitar filtros». */
  nivelRef?: Ref<HTMLSelectElement>;
  /** Para cancelar desde afuera una búsqueda que todavía no llegó a la dirección. */
  controlRef?: Ref<ControlBusqueda>;
  /**
   * Avisa si el campo dice algo que la lista todavía no buscó: desde la primera tecla hasta que la búsqueda
   * llega a la dirección. Quien lo monta marca la lista como ocupada mientras tanto.
   */
  onEspera?: (esperando: boolean) => void;
}

/**
 * La barra de filtros de la lista de sesiones (HU04): nivel de riesgo, estado, búsqueda por nombre y
 * orden. Es controlada: los valores vienen de la dirección de la página y cada cambio vuelve a ella,
 * así sobreviven a la actualización automática y al botón Atrás.
 *
 * El orden predeterminado es por hora de inicio. Ordenar por nivel es una opción del docente, que
 * agrupa por nivel dentro de cada grupo y, a igual nivel, conserva la hora de inicio: nunca un
 * ranking por índice.
 *
 * Los niveles se nombran como en las tarjetas del resumen y en la lista («Riesgo alto»): el selector y la
 * tarjeta son dos caminos al mismo filtro y se reflejan entre sí. Nivel y estado del análisis se excluyen:
 * elegir un nivel borra el filtro de análisis (lo resuelve `escribirFiltros`).
 *
 * Va dentro de la lámina de control, sin lámina propia. «N de M sesiones» y «Quitar filtros» no son de la
 * barra: van en el renglón de resultado (`ResultadoDelFiltro`), debajo.
 */
export function FiltrosSesiones({ filtros, onCambio, nivelRef, controlRef, onEspera }: Props) {
  const id = useId();
  return (
    <div className="filtros" role="group" aria-label="Filtrar y ordenar las sesiones">
      <div className="filtros__campo">
        <label htmlFor={`${id}-nivel`}>Nivel de riesgo</label>
        <span className="filtros__selector">
          <select
            ref={nivelRef}
            id={`${id}-nivel`}
            value={filtros.nivel ?? ""}
            onChange={(e) => onCambio({ nivel: (e.target.value || undefined) as Filtros["nivel"] })}
          >
            <option value="">Todos</option>
            {NIVELES_FILTRO.map((nivel) => (
              <option key={nivel} value={nivel}>
                {NIVELES[nivel]}
              </option>
            ))}
          </select>
          <CaretDown size={16} aria-hidden="true" />
        </span>
      </div>
      <div className="filtros__campo">
        <label htmlFor={`${id}-estado`}>Estado</label>
        <span className="filtros__selector">
          <select
            id={`${id}-estado`}
            value={filtros.estado ?? ""}
            onChange={(e) => onCambio({ estado: (e.target.value || undefined) as Filtros["estado"] })}
          >
            <option value="">Todas</option>
            <option value="open">En curso</option>
            <option value="finished">Finalizadas</option>
          </select>
          <CaretDown size={16} aria-hidden="true" />
        </span>
      </div>
      <BusquedaDeAlumno
        q={filtros.q ?? ""}
        onBuscar={(q) => onCambio({ q })}
        controlRef={controlRef}
        onEspera={onEspera}
      />
      <div className="filtros__campo filtros__campo--orden">
        <label htmlFor={`${id}-orden`}>Ordenar por</label>
        {/* «Hora de inicio» es el orden predeterminado: en la dirección no se escribe, y en el control lleva
            un valor propio que se traduce a «sin orden». */}
        <span className="filtros__selector">
          <select
            id={`${id}-orden`}
            value={filtros.orden ?? "started_at"}
            onChange={(e) =>
              onCambio({ orden: e.target.value === "risk_level" ? "risk_level" : undefined })
            }
          >
            <option value="started_at">Hora de inicio</option>
            <option value="risk_level">Nivel de riesgo</option>
          </select>
          <CaretDown size={16} aria-hidden="true" />
        </span>
      </div>
    </div>
  );
}
