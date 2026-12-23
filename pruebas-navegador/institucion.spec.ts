import { expect, test, type Page } from "@playwright/test";
import { contraste } from "./contraste";
import { abrir, simularBackend, VISTAS } from "./simulacion";

/**
 * La institución en la barra del panel y las dos variantes de la página pública (TT_S5_06), en un navegador de verdad:
 * que nada se salga ni se monte con un logo de cualquier forma, y que el selector se use con el teclado y con el dedo.
 */

const LOGO = "https://campus.example/pluginfile.php/1/local_samce/institutionlogo/5/logo.png";
const INSTITUCION = {
  name: "Universidad Tecnológica Nacional, Facultad Regional San Francisco",
  url: "https://instituto.example",
  contact: "datos@instituto.example",
};

/** Un logo de ese tamaño, servido por el «campus». */
const servirLogo = (page: Page, ancho: number, alto: number) =>
  page.route(LOGO, (ruta) =>
    ruta.fulfill({ contentType: "image/svg+xml", body: `<svg xmlns="http://www.w3.org/2000/svg" width="${ancho}" height="${alto}"><rect width="100%" height="100%" fill="white"/></svg>` })
  );

const sinDesborde = async (page: Page) =>
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);

/** Las piezas de la barra que se ven, de izquierda a derecha: ninguna puede montarse sobre otra ni salirse. */
async function barraOrdenada(page: Page) {
  const problemas = await page.evaluate(() => {
    const piezas = [...document.querySelectorAll(".barra__institucion, .barra__institucion-nombre, .barra__marca, .barra__pantalla, .barra__saludo, .barra__salir")]
      .map((e) => ({ que: e.className, r: e.getBoundingClientRect() }))
      .filter(({ r }) => r.width > 0);
    return piezas.flatMap(({ que, r }, i) => [
      ...(r.left < 0 || r.right > document.documentElement.clientWidth ? [`${que} se sale`] : []),
      ...(i > 0 && r.left < piezas[i - 1].r.right - 0.5 ? [`${que} sobre ${piezas[i - 1].que}`] : []),
    ]);
  });
  expect(problemas).toEqual([]);
}

for (const ancho of [320, 390, 768, 1280]) {
  for (const [forma, w, h] of [["cuadrado", 100, 100], ["muy ancho", 1200, 60], ["alto", 60, 200]] as const) {
    test(`a ${ancho} px, un logo ${forma} entra en la barra y en el pie`, async ({ page }) => {
      await servirLogo(page, w, h);
      await simularBackend(page, { general: true, institucion: { ...INSTITUCION, logo_url: LOGO } });
      await page.setViewportSize({ width: ancho, height: 900 });
      await abrir(page, VISTAS.historial);
      const logo = page.locator(".barra__institucion");
      await expect(logo).toBeVisible();
      expect((await logo.boundingBox())!.height).toBeLessThanOrEqual(26);
      await barraOrdenada(page);
      await page.locator(".pie__logo").scrollIntoViewIfNeeded();
      await sinDesborde(page);
    });
  }

  test(`a ${ancho} px, sin logo va el nombre`, async ({ page }) => {
    await page.setViewportSize({ width: ancho, height: 900 });
    await simularBackend(page, { general: true, institucion: INSTITUCION });
    await abrir(page, VISTAS.historial);
    // En un teléfono no entra: está en el pie.
    await expect(page.locator(".barra__institucion-nombre")).toBeVisible({ visible: ancho > 620 });
    await barraOrdenada(page);
    await sinDesborde(page);
    await expect(page.getByRole("heading", { name: "La institución" })).toHaveCount(1);
  });

  test(`a ${ancho} px, sin institución solo SAMCE`, async ({ page }) => {
    await page.setViewportSize({ width: ancho, height: 900 });
    await simularBackend(page, { general: true });
    await abrir(page, VISTAS.historial);
    await expect(page.locator(".barra__marca")).toBeVisible();
    await expect(page.locator(".barra__institucion, .barra__institucion-nombre, .pie__logo")).toHaveCount(0);
    await expect(page.getByRole("heading", { name: "La institución" })).toHaveCount(0);
    await barraOrdenada(page);
    await sinDesborde(page);
  });

  for (const para of ["", "?para=organizaciones"]) {
    test(`a ${ancho} px, la portada ${para || "de siempre"} entra en el ancho`, async ({ page }) => {
      await page.setViewportSize({ width: ancho, height: 900 });
      await page.goto(`/${para}`);
      await page.locator("footer.pie").waitFor();
      await page.evaluate(() => document.fonts.ready);
      await sinDesborde(page);
      const selector = (await page.locator(".publico").boundingBox())!;
      expect(selector.x + selector.width).toBeLessThanOrEqual(ancho);
    });
  }
}

test("un logo que no llega deja su lugar al nombre", async ({ page }) => {
  await page.route(LOGO, (ruta) => ruta.fulfill({ status: 404, body: "" }));
  await simularBackend(page, { institucion: { ...INSTITUCION, logo_url: LOGO } });
  await abrir(page, VISTAS.lista);
  await expect(page.locator(".barra__institucion-nombre")).toBeVisible();
  await expect(page.locator(".barra__institucion")).toHaveCount(0);
});

test("el selector de la portada se usa con el teclado, muestra el foco y la variante se conserva al recargar", async ({ page }) => {
  await page.goto("/");
  const organizaciones = page.getByRole("radio", { name: "Organizaciones y empresas" });
  await page.getByRole("radio", { name: "Universidades" }).focus();
  await page.keyboard.press("ArrowRight");
  await expect(organizaciones).toBeChecked();
  await expect(organizaciones).toBeFocused();
  await expect(page.locator(".publico__opcion", { hasText: "Organizaciones" })).toHaveCSS("box-shadow", /rgb\(0, 140, 178\)/);
  await expect(page).toHaveURL(/\?para=organizaciones$/);
  await page.reload();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(/Cuida las evaluaciones/);
  // Un enlace de la página no pierde la variante.
  await page.getByRole("link", { name: "Entrar al panel" }).last().click();
  await expect(page).toHaveURL(/\?para=organizaciones#acceso$/);
});

test("la opción elegida del selector se distingue del riel sin depender del fondo", async ({ page }) => {
  await page.goto("/");
  const { borde, riel } = await page.locator(".publico__opcion", { hasText: "Universidades" }).evaluate((e) => ({
    borde: getComputedStyle(e).boxShadow.match(/rgba?\([^)]+\)/)![0],
    riel: getComputedStyle(e.parentElement!).backgroundColor,
  }));
  // WCAG 1.4.11: 3:1 contra lo que tiene al lado.
  expect(contraste(borde, riel)).toBeGreaterThanOrEqual(3);
});

for (const ancho of [390, 1280]) {
  test(`a ${ancho} px, al tabular hacia atrás el selector no queda debajo de la cabecera`, async ({ page }) => {
    await page.setViewportSize({ width: ancho, height: 844 });
    await page.goto("/");
    // La portada la dibuja React después de la carga: sin esperarla, no hay opción que medir.
    await expect(page.getByRole("radio", { name: "Universidades" })).toBeAttached();
    await page.evaluate(() => document.fonts.ready);
    // El rótulo, unos píxeles debajo del borde de arriba: donde lo tapa la cabecera fija.
    await page.evaluate(() => {
      const opcion = document.querySelector(".publico__opcion")!.getBoundingClientRect();
      window.scrollTo({ top: window.scrollY + opcion.top - 10, behavior: "instant" });
      document.querySelector<HTMLElement>(".portada__interna a.boton")!.focus({ preventScroll: true });
    });
    await page.keyboard.press("Shift+Tab");
    await expect(page.getByRole("radio", { name: "Universidades" })).toBeFocused();
    // El desplazamiento de la portada es suave.
    await expect
      .poll(() =>
        page.evaluate(() => {
          const r = document.activeElement!.closest(".publico__opcion")!.getBoundingClientRect();
          return Boolean(document.elementFromPoint(r.x + r.width / 2, r.y + 2)?.closest(".publico__opcion"));
        })
      )
      .toBe(true);
  });
}

test.describe("con el dedo", () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
  test("las opciones de la portada miden 44 px de alto", async ({ page }) => {
    await page.goto("/");
    // all() no espera: sin esto, con la portada todavía sin dibujar no se medía ninguna.
    await expect(page.locator(".publico__opcion")).toHaveCount(2);
    for (const opcion of await page.locator(".publico__opcion").all()) {
      expect((await opcion.boundingBox())!.height).toBeGreaterThanOrEqual(44);
    }
  });
});
