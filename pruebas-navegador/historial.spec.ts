import { expect, test, type Page } from "@playwright/test";
import { abrir, simularBackend, VISTAS } from "./simulacion";

/**
 * El historial (HU07) en un navegador de verdad: cómo se acomoda a 320, 390, 768 y 1280 px, el anillo de foco, el
 * alto de los controles y la vuelta desde el detalle, por las migas y con Atrás, con todo como estaba (criterio 3).
 * El backend va simulado (ver simulacion.ts).
 */

test.beforeEach(async ({ page }) => {
  await simularBackend(page, { general: true });
});

async function sinDesborde(page: Page) {
  const sobra = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(sobra).toBeLessThanOrEqual(0);
}

const resultado = (page: Page) => page.locator(".pantalla-historial__resultado");

for (const ancho of [320, 390, 768, 1280]) {
  test(`a ${ancho} px entra en el ancho, ningún dato pisa a otro y los controles miden 44 px`, async ({ page }) => {
    await page.setViewportSize({ width: ancho, height: 900 });
    await abrir(page, VISTAS.historial);
    await sinDesborde(page);
    // La barra recorta lo que no le entra en vez de ensancharse: los dos atajos tienen que verse enteros.
    const cortados = await page.evaluate(() => {
      const contexto = document.querySelector(".barra__contexto")!.getBoundingClientRect();
      return [...document.querySelectorAll(".barra__pantalla")]
        .filter((b) => b.getBoundingClientRect().right > contexto.right + 1)
        .map((b) => b.getAttribute("aria-label"));
    });
    expect(cortados).toEqual([]);
    const problemas = await page.evaluate(() => {
      const hallados: string[] = [];
      for (const fila of document.querySelectorAll(".tabla--historial tbody tr")) {
        // La caja del contenido y no la de la celda: es el texto lo que no puede salirse ni montarse.
        const cajas = [...fila.querySelectorAll("td")].map((td) => {
          const rango = document.createRange();
          rango.selectNodeContents(td);
          return { clase: td.className || "alumno", r: rango.getBoundingClientRect() };
        });
        const marco = fila.getBoundingClientRect();
        cajas.forEach((a, i) => {
          if (a.r.right > marco.right + 1 || a.r.left < marco.left - 1) hallados.push(`${a.clase} se sale de la fila`);
          for (const b of cajas.slice(i + 1)) {
            const seCruzan = a.r.left < b.r.right - 1 && a.r.right > b.r.left + 1 && a.r.top < b.r.bottom - 1 && a.r.bottom > b.r.top + 1;
            if (seCruzan) hallados.push(`${a.clase} sobre ${b.clase}: ${fila.textContent}`);
          }
        });
      }
      return hallados;
    });
    expect(problemas).toEqual([]);
    for (const control of await page.locator(".filtros--historial input, .filtros--historial select").all()) {
      expect((await control.boundingBox())!.height).toBeGreaterThanOrEqual(44);
    }
  });

  test(`a ${ancho} px, cada parada del teclado lleva el anillo de foco`, async ({ page }) => {
    await page.setViewportSize({ width: ancho, height: 900 });
    await abrir(page, VISTAS.historial);
    const sinAnillo: string[] = [];
    for (let i = 0; i < 25; i++) {
      await page.keyboard.press("Tab");
      const { que, anillo } = await page.evaluate(() => {
        const el = document.activeElement as HTMLElement;
        const e = getComputedStyle(el);
        return {
          que: `${el.tagName} ${el.getAttribute("aria-label") ?? el.textContent?.slice(0, 30)}`,
          // El celeste del anillo, o el blanco de las superficies oscuras (tokens.css).
          anillo: e.boxShadow.includes(el.closest(".barra, .pie") ? "rgb(255, 255, 255)" : "rgb(0, 140, 178)") ||
            (e.outlineStyle === "solid" && !/transparent|, 0\)$/.test(e.outlineColor)),
        };
      });
      if (!anillo) sinAnillo.push(`${i + 1}: ${que}`);
    }
    expect(sinAnillo).toEqual([]);
  });
}

test("se entra por la barra del panel, con el foco en el título", async ({ page }) => {
  await abrir(page, `${VISTAS.lista}&curso=7`);
  await page.getByRole("link", { name: "Historial" }).click();
  await expect(page).toHaveURL(/\/panel\/historial$/);
  await expect(page.getByRole("heading", { level: 1, name: "Historial" })).toBeFocused();
});

test("el detalle abierto desde el historial se dibuja igual que abierto directo", async ({ page }) => {
  // Las hojas de las dos pantallas quedan cargadas juntas: una clase repetida del historial estiraba el detalle.
  const cajas = () =>
    page.locator("main").evaluate((m) =>
      [...m.querySelectorAll("section, .apartado, .historial, .historial__entrada")].map((e) => Math.round(e.getBoundingClientRect().height))
    );
  await page.setViewportSize({ width: 1280, height: 900 });
  await abrir(page, `${VISTAS.detalleAlto}&curso=7`);
  const directo = await cajas();
  await abrir(page, VISTAS.historial);
  await page.locator('button[data-sesion="501"]').click();
  await page.locator(".historial__entrada").first().waitFor();
  await page.locator(".eventos tbody tr").first().waitFor();
  expect(await cajas()).toEqual(directo);
});

for (const ancho of [390, 1280]) {
  for (const [como, volver] of [
    ["con Atrás", (page: Page) => page.goBack()],
    ["con la miga «Historial»", (page: Page) => page.locator(".migas").getByRole("button", { name: "Historial" }).click()],
  ] as const) {
    test(`a ${ancho} px, volver ${como} deja el rango, la búsqueda, el curso, las filas y el foco como estaban`, async ({ page }) => {
      await page.setViewportSize({ width: ancho, height: 700 });
      await abrir(page, VISTAS.historial);
      await page.getByLabel("Curso", { exact: true }).selectOption({ label: "Álgebra y Geometría Analítica" });
      await page.getByLabel("Buscar alumno").fill("ro");
      await expect(page).toHaveURL(/q=ro&curso=7$/);
      const direccion = page.url();
      const cuenta = await resultado(page).filter({ hasText: "sesiones" }).innerText();
      // Una del examen simulado, que es el único con detalle, y que no sea la primera.
      const ver = page.getByRole("button", { name: /^Ver la sesión de .*, Primer parcial,/ }).last();
      const sesion = await ver.getAttribute("data-sesion");
      await ver.click();
      await page.getByRole("heading", { name: "Registro de eventos" }).waitFor();
      await expect(page.locator("h1")).toBeFocused();
      expect(await page.evaluate(() => window.scrollY)).toBe(0);

      await volver(page);
      await expect(page.locator(`button[data-sesion="${sesion}"]`)).toBeFocused();
      expect(page.url()).toBe(direccion);
      await expect(page.getByLabel("Desde")).toHaveValue("2026-08-01");
      await expect(page.getByLabel("Hasta")).toHaveValue("2026-12-31");
      await expect(page.getByLabel("Buscar alumno")).toHaveValue("ro");
      await expect(page.getByLabel("Curso", { exact: true })).toHaveValue("7");
      expect(await resultado(page).innerText()).toBe(cuenta);
      await expect(page.locator(`button[data-sesion="${sesion}"]`)).toBeInViewport({ ratio: 1 });
    });
  }
}

test("volver con Atrás y avanzar con Adelante deja el detalle arriba y con el foco en el título", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 700 });
  await abrir(page, VISTAS.historial);
  await page.locator('button[data-sesion="501"]').click();
  await page.locator(".eventos tbody tr").first().waitFor();
  await page.evaluate(() => window.scrollTo({ top: 600, behavior: "instant" }));
  await page.goBack();
  await expect(page.locator('button[data-sesion="501"]')).toBeFocused();
  await page.goForward();
  await page.locator(".eventos tbody tr").first().waitFor();
  await expect(page.locator("h1")).toBeFocused();
  expect(await page.evaluate(() => window.scrollY)).toBe(0);
});

test("borrar la búsqueda vuelve a la entrada de antes, con sus filas, y un solo Atrás sale del historial", async ({ page }) => {
  await abrir(page, `${VISTAS.lista}&curso=7`);
  await abrir(page, VISTAS.historial);
  await page.getByRole("button", { name: "Ver más sesiones" }).click();
  const todas = await resultado(page).filter({ hasText: /^(\d+) de \1 / }).innerText();
  await page.getByLabel("Buscar alumno").fill("ro");
  await expect(page).toHaveURL(/q=ro$/);
  await page.getByLabel("Buscar alumno").fill("");
  await expect(page).not.toHaveURL(/q=/);
  await expect(resultado(page)).toHaveText(todas);
  await page.goBack();
  await expect(page).toHaveURL(/\/panel\?examen=1&curso=7$/);
});

test("volver después de «Ver más sesiones» trae las mismas páginas y la misma altura", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 700 });
  await abrir(page, VISTAS.historial);
  await expect(resultado(page)).toContainText("50 de");
  await page.getByRole("button", { name: "Ver más sesiones" }).click();
  await expect(page.getByRole("button", { name: "Ver más sesiones" })).toHaveCount(0);
  const filas = await page.locator(".tabla--historial tbody tr").count();
  expect(filas).toBeGreaterThan(50);

  await page.evaluate(() => window.scrollTo({ top: 900, behavior: "instant" }));
  const sesion = await page.evaluate(() => {
    const ver = [...document.querySelectorAll<HTMLButtonElement>("button[data-sesion]")].find((b) => b.getBoundingClientRect().top > 200)!;
    return ver.dataset.sesion!;
  });
  await page.locator(`button[data-sesion="${sesion}"]`).click();
  await page.getByRole("heading", { name: "Registro de eventos" }).waitFor();
  await page.goBack();
  await expect(page.locator(`button[data-sesion="${sesion}"]`)).toBeFocused();
  expect(await page.locator(".tabla--historial tbody tr").count()).toBe(filas);
  expect(Math.abs((await page.evaluate(() => window.scrollY)) - 900)).toBeLessThanOrEqual(2);
});

test("una fecha escrita con el teclado busca recién cuando está completa", async ({ page }) => {
  await abrir(page, VISTAS.historial);
  const pedidos: string[] = [];
  page.on("request", (r) => {
    if (r.url().includes("/sessions/history")) pedidos.push(new URL(r.url()).searchParams.get("from")!);
  });
  await page.getByLabel("Desde").focus();
  // El mismo día y mes: el orden de los dos en el campo depende del idioma del sistema.
  await page.keyboard.type("10102026");
  await expect(page).toHaveURL(/desde=2026-10-10/);
  // El año va pasando por 0002, 0020 y 0202: ninguno se pide. Con el año ya puesto, cada parte sí es una fecha.
  await expect.poll(() => pedidos.at(-1)).toBe("2026-10-10");
  expect(pedidos.filter((d) => !d.startsWith("2026-"))).toEqual([]);
});

test("«Ir al contenido» en el detalle no pierde el camino de vuelta al historial", async ({ page }) => {
  await abrir(page, VISTAS.historial);
  await page.locator("button[data-sesion]").first().click();
  await page.getByRole("heading", { name: "Registro de eventos" }).waitFor();
  const miga = page.locator(".migas").getByRole("button", { name: "Historial" });
  await expect(miga).toBeVisible();
  await page.getByRole("link", { name: "Ir al contenido" }).focus();
  await page.keyboard.press("Enter");
  await expect(page.locator("main")).toBeFocused();
  await expect(miga).toBeVisible();
  await miga.click();
  await expect(page.getByRole("heading", { level: 1, name: "Historial" })).toBeVisible();
});
