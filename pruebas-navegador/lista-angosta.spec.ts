import { expect, test, type Page } from "@playwright/test";
import { abrir, simularBackend, VISTAS } from "./simulacion";

/**
 * En el diseño angosto de la lista los rótulos de columna no se ven, y cada dato de la derecha lleva el suyo,
 * corto (DOC2-5): «Duró 28 min» o «Lleva 12 min», «Empezó 09:43», y «sin duración» en lugar del «—» suelto. Desde
 * el ancho en que se ve el encabezado de columnas, nada cambia.
 */

test.beforeEach(async ({ page }) => {
  await simularBackend(page);
});

const fila = (page: Page, alumno: string) => page.locator(".lista tbody tr", { hasText: alumno }).first();

/** Lo que se ve de una celda (innerText), sin lo oculto ni lo que es solo para lectores de pantalla. */
async function seVe(page: Page, alumno: string, celda: string): Promise<string> {
  return fila(page, alumno)
    .locator(celda)
    .evaluate((n) => {
      // innerText respeta display: none; lo de los lectores de pantalla se ve recortado, y se saca aparte.
      const lectores = [...n.querySelectorAll<HTMLElement>(".solo-lectores")].map((e) => e.innerText);
      let texto = (n as HTMLElement).innerText;
      for (const t of lectores) texto = texto.replace(t, "");
      return texto.replace(/\s+/g, " ").trim();
    });
}

async function sinDesborde(page: Page) {
  const sobra = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(sobra).toBeLessThanOrEqual(0);
}

for (const ancho of [390, 320] as const) {
  test(`DOC2-5: a ${ancho} px la duración, el transcurrido y el comienzo llevan su rótulo`, async ({ page }) => {
    await page.setViewportSize({ width: ancho, height: 900 });
    await abrir(page, VISTAS.lista);
    // Una entregada, una en curso y una sin entregar, del contrato.
    expect(await seVe(page, "Lucía Ferreyra", ".tabla__duracion")).toMatch(/^Duró \d/);
    expect(await seVe(page, "Tomás Quiroga", ".tabla__duracion")).toMatch(/^(Lleva \d|recién)/);
    expect(await seVe(page, "Martina Sosa", ".tabla__duracion")).toBe("sin duración");
    expect(await seVe(page, "Lucía Ferreyra", ".tabla__hora")).toMatch(/^Empezó \d/);
    // El rótulo es solo para la vista: el lector sigue oyendo el de la columna.
    await expect(fila(page, "Lucía Ferreyra").locator(".tabla__rotulo-angosto").first()).toHaveAttribute("aria-hidden", "true");
    await sinDesborde(page);
  });
}

test("DOC2-5: a 1280 px, con el encabezado de columnas a la vista, los rótulos no se ven", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await abrir(page, VISTAS.lista);
  await expect(page.locator(".tabla__rotulo-angosto").first()).toBeHidden();
  expect(await page.locator(".tabla__rotulo-angosto:visible").count()).toBe(0);
  expect(await seVe(page, "Lucía Ferreyra", ".tabla__duracion")).toMatch(/^\d/);
  expect(await seVe(page, "Lucía Ferreyra", ".tabla__hora")).toMatch(/^\d/);
  expect(await seVe(page, "Martina Sosa", ".tabla__duracion")).toBe("—");
  await sinDesborde(page);
});
