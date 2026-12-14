import { useState, type ReactNode } from "react";
import type { Institucion } from "../services/authService";

interface Props {
  institucion: Institucion;
  className: string;
  /** Lo que va en su lugar sin logo, o si la imagen no carga. */
  sinLogo?: ReactNode;
  /** Se pide recién al acercarse: para el pie. */
  perezoso?: boolean;
}

/**
 * El logo de la institución, que sirve su campus. Si no carga (el campus no responde, el archivo cambió desde que el
 * docente entró) se saca, en lugar de dejar el dibujo de una imagen rota. No se le dice al campus desde qué pantalla
 * se pidió.
 */
export function LogoDeLaInstitucion({ institucion, className, sinLogo = null, perezoso = false }: Props) {
  const [fallo, setFallo] = useState(false);
  if (!institucion.logo_url || fallo) return <>{sinLogo}</>;
  return (
    <img
      className={className}
      src={institucion.logo_url}
      alt={institucion.name}
      loading={perezoso ? "lazy" : undefined}
      referrerPolicy="no-referrer"
      onError={() => setFallo(true)}
    />
  );
}
