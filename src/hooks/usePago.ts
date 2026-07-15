import { useEffect, useRef, useState } from "react";
import { crearPagoQR, consultarEstadoPago } from "../api/pagos";
import type { EstadoPago } from "../api/pagos";
import { POLL_INTERVAL_MS, POLL_TIMEOUT_MS } from "../config/constants";

interface UsePagoOpciones {
  demo?: boolean;
  creditoId?: string;
  monto?: string | number;
}

/**
 * Crea el QR de pago para una cuota y hace polling de su estado hasta que
 * se confirme, expire o se agote el tiempo de espera. Reemplaza a la lógica
 * que antes vivía repartida entre RealizarPagoScreen y usePagoStatus.js.
 */
export function usePago(cuotaId: string | number | undefined, opciones: UsePagoOpciones = {}) {
  const { demo = false, creditoId, monto } = opciones;

  const [creando, setCreando] = useState(true);
  const [voucherUrl, setVoucherUrl] = useState<string | null>(null);
  const [pagoId, setPagoId] = useState<string | null>(null);
  const [estado, setEstado] = useState<EstadoPago>("pendiente");
  const [error, setError] = useState<string | null>(null);

  const intervalo = useRef<ReturnType<typeof setInterval> | null>(null);
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Crea el QR una vez que hay cuotaId.
  useEffect(() => {
    let vivo = true;
    if (!cuotaId) return;

    (async () => {
      setCreando(true);
      setError(null);
      try {
        const r = await crearPagoQR(cuotaId, { demo, creditoId, monto });
        if (!vivo) return;
        if (r.ok && r.data) {
          setVoucherUrl(r.data.voucher_url);
          setPagoId(r.data.pago_id);
        } else {
          setError(r.message || "No se pudo generar el QR de pago");
        }
      } catch {
        if (vivo) setError("No se pudo generar el QR de pago");
      } finally {
        if (vivo) setCreando(false);
      }
    })();

    return () => {
      vivo = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cuotaId]);

  // Poll del estado una vez que existe un pagoId.
  useEffect(() => {
    if (!pagoId) return;

    const detener = () => {
      if (intervalo.current) clearInterval(intervalo.current);
      if (timeoutRef.current) clearTimeout(timeoutRef.current);
    };

    const consultar = async () => {
      try {
        const r = await consultarEstadoPago(pagoId, demo);
        const nuevoEstado = r.data?.estado;
        if (nuevoEstado && nuevoEstado !== "pendiente") {
          setEstado(nuevoEstado);
          detener();
        }
      } catch {
        // Un fallo puntual de red no detiene el polling; se reintenta.
      }
    };

    consultar();
    intervalo.current = setInterval(consultar, POLL_INTERVAL_MS);
    timeoutRef.current = setTimeout(() => {
      setEstado((prev) => (prev === "pendiente" ? "timeout" : prev));
      detener();
    }, POLL_TIMEOUT_MS);

    return detener;
  }, [pagoId, demo]);

  return { creando, voucherUrl, pagoId, estado, error };
}
