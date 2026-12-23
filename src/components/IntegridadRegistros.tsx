import { useEffect, useRef, useSyncExternalStore } from "react";
import { descargar } from "../descarga";
import { ArrowSquareOut } from "../iconos";
import { ALCANCE, detallesDeIntegridad, leerIntegridad, QUIEN_PREGUNTA, SIN_RED_TRAS_ALTERADO } from "../integridad";
import { modoDeLaRed, suscribirModoDeLaRed } from "../services/relevo";
import { DemasiadosPedidos } from "../services/sesionesService";
import { AnuncioVivo } from "./AnuncioVivo";
import { textoDeEspera } from "./textoDeEspera";
import { useAnuncio } from "./useAnuncio";
import type { EstadoDeIntegridad } from "./useIntegridad";
import "./AnalisisSesion.css";
import "./IntegridadRegistros.css";

/**
 * «Integridad de los registros» (HU09): si los registros de la sesión siguen siendo los que se sellaron en la
 * Blockchain Federal Argentina, y cómo comprobarlo sin SAMCE.
 *
 * Va entre el análisis y el registro de eventos: habla de los dos. Tiene la forma del veredicto del análisis (un ícono,
 * una frase y su bajada), con tonos propios que no son los de ningún nivel de riesgo. No ofrece el documento sellado:
 * lo entrega quien audita.
 */
export function IntegridadRegistros({ sesionId, estado }: { sesionId: number; estado: EstadoDeIntegridad }) {
  const { verificacion: v, propia, resuelta, verificando, fallo, sinRed, verificar } = estado;
  const modo = useSyncExternalStore(suscribirModoDeLaRed, modoDeLaRed, modoDeLaRed);
  const [aviso, anunciar, silenciar] = useAnuncio();
  const lectura = v ? leerIntegridad(v) : null;

  // Se anuncia el resultado de haber apretado el botón, no el que ya estaba al entrar.
  const esperaba = useRef(false);
  const textoDelFallo = fallo instanceof DemasiadosPedidos ? textoDeEspera(fallo) : fallo ? FALLO : sinRed ? SIN_RED_TRAS_ALTERADO : "";
  const texto = textoDelFallo || (lectura ? [`${lectura.frase}.`, ...lectura.bajadas].join(" ") : "");
  useEffect(() => {
    if (verificando) {
      esperaba.current = true;
      silenciar();
    } else if (esperaba.current) {
      esperaba.current = false;
      anunciar(texto);
    }
  }, [verificando, texto, anunciar, silenciar]);

  return (
    <section className="lamina integridad" aria-labelledby="integridad-titulo">
      <h2 className="lamina__titulo" id="integridad-titulo">Integridad de los registros</h2>
      {!v || !lectura ? (
        // El detalle no espera más de ocho segundos: si la respuesta tarda más, todavía no es una falla.
        resuelta ? (
          <p className="analisis__estado">No se pudo traer el estado del sello de esta sesión.</p>
        ) : (
          <p className="analisis__estado" role="status">Cargando el estado del sello…</p>
        )
      ) : (
        <>
          <div className="integridad__resultado" aria-busy={verificando || undefined}>
            <div className={lectura.tono ? `veredicto integridad__${lectura.tono}` : "veredicto"}>
              <span className="veredicto__icono" aria-hidden="true">
                <lectura.icono size={36} />
              </span>
              <div className="veredicto__texto">
                <p className="veredicto__frase">{lectura.frase}</p>
                {lectura.bajadas.map((b) => <p className="veredicto__bajada" key={b}>{b}</p>)}
                {detallesDeIntegridad(v, propia).map((d) => <p className="veredicto__bajada cifra" key={d}>{d}</p>)}
              </div>
            </div>
            {lectura.sePuedeVerificar ? (
              // aria-disabled y no disabled: con disabled, el foco se perdía justo mientras se espera el resultado.
              <button
                type="button"
                className="boton-secundario integridad__verificar"
                onClick={verificar}
                aria-disabled={verificando || undefined}
              >
                {verificando ? "Verificando…" : v.result === "unavailable" || sinRed ? "Reintentar" : "Verificar"}
              </button>
            ) : null}
          </div>
          {textoDelFallo ? <p className="analisis__aviso">{textoDelFallo}</p> : null}
          {lectura.sePuedeVerificar ? (
            <div className="integridad__comprobar">
              <p className="integridad__alcance">{ALCANCE}</p>
              {modo === "relevo" || propia ? <p className="integridad__alcance">{QUIEN_PREGUNTA}</p> : null}
              <div className="integridad__acciones">
                {v.receipt ? (
                  <button type="button" className="boton-texto" onClick={() => descargarComprobante(`sesion-${sesionId}.rd`, v.receipt!)}>
                    Descargar el comprobante
                  </button>
                ) : null}
                {v.check_url ? (
                  <a className="boton-texto integridad__enlace" href={v.check_url} target="_blank" rel="noopener noreferrer">
                    Comprobarlo en {new URL(v.check_url).host}
                    <ArrowSquareOut size={14} aria-hidden="true" />
                    <span className="solo-lectores"> (se abre en otra pestaña)</span>
                  </a>
                ) : null}
              </div>
              {v.check_url ? (
                <p className="integridad__nota">
                  Esa página pide el comprobante y el documento sellado de la sesión, que lo entrega quien hace la auditoría.
                </p>
              ) : null}
              {v.digest ? (
                <details className="integridad__huella">
                  <summary>Ver la huella</summary>
                  <code>{v.digest}</code>
                </details>
              ) : null}
            </div>
          ) : null}
        </>
      )}
      <AnuncioVivo aviso={aviso} etiqueta="Resultado de la verificación" />
    </section>
  );
}

const FALLO = "No se pudo pedir la verificación. Probá de nuevo.";

/** El mismo camino que la exportación: el enlace va al documento y la dirección se libera después del clic. */
function descargarComprobante(nombre: string, recibo: string) {
  descargar({ nombre, contenido: new Blob([recibo], { type: "application/octet-stream" }) });
}
