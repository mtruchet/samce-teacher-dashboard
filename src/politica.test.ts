import { describe, expect, it } from "vitest";
import { politicaDeContenido } from "../politica";
import vercel from "../vercel.json";

/**
 * La política de seguridad del panel y las cabeceras de vercel.json. Que el navegador cumpla la política, que va adentro
 * de la página, lo prueba politica.spec.ts. Las cabeceras las pone Vercel y acá solo se comparan como texto: ninguna
 * prueba las ve puestas. Después de cambiarlas, hay que mirarlas en un despliegue con `curl -I`.
 */

const DIRECCIONES = {
  VITE_API_URL: "https://backend.example/v1",
  VITE_MOODLE_URL: "https://campus.example/moodle",
  VITE_BFA_TSA_URL: "https://tsaapi.bfa.ar/api/tsa/",
};
const regla = (politica: string, nombre: string) => politica.split("; ").find((r) => r.startsWith(`${nombre} `));

describe("la política de seguridad de contenido", () => {
  it("permite el backend, el campus y la red de sellado de esa instalación, y nada más", () => {
    const politica = politicaDeContenido(DIRECCIONES);
    expect(regla(politica, "default-src")).toBe("default-src 'none'");
    expect(regla(politica, "script-src")).toBe("script-src 'self'");
    expect(regla(politica, "connect-src")).toBe("connect-src 'self' https://backend.example https://tsaapi.bfa.ar");
    expect(regla(politica, "img-src")).toBe("img-src 'self' data: https://campus.example");
    expect(politica).not.toMatch(/unsafe-eval|\*|railway/);
  });

  it("una dirección del mismo sitio no agrega nada", () => {
    expect(regla(politicaDeContenido({ ...DIRECCIONES, VITE_API_URL: "/api" }), "connect-src")).toBe(
      "connect-src 'self' https://tsaapi.bfa.ar"
    );
  });
});

describe("las cabeceras de vercel.json", () => {
  it("van en todas las páginas", () => {
    const [{ source, headers }] = vercel.headers;
    expect(source).toBe("/(.*)");
    expect(Object.fromEntries(headers.map((h) => [h.key, h.value]))).toMatchObject({
      "Content-Security-Policy": "frame-ancestors 'none'",
      "X-Frame-Options": "DENY",
      "X-Content-Type-Options": "nosniff",
      // El ingreso llega en la dirección: no se le pasa a ningún otro sitio.
      "Referrer-Policy": "no-referrer",
      "Permissions-Policy": expect.stringMatching(/camera=\(\), microphone=\(\)/),
    });
  });
});
