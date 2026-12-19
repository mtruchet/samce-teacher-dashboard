import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { useLocation, useNavigate, useNavigationType } from "react-router-dom";
import { API_CONFIG } from "../config/api.config";
import { aLaVista, centrar } from "../enfoque";
import { clearSession, esPanelGeneral, getStoredSession } from "../services/authService";
import { exportarHistorial, SESIONES_POR_PAGINA, SESIONES_TOPE, type SesionDelHistorial } from "../services/sesionesService";
import { leerLugar, type LugarEnElHistorial, type VueltaAlHistorial } from "../vueltaAlHistorial";
import { Arranque } from "../components/Arranque";
import { BarraPanel } from "../components/BarraPanel";
import { BotonExportar } from "../components/BotonExportar";
import { ControlesDelHistorial } from "../components/ControlesDelHistorial";
import { ListaHistorial } from "../components/ListaHistorial";
import { Migas } from "../components/Migas";
import { PieDelPanel } from "../components/PieDelPanel";
import { textoDelResultado, tituloDeLaExportacion } from "../components/textoDelResultado";
import { Salto } from "../components/Salto";
import { SinSesion } from "./SinSesion";
import { useControlesDelHistorial } from "./useControlesDelHistorial";
import { useFocoAlVerMas } from "./useFocoAlVerMas";
import { useHistorial } from "./useHistorial";
import "./Panel.css";
import "./Historial.css";

/**
 * El historial (HU07): las sesiones finalizadas de todas las evaluaciones de los cursos del docente, de la más
 * reciente a la más vieja, con un rango de fechas, la búsqueda por alumno y el filtro por curso.
 *
 * Cada fila abre el detalle de siempre, en su evaluación. Al volver, por las migas o con Atrás, el historial queda
 * como estaba: los controles viven en la dirección, y las páginas que se veían y la fila de la que se salió, en el
 * estado de la entrada (`vueltaAlHistorial.ts`).
 *
 * No se actualiza sola: son sesiones terminadas. Pide al entrar y al cambiar un control.
 */

export const TEXTO_SIN_RESULTADOS = "Ninguna sesión finalizada coincide. Probá con otras fechas o con otra búsqueda.";
export const TEXTO_RANGO_AL_REVES = "La fecha «Desde» es posterior a «Hasta». Cambiá una de las dos.";
/** Se leyeron solo las más recientes del rango: el aviso es el mismo con búsqueda o sin ella. */
export const TEXTO_TOPE = `El rango tiene más de ${SESIONES_TOPE} sesiones. Solo se consideran las ${SESIONES_TOPE} más recientes. Acotá las fechas para incluir las anteriores.`;
/** Lo mismo en el diálogo de la exportación: con una búsqueda, el archivo lleva menos de 1000. */
export const TEXTO_TOPE_EXPORTADO = `El rango tiene más de ${SESIONES_TOPE} sesiones. El archivo sale solo de las ${SESIONES_TOPE} más recientes. Acotá las fechas para incluir las anteriores.`;
export const TEXTO_ERROR = "No se pudo traer el historial.";

const TITULO = "Historial";
/** El título del documento fuera de una vista con nombre, el mismo de index.html. */
const TITULO_DEL_PANEL = "SAMCE — Panel Docente";
const SIN_CURSOS: ReadonlyArray<{ id: number; name: string }> = [];

export function Historial() {
  const navigate = useNavigate();
  const lugarActual = useLocation();
  const llegada = useNavigationType();
  const [ingreso] = useState(getStoredSession);
  const general = ingreso ? esPanelGeneral(ingreso) : false;

  // Solo el panel general abarca varios cursos: entrando desde uno, el historial ya es de ese.
  const cursos = (general && ingreso?.courses) || SIN_CURSOS;
  const idsDeCursos = useMemo(() => cursos.map((c) => c.id), [cursos]);
  const { controles, hoy, cambiar, ponerAlDia } = useControlesDelHistorial(idsDeCursos);
  // Las dos son «AAAA-MM-DD»: el orden del texto es el de las fechas.
  const alReves = controles.desde > controles.hasta;

  const lugar = leerLugar(lugarActual.state);
  const { historial, alDia, fallo, vencida, reintentar } = useHistorial(alReves ? null : controles, lugar.paginas);
  const [buscando, setBuscando] = useState(false);
  const [vencidaAlExportar, setVencidaAlExportar] = useState(false);

  const direccion = lugarActual.pathname + lugarActual.search;

  /** Guarda en la entrada actual del navegador lo que no va en la dirección, sin sumar un paso a Atrás. */
  const anotar = useCallback(
    (nuevo: LugarEnElHistorial) => navigate(direccion, { replace: true, state: nuevo }),
    [navigate, direccion]
  );

  function ver(s: SesionDelHistorial) {
    const aca: LugarEnElHistorial = { paginas: lugar.paginas, sesion: s.id, y: window.scrollY };
    anotar(aca);
    const destino = new URLSearchParams();
    // El curso en la dirección es solo del panel general; desde uno solo, ya se sabe cuál es.
    if (general) destino.set("curso", String(s.course_id));
    destino.set("examen", String(s.monitored_quiz_id));
    destino.set("sesion", String(s.id));
    const vuelta: VueltaAlHistorial = { volverAlHistorial: direccion, lugar: aca };
    navigate(`/panel?${destino}`, { state: vuelta });
  }

  function vencerAlExportar() {
    clearSession();
    setVencidaAlExportar(true);
  }

  function salir() {
    clearSession();
    navigate("/", { replace: true });
  }

  useEffect(() => {
    document.title = `${TITULO} — SAMCE`;
    // El lugar de la página lo decide esta pantalla, como en el panel (ver Panel.tsx).
    const antes = window.history.scrollRestoration;
    window.history.scrollRestoration = "manual";
    return () => {
      document.title = TITULO_DEL_PANEL;
      window.history.scrollRestoration = antes;
    };
  }, []);

  // El foco al entrar (WCAG 2.4.3). Viniendo de una acción del docente va al título. Volviendo del detalle va a la
  // fila de la que se salió, con la página a la misma altura: para eso hay que esperar a que la lista esté. Si la
  // fila ya no está, al título. En la primera carga no se toca.
  const titular = useRef<HTMLHeadingElement>(null);
  const alEntrar = useRef<{ sesion?: number; y?: number; conAccion: boolean } | null>({
    sesion: lugar.sesion,
    y: lugar.y,
    conAccion: llegada !== "POP",
  });
  const resuelto = alDia || fallo || alReves;
  useLayoutEffect(() => {
    const entrada = alEntrar.current;
    if (!entrada || (entrada.sesion !== undefined && !resuelto)) return;
    alEntrar.current = null;
    const fila =
      entrada.sesion !== undefined
        ? document.querySelector<HTMLButtonElement>(`button[data-sesion="${entrada.sesion}"]`)
        : null;
    if (fila) {
      window.scrollTo({ top: entrada.y ?? 0, behavior: "instant" });
      if (!aLaVista(fila)) centrar(fila);
      fila.focus({ preventScroll: true });
    } else if (entrada.conAccion || entrada.sesion !== undefined) {
      window.scrollTo({ top: 0, behavior: "instant" });
      titular.current?.focus({ preventScroll: true });
    }
  }, [resuelto]);
  const verMas = useFocoAlVerMas(historial?.sessions.length ?? 0);

  if (vencida || vencidaAlExportar) return <SinSesion motivo="vencida" />;

  // Mientras llega la respuesta de otro pedido se sigue viendo la anterior, atenuada.
  const pendiente = !alDia || buscando;
  const aviso = alReves ? TEXTO_RANGO_AL_REVES : alDia && historial?.total === 0 ? TEXTO_SIN_RESULTADOS : null;
  const mostrada = alReves || fallo ? null : historial;

  return (
    <>
      <Salto destino="historial" />

      <BarraPanel
        docente={ingreso?.displayName || (ingreso?.username ?? "")}
        cursos={
          general
            ? { onInicio: () => navigate("/panel") }
            : { href: `${API_CONFIG.MOODLE_URL}${API_CONFIG.MOODLE_LAUNCH_GENERAL}` }
        }
        enElHistorial
        onSalir={salir}
      />

      <main className="marco marco--panel panel pantalla-historial" id="historial">
        <div className="panel__cabecera">
          <Migas
            escalones={[
              {
                nombre: general ? "Todos mis cursos" : ingreso?.courseName || "Panel",
                volver: () => navigate("/panel"),
              },
              { nombre: TITULO },
            ]}
          />
          <h1 className="panel__curso" ref={titular} tabIndex={-1}>{TITULO}</h1>
        </div>

        <section className="lamina control" aria-label="Buscar en el historial">
          <ControlesDelHistorial
            controles={controles}
            hoy={hoy}
            cursos={cursos}
            onCambio={cambiar}
            onEntrar={ponerAlDia}
            onEspera={setBuscando}
          />
          {/* Siempre está, para que el lector anuncie cada resultado. Mientras llega uno nuevo queda vacía: la cifra
              de antes ya no es la de lo que dicen los controles. */}
          <div className="control__pie">
            <div className="pantalla-historial__resultado" role="status">
              {aviso ? <p>{aviso}</p> : null}
              {!pendiente && mostrada && mostrada.total > 0 ? (
                <p className="cifra">{textoDelResultado(mostrada.sessions.length, mostrada.total)}</p>
              ) : null}
              {!pendiente && mostrada?.truncated ? <p>{TEXTO_TOPE}</p> : null}
            </div>
            <BotonExportar
              titulo={tituloDeLaExportacion(mostrada?.total ?? 0)}
              deshabilitado={pendiente || !mostrada || mostrada.total === 0}
              aviso={mostrada?.truncated ? TEXTO_TOPE_EXPORTADO : null}
              pedir={(formato, senal) => exportarHistorial(controles, formato, senal)}
              onVencida={vencerAlExportar}
            />
          </div>
        </section>

        {fallo ? (
          <div className="panel__vacio pantalla-historial__error" role="alert">
            <p>{TEXTO_ERROR}</p>
            <button type="button" className="boton-secundario" onClick={reintentar}>
              Reintentar
            </button>
          </div>
        ) : mostrada ? (
          mostrada.sessions.length > 0 ? (
            <div className="panel__listas" aria-busy={pendiente || undefined}>
              <ListaHistorial sesiones={mostrada.sessions} onVer={ver} />
              {mostrada.sessions.length < mostrada.total && lugar.paginas * SESIONES_POR_PAGINA < SESIONES_TOPE ? (
                <button
                  type="button"
                  className="boton-secundario panel__ver-mas"
                  ref={verMas.boton}
                  onClick={() => {
                    verMas.alPedirMas();
                    anotar({ paginas: lugar.paginas + 1 });
                  }}
                >
                  Ver más sesiones
                </button>
              ) : null}
            </div>
          ) : null
        ) : alReves ? null : (
          <Arranque encajado />
        )}
      </main>

      <PieDelPanel />
    </>
  );
}
