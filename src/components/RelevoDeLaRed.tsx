import { useEffect } from "react";
import { relevar } from "../services/relevo";

/** Mantiene andando el relevo de la red de sellado mientras el panel está abierto (ver `services/relevo.ts`). No se ve. */
export function RelevoDeLaRed() {
  useEffect(() => {
    const corte = new AbortController();
    void relevar(corte.signal);
    return () => corte.abort();
  }, []);
  return null;
}
