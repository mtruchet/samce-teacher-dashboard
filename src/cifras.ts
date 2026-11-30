/**
 * Cómo se escriben los números en el panel. Un solo lugar, así una cifra se lee igual en el resumen, en el
 * resultado de un filtro, en las métricas y en el registro.
 */

/** Un número con el punto de los miles: «1.245». */
export function enCifras(n: number): string {
  return n.toLocaleString("es-AR");
}

/**
 * Una duración en minutos, en la forma compacta de la lista: «45 min», «2 h», «220 h 45 min». Sin «1 h 05»:
 * deja los minutos sin unidad y con un cero adelante, y así se lee como una hora del día. El nombre dice la
 * forma para que no se confunda con `duracionEnPalabras`, que recibe segundos.
 */
export function duracionCompacta(minutos: number): string {
  if (minutos < 60) return `${enCifras(minutos)} min`;
  const horas = Math.floor(minutos / 60);
  const resto = minutos % 60;
  return resto === 0 ? `${enCifras(horas)} h` : `${enCifras(horas)} h ${resto} min`;
}

/** «un minuto», «2 minutos»: el uno en letras, el resto en cifras. */
export const cuantos = (n: number, uno: string, plural: string) => (n === 1 ? uno : `${enCifras(n)} ${plural}`);

/**
 * Una duración en segundos, con las unidades escritas enteras: «menos de un segundo», «45 segundos», «un minuto
 * y 33 segundos», «una hora», «2 horas y un minuto». La misma en las métricas y en el registro (D5): el uno va
 * en letras, como lo escribe el motor, porque la ronda 1 marcó «1 minuto» suelto, y «4 s» o «2 min» son
 * abreviaturas que los docentes no leían de corrido.
 *
 * Por debajo del segundo no vale la pena el detalle. Pasa a horas con el mismo criterio que la columna
 * «Transcurrido», que el docente ve justo antes del registro: el aviso de mouse quieto se repite cada minuto
 * y ni `idle_ms` ni `away_ms` tienen tope, así que llegan filas de una hora y cuarto. Pasada la hora se dejan
 * los segundos: a esa escala no agregan nada.
 */
export function duracionEnPalabras(s: number): string {
  const segundos = Math.round(s);
  if (segundos < 1) return "menos de un segundo";
  if (segundos < 60) return cuantos(segundos, "un segundo", "segundos");
  const minutos = Math.floor(segundos / 60);
  if (minutos < 60) {
    const resto = segundos % 60;
    const enMinutos = cuantos(minutos, "un minuto", "minutos");
    return resto === 0 ? enMinutos : `${enMinutos} y ${cuantos(resto, "un segundo", "segundos")}`;
  }
  const horas = Math.floor(minutos / 60);
  const resto = minutos % 60;
  const enHoras = cuantos(horas, "una hora", "horas");
  return resto === 0 ? enHoras : `${enHoras} y ${cuantos(resto, "un minuto", "minutos")}`;
}

/** «1 sesión», «16 sesiones», «1.245 sesiones». */
export function cuantasSesiones(n: number): string {
  return n === 1 ? "1 sesión" : `${enCifras(n)} sesiones`;
}
