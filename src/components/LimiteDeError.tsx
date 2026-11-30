import { Component, type ReactNode } from "react";
import "../pages/SinSesion.css";

/** Lo que se lee si algo de la pantalla falla al dibujarse. */
export const TEXTO_DEL_ERROR = "No se pudo mostrar esta pantalla. Recargá la página.";

interface Props {
  children: ReactNode;
}

interface Estado {
  fallo: boolean;
}

/**
 * Si un dato que el panel no esperaba hace fallar el dibujo, React desmonta todo y la página queda en
 * blanco: el docente no sabe si se cortó la conexión, si no hay nadie rindiendo o si se rompió algo. Con
 * esto, en cambio, lee una frase que le dice qué hacer. Tiene que ser una clase: React no ofrece todavía
 * otra forma de atrapar un error al dibujar.
 */
export class LimiteDeError extends Component<Props, Estado> {
  state: Estado = { fallo: false };

  static getDerivedStateFromError(): Estado {
    return { fallo: true };
  }

  componentDidCatch(error: unknown) {
    // Queda en la consola para quien tenga que diagnosticarlo; el docente solo ve la frase.
    console.error(error);
  }

  render() {
    if (!this.state.fallo) return this.props.children;
    return (
      <main className="sin-sesion">
        <div className="sin-sesion__caja" role="alert">
          <p className="sin-sesion__texto">{TEXTO_DEL_ERROR}</p>
        </div>
      </main>
    );
  }
}
