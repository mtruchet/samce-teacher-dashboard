import { expect, test, type Page } from "@playwright/test";
import { abrir, simularBackend, VISTAS } from "./simulacion";

/**
 * La política de seguridad de contenido (politica.ts) en un navegador de verdad, que es el que la aplica: todas las
 * pantallas funcionan con ella, y lo que no está permitido no sale. Las demás pruebas de esta carpeta también corren
 * con la política puesta.
 */

/** Anota lo que la política frena, desde antes de que cargue la página. */
async function escucharFrenos(page: Page) {
  await page.addInitScript(() => {
    const w = window as unknown as { frenos: string[] };
    w.frenos = [];
    document.addEventListener("securitypolicyviolation", (e) => w.frenos.push(`${e.effectiveDirective} ${e.blockedURI}`));
  });
  return () => page.evaluate(() => (window as unknown as { frenos: string[] }).frenos);
}

const LOGO = "https://campus.example/pluginfile.php/1/local_samce/institutionlogo/5/logo.png";

test("ninguna pantalla pide algo que la política no permita", async ({ page }) => {
  const frenos = await escucharFrenos(page);
  await page.route(LOGO, (ruta) => ruta.fulfill({ contentType: "image/svg+xml", body: '<svg xmlns="http://www.w3.org/2000/svg" width="90" height="30"/>' }));
  await simularBackend(page, { institucion: { name: "Instituto", logo_url: LOGO } });
  for (const vista of [VISTAS.lista, VISTAS.detalleAlto, VISTAS.detalleEnCurso, VISTAS.historial]) {
    await abrir(page, vista);
    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
    await expect(page.locator(".barra__institucion")).toBeVisible();
    expect(await frenos(), vista).toEqual([]);
  }
  for (const vista of ["/", "/?para=organizaciones", "/auth/callback"]) {
    await page.goto(vista);
    await page.waitForLoadState("networkidle");
    expect(await frenos(), vista).toEqual([]);
  }
});

test("un script ajeno no corre y los datos no salen a otro sitio", async ({ page }) => {
  const frenos = await escucharFrenos(page);
  const salieron: string[] = [];
  page.on("requestfinished", (r) => {
    if (r.url().includes("otro.example")) salieron.push(r.url());
  });
  await page.route("https://otro.example/**", (ruta) => ruta.fulfill({ body: "window.entro = true", headers: { "Access-Control-Allow-Origin": "*" } }));
  await simularBackend(page);
  await abrir(page, VISTAS.lista);
  const paso = await page.evaluate(async () => {
    const adentro = document.createElement("script");
    adentro.textContent = "window.entro = true";
    document.body.append(adentro);
    const afuera = document.createElement("script");
    afuera.src = "https://otro.example/a.js";
    document.body.append(afuera);
    new Image().src = "https://otro.example/a.png?datos=1";
    const pedido = await fetch("https://otro.example/", { method: "POST", body: "datos" }).then(() => "salió", () => "frenado");
    await new Promise((listo) => setTimeout(listo, 300));
    return { pedido, entro: "entro" in window };
  });
  expect(paso).toEqual({ pedido: "frenado", entro: false });
  expect(salieron).toEqual([]);
  expect((await frenos()).map((f) => f.split(" ")[0]).sort()).toEqual(["connect-src", "img-src", "script-src-elem", "script-src-elem"]);
});

test("el navegador le puede llevar un pedido a la red de sellado", async ({ page }) => {
  const frenos = await escucharFrenos(page);
  await simularBackend(page);
  // Después: la simulación del backend atiende todo lo que diga «/api/», y gana la última.
  await page.route("https://tsaapi.bfa.ar/**", (ruta) => ruta.fulfill({ json: { status: "success" }, headers: { "Access-Control-Allow-Origin": "*" } }));
  await abrir(page, VISTAS.lista);
  expect(await page.evaluate(() => fetch("https://tsaapi.bfa.ar/api/tsa/verify/", { method: "POST", body: "x" }).then((r) => r.status))).toBe(200);
  expect(await frenos()).toEqual([]);
});
