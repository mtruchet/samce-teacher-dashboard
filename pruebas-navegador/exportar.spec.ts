import { expect, test, type Page } from "@playwright/test";
import { abrir, simularBackend, VISTAS } from "./simulacion";

/**
 * La exportación (HU08) en un navegador de verdad: el diálogo modal (foco, Escape, fondo), cómo entra en cada ancho y
 * la descarga con el nombre que manda el backend.
 */

const NOMBRE = "samce_primer-parcial_2026-12-13";

/** El backend contesta la exportación; devuelve las direcciones pedidas. */
async function simularExportacion(page: Page, estado = 200): Promise<string[]> {
  const pedidas: string[] = [];
  await page.route(/\/export\?/, async (ruta) => {
    const url = new URL(ruta.request().url());
    pedidas.push(url.pathname + url.search);
    const formato = url.searchParams.get("format");
    await ruta.fulfill({
      status: estado,
      body: "contenido",
      headers: {
        "Access-Control-Allow-Origin": "*",
        "Access-Control-Expose-Headers": "Content-Disposition, X-Export-Truncated",
        "Content-Disposition": `attachment; filename="${NOMBRE}.${formato}"`,
      },
    });
  });
  return pedidas;
}

const boton = (page: Page) => page.getByRole("button", { name: /^Exportar/ });

for (const [vista, nombre] of [["lista", "la lista"], ["detalleAlto", "el detalle"], ["historial", "el historial"]] as const) {
  for (const ancho of [320, 390, 1280]) {
    test(`en ${nombre}, a ${ancho} px, el botón y el diálogo entran, y sus controles miden 44 px`, async ({ page }) => {
      await simularBackend(page, { general: vista === "historial" });
      await page.setViewportSize({ width: ancho, height: 800 });
      await abrir(page, VISTAS[vista]);
      const sobra = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      expect(sobra).toBeLessThanOrEqual(0);
      await boton(page).click();
      const dialogo = page.getByRole("dialog");
      const caja = (await dialogo.boundingBox())!;
      expect(caja.x).toBeGreaterThanOrEqual(0);
      expect(caja.x + caja.width).toBeLessThanOrEqual(ancho);
      expect(caja.y + caja.height).toBeLessThanOrEqual(800);
      for (const control of await dialogo.locator("label, button").all()) {
        expect((await control.boundingBox())!.height).toBeGreaterThanOrEqual(44);
      }
    });
  }
}

test("con el teclado: el foco entra en el formato, no sale del diálogo, y Escape lo devuelve al botón", async ({ page }) => {
  await simularBackend(page);
  await abrir(page, VISTAS.lista);
  await boton(page).focus();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("radio", { name: /CSV/ })).toBeFocused();
  await page.keyboard.press("ArrowDown");
  await expect(page.getByRole("radio", { name: /PDF/ })).toBeChecked();
  for (let i = 0; i < 8; i++) {
    await page.keyboard.press("Tab");
    // Entre vuelta y vuelta el foco puede pasar por el navegador (body), nunca por la página de atrás.
    expect(await page.evaluate(() => document.activeElement === document.body || !!document.activeElement!.closest("dialog"))).toBe(true);
  }
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(boton(page)).toBeFocused();
});

test("descarga el formato elegido con el nombre que manda el backend", async ({ page }) => {
  await simularBackend(page);
  const pedidas = await simularExportacion(page);
  await abrir(page, `${VISTAS.lista}&nivel=high`);
  await boton(page).click();
  await page.getByRole("radio", { name: /PDF/ }).check();
  const [bajada] = await Promise.all([page.waitForEvent("download"), page.getByRole("button", { name: "Descargar" }).click()]);
  expect(bajada.suggestedFilename()).toBe(`${NOMBRE}.pdf`);
  expect(pedidas).toHaveLength(1);
  expect(pedidas[0]).toMatch(/\/monitored-quizzes\/1\/sessions\/export\?risk_level=high&format=pdf$/);
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(boton(page)).toBeFocused();
});

test("si el backend falla lo dice adentro del diálogo, sin cambiarle el alto", async ({ page }) => {
  await simularBackend(page);
  await simularExportacion(page, 500);
  await abrir(page, VISTAS.lista);
  await boton(page).click();
  const dialogo = page.getByRole("dialog");
  const alto = (await dialogo.boundingBox())!.height;
  await page.getByRole("button", { name: "Descargar" }).click();
  await expect(dialogo.getByRole("alert")).toHaveText("No se pudo preparar el archivo.");
  await expect(page.getByRole("button", { name: "Reintentar" })).toBeFocused();
  expect((await dialogo.boundingBox())!.height).toBe(alto);
});

test("el pie de la lámina de control mide lo mismo con un filtro y sin él", async ({ page }) => {
  await simularBackend(page);
  for (const ancho of [390, 1280]) {
    await page.setViewportSize({ width: ancho, height: 900 });
    const altos: number[] = [];
    for (const vista of [VISTAS.lista, `${VISTAS.lista}&nivel=high`]) {
      await abrir(page, vista);
      altos.push((await page.locator(".control__pie").boundingBox())!.height);
    }
    expect(altos[1], `a ${ancho} px`).toBe(altos[0]);
  }
});

test("en el detalle, «Exportar esta sesión» va sobre la línea de los demás datos", async ({ page }) => {
  await simularBackend(page);
  await page.setViewportSize({ width: 1280, height: 900 });
  await abrir(page, VISTAS.detalleAlto);
  // La línea de base de un texto es la de un elemento sin alto puesto al final.
  const bases = await page.evaluate(() =>
    [".detalle__dato", ".exportar"].map((selector) => {
      const marca = document.createElement("span");
      marca.style.cssText = "display:inline-block;width:0;height:0";
      document.querySelector(`.detalle__sesion ${selector}`)!.append(marca);
      const y = marca.getBoundingClientRect().bottom;
      marca.remove();
      return y;
    })
  );
  expect(Math.abs(bases[0] - bases[1])).toBeLessThanOrEqual(1);
});

test("con Enter sobre el formato, el foco no se cae del diálogo mientras se prepara el archivo", async ({ page }) => {
  await simularBackend(page);
  let soltar = () => {};
  const espera = new Promise<void>((listo) => (soltar = listo));
  await page.route(/\/export\?/, async (ruta) => {
    await espera;
    await ruta.fulfill({ status: 500, headers: { "Access-Control-Allow-Origin": "*" } });
  });
  await abrir(page, VISTAS.lista);
  await boton(page).click();
  const csv = page.getByRole("radio", { name: /CSV/ });
  await expect(csv).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("dialog").getByRole("status")).toHaveText("Preparando el archivo…");
  await expect(csv).toBeFocused();
  // Mientras prepara, el formato no cambia.
  await page.keyboard.press("ArrowDown");
  await expect(csv).toBeChecked();
  soltar();
  await expect(page.getByRole("dialog").getByRole("alert")).toBeVisible();
});
