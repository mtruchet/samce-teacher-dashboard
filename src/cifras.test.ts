import { describe, expect, it } from "vitest";
import { duracionCompacta } from "./cifras";

describe("duracionCompacta", () => {
  it("bajo la hora va en minutos y desde la hora en horas y minutos, con la unidad pegada", () => {
    expect(duracionCompacta(45)).toBe("45 min");
    expect(duracionCompacta(120)).toBe("2 h");
    expect(duracionCompacta(13245)).toBe("220 h 45 min");
  });

  it("las horas llevan el punto de los miles, como toda cifra del panel", () => {
    expect(duracionCompacta(1234 * 60 + 5)).toBe("1.234 h 5 min");
  });
});
