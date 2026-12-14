import { afterEach, describe, expect, it, vi } from "vitest";
import { descargar } from "./descarga";

describe("descargar", () => {
  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it("le da el archivo al navegador con su nombre, y no deja nada atrás", () => {
    vi.useFakeTimers();
    URL.createObjectURL = vi.fn(() => "blob:archivo");
    URL.revokeObjectURL = vi.fn();
    const bajado: string[] = [];
    vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(function (this: HTMLAnchorElement) {
      bajado.push(`${this.href} ${this.download} ${this.isConnected}`);
    });
    const contenido = new Blob(["hola"]);
    descargar({ nombre: "samce_historial.csv", contenido, recortada: false });
    expect(URL.createObjectURL).toHaveBeenCalledWith(contenido);
    expect(bajado).toEqual(["blob:archivo samce_historial.csv true"]);
    expect(document.querySelector("a")).toBeNull();
    expect(URL.revokeObjectURL).not.toHaveBeenCalled();
    vi.runAllTimers();
    expect(URL.revokeObjectURL).toHaveBeenCalledWith("blob:archivo");
  });
});
