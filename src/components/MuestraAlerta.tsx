import type { AlertaDeSesion } from "../services/sesionesService";
import { TarjetaAlerta } from "./TarjetaAlerta";
import "./AnalisisSesion.css";
import type { Vocabulario } from "../pages/vocabularioLanding";
import "./MuestraAlerta.css";

/**
 * Recorte de una sesión con alertas, tal como se ve en el panel.
 *
 * El rubro esconde su interfaz porque mostrarla sería mostrar a alguien
 * filmado. Acá no hay ese problema, así que la interfaz se muestra: es la
 * prueba más directa de que el sistema trabaja sobre señales y no sobre
 * personas.
 *
 * Las alertas se dibujan con la misma tarjeta del detalle (`TarjetaAlerta`),
 * así que si el panel cambia, la portada cambia con él. Las explicaciones
 * tienen la forma en que las escribe el motor, con la hora y la pregunta del
 * hecho, y no agregan ningún dato que el panel no muestre. Por eso dicen
 * «examen» para todos los públicos: es lo que el panel dice.
 */
const MOMENTO = "2026-11-03T10:42:00Z";

/** En el orden en que el panel las pone: primero la de mayor nivel. */
const ALERTAS: AlertaDeSesion[] = [
  {
    origin: "event",
    level: "high",
    explanation:
      "A las 10:42, en la pregunta 4, pegó de una sola vez un texto muy largo en una respuesta que todavía estaba vacía, algo poco común en un examen.",
    level_since: MOMENTO,
    created_at: MOMENTO,
    updated_at: MOMENTO,
  },
  {
    origin: "model",
    level: "medium",
    explanation: [
      "Este examen se desarrolló de una forma bastante distinta a lo que suele verse en una evaluación.",
      "Lo que más se notó:",
      "• Buena parte de lo que respondió entró pegado y no escrito.",
      "• El texto muy largo que pegó a las 10:42 en la pregunta 4.",
    ].join("\n"),
    level_since: MOMENTO,
    created_at: MOMENTO,
    updated_at: MOMENTO,
  },
];

export function MuestraAlerta({ v }: { v: Vocabulario }) {
  return (
    <figure className="alerta">
      <div className="alerta__barra">
        <span className="alerta__contexto">
          {v.evaluacion} · {v.materia}
        </span>
        <span className="alerta__vivo cifra">
          <span className="alerta__pulso" aria-hidden="true" />
          en curso
        </span>
      </div>

      <div className="alerta__cuerpo">
        <p className="alerta__alumno">Tomás Ferreyra</p>
        <ul className="analisis__alertas">
          {ALERTAS.map((alerta) => (
            <TarjetaAlerta key={alerta.origin} alerta={alerta} />
          ))}
        </ul>
      </div>
    </figure>
  );
}
