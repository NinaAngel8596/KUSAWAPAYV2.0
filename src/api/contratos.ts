// Módulo de contratos. Reemplaza a services/clientesService.js: toda la
// lógica de dashboard/cronograma/historial vive aquí, y las pantallas la
// consumen a través de hooks/useContrato, useCronograma y useHistorial.

import { wpAction } from "./client";
import { WP_ACTIONS } from "../config/api";
import { esSesionDemo, demoDashboardParaEscenario, demoHistorialParaEscenario } from "../demo/demoData";
import type { ApiResult, Cliente, Cuota, Dashboard, HistorialItem } from "../types";

interface HistorialResponse {
  ok: boolean;
  found?: boolean;
  message?: string;
  ventas: Array<{
    cronograma?: Cuota[];
    resumen?: Record<string, string>;
    equipo?: { marca?: string; modelo?: string };
    historial_pagos?: Array<{
      estado_label?: string;
      monto?: string | number;
      metodo_label?: string;
      metodo?: string;
      fecha?: string;
    }>;
  }>;
}

async function fetchVenta(cliente: Cliente): Promise<ApiResult<HistorialResponse["ventas"][number]>> {
  const resp = await wpAction<HistorialResponse>(WP_ACTIONS.HISTORIAL, { dni: cliente.dni }, "GET");
  if (!resp?.ok || !resp.found) {
    return { ok: false, message: resp?.message || "No se encontró información" };
  }
  const venta = resp.ventas[cliente.venta_idx ?? 0];
  if (!venta) return { ok: false, message: "Crédito no encontrado" };
  return { ok: true, data: venta };
}

/** Estado completo del contrato: próximo pago, progreso, resumen y cronograma. */
export async function obtenerContrato(cliente: Cliente): Promise<ApiResult<Dashboard>> {
  if (esSesionDemo(cliente)) {
    return { ok: true, data: demoDashboardParaEscenario(cliente.escenario) as Dashboard };
  }

  const ventaResp = await fetchVenta(cliente);
  if (!ventaResp.ok || !ventaResp.data) return { ok: false, message: ventaResp.message };
  const venta = ventaResp.data;

  const cronograma: Cuota[] = venta.cronograma || [];
  const proximaCuota = cronograma.find((c) => c.estado_app === "pendiente" || c.estado_app === "overdue");
  const totalCuotas = cronograma.length;
  const pagadas = cronograma.filter((c) => c.estado_app === "pagado").length;
  const porcentaje = totalCuotas > 0 ? Math.round((pagadas / totalCuotas) * 100) : 0;

  let diasRestantes: number | null = null;
  if (proximaCuota?.vencimiento) {
    const [y, m, d] = proximaCuota.vencimiento.split("-").map(Number);
    diasRestantes = Math.ceil((new Date(y, m - 1, d).getTime() - Date.now()) / 86400000);
  }

  const dashboard: Dashboard = {
    tiene_prestamo_activo: !!proximaCuota,
    prestamo_completado: !proximaCuota && pagadas === totalCuotas,
    tiempo_restante_dias: diasRestantes,
    proximo_pago: proximaCuota
      ? {
          id: String(proximaCuota.numero),
          monto: parseFloat(String(proximaCuota.pendiente ?? proximaCuota.monto ?? 0)).toFixed(2),
          fecha_vencimiento: proximaCuota.vencimiento as string,
          numero: Number(proximaCuota.numero),
          vencida: proximaCuota.estado_app === "overdue",
        }
      : null,
    progreso_pago: { porcentaje, pagadas, total: totalCuotas },
    resumen: venta.resumen || {},
    equipo: venta.equipo || {},
    cronograma,
  };

  return { ok: true, data: dashboard };
}

/** Solo el cronograma de cuotas del contrato activo. */
export async function obtenerCronograma(cliente: Cliente): Promise<ApiResult<Cuota[]>> {
  const resp = await obtenerContrato(cliente);
  if (!resp.ok || !resp.data) return { ok: false, message: resp.message, data: [] };
  return { ok: true, data: resp.data.cronograma };
}

/** Historial de pagos ya confirmados/pendientes del contrato activo. */
export async function obtenerHistorial(cliente: Cliente): Promise<ApiResult<HistorialItem[]>> {
  if (esSesionDemo(cliente)) {
    return { ok: true, data: demoHistorialParaEscenario(cliente.escenario) as HistorialItem[] };
  }

  const ventaResp = await fetchVenta(cliente);
  if (!ventaResp.ok || !ventaResp.data) return { ok: false, data: [] };

  const historial: HistorialItem[] = (ventaResp.data.historial_pagos || []).map((p, i) => ({
    numero_cuota: i + 1,
    estado: p.estado_label || "Confirmado",
    monto: parseFloat(String(p.monto || 0)).toFixed(2),
    metodo_pago: p.metodo_label || p.metodo || "—",
    fecha_pago_real: p.fecha ? p.fecha.split(" ")[0] : null,
    fecha_vencimiento: null,
  }));

  return { ok: true, data: historial };
}
