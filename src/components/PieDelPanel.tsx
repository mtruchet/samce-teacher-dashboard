import { useState } from "react";
import { institucionDeLaSesion } from "../services/authService";
import { Pie } from "./Pie";

/** El pie del panel: el de todo el sitio, con «Cómo funciona» en la segunda columna y la institución del campus. */
export function PieDelPanel() {
  const [institucion] = useState(institucionDeLaSesion);
  return (
    <Pie ancho="panel" institucion={institucion}>
      <h2 className="pie__titulo">Cómo funciona</h2>
      <ul>
        <li className="pie__rol">
          <span className="pie__cargo">Se registra solo</span>
          El aula virtual avisa en cuanto un alumno abre el examen
        </li>
        <li className="pie__rol">
          <span className="pie__cargo">Sin preparar nada</span>
          No hay que activarlo por examen ni por alumno
        </li>
        <li className="pie__rol">
          <span className="pie__cargo">Sin instalar nada</span>
          El alumno lee un aviso y rinde en el aula virtual de siempre
        </li>
      </ul>
    </Pie>
  );
}
