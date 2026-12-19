import { enCifras } from "../cifras";
import { nombreDeAlumno, type SesionNumerada } from "../services/sesionesService";
import { Usuario } from "../iconos";
import { avisoDeCaptura } from "../captura";
import { fechaCorta, horaCorta, ZONA_HORARIA } from "../eventos";
import { IndicadorSesion } from "./IndicadorSesion";
import { Transcurrido } from "./Transcurrido";
import "./ListaSesiones.css";
import { sinInicio } from "../inicioDeLaSesion";

/**
 * Las sesiones de un examen.
 *
 * Es una tabla y no tarjetas: durante el examen el docente no lee cada sesión,
 * busca un dato en todas ellas, y eso es escaneo vertical de una columna. Va en
 * `<table>` nativa, así la navegación por teclado viene de fábrica.
 *
 * Sin cebra y sin líneas divisorias: separan la alineación de las columnas, el
 * aire dentro de la fila y el realce al pasar por encima.
 *
 * El orden predeterminado lo decide el backend y nunca es por riesgo ni por
 * índice: una lista ordenada por índice es un ranking, y su primer puesto es una
 * acusación. El docente puede pedir que se agrupe por nivel; a igual nivel decide
 * la hora de inicio.
 *
 * La columna «Análisis» dice el nivel de riesgo de la sesión, con su marca, o el
 * estado de su análisis si no tiene alertas (`IndicadorSesion`). Nunca el índice.
 */

/**
 * Cuándo empezó. La hora sola si fue hoy; si fue otro día, con la fecha
 * adelante, porque en «Finalizadas» conviven intentos de días distintos y dos
 * «16:04» no se distinguen.
 */
function comienzo(iso: string) {
  const hora = horaCorta(iso);
  if (fechaCorta(iso) === fechaCorta(new Date().toISOString())) return hora;
  return `${new Date(iso).toLocaleDateString("es-AR", { day: "2-digit", month: "2-digit", timeZone: ZONA_HORARIA })} ${hora}`;
}

/**
 * El renglón chico debajo del nombre: qué número de intento es, y si quedó sin
 * entregar. Los dos son datos de la sesión y ninguno está siempre.
 *
 * Con un solo intento el número no aclara nada y sería ruido en todas las filas.
 */
/** «Captura incompleta» → «captura incompleta»: en el nombre del botón sigue a una coma. */
const enMinuscula = (texto: string) => texto.charAt(0).toLowerCase() + texto.slice(1);

function pie(s: SesionNumerada): string {
  const partes: string[] = [];
  if (s.intentos > 1) partes.push(`intento ${s.intento} de ${s.intentos}`);
  if (s.status === "abandoned") partes.push("sin entregar");
  return partes.join(", ");
}

interface Props {
  titulo: string;
  sesiones: SesionNumerada[];
  /** Cuántas tiene el grupo en total, aunque no estén todas cargadas. */
  total?: number;
  /** Si la cabecera lleva la cifra. Con un filtro y la lista cortada no se sabe cuántas tiene el grupo. */
  conCuenta?: boolean;
  /** Las cerradas no llevan un reloj corriendo sino una duración. */
  cerradas?: boolean;
  vacio?: React.ReactNode;
  /**
   * De qué respuesta son las filas (la vista: examen y filtros). Cuando cambia, la tabla se arma de nuevo en
   * vez de reacomodar la anterior: las filas que siguen después de un filtro se movían dentro de la tabla, y el
   * navegador lo contaba como un corrimiento de lo que el docente estaba leyendo. El refresco de la misma
   * vista no la cambia, así el foco y la fila que se mira no se pierden cada pocos segundos.
   */
  vista?: string;
  /** Abre lo que pasó durante el intento. */
  onVerEventos: (sesion: SesionNumerada) => void;
}

export function ListaSesiones({ titulo, sesiones, total, conCuenta = true, cerradas = false, vacio, vista, onVerEventos }: Props) {
  // «50 de 80» cuando la lista está cortada, para que el número coincida con el
  // de la ficha del examen y se note que faltan filas por traer.
  const cuenta =
    total !== undefined && total > sesiones.length
      ? `${enCifras(sesiones.length)} de ${enCifras(total)}`
      : enCifras(sesiones.length);

  /**
   * El clic en cualquier parte de la fila. No hace nada si salió de un botón (el «Ver» ya abre la sesión, y no se
   * abre dos veces) ni si el docente estaba seleccionando texto, por ejemplo para copiar el nombre del alumno.
   */
  function alTocarLaFila(e: React.MouseEvent<HTMLTableRowElement>, s: SesionNumerada) {
    if (e.target instanceof Element && e.target.closest("button, a")) return;
    if ((window.getSelection()?.toString() ?? "") !== "") return;
    onVerEventos(s);
  }

  return (
    <section className="lamina lista">
      <header className="lamina__encabezado lista__encabezado">
        <h2 className="lamina__titulo">{titulo}</h2>
        {conCuenta ? <span className="lamina__cuenta cifra">{cuenta}</span> : null}
      </header>

      {sesiones.length === 0 ? (
        vacio
      ) : (
        <div className="lista__marco" key={vista}>
          <table className="tabla">
            <caption className="solo-lectores">
              {/* Corto a propósito: el lector de pantalla lo lee entero cada vez que entra a la tabla. */}
              {titulo}: una fila por intento, con su análisis, la hora de inicio,{" "}
              {cerradas ? "la duración" : "el tiempo transcurrido"} y el acceso al detalle.
            </caption>
            <thead>
              <tr>
                <th scope="col">Alumno</th>
                <th scope="col" className="tabla__analisis">Análisis</th>
                <th scope="col" className="tabla__der tabla__hora">Empezó</th>
                <th scope="col" className="tabla__der tabla__duracion">
                  {cerradas ? "Duración" : "Transcurrido"}
                </th>
                <th scope="col" className="tabla__der tabla__eventos">Detalle</th>
              </tr>
            </thead>
            <tbody>
              {sesiones.map((s) => {
                const aviso = avisoDeCaptura(s.capture);
                const renglon = pie(s);
                return (
                  // Toda la fila abre la sesión con el mouse: se resalta al pasar por encima y antes no hacía nada.
                  // Es un clic delegado y nada más: sin tabindex, role ni teclado, porque «Ver» sigue siendo el
                  // único control para el teclado y el lector de pantalla.
                  <tr key={s.id} onClick={(e) => alTocarLaFila(e, s)}>
                    <td>
                      <span className="alumno">
                        <Usuario size={16} aria-hidden="true" />
                        <span className="alumno__datos">
                          {/* El nombre es lo que el docente reconoce. Sin nombre,
                              `nombreDeAlumno` pone el número del aula virtual. */}
                          <span className="alumno__nombre">
                            {nombreDeAlumno(s)}
                          </span>
                          {/* La marca está o no está: sin puntajes ni colores de riesgo. El
                              texto completo va en el detalle de la sesión, y no en un `title`:
                              ese solo lo ve quien pasa el mouse. */}
                          {aviso ? <span className="alumno__captura">{aviso.corto}</span> : null}
                          {/* «abandoned» es el intento que venció o se dejó sin
                              entregar. Va acá y no como una tercera lista: el
                              docente ya tiene dos donde mirar, y lo que cambia
                              es esta fila y no el grupo entero. Dice que no se
                              entregó, que es el hecho, y no por qué. */}
                          {renglon ? (
                            <span className="alumno__pie cifra">{renglon}</span>
                          ) : null}
                        </span>
                      </span>
                    </td>
                    <td className="tabla__analisis">
                      <IndicadorSesion sesion={s} />
                    </td>
                    <td className="tabla__der tabla__hora">
                      {/* En el diseño angosto no se ven los rótulos de columna: cada dato lleva el suyo, corto y
                          solo a la vista. El lector ya oye el de la columna. */}
                      <span className="tabla__rotulo-angosto" aria-hidden="true">Empezó </span>
                      <span className="cifra">{sinInicio(s) ? "sin registrar" : comienzo(s.started_at)}</span>
                    </td>
                    <td className="tabla__der tabla__duracion">
                      {/* Un intento sin entregar no tiene una duración que el panel
                          conozca: el cierre es cuando Moodle procesó el abandono,
                          que puede ser mucho después de que el alumno dejó de
                          rendir. La fila ya dice «sin entregar». Tampoco si nunca llegó el aviso de inicio. */}
                      {s.status === "abandoned" || sinInicio(s) ? (
                        <span className="cifra">
                          {/* En el diseño angosto el «—» quedaba suelto, sin rótulo que lo explique. */}
                          <span className="tabla__ancho" aria-hidden="true">—</span>
                          <span className="tabla__rotulo-angosto" aria-hidden="true">sin duración</span>
                          <span className="solo-lectores">duración desconocida</span>
                        </span>
                      ) : (
                        <Transcurrido
                          inicio={s.started_at}
                          cierre={s.closed_at ?? null}
                          rotulo={s.status === "open" ? "Lleva" : "Duró"}
                        />
                      )}
                    </td>
                    <td className="tabla__der tabla__eventos">
                      <button
                        className="boton-texto"
                        type="button"
                        data-sesion={s.id}
                        onClick={() => onVerEventos(s)}
                        // Con las marcas visibles de la fila, en el orden en que se ven, y nada del
                        // análisis (tiene su columna). El prefijo no cambia: lo usan pruebas y guiones.
                        aria-label={[
                          `Ver la sesión de ${nombreDeAlumno(s)}`,
                          ...(aviso ? [enMinuscula(aviso.corto)] : []),
                          ...(renglon ? [renglon] : []),
                        ].join(", ")}
                      >
                        Ver
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
