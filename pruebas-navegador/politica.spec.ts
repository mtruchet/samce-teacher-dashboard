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

test("la política deja salir a la red de sellado", async ({ page }) => {
  const frenos = await escucharFrenos(page);
  await simularBackend(page);
  // Después: la simulación del backend atiende todo lo que diga «/api/», y gana la última.
  await page.route("https://tsaapi.bfa.ar/**", (ruta) => ruta.fulfill({ json: { status: "success" }, headers: { "Access-Control-Allow-Origin": "*" } }));
  await abrir(page, VISTAS.lista);
  expect(await page.evaluate(() => fetch("https://tsaapi.bfa.ar/api/tsa/verify/", { method: "POST", body: "x" }).then((r) => r.status))).toBe(200);
  expect(await frenos()).toEqual([]);
});

test("el panel le lleva un pedido del backend a la red de sellado y devuelve la respuesta", async ({ page }) => {
  const frenos = await escucharFrenos(page);
  await simularBackend(page);
  const recibo = { status: "success", temporary_rd: "cmVjaWJv" };
  const aLaRed: Array<{ url: string; cuerpo: string | null; ingreso?: string }> = [];
  await page.route("https://tsaapi.bfa.ar/**", (ruta) => {
    const r = ruta.request();
    aLaRed.push({ url: r.url(), cuerpo: r.postData(), ingreso: r.headers().authorization });
    return ruta.fulfill({ json: recibo, headers: { "Access-Control-Allow-Origin": "*" } });
  });
  let dados = 0;
  await page.route("**/network-relay/next", async (ruta) => {
    if (dados++ === 0) return ruta.fulfill({ json: { id: "abc", path: "stamp/", body: "file_hash=00ff" }, headers: { "Access-Control-Allow-Origin": "*" } });
    await new Promise((listo) => setTimeout(listo, 2_000));
    return ruta.fulfill({ status: 204, headers: { "Access-Control-Allow-Origin": "*" } }).catch(() => undefined);
  });
  const devuelta = page.waitForRequest((r) => r.url().endsWith("/network-relay/abc") && r.method() === "POST");
  await abrir(page, VISTAS.lista);
  expect((await devuelta).postDataJSON()).toEqual({ status: 200, body: JSON.stringify(recibo) });
  // El ingreso del docente no va a la red.
  expect(aLaRed).toEqual([{ url: "https://tsaapi.bfa.ar/api/tsa/stamp/", cuerpo: "file_hash=00ff", ingreso: undefined }]);
  expect(await frenos()).toEqual([]);
});
