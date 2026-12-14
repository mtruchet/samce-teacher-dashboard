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
 * Si el backend llega directo contesta 404 a la primera pregunta, y el panel no vuelve a preguntar.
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
        signal: AbortSignal.any([senal, AbortSignal.timeout(PLAZO_DE_LA_RED)]),
      });
      respuesta = { status: r.status, body: await r.text() };
      perdidos = 0;
    } catch {
      if (senal.aborted) return;
      perdidos += 1;
    }
    // Si no llega, el backend se cansa de esperar y lo reintenta solo.
    await fetch(`${API_CONFIG.BASE_URL}${API_CONFIG.ENDPOINTS.NETWORK_RELAY}/${pedido.id}`, {
      method: "POST",
      headers: { ...cabeceras, "Content-Type": "application/json" },
      body: JSON.stringify(respuesta),
      signal: senal,
    }).catch(() => undefined);
  }

  while (!senal.aborted) {
    const sesion = getStoredSession();
    if (!sesion) return;
    if (perdidos >= VIAJES_PERDIDOS) {
      perdidos = 0;
      await dormir(DESCANSO_MS, senal);
      continue;
    }
    const cabeceras = { Authorization: `Bearer ${sesion.token}` };
    try {
      const r = await fetch(`${API_CONFIG.BASE_URL}${API_CONFIG.ENDPOINTS.NETWORK_RELAY}/next`, {
        headers: cabeceras,
        signal: AbortSignal.any([senal, AbortSignal.timeout(PLAZO_DE_LA_PREGUNTA)]),
      });
      // No hace falta, o el ingreso venció: de eso avisa el resto del panel.
      if (r.status === 404 || r.status === 401) return;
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
