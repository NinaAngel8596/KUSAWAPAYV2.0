import { useCallback, useEffect, useState } from "react";
import { obtenerContrato } from "../api/contratos";
import type { Cliente, Dashboard } from "../types";

/** Estado del contrato activo (dashboard) del cliente autenticado. */
export function useContrato(cliente: Cliente) {
  const [dashboard, setDashboard] = useState<Dashboard | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const cargar = useCallback(async () => {
    setError(null);
    try {
      const r = await obtenerContrato(cliente);
      if (r.ok && r.data) setDashboard(r.data);
      else setError(r.message || "No se pudo cargar la información");
    } catch {
      setError("Revisa tu conexión");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [cliente]);

  useEffect(() => {
    cargar();
  }, [cargar]);

  const refresh = useCallback(() => {
    setRefreshing(true);
    cargar();
  }, [cargar]);

  return { dashboard, loading, refreshing, error, refresh };
}
