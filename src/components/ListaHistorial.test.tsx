import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { conAnalisis, sesionDelHistorial } from "../test/fabricas";
import { expectLenguajeLlano, MARCA_DE_CAPTURA } from "../test/lenguaje";
import { ListaHistorial } from "./ListaHistorial";

const filas = () => screen.getAllByRole("row").slice(1);

describe("ListaHistorial", () => {
  it("cada fila dice el alumno, la evaluación, el curso, el estado, el análisis, el inicio y el fin", () => {
    render(
      <ListaHistorial
        onVer={() => {}}
        sesiones={[
          sesionDelHistorial({ id: 1, ...conAnalisis("high", ["model", "event"]) }),
          sesionDelHistorial({ id: 2, student_name: "Bruno Paz", status: "abandoned", quiz_name: "Final", course_name: "Bases de Datos" }),
        ]}
      />
    );
    const [ana, bruno] = filas();
    expect(ana).toHaveTextContent("Ana Gómez");
    expect(ana).toHaveTextContent("Primer Parcial");
    expect(ana).toHaveTextContent("Sistemas de Información II");
    expect(ana).toHaveTextContent("Entregó");
    expect(ana).toHaveTextContent("Riesgo alto");
    expect(ana).toHaveTextContent("2 alertas: en toda la sesión y en un momento de la sesión");
    expect([...ana.querySelectorAll("time")].map((t) => t.dateTime)).toEqual(["2026-11-10T13:00:00Z", "2026-11-10T13:40:00Z"]);
    expect(ana.querySelector("time")).toHaveTextContent("10/11/2026 10:00");
    expect(bruno).toHaveTextContent("Sin entregar");
    expect(bruno).toHaveTextContent("Sin alertas");
    expect(bruno).toHaveTextContent("Final");
    expect(bruno).toHaveTextContent("Bases de Datos");
  });

  it.each([
    ["not_analyzed", "Sin analizar"],
    ["insufficient_evidence", "No se pudo analizar"],
    ["unavailable", "Análisis no disponible"],
  ] as const)("sin alertas y con el análisis en %s dice «%s»", (estado, texto) => {
    render(<ListaHistorial onVer={() => {}} sesiones={[sesionDelHistorial(conAnalisis(null, [], estado))]} />);
    expect(filas()[0]).toHaveTextContent(texto);
  });

  it("marca la captura incompleta y no dice el número de intento, aunque llegara", () => {
    const conIntento = { ...sesionDelHistorial({ capture: { state: "none" } }), attempt_number: 2, attempts_total: 3 };
    const { container } = render(<ListaHistorial onVer={() => {}} sesiones={[conIntento]} />);
    expect(container.querySelector(".alumno__captura")).toHaveTextContent("Captura incompleta");
    expect(container.textContent).not.toMatch(/intento/i);
    expectLenguajeLlano(container, MARCA_DE_CAPTURA);
  });

  it("respeta el orden en que llegan", () => {
    render(<ListaHistorial onVer={() => {}} sesiones={[sesionDelHistorial({ id: 9, student_name: "Zoe" }), sesionDelHistorial({ id: 1 })]} />);
    expect(filas().map((f) => f.querySelector(".alumno__nombre")!.textContent)).toEqual(["Zoe", "Ana Gómez"]);
  });

  it("la fila y su botón abren la sesión, una sola vez", () => {
    const onVer = vi.fn();
    const s = sesionDelHistorial();
    render(<ListaHistorial onVer={onVer} sesiones={[s]} />);
    fireEvent.click(screen.getByText("Primer Parcial"));
    expect(onVer).toHaveBeenCalledTimes(1);
    fireEvent.click(screen.getByRole("button", { name: "Ver la sesión de Ana Gómez, Primer Parcial, del 10/11/2026 a las 10:00" }));
    expect(onVer).toHaveBeenCalledTimes(2);
    expect(onVer).toHaveBeenLastCalledWith(s);
  });

  it("si el campus no mandó el nombre del curso, muestra su número", () => {
    render(<ListaHistorial onVer={() => {}} sesiones={[sesionDelHistorial({ course_id: 17, course_name: "" })]} />);
    expect(filas()[0].querySelector(".evaluacion__curso")).toHaveTextContent("Curso 17");
  });

  it("dos intentos del mismo alumno en el mismo día tienen botones con nombres distintos", () => {
    render(
      <ListaHistorial
        onVer={() => {}}
        sesiones={[sesionDelHistorial({ id: 2, started_at: "2026-11-10T15:00:00Z" }), sesionDelHistorial({ id: 1 })]}
      />
    );
    const nombres = screen.getAllByRole("button").map((b) => b.getAttribute("aria-label"));
    expect(new Set(nombres).size).toBe(2);
  });

  it("si no tiene inicio registrado, el aria-label del botón usa la hora de cierre", () => {
    render(
      <ListaHistorial
        onVer={() => {}}
        sesiones={[
          sesionDelHistorial({
            id: 10,
            status: "closed",
            started_at: "2026-11-10T13:40:00Z",
            closed_at: "2026-11-10T13:40:00Z",
          }),
        ]}
      />
    );
    const [conCierre] = screen.getAllByRole("button").map((b) => b.getAttribute("aria-label"));
    expect(conCierre).toBe("Ver la sesión de Ana Gómez, Primer Parcial, terminada el 10/11/2026 a las 10:40");
  });
});

describe("con el navegador en otra zona horaria", () => {
  afterEach(() => vi.unstubAllEnvs());

  it("las fechas son las de Argentina, como el rango y el archivo exportado", () => {
    vi.stubEnv("TZ", "UTC");
    // Que la zona haya cambiado de verdad: si no, en una máquina de acá la prueba pasaría siempre.
    expect(new Date("2026-12-14T01:30:00Z").getHours()).toBe(1);
    render(
      <ListaHistorial onVer={() => {}} sesiones={[sesionDelHistorial({ started_at: "2026-12-14T00:50:00Z", closed_at: "2026-12-14T01:30:00Z" })]} />
    );
    expect([...filas()[0].querySelectorAll("time")].map((t) => t.textContent)).toEqual(["13/12/2026 21:50", "13/12/2026 22:30"]);
  });
});
