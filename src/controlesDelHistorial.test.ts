import { describe, expect, it } from "vitest";
import { diasAntes, esDia, escribirControles, hoyEnArgentina, leerControles } from "./controlesDelHistorial";

const CONTEXTO = { hoy: "2026-12-13", cursos: [2, 5] };
const leer = (q: string) => leerControles(new URLSearchParams(q), CONTEXTO);
const escribir = (q: string, parciales: Parameters<typeof escribirControles>[1]) =>
  escribirControles(new URLSearchParams(q), parciales, CONTEXTO).toString();

describe("los controles del historial en la dirección", () => {
  it("sin nada en la dirección son los últimos 90 días, sin búsqueda y con todos los cursos", () => {
    expect(leer("")).toEqual({ desde: "2026-09-14", hasta: "2026-12-13", q: undefined, curso: undefined });
  });

  it("lee los cuatro, con la búsqueda sin espacios de más", () => {
    expect(leer("desde=2026-10-01&hasta=2026-10-31&q=+Ana++Ruiz+&curso=5")).toEqual({
      desde: "2026-10-01", hasta: "2026-10-31", q: "Ana Ruiz", curso: 5,
    });
  });

  it.each([
    "2026-02-31", "2026-13-01", "0202-10-01", "2026-1-1", "ayer", "12026-01-01", "",
  ])("una fecha que no vale (%s) queda en la predeterminada", (fecha) => {
    expect(leer(`desde=${fecha}&hasta=${fecha}`)).toMatchObject({ desde: "2026-09-14", hasta: "2026-12-13" });
    expect(esDia(fecha)).toBe(false);
  });

  it("un curso que no es del docente se ignora", () => {
    expect(leer("curso=6").curso).toBeUndefined();
    expect(leer("curso=dos").curso).toBeUndefined();
  });

  it("lo predeterminado no se escribe, y lo demás va siempre en el mismo orden", () => {
    expect(escribir("", { desde: "2026-09-14", hasta: "2026-12-13", q: "  " })).toBe("");
    expect(escribir("curso=5&q=ana", { hasta: "2026-11-30", desde: "2026-11-01" })).toBe(
      "desde=2026-11-01&hasta=2026-11-30&q=ana&curso=5"
    );
    expect(escribir("desde=2026-11-01&curso=5", { curso: undefined })).toBe("desde=2026-11-01");
  });

  it("el día es el de Argentina, aunque en UTC ya sea el siguiente", () => {
    expect(hoyEnArgentina(new Date("2026-12-14T02:59:00Z"))).toBe("2026-12-13");
    expect(hoyEnArgentina(new Date("2026-12-14T03:00:00Z"))).toBe("2026-12-14");
  });

  it("cuenta los días a través de meses, años y bisiestos", () => {
    expect(diasAntes("2027-01-10", 90)).toBe("2026-10-12");
    expect(diasAntes("2028-03-01", 1)).toBe("2028-02-29");
  });
});
