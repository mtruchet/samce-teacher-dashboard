import { beforeEach, describe, expect, it, vi } from "vitest";
// La dirección sale de la configuración, no escrita a mano: el .env.local de cada máquina la cambia.
import { API_CONFIG } from "../config/api.config";
import {
  DemasiadosPedidos, EVENTOS_POR_PAGINA, SESIONES_TOPE, SesionVencida, exportarHistorial, exportarLista, exportarSesion, nombreDeAlumno, traerAnalisis, traerEventos, traerSesiones, verificar,
} from "./sesionesService";

function guardarSesion() {
  sessionStorage.setItem(
    "samce_session",
    JSON.stringify({
      token: "session-jwt",
      username: "docente.demo",
      displayName: "Docente de Prueba",
      role: "docente",
      courseId: 2,
      courseName: "Sistemas de Información II",
    })
  );
}

describe("traerEventos", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    sessionStorage.clear();
    guardarSesion();
  });

  it("pide los eventos de la sesión del examen, con la sesión del panel", async () => {
    const fetch = vi.fn().mockResolvedValue({ ok: true, status: 200, json: async () => [{ seq: 1 }] });
    vi.stubGlobal("fetch", fetch);

    const eventos = await traerEventos(3, 7);

    expect(eventos).toEqual([{ seq: 1 }]);
    const [url, opciones] = fetch.mock.calls[0];
    expect(url).toBe(`${API_CONFIG.BASE_URL}/monitored-quizzes/3/sessions/7/events?limit=${EVENTOS_POR_PAGINA}&after_id=0`);
    expect(opciones.headers.Authorization).toBe("Bearer session-jwt");
  });

  it("pide solo lo posterior a lo que ya tiene", async () => {
    const fetch = vi.fn().mockResolvedValue({ ok: true, status: 200, json: async () => [] });
    vi.stubGlobal("fetch", fetch);

    await traerEventos(3, 7, 441);

    expect(fetch.mock.calls[0][0]).toContain("after_id=441");
    // El cursor es el orden de llegada: con after_seq se perdían los eventos que llegaban tarde.
    expect(fetch.mock.calls[0][0]).not.toContain("after_seq");
  });

  it("la primera vez pide desde el principio, con after_id en cero", async () => {
    const fetch = vi.fn().mockResolvedValue({ ok: true, status: 200, json: async () => [] });
    vi.stubGlobal("fetch", fetch);

    await traerEventos(3, 7, 0);

    expect(fetch.mock.calls[0][0]).toContain("after_id=0");
  });

  it("distingue la sesión vencida de cualquier otro fallo", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue({ ok: false, status: 401, json: async () => ({}) }));
    await expect(traerEventos(3, 7)).rejects.toBeInstanceOf(SesionVencida);

    vi.stubGlobal("fetch", vi.fn().mockResolvedValue({ ok: false, status: 500, json: async () => ({}) }));
    const error = await traerEventos(3, 7).catch((e: unknown) => e);
    expect(error).toBeInstanceOf(Error);
    expect(error).not.toBeInstanceOf(SesionVencida);
  });

  it("sin sesión guardada no llama al backend", async () => {
    sessionStorage.clear();
    const fetch = vi.fn();
    vi.stubGlobal("fetch", fetch);

    await expect(traerEventos(3, 7)).rejects.toBeInstanceOf(SesionVencida);
    expect(fetch).not.toHaveBeenCalled();
  });

  it("un pedido cancelado por quien lo hizo se corta con un AbortError, que no es una sesión vencida", async () => {
    // Un fetch que solo termina si se lo cancela, como el del navegador con la señal.
    const fetch = vi.fn(
      (_url: string, opciones: RequestInit) =>
        new Promise<Response>((_, rechazar) => {
          opciones.signal!.addEventListener("abort", () => rechazar(opciones.signal!.reason));
        })
    );
    vi.stubGlobal("fetch", fetch);
    const control = new AbortController();

    const pedido = traerEventos(3, 7, 0, control.signal).catch((e: unknown) => e);
    control.abort();
    const error = await pedido;

    expect(fetch.mock.calls[0][1].signal!.aborted).toBe(true);
    expect(error).toMatchObject({ name: "AbortError" });
    expect(error).not.toBeInstanceOf(SesionVencida);
  });
});

// El backend manda un `moodle_user_id` negativo cuando no pudo descifrar la
// identidad del alumno: un centinela, único por sesión, para que el panel no
// junte por error sesiones sin relación. Mostrarlo como «Alumno -29» sería
// enseñar un número interno como si fuera un legajo.
describe("nombreDeAlumno", () => {
  it("usa el nombre cuando llegó", () => {
    expect(nombreDeAlumno({ student_name: "Ana Gómez", moodle_user_id: 41 })).toBe("Ana Gómez");
  });

  it("cae al número del aula virtual cuando no hay nombre", () => {
    expect(nombreDeAlumno({ student_name: "", moodle_user_id: 41 })).toBe("Alumno 41");
  });

  it("no muestra el centinela negativo, porque no identifica a nadie", () => {
    expect(nombreDeAlumno({ student_name: "", moodle_user_id: -29 })).toBe("Alumno sin identificar");
  });
});

describe("traerSesiones", () => {
  beforeEach(() => {
    sessionStorage.clear();
    guardarSesion();
  });

  const respuesta = (cuerpo: unknown, total: string | null = null) => ({
    ok: true, status: 200, json: async () => cuerpo, headers: new Headers(total === null ? {} : { "X-Total-Count": total }),
  });

  it("pide las del examen con el límite en la dirección, sin pasar el tope del backend", async () => {
    const fetch = vi.fn().mockResolvedValue(respuesta([]));
    vi.stubGlobal("fetch", fetch);

    await traerSesiones(3, 100);
    await traerSesiones(3, SESIONES_TOPE + 50);

    expect(fetch.mock.calls[0][0]).toBe(`${API_CONFIG.BASE_URL}/monitored-quizzes/3/sessions?limit=100&include=summary`);
    expect(fetch.mock.calls[1][0]).toContain(`limit=${SESIONES_TOPE}`);
  });

  it("manda los filtros que tienen valor, con los nombres de la API", async () => {
    const fetch = vi.fn().mockResolvedValue(respuesta([]));
    vi.stubGlobal("fetch", fetch);

    await traerSesiones(3, 50, { nivel: "high", estado: "finished", analisis: "not_analyzed", q: "Núñez", orden: "risk_level" });
    await traerSesiones(3, 50, { orden: undefined, q: "" });

    const url = new URL(fetch.mock.calls[0][0]);
    expect(url.searchParams.get("risk_level")).toBe("high");
    expect(url.searchParams.get("status")).toBe("finished");
    expect(url.searchParams.get("analysis")).toBe("not_analyzed");
    expect(url.searchParams.get("q")).toBe("Núñez");
    expect(url.searchParams.get("sort")).toBe("risk_level");
    const predeterminada = new URL(fetch.mock.calls[1][0]);
    expect([...predeterminada.searchParams.keys()].sort()).toEqual(["include", "limit"]);
  });

  it("lee el total de la cabecera y el resumen, y tolera el arreglo de un backend viejo", async () => {
    const resumen = { total: 2, risk_high: 1, risk_medium: 0, risk_low: 0, no_alerts: 1, not_analyzed: 0, insufficient_evidence: 0, unavailable: 0 };
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(respuesta({ sessions: [], summary: resumen }, "7")));
    expect(await traerSesiones(3)).toEqual({ sesiones: [], total: 7, resumen });

    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(respuesta([])));
    expect(await traerSesiones(3)).toEqual({ sesiones: [], total: null, resumen: null });
  });

  it("un total que no es un número se toma como desconocido, así nunca se ve «NaN de 30»", async () => {
    for (const raro of ["", "muchas", "-3", "2.5"]) {
      vi.stubGlobal("fetch", vi.fn().mockResolvedValue(respuesta([], raro)));
      expect((await traerSesiones(3)).total).toBeNull();
    }
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(respuesta([], "0")));
    expect((await traerSesiones(3)).total).toBe(0);
  });
});

describe("traerAnalisis", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    sessionStorage.clear();
    guardarSesion();
  });

  it("pide el análisis de la sesión del examen, con la sesión del panel", async () => {
    const cuerpo = { state: "analyzed", reason: null, calculated_at: "2026-10-23T14:30:05.123Z", alerts: [] };
    const fetch = vi.fn().mockResolvedValue({ ok: true, status: 200, json: async () => cuerpo });
    vi.stubGlobal("fetch", fetch);

    const analisis = await traerAnalisis(3, 7);

    expect(analisis).toEqual(cuerpo);
    const [url, opciones] = fetch.mock.calls[0];
    expect(url).toBe(`${API_CONFIG.BASE_URL}/monitored-quizzes/3/sessions/7/analysis`);
    expect(opciones.headers.Authorization).toBe("Bearer session-jwt");
  });

  it("un análisis sin la lista de alertas se lee como sin alertas, no rompe la pantalla", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue({ ok: true, status: 200, json: async () => ({ foo: 1 }) }));
    expect((await traerAnalisis(3, 7)).alerts).toEqual([]);

    vi.stubGlobal("fetch", vi.fn().mockResolvedValue({ ok: true, status: 200, json: async () => ({ alerts: "nada" }) }));
    expect((await traerAnalisis(3, 7)).alerts).toEqual([]);
  });

  it("distingue una sesión vencida de cualquier otro fallo", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue({ ok: false, status: 401 }));
    await expect(traerAnalisis(3, 7)).rejects.toBeInstanceOf(SesionVencida);

    vi.stubGlobal("fetch", vi.fn().mockResolvedValue({ ok: false, status: 500 }));
    await expect(traerAnalisis(3, 7)).rejects.toThrow("respondió 500");
  });

  it("sin sesión guardada no llega a pedir nada", async () => {
    sessionStorage.clear();
    const fetch = vi.fn();
    vi.stubGlobal("fetch", fetch);
    await expect(traerAnalisis(3, 7)).rejects.toBeInstanceOf(SesionVencida);
    expect(fetch).not.toHaveBeenCalled();
  });
});

describe("la exportación (HU08)", () => {
  const contestar = (cabeceras: Record<string, string> = {}) => {
    const fetch = vi.fn<(url: string, opciones: RequestInit) => Promise<Response>>(async () => new Response("contenido", { headers: cabeceras }));
    vi.stubGlobal("fetch", fetch);
    return fetch;
  };
  beforeEach(() => {
    vi.restoreAllMocks();
    sessionStorage.clear();
    guardarSesion();
  });

  it("cada una pide su ruta, con los parámetros de su pantalla y el formato, y sin los de la página", async () => {
    const fetch = contestar();
    await exportarLista(3, { nivel: "high", estado: "finished", analisis: "no_alerts", q: "Núñez", orden: "risk_level" }, "csv");
    await exportarLista(3, {}, "pdf");
    await exportarHistorial({ desde: "2026-09-01", hasta: "2026-09-30", q: "ana", curso: 5 }, "csv");
    await exportarSesion(3, 7, "pdf");
    expect(fetch.mock.calls.map(([url]) => url.replace(API_CONFIG.BASE_URL, ""))).toEqual([
      "/monitored-quizzes/3/sessions/export?risk_level=high&status=finished&analysis=no_alerts&q=N%C3%BA%C3%B1ez&sort=risk_level&format=csv",
      "/monitored-quizzes/3/sessions/export?format=pdf",
      "/sessions/history/export?from=2026-09-01&to=2026-09-30&q=ana&course=5&format=csv",
      "/monitored-quizzes/3/sessions/7/export?format=pdf",
    ]);
    expect((fetch.mock.calls[0][1].headers as Record<string, string>).Authorization).toBe("Bearer session-jwt");
  });

  it("lee el nombre del archivo y si salió recortado", async () => {
    contestar({
      "Content-Disposition": `attachment; filename="samce_parcial_2026-12-13.csv"; filename*=UTF-8''samce_parcial_2026-12-13.csv`,
      "X-Export-Truncated": "true",
    });
    const archivo = await exportarLista(3, {}, "csv");
    expect(archivo).toMatchObject({ nombre: "samce_parcial_2026-12-13.csv", recortada: true });
    expect(await archivo.contenido.text()).toBe("contenido");
  });

  it("sin el nombre usa uno con la extensión del formato", async () => {
    contestar();
    expect(await exportarSesion(3, 7, "pdf")).toMatchObject({ nombre: "samce.pdf", recortada: false });
  });

  it("distingue la sesión vencida de cualquier otro fallo", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response(null, { status: 401 })));
    await expect(exportarLista(3, {}, "csv")).rejects.toBeInstanceOf(SesionVencida);
    vi.stubGlobal("fetch", vi.fn(async () => new Response(null, { status: 500 })));
    await expect(exportarLista(3, {}, "csv")).rejects.not.toBeInstanceOf(SesionVencida);
    await expect(exportarLista(3, {}, "csv")).rejects.not.toBeInstanceOf(DemasiadosPedidos);
  });

  it.each([
    ["3", 3],
    [null, null],
    ["Wed, 16 Dec 2026 10:00:00 GMT", null],
    ["0", null],
  ])("con 429 pide esperar, y lee Retry-After %s como %s", async (cabecera, segundos) => {
    const cabeceras: Record<string, string> = cabecera === null ? {} : { "Retry-After": cabecera };
    vi.stubGlobal("fetch", vi.fn(async () => new Response(null, { status: 429, headers: cabeceras })));
    const error = await exportarLista(3, {}, "csv").catch((e: unknown) => e);
    expect(error).toBeInstanceOf(DemasiadosPedidos);
    expect((error as DemasiadosPedidos).segundos).toBe(segundos);
  });

  it("la verificación también avisa el 429", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response(null, { status: 429, headers: { "Retry-After": "2" } })));
    await expect(verificar(3, 7)).rejects.toBeInstanceOf(DemasiadosPedidos);
  });
});
