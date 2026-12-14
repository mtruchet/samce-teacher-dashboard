import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { VOCABULARIO } from "../pages/vocabularioLanding";
import { MuestraAlerta } from "./MuestraAlerta";

/**
 * La alerta de muestra de la portada (PAN-10): se presenta como «tal como se ve en el panel», así que tiene que
 * ser la tarjeta del panel y decir solo lo que el panel dice hoy.
 */
describe("MuestraAlerta", () => {
  it("usa la tarjeta de alerta del panel, con el nivel, el origen y la explicación del motor", () => {
    const { container } = render(<MuestraAlerta v={VOCABULARIO.universidades} />);
    const tarjetas = container.querySelectorAll("li.analisis__alerta");
    expect(tarjetas).toHaveLength(2);

    const [momento, sesion] = Array.from(tarjetas) as HTMLElement[];
    expect(momento).toHaveAttribute("data-nivel", "high");
    expect(within(momento).getByText("Riesgo alto")).toBeInTheDocument();
    expect(within(momento).getByText("En un momento de la sesión")).toBeInTheDocument();
    expect(within(momento).getByText(/^A las 10:42, en la pregunta 4, pegó de una sola vez/)).toBeInTheDocument();

    expect(sesion).toHaveAttribute("data-nivel", "medium");
    expect(within(sesion).getByText("Riesgo medio")).toBeInTheDocument();
    expect(within(sesion).getByText("En toda la sesión")).toBeInTheDocument();
    expect(within(sesion).getByText("Lo que más se notó")).toBeInTheDocument();
    expect(within(sesion).getAllByRole("listitem")).toHaveLength(2);
  });

  it("no dice nada que el panel ya no muestre", () => {
    const { container } = render(<MuestraAlerta v={VOCABULARIO.universidades} />);
    const texto = container.textContent ?? "";
    for (const retirado of ["caracteres", "portapapeles", "Estuvo fuera del examen", "min 34", "foco", "Otras dos respuestas"]) {
      expect(texto).not.toContain(retirado);
    }
    // El nombre va como lo escribe el panel: nombre y apellido, sin coma.
    expect(screen.getByText("Tomás Ferreyra")).toBeInTheDocument();
  });
});
