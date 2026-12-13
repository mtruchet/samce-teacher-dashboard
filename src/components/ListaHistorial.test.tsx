import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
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
    expect(ana.querySelector("time")).toHaveTextContent(/^10\/11\/2026 \d{2}:\d{2}$/);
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
    fireEvent.click(screen.getByRole("button", { name: "Ver la sesión de Ana Gómez, Primer Parcial, del 10/11/2026" }));
    expect(onVer).toHaveBeenCalledTimes(2);
    expect(onVer).toHaveBeenLastCalledWith(s);
  });
});
