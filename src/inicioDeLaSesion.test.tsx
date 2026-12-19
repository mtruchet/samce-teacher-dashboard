import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { FichaSesion } from "./components/FichaSesion";
import { ListaHistorial } from "./components/ListaHistorial";
import { ListaSesiones } from "./components/ListaSesiones";
import { sinInicio } from "./inicioDeLaSesion";
import { sesionDelHistorial, sesionNumerada } from "./test/fabricas";

/** El aviso de inicio se perdió: el backend le puso al inicio la hora de la entrega. */
const PERDIDO = { status: "closed" as const, started_at: "2026-11-10T13:40:00Z", closed_at: "2026-11-10T13:40:00Z" };

describe("una sesión sin aviso de inicio", () => {
  it("se reconoce porque terminó a la misma hora en que figura que empezó", () => {
    expect(sinInicio(PERDIDO)).toBe(true);
    expect(sinInicio({ ...PERDIDO, started_at: "2026-11-10T13:39:59Z" })).toBe(false);
    expect(sinInicio({ ...PERDIDO, status: "open", closed_at: null })).toBe(false);
  });

  it("no muestra una hora de inicio ni una duración que nadie midió", () => {
    const { container, unmount } = render(<FichaSesion sesion={sesionNumerada(PERDIDO)} onVencida={() => {}} />);
    expect(container).toHaveTextContent("No se registró cuándo empezó");
    expect(container).not.toHaveTextContent(/Empezó el|Duró/);
    unmount();

    const lista = render(<ListaSesiones titulo="Finalizadas" sesiones={[sesionNumerada(PERDIDO)]} total={1} onVerEventos={() => undefined} />);
    expect(screen.getAllByRole("row")[1]).toHaveTextContent("sin registrar");
    expect(screen.getAllByRole("row")[1]).toHaveTextContent("duración desconocida");
    expect(screen.getAllByRole("row")[1]).not.toHaveTextContent("menos de 1 min");
    lista.unmount();

    render(<ListaHistorial onVer={() => {}} sesiones={[sesionDelHistorial(PERDIDO)]} />);
    expect(screen.getAllByRole("row")[1]).toHaveTextContent("sin registrar");
  });
});
