import { describe, it, expect, vi, beforeEach } from "vitest";
import { verifyMoodleLaunch, getStoredSession, clearSession, institucionDeLaSesion } from "./authService";

describe("verifyMoodleLaunch", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    sessionStorage.clear();
  });

  it("returns the session and persists it when the backend accepts the launch token", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: true,
        status: 200,
        json: async () => ({
          token: "session-jwt",
          username: "docente.demo",
          display_name: "Docente de Prueba",
          role: "docente",
          course_id: 2,
          course_name: "Sistemas de Información II",
        }),
      }),
    );

    const session = await verifyMoodleLaunch("launch-token");

    expect(session).toEqual({
      token: "session-jwt",
      username: "docente.demo",
      displayName: "Docente de Prueba",
      role: "docente",
      courseId: 2,
      courseName: "Sistemas de Información II",
    });
    expect(getStoredSession()).toEqual(session);
  });

  it("throws and does not persist anything when the backend rejects the launch token", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: false,
        status: 401,
      }),
    );

    await expect(verifyMoodleLaunch("token-invalido")).rejects.toThrow(
      "moodle launch verification failed with status 401",
    );
    expect(getStoredSession()).toBeNull();
  });
});

describe("getStoredSession", () => {
  beforeEach(() => {
    sessionStorage.clear();
  });

  it("returns null when there is nothing stored", () => {
    expect(getStoredSession()).toBeNull();
  });

  it("returns null when the stored value is not valid JSON", () => {
    sessionStorage.setItem("samce_session", "esto no es json");
    expect(getStoredSession()).toBeNull();
  });
});

describe("clearSession", () => {
  it("removes a previously stored session", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: true,
        status: 200,
        json: async () => ({
          token: "session-jwt",
          username: "docente.demo",
          display_name: "Docente de Prueba",
          role: "docente",
          course_id: 2,
          course_name: "Sistemas de Información II",
        }),
      }),
    );

    await verifyMoodleLaunch("launch-token");
    expect(getStoredSession()).not.toBeNull();

    clearSession();
    expect(getStoredSession()).toBeNull();
  });
});

describe("la institución de la sesión", () => {
  const CUERPO = {
    token: "session-jwt", username: "docente.demo", display_name: "Ana Gómez", role: "docente", course_id: 2, course_name: "Álgebra",
  };
  const COMPLETA = {
    name: "Instituto Ñandú", url: "https://instituto.example", contact: "datos@instituto.example", logo_url: "https://campus.example/logo.png",
  };
  beforeEach(() => {
    vi.restoreAllMocks();
    sessionStorage.clear();
  });

  async function entrarCon(institution: unknown) {
    vi.stubGlobal("fetch", vi.fn(async () => new Response(JSON.stringify({ ...CUERPO, institution }))));
    const sesion = await verifyMoodleLaunch("token");
    expect(sesion.token).toBe("session-jwt");
    return institucionDeLaSesion();
  }

  it("se conserva, entera o con lo que tenga", async () => {
    expect(await entrarCon(COMPLETA)).toEqual(COMPLETA);
    expect(await entrarCon({ name: "Instituto" })).toEqual({ name: "Instituto" });
    // La réplica local sirve el campus sin cifrar.
    expect(await entrarCon({ name: "Instituto", logo_url: "http://localhost:8000/logo.png" })).toHaveProperty("logo_url");
  });

  it("en un navegador sin URL.canParse también", async () => {
    const { canParse } = URL;
    (URL as { canParse?: unknown }).canParse = undefined;
    try {
      expect(await entrarCon(COMPLETA)).toEqual(COMPLETA);
      expect(await entrarCon({ ...COMPLETA, url: "no es una dirección" })).toBeNull();
      expect(getStoredSession()?.token).toBe("session-jwt");
    } finally {
      URL.canParse = canParse;
    }
  });

  it("si no está, la sesión vale igual", async () => {
    expect(await entrarCon(undefined)).toBeNull();
  });

  it.each([
    ["sin nombre", { ...COMPLETA, name: " " }],
    ["un sitio que es código", { ...COMPLETA, url: "javascript:alert(1)" }],
    ["un sitio sin cifrar", { ...COMPLETA, url: "http://instituto.example" }],
    ["un logo de otro protocolo", { ...COMPLETA, logo_url: "data:image/png;base64,AAAA" }],
    ["un logo sin cifrar de afuera", { ...COMPLETA, logo_url: "http://campus.example/logo.png" }],
    ["un contacto que no es texto", { ...COMPLETA, contact: 5 }],
    ["algo que no es un objeto", "Instituto"],
  ])("con %s se ignora, y la sesión vale igual", async (_que, institution) => {
    expect(await entrarCon(institution)).toBeNull();
  });

  it("lo guardado en el navegador se vuelve a comprobar", async () => {
    await entrarCon(COMPLETA);
    const guardada = JSON.parse(sessionStorage.getItem("samce_session")!);
    guardada.institution.url = "javascript:alert(1)";
    sessionStorage.setItem("samce_session", JSON.stringify(guardada));
    expect(institucionDeLaSesion()).toBeNull();
    expect(getStoredSession()?.token).toBe("session-jwt");
  });
});
