import { expect, test } from "@playwright/test";

/**
 * La alerta de muestra de la portada (PAN-10) es la tarjeta del panel, con sus estilos: jsdom no aplica CSS, así
 * que acá se comprueba que en la construcción de producción la tarjeta llega pintada como en el detalle (el borde
 * del nivel, el medidor y la letra del panel) y que entra a 1280 y a 390 px sin desbordar.
 */
for (const ancho of [1280, 390]) {
  test(`a ${ancho} px, la alerta de muestra de la portada se ve como la tarjeta del panel`, async ({ page }) => {
    await page.setViewportSize({ width: ancho, height: 900 });
    await page.goto("/");
    const figura = page.locator("#panel figure.alerta");
    await figura.scrollIntoViewIfNeeded();
    const tarjetas = figura.locator("li.analisis__alerta");
    await expect(tarjetas).toHaveCount(2);
    await expect(tarjetas.first()).toContainText("Riesgo alto");

    const medidas = await figura.evaluate((fig) => {
      const caja = fig.getBoundingClientRect();
      return Array.from(fig.querySelectorAll<HTMLElement>("li.analisis__alerta")).map((li) => {
        const estilo = getComputedStyle(li);
        const r = li.getBoundingClientRect();
        return {
          borde: estilo.borderLeftWidth,
          tono: estilo.borderLeftColor,
          lista: estilo.listStyleType,
          letra: getComputedStyle(li.querySelector(".analisis__hecho")!).fontSize,
          segmentos: li.querySelectorAll(".medidor__segmento").length,
          adentro: r.left >= caja.left - 0.5 && r.right <= caja.right + 0.5,
        };
      });
    });
    for (const m of medidas) {
      expect(m).toMatchObject({ borde: "4px", letra: "14px", segmentos: 3, adentro: true });
    }
    // Cada nivel con su tono: alto y medio no se pintan igual.
    expect(medidas[0].tono).not.toBe(medidas[1].tono);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(ancho);
  });
}

test("la bajada del panel dice «la hora exacta», como la tarjeta de muestra, y no «el minuto exacto»", async ({ page }) => {
  await page.goto("/");
  const seccion = page.locator("#panel");
  await expect(seccion.getByText(/con la hora exacta en que pasaron/)).toBeVisible();
  await expect(page.getByText(/minuto exacto/)).toHaveCount(0);
  await expect(seccion.locator("figure.alerta")).toContainText(/A las \d{2}:\d{2}/);
});
