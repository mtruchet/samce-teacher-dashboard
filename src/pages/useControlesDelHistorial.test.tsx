import { act, fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter, useLocation, useNavigate } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useControlesDelHistorial } from "./useControlesDelHistorial";

const CURSOS = [2, 5];
let cambiar: ReturnType<typeof useControlesDelHistorial>["cambiar"];

function Sonda() {
  const r = useControlesDelHistorial(CURSOS);
  cambiar = r.cambiar;
  const navegar = useNavigate();
  const lugar = useLocation();
  return (
    <>
      <output data-testid="controles">{JSON.stringify(r.controles)}</output>
      <output data-testid="direccion">{lugar.search}</output>
      <output data-testid="ruta">{lugar.pathname}</output>
      <button onClick={() => navegar(-1)}>Atrás</button>
    </>
  );
}

const montar = (direccion = "/") =>
  render(<MemoryRouter initialEntries={["/antes", direccion]} initialIndex={1}><Sonda /></MemoryRouter>);
const controles = () => JSON.parse(screen.getByTestId("controles").textContent!) as Record<string, unknown>;
const direccion = () => screen.getByTestId("direccion").textContent;

describe("useControlesDelHistorial", () => {
  beforeEach(() => vi.useFakeTimers({ now: new Date("2026-12-13T15:00:00Z"), toFake: ["Date"] }));
  afterEach(() => vi.useRealTimers());

  it("una fecha inválida en la dirección vuelve a la predeterminada, sin romper ni reescribir la dirección", () => {
    montar("/?desde=2026-99-99&hasta=2026-12-01");
    expect(controles()).toEqual({ desde: "2026-09-14", hasta: "2026-12-01" });
    expect(direccion()).toBe("?desde=2026-99-99&hasta=2026-12-01");
  });

  it("escribe lo que cambia, y volver a lo predeterminado lo saca", () => {
    montar();
    act(() => cambiar("desde", "2026-11-01"));
    expect(direccion()).toBe("?desde=2026-11-01");
    act(() => cambiar("desde", "2026-09-14"));
    expect(direccion()).toBe("");
  });

  it("dos cambios seguidos, antes de que React confirme el primero, no se pisan", () => {
    montar();
    act(() => {
      cambiar("curso", 5);
      cambiar("q", "ana");
    });
    expect(direccion()).toBe("?q=ana&curso=5");
  });

  it("cambiar varias veces el mismo control es un solo paso de Atrás; otro control, otro paso", () => {
    montar();
    act(() => cambiar("curso", 5));
    act(() => cambiar("q", "a"));
    act(() => cambiar("q", "ana"));
    fireEvent.click(screen.getByText("Atrás"));
    expect(direccion()).toBe("?curso=5");
    // Después de Atrás, el mismo control vuelve a dejar su entrada: no pisa la que se está viendo.
    act(() => cambiar("q", "luz"));
    fireEvent.click(screen.getByText("Atrás"));
    expect(direccion()).toBe("?curso=5");
  });

  it("deshacer un cambio no deja una entrada repetida: un solo Atrás sale de la pantalla", () => {
    montar("/?desde=2026-11-01");
    act(() => cambiar("q", "r"));
    act(() => cambiar("q", "ro"));
    act(() => cambiar("q", undefined));
    expect(direccion()).toBe("?desde=2026-11-01");
    expect(controles()).toEqual({ desde: "2026-11-01", hasta: "2026-12-13" });
    fireEvent.click(screen.getByText("Atrás"));
    expect(screen.getByTestId("ruta")).toHaveTextContent("/antes");
  });

  it("después de deshacer, el mismo control vuelve a dejar su entrada", () => {
    montar();
    act(() => cambiar("curso", 5));
    act(() => cambiar("curso", undefined));
    act(() => cambiar("curso", 2));
    expect(direccion()).toBe("?curso=2");
    fireEvent.click(screen.getByText("Atrás"));
    expect(direccion()).toBe("");
    expect(screen.getByTestId("ruta")).toHaveTextContent("/");
    expect(screen.getByTestId("ruta")).not.toHaveTextContent("/antes");
  });
});
