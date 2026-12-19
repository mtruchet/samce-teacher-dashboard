import { DIRECCIONES_POR_OMISION } from "./direcciones";

/**
 * Las direcciones de los dos sistemas con los que habla el panel.
 *
 * Las dos tienen un valor de respaldo, y no por comodidad: sin él, una variable
 * que falte deja `undefined` metido en el medio de una dirección. El enlace de
 * vuelta al campus se quedaba sin destino —y un enlace sin destino ni siquiera
 * es un enlace, con lo que tampoco existe para quien navega con teclado— y la
 * redirección terminaba en «undefined».
 *
 * El respaldo del backend es el de desarrollo, porque su dirección cambia con
 * cada despliegue y allá se define de verdad.
 *
 * El del campus apunta a la réplica del proyecto y no al Campus Virtual de la
 * facultad: el panel se abre desde el complemento local_samce, y el campus de
 * la facultad no lo tiene instalado. Mandar ahí a un docente lo dejaría dando
 * vueltas buscando un ítem de menú que no existe.
 */
export const API_CONFIG = {
  BASE_URL: import.meta.env.VITE_API_URL || DIRECCIONES_POR_OMISION.VITE_API_URL,
  /** El aula virtual, adonde se devuelve a quien llega sin sesión. */
  MOODLE_URL: import.meta.env.VITE_MOODLE_URL || DIRECCIONES_POR_OMISION.VITE_MOODLE_URL,
  /**
   * El lanzamiento que abarca todos los cursos del docente.
   *
   * Es una dirección de Moodle y no del backend a propósito: el docente ya
   * tiene su sesión del campus abierta, así que el salto es instantáneo y
   * vuelve con un token nuevo que autoriza todos sus cursos. Pedirlo por la
   * API obligaría a que SAMCE guarde qué cursos da cada docente, que es
   * justamente lo que no queremos duplicar.
   */
  MOODLE_LAUNCH_GENERAL: "/local/samce/launch_global.php",
  /**
   * La API de sello de la Blockchain Federal Argentina, adonde el navegador lleva los pedidos del backend (ver
   * `services/relevo.ts`). Está acá y no la dice el backend: así nadie puede mandar el navegador a otro lado.
   * Siempre termina en una sola barra, se la escriba como se la escriba, igual que SEAL_BFA_TSA_URL en el backend.
   */
  BFA_TSA_URL: (import.meta.env.VITE_BFA_TSA_URL || DIRECCIONES_POR_OMISION.VITE_BFA_TSA_URL).replace(/\/*$/, "/"),
  ENDPOINTS: {
    NETWORK_RELAY: "/network-relay",
    AUTH_MOODLE_VERIFY: "/auth/moodle/verify",
    MONITORED_QUIZZES: "/monitored-quizzes",
    HISTORY: "/sessions/history",
  },
} as const;
