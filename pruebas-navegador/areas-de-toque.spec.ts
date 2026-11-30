import { expect, test, type Page } from "@playwright/test";
import { abrir, simularBackend, VISTAS } from "./simulacion";

/**
 * Con el dedo, los controles chicos del panel miden 44 px de alto como mínimo (DOC2-7). Con mouse, nada cambia.
 * El teléfono se emula con pantalla táctil (hasTouch e isMobile): así el navegador informa un puntero grueso.
 */

const CONTROLES_DE_LA_LISTA = {
  "Quitar filtros": ".control__resultado .boton-texto",
  "Ver de la fila": ".tabla td.tabla__eventos .boton-texto",
  "Todos mis cursos": ".barra__pantalla",
  Salir: ".barra__salir",
} as const;

const CONTROLES_DEL_DETALLE = {
  "Ver la explicación": ".historial__plegado > summary",
  "Ver en el registro": ".momentos__ir",
  "la miga": ".migas__volver",
} as const;

async function altos(page: Page, controles: Record<string, string>): Promise<Record<string, number>> {
  const medidos: Record<string, number> = {};
  for (const [nombre, selector] of Object.entries(controles)) {
    const caja = await page.locator(selector).first().boundingBox();
    expect(caja, `${nombre} no está en pantalla`).not.toBeNull();
    medidos[nombre] = Math.round(caja!.height);
  }
  return medidos;
}

async function sinDesborde(page: Page) {
  const ancho = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(ancho).toBeLessThanOrEqual(0);
}

test.describe("con el dedo, a 390 px", () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });

  test.beforeEach(async ({ page }) => {
    await simularBackend(page);
  });

  test("DOC2-7: los controles de la lista miden 44 px o más de alto", async ({ page }) => {
    await abrir(page, VISTAS.listaRiesgoAlto);
    expect(await page.evaluate(() => matchMedia("(pointer: coarse)").matches)).toBe(true);
    for (const [nombre, alto] of Object.entries(await altos(page, CONTROLES_DE_LA_LISTA))) {
      expect(alto, nombre).toBeGreaterThanOrEqual(44);
    }
    await sinDesborde(page);
  });

  test("DOC2-7: los controles del detalle miden 44 px o más de alto", async ({ page }) => {
    await abrir(page, VISTAS.detalleAlto);
    for (const [nombre, alto] of Object.entries(await altos(page, CONTROLES_DEL_DETALLE))) {
      expect(alto, nombre).toBeGreaterThanOrEqual(44);
    }
    await sinDesborde(page);
  });
});

test.describe("con mouse, a 1280 px", () => {
  test.use({ viewport: { width: 1280, height: 900 } });

  test.beforeEach(async ({ page }) => {
    await simularBackend(page);
  });

  test("DOC2-7: los controles conservan las medidas de hoy", async ({ page }) => {
    await abrir(page, VISTAS.listaRiesgoAlto);
    expect(await page.evaluate(() => matchMedia("(pointer: coarse)").matches)).toBe(false);
    const lista = await altos(page, CONTROLES_DE_LA_LISTA);
    await abrir(page, VISTAS.detalleAlto);
    const detalle = await altos(page, CONTROLES_DEL_DETALLE);
    // Las de antes del cambio: 28 px los botones de texto y los de la barra, 24 px la miga.
    expect({ ...lista, ...detalle }).toEqual({
      "Quitar filtros": 28,
      "Ver de la fila": 28,
      "Todos mis cursos": 28,
      Salir: 28,
      "Ver la explicación": 28,
      "Ver en el registro": 28,
      "la miga": 24,
    });
  });
});
