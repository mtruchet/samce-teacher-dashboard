import { useEffect, useRef, useState } from "react";
import { CADENCIA_MS } from "../services/sesionesService";
import { AnuncioVivo } from "./AnuncioVivo";
import { useAnuncio } from "./useAnuncio";
import "./PulsoEnlace.css";

/**
 * La prueba de vida del canal.
 *
 * «No hay alertas» y «se cayó el monitoreo» se ven exactamente igual en una
 * pantalla quieta. La única forma de distinguirlos es una prueba de vida
 * positiva y continua, y por eso esta pieza no se calla nunca.
 *
 * Cuenta hacia atrás en vez de decir cuánto hace que llegó la última señal.
 * Las dos cosas prueban lo mismo, pero la cuenta regresiva además anticipa:
 * el docente sabe cuánto falta para el próximo dato en lugar de calcularlo.
 *
 * La tira avanza una marca con cada respuesta que llega. Es el único uso de
 * celeste en toda la pantalla cuando no hay nada que atender, y es legítimo:
 * el celeste marca acción y estado activo, y el enlace vivo es un estado
 * activo.
 *
 * La cuenta vive acá y no en el panel: si la llevara el panel, toda la
 * pantalla se volvería a dibujar una vez por segundo. Cada respuesta monta de
 * nuevo solo el texto (`key={marca}`), así la cuenta arranca de cero y la tira
 * conserva sus nodos y su transición.
 */

/**
 * `quieto` es el registro de un intento que terminó hace rato: la pantalla ya
 * no lo pide, y decir «se actualiza en N s» encima sería prometer algo que no
 * pasa. No muestra nada: doce rayitas apagadas parecían un código de barras,
 * «Esta pantalla ya no se actualiza» sonaba a error, y «Examen terminado»
 * repetía el «Entregó» de la ficha de la sesión, justo debajo (ronda 2). Que el
 * examen terminó, y cómo, lo dice la ficha.
 */
export type EstadoEnlace = "vivo" | "sin-conexion" | "quieto";

const MARCAS = 12;

const CICLO = CADENCIA_MS / 1000;

/**
 * Pasado el ciclo sin una respuesta nueva, el pedido sigue en vuelo: quedarse en «en 1 s» prometía algo que
 * ya tendría que haber pasado. El ciclo no cambia; cuando llega la respuesta, la cuenta vuelve a empezar.
 */
const TEXTO: Record<Exclude<EstadoEnlace, "quieto">, (s: number) => string> = {
  vivo: (s) => (s >= CICLO ? "En vivo, actualizando…" : `En vivo, se actualiza en ${CICLO - s} s`),
  "sin-conexion": () => "No se pudo actualizar esta pantalla. Reintentando.",
};

/**
 * Lo que oye quien usa un lector de pantalla. La tira y la cuenta no se anuncian (una frase por segundo
 * taparía todo lo demás): solo los dos cambios que importan, una vez cada uno. Al montar no se dice nada, y
 * los reintentos fallidos seguidos no repiten el aviso, porque el estado no cambia.
 */
export const ANUNCIO_SIN_CONEXION = "No se pudo actualizar esta pantalla. Se sigue intentando.";
export const ANUNCIO_DE_VUELTA = "La pantalla se volvió a actualizar.";

interface Props {
  estado: EstadoEnlace;
  /** Cuántas respuestas llegaron: decide cuál de las doce marcas está encendida. */
  marca: number;
}

export function PulsoEnlace({ estado, marca }: Props) {
  const [anuncio, anunciar] = useAnuncio();
  const anterior = useRef(estado);
  useEffect(() => {
    const antes = anterior.current;
    anterior.current = estado;
    if (antes === estado) return;
    if (estado === "sin-conexion") anunciar(ANUNCIO_SIN_CONEXION);
    else if (estado === "vivo" && antes === "sin-conexion") anunciar(ANUNCIO_DE_VUELTA);
  }, [estado, anunciar]);

  // La región viva queda montada también cuando el pulso no se muestra: una región que aparece junto con su
  // frase no siempre se lee.
  const region = <AnuncioVivo aviso={anuncio} etiqueta="Estado de la pantalla" />;
  if (estado === "quieto") return region;
  return (
    <>
      {region}
      <p className={`enlace enlace--${estado}`}>
        <span className="enlace__tira" aria-hidden="true">
          {Array.from({ length: MARCAS }, (_, i) => (
            <span key={i} className={i === marca % MARCAS ? "enlace__marca enlace__marca--viva" : "enlace__marca"} />
          ))}
        </span>
        <Cuenta key={marca} estado={estado} />
      </p>
    </>
  );
}

/** El texto, con los segundos desde que se montó: desde la última respuesta. */
function Cuenta({ estado }: { estado: Exclude<EstadoEnlace, "quieto"> }) {
  const [desde, setDesde] = useState(0);
  useEffect(() => {
    const reloj = window.setInterval(() => setDesde((s) => s + 1), 1000);
    return () => window.clearInterval(reloj);
  }, []);

  return (
    <span className={estado === "sin-conexion" ? "enlace__texto enlace__texto--alerta" : "enlace__texto"}>
      {TEXTO[estado](desde)}
    </span>
  );
}
