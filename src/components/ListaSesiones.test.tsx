import { fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { conAnalisis, sesionNumerada } from "../test/fabricas";
import { ListaSesiones } from "./ListaSesiones";

const sesion = (id: number, started_at: string) =>
  sesionNumerada({ id, moodle_attempt_id: 7000 + id, moodle_user_id: 40 + id, student_name: `Alumno ${id}`, started_at });

const verEventos = () => undefined;

/** El recuento que acompaña al título de la lista. */
const recuento = (titulo: string) => within(screen.getByRole("heading", { name: titulo }).parentElement!);

describe("ListaSesiones", () => {
  it("cuando la lista está cortada, el recuento dice cuántas hay en total", () => {
    render(
      <ListaSesiones titulo="En curso" sesiones={[sesion(1, new Date().toISOString())]} total={80} onVerEventos={verEventos} />,
    );
    expect(recuento("En curso").getByText("1 de 80")).toBeInTheDocument();
  });

  it("la cuenta de la cabecera escribe los miles con punto, como «N de M sesiones» (H12)", () => {
    render(
      <ListaSesiones titulo="En curso" sesiones={[sesion(1, new Date().toISOString())]} total={1200} onVerEventos={verEventos} />,
    );
    expect(recuento("En curso").getByText("1 de 1.200")).toBeInTheDocument();
  });

  it("con la lista completa muestra solo el número", () => {
    render(
      <ListaSesiones titulo="En curso" sesiones={[sesion(1, new Date().toISOString())]} total={1} onVerEventos={verEventos} />,
    );
    expect(recuento("En curso").getByText("1")).toBeInTheDocument();
  });

  it("un intento sin entregar no muestra una duración que el panel no conoce", () => {
    const abandonada = {
      ...sesion(3, new Date().toISOString()),
      status: "abandoned" as const,
      closed_at: new Date().toISOString(),
    };
    render(<ListaSesiones titulo="Finalizadas" sesiones={[abandonada]} cerradas onVerEventos={verEventos} />);
    // Por texto y no por getByLabelText: ese busca el atributo en el DOM, así
    // que daba verde incluso cuando la etiqueta colgaba de un elemento que no
    // admite nombre de autor y ningún lector de pantalla la anunciaba.
    expect(screen.getByText("duración desconocida")).toBeInTheDocument();
    expect(screen.getByText("sin entregar")).toBeInTheDocument();
  });

  it("si el intento no empezó hoy, el comienzo lleva la fecha", () => {
    const ayer = new Date(Date.now() - 24 * 3600 * 1000);
    render(<ListaSesiones titulo="Finalizadas" sesiones={[sesion(2, ayer.toISOString())]} cerradas onVerEventos={verEventos} />);
    const fecha = ayer.toLocaleDateString("es-AR", { day: "2-digit", month: "2-digit", timeZone: "America/Argentina/Buenos_Aires" });
    expect(screen.getByText((texto) => texto.startsWith(`${fecha} `))).toBeInTheDocument();
  });

  it("«hoy» es el día de Argentina, aunque el navegador esté en otra zona", () => {
    vi.stubEnv("TZ", "UTC");
    vi.useFakeTimers({ now: new Date("2026-12-14T00:30:00Z"), toFake: ["Date"] });
    const { container } = render(<ListaSesiones titulo="En curso" sesiones={[sesion(1, "2026-12-13T23:30:00Z")]} onVerEventos={verEventos} />);
    vi.useRealTimers();
    vi.unstubAllEnvs();
    expect(container.querySelector("tbody .tabla__hora")).toHaveTextContent(/20:30$/);
    expect(container.querySelector("tbody .tabla__hora")).not.toHaveTextContent("13/12");
  });

  it("la columna «Análisis» dice el nivel en el árbol de accesibilidad, con el medidor oculto", () => {
    const conAlerta = sesionNumerada({
      id: 1, student_name: "Ana", ...conAnalisis("high", ["event"]),
    });
    const sinAlerta = sesionNumerada({
      id: 2, student_name: "Bruno", ...conAnalisis(null, []),
    });
    const { container } = render(<ListaSesiones titulo="En curso" sesiones={[conAlerta, sinAlerta]} onVerEventos={verEventos} />);

    expect(screen.getByRole("columnheader", { name: "Análisis" })).toBeInTheDocument();
    const [, filaAna, filaBruno] = screen.getAllByRole("row");
    expect(within(filaAna).getByRole("cell", { name: /Riesgo alto/ })).toBeInTheDocument();
    expect(container.querySelector(".medidor")).toHaveAttribute("aria-hidden", "true");
    expect(filaBruno.querySelector("[data-nivel]")).toBeNull();
    expect(within(filaBruno).getByText("Sin alertas")).toBeInTheDocument();
  });

  it("un origen de alerta que el panel no conoce no deja la página en blanco: dice «1 alerta», sin «:»", () => {
    const rara = sesionNumerada({
      id: 1, student_name: "Ana", ...conAnalisis("medium", ["event"]),
      alert_origins: ["teleport"] as unknown as Array<"model" | "event">,
    });
    render(<ListaSesiones titulo="En curso" sesiones={[rara]} onVerEventos={verEventos} />);
    const [, fila] = screen.getAllByRole("row");
    expect(within(fila).getByText("1 alerta")).toBeInTheDocument();
    expect(fila.textContent).not.toMatch(/alerta:/);
  });

  it("el caption para lectores dice que hay una fila por intento", () => {
    const { container } = render(
      <ListaSesiones titulo="Finalizadas" sesiones={[sesion(1, new Date().toISOString())]} cerradas onVerEventos={verEventos} />,
    );
    const caption = container.querySelector("caption")!;
    expect(caption).toHaveTextContent("una fila por intento");
    expect(caption).not.toHaveTextContent("una fila por alumno");
  });

  it("el botón «Ver» suma las marcas visibles de la fila, en el orden en que se ven, y nada del análisis", () => {
    const abandonada = sesionNumerada({
      id: 1, student_name: "Ana Gómez", status: "abandoned", closed_at: new Date().toISOString(),
      intento: 12, intentos: 12, ...conAnalisis("high", ["event"]),
    });
    const parcial = sesionNumerada({
      id: 2, student_name: "Bruno Pérez", status: "closed", closed_at: new Date().toISOString(),
      capture: { state: "partial", dropped_events: 16, last_event_at: new Date().toISOString() },
    });
    const sola = sesionNumerada({ id: 3, student_name: "Carla Díaz" });
    render(<ListaSesiones titulo="Finalizadas" sesiones={[abandonada, parcial, sola]} cerradas onVerEventos={verEventos} />);

    expect(screen.getByRole("button", { name: "Ver la sesión de Ana Gómez, intento 12 de 12, sin entregar" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Ver la sesión de Bruno Pérez, captura incompleta" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Ver la sesión de Carla Díaz" })).toBeInTheDocument();
    // El prefijo de siempre sigue sirviendo para encontrarlos.
    expect(screen.getAllByRole("button", { name: /^Ver la sesión de/ })).toHaveLength(3);
  });

  it("la marca de captura de la lista no lleva title: el texto completo está en el detalle", () => {
    const parcial = sesionNumerada({
      id: 2, student_name: "Bruno Pérez", capture: { state: "partial", dropped_events: 16 },
    });
    const { container } = render(<ListaSesiones titulo="En curso" sesiones={[parcial]} onVerEventos={verEventos} />);
    const marca = container.querySelector(".alumno__captura")!;
    expect(marca).toHaveTextContent("Captura incompleta");
    expect(marca).not.toHaveAttribute("title");
  });
});

/** D-DEL-2: toda la fila abre la sesión con el mouse, y «Ver» sigue siendo el único control. */
describe("ListaSesiones, la fila abre la sesión", () => {
  afterEach(() => {
    window.getSelection()?.removeAllRanges();
    vi.restoreAllMocks();
  });

  const dos = () => [
    sesionNumerada({ id: 1, student_name: "Ana Gómez" }),
    sesionNumerada({ id: 2, student_name: "Bruno Pérez" }),
  ];

  it("la columna del comienzo se llama «Empezó», como en la ficha y en el diseño angosto (D-DEL-7)", () => {
    render(<ListaSesiones titulo="En curso" sesiones={dos()} onVerEventos={verEventos} />);
    expect(screen.getByRole("columnheader", { name: "Empezó" })).toBeInTheDocument();
    expect(screen.queryByRole("columnheader", { name: "Comenzó" })).toBeNull();
  });

  it("la columna del botón se llama «Detalle», y ya no «Eventos»", () => {
    render(<ListaSesiones titulo="En curso" sesiones={dos()} onVerEventos={verEventos} />);
    expect(screen.getByRole("columnheader", { name: "Detalle" })).toBeInTheDocument();
    expect(screen.queryByRole("columnheader", { name: "Eventos" })).toBeNull();
  });

  it("un clic en cualquier celda de la fila abre esa sesión, una sola vez", () => {
    const abrir = vi.fn();
    render(<ListaSesiones titulo="En curso" sesiones={dos()} onVerEventos={abrir} />);
    const [, , filaBruno] = screen.getAllByRole("row");
    fireEvent.click(within(filaBruno).getByText("Bruno Pérez"));
    expect(abrir).toHaveBeenCalledTimes(1);
    expect(abrir.mock.calls[0][0]).toMatchObject({ id: 2 });
    fireEvent.click(within(filaBruno).getAllByRole("cell")[2]);
    expect(abrir).toHaveBeenCalledTimes(2);
  });

  it("el clic en «Ver» abre la sesión una sola vez: la fila no la abre de nuevo", () => {
    const abrir = vi.fn();
    render(<ListaSesiones titulo="En curso" sesiones={dos()} onVerEventos={abrir} />);
    fireEvent.click(screen.getByRole("button", { name: "Ver la sesión de Ana Gómez" }));
    expect(abrir).toHaveBeenCalledTimes(1);
    expect(abrir.mock.calls[0][0]).toMatchObject({ id: 1 });
  });

  it("con texto seleccionado, el clic en la fila no abre nada: el docente puede copiar el nombre", () => {
    const abrir = vi.fn();
    render(<ListaSesiones titulo="En curso" sesiones={dos()} onVerEventos={abrir} />);
    const nombre = screen.getByText("Ana Gómez");
    const rango = document.createRange();
    rango.selectNodeContents(nombre);
    window.getSelection()!.removeAllRanges();
    window.getSelection()!.addRange(rango);
    fireEvent.click(nombre);
    expect(abrir).not.toHaveBeenCalled();
  });

  it("la fila no suma un control: sin tabindex, role ni teclado, y «Ver» es el único botón con su nombre de siempre", () => {
    const abrir = vi.fn();
    render(<ListaSesiones titulo="En curso" sesiones={dos()} onVerEventos={abrir} />);
    const [, filaAna] = screen.getAllByRole("row");
    expect(filaAna.tagName).toBe("TR");
    expect(filaAna).not.toHaveAttribute("tabindex");
    expect(filaAna).not.toHaveAttribute("role");
    fireEvent.keyDown(filaAna, { key: "Enter" });
    expect(abrir).not.toHaveBeenCalled();
    expect(within(filaAna).getAllByRole("button")).toHaveLength(1);
    expect(within(filaAna).getByRole("button", { name: "Ver la sesión de Ana Gómez" })).toHaveTextContent("Ver");
  });
});
