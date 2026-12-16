import { API_CONFIG } from "../config/api.config";
import { getStoredSession } from "./authService";
import { despertarRelevo } from "./relevo";
import {
  NIVELES_DE_RIESGO, type AnalisisDelFiltro, type EstadoDeCaptura, type EstadoDelFiltro, type NivelDeRiesgo,
} from "../niveles";

/**
 * Los exámenes monitoreados del docente y sus sesiones.
 *
 * Ningún curso se manda en las llamadas: salen del JWT, así que un docente solo
 * puede ver lo suyo. Da igual si entró desde un curso o por el enlace general
 * del campus: el mismo endpoint devuelve los exámenes de los cursos que el
 * token autoriza, y el backend lo verifica de nuevo en cada pedido.
 */

export interface ExamenMonitoreado {
  id: number;
  /** De qué curso es. Hace falta para agrupar cuando el panel abarca varios. */
  moodle_course_id: number;
  moodle_quiz_id: number;
  name: string;
  created_at: string;
  /**
   * Cuántas sesiones tiene el examen, por estado. Las cuenta el backend en la
   * misma consulta de la lista.
   */
  open_sessions: number;
  closed_sessions: number;
  /** Intentos que vencieron o se abandonaron sin entregarse. */
  abandoned_sessions: number;
}

// Los niveles viven en `niveles.ts`; se reexportan para quien ya los toma del servicio.
export { NIVELES_DE_RIESGO, type NivelDeRiesgo };

/**
 * Lo que el panel puede pedir sobre la lista de un examen, con los nombres del panel. `traerSesiones` lo
 * traduce a los parámetros del backend (`risk_level`, `status`, `analysis`, `q`, `sort`). Cómo se escribe
 * en la dirección de la página no es asunto del servicio (`filtrosDeLaDireccion.ts`).
 */
export interface PedidoDeSesiones {
  nivel?: NivelDeRiesgo;
  estado?: EstadoDelFiltro;
  analisis?: AnalisisDelFiltro;
  q?: string;
  orden?: "risk_level";
}

export interface Sesion {
  id: number;
  moodle_attempt_id: number;
  /** El backend descifra la referencia protegida y devuelve el id del alumno. */
  moodle_user_id: number;
  /**
   * Nombre y apellido, como lo escribe el campus. Viaja cifrado y el backend lo
   * descifra al responder. Puede llegar vacío en sesiones registradas antes de
   * que el aula virtual empezara a mandarlo.
   */
  student_name: string;
  status: "open" | "closed" | "abandoned";
  started_at: string;
  closed_at?: string;
  /** Si la captura de eventos estuvo funcionando. Sin el campo (un backend viejo) no se marca nada. */
  capture?: Captura;
  /**
   * El nivel de riesgo de la sesión: el más alto entre los de sus alertas. Nulo si no tiene
   * alertas, que no es lo mismo que riesgo bajo. Sin el campo (un backend viejo) no se marca nada.
   */
  risk_level?: NivelDeRiesgo | null;
  /** Cuántas alertas tiene: a lo sumo una por origen. */
  alerts_count?: number;
  /** De dónde salió cada alerta, la de toda la sesión primero. */
  alert_origins?: Array<"model" | "event">;
  /** El estado del último análisis, el mismo de `EstadoDelAnalisis`. */
  analysis_state?: EstadoDelAnalisis;
  /** «Intento N de M» del alumno, contado por el backend sobre toda la evaluación antes de filtrar. */
  attempt_number?: number;
  attempts_total?: number;
}

/**
 * Cómo estuvo la captura en una sesión. Es una señal para el docente y no una
 * prueba: puede haber un motivo técnico legítimo.
 */
export interface Captura {
  /**
   * ok; none (no llegó ningún evento); gap (un silencio largo mientras el examen
   * seguía); js_disabled (una página se cargó con JavaScript apagado); no_start
   * (se cargó una página y la captura no arrancó); partial (el navegador avisó
   * que descartó eventos sin mandarlos). La lista está en `niveles.ts`.
   */
  state: EstadoDeCaptura;
  /** Solo con «gap». */
  gap_minutes?: number;
  /** Cuántos eventos se perdieron, solo con «partial». */
  dropped_events?: number;
  last_event_at?: string;
}

/**
 * Un evento de interacción del alumno durante un intento, tal como se guardó.
 *
 * El backend no lo interpreta ni le agrega nada: no trae índice de integridad,
 * nivel de riesgo ni alertas, y no viene ordenado por relevancia sino por orden
 * de llegada. Tampoco lleva ningún dato del alumno: pertenece a
 * una sesión, y la sesión es la que sabe de quién es.
 */
export interface Evento {
  /**
   * Orden de llegada al servidor. Es el cursor para pedir solo lo nuevo: el
   * `seq` no sirve para eso, porque un evento que llega tarde puede traer uno
   * menor al último visto.
   */
  id: number;
  /**
   * Número creciente que arma el navegador, único dentro de la sesión. Ordena
   * los eventos que llegaron juntos al servidor.
   */
  seq: number;
  /** Qué pestaña del navegador lo generó, si el complemento lo informó. */
  context_id?: string;
  /** Qué pasó. Ver `describirEvento` para cómo se cuenta cada tipo. */
  type: string;
  /** Hora según el reloj del alumno. No es confiable: el reloj puede estar mal. */
  occurred_at: string;
  /** Hora en que el servidor lo recibió. Es la que manda. */
  received_at: string;
  /** Contenido del evento; depende de `type`. */
  data: Record<string, unknown>;
}

/** Cada cuánto el panel y el registro de una sesión vuelven a preguntar. */
export const CADENCIA_MS = 5000;

/** Cuántos eventos se piden por vez. Es el máximo que acepta el backend. */
export const EVENTOS_POR_PAGINA = 1000;

/**
 * Cuánto se espera una respuesta antes de darla por perdida.
 *
 * Un `fetch` sin plazo no falla nunca: si el servidor acepta la conexión y no
 * contesta, la promesa queda colgada, el `catch` no corre y el panel sigue
 * diciendo «En vivo» sobre datos viejos, con un pedido nuevo cada cinco
 * segundos que tampoco va a volver.
 *
 * Cuatro ciclos y no dos: con diez segundos, un servidor vivo pero lento
 * —once por pedido— aborta en cada vuelta y la pantalla diría «Sin conexión»
 * de forma permanente sobre algo que está contestando, que es peor que el
 * problema. Un backend que tarda más de veinte ya no sirve para una pantalla
 * que se refresca cada cinco.
 */
const PLAZO = 20_000;

/**
 * El backend rechazó el token de sesión.
 *
 * Se distingue de cualquier otro fallo porque no se arregla reintentando: el
 * token dura ocho horas y, cuando vence, el panel tiene que decirlo en vez de
 * seguir mostrando la última pantalla como si nada.
 */
export class SesionVencida extends Error {
  constructor() {
    super("la sesión del panel ya no vale");
    this.name = "SesionVencida";
  }
}

/**
 * El backend pidió esperar: el docente hizo muchos pedidos seguidos y pasó el límite por docente de la exportación y
 * la verificación (TT_S6_02, 20 por minuto con ráfaga de 10).
 *
 * Se distingue porque reintentar en el acto no sirve: vuelve a dar lo mismo hasta que se repone el cupo, que con ese
 * límite es cuestión de segundos.
 */
export class DemasiadosPedidos extends Error {
  /** Los segundos de Retry-After, o null si no vino o el navegador no deja leerla (CORS no la expone). */
  readonly segundos: number | null;
  constructor(segundos: number | null) {
    super("demasiados pedidos seguidos");
    this.name = "DemasiadosPedidos";
    this.segundos = segundos;
  }
}

/** Retry-After en segundos enteros, que es como lo manda el backend. Una fecha o algo raro no se usa. */
function segundosDeEspera(valor: string | null): number | null {
  if (valor === null || !/^\d+$/.test(valor.trim())) return null;
  const n = Number(valor.trim());
  return n > 0 ? n : null;
}

async function pedir<T>(ruta: string, senal?: AbortSignal, metodo?: "POST"): Promise<T> {
  return (await (await pedirRespuesta(ruta, senal, metodo)).json()) as T;
}

/**
 * El pedido con el token, el plazo y el manejo del token vencido; devuelve la respuesta entera.
 *
 * `senal` es la de quien pidió: cuando su respuesta ya no le sirve a nadie (se cambió de vista, se cerró el
 * detalle), la cancela y el pedido se corta en vez de terminar de descargarse para tirarlo. Se combina con el
 * plazo, que sigue valiendo. El corte rechaza con un AbortError, que quien pidió ya descarta por viejo.
 */
async function pedirRespuesta(ruta: string, senal?: AbortSignal, metodo?: "POST"): Promise<Response> {
  const sesion = getStoredSession();
  if (!sesion) {
    throw new SesionVencida();
  }

  const respuesta = await fetch(`${API_CONFIG.BASE_URL}${ruta}`, {
    ...(metodo ? { method: metodo } : {}),
    headers: { Authorization: `Bearer ${sesion.token}` },
    signal: senal ? AbortSignal.any([senal, AbortSignal.timeout(PLAZO)]) : AbortSignal.timeout(PLAZO),
  });

  if (respuesta.status === 401) {
    throw new SesionVencida();
  }

  if (respuesta.status === 429) {
    throw new DemasiadosPedidos(segundosDeEspera(respuesta.headers.get("Retry-After")));
  }

  if (!respuesta.ok) {
    throw new Error(`${ruta} respondió ${respuesta.status}`);
  }

  return respuesta;
}

/**
 * Una sesión junto con el examen del que salió: el registro de eventos se pide
 * por examen y sesión, y el backend verifica que la sesión sea de ese examen.
 */
export interface SesionDeExamen extends Sesion {
  /** Del examen monitoreado, no del cuestionario de Moodle. */
  examenId: number;
}

/**
 * Una sesión con el lugar que ocupa entre los intentos de ese alumno en ese
 * examen: la primera es 1 de 2, la segunda 2 de 2.
 *
 * Se cuenta acá y no se usa el `moodle_attempt_id` porque ese número es el
 * identificador interno de Moodle, corre por todo el campus y no dice nada:
 * dos intentos seguidos del mismo alumno pueden ser el 7001 y el 90004.
 */
export interface SesionNumerada extends SesionDeExamen {
  intento: number;
  intentos: number;
}

export function traerExamenes(senal?: AbortSignal): Promise<ExamenMonitoreado[]> {
  return pedir<ExamenMonitoreado[]>(API_CONFIG.ENDPOINTS.MONITORED_QUIZZES, senal);
}

/** Cuántas sesiones se muestran por vez en la lista de un examen. */
export const SESIONES_POR_PAGINA = 50;

/**
 * Cuántas sesiones devuelve el backend como mucho, por más que se le pidan más
 * (`maxSessionsLimit` en list_sessions.go).
 *
 * Está acá porque el panel tiene que saberlo: pedir 1050 y recibir 1000 sin
 * ninguna marca de recorte hacía que el botón de «Ver más» siguiera apareciendo,
 * trajera exactamente lo mismo que ya estaba, y recién ahí desapareciera. El
 * docente apretaba y no pasaba nada.
 */
export const SESIONES_TOPE = 1000;

/** Un total que no es un número entero no negativo (cabecera ausente, vacía o rara) no se usa: así nunca se ve «NaN de 30». */
function totalDeLaCabecera(valor: string | null): number | null {
  if (valor === null || valor.trim() === "") return null;
  const n = Number(valor);
  return Number.isInteger(n) && n >= 0 ? n : null;
}

/** Los filtros, la búsqueda y el orden como los pide el backend. Los comparten la lista y su exportación. */
function parametrosDeLaLista(filtros: PedidoDeSesiones): Record<string, string> {
  return {
    ...(filtros.nivel ? { risk_level: filtros.nivel } : {}),
    ...(filtros.estado ? { status: filtros.estado } : {}),
    ...(filtros.analisis ? { analysis: filtros.analisis } : {}),
    ...(filtros.q ? { q: filtros.q } : {}),
    ...(filtros.orden ? { sort: filtros.orden } : {}),
  };
}

/** El rango, la búsqueda y el curso como los pide el backend. Los comparten el historial y su exportación. */
function parametrosDelHistorial(pedido: PedidoDeHistorial): Record<string, string> {
  return {
    from: pedido.desde,
    to: pedido.hasta,
    ...(pedido.q ? { q: pedido.q } : {}),
    ...(pedido.curso ? { course: String(pedido.curso) } : {}),
  };
}

/**
 * Las sesiones de un examen: las en curso primero y después las finalizadas,
 * cada grupo con las más recientes arriba. `limite` es cuántas pedir desde la
 * primera; el panel lo sube de a 50 con «Ver más» y sigue refrescando todo lo
 * que ya mostró.
 */
export async function traerSesiones(
  examenId: number,
  limite = SESIONES_POR_PAGINA,
  filtros: PedidoDeSesiones = {},
  senal?: AbortSignal
): Promise<PaginaDeSesiones> {
  // Nunca por encima del tope del backend: pedir de más no trae de más, y lo
  // único que consigue es que la cuenta del panel no cierre.
  const consulta = new URLSearchParams({
    limit: String(Math.min(limite, SESIONES_TOPE)),
    include: "summary",
    ...parametrosDeLaLista(filtros),
  });

  const respuesta = await pedirRespuesta(
    `${API_CONFIG.ENDPOINTS.MONITORED_QUIZZES}/${examenId}/sessions?${consulta}`,
    senal
  );
  const cuerpo = (await respuesta.json()) as Sesion[] | { sessions: Sesion[]; summary: ResumenDeEvaluacion };
  const total = totalDeLaCabecera(respuesta.headers.get("X-Total-Count"));
  // Lectura tolerante: un backend sin el resumen devuelve el arreglo de siempre.
  return Array.isArray(cuerpo)
    ? { sesiones: cuerpo, total, resumen: null }
    : { sesiones: cuerpo.sessions, total, resumen: cuerpo.summary };
}

/**
 * El resumen de la evaluación (HU03): cuántas sesiones hay en cada nivel de riesgo y, las que no tienen
 * alertas, en cada estado del análisis. Cuenta toda la evaluación (hasta 1000 sesiones), no la página
 * ni el filtro. Son recuentos: sin nombres, sin índice, sin promedios.
 */
export interface ResumenDeEvaluacion {
  total: number;
  risk_high: number;
  risk_medium: number;
  risk_low: number;
  no_alerts: number;
  not_analyzed: number;
  insufficient_evidence: number;
  unavailable: number;
}

/** Una página de la lista de un examen, con lo que el backend dice de toda la evaluación. */
export interface PaginaDeSesiones {
  sesiones: Sesion[];
  /** Cuántas cumplen el filtro en toda la evaluación (cabecera X-Total-Count); null con un backend viejo. */
  total: number | null;
  /** El resumen de la evaluación; null si el backend devuelve el arreglo de siempre. */
  resumen: ResumenDeEvaluacion | null;
}

/** Lo que el panel pide al historial. Los días son de Argentina, «AAAA-MM-DD», y los dos entran. */
export interface PedidoDeHistorial {
  desde: string;
  hasta: string;
  q?: string;
  /** Uno de los cursos del docente; sin él, todos. */
  curso?: number;
}

/**
 * Una sesión finalizada del historial: la de la lista de una evaluación, más la evaluación y el curso. Sin
 * «intento N de M», que se cuenta dentro de una evaluación y se ve al abrirla.
 */
export interface SesionDelHistorial extends Omit<Sesion, "attempt_number" | "attempts_total"> {
  monitored_quiz_id: number;
  quiz_name: string;
  course_id: number;
  /** Vacío si el campus no mandó el nombre del curso. */
  course_name: string;
}

export interface Historial {
  /** La página pedida, de la que cerró último a la más vieja. */
  sessions: SesionDelHistorial[];
  /** Cuántas cumplen lo pedido. */
  total: number;
  /** El rango tiene más sesiones de las que el backend lee (`SESIONES_TOPE`): quedaron las más recientes. */
  truncated: boolean;
}

/** Las sesiones finalizadas de todas las evaluaciones del docente, con el cierre en un rango de días (HU07). */
export function traerHistorial(
  pedido: PedidoDeHistorial,
  limite: number,
  desplazamiento: number,
  senal?: AbortSignal
): Promise<Historial> {
  const consulta = new URLSearchParams({
    ...parametrosDelHistorial(pedido),
    limit: String(Math.min(limite, SESIONES_TOPE)),
    offset: String(desplazamiento),
  });
  return pedir<Historial>(`${API_CONFIG.ENDPOINTS.HISTORY}?${consulta}`, senal);
}

/** Los formatos de la exportación (HU08), con los nombres del backend. */
export type Formato = "csv" | "pdf";

/** Un archivo que armó el backend. */
export interface Descarga {
  /** El nombre que le puso el backend, sin datos del alumno. */
  nombre: string;
  contenido: Blob;
  /** Había más sesiones que el tope, y el archivo trae solo las más recientes. */
  recortada: boolean;
}

/** El nombre del archivo en `Content-Disposition`. El backend lo manda siempre en letras simples. */
function nombreDelArchivo(cabecera: string | null, formato: Formato): string {
  return /filename="([^"]+)"/.exec(cabecera ?? "")?.[1] ?? `samce.${formato}`;
}

async function pedirArchivo(ruta: string, parametros: Record<string, string>, formato: Formato, senal?: AbortSignal): Promise<Descarga> {
  const respuesta = await pedirRespuesta(`${ruta}?${new URLSearchParams({ ...parametros, format: formato })}`, senal);
  return {
    nombre: nombreDelArchivo(respuesta.headers.get("Content-Disposition"), formato),
    contenido: await respuesta.blob(),
    recortada: respuesta.headers.get("X-Export-Truncated") === "true",
  };
}

/** Todas las sesiones de un examen que cumplen los filtros, no solo las que se ven. */
export function exportarLista(examenId: number, filtros: PedidoDeSesiones, formato: Formato, senal?: AbortSignal) {
  return pedirArchivo(`${API_CONFIG.ENDPOINTS.MONITORED_QUIZZES}/${examenId}/sessions/export`, parametrosDeLaLista(filtros), formato, senal);
}

/** Todas las sesiones del historial que cumplen lo pedido. */
export function exportarHistorial(pedido: PedidoDeHistorial, formato: Formato, senal?: AbortSignal) {
  return pedirArchivo(`${API_CONFIG.ENDPOINTS.HISTORY}/export`, parametrosDelHistorial(pedido), formato, senal);
}

/** Una sesión. En PDF es una ficha. */
export function exportarSesion(examenId: number, sesionId: number, formato: Formato, senal?: AbortSignal) {
  return pedirArchivo(`${API_CONFIG.ENDPOINTS.MONITORED_QUIZZES}/${examenId}/sessions/${sesionId}/export`, {}, formato, senal);
}

/**
 * Los eventos de una sesión, por orden de llegada al servidor.
 *
 * `despuesDeId` es el `id` del último evento que ya se tiene: el panel vuelve a
 * preguntar cada pocos segundos y así trae solo lo nuevo, en vez de repetir
 * todo lo que ya mostró. El examen tiene que ser del que salió la sesión: el
 * backend lo verifica, y responde 404 si la sesión es de otro examen.
 */
export function traerEventos(
  examenId: number,
  sesionId: number,
  despuesDeId = 0,
  senal?: AbortSignal
): Promise<Evento[]> {
  // after_id se manda siempre, aun en cero: es lo que pide el orden de llegada.
  const consulta = new URLSearchParams({
    limit: String(EVENTOS_POR_PAGINA),
    after_id: String(despuesDeId),
  });

  return pedir<Evento[]>(
    `${API_CONFIG.ENDPOINTS.MONITORED_QUIZZES}/${examenId}/sessions/${sesionId}/events?${consulta}`,
    senal
  );
}

/**
 * Cómo está el análisis de una sesión (TT_S4_02).
 *
 * not_analyzed: todavía no hay ningún cálculo. analyzed: se analizó, con alertas o sin
 * ellas. insufficient_evidence: no tuvo evidencia suficiente (poca actividad o captura
 * incompleta). unavailable: el motor no pudo analizarla, por ejemplo sin modelo cargado.
 */
export type EstadoDelAnalisis = "not_analyzed" | "analyzed" | "insufficient_evidence" | "unavailable";

/**
 * Una alerta vigente de la sesión. A lo sumo hay una de cada origen. Es una señal para
 * revisar y no una conclusión: la explicación describe lo observado sin atribuir intención.
 */
export interface AlertaDeSesion {
  /** model: el índice de integridad bajó del umbral. event: un solo evento, el pegado de un bloque largo. */
  origin: "model" | "event";
  level: NivelDeRiesgo;
  explanation: string;
  /** Desde cuándo la alerta está en su nivel actual (sube cuando el nivel sube). */
  level_since: string;
  created_at: string;
  updated_at: string;
}

/** Una aparición o subida de nivel de una alerta, en el historial de la sesión (HU05). */
export interface EntradaDelHistorial {
  origin: "model" | "event";
  level: NivelDeRiesgo;
  explanation: string;
  /** Hora del análisis que la registró, no la del hecho. */
  recorded_at: string;
  /** Copiada de la alerta vigente al empezar a guardar el historial: lo anterior no quedó registrado. */
  carried_over: boolean;
}

/** El valor del propio alumno en cada métrica del cierre. Sin lo esperado. Nulo si no hubo dato. */
export type Metricas = Record<
  | "outside_time_ratio" | "outside_longest_s" | "typing_rate_median_per_s"
  | "largest_paste_chars" | "pasted_chars_ratio" | "mouse_idle_longest_s"
  | "question_time_median_s" | "silence_longest_s",
  number | null
>;

/**
 * El análisis de una sesión: su estado, la hora del último cálculo, sus alertas vigentes, el historial
 * de esas alertas y las métricas del cierre (HU05). Nunca el índice de integridad.
 */
export interface Analisis {
  state: EstadoDelAnalisis;
  /** Por qué no hay índice (poca actividad, sin modelo...). Nulo si se analizó o todavía no. */
  reason: string | null;
  /** Hora del último cálculo. Nulo si todavía no se analizó. */
  calculated_at: string | null;
  alerts: AlertaDeSesion[];
  /** Cada aparición o subida de nivel, en orden. Sin el campo (un backend viejo), no se muestra. */
  alert_history?: EntradaDelHistorial[];
  /** Las métricas del cierre. Nulas mientras la sesión sigue abierta o si no se pudo analizar. */
  metrics?: Metricas | null;
}

/** El análisis de una sesión: su estado, el último cálculo y las alertas vigentes. */
export async function traerAnalisis(examenId: number, sesionId: number, senal?: AbortSignal): Promise<Analisis> {
  const analisis = await pedir<Analisis>(
    `${API_CONFIG.ENDPOINTS.MONITORED_QUIZZES}/${examenId}/sessions/${sesionId}/analysis`,
    senal
  );
  // Sin la lista de alertas (una respuesta rota o de otra forma) se muestra como sin alertas, no en blanco.
  return { ...analisis, alerts: Array.isArray(analisis?.alerts) ? analisis.alerts : [] };
}

/**
 * Lo que se sabe de la integridad de los registros de una sesión (HU09).
 *
 * intact: son los mismos que se sellaron. altered: algo no coincide con lo publicado. not_sealed_yet y pending:
 * todavía no hay con qué comparar. unavailable: no se pudo consultar la red, que no dice nada de los registros.
 * purged: ya no se conservan. Vacío: está sellada y nunca se verificó.
 */
export type ResultadoDeVerificacion =
  | "intact" | "altered" | "not_sealed_yet" | "pending" | "unavailable" | "purged" | "";

export interface Verificacion {
  result: ResultadoDeVerificacion;
  /** Un código para quien investigue. No se muestra: solo elige qué dice «Alterado». */
  reason: string | null;
  verified_at: string | null;
  sealed_at: string | null;
  /** Cuándo quedó la huella en la red, según la red. */
  published_at: string | null;
  /** Desde cuándo se puede sellar. Nulo si la sesión sigue abierta o ya está sellada. */
  seal_expected_from: string | null;
  /** El sello es muy posterior al cierre. */
  sealed_after_close: boolean;
  /** Falso si se selló sin el análisis del cierre. */
  analysis_complete: boolean;
  later_analyses: boolean;
  /** La huella, en hexadecimal. */
  digest: string | null;
  /** El comprobante, en el formato que acepta la página de la red. */
  receipt: string | null;
  block_number: number | null;
  network_name: string | null;
  check_url: string | null;
}

const rutaDeVerificacion = (examenId: number, sesionId: number) =>
  `${API_CONFIG.ENDPOINTS.MONITORED_QUIZZES}/${examenId}/sessions/${sesionId}/verification`;

/** La última verificación de una sesión, o el estado de su sello. No consulta la red. */
export function traerVerificacion(examenId: number, sesionId: number, senal?: AbortSignal): Promise<Verificacion> {
  return pedir<Verificacion>(rutaDeVerificacion(examenId, sesionId), senal);
}

/**
 * Verifica ahora, contra la red. Puede tardar unos diez segundos. Con el relevo, el pedido a la red lo lleva el
 * navegador de este docente: si estaba descansando, se lo despierta.
 */
export function verificar(examenId: number, sesionId: number, senal?: AbortSignal): Promise<Verificacion> {
  despertarRelevo();
  return pedir<Verificacion>(rutaDeVerificacion(examenId, sesionId), senal, "POST");
}

/**
 * Cómo se llama al alumno de una sesión en la pantalla.
 *
 * Tres casos. Si el backend pudo descifrar el nombre, va el nombre. Si solo
 * pudo con el identificador, va «Alumno 41», que es el número del aula virtual.
 * Y si no pudo con ninguno de los dos, manda un `moodle_user_id` negativo —un
 * centinela, único por sesión, para que el panel no junte por error sesiones
 * sin relación— y ahí no hay identidad que mostrar: decir «Alumno -29» sería
 * enseñar un número interno como si fuera un legajo.
 *
 * La sesión aparece igual, a propósito: si no, el docente no tendría forma de
 * saber que le falta alguien.
 */
export function nombreDeAlumno(sesion: Pick<Sesion, "student_name" | "moodle_user_id">): string {
  if (sesion.student_name) return sesion.student_name;
  if (sesion.moodle_user_id < 0) return "Alumno sin identificar";
  return `Alumno ${sesion.moodle_user_id}`;
}
