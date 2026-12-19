import type { Plugin } from "vite";
import { DIRECCIONES_POR_OMISION, type Direcciones } from "./src/config/direcciones.ts";

/**
 * La política de seguridad de contenido (CSP) del panel: de dónde puede traer cosas y con quién puede hablar. Si un día
 * entrara código ajeno en la página, no podría cargar otro script ni mandar datos a otro lado.
 *
 * Va adentro de la página y no en las cabeceras de `vercel.json`, porque depende de las direcciones de cada instalación
 * (su backend y su campus), y esas solo las sabe la construcción. Las cabeceras que son iguales para todas sí están
 * allá, también `frame-ancestors`, que adentro de la página no vale.
 */

/** El origen de una dirección. Una relativa es del mismo sitio, que ya está permitido. */
const origen = (direccion: string): string => (URL.canParse(direccion) ? new URL(direccion).origin : "");

export function politicaDeContenido(direcciones: Direcciones): string {
  const reglas: Record<string, string[]> = {
    "default-src": ["'none'"],
    "script-src": ["'self'"],
    // El arranque tiene sus estilos en index.html, para pintarse antes de que llegue nada (ver ahí).
    "style-src": ["'self'", "'unsafe-inline'"],
    // Las fuentes chicas quedan escritas adentro de la hoja de estilos.
    "font-src": ["'self'", "data:"],
    // El logo de la institución lo sirve el campus.
    "img-src": ["'self'", "data:", origen(direcciones.VITE_MOODLE_URL)],
    // El backend, y la red de sellado, adonde el navegador lleva los pedidos del backend (services/relevo.ts).
    "connect-src": ["'self'", origen(direcciones.VITE_API_URL), origen(direcciones.VITE_BFA_TSA_URL)],
    "base-uri": ["'none'"],
    "form-action": ["'none'"],
  };
  return Object.entries(reglas)
    .map(([regla, valores]) => [regla, ...new Set(valores.filter(Boolean))].join(" "))
    .join("; ");
}

/** Escribe la política en la página construida. En desarrollo no va: Vite agrega ahí sus propios scripts. */
export function politicaEnLaPagina(entorno: Record<string, string>): Plugin {
  const direcciones = Object.fromEntries(
    Object.entries(DIRECCIONES_POR_OMISION).map(([nombre, valor]) => [nombre, entorno[nombre] || valor])
  ) as Direcciones;
  return {
    name: "samce-politica-de-contenido",
    apply: "build",
    // Sin ellas el panel construido apunta a la réplica del equipo o a la propia máquina: en otra instalación, es un error.
    buildStart() {
      for (const nombre of ["VITE_API_URL", "VITE_MOODLE_URL"] as const) {
        if (!entorno[nombre]) this.warn(`falta ${nombre}: el panel va a usar ${direcciones[nombre]}`);
      }
    },
    transformIndexHtml: () => [
      {
        tag: "meta",
        attrs: { "http-equiv": "Content-Security-Policy", content: politicaDeContenido(direcciones) },
        // Antes que nada: solo vale para lo que viene después.
        injectTo: "head-prepend",
      },
    ],
  };
}
