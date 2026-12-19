import { fireEvent, render, screen, within } from "@testing-library/react";
import { MemoryRouter, useLocation } from "react-router-dom";
import { describe, expect, it } from "vitest";
import { Landing } from "./Landing";

function Lugar() {
  const { search } = useLocation();
  return <output data-testid="lugar">{search}</output>;
}

const montar = (direccion = "/") =>
  render(
    <MemoryRouter initialEntries={[direccion]}>
      <Lugar />
      <Landing />
    </MemoryRouter>
  );

/** El texto de la página sin las explicaciones de la alerta de muestra, que son las del panel y dicen «examen» para
 *  todos, ni el nombre del sistema. La barra de la alerta queda: sus ejemplos sí cambian. */
function textoPropio(container: HTMLElement): string {
  const copia = container.cloneNode(true) as HTMLElement;
  copia.querySelectorAll(".analisis__alertas, .pie__nombre").forEach((n) => n.remove());
  // Con el menú del curso, que es el de Moodle.
  copia.querySelectorAll(".entrada__pestanas").forEach((n) => n.remove());
  return copia.textContent!;
}

describe("Landing", () => {
  it("la bajada del panel dice «la hora exacta», como la tarjeta de muestra («A las 10:42»)", () => {
    const { container } = montar();
    expect(screen.getByText(/las alertas con la hora exacta en que pasaron/)).toBeInTheDocument();
    expect(container.textContent).not.toMatch(/minuto exacto/);
    expect(container.textContent).toMatch(/A las 10:42/);
  });

  it("empieza para universidades", () => {
    const { container } = montar();
    const grupo = screen.getByRole("group", { name: "¿Para quién?" });
    expect(within(grupo).getAllByRole("radio")).toHaveLength(2);
    expect(within(grupo).getByRole("radio", { name: "Universidades" })).toBeChecked();
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("Cuida los exámenes sin vigilar a nadie");
    expect(container).toHaveTextContent("El alumno sabe, y acepta");
    expect(container).toHaveTextContent("Primer Parcial · Sistemas de Información II");
  });

  it("para organizaciones cambia las palabras y los ejemplos en toda la página, y lo guarda en la dirección", () => {
    const { container } = montar();
    fireEvent.click(screen.getByRole("radio", { name: "Organizaciones y empresas" }));
    expect(screen.getByTestId("lugar")).toHaveTextContent("?para=organizaciones");
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("Cuida las evaluaciones sin vigilar a nadie");
    expect(textoPropio(container)).not.toMatch(/ex[áa]men|alumno|docente|materia|parcial|aula|mesa de|Sistemas de Información/i);
    expect(container).toHaveTextContent("Evaluación final · Seguridad e Higiene en el Trabajo");
    // La sección de quien rinde cambia de nombre en la cabecera y en el pie, y sigue en el mismo lugar.
    for (const enlace of screen.getAllByRole("link", { name: "El participante" })) expect(enlace).toHaveAttribute("href", "#alumno");
    fireEvent.click(screen.getByRole("radio", { name: "Universidades" }));
    expect(screen.getByTestId("lugar")).toBeEmptyDOMElement();
  });

  it("el título de la pestaña acompaña a la variante, y al salir queda el de siempre", () => {
    const { unmount } = montar();
    expect(document.title).toBe("SAMCE — Panel Docente");
    fireEvent.click(screen.getByRole("radio", { name: "Organizaciones y empresas" }));
    expect(document.title).toBe("SAMCE — Panel de supervisión");
    unmount();
    expect(document.title).toBe("SAMCE — Panel Docente");
  });

  it("la dirección elige la variante, y una que no existe es la de siempre", () => {
    montar("/?para=organizaciones").unmount();
    montar("/?para=organizaciones");
    expect(screen.getByRole("radio", { name: "Organizaciones y empresas" })).toBeChecked();
    document.body.innerHTML = "";
    montar("/?para=clubes");
    expect(screen.getByRole("radio", { name: "Universidades" })).toBeChecked();
  });

  it.each(["/", "/?para=organizaciones"])("en %s no hay marca de ninguna institución, y queda el crédito de autoría", (direccion) => {
    const { container } = montar(direccion);
    expect(container.querySelector("img[src*='utn'], a[href*='utn.edu.ar'], a[href*='railway']")).toBeNull();
    expect(container).not.toHaveTextContent(/Av\. de la Universidad|railway|Ingeniería en Sistemas/);
    const pie = screen.getByRole("contentinfo");
    expect(pie).toHaveTextContent("Proyecto final de carrera, Universidad Tecnológica Nacional, Facultad Regional San Francisco.");
    for (const nombre of ["Facundo Joel Pepino", "Mauricio Gaspar Truchet", "Ing. Juan Carlos Calloni", "Mg. Ing. Rebeca Yuan"]) {
      expect(pie).toHaveTextContent(nombre);
    }
    expect(within(pie).queryByRole("heading", { name: "La institución" })).toBeNull();
  });
});
