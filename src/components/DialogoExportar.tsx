import { useEffect, useId, useRef, useState, type FormEvent } from "react";
import { descargar } from "../descarga";
import { DemasiadosPedidos, SesionVencida, type Descarga, type Formato } from "../services/sesionesService";
import { textoDeEspera } from "./textoDeEspera";
import { contenidoDelArchivo, TEXTO_FALLO, TEXTO_PREPARANDO } from "./textosDeExportar";
import "./DialogoExportar.css";

/** Qué se exporta. */
export interface Exportacion {
  /** «Exportar 23 sesiones», «Exportar esta sesión»: lo que dice el botón, y el título del diálogo. */
  titulo: string;
  /** Una sola sesión: en PDF es una ficha y no una tabla. */
  unaSola?: boolean;
  /** El aviso de que hay más sesiones que el tope. */
  aviso?: string | null;
  /** Trae el archivo. */
  pedir: (formato: Formato, senal: AbortSignal) => Promise<Descarga>;
  /** El ingreso dejó de valer: no se arregla reintentando, lo resuelve la pantalla. */
  onVencida: () => void;
}

const FORMATOS: ReadonlyArray<{ valor: Formato; nombre: string; para: string }> = [
  { valor: "csv", nombre: "Archivo CSV", para: "para abrir en una planilla, como Excel" },
  { valor: "pdf", nombre: "Documento PDF", para: "para imprimir o adjuntar a un acta" },
];

/**
 * El diálogo de la exportación (HU08): una sola elección, el formato, y «Descargar». Es un `<dialog>` modal, así el
 * navegador resuelve el foco adentro, el fondo inerte y Escape. Cerrarlo mientras se prepara el archivo lo cancela.
 */
export function DialogoExportar({ titulo, unaSola = false, aviso, pedir, onVencida, onCerrar }: Exportacion & { onCerrar: () => void }) {
  const id = useId();
  const dialogo = useRef<HTMLDialogElement>(null);
  const [formato, setFormato] = useState<Formato>("csv");
  const [estado, setEstado] = useState<"eligiendo" | "preparando" | "fallo">("eligiendo");
  /** Qué se dice cuando falla: lo de siempre, o que hay que esperar. */
  const [textoDelFallo, setTextoDelFallo] = useState(TEXTO_FALLO);
  const corte = useRef<AbortController | null>(null);

  useEffect(() => {
    const d = dialogo.current!;
    if (!d.open) d.showModal();
    // Entra por la opción marcada, que es lo único para decidir.
    d.querySelector<HTMLInputElement>("input:checked")?.focus();
    return () => corte.current?.abort();
  }, []);

  async function bajar(e: FormEvent) {
    e.preventDefault();
    if (estado === "preparando") return;
    const control = new AbortController();
    corte.current = control;
    setEstado("preparando");
    try {
      const archivo = await pedir(formato, control.signal);
      if (control.signal.aborted) return;
      descargar(archivo);
      dialogo.current?.close();
    } catch (error) {
      if (control.signal.aborted) return;
      if (error instanceof SesionVencida) {
        onVencida();
        return;
      }
      setTextoDelFallo(error instanceof DemasiadosPedidos ? textoDeEspera(error) : TEXTO_FALLO);
      setEstado("fallo");
    }
  }

  const preparando = estado === "preparando";
  return (
    <dialog ref={dialogo} className="dialogo" aria-labelledby={`${id}-titulo`} onClose={onCerrar}>
      <form className="dialogo__cuerpo" onSubmit={bajar}>
        <h2 className="dialogo__titulo" id={`${id}-titulo`}>{titulo}</h2>
        <fieldset className="dialogo__opciones">
          <legend>¿En qué formato?</legend>
          {FORMATOS.map(({ valor, nombre, para }) => (
            <label key={valor} className="dialogo__opcion">
              <input
                type="radio"
                name={`${id}-formato`}
                value={valor}
                checked={formato === valor}
                // Como el botón, no se deshabilita mientras prepara: si el foco está acá, se caería del diálogo.
                aria-disabled={preparando || undefined}
                onChange={() => {
                  if (!preparando) setFormato(valor);
                }}
              />
              <span>
                <strong>{nombre}</strong>, {para}
              </span>
            </label>
          ))}
        </fieldset>
        <p className="dialogo__nota">{contenidoDelArchivo(unaSola, formato)}</p>
        {aviso ? <p className="dialogo__nota">{aviso}</p> : null}
        <div className="dialogo__estado">
          <p role="status">{preparando ? TEXTO_PREPARANDO : ""}</p>
          {estado === "fallo" ? <p role="alert">{textoDelFallo}</p> : null}
        </div>
        <div className="dialogo__acciones">
          <button type="button" className="boton-secundario" onClick={() => dialogo.current?.close()}>
            Cancelar
          </button>
          {/* No se deshabilita mientras prepara: el foco se caería del diálogo. */}
          <button type="submit" className="boton-secundario dialogo__principal" aria-disabled={preparando || undefined}>
            {estado === "fallo" ? "Reintentar" : "Descargar"}
          </button>
        </div>
      </form>
    </dialog>
  );
}
