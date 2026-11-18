import { act, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ANUNCIO_DE_VUELTA, ANUNCIO_SIN_CONEXION, PulsoEnlace } from "./PulsoEnlace";

const region = () => screen.getByRole("status", { name: "Estado de la pantalla" });

describe("PulsoEnlace", () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it("al montar no anuncia nada, tampoco si ya arranca sin conexión", () => {
    const { unmount } = render(<PulsoEnlace estado="vivo" marca={0} />);
    expect(region()).toHaveTextContent(/^$/);
    unmount();
    render(<PulsoEnlace estado="sin-conexion" marca={0} />);
    expect(region()).toHaveTextContent(/^$/);
  });

  it("el paso a sin conexión se anuncia una sola vez, aunque los reintentos sigan fallando", () => {
    const { rerender } = render(<PulsoEnlace estado="vivo" marca={1} />);
    rerender(<PulsoEnlace estado="sin-conexion" marca={1} />);
    expect(region()).toHaveTextContent(ANUNCIO_SIN_CONEXION);
    const nodo = region().firstElementChild;

    // Dos reintentos fallidos: el estado no cambia y la frase no se vuelve a poner.
    act(() => vi.advanceTimersByTime(5000));
    rerender(<PulsoEnlace estado="sin-conexion" marca={1} />);
    act(() => vi.advanceTimersByTime(5000));
    rerender(<PulsoEnlace estado="sin-conexion" marca={1} />);
    expect(region().firstElementChild).toBe(nodo);
    expect(region().textContent).toBe(ANUNCIO_SIN_CONEXION);
  });

  it("la vuelta a vivo se anuncia una vez", () => {
    const { rerender } = render(<PulsoEnlace estado="vivo" marca={1} />);
    rerender(<PulsoEnlace estado="sin-conexion" marca={1} />);
    rerender(<PulsoEnlace estado="vivo" marca={2} />);
    expect(region().textContent).toBe(ANUNCIO_DE_VUELTA);
    const nodo = region().firstElementChild;

    rerender(<PulsoEnlace estado="vivo" marca={3} />);
    expect(region().firstElementChild).toBe(nodo);
  });

  it("la cuenta regresiva queda fuera de la región viva", () => {
    render(<PulsoEnlace estado="vivo" marca={1} />);
    const cuenta = screen.getByText(/En vivo, se actualiza en/);
    expect(cuenta.closest("[aria-live]")).toBeNull();
    expect(region()).not.toHaveTextContent(/En vivo/);
  });

  it("pasado el ciclo sin una respuesta nueva dice «En vivo, actualizando…», y con una marca nueva vuelve a la cuenta", () => {
    const { rerender } = render(<PulsoEnlace estado="vivo" marca={1} />);
    act(() => vi.advanceTimersByTime(4000));
    expect(screen.getByText("En vivo, se actualiza en 1 s")).toBeInTheDocument();

    act(() => vi.advanceTimersByTime(1000));
    expect(screen.getByText("En vivo, actualizando…")).toBeInTheDocument();
    act(() => vi.advanceTimersByTime(3000));
    expect(screen.getByText("En vivo, actualizando…")).toBeInTheDocument();

    rerender(<PulsoEnlace estado="vivo" marca={2} />);
    expect(screen.getByText("En vivo, se actualiza en 5 s")).toBeInTheDocument();
  });
});
