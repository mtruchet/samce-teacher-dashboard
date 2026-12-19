/**
 * El aviso de inicio de esta sesión nunca llegó: el backend la creó con el de la entrega y le puso esa hora a las dos
 * puntas. No es la hora en que empezó, y la duración no se sabe. La exportación deja las dos celdas vacías.
 */
export function sinInicio(s: { status: string; started_at: string; closed_at?: string | null }): boolean {
  return s.status !== "open" && Boolean(s.closed_at) && s.started_at === s.closed_at;
}
