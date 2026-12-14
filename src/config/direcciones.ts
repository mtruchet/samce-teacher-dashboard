/**
 * Las direcciones por omisión, para cuando falta la variable de entorno. Están aparte de `api.config.ts` porque las
 * usa también la construcción (`politica.ts`), que no tiene `import.meta.env`: la política de seguridad tiene que
 * permitir justo las mismas direcciones que el panel usa.
 */
export const DIRECCIONES_POR_OMISION = {
  VITE_API_URL: "http://localhost:8080",
  VITE_MOODLE_URL: "https://samce-entorno-moodle-production.up.railway.app",
  VITE_BFA_TSA_URL: "https://tsaapi.bfa.ar/api/tsa/",
} as const;

export type Direcciones = Record<keyof typeof DIRECCIONES_POR_OMISION, string>;
