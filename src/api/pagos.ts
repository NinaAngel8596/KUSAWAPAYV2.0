// Módulo de pagos — integración real con PagoDirecto (ver docs/API.md).
// El backend calcula el monto (cuota pendiente real o liquidación total);
// el cliente/frontend nunca decide el monto. Ver contrato completo de
// pagodirecto_crear_pago.php / pagodirecto_consultar_pago.php en docs/API.md.

import { wpAction } from "./client";
import { WP_ACTIONS } from "../config/api";
import { crearPagoDemo, estadoPagoDemo } from "../demo/demoData";
import type { ApiResult } from "../types";

export interface Pago {
  paymentId: number;
  paymentUrl: string | null; // null en modo demo
  referenceCode: string;
  monto: string | null; // null en modo demo
}

export type EstadoPago = "pendiente" | "confirmado" | "expirado" | "cancelado" | "timeout";
export type TipoPago = "cuota" | "liquidacion";

interface CrearPagoResponse {
  ok: boolean;
  message?: string;
  sale_id?: number;
  idoperacion?: string;
  tipo_pago?: TipoPago;
  cuota_no?: number;
  monto?: number;
  moneda?: string;
  payment_reference_code?: string;
  payment_id?: number;
  payment_token?: string;
  payment_url?: string;
  iframe_url?: string;
  estado?: string;
}

interface ConsultarPagoResponse {
  ok: boolean;
  found?: boolean;
  pago?: {
    id: number;
    sale_id: number;
    idoperacion: string;
    payment_id: number;
    payment_reference_code: string;
    payment_url: string;
    monto: number;
    deposit_channel: string;
    tipo_pago: TipoPago;
    estado_pd: string;
    estado_interno: "creado" | "pendiente" | "pagado" | "expirado" | "cancelado" | "error";
    processed_payment_id: number | null;
    processed_at: string | null;
    last_error: string | null;
  };
}

export interface CrearPagoOpciones {
  demo?: boolean;
  companyId?: number;
  tipoPago?: TipoPago;
}

/** Crea el voucher/QR de pago para una venta. En modo demo no toca la red. */
export async function crearPagoQR(saleId: number, opciones: CrearPagoOpciones = {}): Promise<ApiResult<Pago>> {
  const { demo = false, companyId = 1, tipoPago = "cuota" } = opciones;

  if (demo) return { ok: true, data: crearPagoDemo() as Pago };

  const resp = await wpAction<CrearPagoResponse>(WP_ACTIONS.PAGODIRECTO_CREAR_PAGO, {
    company_id: companyId,
    sale_id: saleId,
    tipo_pago: tipoPago,
  });

  if (!resp?.ok || !resp.payment_id) {
    return { ok: false, message: resp?.message || "No se pudo generar el pago" };
  }

  return {
    ok: true,
    data: {
      paymentId: resp.payment_id,
      paymentUrl: resp.payment_url ?? resp.iframe_url ?? null,
      referenceCode: resp.payment_reference_code ?? "",
      monto: resp.monto != null ? Number(resp.monto).toFixed(2) : null,
    },
  };
}

/**
 * Consulta el estado de un pago ya creado (polling, cada ~5s es razonable).
 * "processed_payment_id !== null" es la señal confiable de pago confirmado
 * (llega recién cuando PagoDirecto procesa el webhook), no estado_pd.
 */
export async function consultarEstadoPago(paymentId: number, demo = false): Promise<ApiResult<{ estado: EstadoPago }>> {
  if (demo) return { ok: true, data: { estado: estadoPagoDemo() as EstadoPago } };

  const resp = await wpAction<ConsultarPagoResponse>(WP_ACTIONS.PAGODIRECTO_CONSULTAR_PAGO, { payment_id: paymentId }, "GET");

  if (!resp?.ok || !resp.found || !resp.pago) {
    return { ok: true, data: { estado: "pendiente" } };
  }

  const interno = resp.pago.estado_interno;
  const confirmado = resp.pago.processed_payment_id !== null || interno === "pagado";
  const estado: EstadoPago = confirmado
    ? "confirmado"
    : interno === "expirado"
    ? "expirado"
    : interno === "cancelado"
    ? "cancelado"
    : "pendiente";

  return { ok: true, data: { estado } };
}
