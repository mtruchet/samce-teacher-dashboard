import { act, renderHook } from "@testing-library/react";
import type { ReactNode } from "react";
import { MemoryRouter, useLocation, useNavigate } from "react-router-dom";
import { describe, expect, it } from "vitest";
import { useFiltrosDeLaDireccion } from "./useFiltrosDeLaDireccion";

function conRouter(inicial: string) {
  return ({ children }: { children: ReactNode }) => <MemoryRouter initialEntries={[inicial]}>{children}</MemoryRouter>;
}

function useConDireccion() {
  return { ...useFiltrosDeLaDireccion(), busqueda: useLocation().search, navigate: useNavigate() };
}

describe("useFiltrosDeLaDireccion", () => {
  it("dos cambios seguidos, antes de que se confirme la dirección, parten uno del otro", () => {
    const { result } = renderHook(useConDireccion, { wrapper: conRouter("/panel?examen=7") });
    const { aplicarFiltros } = result.current;
    act(() => {
      // La misma función de la misma vuelta, dos veces: la segunda no puede partir de la dirección vieja.
      aplicarFiltros({ nivel: "high" });
      aplicarFiltros({ q: "Ana" });
    });
    expect(result.current.busqueda).toBe("?examen=7&nivel=high&q=Ana");
  });

  it("«Quitar filtros» conserva el orden", () => {
    const { result } = renderHook(useConDireccion, {
      wrapper: conRouter("/panel?examen=7&nivel=low&q=Ana&orden=risk_level"),
    });
    act(() => result.current.quitarFiltros());
    expect(result.current.busqueda).toBe("?examen=7&orden=risk_level");
  });

  it("vaciar la búsqueda genera una entrada nueva para que Atrás vuelva a la búsqueda anterior", () => {
    const { result } = renderHook(useConDireccion, { wrapper: conRouter("/panel?examen=7") });
    act(() => result.current.aplicarFiltros({ q: "Ana" }));
    act(() => result.current.aplicarFiltros({ q: "Analía" }));
    expect(result.current.busqueda).toBe("?examen=7&q=Anal%C3%ADa");
    act(() => result.current.aplicarFiltros({ q: "" }));
    expect(result.current.busqueda).toBe("?examen=7");
    act(() => result.current.navigate(-1));
    expect(result.current.busqueda).toBe("?examen=7&q=Anal%C3%ADa");
  });
});
