import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import * as descarga from "../descarga";
import { DemasiadosPedidos, SesionVencida, type Descarga, type Formato } from "../services/sesionesService";
import { expectLenguajeLlano } from "../test/lenguaje";
import { BotonExportar } from "./BotonExportar";
import { TEXTO_FALLO, TEXTO_PREPARANDO } from "./textosDeExportar";

const ARCHIVO: Descarga = { nombre: "samce_parcial_2026-12-13.csv", contenido: new Blob(["x"]), recortada: false };

/** Un pedido que se contesta a mano. */
function pedidoAMano() {
  let contestar!: (d: Descarga) => void;
  let fallar!: (e: unknown) => void;
  const pedir = vi.fn<(formato: Formato, senal: AbortSignal) => Promise<Descarga>>(() => new Promise((si, no) => { contestar = si; fallar = no; }));
  return { pedir, contestar: () => act(async () => contestar(ARCHIVO)), fallar: (e: unknown) => act(async () => fallar(e)) };
}

function montar(props: Partial<Parameters<typeof BotonExportar>[0]> = {}) {
  const onVencida = vi.fn();
  render(<BotonExportar titulo="Exportar 23 sesiones" pedir={vi.fn()} onVencida={onVencida} {...props} />);
  return { onVencida };
}

const abrir = () => fireEvent.click(screen.getByRole("button", { name: /^Exportar/ }));
const dialogo = () => screen.getByRole("dialog");
const apretar = (name: string) => fireEvent.click(within(dialogo()).getByRole("button", { name }));

describe("El botón y el diálogo de exportar (HU08)", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    vi.spyOn(descarga, "descargar").mockImplementation(() => {});
  });

  it("el botón dice qué exporta, y el diálogo lleva el mismo título", () => {
    montar();
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Exportar 23 sesiones" })).toHaveAttribute("aria-haspopup", "dialog");
    abrir();
    expect(dialogo()).toHaveAccessibleName("Exportar 23 sesiones");
  });

  it("deshabilitado no abre nada", () => {
    montar({ titulo: "Exportar", deshabilitado: true });
    expect(screen.getByRole("button", { name: "Exportar" })).toBeDisabled();
  });

  it("la única elección es el formato, con CSV marcado y el foco ahí", () => {
    montar();
    abrir();
    const grupo = within(dialogo()).getByRole("group", { name: "¿En qué formato?" });
    const opciones = within(grupo).getAllByRole("radio");
    expect(opciones.map((o) => (o as HTMLInputElement).labels![0].textContent)).toEqual([
      "Archivo CSV, para abrir en una planilla, como Excel",
      "Documento PDF, para imprimir o adjuntar a un acta",
    ]);
    expect(opciones[0]).toBeChecked();
    expect(opciones[0]).toHaveFocus();
    expect(within(dialogo()).queryByRole("checkbox")).not.toBeInTheDocument();
  });

  it("dice qué lleva el archivo, sin nombrar el índice", () => {
    montar({ aviso: "El rango tiene más de 1000 sesiones." });
    abrir();
    expect(dialogo()).toHaveTextContent("Una fila por sesión, con el nombre y apellido del alumno tal como figura en el campus");
    // Al alumno sin nombre el panel lo muestra como «Alumno 41» y el archivo dice «Sin nombre registrado» (AU67):
    // la línea no puede prometer el nombre «como se ve en el panel».
    expect(dialogo()).not.toHaveTextContent(/como se ven? en el panel/);
    expect(dialogo()).toHaveTextContent("El rango tiene más de 1000 sesiones.");
    expect(dialogo()).not.toHaveTextContent(/índice/i);
    expectLenguajeLlano(dialogo());
  });

  it("de una sola sesión, el PDF es una ficha", () => {
    montar({ titulo: "Exportar esta sesión", unaSola: true });
    abrir();
    expect(dialogo()).toHaveTextContent("Los datos de la sesión en una fila");
    fireEvent.click(within(dialogo()).getByRole("radio", { name: /PDF/ }));
    expect(dialogo()).toHaveTextContent("La ficha de la sesión, con el nombre y apellido del alumno tal como figura en el campus");
    expect(dialogo()).not.toHaveTextContent(/como se ven? en el panel/);
  });

  it("descarga en el formato elegido, avisa mientras lo prepara, se cierra y devuelve el foco", async () => {
    const { pedir, contestar } = pedidoAMano();
    montar({ pedir });
    abrir();
    fireEvent.click(within(dialogo()).getByRole("radio", { name: /PDF/ }));
    apretar("Descargar");
    expect(within(dialogo()).getByRole("status")).toHaveTextContent(TEXTO_PREPARANDO);
    apretar("Descargar"); // dos clics no piden dos archivos
    expect(pedir).toHaveBeenCalledTimes(1);
    expect(pedir.mock.calls[0][0]).toBe("pdf");
    await contestar();
    expect(descarga.descargar).toHaveBeenCalledWith(ARCHIVO);
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Exportar 23 sesiones" })).toHaveFocus();
    // La próxima vez vuelve a CSV.
    abrir();
    expect(within(dialogo()).getByRole("radio", { name: /CSV/ })).toBeChecked();
  });

  it("si falla lo dice, y «Reintentar» vuelve a pedir", async () => {
    const { pedir, fallar, contestar } = pedidoAMano();
    montar({ pedir });
    abrir();
    apretar("Descargar");
    await fallar(new Error("500"));
    expect(within(dialogo()).getByRole("alert")).toHaveTextContent(TEXTO_FALLO);
    apretar("Reintentar");
    expect(within(dialogo()).queryByRole("alert")).not.toBeInTheDocument();
    await contestar();
    expect(pedir).toHaveBeenCalledTimes(2);
    expect(descarga.descargar).toHaveBeenCalledTimes(1);
  });

  it("si se pasó del límite de pedidos dice que hay que esperar, y después vuelve al aviso de siempre", async () => {
    const { pedir, fallar } = pedidoAMano();
    montar({ pedir });
    abrir();
    apretar("Descargar");
    await fallar(new DemasiadosPedidos(null));
    expect(within(dialogo()).getByRole("alert")).toHaveTextContent("Hiciste muchos pedidos seguidos. Esperá unos segundos y probá de nuevo.");
    expectLenguajeLlano(dialogo());
    apretar("Reintentar");
    await fallar(new Error("500"));
    expect(within(dialogo()).getByRole("alert")).toHaveTextContent(TEXTO_FALLO);
  });

  it("cancelar corta el pedido y no descarga nada aunque llegue", async () => {
    const { pedir, contestar } = pedidoAMano();
    montar({ pedir });
    abrir();
    apretar("Descargar");
    apretar("Cancelar");
    expect(pedir.mock.calls[0][1].aborted).toBe(true);
    await contestar();
    expect(descarga.descargar).not.toHaveBeenCalled();
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("con el ingreso vencido avisa a la pantalla, sin ofrecer reintentar", async () => {
    const { pedir, fallar } = pedidoAMano();
    const { onVencida } = montar({ pedir });
    abrir();
    apretar("Descargar");
    await fallar(new SesionVencida());
    expect(onVencida).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });
});
