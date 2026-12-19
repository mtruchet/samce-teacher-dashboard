import { useId, useState } from "react";
import { esDia, type ControlesDelHistorial as Controles } from "../controlesDelHistorial";
import { CaretDown } from "../iconos";
import { BusquedaDeAlumno } from "./BusquedaDeAlumno";
import "./FiltrosSesiones.css";

interface Props {
  controles: Controles;
  /** Hoy en Argentina: no hay sesiones finalizadas después. */
  hoy: string;
  /** Los cursos para elegir. Con uno solo no hay nada que elegir y el control no se dibuja. */
  cursos: ReadonlyArray<{ id: number; name: string }>;
  onCambio: (control: keyof Controles, valor: string | number | undefined) => void;
  /** El docente entró a un control: si ya es otro día, «hoy» se pone al día antes de que elija. */
  onEntrar?: () => void;
  onEspera?: (esperando: boolean) => void;
}

/**
 * Los controles del historial: el rango de fechas, la búsqueda y, con varios cursos, el curso. Son los mismos
 * controles de la barra de filtros de la lista (`FiltrosSesiones.css`), y su estado también vive en la dirección.
 */
export function ControlesDelHistorial({ controles, hoy, cursos, onCambio, onEntrar, onEspera }: Props) {
  const id = useId();
  const conCursos = cursos.length > 1;
  return (
    <div
      className={conCursos ? "filtros filtros--historial" : "filtros filtros--historial filtros--sin-curso"}
      role="group"
      aria-label="Buscar en el historial"
      onFocus={onEntrar}
    >
      <CampoFecha rotulo="Desde" valor={controles.desde} hoy={hoy} onCambio={(dia) => onCambio("desde", dia)} />
      <CampoFecha rotulo="Hasta" valor={controles.hasta} hoy={hoy} onCambio={(dia) => onCambio("hasta", dia)} />
      <BusquedaDeAlumno q={controles.q ?? ""} onBuscar={(q) => onCambio("q", q)} onEspera={onEspera} />
      {conCursos ? (
        <div className="filtros__campo filtros__campo--curso">
          <label htmlFor={`${id}-curso`}>Curso</label>
          <span className="filtros__selector">
            <select
              id={`${id}-curso`}
              value={controles.curso ?? ""}
              onChange={(e) => onCambio("curso", e.target.value ? Number(e.target.value) : undefined)}
            >
              <option value="">Todos</option>
              {cursos.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
            <CaretDown size={16} aria-hidden="true" />
          </span>
        </div>
      ) : null}
    </div>
  );
}

/**
 * Una fecha. Mientras se escribe, el campo queda vacío o a medias: eso se guarda acá y solo se avisa cuando es un
 * día completo. Si el docente se va del campo sin completarlo, vuelve a la fecha que está en uso.
 */
function CampoFecha({ rotulo, valor, hoy, onCambio }: {
  rotulo: string;
  valor: string;
  hoy: string;
  onCambio: (dia: string) => void;
}) {
  const id = useId();
  const [texto, setTexto] = useState(valor);
  const [ultimo, setUltimo] = useState(valor);
  if (valor !== ultimo) {
    setUltimo(valor);
    setTexto(valor);
  }
  return (
    <div className="filtros__campo">
      <label htmlFor={id}>{rotulo}</label>
      <input
        id={id}
        type="date"
        max={hoy}
        value={texto}
        onChange={(e) => {
          setTexto(e.target.value);
          if (esDia(e.target.value)) onCambio(e.target.value);
        }}
        onBlur={() => {
          if (!esDia(texto)) setTexto(valor);
        }}
      />
    </div>
  );
}
