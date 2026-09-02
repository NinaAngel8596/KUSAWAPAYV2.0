// Módulo de contratos. Reemplaza a services/clientesService.js: toda la
// lógica de dashboard/cronograma/historial vive aquí, y las pantallas la
// consumen a través de hooks/useContrato, useCronograma y useHistorial.
//
// El mapeo de campos de este archivo está escrito contra la forma real de
// historial_pagos.php (no un supuesto): montos como número (no string),
// "vencida" es un booleano propio de cada cuota (estado_app solo vale
// "pendiente" o "pagado", nunca "overdue"), y la próxima cuota ya viene
// calculada por el backend en venta.resumen.proxima_cuota. Ver
// docs/API.md y docs/SECURITY.md para el contrato completo.

import { wpAction } from "./client";
import { WP_ACTIONS } from "../config/api";
import { esSesionDemo, demoDashboardParaEscenario, demoHistorialParaEscenario } from "../demo/demoData";
import type { ApiResult, Cliente, Cuota, Dashboard, HistorialItem } from "../types";

interface ProximaCuotaApi {
  numero: number;
  vencimiento: string;
  monto: number;
  pendiente: number;
  vencida: boolean;
}

interface CuotaApi {
  numero: number;
  vencimiento: string;
  monto: number;
  pendiente: number;
  estado_app: "pendiente" | "pagado";
  vencida: boolean;
}

interface HistorialPagoApi {
  fecha: string;
  monto: number;
  metodo_label?: string;
  metodo?: string;
  estado_label?: string;
}

interface LiquidacionApi {
  disponible: boolean;
  monto: number;
  monto_label: string;
  vencimiento?: string | null;
  vencimiento_texto?: string | null;
  recibo_no?: string | null;
  cuotas_faltantes?: number;
}

interface VentaApi {
  sale_id: number;
  company_id?: number;
  equipo?: { marca?: string; modelo?: string };
  resumen?: {
    saldo?: number;
    cuotas_total?: number;
    cuotas_pagadas?: number;
    proxima_cuota?: ProximaCuotaApi | null;
    // "liquidación" = cancelar el crédito de una sola vez (distinto de
    // proxima_cuota). Solo se ofrece cuando el backend decide que aplica.
    opciones_pago?: { liquidacion?: LiquidacionApi };
  };
  cronograma?: CuotaApi[];
  historial_pagos?: HistorialPagoApi[];
}

interface HistorialResponse {
  ok: boolean;
  found?: boolean;
  message?: string;
  ventas: VentaApi[];
}

/**
 * Busca la venta del cliente logueado dentro del arreglo que devuelve
 * historial_pagos.php. Se hace por sale_id (= credito_id), no por
 * posición: el orden del arreglo lo decide el backend y no es estable.
 * venta_idx queda solo como fallback si por algún motivo no hay credito_id.
 */
async function fetchVenta(cliente: Cliente): Promise<ApiResult<VentaApi>> {
  const resp = await wpAction<HistorialResponse>(WP_ACTIONS.HISTORIAL, { dni: cliente.dni }, "GET");
  if (!resp?.ok || !resp.found) {
    return { ok: false, message: resp?.message || "No se encontró información" };
  }

  const creditoId = Number(cliente.credito_id);
  const venta = Number.isFinite(creditoId)
    ? resp.ventas.find((v) => v.sale_id === creditoId)
    : undefined;

  const fallback = venta ?? resp.ventas[cliente.venta_idx ?? 0];
  if (!fallback) return { ok: false, message: "Crédito no encontrado" };
  return { ok: true, data: fallback };
}

/** Estado completo del contrato: próximo pago, progreso, resumen y cronograma. */
export async function obtenerContrato(cliente: Cliente): Promise<ApiResult<Dashboard>> {
  if (esSesionDemo(cliente)) {
    return { ok: true, data: demoDashboardParaEscenario(cliente.escenario) as Dashboard };
  }

  const ventaResp = await fetchVenta(cliente);
  if (!ventaResp.ok || !ventaResp.data) return { ok: false, message: ventaResp.message };
  const venta = ventaResp.data;

  const resumen = venta.resumen || {};
  // El backend manda monto/pendiente como número; Cuota (tipo compartido con
  // la UI) los espera como string ya formateado, igual que el resto de este
  // archivo (ver proximo_pago y resumen.saldo más abajo).
  const cronograma: Cuota[] = (venta.cronograma || []).map((c) => ({
    ...c,
    monto: Number(c.monto ?? 0).toFixed(2),
    pendiente: Number(c.pendiente ?? 0).toFixed(2),
  }));
  const proxima = resumen.proxima_cuota ?? null;
  const totalCuotas = resumen.cuotas_total ?? cronograma.length;
  const pagadas = resumen.cuotas_pagadas ?? cronograma.filter((c) => c.estado_app === "pagado").length;
  const porcentaje = totalCuotas > 0 ? Math.round((pagadas / totalCuotas) * 100) : 0;

  const liqApi = resumen.opciones_pago?.liquidacion;
  const liquidacion: Dashboard["liquidacion"] =
    liqApi && liqApi.disponible
      ? {
          disponible: true,
          monto: Number(liqApi.monto ?? 0).toFixed(2),
          montoLabel: liqApi.monto_label ?? `S/ ${Number(liqApi.monto ?? 0).toFixed(2)}`,
          vencimiento: liqApi.vencimiento ?? null,
          vencimientoTexto: liqApi.vencimiento_texto ?? null,
          reciboNo: liqApi.recibo_no ?? null,
          cuotasFaltantes: liqApi.cuotas_faltantes ?? 0,
        }
      : null;

  let diasRestantes: number | null = null;
  if (proxima?.vencimiento) {
    const [y, m, d] = proxima.vencimiento.split("-").map(Number);
    diasRestantes = Math.ceil((new Date(y, m - 1, d).getTime() - Date.now()) / 86400000);
  }

  const dashboard: Dashboard = {
    tiene_prestamo_activo: !!proxima,
    prestamo_completado: !proxima && totalCuotas > 0 && pagadas === totalCuotas,
    tiempo_restante_dias: diasRestantes,
    proximo_pago: proxima
      ? {
          id: String(proxima.numero),
          monto: Number(proxima.pendiente ?? proxima.monto ?? 0).toFixed(2),
          fecha_vencimiento: proxima.vencimiento,
          numero: Number(proxima.numero),
          vencida: !!proxima.vencida,
        }
      : null,
    progreso_pago: { porcentaje, pagadas, total: totalCuotas },
    resumen: { saldo: Number(resumen.saldo ?? 0).toFixed(2) },
    equipo: venta.equipo || {},
    cronograma,
    liquidacion,
    companyId: Number(venta.company_id ?? 1),
  };

  return { ok: true, data: dashboard };
}

/** Solo el cronograma de cuotas del contrato activo. */
export async function obtenerCronograma(cliente: Cliente): Promise<ApiResult<Cuota[]>> {
  const resp = await obtenerContrato(cliente);
  if (!resp.ok || !resp.data) return { ok: false, message: resp.message, data: [] };
  return { ok: true, data: resp.data.cronograma };
}

/**
 * Historial de pagos ya CONFIRMADOS del contrato activo (recibos reales,
 * con fecha y método de pago). No incluye cuotas pendientes ni vencidas
 * — para eso está obtenerCronograma().
 */
export async function obtenerHistorial(cliente: Cliente): Promise<ApiResult<HistorialItem[]>> {
  if (esSesionDemo(cliente)) {
    return { ok: true, data: demoHistorialParaEscenario(cliente.escenario) as HistorialItem[] };
  }

  const ventaResp = await fetchVenta(cliente);
  if (!ventaResp.ok || !ventaResp.data) return { ok: false, data: [] };

  const historial: HistorialItem[] = (ventaResp.data.historial_pagos || []).map((p, i) => ({
    numero_cuota: i + 1,
    estado: p.estado_label || "Pagado",
    monto: Number(p.monto || 0).toFixed(2),
    metodo_pago: p.metodo_label || p.metodo || "—",
    fecha_pago_real: p.fecha ? p.fecha.split(" ")[0] : null,
    fecha_vencimiento: null,
  }));

  return { ok: true, data: historial };
}
