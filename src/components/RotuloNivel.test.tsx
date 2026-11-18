import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { NIVELES_DE_RIESGO } from "../services/sesionesService";
import { expectLenguajeLlano } from "../test/lenguaje";
import { RotuloNivel } from "./RotuloNivel";

describe("RotuloNivel", () => {
  it.each(NIVELES_DE_RIESGO.map((nivel, i) => [nivel, i + 1] as const))(
    "%s: «Riesgo …» escrito, el medidor oculto con %i segmentos llenos y el tono de data-nivel",
    (nivel, llenos) => {
      const { container } = render(<RotuloNivel nivel={nivel} />);
      const rotulo = container.querySelector(".rotulo-nivel")!;
      expect(rotulo).toHaveAttribute("data-nivel", nivel);
      expect(rotulo.querySelector(".rotulo-nivel__nivel")?.textContent).toMatch(/^Riesgo (bajo|medio|alto)$/);
      expect(rotulo.querySelector(".medidor")).toHaveAttribute("aria-hidden", "true");
      expect(rotulo.querySelectorAll(".medidor__segmento--lleno")).toHaveLength(llenos);
      expect(rotulo.querySelector(".rotulo-nivel__complemento")).toBeNull();
    }
  );

  it("un nivel que el panel no conoce dice «Análisis no disponible», sin medidor ni tono (QA1-10)", () => {
    const { container } = render(
      <RotuloNivel nivel={"critical" as unknown as (typeof NIVELES_DE_RIESGO)[number]} complemento="En toda la sesión" />
    );
    const rotulo = container.querySelector(".rotulo-nivel")!;
    expect(rotulo.querySelector(".rotulo-nivel__nivel")).toHaveTextContent("Análisis no disponible");
    expect(rotulo).not.toHaveAttribute("data-nivel");
    expect(rotulo.querySelector(".medidor")).toBeNull();
    expect(rotulo.querySelector(".rotulo-nivel__complemento")).toHaveTextContent("En toda la sesión");
  });

  it("con complemento, el complemento aparte y sin ningún carácter de separación en el texto", () => {
    const { container } = render(<RotuloNivel nivel="high" complemento="En toda la sesión" />);
    expect(container.querySelector(".rotulo-nivel__separador")).toBeNull();
    expect(container.textContent).not.toMatch(/[|·•—]/);
    expect(container.querySelector(".rotulo-nivel__complemento")).toHaveTextContent("En toda la sesión");
    expect(container.querySelector(".rotulo-nivel")).toHaveTextContent("Riesgo alto En toda la sesión");
    expectLenguajeLlano(container);
  });
});
