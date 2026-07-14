import { useEffect, useRef, useState } from "react";
import { consultarEstadoPago } from "../services/pagosService";
import ENV from "../config/env";

export function usePagoStatus(pagoId, { activo = true, demo = false } = {}) {
  const [estado, setEstado] = useState("pendiente");
  const iv = useRef(null);
  const to = useRef(null);

  useEffect(() => {
    if (!pagoId || !activo) return;
    const stop = () => { clearInterval(iv.current); clearTimeout(to.current); };
    const poll = async () => {
      try {
        const res = await consultarEstadoPago(pagoId, demo);
        const e = res?.data?.estado;
        if (e && e !== "pendiente") { setEstado(e); stop(); }
      } catch {}
    };
    poll();
    iv.current = setInterval(poll, ENV.pagoPollIntervalMs);
    to.current = setTimeout(() => { setEstado(p => p === "pendiente" ? "timeout" : p); stop(); }, ENV.pagoPollTimeoutMs);
    return stop;
  }, [pagoId, activo, demo]);

  return estado;
}
