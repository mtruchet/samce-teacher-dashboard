import { render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { expectLenguajeLlano } from "../test/lenguaje";
import { LimiteDeError, TEXTO_DEL_ERROR } from "./LimiteDeError";

function Rompe(): never {
  throw new Error("dato inesperado");
}

describe("LimiteDeError", () => {
  afterEach(() => vi.restoreAllMocks());

  it("si un hijo falla al dibujarse, dice qué hacer en vez de dejar la página en blanco", () => {
    // React y el propio límite escriben el error en la consola: se calla para no ensuciar la salida.
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    const callar = (e: ErrorEvent) => e.preventDefault();
    window.addEventListener("error", callar);
    const { container } = render(
      <LimiteDeError>
        <Rompe />
      </LimiteDeError>
    );
    expect(screen.getByRole("alert")).toHaveTextContent(TEXTO_DEL_ERROR);
    expect(TEXTO_DEL_ERROR).toBe("No se pudo mostrar esta pantalla. Recargá la página.");
    expectLenguajeLlano(container);
    window.removeEventListener("error", callar);
  });

  it("sin errores muestra lo que envuelve, tal cual", () => {
    render(
      <LimiteDeError>
        <p>Contenido</p>
      </LimiteDeError>
    );
    expect(screen.getByText("Contenido")).toBeInTheDocument();
    expect(screen.queryByRole("alert")).toBeNull();
  });
});
