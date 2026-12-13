import { Pie } from "./Pie";

/** El pie de las pantallas del panel: el de todo el sitio, con «Cómo funciona» en la segunda columna. */
export function PieDelPanel() {
  return (
    <Pie ancho="panel">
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
