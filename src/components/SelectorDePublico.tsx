import { PUBLICOS, type Publico } from "../pages/vocabularioLanding";
import "./SelectorDePublico.css";

interface Props {
  publico: Publico;
  onCambio: (publico: Publico) => void;
}

/** Para quién es la página: cambia sus palabras y sus ejemplos. Son dos opciones de un mismo grupo, con su teclado. */
export function SelectorDePublico({ publico, onCambio }: Props) {
  return (
    <fieldset className="publico">
      <legend className="solo-lectores">¿Para quién?</legend>
      {PUBLICOS.map(({ valor, texto }) => (
        <label key={valor} className="publico__opcion">
          <input
            className="solo-lectores"
            type="radio"
            name="publico"
            value={valor}
            checked={publico === valor}
            onChange={() => onCambio(valor)}
          />
          {texto}
        </label>
      ))}
    </fieldset>
  );
}
