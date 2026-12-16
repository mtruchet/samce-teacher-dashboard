import { beforeEach, describe, expect, it } from "vitest";
import { verificacion } from "./test/fabricas";
import { conLaVerificacionPropia, recordarVerificacion } from "./verificacionPropia";

const VERIFICADA = verificacion({
  result: "altered", reason: "registros_cambiados", verified_at: "2026-12-15T22:52:00.000Z",
  published_at: "2026-12-15T21:10:00.000Z", sealed_after_close: true, later_analyses: true,
});

const INGRESO = {
  token: "session-jwt", username: "docente.demo", displayName: "Docente de Prueba", role: "docente",
  courseId: 2, courseName: "Sistemas de Información II",
};

function ingresarComo(username: string) {
  sessionStorage.setItem("samce_session", JSON.stringify({ ...INGRESO, username }));
}

describe("la verificación propia, en el navegador (AU80)", () => {
  beforeEach(() => {
    localStorage.clear();
    ingresarComo("docente.demo");
  });

  it("le devuelve al mismo docente lo que verificó, sobre la sesión sellada sin verificar", () => {
    recordarVerificacion(3, 7, VERIFICADA);
    expect(conLaVerificacionPropia(3, 7, verificacion())).toEqual({
      ...verificacion(),
      result: "altered", reason: "registros_cambiados", verified_at: "2026-12-15T22:52:00.000Z",
      published_at: "2026-12-15T21:10:00.000Z", sealed_after_close: true, later_analyses: true,
    });
  });

  it("guarda solo el resultado, las fechas y la huella, con clave por docente y por sesión", () => {
    recordarVerificacion(3, 7, VERIFICADA);
    expect(Object.keys(localStorage)).toEqual(["samce_verificacion:docente.demo:3:7"]);
    const guardado = JSON.parse(localStorage.getItem("samce_verificacion:docente.demo:3:7")!);
    expect(Object.keys(guardado).sort()).toEqual(
      ["digest", "later_analyses", "published_at", "reason", "result", "sealed_after_close", "verified_at"],
    );
  });

  it("otro docente en el mismo navegador no la ve", () => {
    recordarVerificacion(3, 7, VERIFICADA);
    ingresarComo("otra.docente");
    expect(conLaVerificacionPropia(3, 7, verificacion())).toBeNull();
  });

  it("no la cruza con otra sesión ni con otro sello de la misma sesión", () => {
    recordarVerificacion(3, 7, VERIFICADA);
    expect(conLaVerificacionPropia(3, 8, verificacion())).toBeNull();
    expect(conLaVerificacionPropia(3, 7, verificacion({ digest: "otra" }))).toBeNull();
  });

  it("si el backend ya dice algo (sin sellar, en curso, ya no se conserva) manda el backend", () => {
    recordarVerificacion(3, 7, VERIFICADA);
    for (const result of ["not_sealed_yet", "pending", "purged", "intact"] as const) {
      expect(conLaVerificacionPropia(3, 7, verificacion({ result }))).toBeNull();
    }
  });

  it("no recuerda lo que no es una verificación, ni nada sin docente", () => {
    recordarVerificacion(3, 7, verificacion({ result: "pending", verified_at: null }));
    recordarVerificacion(3, 7, verificacion({ result: "not_sealed_yet", digest: null }));
    sessionStorage.clear();
    recordarVerificacion(3, 7, VERIFICADA);
    expect(localStorage.length).toBe(0);
    expect(conLaVerificacionPropia(3, 7, verificacion())).toBeNull();
  });

  it("lo guardado roto o de otra forma no se muestra", () => {
    localStorage.setItem("samce_verificacion:docente.demo:3:7", "{roto");
    expect(conLaVerificacionPropia(3, 7, verificacion())).toBeNull();
    localStorage.setItem("samce_verificacion:docente.demo:3:7", JSON.stringify({ result: "intact" }));
    expect(conLaVerificacionPropia(3, 7, verificacion())).toBeNull();
  });
});
