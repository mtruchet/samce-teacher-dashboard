import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ingresar } from "../test/panel";
import { DESCANSO_MS, despertarRelevo, modoDeLaRed, relevar, suscribirModoDeLaRed } from "./relevo";
import { verificar } from "./sesionesService";

const BFA = "https://tsaapi.bfa.ar/api/tsa/";
type Opciones = RequestInit & { headers: Record<string, string> };

/** Contesta las preguntas de a una, y después deja esperando. `red` es la BFA. */
function simular(preguntas: Array<{ status: number; pedido?: object } | Error>, red: () => Promise<Response> = async () => new Response('{"status":"success"}')) {
  const cola = [...preguntas];
  const fetch = vi.fn((url: string, opciones: Opciones): Promise<Response> => {
    if (url.startsWith(BFA)) return red();
    if (!url.endsWith("/next")) return Promise.resolve(new Response(null, { status: 204 }));
    const p = cola.shift();
    if (p instanceof Error) return Promise.reject(p);
    if (p) return Promise.resolve(new Response(p.pedido ? JSON.stringify(p.pedido) : null, { status: p.status }));
    return new Promise((_, no) => opciones.signal!.addEventListener("abort", () => no(new Error("cortado"))));
  });
  vi.stubGlobal("fetch", fetch);
  const pedidos = (parte: string) => fetch.mock.calls.filter(([url]) => url.includes(parte));
  return { preguntas: () => pedidos("/next").length, aLaRed: () => pedidos(BFA), respuestas: () => pedidos("/network-relay/").filter(([u]) => !u.endsWith("/next")) };
}

const PEDIDO = { id: "abc", path: "stamp/", body: "file_hash=00" };

describe("el relevo de la red de sellado", () => {
  let corte: AbortController;
  beforeEach(() => {
    vi.useFakeTimers();
    ingresar();
    corte = new AbortController();
  });
  afterEach(() => {
    corte.abort();
    vi.useRealTimers();
    vi.unstubAllGlobals();
    sessionStorage.clear();
  });
  const andar = (ms = 0) => vi.advanceTimersByTimeAsync(ms);

  it("lleva el pedido a la red y devuelve la respuesta tal cual", async () => {
    const s = simular([{ status: 204 }, { status: 200, pedido: PEDIDO }], async () => new Response('{"status":"failure"}', { status: 404 }));
    void relevar(corte.signal);
    await andar();
    const [[url, opciones]] = s.aLaRed();
    expect(url).toBe(`${BFA}stamp/`);
    expect(opciones).toMatchObject({ method: "POST", body: "file_hash=00", credentials: "omit", referrerPolicy: "no-referrer", redirect: "manual" });
    // A la red no va el ingreso del docente.
    expect(opciones.headers).toEqual({ "Content-Type": "application/x-www-form-urlencoded" });
    const [[vuelta, respuesta]] = s.respuestas();
    expect(vuelta).toMatch(/\/network-relay\/abc$/);
    expect(respuesta.headers.Authorization).toBe("Bearer session-jwt");
    expect(JSON.parse(respuesta.body as string)).toEqual({ status: 404, body: '{"status":"failure"}' });
    expect(s.preguntas()).toBe(3);
  });

  it("una redirección de la red no se sigue ni se entrega como si fuera la respuesta", async () => {
    // Lo que da fetch con redirect: "manual". El estado y el cuerpo son de otro servidor: no se mandan al backend.
    const redireccion = { type: "opaqueredirect", status: 302, text: async () => "<html>otro servidor</html>" } as unknown as Response;
    const s = simular([{ status: 200, pedido: PEDIDO }], async () => redireccion);
    void relevar(corte.signal);
    await andar();
    expect(s.aLaRed()[0][1]).toMatchObject({ redirect: "manual" });
    const [[, respuesta]] = s.respuestas();
    expect(JSON.parse(respuesta.body as string)).toEqual({ status: 0, body: "" });
  });

  it.each([
    ["401", { status: 401 }],
    ["el 404 del backend", { status: 404, pedido: { error: "the backend does not need a relay" } }],
  ])("con %s deja de preguntar", async (_, respuesta) => {
    const s = simular([respuesta]);
    await relevar(corte.signal);
    expect(s.preguntas()).toBe(1);
  });

  it.each([
    ["sin cuerpo", { status: 404 }],
    ["con otro mensaje", { status: 404, pedido: { error: "not found" } }],
  ])("un 404 que no es del backend (%s) se reintenta", async (_, respuesta) => {
    const s = simular([respuesta, { status: 204 }]);
    void relevar(corte.signal);
    await andar();
    expect(s.preguntas()).toBe(1);
    await andar(5_000);
    expect(s.preguntas()).toBe(3);
  });

  it("sabe si el backend usa el relevo o le habla directo a la red, por lo que contesta (AU81)", async () => {
    simular([{ status: 204 }]);
    void relevar(corte.signal);
    await andar();
    expect(modoDeLaRed()).toBe("relevo");
    corte.abort();

    simular([{ status: 404, pedido: { error: "the backend does not need a relay" } }]);
    await relevar(new AbortController().signal);
    expect(modoDeLaRed()).toBe("directo");
  });

  it("suscribirModoDeLaRed avisa solo al cambiar y deja de avisar al desuscribirse", async () => {
    // Asegurar un estado inicial conocido antes de suscribir.
    simular([{ status: 404, pedido: { error: "the backend does not need a relay" } }]);
    await relevar(new AbortController().signal);
    expect(modoDeLaRed()).toBe("directo");

    const avisos = vi.fn();
    const dejar = suscribirModoDeLaRed(avisos);

    // Mismo estado: no notifica.
    simular([{ status: 404, pedido: { error: "the backend does not need a relay" } }]);
    await relevar(new AbortController().signal);
    expect(avisos).toHaveBeenCalledTimes(0);

    // Cambia a relevo: notifica.
    simular([{ status: 204 }]);
    const c1 = new AbortController();
    void relevar(c1.signal);
    await andar();
    expect(modoDeLaRed()).toBe("relevo");
    expect(avisos).toHaveBeenCalledTimes(1);
    c1.abort();

    // Se desuscribe: ya no notifica aunque cambie de nuevo.
    dejar();
    simular([{ status: 404, pedido: { error: "the backend does not need a relay" } }]);
    await relevar(new AbortController().signal);
    expect(modoDeLaRed()).toBe("directo");
    expect(avisos).toHaveBeenCalledTimes(1);
  });

  it("sin ingreso no pregunta nada", async () => {
    sessionStorage.clear();
    const s = simular([]);
    await relevar(corte.signal);
    expect(s.preguntas()).toBe(0);
  });

  it("no lleva nada a una ruta que no sea de la red", async () => {
    const s = simular([{ status: 200, pedido: { ...PEDIDO, path: "//otro.sitio/" } }, { status: 200, pedido: { ...PEDIDO, path: "../x/" } }]);
    void relevar(corte.signal);
    await andar();
    expect(s.aLaRed()).toHaveLength(0);
  });

  it("si la respuesta de la red no llega al backend, insiste: perderla publicaría la huella otra vez", async () => {
    const s = simular([{ status: 200, pedido: PEDIDO }]);
    const contestar = vi.mocked(fetch).getMockImplementation()!;
    const vueltas = [() => Promise.reject(new TypeError("Failed to fetch")), async () => new Response(null, { status: 502 }), async () => new Response(null, { status: 204 })];
    vi.mocked(fetch).mockImplementation((url, o) => (String(url).endsWith("/abc") ? vueltas.shift()!() : contestar(url, o)));
    void relevar(corte.signal);
    await andar(5_000);
    expect(s.aLaRed()).toHaveLength(1);
    expect(s.respuestas().map(([, o]) => o.body)).toEqual(Array(3).fill(JSON.stringify({ status: 200, body: '{"status":"success"}' })));
  });

  it("si el backend ya no espera esa respuesta, no insiste", async () => {
    const s = simular([{ status: 200, pedido: PEDIDO }]);
    const contestar = vi.mocked(fetch).getMockImplementation()!;
    vi.mocked(fetch).mockImplementation((url, o) => (String(url).endsWith("/abc") ? Promise.resolve(new Response(null, { status: 404 })) : contestar(url, o)));
    void relevar(corte.signal);
    await andar(5_000);
    expect(s.respuestas()).toHaveLength(1);
  });

  it("si el backend falla, espera cada vez más", async () => {
    const s = simular([new Error("sin red"), { status: 502 }, { status: 204 }]);
    void relevar(corte.signal);
    await andar();
    expect(s.preguntas()).toBe(1);
    await andar(5_000);
    expect(s.preguntas()).toBe(2);
    await andar(9_999);
    expect(s.preguntas()).toBe(2);
    await andar(1);
    expect(s.preguntas()).toBe(4);
  });

  it("si no llega a la red lo dice, y a la tercera descansa", async () => {
    const pedido = { status: 200, pedido: PEDIDO };
    const s = simular([pedido, pedido, pedido], () => Promise.reject(new TypeError("Failed to fetch")));
    void relevar(corte.signal);
    await andar();
    expect(s.respuestas().map(([, o]) => JSON.parse(o.body as string))).toEqual(Array(3).fill({ status: 0, body: "" }));
    corte.abort();
    const fallando = simular(Array(8).fill(pedido), () => Promise.reject(new TypeError("Failed to fetch")));
    corte = new AbortController();
    void relevar(corte.signal);
    await andar();
    const antes = fallando.preguntas();
    expect(antes).toBeLessThan(8);
    await andar(DESCANSO_MS - 1);
    expect(fallando.preguntas()).toBe(antes);
    await andar(1);
    expect(fallando.preguntas()).toBeGreaterThan(antes);
  });

  it("si el docente pide una verificación, deja de descansar", async () => {
    const pedido = { status: 200, pedido: PEDIDO };
    const s = simular(Array(8).fill(pedido), () => Promise.reject(new TypeError("Failed to fetch")));
    void relevar(corte.signal);
    await andar();
    const antes = s.preguntas();
    await andar(60_000);
    expect(s.preguntas()).toBe(antes);
    // La verificación queda en la cola del backend para este navegador: tiene que volver a preguntar ya.
    void verificar(3, 7).catch(() => undefined);
    await andar();
    expect(s.preguntas()).toBeGreaterThan(antes);
  });

  it("despertar sin descanso no cambia nada", async () => {
    const s = simular([{ status: 204 }]);
    void relevar(corte.signal);
    await andar();
    despertarRelevo();
    await andar();
    expect(s.preguntas()).toBe(2);
  });

  it("al cerrar el panel corta todo", async () => {
    const s = simular([]);
    const fin = relevar(corte.signal);
    await andar();
    corte.abort();
    await fin;
    await andar(120_000);
    expect(s.preguntas()).toBe(1);
  });
});
