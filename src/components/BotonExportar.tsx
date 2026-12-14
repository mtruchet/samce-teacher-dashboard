import { useRef, useState } from "react";
import { DownloadSimple } from "../iconos";
import { DialogoExportar, type Exportacion } from "./DialogoExportar";
import "./BotonExportar.css";

interface Props extends Exportacion {
  /** No hay nada para exportar, o todavía no se sabe qué. */
  deshabilitado?: boolean;
  /** Como botón de texto, para un renglón de datos. Si no, es el botón secundario del panel. */
  enRenglon?: boolean;
}

/** El botón «Exportar…» (HU08). Abre el diálogo donde se elige el formato, y al cerrarse recupera el foco. */
export function BotonExportar({ deshabilitado = false, enRenglon = false, ...exportacion }: Props) {
  const [abierto, setAbierto] = useState(false);
  const boton = useRef<HTMLButtonElement>(null);
  return (
    <>
      <button
        ref={boton}
        type="button"
        className={`${enRenglon ? "boton-texto" : "boton-secundario"} exportar`}
        disabled={deshabilitado}
        aria-haspopup="dialog"
        onClick={() => setAbierto(true)}
      >
        <DownloadSimple size={16} aria-hidden="true" />
        {exportacion.titulo}
      </button>
      {abierto ? (
        <DialogoExportar
          {...exportacion}
          onCerrar={() => {
            setAbierto(false);
            boton.current?.focus();
          }}
        />
      ) : null}
    </>
  );
}
