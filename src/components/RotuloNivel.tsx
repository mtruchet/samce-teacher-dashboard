import type { ReactNode } from "react";
import { ESTADOS_SIN_ALERTAS, NIVELES } from "../lenguajeAlerta";
import { NIVELES_DE_RIESGO, type NivelDeRiesgo } from "../niveles";
import { MedidorNivel } from "./MedidorNivel";
import "./RotuloNivel.css";

/**
 * La marca del nivel de riesgo, la misma en todo el panel: el medidor, «Riesgo alto» escrito en --tinta y, si
 * hace falta, un complemento separado por una línea vertical fina (en la tarjeta de la alerta, el origen).
 *
 * El nivel nunca depende solo del color: la palabra va siempre escrita y el medidor cuenta con segmentos. El
 * medidor va oculto para los lectores de pantalla, porque la palabra ya lo dice. La línea vertical la dibuja el
 * complemento (ver RotuloNivel.css): si no entra en el renglón, baja con su línea y nunca la deja colgando. El tono lo da
 * `data-nivel` (ver `styles/nivel.css`), así el rótulo se pinta igual donde sea que se monte.
 */
export function RotuloNivel({
  nivel,
  complemento,
  id,
}: {
  nivel: NivelDeRiesgo;
  complemento?: ReactNode;
  /** Para que otro elemento lo use de descripción (aria-describedby). */
  id?: string;
}) {
  // Un nivel que el panel no conoce no tiene palabra ni segmentos: se dice que el análisis no está disponible,
  // sin medidor ni tono, en lugar de un rótulo vacío.
  const conocido = NIVELES_DE_RIESGO.includes(nivel);
  return (
    <span className="rotulo-nivel" data-nivel={conocido ? nivel : undefined} id={id}>
      {conocido ? <MedidorNivel nivel={nivel} /> : null}
      <span className="rotulo-nivel__nivel">{conocido ? NIVELES[nivel] : ESTADOS_SIN_ALERTAS.unavailable}</span>
      {complemento ? (
        <>
          {" "}
          <span className="rotulo-nivel__complemento">{complemento}</span>
        </>
      ) : null}
    </span>
  );
}
