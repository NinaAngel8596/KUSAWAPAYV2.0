import { useEffect, useState } from "react";
import { obtenerCronograma } from "../api/contratos";
import type { Cliente, Cuota } from "../types";

/** Cronograma de cuotas del contrato activo. */
export function useCronograma(cliente: Cliente) {
  const [cronograma, setCronograma] = useState<Cuota[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let vivo = true;
    (async () => {
      try {
        const r = await obtenerCronograma(cliente);
        if (!vivo) return;
        if (r.ok && r.data) setCronograma(r.data);
        else setError(r.message || null);
      } catch {
        if (vivo) setError("No se pudo cargar el cronograma");
      } finally {
        if (vivo) setLoading(false);
      }
    })();
    return () => {
      vivo = false;
    };
  }, [cliente]);

  return { cronograma, loading, error };
}
