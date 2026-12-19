import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { MemoryRouter, Route, Routes, useLocation, useNavigate } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import * as servicio from "../services/sesionesService";
import { esperar, sesionDelHistorial } from "../test/fabricas";
import { expectLenguajeLlano } from "../test/lenguaje";
import { INGRESO } from "../test/panel";
import { Historial, TEXTO_ERROR, TEXTO_RANGO_AL_REVES, TEXTO_SIN_RESULTADOS, TEXTO_TOPE, TEXTO_TOPE_EXPORTADO } from "./Historial";

const GENERAL = {
  ...INGRESO,
  courseId: 0,
  courseName: "",
  courses: [{ id: 2, name: "Sistemas de Información II" }, { id: 5, name: "Bases de Datos" }],
};

/** `n` sesiones con ids desde 1. */
const varias = (n: number) =>
  Array.from({ length: n }, (_, i) => sesionDelHistorial({ id: i + 1, student_name: `Alumno ${i + 1}`, course_id: 5 }));

/** El backend: contesta la página pedida de `sesiones`. */
function contestar(sesiones: servicio.SesionDelHistorial[], cambios: Partial<servicio.Historial> = {}) {
  return vi.spyOn(servicio, "traerHistorial").mockImplementation(async (_p, limite, desde) => ({
    sessions: sesiones.slice(desde, desde + limite), total: sesiones.length, truncated: false, ...cambios,
  }));
}

function Lugar() {
  const l = useLocation();
  const navegar = useNavigate();
  return (
    <>
      <output data-testid="lugar">{l.pathname + l.search}</output>
      <output data-testid="estado">{JSON.stringify(l.state)}</output>
      <button onClick={() => navegar(-1)}>Atrás</button>
    </>
  );
}

async function montar(direccion = "/panel/historial", ingreso: object = GENERAL) {
  sessionStorage.clear();
  sessionStorage.setItem("samce_session", JSON.stringify(ingreso));
  const r = render(
    <MemoryRouter initialEntries={[direccion]}>
      <Lugar />
      <Routes>
        <Route path="/panel/historial" element={<Historial />} />
        <Route path="/panel" element={<p>El detalle</p>} />
      </Routes>
    </MemoryRouter>
  );
  await esperar();
  return r;
}

const lugar = () => screen.getByTestId("lugar").textContent;
const resultado = () => document.querySelector(".pantalla-historial__resultado")!;

describe("El historial del panel (HU07)", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    vi.useFakeTimers({ now: new Date("2026-12-13T15:00:00Z") });
    window.scrollTo = vi.fn() as never;
  });
  afterEach(() => vi.useRealTimers());

  it("pide los últimos 90 días de todos los cursos y no vuelve a preguntar solo", async () => {
    const traer = contestar(varias(2));
    const { container } = await montar();
    expect(traer).toHaveBeenCalledWith({ desde: "2026-09-14", hasta: "2026-12-13" }, 50, 0, expect.anything());
    expect(screen.getByLabelText("Desde")).toHaveValue("2026-09-14");
    expect(screen.getByLabelText("Hasta")).toHaveValue("2026-12-13");
    expect(resultado()).toHaveTextContent("2 de 2 sesiones");
    expect(resultado()).toHaveAttribute("role", "status");
    expect(document.title).toBe("Historial — SAMCE");
    expectLenguajeLlano(container.querySelector("main")!);
    await esperar(60_000);
    expect(traer).toHaveBeenCalledTimes(1);
  });

  it("lee los controles de la dirección", async () => {
    const traer = contestar([]);
    await montar("/panel/historial?desde=2026-11-01&hasta=2026-11-30&q=ana&curso=5");
    expect(traer).toHaveBeenCalledWith({ desde: "2026-11-01", hasta: "2026-11-30", q: "ana", curso: 5 }, 50, 0, expect.anything());
    expect(screen.getByLabelText("Buscar alumno")).toHaveValue("ana");
    expect(screen.getByLabelText("Curso")).toHaveValue("5");
  });

  it("cambiar una fecha o el curso lo escribe en la dirección y vuelve a pedir", async () => {
    const traer = contestar(varias(1));
    await montar();
    fireEvent.change(screen.getByLabelText("Desde"), { target: { value: "2026-11-01" } });
    fireEvent.change(screen.getByLabelText("Curso"), { target: { value: "5" } });
    await esperar();
    expect(lugar()).toBe("/panel/historial?desde=2026-11-01&curso=5");
    expect(traer).toHaveBeenLastCalledWith({ desde: "2026-11-01", hasta: "2026-12-13", curso: 5 }, 50, 0, expect.anything());
  });

  it("una fecha a medio escribir no pide nada, y al salir del campo vuelve la que estaba", async () => {
    const traer = contestar(varias(1));
    await montar();
    const desde = screen.getByLabelText("Desde");
    fireEvent.change(desde, { target: { value: "0202-11-01" } });
    await esperar();
    expect(lugar()).toBe("/panel/historial");
    fireEvent.blur(desde);
    expect(desde).toHaveValue("2026-09-14");
    expect(traer).toHaveBeenCalledTimes(1);
  });

  it("con las fechas al revés lo dice y no pide nada", async () => {
    const traer = contestar(varias(1));
    await montar("/panel/historial?desde=2026-11-30&hasta=2026-11-01");
    expect(resultado()).toHaveTextContent(TEXTO_RANGO_AL_REVES);
    expect(screen.queryByRole("table")).not.toBeInTheDocument();
    expect(traer).not.toHaveBeenCalled();
  });

  it("la búsqueda espera 300 ms, y mientras tanto la lista anterior queda marcada como ocupada", async () => {
    const traer = contestar(varias(1));
    const { container } = await montar();
    fireEvent.change(screen.getByLabelText("Buscar alumno"), { target: { value: "ana" } });
    expect(container.querySelector(".panel__listas")).toHaveAttribute("aria-busy", "true");
    expect(resultado()).toBeEmptyDOMElement();
    await esperar(299);
    expect(traer).toHaveBeenCalledTimes(1);
    await esperar(1);
    expect(lugar()).toBe("/panel/historial?q=ana");
    expect(traer).toHaveBeenCalledTimes(2);
    expect(container.querySelector(".panel__listas")).not.toHaveAttribute("aria-busy");
  });

  it("si la búsqueda solo cambia en los espacios del medio, la lista no queda ocupada", async () => {
    const traer = contestar(varias(2));
    const { container } = await montar("/panel/historial?q=ana+maria");
    fireEvent.change(screen.getByLabelText("Buscar alumno"), { target: { value: "ana  maria" } });
    await esperar(300);
    expect(container.querySelector(".panel__listas")).not.toHaveAttribute("aria-busy");
    expect(resultado()).toHaveTextContent("2 de 2 sesiones");
    expect(traer).toHaveBeenCalledTimes(1);
  });

  it("abierto de un día para el otro, no pide solo, y al usar un control ya es hoy", async () => {
    const traer = contestar(varias(1));
    await montar();
    vi.setSystemTime(new Date("2026-12-14T12:00:00Z"));
    await esperar(60_000);
    expect(traer).toHaveBeenCalledTimes(1);
    // El campo deja elegir el día nuevo apenas se entra a él.
    fireEvent.focus(screen.getByLabelText("Hasta"));
    expect(screen.getByLabelText("Hasta")).toHaveAttribute("max", "2026-12-14");
    await esperar();
    // Con el foco puesto desde antes de la medianoche, lo que cuenta es el día del cambio.
    vi.setSystemTime(new Date("2026-12-15T12:00:00Z"));
    fireEvent.change(screen.getByLabelText("Buscar alumno"), { target: { value: "ana" } });
    await esperar(300);
    expect(lugar()).toBe("/panel/historial?q=ana");
    expect(traer).toHaveBeenLastCalledWith({ desde: "2026-09-16", hasta: "2026-12-15", q: "ana" }, 50, 0, expect.anything());
  });

  it("sin resultados lo dice, sin tabla", async () => {
    contestar([]);
    await montar();
    expect(resultado()).toHaveTextContent(TEXTO_SIN_RESULTADOS);
    expect(screen.queryByRole("table")).not.toBeInTheDocument();
  });

  it.each([["sin búsqueda", ""], ["con búsqueda", "?q=ana"]])("avisa que se leyeron solo las 1000 más recientes, %s", async (_caso, q) => {
    contestar(varias(3), { truncated: true });
    await montar(`/panel/historial${q}`);
    expect(resultado()).toHaveTextContent(TEXTO_TOPE);
    expect(TEXTO_TOPE).toBe(
      "El rango tiene más de 1000 sesiones. Solo se consideran las 1000 más recientes. Acotá las fechas para incluir las anteriores."
    );
  });

  it("si falla lo dice, y «Reintentar» vuelve a pedir", async () => {
    const traer = contestar(varias(1));
    traer.mockRejectedValueOnce(new Error("500"));
    await montar();
    expect(screen.getByRole("alert")).toHaveTextContent(TEXTO_ERROR);
    fireEvent.click(screen.getByRole("button", { name: "Reintentar" }));
    await esperar();
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    expect(screen.getByText("Alumno 1")).toBeInTheDocument();
  });

  it("un pedido que falló y después anduvo no deja el aviso tapando las sesiones", async () => {
    const traer = contestar(varias(1));
    traer.mockRejectedValueOnce(new Error("500"));
    await montar();
    expect(screen.getByRole("alert")).toHaveTextContent(TEXTO_ERROR);
    const curso = screen.getByRole("combobox", { name: /Curso/ });
    fireEvent.change(curso, { target: { value: "5" } });
    await esperar();
    fireEvent.change(curso, { target: { value: (curso as HTMLSelectElement).options[0].value } });
    await esperar();
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    expect(screen.getByText("Alumno 1")).toBeInTheDocument();
  });

  it("con la sesión vencida manda a entrar de nuevo desde el campus, y no deja guardado el ingreso", async () => {
    contestar([]).mockRejectedValue(new servicio.SesionVencida());
    await montar();
    expect(screen.getByRole("heading", { name: "Tu sesión venció" })).toBeInTheDocument();
    expect(sessionStorage.getItem("samce_session")).toBeNull();
  });

  it("si vence al exportar, tampoco", async () => {
    contestar(varias(1));
    vi.spyOn(servicio, "exportarHistorial").mockRejectedValue(new servicio.SesionVencida());
    await montar();
    fireEvent.click(screen.getByRole("button", { name: /^Exportar/ }));
    fireEvent.click(screen.getByRole("button", { name: "Descargar" }));
    await esperar();
    expect(screen.getByRole("heading", { name: "Tu sesión venció" })).toBeInTheDocument();
    expect(sessionStorage.getItem("samce_session")).toBeNull();
  });

  it("«Ir al contenido» lleva el foco y no pierde las páginas cargadas", async () => {
    contestar(varias(70));
    await montar();
    fireEvent.click(screen.getByRole("button", { name: "Ver más sesiones" }));
    await esperar();
    const antes = screen.getByTestId("estado").textContent;
    fireEvent.click(screen.getByRole("link", { name: "Ir al contenido" }));
    await esperar();
    expect(document.activeElement).toBe(document.getElementById("historial"));
    expect(screen.getByTestId("estado").textContent).toBe(antes);
    expect(resultado()).toHaveTextContent("70 sesiones");
  });

  it("«Ver más sesiones» trae de a 50, y desaparece cuando están todas", async () => {
    contestar(varias(70));
    await montar();
    expect(resultado()).toHaveTextContent("50 de 70 sesiones");
    fireEvent.click(screen.getByRole("button", { name: "Ver más sesiones" }));
    await esperar();
    expect(resultado()).toHaveTextContent("70 de 70 sesiones");
    expect(screen.queryByRole("button", { name: "Ver más sesiones" })).not.toBeInTheDocument();
    expect(lugar()).toBe("/panel/historial");
  });

  it("al llegar la última página el foco pasa a la primera fila nueva; mientras el botón sigue, se queda en él", async () => {
    contestar(varias(120));
    await montar();
    const verMas = () => screen.getByRole("button", { name: "Ver más sesiones" });
    verMas().focus();
    fireEvent.click(verMas());
    await esperar();
    expect(resultado()).toHaveTextContent("100 de 120 sesiones");
    expect(verMas()).toHaveFocus();
    fireEvent.click(verMas());
    await esperar();
    expect(screen.getByRole("button", { name: /^Ver la sesión de Alumno 101,/ })).toHaveFocus();
  });

  it("la respuesta de un pedido viejo que llega tarde no pisa la nueva", async () => {
    let soltar: (h: servicio.Historial) => void = () => {};
    const traer = contestar(varias(1));
    traer.mockImplementationOnce(() => new Promise((r) => (soltar = r)));
    await montar();
    fireEvent.change(screen.getByLabelText("Curso"), { target: { value: "5" } });
    await esperar();
    await act(async () => soltar({ sessions: varias(3), total: 3, truncated: false }));
    expect(resultado()).toHaveTextContent("1 de 1 sesión");
  });

  it("una fila abre el detalle de siempre, y Atrás devuelve las páginas, los controles y el foco", async () => {
    contestar(varias(70));
    await montar("/panel/historial?desde=2026-11-01&q=al&curso=5");
    fireEvent.click(screen.getByRole("button", { name: "Ver más sesiones" }));
    await esperar();
    fireEvent.click(screen.getByRole("button", { name: /^Ver la sesión de Alumno 60,/ }));
    expect(lugar()).toBe("/panel?curso=5&examen=3&sesion=60");
    expect(JSON.parse(screen.getByTestId("estado").textContent!)).toEqual({
      volverAlHistorial: "/panel/historial?desde=2026-11-01&q=al&curso=5",
      lugar: { paginas: 2, sesion: 60, y: 0 },
    });
    fireEvent.click(screen.getByText("Atrás"));
    await esperar();
    expect(lugar()).toBe("/panel/historial?desde=2026-11-01&q=al&curso=5");
    expect(resultado()).toHaveTextContent("70 de 70 sesiones");
    expect(document.activeElement).toHaveAttribute("data-sesion", "60");
  });

  it("entrando desde un curso no hay selector, no manda el curso y las migas vuelven a ese curso", async () => {
    const traer = contestar(varias(1));
    await montar("/panel/historial?curso=5", INGRESO);
    expect(screen.queryByLabelText("Curso")).not.toBeInTheDocument();
    expect(traer).toHaveBeenCalledWith({ desde: "2026-09-14", hasta: "2026-12-13" }, 50, 0, expect.anything());
    fireEvent.click(screen.getByRole("button", { name: /^Ver la sesión/ }));
    expect(lugar()).toBe("/panel?examen=3&sesion=1");
    fireEvent.click(screen.getByText("Atrás"));
    await esperar();
    const migas = screen.getByRole("navigation", { name: "Dónde estás" });
    fireEvent.click(within(migas).getByRole("button", { name: "Sistemas de Información II" }));
    expect(lugar()).toBe("/panel");
  });

  it("exporta lo que dicen los controles, no solo lo que se ve (HU08)", async () => {
    contestar(varias(73));
    const pedir = vi.spyOn(servicio, "exportarHistorial").mockRejectedValue(new servicio.SesionVencida());
    await montar("/panel/historial?desde=2026-11-01&hasta=2026-11-30&q=ana&curso=5");
    fireEvent.click(screen.getByRole("button", { name: "Exportar 73 sesiones" }));
    const dialogo = screen.getByRole("dialog");
    expect(dialogo).not.toHaveTextContent("más recientes");
    fireEvent.click(within(dialogo).getByRole("button", { name: "Descargar" }));
    await esperar();
    expect(pedir).toHaveBeenCalledWith({ desde: "2026-11-01", hasta: "2026-11-30", q: "ana", curso: 5 }, "csv", expect.any(AbortSignal));
    // Con el ingreso vencido, la pantalla manda a entrar de nuevo.
    expect(screen.queryByRole("button", { name: /^Exportar/ })).not.toBeInTheDocument();
  });

  it("si el rango llegó al tope, el diálogo de exportar lo dice al abrirse", async () => {
    contestar(varias(3), { truncated: true });
    await montar();
    fireEvent.click(screen.getByRole("button", { name: "Exportar 3 sesiones" }));
    expect(screen.getByRole("dialog")).toHaveTextContent(TEXTO_TOPE_EXPORTADO);
  });

  it("sin resultados, o mientras llegan otros, no se puede exportar", async () => {
    contestar([]);
    await montar();
    expect(screen.getByRole("button", { name: "Exportar" })).toBeDisabled();
    contestar(varias(2));
    fireEvent.change(screen.getByLabelText("Curso"), { target: { value: "5" } });
    expect(screen.getByRole("button", { name: /^Exportar/ })).toBeDisabled();
    await esperar();
    expect(screen.getByRole("button", { name: "Exportar 2 sesiones" })).toBeEnabled();
  });

  it("la barra marca el historial como la página actual", async () => {
    contestar([]);
    await montar();
    expect(screen.getByRole("link", { name: "Historial" })).toHaveAttribute("aria-current", "page");
  });
});
