import { afterEach, describe, expect, it, vi } from "vitest";

describe("la dirección de la red de sellado", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.resetModules();
  });

  it.each([
    ["sin barra final", "http://localhost:8090/api/tsa"],
    ["con barra final", "http://localhost:8090/api/tsa/"],
    ["con barras de más", "http://localhost:8090/api/tsa//"],
  ])("%s termina en una sola, como en el backend", async (_, valor) => {
    vi.stubEnv("VITE_BFA_TSA_URL", valor);
    vi.resetModules();
    const { API_CONFIG } = await import("./api.config");
    expect(API_CONFIG.BFA_TSA_URL).toBe("http://localhost:8090/api/tsa/");
  });
});
