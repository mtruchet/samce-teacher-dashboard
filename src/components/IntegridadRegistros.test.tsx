import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import * as relevo from "../services/relevo";
import * as servicio from "../services/sesionesService";
import { QUIEN_PREGUNTA } from "../integridad";
import { esperar, sesionNumerada, verificacion } from "../test/fabricas";
import { expectLenguajeLlano } from "../test/lenguaje";
import { recordarVerificacion } from "../verificacionPropia";
import { IntegridadRegistros } from "./IntegridadRegistros";
import { CADENCIA_DEL_SELLO_MS, useIntegridad } from "./useIntegridad";

const PUBLICADA = { verified_at: "2026-12-14T13:05:00.000Z", published_at: "2026-12-13T22:59:43.000Z" };
const SESION = sesionNumerada({ status: "closed", closed_at: "2026-12-13T22:00:00Z" });

function Apartado({ sesion = SESION, onVencida = () => {} }) {
  return <IntegridadRegistros sesionId={sesion.id} estado={useIntegridad(sesion, onVencida)} />;
}

async function montar(guardada: Partial<servicio.Verificacion> = {}, props = {}) {
  const traer = vi.spyOn(servicio, "traerVerificacion").mockResolvedValue(verificacion(guardada));
  const r = render(<Apartado {...props} />);
  await esperar();
  return { ...r, traer };
}

const boton = () => screen.queryByRole("button", { name: /^(Verificar|Verificando…|Reintentar)$/ });
const anuncio = () => screen.getByRole("status", { name: "Resultado de la verificación" }).textContent;

describe("Integridad de los registros (HU09)", () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it("sellada y sin verificar ofrece el botón, sin ninguna fecha", async () => {
    const { container, traer } = await montar({ sealed_after_close: true });
    expect(traer).toHaveBeenCalledWith(3, 7, expect.any(AbortSignal));
    expect(screen.getByRole("region", { name: "Integridad de los registros" })).toBeInTheDocument();
    expect(boton()).toHaveTextContent("Verificar");
    expect(container.textContent).not.toMatch(/Verificado el|Huella sellada|\d{1,2}\/\d{1,2}\/\d{4}/);
    expect(anuncio()).toBe("");
  });

  it.each([
    ["intact", "Íntegro"], ["altered", "Alterado"], ["unavailable", "No se pudo consultar la red"],
    ["pending", "Sellado en curso"], ["not_sealed_yet", "Todavía sin sellar"], ["", "Registros sellados"],
  ] as const)("con %s dice «%s», en palabras llanas y sin el índice", async (result, frase) => {
    const { container } = await montar({ result, reason: "recibo_no_coincide", ...PUBLICADA });
    expect(screen.getByText(frase)).toBeInTheDocument();
    expectLenguajeLlano(container);
    expect(container.textContent).not.toMatch(/índice|recibo_no_coincide/i);
  });

  it.each(["pending", "not_sealed_yet"] as const)("con %s no hay nada para verificar ni para descargar", async (result) => {
    await montar({ result, receipt: null });
    expect(boton()).toBeNull();
    expect(screen.queryByText("Descargar el comprobante")).toBeNull();
    expect(screen.queryByRole("link")).toBeNull();
  });

  it("verificar muestra la espera, no se pide dos veces y anuncia el resultado", async () => {
    await montar();
    let contestar: (v: servicio.Verificacion) => void = () => {};
    const pedir = vi.spyOn(servicio, "verificar").mockReturnValue(new Promise((r) => (contestar = r)));
    boton()!.focus();
    fireEvent.click(boton()!);
    expect(boton()).toHaveTextContent("Verificando…");
    expect(boton()).toHaveAttribute("aria-disabled", "true");
    expect(boton()).toHaveFocus();
    fireEvent.click(boton()!);
    expect(pedir).toHaveBeenCalledTimes(1);
    expect(anuncio()).toBe("");

    await act(async () => contestar(verificacion({ result: "intact", ...PUBLICADA, block_number: 7 })));
    expect(screen.getByText("Íntegro")).toBeInTheDocument();
    expect(anuncio()).toBe("Íntegro. Los registros de esta sesión son los mismos que se sellaron.");
    expect(boton()).toHaveTextContent("Verificar");
    expect(boton()).toHaveFocus();
  });

  it("si el pedido no llega lo dice, y se puede volver a pedir", async () => {
    await montar({ result: "intact", ...PUBLICADA });
    vi.spyOn(servicio, "verificar").mockRejectedValueOnce(new Error("sin red")).mockResolvedValue(verificacion({ result: "unavailable" }));
    fireEvent.click(boton()!);
    await esperar();
    expect(anuncio()).toBe("No se pudo pedir la verificación. Probá de nuevo.");
    // Lo anterior sigue a la vista: es la última verificación que hubo.
    expect(screen.getByText("Íntegro")).toBeInTheDocument();
    fireEvent.click(boton()!);
    await esperar();
    expect(boton()).toHaveTextContent("Reintentar");
    expect(anuncio()).toMatch(/^No se pudo consultar la red\./);
  });

  it("si se pasó del límite de pedidos dice que hay que esperar, no solo que pruebe de nuevo", async () => {
    const { container } = await montar({ result: "intact", ...PUBLICADA });
    vi.spyOn(servicio, "verificar").mockRejectedValue(new servicio.DemasiadosPedidos(3));
    fireEvent.click(boton()!);
    await esperar();
    const texto = "Hiciste muchos pedidos seguidos. Esperá 3 segundos y probá de nuevo.";
    expect(anuncio()).toBe(texto);
    expect(container.querySelector(".analisis__aviso")).toHaveTextContent(texto);
    expect(screen.getByText("Íntegro")).toBeInTheDocument();
    expectLenguajeLlano(container);
  });

  it.each(["relevo", "directo"] as const)("con la conexión «%s», una caída de la red no tapa un «Alterado» del mismo sello, y lo dice", async (modo) => {
    vi.spyOn(relevo, "modoDeLaRed").mockReturnValue(modo);
    const { container } = await montar({ result: "altered", reason: "registros_cambiados", verified_at: PUBLICADA.verified_at, published_at: PUBLICADA.published_at });
    const pedir = vi.spyOn(servicio, "verificar").mockResolvedValue(verificacion({ result: "unavailable", verified_at: "2026-12-16T10:00:00.000Z" }));
    fireEvent.click(boton()!);
    await esperar();
    const texto = "En este intento no se pudo consultar la red. Se sigue mostrando «Alterado», de una verificación anterior. Probá más tarde.";
    expect(screen.getByText("Alterado")).toBeInTheDocument();
    expect(container.querySelector(".analisis__aviso")).toHaveTextContent(texto);
    expect(anuncio()).toBe(texto);
    expect(boton()).toHaveTextContent("Reintentar");
    expectLenguajeLlano(container);

    // Lo que la red sí contesta reemplaza.
    pedir.mockResolvedValue(verificacion({ result: "intact", ...PUBLICADA }));
    fireEvent.click(boton()!);
    await esperar();
    expect(screen.getByText("Íntegro")).toBeInTheDocument();
    expect(container.querySelector(".analisis__aviso")).toBeNull();
    expect(boton()).toHaveTextContent("Verificar");
  });

  it("si la red no contesta por otro sello, el «Alterado» anterior no se sostiene", async () => {
    await montar({ result: "altered", reason: "registros_cambiados", ...PUBLICADA });
    vi.spyOn(servicio, "verificar").mockResolvedValue(verificacion({ result: "unavailable", digest: "otra" }));
    fireEvent.click(boton()!);
    await esperar();
    expect(screen.getByText("No se pudo consultar la red")).toBeInTheDocument();
  });

  it("«Alterado» no usa nada de los niveles de riesgo", async () => {
    const { container } = await montar({ result: "altered", reason: "registros_cambiados", ...PUBLICADA });
    expect(container.querySelector(".integridad__alterado")).not.toBeNull();
    expect(container.querySelector("[data-nivel], .marca-nivel, .rotulo-nivel, .medidor")).toBeNull();
    expect(container.textContent).not.toMatch(/riesgo/i);
  });

  it("deja comprobarlo por fuera: la huella, el comprobante y la página de la red", async () => {
    await montar({ result: "intact", ...PUBLICADA });
    const enlace = screen.getByRole("link", { name: /Comprobarlo en bfa\.ar/ });
    expect(enlace).toHaveAttribute("href", "https://bfa.ar/sello");
    expect(enlace).toHaveAttribute("target", "_blank");
    expect(enlace.getAttribute("rel")).toContain("noopener");
    expect(screen.getByText(/lo entrega quien hace la auditoría/)).toBeInTheDocument();
    expect(screen.getByText(verificacion().digest!).closest("details")).not.toHaveAttribute("open");
    expect(screen.getByText(/No prueba que lo registrado sea cierto/)).toBeInTheDocument();

    let contenido: Blob | undefined;
    URL.createObjectURL = vi.fn((b: Blob) => { contenido = b; return "blob:x"; }) as never;
    URL.revokeObjectURL = vi.fn();
    let nombre = "";
    let enElDocumento = false;
    vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(function (this: HTMLAnchorElement) {
      nombre = this.download;
      enElDocumento = this.isConnected;
    });
    fireEvent.click(screen.getByRole("button", { name: "Descargar el comprobante" }));
    expect(nombre).toBe("sesion-7.rd");
    // Como la exportación: el enlace está en el documento al hacer clic, y la dirección se libera recién después,
    // porque algunos navegadores la leen pasado el clic.
    expect(enElDocumento).toBe(true);
    expect(URL.revokeObjectURL).not.toHaveBeenCalled();
    await act(async () => vi.advanceTimersByTimeAsync(0));
    expect(URL.revokeObjectURL).toHaveBeenCalledWith("blob:x");
    vi.useRealTimers();
    const texto = await new Promise((listo) => {
      const lector = new FileReader();
      lector.onload = () => listo(lector.result);
      lector.readAsText(contenido!);
    });
    expect(texto).toBe(verificacion().receipt);
  });

  it("mientras no está sellada vuelve a mirar cada minuto, y después no", async () => {
    const { traer } = await montar({ result: "not_sealed_yet", seal_expected_from: "2026-12-13T22:15:00Z" });
    traer.mockResolvedValueOnce(verificacion({ result: "pending" })).mockResolvedValue(verificacion());
    await esperar(CADENCIA_DEL_SELLO_MS);
    expect(screen.getByText("Sellado en curso")).toBeInTheDocument();
    await esperar(CADENCIA_DEL_SELLO_MS);
    expect(boton()).toBeInTheDocument();
    await esperar(5 * CADENCIA_DEL_SELLO_MS);
    expect(traer).toHaveBeenCalledTimes(3);
  });

  it("si terminó y el backend no dice desde cuándo se sella, no insiste; con la sesión en curso, sí", async () => {
    const sinSello = { result: "not_sealed_yet", seal_expected_from: null } as const;
    const { traer, unmount } = await montar(sinSello);
    await esperar(3 * CADENCIA_DEL_SELLO_MS);
    expect(traer).toHaveBeenCalledTimes(1);
    unmount();
    await montar(sinSello, { sesion: sesionNumerada() });
    await esperar(CADENCIA_DEL_SELLO_MS);
    expect(traer).toHaveBeenCalledTimes(3);
  });

  it("mientras la respuesta no llega dice que está cargando, no que falló", async () => {
    let contestar: (v: servicio.Verificacion) => void = () => {};
    vi.spyOn(servicio, "traerVerificacion").mockReturnValue(new Promise((r) => (contestar = r)));
    const { container } = render(<Apartado />);
    await esperar(10_000);
    expect(screen.getByText("Cargando el estado del sello…")).toBeInTheDocument();
    expect(container).not.toHaveTextContent("No se pudo traer");
    await act(async () => contestar(verificacion()));
    expect(container).not.toHaveTextContent("Cargando");
    expect(boton()).toBeInTheDocument();
  });

  it("si no se pudo traer lo dice, y con el ingreso vencido avisa", async () => {
    vi.spyOn(servicio, "traerVerificacion").mockRejectedValueOnce(new Error("500")).mockResolvedValue(verificacion());
    render(<Apartado />);
    await esperar();
    expect(screen.getByText("No se pudo traer el estado del sello de esta sesión.")).toBeInTheDocument();
    await esperar(CADENCIA_DEL_SELLO_MS);
    expect(boton()).toBeInTheDocument();

    const onVencida = vi.fn();
    vi.spyOn(servicio, "verificar").mockRejectedValue(new servicio.SesionVencida());
    render(<Apartado onVencida={onVencida} />);
    await esperar();
    fireEvent.click(screen.getAllByRole("button", { name: "Verificar" })[1]);
    await esperar();
    expect(onVencida).toHaveBeenCalledTimes(1);
  });
});

describe("quién le pregunta a la red", () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });
  it.each([["relevo", true], ["directo", false], ["desconocido", false]] as const)("con la conexión «%s», avisa que la consulta la hizo este navegador: %s", async (modo, avisa) => {
    vi.spyOn(relevo, "modoDeLaRed").mockReturnValue(modo);
    await montar();
    expect(screen.queryAllByText(QUIEN_PREGUNTA)).toHaveLength(avisa ? 1 : 0);
  });

  it("actualiza el aviso reactivamente cuando el modo pasa de desconocido a relevo", async () => {
    let modoActual: relevo.ModoDeLaRed = "desconocido";
    const oyentes = new Set<() => void>();
    vi.spyOn(relevo, "modoDeLaRed").mockImplementation(() => modoActual);
    vi.spyOn(relevo, "suscribirModoDeLaRed").mockImplementation((fn) => {
      oyentes.add(fn);
      return () => { oyentes.delete(fn); };
    });

    await montar();
    expect(screen.queryByText(QUIEN_PREGUNTA)).toBeNull();

    await act(async () => {
      modoActual = "relevo";
      for (const fn of oyentes) fn();
    });
    expect(screen.getByText(QUIEN_PREGUNTA)).toBeInTheDocument();
  });

  it("con la conexión «desconocido» también avisa si muestra una verificación propia recordada", async () => {
    sessionStorage.setItem("samce_session", JSON.stringify({
      token: "t", username: "docente.demo", displayName: "Docente de Prueba", role: "docente", courseId: 2, courseName: "Sistemas de Información II",
    }));
    try {
      recordarVerificacion(3, 7, verificacion({ result: "intact", verified_at: "2026-12-15T22:52:00.000Z", published_at: "2026-12-15T21:10:00.000Z" }));
      vi.spyOn(relevo, "modoDeLaRed").mockReturnValue("desconocido");
      await montar();
      expect(screen.getByText(/^Lo verificaste vos el /)).toBeInTheDocument();
      expect(screen.getByText(QUIEN_PREGUNTA)).toBeInTheDocument();
    } finally {
      sessionStorage.clear();
      localStorage.clear();
    }
  });
});

describe("la última verificación de este docente, con el relevo (HU09, criterio 9, AU81)", () => {
  const VERIFICADA = { result: "intact" as const, verified_at: "2026-12-15T22:52:00.000Z", published_at: "2026-12-15T21:10:00.000Z" };
  const ingresarComo = (username: string) =>
    sessionStorage.setItem("samce_session", JSON.stringify({
      token: "t", username, displayName: "Docente de Prueba", role: "docente", courseId: 2, courseName: "Sistemas de Información II",
    }));

  beforeEach(() => {
    vi.useFakeTimers();
    ingresarComo("docente.demo");
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
    sessionStorage.clear();
  });

  /** Verifica, sale del detalle y vuelve: el backend da la sesión sellada como nunca verificada. */
  async function verificarYVolver() {
    const { unmount } = await montar();
    vi.spyOn(servicio, "verificar").mockResolvedValue(verificacion(VERIFICADA));
    fireEvent.click(boton()!);
    await esperar();
    unmount();
    return montar();
  }

  it("al volver a abrir el detalle muestra la que hizo él, y aclara que es suya", async () => {
    vi.spyOn(relevo, "modoDeLaRed").mockReturnValue("relevo");
    const { container } = await verificarYVolver();
    expect(screen.getByText("Íntegro")).toBeInTheDocument();
    expect(screen.getByText(/^Lo verificaste vos el .+, desde este navegador\.$/)).toBeInTheDocument();
    expect(screen.getByText(/^Huella sellada el /)).toBeInTheDocument();
    expect(boton()).toHaveTextContent("Verificar");
    expectLenguajeLlano(container);
  });

  it("recién verificada también dice que es suya", async () => {
    vi.spyOn(relevo, "modoDeLaRed").mockReturnValue("relevo");
    await montar();
    vi.spyOn(servicio, "verificar").mockResolvedValue(verificacion(VERIFICADA));
    fireEvent.click(boton()!);
    await esperar();
    expect(screen.getByText(/^Lo verificaste vos el /)).toBeInTheDocument();
  });

  it("una caída de la red después de un «Alterado» no lo borra de lo recordado", async () => {
    vi.spyOn(relevo, "modoDeLaRed").mockReturnValue("relevo");
    await montar();
    const pedir = vi.spyOn(servicio, "verificar").mockResolvedValue(verificacion({ ...VERIFICADA, result: "altered" }));
    fireEvent.click(boton()!);
    await esperar();
    pedir.mockResolvedValue(verificacion({ result: "unavailable", verified_at: "2026-12-16T10:00:00.000Z" }));
    fireEvent.click(boton()!);
    await esperar();
    cleanup();
    await montar();
    expect(screen.getByText("Alterado")).toBeInTheDocument();
  });

  it("si otra pestaña verificó «Alterado», el intento sin red de esta lo muestra", async () => {
    vi.spyOn(relevo, "modoDeLaRed").mockReturnValue("relevo");
    await montar();
    recordarVerificacion(3, 7, verificacion({ ...VERIFICADA, result: "altered" }));
    vi.spyOn(servicio, "verificar").mockResolvedValue(verificacion({ result: "unavailable", verified_at: "2026-12-16T10:00:00.000Z" }));
    fireEvent.click(boton()!);
    await esperar();
    expect(screen.getByText("Alterado")).toBeInTheDocument();
    expect(screen.getByText(/^Lo verificaste vos el /)).toBeInTheDocument();
  });

  it("si otra pestaña verificó «Íntegro» después, el intento sin red de esta no vuelve al «Alterado» viejo", async () => {
    vi.spyOn(relevo, "modoDeLaRed").mockReturnValue("relevo");
    await montar();
    const pedir = vi.spyOn(servicio, "verificar").mockResolvedValue(verificacion({ ...VERIFICADA, result: "altered" }));
    fireEvent.click(boton()!);
    await esperar();
    recordarVerificacion(3, 7, verificacion({ ...VERIFICADA, verified_at: "2026-12-16T09:00:00.000Z" }));
    pedir.mockResolvedValue(verificacion({ result: "unavailable", verified_at: "2026-12-16T10:00:00.000Z" }));
    fireEvent.click(boton()!);
    await esperar();
    expect(screen.getByText("No se pudo consultar la red")).toBeInTheDocument();
    expect(screen.queryByText("Alterado")).toBeNull();
    cleanup();
    await montar();
    expect(screen.queryByText("Alterado")).toBeNull();
  });

  it("con la conexión directa, un «Alterado» que verificó otro tampoco lo tapa una caída de la red", async () => {
    vi.spyOn(relevo, "modoDeLaRed").mockReturnValue("directo");
    const { container, traer } = await montar();
    // Como el backend: guarda cada verificación, también la que no llegó a la red, y devuelve la última.
    let guardada = verificacion({ result: "altered", reason: "registros_cambiados", verified_at: "2026-12-15T22:52:00.000Z" });
    traer.mockImplementation(async () => guardada);
    vi.spyOn(servicio, "verificar").mockImplementation(async () => {
      guardada = verificacion({ result: "unavailable", verified_at: "2026-12-16T10:00:00.000Z" });
      return guardada;
    });
    for (let intento = 0; intento < 2; intento++) {
      fireEvent.click(boton()!);
      await esperar();
      expect(screen.getByText("Alterado")).toBeInTheDocument();
      expect(container.querySelector(".analisis__aviso")).toHaveTextContent("Se sigue mostrando «Alterado»");
      expect(screen.queryByText(/^Lo verificaste vos/)).toBeNull();
    }
  });

  it("otro docente en el mismo navegador ve la sesión sin verificar", async () => {
    vi.spyOn(relevo, "modoDeLaRed").mockReturnValue("relevo");
    const { unmount } = await verificarYVolver();
    unmount();
    ingresarComo("otra.docente");
    const { container } = await montar();
    expect(screen.getByText("Registros sellados")).toBeInTheDocument();
    expect(container.textContent).not.toMatch(/Verificado el|Lo verificaste|Huella sellada/);
  });

  it("con la conexión directa no cambia nada: manda lo que guardó el backend", async () => {
    vi.spyOn(relevo, "modoDeLaRed").mockReturnValue("directo");
    const { container } = await verificarYVolver();
    expect(localStorage.length).toBe(0);
    expect(screen.getByText("Registros sellados")).toBeInTheDocument();
    expect(container.textContent).not.toMatch(/Lo verificaste/);

    await montar({ result: "intact", ...PUBLICADA });
    expect(screen.getAllByText(/^Verificado el /)).toHaveLength(1);
  });
});
