import { expect, test } from "@playwright/test";
import { abrir, simularBackend, VISTAS } from "./simulacion";

/**
 * «Integridad de los registros» (HU09) en un navegador de verdad: su lugar en el detalle, el foco mientras se verifica,
 * la descarga del comprobante y el ancho de un teléfono. El backend va simulado (ver simulacion.ts).
 */

test.beforeEach(async ({ page }) => {
  await simularBackend(page);
});

for (const ancho of [390, 1280]) {
  test(`a ${ancho} px va entre el análisis y el registro, entra en el ancho y sus controles miden 44 px`, async ({ page }) => {
    await page.setViewportSize({ width: ancho, height: 900 });
    await abrir(page, VISTAS.detalleAlto);
    const titulos = await page.locator(".detalle h2").allTextContents();
    expect(titulos).toEqual(["Análisis de la sesión", "Integridad de los registros", "Registro de eventos"]);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
    for (const control of await page.locator(".integridad :is(button, a, summary)").all()) {
      expect((await control.boundingBox())!.height, (await control.textContent())!).toBeGreaterThanOrEqual(44);
    }
    await page.getByText("Ver la huella").click();
    expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
  });
}

test("verificar con el teclado conserva el foco en el botón y muestra el resultado", async ({ page }) => {
  await abrir(page, VISTAS.detalleAlto);
  const boton = page.getByRole("button", { name: "Verificar" });
  await boton.focus();
  await page.keyboard.press("Enter");
  await expect(page.locator(".integridad .veredicto__frase")).toHaveText("Íntegro");
  await expect(page.getByRole("button", { name: "Verificar" })).toBeFocused();
  await expect(page.getByRole("status", { name: "Resultado de la verificación" })).toContainText("Íntegro");
});

test("el comprobante se descarga con el nombre de la sesión", async ({ page }) => {
  await abrir(page, VISTAS.detalleAlto);
  const [descarga] = await Promise.all([page.waitForEvent("download"), page.getByRole("button", { name: "Descargar el comprobante" }).click()]);
  expect(descarga.suggestedFilename()).toBe("sesion-501.rd");
});

test("una sesión en curso no ofrece verificar", async ({ page }) => {
  await abrir(page, VISTAS.detalleEnCurso);
  await expect(page.locator(".integridad .veredicto__frase")).toHaveText("Todavía sin sellar");
  await expect(page.locator(".integridad :is(button, a)")).toHaveCount(0);
});
