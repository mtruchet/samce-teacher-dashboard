import { describe, expect, it } from "vitest";
import { detallesDeIntegridad, leerIntegridad } from "./integridad";
import { verificacion } from "./test/fabricas";

const PUBLICADA = { verified_at: "2026-12-14T13:05:00.000Z", published_at: "2026-12-13T22:59:43.000Z" };

describe("leerIntegridad", () => {
  it("solo «alterado» dice que algo cambió, y habla de los datos guardados", () => {
    const cambio = /cambiaron después|no coincide/;
    for (const result of ["intact", "not_sealed_yet", "pending", "unavailable", "purged", ""] as const) {
      const l = leerIntegridad(verificacion({ result }));
      expect(l.tono, result).toBe(result === "intact" ? "integro" : undefined);
      expect([l.frase, ...l.bajadas].join(" "), result).not.toMatch(cambio);
    }
    const alterada = leerIntegridad(verificacion({ result: "altered", reason: "registros_cambiados", ...PUBLICADA }));
    expect(alterada.tono).toBe("alterado");
    expect(alterada.bajadas).toEqual([
      "Los registros guardados cambiaron después de que se sellaron.",
      "Habla de los datos guardados en el sistema, no de lo que hizo el alumno en el examen.",
    ]);
  });

  it.each(["recibo_no_coincide", "recibo_invalido", "no_encontrada", "transaccion_desconocida", "sal_faltante", "otra", null])(
    "alterado por %s habla de la referencia guardada, sin mostrar el código",
    (reason) => {
      const { bajadas } = leerIntegridad(verificacion({ result: "altered", reason }));
      expect(bajadas[0]).toBe("La referencia guardada del sello no coincide con lo publicado.");
      if (reason) expect(bajadas.join(" ")).not.toContain(reason);
    }
  );

  it("que la red no conteste no dice nada de los registros", () => {
    expect(leerIntegridad(verificacion({ result: "unavailable" })).bajadas).toEqual([
      "Probá más tarde. No quiere decir que los registros hayan cambiado.",
    ]);
  });

  it("sin sellar dice cuándo se sella, y no ofrece verificar", () => {
    const ahora = Date.parse("2026-12-13T15:00:00Z");
    const leer = (desde: string | null) =>
      leerIntegridad(verificacion({ result: "not_sealed_yet", digest: null, receipt: null, seal_expected_from: desde }), ahora);
    expect(leer(null).bajadas).toHaveLength(1);
    expect(leer(null).bajadas[0]).toContain("a partir de los 15 minutos");
    expect(leer("2026-12-13T15:10:00Z").bajadas[1]).toMatch(/^Se sella desde las \d{2}:10\.$/);
    expect(leer("2026-12-13T14:10:00Z").bajadas[1]).toBe("Se sella en cuanto esté el análisis de la sesión.");
    expect(leer(null).sePuedeVerificar).toBe(false);
    expect(leerIntegridad(verificacion({ result: "pending" })).sePuedeVerificar).toBe(false);
  });

  it("un resultado que el panel no conoce no afirma nada", () => {
    expect(leerIntegridad(verificacion({ result: "nuevo" as never })).tono).toBeUndefined();
  });
});

describe("detallesDeIntegridad", () => {
  it("sin verificar no hay ninguna fecha: la del sello la da la red", () => {
    expect(detallesDeIntegridad(verificacion({ sealed_after_close: true, analysis_complete: false }))).toEqual([]);
  });

  it("dice cuándo se verificó, cuándo se selló y dónde", () => {
    const [verificado, sellado, ...mas] = detallesDeIntegridad(verificacion({ result: "intact", ...PUBLICADA }));
    expect(verificado).toMatch(/^Verificado el 14\/12\/2026 a las \d{2}:05\.$/);
    expect(sellado).toMatch(/^Huella sellada el 13\/12\/2026 a las \d{2}:59 en la Blockchain Federal Argentina\.$/);
    expect(mas).toEqual([]);
  });

  it("suma lo que conviene saber de ese sello", () => {
    const lineas = detallesDeIntegridad(
      verificacion({ result: "intact", ...PUBLICADA, sealed_after_close: true, analysis_complete: false, later_analyses: true })
    );
    expect(lineas.slice(2)).toEqual([
      "Se selló bastante después de que terminó el examen: no dice nada de lo que pasó entre los dos momentos.",
      "Se selló sin el análisis del final del examen.",
      "Hay análisis posteriores al sellado, que la huella no cubre.",
    ]);
  });

  it("si la red no contestó no dice que se verificó, sino cuándo se intentó", () => {
    const sinRed = verificacion({ result: "unavailable", reason: "api_caida", verified_at: PUBLICADA.verified_at });
    expect(detallesDeIntegridad(sinRed)).toEqual(["Último intento: el 14/12/2026 a las 10:05."]);
    expect(detallesDeIntegridad(sinRed, true)).toEqual(["Lo intentaste vos el 14/12/2026 a las 10:05, desde este navegador."]);
  });

  it("alterado sin fecha dice solo cuándo se verificó", () => {
    expect(detallesDeIntegridad(verificacion({ result: "altered", verified_at: PUBLICADA.verified_at, sealed_after_close: true }))).toHaveLength(1);
  });
});
