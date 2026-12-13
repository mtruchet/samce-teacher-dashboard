import "@testing-library/jest-dom/vitest";
import { afterEach } from "vitest";
import { cleanup, configure } from "@testing-library/react";

// Las pantallas se cargan con `lazy`: la primera prueba que entra a una paga
// la transformación del módulo dentro del plazo de `findBy`. Con el segundo por
// defecto, una máquina cargada hacía fallar pruebas que en la corrida
// siguiente pasaban.
configure({ asyncUtilTimeout: 3000 });

// Sin esto, @testing-library/react no desmonta los componentes entre tests
// del mismo archivo cuando vitest no corre con `globals: true` (no es el
// caso acá), y los renders se van acumulando en el DOM entre tests.
afterEach(() => {
  cleanup();
});

// Ninguna prueba sale a la red: la que necesita una respuesta la simula. Sin esto, un componente que consulta algo
// que la prueba no simuló le preguntaba al backend de la máquina de quien la corre, si estaba levantado.
globalThis.fetch = () => Promise.reject(new Error("sin red en las pruebas"));

// jsdom no desplaza la página: sin esto, cada cambio de vista del panel (que la sube antes de enfocar el h1)
// llenaba la salida de «Not implemented: window.scrollTo».
window.scrollTo = () => {};
