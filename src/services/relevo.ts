import { API_CONFIG } from "../config/api.config";
import { getStoredSession } from "./authService";

/**
 * El relevo de la red de sellado (HU09).
 *
 * La Blockchain Federal Argentina solo contesta desde Argentina, y el backend puede estar alojado afuera. Mientras el
 * docente tiene el panel abierto, su navegador le pregunta al backend si hay algún pedido para la red, se lo lleva y le
 * devuelve la respuesta. El panel no decide nada ni interpreta nada: qué sellar y qué quiere decir cada respuesta lo
 * sabe el backend. Lo que pasa son huellas y recibos, que no dicen nada de nadie.
 *
 * Si el backend llega directo contesta 404 a la primera pregunta, con su propio mensaje, y el panel no vuelve a
 * preguntar. Un 404 sin ese mensaje no viene del backend y se trata como cualquier otra falla.
 */

/** Un pedido para llevar. A qué servidor se lleva lo decide el panel, nunca el backend. */
interface Pedido {
  id: string;
  path: string;
  body: string;
}

const RUTAS = ["stamp/", "verify/"];
/** Más que los 15 segundos que el backend espera un pedido. */
const PLAZO_DE_LA_PREGUNTA = 25_000;
/** Menos que los 10 segundos que el backend espera la respuesta. */
const PLAZO_DE_LA_RED = 9_000;
/** Después de tantos viajes sin llegar a la red, este navegador descansa: otro puede estar mejor ubicado. */
const VIAJES_PERDIDOS = 3;
export const DESCANSO_MS = 10 * 60_000;
const ESPERA_INICIAL = 5_000;
/** Cuántas veces, y cada cuánto, se le lleva una respuesta al backend. Entra en los 10 segundos que la espera. */
const INTENTOS_DE_DEVOLVER = 3;
const ESPERA_PARA_DEVOLVER = 700;
const ESPERA_MAXIMA = 60_000;

const dormir = (ms: number, senal: AbortSignal) =>
  new Promise<void>((listo) => {
    const reloj = setTimeout(terminar, ms);
    function terminar() {
      clearTimeout(reloj);
      senal.removeEventListener("abort", terminar);
      listo();
    }
    senal.addEventListener("abort", terminar);
  });

/** Lo que contesta el backend cuando le habla directo a la red (network_relay.go). */
const NO_HACE_FALTA = "the backend does not need a relay";

async function esElDelBackend(r: Response): Promise<boolean> {
  try {
    return ((await r.json()) as { error?: unknown })?.error === NO_HACE_FALTA;
  } catch {
    return false;
  }
}

/**
 * Cómo le habla el backend a la red, según lo que contestó al relevo: "directo" si dijo que no hace falta, "relevo" si
 * le pidió o le ofreció pedidos, "desconocido" mientras no contestó. Lo usa la memoria de la verificación (AU81).
 */
export type ModoDeLaRed = "desconocido" | "relevo" | "directo";
let modo: ModoDeLaRed = "desconocido";
const oyentesDelModo = new Set<() => void>();

function fijarModo(nuevo: ModoDeLaRed): void {
  if (modo === nuevo) return;
  modo = nuevo;
  for (const avisar of oyentesDelModo) avisar();
}

export function modoDeLaRed(): ModoDeLaRed {
  return modo;
}

export function suscribirModoDeLaRed(avisar: () => void): () => void {
  oyentesDelModo.add(avisar);
  return () => {
    oyentesDelModo.delete(avisar);
  };
}

/** Los relevos que están descansando, para despertarlos. */
const despertadores = new Set<() => void>();

/**
 * El docente acaba de pedir una verificación. El backend se la da solo a su navegador, así que si el relevo de este
 * navegador estaba descansando vuelve a preguntar ya: si no, el pedido esperaría hasta diez minutos y el docente vería
 * «No se pudo consultar la red» aunque la red ya conteste.
 */
export function despertarRelevo(): void {
  for (const despertar of despertadores) despertar();
}

/** Lleva pedidos hasta que `senal` se cancele, o hasta que el backend diga que no hace falta. */
export async function relevar(senal: AbortSignal): Promise<void> {
  let espera = ESPERA_INICIAL;
  let perdidos = 0;

  async function llevar(pedido: Pedido, cabeceras: Record<string, string>) {
    let respuesta = { status: 0, body: "" };
    try {
      const r = await fetch(API_CONFIG.BFA_TSA_URL + pedido.path, {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: pedido.body,
        credentials: "omit",
        referrerPolicy: "no-referrer",
        // Como el adaptador del backend, no sigue redirecciones: seguirla podría llevar la huella a otro lado. La
        // redirección llega opaca, con estado 0, y el backend la trata como un viaje que no llegó y la reintenta.
        redirect: "manual",
        signal: AbortSignal.any([senal, AbortSignal.timeout(PLAZO_DE_LA_RED)]),
      });
      // Contestó, aunque sea con una redirección: este navegador llega a la red y no cuenta como viaje perdido.
      respuesta = r.type === "opaqueredirect" ? { status: 0, body: "" } : { status: r.status, body: await r.text() };
      perdidos = 0;
    } catch {
      if (senal.aborted) return;
      perdidos += 1;
    }
    await devolver(pedido, respuesta, cabeceras);
  }

  /**
   * Le entrega al backend lo que contestó la red. Insiste si no llega: en un `stamp/` la huella ya quedó publicada, y sin
   * el recibo el backend la publicaría otra vez. Deja de insistir cuando el backend ya no espera la respuesta.
   */
  async function devolver(pedido: Pedido, respuesta: { status: number; body: string }, cabeceras: Record<string, string>) {
    for (let intento = 1; intento <= INTENTOS_DE_DEVOLVER; intento++) {
      try {
        const r = await fetch(`${API_CONFIG.BASE_URL}${API_CONFIG.ENDPOINTS.NETWORK_RELAY}/${pedido.id}`, {
          method: "POST",
          headers: { ...cabeceras, "Content-Type": "application/json" },
          body: JSON.stringify(respuesta),
          signal: senal,
        });
        if (r.status < 500) return;
      } catch {
        if (senal.aborted) return;
      }
      if (intento < INTENTOS_DE_DEVOLVER) await dormir(ESPERA_PARA_DEVOLVER, senal);
      if (senal.aborted) return;
    }
  }

  while (!senal.aborted) {
    const sesion = getStoredSession();
    if (!sesion) return;
    if (perdidos >= VIAJES_PERDIDOS) {
      perdidos = 0;
      // La verificación que pide el docente solo la puede llevar su navegador: si la pide, el descanso termina.
      const despertar = new AbortController();
      const alDespertar = () => despertar.abort();
      despertadores.add(alDespertar);
      await dormir(DESCANSO_MS, AbortSignal.any([senal, despertar.signal]));
      despertadores.delete(alDespertar);
      continue;
    }
    const cabeceras = { Authorization: `Bearer ${sesion.token}` };
    try {
      const r = await fetch(`${API_CONFIG.BASE_URL}${API_CONFIG.ENDPOINTS.NETWORK_RELAY}/next`, {
        headers: cabeceras,
        signal: AbortSignal.any([senal, AbortSignal.timeout(PLAZO_DE_LA_PREGUNTA)]),
      });
      // El ingreso venció: de eso avisa el resto del panel.
      if (r.status === 401) return;
      // Solo el 404 del backend dice que no hace falta. Otro, por ejemplo del borde del alojamiento durante un
      // redespliegue, es una falla más: se espera y se vuelve a preguntar.
      if (r.status === 404) {
        if (await esElDelBackend(r)) {
          fijarModo("directo");
          return;
        }
        throw new Error("el relevo respondió 404");
      }
      if (r.status === 200 || r.status === 204) fijarModo("relevo");
      if (r.status === 200) {
        const pedido = (await r.json()) as Pedido;
        // Sin esperarlo: mientras viaja puede llegar otro, por ejemplo la verificación que el docente acaba de pedir.
        if (RUTAS.includes(pedido.path)) void llevar(pedido, cabeceras);
      } else if (r.status !== 204) {
        throw new Error(`el relevo respondió ${r.status}`);
      }
      espera = ESPERA_INICIAL;
    } catch {
      if (senal.aborted) return;
      await dormir(espera, senal);
      espera = Math.min(espera * 2, ESPERA_MAXIMA);
    }
  }
}
