import { useEffect, useState } from "react";
import { obtenerHistorial } from "../api/contratos";
import type { Cliente, HistorialItem } from "../types";

/** Historial de pagos del contrato activo. */
export function useHistorial(cliente: Cliente) {
  const [historial, setHistorial] = useState<HistorialItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let vivo = true;
    (async () => {
      try {
        const r = await obtenerHistorial(cliente);
        if (!vivo) return;
        if (r.ok && r.data) setHistorial(r.data);
        else setError(r.message || "No se pudo cargar el historial");
      } catch {
        if (vivo) setError("No se pudo cargar el historial");
      } finally {
        if (vivo) setLoading(false);
      }
    })();
    return () => {
      vivo = false;
    };
  }, [cliente]);

  return { historial, loading, error };
}
