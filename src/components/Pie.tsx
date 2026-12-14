import type { ReactNode } from "react";
import type { Institucion } from "../services/authService";
import { LogoDeLaInstitucion } from "./LogoDeLaInstitucion";
import "./Pie.css";

/**
 * Pie-directorio, compartido por la página pública y el panel.
 *
 * Ninguno de los portales institucionales relevados cierra repitiendo el botón
 * del encabezado: cierran con un directorio. Y todos llevan procedencia
 * verificable, fecha y razón social.
 *
 * Lo que cambia entre las dos pantallas es la segunda columna, que llega por
 * `children`, el ancho del marco y la institución: el panel muestra la que
 * configuró el campus, y la página pública, que es la del producto, ninguna. El
 * crédito de autoría es lo mismo en las dos, y tiene que seguir siéndolo:
 * cuando estaba escrito dos veces, ya se había despegado.
 */
interface Props {
  /** La segunda columna, con su propio h2 y su lista. */
  children: ReactNode;
  /** El panel es más ancho que la página pública. */
  ancho?: "publico" | "panel";
  /** La institución que usa SAMCE. Sin ella, su columna no está. */
  institucion?: Institucion | null;
}

export function Pie({ children, ancho = "publico", institucion = null }: Props) {
  const marco = ancho === "panel" ? "marco marco--panel" : "marco";

  return (
    <footer className="pie">
      <div className={`${marco} pie__directorio${institucion ? "" : " pie__directorio--sin-institucion"}`}>
        <div className="pie__col">
          {institucion ? <LogoDeLaInstitucion institucion={institucion} className="pie__logo" perezoso /> : null}
          <p className="pie__nombre">
            Sistema Agéntico de Monitoreo de Comportamiento de Exámenes
          </p>
          <p className="pie__descripcion">
            Proyecto final de carrera, Universidad Tecnológica Nacional, Facultad Regional San Francisco.
          </p>
        </div>

        <div className="pie__col">{children}</div>

        <div className="pie__col">
          <h2 className="pie__titulo">El proyecto</h2>
          <ul>
            <li className="pie__rol">
              <span className="pie__cargo">Autor 1</span>
              Facundo Joel Pepino
            </li>
            <li className="pie__rol">
              <span className="pie__cargo">Autor 2</span>
              Mauricio Gaspar Truchet
            </li>
            <li className="pie__rol">
              <span className="pie__cargo">Tutor</span>
              Ing. Juan Carlos Calloni
            </li>
            <li className="pie__rol">
              <span className="pie__cargo">Aprendizaje automático</span>
              Mg. Ing. Rebeca Yuan
            </li>
          </ul>
        </div>

        {institucion ? (
          <div className="pie__col">
            <h2 className="pie__titulo">La institución</h2>
            <ul>
              <li className="pie__rol">{institucion.name}</li>
              {institucion.url ? (
                <li>
                  <a className="pie__sitio" href={institucion.url} target="_blank" rel="noreferrer">
                    {new URL(institucion.url).hostname.replace(/^www\./, "")}
                  </a>
                </li>
              ) : null}
              {institucion.contact ? <li className="pie__rol">{institucion.contact}</li> : null}
            </ul>
          </div>
        ) : null}
      </div>
    </footer>
  );
}
