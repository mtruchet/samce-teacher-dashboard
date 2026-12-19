import { fireEvent, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import * as descarga from "../descarga";
import * as sesionesService from "../services/sesionesService";
import { conAnalisis, esperar, pagina, resumen, sesion } from "../test/fabricas";
import { EXAMEN, ingresar, montar } from "../test/panel";

/** «Exportar» en la lista de una evaluación y en el detalle (HU08): qué se exporta y qué dice. */

const SESIONES = Array.from({ length: 50 }, (_, i) =>
  sesion({ id: 100 + i, moodle_user_id: 300 + i, student_name: `Alumno ${i}`, status: "closed", closed_at: "2026-08-26T15:00:00Z", ...(i < 3 ? conAnalisis("high") : {}) })
);
const exportar = () => screen.getByRole("button", { name: /^Exportar/ });
const ARCHIVO = { nombre: "a.csv", contenido: new Blob([]), recortada: false };

/** Una evaluación con `total` sesiones, de las que 3 son de riesgo alto. */
function evaluacion(total: number) {
  vi.spyOn(sesionesService, "traerExamenes").mockResolvedValue([{ ...EXAMEN, open_sessions: 0, closed_sessions: total }]);
  vi.spyOn(sesionesService, "traerSesiones").mockImplementation(async (_e, _l, filtros) =>
    filtros?.q
      ? pagina([], 0, resumen({ total, no_alerts: total }))
      : filtros?.nivel ? pagina(SESIONES.slice(0, 3), 3, resumen({ total, risk_high: 3, no_alerts: total - 3 }))
        : pagina(SESIONES, total, resumen({ total, risk_high: 3, no_alerts: total - 3 }))
  );
  return vi.spyOn(sesionesService, "exportarLista").mockResolvedValue(ARCHIVO);
}

describe("Exportar desde el panel (HU08)", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    ingresar();
    vi.spyOn(sesionesService, "traerEventos").mockResolvedValue([]);
    vi.spyOn(sesionesService, "traerAnalisis").mockResolvedValue({ state: "not_analyzed", reason: null, calculated_at: null, alerts: [] });
    vi.spyOn(descarga, "descargar").mockImplementation(() => {});
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it("sin filtros exporta toda la evaluación, no solo las que se ven", async () => {
    const pedir = evaluacion(73);
    montar("/panel?examen=1");
    await esperar();
    expect(exportar()).toHaveTextContent("Exportar 73 sesiones");
    fireEvent.click(exportar());
    fireEvent.click(within(screen.getByRole("dialog")).getByRole("button", { name: "Descargar" }));
    await esperar();
    expect(pedir).toHaveBeenCalledWith(1, { nivel: undefined, estado: undefined, analisis: undefined, q: undefined, orden: undefined }, "csv", expect.any(AbortSignal));
    expect(descarga.descargar).toHaveBeenCalledWith(ARCHIVO);
  });

  it("con un filtro exporta lo filtrado, y espera a que la lista sea esa", async () => {
    const pedir = evaluacion(73);
    montar("/panel?examen=1");
    await esperar();
    fireEvent.change(screen.getByLabelText("Nivel de riesgo"), { target: { value: "high" } });
    expect(exportar()).toBeDisabled();
    await esperar();
    expect(exportar()).toBeEnabled();
    expect(exportar()).toHaveTextContent("Exportar 3 sesiones");
    fireEvent.click(exportar());
    fireEvent.click(within(screen.getByRole("dialog")).getByRole("button", { name: "Descargar" }));
    await esperar();
    expect(pedir.mock.calls[0][1]).toMatchObject({ nivel: "high" });
  });

  it("sin ninguna sesión que coincida no hay nada para exportar", async () => {
    evaluacion(73);
    montar("/panel?examen=1&q=nadie");
    await esperar();
    expect(screen.getByRole("button", { name: "Exportar" })).toBeDisabled();
  });

  it("con más de 1000 dice cuántas salen de verdad, y el diálogo avisa", async () => {
    evaluacion(1234);
    montar("/panel?examen=1");
    await esperar();
    expect(exportar()).toHaveTextContent("Exportar 1.000 sesiones");
    fireEvent.click(exportar());
    expect(screen.getByRole("dialog")).toHaveTextContent("La evaluación tiene 1.234 sesiones. El archivo sale solo de las 1.000 más recientes.");
  });

  it("con el ingreso vencido manda a entrar de nuevo", async () => {
    evaluacion(73).mockRejectedValue(new sesionesService.SesionVencida());
    montar("/panel?examen=1");
    await esperar();
    fireEvent.click(exportar());
    fireEvent.click(within(screen.getByRole("dialog")).getByRole("button", { name: "Descargar" }));
    await esperar();
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(exportarSiEsta()).toBeNull();
  });

  it("el detalle exporta esa sesión", async () => {
    evaluacion(73);
    const pedir = vi.spyOn(sesionesService, "exportarSesion").mockResolvedValue(ARCHIVO);
    montar("/panel?examen=1&sesion=101");
    await esperar();
    fireEvent.click(screen.getByRole("button", { name: "Exportar esta sesión" }));
    fireEvent.click(within(screen.getByRole("dialog")).getByRole("radio", { name: /PDF/ }));
    fireEvent.click(within(screen.getByRole("dialog")).getByRole("button", { name: "Descargar" }));
    await esperar();
    expect(pedir).toHaveBeenCalledWith(1, 101, "pdf", expect.any(AbortSignal));
  });
});

const exportarSiEsta = () => screen.queryByRole("button", { name: /^Exportar/ });
