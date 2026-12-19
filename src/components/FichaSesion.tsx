import { exportarSesion, type SesionNumerada } from "../services/sesionesService";
import { estadoDeLaSesion } from "../estadoDeLaSesion";
import { fechaCorta, horaCorta } from "../eventos";

import { BotonExportar } from "./BotonExportar";
import { Transcurrido } from "./Transcurrido";
import "./FichaSesion.css";
import { sinInicio } from "../inicioDeLaSesion";

/**
 * La ficha de la sesión: un renglón de la cabecera del detalle, debajo del nombre del alumno.
 *
 * Antes era una caja suelta arriba del análisis, y una caja más en una pantalla que ya tiene tres (el aviso, el
 * análisis y el registro) hacía que lo primero que se leyera fuera un recuadro con dos datos. Son datos del
 * intento, no un bloque de contenido: van pegados al nombre, como el subtítulo de una ficha, y el análisis
 * queda como la primera lámina de la pantalla.
 *
 * Quién es el alumno ya lo dicen el título y las migas; acá va lo que allá no entra: si entregó, qué intento es,
 * cuándo empezó y cuánto duró. La duración no es un dato nuevo: es la misma que muestra la lista, con el
 * mismo componente. Un intento sin entregar no la lleva, por lo mismo que en la lista: su cierre es cuando Moodle
 * procesó el abandono, no cuando el alumno dejó de rendir.
 */
export function FichaSesion({ sesion, onVencida }: { sesion: SesionNumerada; onVencida: () => void }) {
  const rotulo = estadoDeLaSesion(sesion.status);
  const abierta = sesion.status === "open";
  return (
    <div className="detalle__sesion">
      {rotulo ? (
        <span className={abierta ? "detalle__estado detalle__estado--vivo" : "detalle__estado"}>{rotulo}</span>
      ) : null}
      {sesion.intentos > 1 ? (
        <span className="detalle__dato cifra">Intento {sesion.intento} de {sesion.intentos}</span>
      ) : null}
      {/* Con la fecha (ronda 3): con varios parciales, «Empezó a las 09:11» no decía qué día. */}
      {sinInicio(sesion) ? (
        <span className="detalle__dato">No se registró cuándo empezó</span>
      ) : (
        <span className="detalle__dato">
          Empezó el{" "}
          <time className="cifra" dateTime={sesion.started_at}>
            {fechaCorta(sesion.started_at)} a las {horaCorta(sesion.started_at)}
          </time>
        </span>
      )}
      {sesion.status === "closed" && sesion.closed_at && !sinInicio(sesion) ? (
        <span className="detalle__dato">
          Duró <Transcurrido inicio={sesion.started_at} cierre={sesion.closed_at} />
        </span>
      ) : null}
      <BotonExportar
        titulo="Exportar esta sesión"
        unaSola
        enRenglon
        pedir={(formato, senal) => exportarSesion(sesion.examenId, sesion.id, formato, senal)}
        onVencida={onVencida}
      />
    </div>
  );
}
