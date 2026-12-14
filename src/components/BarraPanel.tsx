import { useState } from "react";
import { Link } from "react-router-dom";
import { Historia, SignOut, Tablero, UserCircle } from "../iconos";
import { institucionDeLaSesion } from "../services/authService";
import { RUTA_DEL_HISTORIAL } from "../vueltaAlHistorial";
import { LogoDeLaInstitucion } from "./LogoDeLaInstitucion";
import "./BarraPanel.css";

/**
 * La barra fija del panel.
 *
 * Empieza por la institución que configuró el campus: el docente entra desde
 * ahí, y su marca es lo que dice que sigue adentro del mismo lugar. Sin logo, o
 * si no carga, va el nombre; sin institución, la barra empieza en SAMCE.
 *
 * Al lado de la marca va el atajo a todos sus cursos, y a la derecha el nombre
 * del docente, que llega en el token junto con la identidad.
 *
 * El atajo dice lo mismo se haya entrado por donde se haya entrado: el nombre
 * de la materia repetiría el título de la pantalla. Lo que cambia es cómo se
 * llega, no lo que dice: en el panel general es un salto interno, y desde un
 * curso hay que pasar de nuevo por el campus, porque ese token autoriza una
 * materia sola y quién da qué lo sabe Moodle.
 *
 * Después va el historial (HU07), que reúne las sesiones finalizadas de todas las evaluaciones. Está en las dos
 * entradas: desde un curso, reúne las de ese curso.
 *
 * El rol no se muestra: al panel solo entra quien tiene la capacidad de
 * docente, así que decirlo no informa nada que no se sepa.
 *
 * No lleva línea inferior: se separa del contenido por el escalón de
 * superficie. Es la misma regla que sostiene la página pública.
 */

/** Adónde lleva el atajo: dentro del panel, o de vuelta al campus por un token nuevo. */
export type DestinoDeCursos = { onInicio: () => void } | { href: string };

interface Props {
  /** Nombre y apellido, como lo muestra el campus. */
  docente: string;
  /** El atajo del encabezado. Lo resuelve el panel, que sabe con qué alcance se entró. */
  cursos: DestinoDeCursos;
  /** Si la pantalla es el historial: su enlace se marca como la página actual. */
  enElHistorial?: boolean;
  onSalir: () => void;
}

export function BarraPanel({ docente, cursos, enElHistorial = false, onSalir }: Props) {
  const [institucion] = useState(institucionDeLaSesion);
  // En angosto queda sólo el ícono: el rótulo entero no entra junto al logotipo
  // y la salida, y esconder el atajo no es una opción cuando es el único camino
  // a los demás cursos. El nombre viaja igual en la etiqueta, así que quien usa
  // lector de pantalla o teclado escucha lo mismo en cualquier ancho.
  const atajo = (
    <>
      <Tablero size={15} weight="duotone" aria-hidden="true" />
      <span className="barra__pantalla-rotulo">Todos mis cursos</span>
    </>
  );

  return (
    <header className="barra">
      <div className="marco marco--panel barra__interna">
        {institucion ? (
          <LogoDeLaInstitucion
            institucion={institucion}
            className="barra__institucion"
            sinLogo={<span className="barra__institucion-nombre" title={institucion.name}>{institucion.name}</span>}
          />
        ) : null}

        <p className="barra__contexto">
          <span className="barra__marca">SAMCE</span>

          {/* Sólo esto y el historial se pulsan. El nombre del proyecto queda afuera, porque no
              lleva a ningún lado. */}
          {"href" in cursos ? (
            <a className="barra__pantalla" href={cursos.href} aria-label="Todos mis cursos">
              {atajo}
            </a>
          ) : (
            <button
              className="barra__pantalla"
              type="button"
              onClick={cursos.onInicio}
              aria-label="Todos mis cursos"
            >
              {atajo}
            </button>
          )}
          <Link
            className="barra__pantalla"
            to={RUTA_DEL_HISTORIAL}
            aria-label="Historial"
            aria-current={enElHistorial ? "page" : undefined}
          >
            <Historia size={15} weight="duotone" aria-hidden="true" />
            <span className="barra__pantalla-rotulo">Historial</span>
          </Link>
        </p>

        <div className="barra__derecha">
          <p className="barra__saludo">
            <UserCircle size={18} weight="duotone" aria-hidden="true" />
            Hola, <b>{docente}</b>
          </p>

          <button className="barra__salir" onClick={onSalir} type="button" aria-label="Salir">
            <SignOut size={15} weight="bold" aria-hidden="true" />
            <span className="barra__salir-rotulo">Salir</span>
          </button>
        </div>
      </div>
    </header>
  );
}
