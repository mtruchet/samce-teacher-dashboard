import { tramosDeRiesgo, type Tramo } from "../evolucion";
import { CaretRight } from "../iconos";
import { ESTADOS_SIN_ALERTAS, ORIGENES, PALABRA_DEL_NIVEL } from "../lenguajeAlerta";
import type { AlertaDeSesion, EntradaDelHistorial, EstadoDelAnalisis } from "../services/sesionesService";
import { HoraDelAnalisis } from "./HoraDelAnalisis";
import { RotuloNivel } from "./RotuloNivel";

interface Props {
  historial: EntradaDelHistorial[];
  alertas: AlertaDeSesion[];
  estado: EstadoDelAnalisis;
  /** Cuándo empezó la sesión: si un análisis es de otro día, su hora lleva la fecha. */
  inicio?: string;
}

/** «Sin alertas» → «sin alertas»: después de los dos puntos sigue la frase, en minúscula. */
const enMinuscula = (texto: string) => texto.charAt(0).toLowerCase() + texto.slice(1);

function Paso({ tramo, inicio }: { tramo: Tramo; inicio?: string }) {
  switch (tramo.tipo) {
    case "inicio":
      return <span className="paso">Desde el inicio: {enMinuscula(ESTADOS_SIN_ALERTAS[tramo.estado])}</span>;
    case "sin-registro":
      // Habla del análisis: «registro» queda solo para los eventos.
      return <span className="paso">Desde el inicio: el recorrido anterior no quedó guardado</span>;
    case "nivel":
      return (
        <span className="paso paso--nivel" data-nivel={tramo.nivel}>
          <HoraDelAnalisis iso={tramo.desde} inicio={inicio} className="paso__hora" como="span" />
          <RotuloNivel nivel={tramo.nivel} />
        </span>
      );
  }
}

/**
 * Cómo cambió el riesgo de la sesión (HU05, criterio 4): una escalera con los niveles que tomó durante el examen,
 * cada uno con la hora del análisis que registró el cambio («Análisis de las 09:36»), en niveles y nunca en
 * índice. No baja, porque el nivel de una alerta no baja. Es el único lugar que dice cómo cambió el nivel de la
 * sesión; la explicación de cada cambio está en el historial.
 *
 * Debajo van los orígenes cuyo nivel vigente no quedó registrado, sin hora.
 */
export function EvolucionRiesgo({ historial, alertas, estado, inicio }: Props) {
  const { tramos, sinRegistro } = tramosDeRiesgo(historial, alertas, estado);
  return (
    <div className="apartado">
      <h3 className="apartado__titulo">Cómo cambió el riesgo</h3>
      {tramos.length > 0 ? (
        <ol className="pasos">
          {tramos.map((tramo, i) => (
            <li key={i} className="pasos__item">
              {i > 0 ? <CaretRight className="pasos__flecha" size={14} aria-hidden="true" /> : null}
              <Paso tramo={tramo} inicio={inicio} />
            </li>
          ))}
        </ol>
      ) : null}
      {sinRegistro.map(({ origen, nivel }) => (
        <p key={origen} className="apartado__nota">
          {ORIGENES[origen]}: riesgo {PALABRA_DEL_NIVEL[nivel]}, sin registro de cuándo llegó a ese nivel.
        </p>
      ))}
    </div>
  );
}
