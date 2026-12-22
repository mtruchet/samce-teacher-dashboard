import { Usuario } from "../iconos";
import { avisoDeCaptura } from "../captura";
import { estadoDeLaSesion } from "../estadoDeLaSesion";
import { fechaCorta, horaCorta } from "../eventos";
import { nombreDeAlumno, type SesionDelHistorial } from "../services/sesionesService";
import { IndicadorSesion } from "./IndicadorSesion";
import "./ListaSesiones.css";
import "./ListaHistorial.css";
import { sinInicio } from "../inicioDeLaSesion";

/**
 * Las sesiones del historial (HU07): finalizadas, de todas las evaluaciones del docente, de la que cerró último a la
 * más vieja.
 *
 * Es la misma tabla de la lista de una evaluación (`ListaSesiones`), con las mismas marcas, y otras columnas: acá hace
 * falta decir de qué evaluación y de qué curso es cada una, y cuándo empezó y cuándo terminó, con la fecha. No lleva
 * «intento N de M», que se cuenta dentro de una evaluación y se ve al abrirla, ni el índice de integridad.
 */

interface Props {
  sesiones: SesionDelHistorial[];
  /** Abre el detalle de siempre, en la evaluación de la sesión. */
  onVer: (sesion: SesionDelHistorial) => void;
}

const cuando = (iso: string) => `${fechaCorta(iso)} ${horaCorta(iso)}`;

export function ListaHistorial({ sesiones, onVer }: Props) {
  /** El clic en cualquier parte de la fila, con los mismos cuidados que en `ListaSesiones`. */
  function alTocarLaFila(e: React.MouseEvent<HTMLTableRowElement>, s: SesionDelHistorial) {
    if (e.target instanceof Element && e.target.closest("button, a")) return;
    if ((window.getSelection()?.toString() ?? "") !== "") return;
    onVer(s);
  }

  return (
    <section className="lamina lista">
      <header className="lamina__encabezado lista__encabezado">
        <h2 className="lamina__titulo">Sesiones finalizadas</h2>
      </header>
      <table className="tabla tabla--historial">
        <caption className="solo-lectores">
          Sesiones finalizadas: una fila por sesión, con su evaluación, su análisis, cuándo empezó, cuándo terminó y el
          acceso al detalle.
        </caption>
        <thead>
          <tr>
            <th scope="col">Alumno</th>
            <th scope="col" className="tabla__evaluacion">Evaluación</th>
            <th scope="col" className="tabla__analisis">Análisis</th>
            <th scope="col" className="tabla__der tabla__hora">Empezó</th>
            <th scope="col" className="tabla__der tabla__fin">Terminó</th>
            <th scope="col" className="tabla__der tabla__eventos">Detalle</th>
          </tr>
        </thead>
        <tbody>
          {sesiones.map((s) => {
            const aviso = avisoDeCaptura(s.capture);
            return (
              <tr key={s.id} onClick={(e) => alTocarLaFila(e, s)}>
                <td>
                  <span className="alumno">
                    <Usuario size={16} aria-hidden="true" />
                    <span className="alumno__datos">
                      <span className="alumno__nombre">{nombreDeAlumno(s)}</span>
                      {aviso ? <span className="alumno__captura">{aviso.corto}</span> : null}
                      <span className="alumno__pie">{estadoDeLaSesion(s.status)}</span>
                    </span>
                  </span>
                </td>
                <td className="tabla__evaluacion">
                  <span className="evaluacion__nombre">{s.quiz_name}</span>
                  {/* El campus puede no mandar el nombre del curso: queda su número, para que la fila siempre diga de cuál es. */}
                  <span className="evaluacion__curso">{s.course_name || `Curso ${s.course_id}`}</span>
                </td>
                <td className="tabla__analisis">
                  <IndicadorSesion sesion={s} />
                </td>
                <td className="tabla__der tabla__hora">
                  <span className="tabla__rotulo-angosto" aria-hidden="true">Empezó </span>
                  {sinInicio(s) ? "sin registrar" : <time className="cifra" dateTime={s.started_at}>{cuando(s.started_at)}</time>}
                </td>
                <td className="tabla__der tabla__fin">
                  <span className="tabla__rotulo-angosto" aria-hidden="true">Terminó </span>
                  {s.closed_at ? <time className="cifra" dateTime={s.closed_at}>{cuando(s.closed_at)}</time> : null}
                </td>
                <td className="tabla__der tabla__eventos">
                  <button
                    className="boton-texto"
                    type="button"
                    data-sesion={s.id}
                    onClick={() => onVer(s)}
                    // Con la evaluación, la fecha y la hora: en una lista de botones, el mismo alumno aparece varias veces, y
                    // puede haber rendido dos veces la misma evaluación en un día.
                    aria-label={
                      sinInicio(s)
                        ? s.closed_at
                          ? `Ver la sesión de ${nombreDeAlumno(s)}, ${s.quiz_name}, terminada el ${fechaCorta(s.closed_at)} a las ${horaCorta(s.closed_at)}`
                          : `Ver la sesión de ${nombreDeAlumno(s)}, ${s.quiz_name}, sin inicio registrado`
                        : `Ver la sesión de ${nombreDeAlumno(s)}, ${s.quiz_name}, del ${fechaCorta(s.started_at)} a las ${horaCorta(s.started_at)}`
                    }
                  >
                    Ver
                  </button>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </section>
  );
}
