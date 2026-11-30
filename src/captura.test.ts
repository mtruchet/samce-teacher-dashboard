import { describe, expect, it } from "vitest";
import { avisoDeCaptura } from "./captura";
import { ESTADOS_DE_CAPTURA } from "./niveles";
import type { Captura } from "./services/sesionesService";
import { choquesConLasListas } from "./test/lenguaje";

/** Todos los estados que el panel conoce, menos «ok». */
const CON_MARCA = ESTADOS_DE_CAPTURA.filter((s) => s !== "ok");
/** Un estado que el backend podría agregar y el panel todavía no conoce. */
const DESCONOCIDO = "otro_estado" as unknown as Captura["state"];

describe("avisoDeCaptura", () => {
  it("no marca nada cuando la captura estuvo bien, o el backend no informó nada", () => {
    expect(avisoDeCaptura({ state: "ok" })).toBeNull();
    expect(avisoDeCaptura(undefined)).toBeNull();
  });

  it("una sesión sin ningún evento dice 'Captura incompleta' y qué pudo pasar, sin acusar ni pedir nada", () => {
    const aviso = avisoDeCaptura({ state: "none" })!;
    expect(aviso.corto).toBe("Captura incompleta");
    expect(aviso.detalle).toContain("No quedó registrada ninguna actividad");
    expect(aviso.detalle).toContain("falla técnica");
    expect(aviso.detalle).not.toContain("Conviene");
  });

  it("un silencio largo lleva la misma marca que los demás estados, y dice cuántos minutos y entre qué horas (D-DEL-3)", () => {
    const aviso = avisoDeCaptura({ state: "gap", gap_minutes: 15, last_event_at: "2026-09-24T13:32:00Z" })!;
    expect(aviso.corto).toBe("Captura incompleta");
    expect(aviso.detalle).toMatch(
      /^No se recibieron eventos durante 15 minutos, entre las \d{2}:\d{2} y las \d{2}:\d{2}, mientras el examen seguía en curso\. Puede deberse a una falla técnica o a que la captura estaba desactivada\.$/
    );
  });

  it("el detalle del silencio dice la duración una sola vez, sin repetirla entre paréntesis", () => {
    const { detalle } = avisoDeCaptura({ state: "gap", gap_minutes: 55, last_event_at: "2026-11-04T12:42:00Z" })!;
    expect(detalle).not.toContain("(");
    expect((detalle.match(/55 minutos/g) ?? []).length).toBe(1);
  });

  it("un silencio largo se escribe en horas, como en la lista, y si cruza de día cada extremo lleva su fecha", () => {
    const { detalle } = avisoDeCaptura({ state: "gap", gap_minutes: 13245, last_event_at: "2026-11-04T13:26:00Z" })!;
    expect(detalle).not.toMatch(/13245|13\.245/);
    expect(detalle).toMatch(
      /^No se recibieron eventos durante 220 h 45 min, entre el \d{1,2}\/11\/2026 a las \d{2}:\d{2} y el \d{1,2}\/11\/2026 a las \d{2}:\d{2}, mientras el examen seguía en curso\./
    );
    expect(avisoDeCaptura({ state: "gap", gap_minutes: 90 })!.detalle).toContain("durante 1 h 30 min mientras");
  });

  it("un silencio sin hora de la última señal dice cuánto duró, con la misma frase sin el rango", () => {
    const aviso = avisoDeCaptura({ state: "gap", gap_minutes: 55 })!;
    expect(aviso.corto).toBe("Captura incompleta");
    expect(aviso.detalle).toBe(
      "No se recibieron eventos durante 55 minutos mientras el examen seguía en curso. Puede deberse a una falla técnica o a que la captura estaba desactivada."
    );
  });

  it("un silencio sin cuánto duró, o de cero minutos, no arma un rango vacío: usa el detalle general (QA1-9)", () => {
    const general = avisoDeCaptura({ state: DESCONOCIDO })!.detalle;
    for (const gap_minutes of [undefined, 0, -3]) {
      const aviso = avisoDeCaptura({ state: "gap", gap_minutes, last_event_at: "2026-11-04T12:42:00Z" })!;
      expect(aviso.corto, String(gap_minutes)).toBe("Captura incompleta");
      expect(aviso.detalle, String(gap_minutes)).toBe(general);
      expect(aviso.detalle).not.toMatch(/entre las|0 minutos/);
    }
  });

  it("JavaScript apagado y captura que no arrancó se explican por separado", () => {
    expect(avisoDeCaptura({ state: "js_disabled" })!.detalle).toContain("JavaScript desactivado");
    expect(avisoDeCaptura({ state: "no_start" })!.detalle).toContain("no llegó a arrancar");
  });

  it("eventos perdidos dicen que se perdió parte del registro, como la fila del registro, sin la cantidad", () => {
    const aviso = avisoDeCaptura({ state: "partial", dropped_events: 16, last_event_at: "2026-11-04T13:26:00Z" })!;
    expect(aviso.corto).toBe("Captura incompleta");
    expect(aviso.detalle).toBe("Se perdió parte del registro de esta sesión. Puede deberse a una falla técnica.");
    expect(aviso.detalle).not.toContain("16");
  });

  // Un estado que el backend agregue y el panel todavía no conozca no puede pasar como una captura completa.
  it("un estado que el panel no conoce igual se marca, con un detalle general", () => {
    const aviso = avisoDeCaptura({ state: DESCONOCIDO })!;
    expect(aviso).not.toBeNull();
    expect(aviso.corto).toBe("Captura incompleta");
    expect(aviso.detalle).toBe(
      "Puede que parte de esta sesión no haya quedado registrada, por ejemplo por una falla técnica."
    );
  });

  it("ningún detalle repite «captura» dos veces en un renglón", () => {
    for (const state of [...CON_MARCA, DESCONOCIDO]) {
      const { detalle } = avisoDeCaptura({ state, gap_minutes: 10, last_event_at: "2026-11-04T13:26:00Z" })!;
      expect((detalle.match(/captura/gi) ?? []).length, state).toBeLessThan(2);
    }
  });

  it("todos los estados salvo «ok» se marcan, y con una sola marca: «Captura incompleta»", () => {
    for (const state of [...CON_MARCA, DESCONOCIDO]) {
      expect(avisoDeCaptura({ state, gap_minutes: 10 }), state).not.toBeNull();
      expect(avisoDeCaptura({ state, gap_minutes: 10, last_event_at: "2026-11-04T13:26:00Z" })!.corto, state).toBe(
        "Captura incompleta"
      );
    }
  });

  it("ningún texto habla de riesgo, sospecha ni trampa", () => {
    for (const state of [...CON_MARCA, DESCONOCIDO]) {
      const { corto, detalle } = avisoDeCaptura({ state, gap_minutes: 10 })!;
      expect(`${corto} ${detalle}`).not.toMatch(/riesgo|sospech|trampa|fraude|alerta/i);
    }
  });

  // Ninguno puede insinuar que el alumno lo hizo a propósito: el dato no dice
  // quién apagó nada. Y todos ofrecen la otra explicación, porque el más
  // comprometedor —JavaScript apagado— se había quedado sin ella.
  it("ninguno insinúa intención, y todos ofrecen una explicación que no es el alumno", () => {
    for (const state of [...CON_MARCA, DESCONOCIDO]) {
      const { corto, detalle } = avisoDeCaptura({ state, gap_minutes: 10 })!;
      expect(`${corto} ${detalle}`).not.toMatch(/a propósito|deliberad|intencional|adrede/i);
      expect(detalle).toMatch(/falla técnica/);
    }
  });

  // La palabra «captura» es la única excepción: es la de la marca «Captura incompleta», del Sprint 3, que las
  // pruebas de pantalla también dejan afuera (`.alumno__captura`). Todo lo demás de las cinco listas vale.
  it("los textos de todos los estados pasan las listas de las rondas, salvo la palabra de la marca", () => {
    const textos = [...CON_MARCA, DESCONOCIDO].flatMap((state) => {
      const { corto, detalle } = avisoDeCaptura({ state, gap_minutes: 10, last_event_at: "2026-11-04T13:26:00Z" })!;
      return [corto, detalle];
    });
    const choques = choquesConLasListas(textos).filter((c) => !/\(TECNICAS: «captura»\)$/i.test(c));
    expect(choques).toEqual([]);
  });
});
