import { expect, test } from "@playwright/test";
import { abrir, cambiarSesiones, simularBackend, VISTAS } from "./simulacion";

/**
 * Un dato que el panel no conoce no deja la página en blanco (QA1-1). El backend simulado contesta la lista con
 * un origen de alerta que no existe todavía, como mandaría un backend más nuevo que el panel.
 */

test.beforeEach(async ({ page }) => {
  await simularBackend(page);
});

test("QA1-1: un origen de alerta desconocido no rompe la lista: la fila dice «1 alerta» y main sigue en pantalla", async ({ page }) => {
  await cambiarSesiones(page, (s) =>
    s.id === 600 ? { ...s, risk_level: "medium", alerts_count: 1, alert_origins: ["teleport"] } : s
  );
  await abrir(page, VISTAS.lista);
  await expect(page.locator("main")).toBeVisible();
  await expect(page.getByText("No se pudo mostrar esta pantalla.")).toHaveCount(0);
  const fila = page.locator(".lista tbody tr", { hasText: "Agustina Molina" });
  await expect(fila.locator(".indicador__alertas")).toHaveText("1 alerta");
});
