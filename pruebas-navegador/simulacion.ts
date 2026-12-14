import type { Page, Route } from "@playwright/test";
import sesionesDelContrato from "../src/test/contrato/sesiones_con_resumen.json" with { type: "json" };
import verificacionIntacta from "../src/test/contrato/verificacion_intacta.json" with { type: "json" };
import verificacionSinSellar from "../src/test/contrato/verificacion_sin_sellar.json" with { type: "json" };
import verificacionSinVerificar from "../src/test/contrato/verificacion_sellada_sin_verificar.json" with { type: "json" };
import analisisCerrado from "../src/test/contrato/analisis_cerrado.json" with { type: "json" };

/**
 * El backend simulado de las pruebas de navegador.
 *
 * La construcción de prueba apunta la API a «/api» del mismo origen (ver playwright.config.ts), y acá se
 * contestan esos pedidos con datos falsos. Nunca sale un pedido a Railway ni a un backend local. Los nombres
 * de los alumnos son ficticios.
 *
 * Parte de los dos archivos del contrato (src/test/contrato/): las ocho situaciones de la lista y el
 * análisis cerrado con historial copiado salen de ahí, así que si el contrato cambia, estas pruebas lo ven.
 */

type Nivel = "low" | "medium" | "high";
type Origen = "model" | "event";
type Estado = "not_analyzed" | "analyzed" | "insufficient_evidence" | "unavailable";

interface SesionFalsa {
  id: number;
  moodle_attempt_id: number;
  moodle_user_id: number;
  student_name: string;
  status: "open" | "closed" | "abandoned";
  started_at: string;
  closed_at?: string;
  capture: { state: string; gap_minutes?: number; dropped_events?: number; last_event_at?: string };
  risk_level: Nivel | null;
  alerts_count: number;
  alert_origins: Origen[];
  analysis_state: Estado;
  attempt_number: number;
  attempts_total: number;
}

export const EXAMEN = 1;
const CURSO = 7;

/** La sesión del docente, tal como la deja AuthCallback en sessionStorage después de canjear el token. */
const SESION_DEL_DOCENTE = {
  token: "token-de-prueba",
  username: "docente.prueba",
  displayName: "Docente de Prueba",
  role: "editingteacher",
  courseId: CURSO,
  courseName: "Álgebra y Geometría Analítica",
};

export const EXAMENES = [
  {
    id: EXAMEN,
    moodle_course_id: CURSO,
    moodle_quiz_id: 70,
    name: "Primer parcial",
    created_at: "2026-10-20T12:00:00Z",
    open_sessions: 2,
    closed_sessions: 19,
    abandoned_sessions: 1,
  },
];

/** Más sesiones finalizadas, para que la lista sea larga y la barra fija tenga algo que tapar. */
const NOMBRES = [
  "Agustina Molina", "Federico Herrera", "Camila Domínguez", "Santiago Romero", "Micaela Torres",
  "Nicolás Giménez", "Florencia Acosta", "Matías Medina", "Julieta Castro", "Lautaro Vega",
  "Sofía Navarro", "Ignacio Peralta", "Rocío Luna", "Gonzalo Paz", "Abril Correa",
];
const NIVELES_DE_LAS_DEMAS: Array<Nivel | null> = [
  "high", "medium", "low", null, "medium", "high", null, "low", "medium", "high", null, "low", "medium", null, "low",
];

function hora(base: string, minutos: number): string {
  return new Date(Date.parse(base) + minutos * 60_000).toISOString();
}

export const SESIONES: SesionFalsa[] = [
  ...(sesionesDelContrato.body.sessions as SesionFalsa[]),
  ...NOMBRES.map((nombre, i): SesionFalsa => {
    const nivel = NIVELES_DE_LAS_DEMAS[i];
    const origenes: Origen[] = nivel === null ? [] : i % 3 === 0 ? ["model", "event"] : ["model"];
    const inicio = hora("2026-10-23T12:00:00Z", 2 + i);
    return {
      id: 600 + i,
      moodle_attempt_id: 9200 + i,
      moodle_user_id: 80 + i,
      student_name: nombre,
      status: "closed",
      started_at: inicio,
      closed_at: hora(inicio, 35 + i),
      capture: { state: "ok" },
      risk_level: nivel,
      alerts_count: origenes.length,
      alert_origins: origenes,
      analysis_state: "analyzed",
      attempt_number: 1,
      attempts_total: 1,
    };
  }),
];

/**
 * El historial (HU07): las finalizadas del examen y, para pasar de una página, las mismas dos veces más en otras dos
 * evaluaciones, una de un segundo curso. De la que cerró último a la más vieja, como el backend.
 */
const OTRO_CURSO = 8;
const HISTORIAL = [
  { examen: EXAMEN, nombre: "Primer parcial", curso: CURSO, materia: SESION_DEL_DOCENTE.courseName, dias: 0 },
  { examen: 2, nombre: "Recuperatorio del primer parcial", curso: CURSO, materia: SESION_DEL_DOCENTE.courseName, dias: 20 },
  { examen: 3, nombre: "Trabajo práctico integrador", curso: OTRO_CURSO, materia: "Bases de Datos", dias: 40 },
]
  .flatMap(({ examen, nombre, curso, materia, dias }, vuelta) =>
    SESIONES.filter((s) => s.status !== "open").map((s) => ({
      ...s,
      id: s.id + vuelta * 1000,
      started_at: hora(s.started_at, -dias * 1440),
      closed_at: hora(s.closed_at!, -dias * 1440),
      attempt_number: undefined,
      attempts_total: undefined,
      monitored_quiz_id: examen,
      quiz_name: nombre,
      course_id: curso,
      course_name: materia,
    }))
  )
  .sort((a, b) => Date.parse(b.closed_at) - Date.parse(a.closed_at));

/** El ingreso por el enlace general del campus, con los dos cursos del historial. */
const INGRESO_GENERAL = {
  ...SESION_DEL_DOCENTE,
  courseId: 0,
  courseName: "",
  courses: [{ id: CURSO, name: SESION_DEL_DOCENTE.courseName }, { id: OTRO_CURSO, name: "Bases de Datos" }],
};

function contestarHistorial(route: Route, url: URL) {
  const q = url.searchParams.get("q")?.toLocaleLowerCase("es");
  const curso = url.searchParams.get("course");
  const [desde, hasta] = ["from", "to"].map((p) => url.searchParams.get(p)!);
  const todas = HISTORIAL.filter((s) => {
    // El día de Argentina, como el backend.
    const dia = hora(s.closed_at, -180).slice(0, 10);
    return dia >= desde && dia <= hasta && (!q || s.student_name.toLocaleLowerCase("es").includes(q)) &&
      (!curso || s.course_id === Number(curso));
  });
  const [limite, salto] = ["limit", "offset"].map((p) => Number(url.searchParams.get(p)));
  return json(route, { sessions: todas.slice(salto, salto + limite), total: todas.length, truncated: false });
}

const PESO: Record<Nivel, number> = { low: 1, medium: 2, high: 3 };

/** El resumen se cuenta sobre toda la evaluación, como el backend: sin filtro ni página. */
function resumen(sesiones: SesionFalsa[] = SESIONES) {
  const sin = (estado: Estado) => sesiones.filter((s) => s.alerts_count === 0 && s.analysis_state === estado).length;
  return {
    total: sesiones.length,
    risk_high: sesiones.filter((s) => s.risk_level === "high").length,
    risk_medium: sesiones.filter((s) => s.risk_level === "medium").length,
    risk_low: sesiones.filter((s) => s.risk_level === "low").length,
    no_alerts: sin("analyzed"),
    not_analyzed: sin("not_analyzed"),
    insufficient_evidence: sin("insufficient_evidence"),
    unavailable: sin("unavailable"),
  };
}

function filtrar(consulta: URLSearchParams, sesiones: SesionFalsa[] = SESIONES): SesionFalsa[] {
  const nivel = consulta.get("risk_level");
  const estado = consulta.get("status");
  const analisis = consulta.get("analysis");
  const q = consulta.get("q")?.toLocaleLowerCase("es");
  let lista = sesiones.filter((s) => {
    if (nivel && s.risk_level !== nivel) return false;
    if (estado === "open" && s.status !== "open") return false;
    if (estado === "finished" && s.status === "open") return false;
    if (analisis === "no_alerts" && !(s.alerts_count === 0 && s.analysis_state === "analyzed")) return false;
    if (analisis && analisis !== "no_alerts" && !(s.alerts_count === 0 && s.analysis_state === analisis)) return false;
    if (q && !s.student_name.toLocaleLowerCase("es").includes(q)) return false;
    return true;
  });
  // Las en curso primero y, dentro de cada grupo, las más recientes arriba (o por nivel, si se pide).
  lista = [...lista].sort((a, b) => {
    const abierta = Number(b.status === "open") - Number(a.status === "open");
    if (abierta !== 0) return abierta;
    if (consulta.get("sort") === "risk_level") {
      const peso = (b.risk_level ? PESO[b.risk_level] : 0) - (a.risk_level ? PESO[a.risk_level] : 0);
      if (peso !== 0) return peso;
    }
    return Date.parse(b.started_at) - Date.parse(a.started_at);
  });
  return lista;
}

const EXPLICACION_MODELO: Record<Nivel, string> = {
  low: "Este examen se desarrolló de una forma apenas distinta a lo que suele verse en una evaluación.\nLo que más se notó:\n• En general, se tomó más tiempo que la mayoría para responder.",
  medium: "Este examen se desarrolló de una forma un poco distinta a lo que suele verse en una evaluación.\nLo que más se notó:\n• Pasó a otra ventana 4 veces.",
  high: "Este examen se desarrolló de una forma muy distinta a lo que suele verse en una evaluación.\nLo que más se notó:\n• Pasó a otra ventana 9 veces.\n• La vez más larga fue de 40 segundos.",
};
const EXPLICACION_EVENTO =
  "A las 09:20, en la pregunta 2, pegó de una sola vez un texto largo en una respuesta que todavía estaba vacía, algo poco común en un examen.";

/**
 * Las métricas del cierre, coherentes con las alertas de la sesión: con alerta, salió de la ventana y pegó un
 * texto (como dicen sus explicaciones); sin alertas, no salió ni pegó. Así las capturas no muestran «No pegó
 * texto» al lado de una alerta de pegado.
 */
const METRICAS_BASE = {
  outside_time_ratio: 0.1,
  typing_rate_median_per_s: 1.04,
  pasted_chars_ratio: 0,
  mouse_idle_longest_s: 0,
  question_time_median_s: 95,
  silence_longest_s: 60,
};
const metricasDe = (conAlertas: boolean) => ({
  ...METRICAS_BASE,
  outside_longest_s: conAlertas ? 40 : 0,
  largest_paste_chars: conAlertas ? 340 : 0,
});

function analisisDe(s: SesionFalsa) {
  if (s.id === 501) return analisisCerrado;
  const calculado = s.analysis_state === "not_analyzed" ? null : hora(s.started_at, 20);
  if (s.analysis_state !== "analyzed") {
    // El motivo con la forma del que manda el motor (insufficient_reason, en lenguaje llano): el veredicto lo
    // muestra tal cual. El del análisis no disponible el panel no lo muestra, así que va vacío.
    const motivo =
      s.analysis_state === "insufficient_evidence" ? "Hubo muy poca actividad durante el examen para poder analizarlo." : null;
    return { state: s.analysis_state, reason: motivo, calculated_at: calculado, alerts: [], alert_history: [], metrics: null };
  }
  const nivel = s.risk_level;
  const alertas = nivel
    ? s.alert_origins.map((origen) => ({
        origin: origen,
        level: origen === "model" ? nivel : "medium",
        explanation: origen === "model" ? EXPLICACION_MODELO[nivel] : EXPLICACION_EVENTO,
        level_since: hora(s.started_at, 12),
        created_at: hora(s.started_at, 12),
        updated_at: hora(s.started_at, 20),
      }))
    : [];
  const historial = alertas.map((a) => ({
    origin: a.origin,
    level: a.level,
    explanation: a.explanation,
    recorded_at: a.level_since,
    carried_over: false,
  }));
  return {
    state: "analyzed",
    reason: null,
    calculated_at: calculado,
    alerts: alertas,
    alert_history: historial,
    metrics: s.status === "open" ? null : metricasDe(alertas.length > 0),
  };
}

/**
 * Los eventos de una sesión: un pegado de texto, un pegado que no es texto, una salida a otra pestaña, una
 * salida de pantalla completa y tecleo de relleno, hasta pasar los 50 para que aparezca «Mostrar 50 más».
 */
function eventosDe(s: SesionFalsa) {
  const base = Date.parse(s.started_at);
  const tipos: Array<[string, Record<string, unknown>]> = [
    ["consent_accepted", {}],
    ["fullscreen", { on: true }],
    ["clipboard", { action: "paste", length: 340, slot: 2, qtype: "essay" }],
    ["focus_lost", {}],
    ["visibility_hidden", {}],
    ["visibility_visible", {}],
    ["focus_gained", { away_ms: 40_000 }],
    ["clipboard", { action: "paste", non_text: true, slot: 3 }],
    ["fullscreen", { on: false }],
  ];
  for (let i = 0; i < 71; i++) tipos.push(["key_activity", { count: 12 + (i % 7) }]);
  return tipos.map(([type, data], i) => {
    const cuando = new Date(base + (i + 1) * 20_000).toISOString();
    return { id: i + 1, seq: i + 1, context_id: "pestana-1", type, occurred_at: cuando, received_at: cuando, data };
  });
}

function json(route: Route, cuerpo: unknown, cabeceras: Record<string, string> = {}) {
  return route.fulfill({ status: 200, contentType: "application/json", headers: cabeceras, body: JSON.stringify(cuerpo) });
}

/** La respuesta de la lista para la consulta de `url`, sobre `sesiones`, como la arma el backend. */
function contestarLista(route: Route, url: URL, sesiones: SesionFalsa[] = SESIONES) {
  const todas = filtrar(url.searchParams, sesiones);
  const limite = Number(url.searchParams.get("limit") ?? "50");
  return json(route, { sessions: todas.slice(0, limite), summary: resumen(sesiones) }, { "X-Total-Count": String(todas.length) });
}

/**
 * Desde la consulta número `desde` de la lista, la sesión `id` llega entregada: el alumno entregó mientras el
 * docente miraba, y la fila pasa de «En curso» a «Finalizadas» con la actualización automática. Se agrega
 * después de `simularBackend`, y gana sobre su ruta de la lista.
 */
export async function entregarEnLaConsulta(page: Page, id: number, desde: number): Promise<void> {
  let consultas = 0;
  await page.route(
    (url) => /\/api\/monitored-quizzes\/\d+\/sessions$/.test(url.pathname),
    (route) => {
      consultas += 1;
      const sesiones =
        consultas < desde
          ? SESIONES
          : SESIONES.map((s) => (s.id === id ? { ...s, status: "closed" as const, closed_at: new Date().toISOString() } : s));
      return contestarLista(route, new URL(route.request().url()), sesiones);
    }
  );
}

/**
 * Un examen sin nadie rindiendo: las dos sesiones en curso llegan entregadas, y el examen las cuenta como
 * finalizadas. Es el caso más común fuera del horario del examen, y el que deja «En curso» vacío con o sin
 * filtro. Se agrega después de `simularBackend`, y gana sobre sus rutas de los exámenes y de la lista.
 */
export async function sinSesionesAbiertas(page: Page): Promise<void> {
  const cerradas = SESIONES.map((s) =>
    s.status === "open" ? { ...s, status: "closed" as const, closed_at: hora(s.started_at, 40) } : s
  );
  await page.route(
    (url) => url.pathname === "/api/monitored-quizzes",
    (route) =>
      json(
        route,
        EXAMENES.map((e) => ({ ...e, open_sessions: 0, closed_sessions: e.closed_sessions + e.open_sessions }))
      )
  );
  await page.route(
    (url) => /\/api\/monitored-quizzes\/\d+\/sessions$/.test(url.pathname),
    (route) => contestarLista(route, new URL(route.request().url()), cerradas)
  );
}

/**
 * La lista contesta con cada sesión pasada por `cambio`: para probar datos que el backend de hoy no manda (un
 * origen o un nivel que el panel no conoce). Se agrega después de `simularBackend`, y gana sobre su ruta de la lista.
 */
export async function cambiarSesiones(page: Page, cambio: (s: SesionFalsa) => object): Promise<void> {
  const cambiadas = SESIONES.map(cambio) as unknown as SesionFalsa[];
  await page.route(
    (url) => /\/api\/monitored-quizzes\/\d+\/sessions$/.test(url.pathname),
    (route) => contestarLista(route, new URL(route.request().url()), cambiadas)
  );
}

/**
 * Deja la sesión del docente guardada y contesta todos los pedidos a la API con los datos falsos. Con `general`, el
 * docente entró por el enlace que abarca todos sus cursos. `institucion` es la que configuró el campus.
 */
export async function simularBackend(
  page: Page,
  { general = false, institucion }: { general?: boolean; institucion?: object } = {}
): Promise<void> {
  await page.addInitScript((sesion) => {
    window.sessionStorage.setItem("samce_session", JSON.stringify(sesion));
  }, { ...(general ? INGRESO_GENERAL : SESION_DEL_DOCENTE), ...(institucion ? { institution: institucion } : {}) });

  await page.route("**/api/**", async (route) => {
    const url = new URL(route.request().url());
    const ruta = url.pathname.replace(/^\/api/, "");

    if (ruta === "/monitored-quizzes") return json(route, EXAMENES);

    if (ruta === "/sessions/history") return contestarHistorial(route, url);

    const lista = ruta.match(/^\/monitored-quizzes\/(\d+)\/sessions$/);
    if (lista) return contestarLista(route, url);

    const detalle = ruta.match(/^\/monitored-quizzes\/(\d+)\/sessions\/(\d+)\/(analysis|events|verification)$/);
    if (detalle) {
      const sesion = SESIONES.find((s) => s.id === Number(detalle[2]));
      if (!sesion) return route.fulfill({ status: 404, body: "" });
      if (detalle[3] === "analysis") return json(route, analisisDe(sesion));
      if (detalle[3] === "verification") {
        if (sesion.status === "open") return json(route, verificacionSinSellar);
        return json(route, route.request().method() === "POST" ? verificacionIntacta : verificacionSinVerificar);
      }
      const despuesDe = Number(url.searchParams.get("after_id") ?? "0");
      return json(route, eventosDe(sesion).filter((e) => e.id > despuesDe));
    }

    return route.fulfill({ status: 404, body: "" });
  });
}

/** Las direcciones de las vistas que se recorren. */
export const VISTAS = {
  lista: `/panel?examen=${EXAMEN}`,
  listaSinAlertas: `/panel?examen=${EXAMEN}&analisis=no_alerts`,
  listaRiesgoAlto: `/panel?examen=${EXAMEN}&nivel=high`,
  detalleAlto: `/panel?examen=${EXAMEN}&sesion=501`,
  detalleNoAnalizado: `/panel?examen=${EXAMEN}&sesion=505`,
  detalleNoSePudo: `/panel?examen=${EXAMEN}&sesion=506`,
  detalleEnCurso: `/panel?examen=${EXAMEN}&sesion=503`,
  // Con el rango escrito: las sesiones simuladas tienen fecha fija, y los últimos 90 días corren.
  historial: "/panel/historial?desde=2026-08-01&hasta=2026-12-31",
} as const;

/** Abre una vista y espera a que tenga contenido real (no el arranque). */
export async function abrir(page: Page, vista: string): Promise<void> {
  await page.goto(vista);
  if (vista.startsWith("/panel/historial")) {
    await page.locator(".tabla--historial tbody tr").first().waitFor();
  } else if (vista.includes("sesion=")) {
    await page.getByRole("heading", { name: "Registro de eventos" }).waitFor();
    await page.getByRole("heading", { name: "Análisis de la sesión" }).waitFor();
    await page.locator(".eventos tbody tr").first().waitFor();
  } else {
    await page.getByRole("heading", { name: "Resumen de la evaluación" }).waitFor();
    await page.locator(".lista table").first().waitFor();
  }
  // Las fuentes cambian los anchos: se mide con las definitivas.
  await page.evaluate(() => document.fonts.ready);
}
