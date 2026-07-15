// Módulo de pagos. Reemplaza a services/pagosService.js + api/wordpress.js:
// toda la lógica de creación/consulta de pago vive aquí, sobre el cliente
// HTTP único (api/client.ts). Las pantallas consumen esto a través de
// hooks/usePago.ts.

import { wpAction } from "./client";
import { WP_ACTIONS } from "../config/api";
import { crearPagoDemo, estadoPagoDemo } from "../demo/demoData";
import type { ApiResult } from "../types";

export interface Pago {
  pago_id: string;
  voucher_url: string | null;
}

export type EstadoPago = "pendiente" | "confirmado" | "expirado" | "cancelado" | "timeout";

interface CrearPagoQRResponse {
  ok: boolean;
  message?: string;
  pago_id?: string;
  voucher_url?: string | null;
}

interface EstadoPagoResponse {
  ok: boolean;
  estado?: EstadoPago;
}

export interface CrearPagoOpciones {
  demo?: boolean;
  creditoId?: string;
  monto?: string | number;
}

/** Genera el QR de pago para una cuota. En modo demo no toca la red. */
export async function crearPagoQR(cuotaId: string | number, opciones: CrearPagoOpciones = {}): Promise<ApiResult<Pago>> {
  const { demo = false, creditoId, monto } = opciones;

  if (demo) return { ok: true, data: crearPagoDemo() as Pago };

  const resp = await wpAction<CrearPagoQRResponse>(WP_ACTIONS.CREAR_PAGO_QR, {
    credito_id: creditoId ?? "",
    cuota_id: cuotaId,
    monto: monto ?? "",
  });

  if (!resp?.ok) return { ok: false, message: resp?.message || "No se pudo generar el QR" };
  return { ok: true, data: { pago_id: resp.pago_id as string, voucher_url: resp.voucher_url ?? null } };
}

/** Consulta el estado actual de un pago (usado para el polling). */
export async function consultarEstadoPago(pagoId: string, demo = false): Promise<ApiResult<{ estado: EstadoPago }>> {
  if (demo) return { ok: true, data: { estado: estadoPagoDemo() as EstadoPago } };

  const resp = await wpAction<EstadoPagoResponse>(WP_ACTIONS.ESTADO_PAGO, { pago_id: pagoId }, "GET");
  return { ok: true, data: { estado: (resp?.estado || "pendiente") as EstadoPago } };
}
