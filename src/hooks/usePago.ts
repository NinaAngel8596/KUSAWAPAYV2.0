import { useEffect, useRef, useState } from "react";
import { crearPagoQR, consultarEstadoPago } from "../api/pagos";
import type { EstadoPago, TipoPago } from "../api/pagos";
import { POLL_INTERVAL_MS } from "../config/constants";

interface UsePagoOpciones {
  demo?: boolean;
  saleId?: number;
  companyId?: number;
  tipoPago?: TipoPago;
}

/**
 * Crea el pago (voucher/QR real de PagoDirecto) para una venta y hace
 * polling de su estado hasta que se confirme o el propio backend lo
 * marque expirado/cancelado/con error. A propósito NO hay un timeout
 * arbitrario del lado de la app: el voucher de PagoDirecto puede seguir
 * siendo válido más allá de lo que dure esta pantalla abierta (mismo
 * criterio que ya usa la web — ver docs/CHANGELOG.md, "Fix — el pago no
 * debería expirar por un límite inventado de la app"). El polling se
 * detiene solo cuando cambia de pantalla (cleanup del efecto) o cuando
 * `estado_interno` deja de ser "creado"/"pendiente".
 */
export function usePago(opciones: UsePagoOpciones = {}) {
  const { demo = false, saleId, companyId = 1, tipoPago = "cuota" } = opciones;

  const [creando, setCreando] = useState(true);
  const [webViewUrl, setWebViewUrl] = useState<string | null>(null);
  const [pagoId, setPagoId] = useState<number | null>(null);
  const [monto, setMonto] = useState<string | null>(null);
  const [estado, setEstado] = useState<EstadoPago>("pendiente");
  const [error, setError] = useState<string | null>(null);

  const intervalo = useRef<ReturnType<typeof setInterval> | null>(null);

  // Crea el pago una vez que hay saleId.
  useEffect(() => {
    let vivo = true;
    if (!saleId && !demo) return;

    (async () => {
      setCreando(true);
      setError(null);
      try {
        const r = await crearPagoQR(saleId ?? -1, { demo, companyId, tipoPago });
        if (!vivo) return;
        if (r.ok && r.data) {
          setWebViewUrl(r.data.webViewUrl);
          setPagoId(r.data.paymentId);
          setMonto(r.data.monto);
        } else {
          setError(r.message || "No se pudo generar el pago");
        }
      } catch {
        if (vivo) setError("No se pudo generar el pago");
      } finally {
        if (vivo) setCreando(false);
      }
    })();

    return () => {
      vivo = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [saleId, demo]);

  // Poll del estado una vez que existe un pagoId (o en modo demo, -1).
  useEffect(() => {
    if (pagoId === null) return;

    const detener = () => {
      if (intervalo.current) clearInterval(intervalo.current);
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

    return detener;
  }, [pagoId, demo]);

  return { creando, webViewUrl, pagoId, monto, estado, error };
}
