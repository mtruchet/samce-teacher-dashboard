import { fireEvent, render, screen, within } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it } from "vitest";
import type { Institucion } from "../services/authService";
import { INGRESO } from "../test/panel";
import { BarraPanel } from "./BarraPanel";
import { PieDelPanel } from "./PieDelPanel";

/** La institución del campus en la barra y en el pie del panel (TT_S5_06). */

const COMPLETA: Institucion = {
  name: "Instituto Ñandú",
  url: "https://www.instituto.example/sede",
  contact: "datos@instituto.example",
  logo_url: "https://campus.example/pluginfile.php/1/local_samce/institutionlogo/5/logo.png",
};

function montar(institution?: Institucion) {
  sessionStorage.setItem("samce_session", JSON.stringify({ ...INGRESO, institution }));
  render(
    <MemoryRouter>
      <BarraPanel docente="Docente de Prueba" cursos={{ href: "/" }} onSalir={() => {}} />
      <PieDelPanel />
    </MemoryRouter>
  );
  return { barra: screen.getByRole("banner"), pie: screen.getByRole("contentinfo") };
}

describe("La institución en el panel", () => {
  beforeEach(() => sessionStorage.clear());

  it("completa: el logo en la barra y en el pie, y su sitio y su contacto en el pie", () => {
    const { barra, pie } = montar(COMPLETA);
    for (const parte of [barra, pie]) {
      const logo = within(parte).getByRole("img", { name: "Instituto Ñandú" });
      expect(logo).toHaveAttribute("src", COMPLETA.logo_url);
      expect(logo).toHaveAttribute("referrerpolicy", "no-referrer");
    }
    expect(within(barra).getByText("SAMCE")).toBeInTheDocument();
    expect(within(pie).getByRole("heading", { name: "La institución" })).toBeInTheDocument();
    expect(within(pie).getByRole("link", { name: "instituto.example" })).toHaveAttribute("href", COMPLETA.url);
    expect(pie).toHaveTextContent("datos@instituto.example");
  });

  it("sin logo va el nombre, y sin sitio ni contacto no quedan renglones vacíos", () => {
    const { barra, pie } = montar({ name: "Instituto Ñandú" });
    expect(within(barra).queryByRole("img")).toBeNull();
    expect(barra).toHaveTextContent("Instituto ÑandúSAMCE");
    expect(within(pie).queryByRole("link")).toBeNull();
    const columna = within(pie).getByRole("heading", { name: "La institución" }).parentElement!;
    expect(within(columna).getAllByRole("listitem")).toHaveLength(1);
  });

  it("un logo que no carga deja su lugar al nombre", () => {
    const { barra, pie } = montar(COMPLETA);
    fireEvent.error(within(barra).getByRole("img"));
    fireEvent.error(within(pie).getByRole("img"));
    expect(screen.queryByRole("img")).toBeNull();
    expect(within(barra).getByText("Instituto Ñandú")).toBeInTheDocument();
  });

  it("sin institución dice SAMCE, sin la columna ni ningún logo", () => {
    const { barra, pie } = montar();
    expect(barra.textContent).toMatch(/^SAMCE/);
    expect(screen.queryByRole("img")).toBeNull();
    expect(within(pie).queryByRole("heading", { name: "La institución" })).toBeNull();
    // Ningún dato fijo de una institución: de la UTN queda solo el crédito de autoría.
    expect(pie).not.toHaveTextContent(/Campus Virtual|Av\. de la Universidad/);
    expect(document.querySelector("a[href*='utn.edu.ar'], img[src*='utn']")).toBeNull();
    expect(pie).toHaveTextContent("Proyecto final de carrera, Universidad Tecnológica Nacional, Facultad Regional San Francisco.");
    expect(pie).toHaveTextContent("Facundo Joel Pepino");
    expect(pie).toHaveTextContent("Mauricio Gaspar Truchet");
  });
});
