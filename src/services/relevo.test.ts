import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ingresar } from "../test/panel";
import { DESCANSO_MS, relevar } from "./relevo";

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
    expect(opciones).toMatchObject({ method: "POST", body: "file_hash=00", credentials: "omit", referrerPolicy: "no-referrer" });
    // A la red no va el ingreso del docente.
    expect(opciones.headers).toEqual({ "Content-Type": "application/x-www-form-urlencoded" });
    const [[vuelta, respuesta]] = s.respuestas();
    expect(vuelta).toMatch(/\/network-relay\/abc$/);
    expect(respuesta.headers.Authorization).toBe("Bearer session-jwt");
    expect(JSON.parse(respuesta.body as string)).toEqual({ status: 404, body: '{"status":"failure"}' });
    expect(s.preguntas()).toBe(3);
  });

  it.each([404, 401])("con %s deja de preguntar", async (status) => {
    const s = simular([{ status }]);
    await relevar(corte.signal);
    expect(s.preguntas()).toBe(1);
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
