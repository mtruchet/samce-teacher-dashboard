import { expect, test } from "@playwright/test";
import { abrir, simularBackend, VISTAS } from "./simulacion";

/**
 * D-DEL-2: toda la fila de la lista abre la sesión con el mouse. La fila se resaltaba al pasar por encima y no
 * hacía nada. Es un clic delegado en el `<tr>`: sin tabindex, role ni teclado, así que «Ver» sigue siendo el
 * único control para el teclado y el lector. El backend va simulado (ver simulacion.ts).
 */

test.beforeEach(async ({ page }) => {
  await simularBackend(page);
});

/** La primera fila de «Finalizadas» y el id de su sesión. */
async function primeraFinalizada(page: import("@playwright/test").Page) {
  const fila = page
    .locator("section.lista")
    .filter({ has: page.getByRole("heading", { name: "Finalizadas" }) })
    .locator("tbody tr")
    .first();
  const id = await fila.locator("button[data-sesion]").getAttribute("data-sesion");
  return { fila, id: id! };
}

test("la columna del botón se llama «Detalle»", async ({ page }) => {
  await abrir(page, VISTAS.lista);
  await expect(page.getByRole("columnheader", { name: "Detalle" }).first()).toBeVisible();
  await expect(page.getByRole("columnheader", { name: "Eventos" })).toHaveCount(0);
});

test("un clic en el nombre del alumno abre su sesión", async ({ page }) => {
  await abrir(page, VISTAS.lista);
  const { fila, id } = await primeraFinalizada(page);
  await fila.locator(".alumno__nombre").click();
  await page.getByRole("heading", { name: "Registro de eventos" }).waitFor();
  expect(new URL(page.url()).searchParams.get("sesion")).toBe(id);
});

test("un clic en la columna de la duración también abre la sesión", async ({ page }) => {
  await abrir(page, VISTAS.lista);
  const { fila, id } = await primeraFinalizada(page);
  await fila.locator("td.tabla__duracion").click();
  await page.getByRole("heading", { name: "Registro de eventos" }).waitFor();
  expect(new URL(page.url()).searchParams.get("sesion")).toBe(id);
});

test("con el nombre seleccionado, soltar el mouse en la fila no abre la sesión", async ({ page }) => {
  await abrir(page, VISTAS.lista);
  const { fila } = await primeraFinalizada(page);
  // Arrastra sobre el nombre para seleccionarlo, como cuando el docente lo quiere copiar.
  const caja = (await fila.locator(".alumno__nombre").boundingBox())!;
  const y = caja.y + caja.height / 2;
  await page.mouse.move(caja.x + 1, y);
  await page.mouse.down();
  await page.mouse.move(caja.x + caja.width / 2, y, { steps: 5 });
  await page.mouse.move(caja.x + caja.width - 1, y, { steps: 5 });
  await page.mouse.up();
  expect(await page.evaluate(() => window.getSelection()?.toString() ?? "")).not.toBe("");
  await expect(page.getByRole("heading", { name: "Registro de eventos" })).toHaveCount(0);
  expect(new URL(page.url()).searchParams.get("sesion")).toBeNull();
});

test("la fila no entra en el recorrido del teclado: el Tab va de un «Ver» al siguiente", async ({ page }) => {
  await abrir(page, VISTAS.lista);
  const { fila } = await primeraFinalizada(page);
  await expect(fila).not.toHaveAttribute("tabindex");
  await expect(fila).not.toHaveAttribute("role");
  const ver = fila.locator("button[data-sesion]");
  await ver.focus();
  await page.keyboard.press("Tab");
  const enfocado = await page.evaluate(() => {
    const el = document.activeElement!;
    return { tag: el.tagName, sesion: el.getAttribute("data-sesion") };
  });
  expect(enfocado.tag).toBe("BUTTON");
  expect(enfocado.sesion).not.toBeNull();
  await expect(ver).toHaveAccessibleName(/^Ver la sesión de /);
  await expect(ver).toHaveText("Ver");
});
