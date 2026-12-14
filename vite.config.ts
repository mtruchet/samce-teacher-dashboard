/// <reference types="vitest/config" />
import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";
import { politicaEnLaPagina } from "./politica.ts";

// https://vitejs.dev/config/
export default defineConfig(({ mode }) => ({
  plugins: [react(), politicaEnLaPagina(loadEnv(mode, process.cwd(), "VITE_"))],
  server: {
    port: 5173,
    // El servidor de desarrollo tiene que fallar si el puerto está tomado, en
    // vez de correrse al 5174 en silencio: dos instancias sirviendo versiones
    // distintas del mismo código es la peor forma de perder una tarde.
    strictPort: true,
    watch: {
      // Sondeo en lugar de eventos del sistema de archivos. En Windows los
      // eventos nativos se pierden cuando una herramienta reescribe el archivo
      // entero en vez de modificarlo —lo hacen los formateadores, los scripts
      // y varios editores—, y entonces el servidor sigue sirviendo la versión
      // anterior sin avisar. Cuesta algo de CPU y evita perseguir fantasmas.
      usePolling: true,
      interval: 300,
    },
  },
  test: {
    environment: "jsdom",
    setupFiles: "./src/setupTests.ts",
    // Solo las pruebas de jsdom. Las de navegador (pruebas-navegador/*.spec.ts) son de Playwright y corren
    // con `npm run test:navegador`; Vitest no tiene que levantarlas.
    include: ["src/**/*.test.{ts,tsx}"],
    // Un `fetch` falso de una prueba no puede quedar vivo en la siguiente.
    unstubGlobals: true,
    // Vitest reemplaza los CSS por texto vacío, también con `?raw`. La prueba de contraste lee los tokens de
    // color como texto, y la de las hojas (src/estilos.test.ts) lee todas con `?raw`: esas lecturas tienen que
    // llegar tal cual. Los componentes importan su hoja sin `?raw`, y esa sigue vacía.
    css: { include: [/styles\/tokens\.css/, /\.css\?raw$/] },
  },
}));
