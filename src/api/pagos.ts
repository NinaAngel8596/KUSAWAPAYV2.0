// Módulo de pagos — integración real con PagoDirecto (ver docs/API.md).
// El backend calcula el monto (cuota pendiente real o liquidación total);
// el cliente/frontend nunca decide el monto.
//
// El APK llama a los proxies AJAX de WordPress (kp_pagodirecto_crear_pago /
// kp_pagodirecto_consultar_pago) — los mismos que ya usa la web pública —
// y NUNCA al backend real (angel.jportales.com) directamente. Decisión
// explícita: esos endpoints exigen un X-API-Key compartido con
// login_codigo.php/historial_pagos.php; incrustarlo en el APK lo dejaría
// extraíble por decompilación (jadx) y expondría también esos otros
// endpoints. Los proxies reenvían la respuesta del backend tal cual
// (wp_remote_post/get + echo del body), así que el contrato de datos de
// abajo es el mismo que expone angel.jportales.com. Ver docs/API.md.

import { wpAction } from "./client";
import { WP_ACTIONS } from "../config/api";
import { crearPagoDemo, estadoPagoDemo } from "../demo/demoData";
import type { ApiResult } from "../types";

export interface Pago {
  paymentId: number;
  paymentToken: string | null; // null en modo demo
  /** URL lista para cargar en el WebView de pantalla completa dedicada.
   * Es `payment_url`/`iframe_url` (variante iframe.payins.pagodirecto.pe),
   * la MISMA que ya usa la web dentro de un <iframe> — probada en
   * producción. Se prefirió sobre construir a mano la variante
   * api.payins.pagodirecto.pe ("HTML directo" según la guía de
   * PagoDirecto): esa URL no está confirmada con ningún ejemplo real, y
   * en la práctica devolvió "Bad Request" al probarla en el APK (ver
   * docs/CHANGELOG.md). X-Frame-Options solo bloquea que una página sea
   * EMBEBIDA dentro de un <iframe> de otro origen — no aplica cuando el
   * WebView navega directo a la URL como documento principal, así que
   * cargar iframe.payins... de esta forma no debería toparse con ese
   * bloqueo. null en modo demo. */
  webViewUrl: string | null;
  referenceCode: string;
  monto: string | null; // null en modo demo
}

export type EstadoPago = "pendiente" | "confirmado" | "expirado" | "cancelado" | "error" | "timeout";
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
    estado_pd: number;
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
      paymentToken: resp.payment_token ?? null,
      webViewUrl: resp.payment_url ?? resp.iframe_url ?? null,
      referenceCode: resp.payment_reference_code ?? "",
      monto: resp.monto != null ? Number(resp.monto).toFixed(2) : null,
    },
  };
}

/**
 * Consulta el estado de un pago ya creado (polling, cada ~5s es razonable —
 * mismo intervalo que usa la web).
 *
 * Señal de pago confirmado (verificada leyendo el código real de
 * kpVerificarPagoQR en producción, no solo la documentación): el frontend
 * en producción SOLO revisa estado_interno === "pagado". No usa
 * processed_payment_id como condición aunque el campo exista en la
 * respuesta — se sigue el mismo criterio aquí para no divergir del
 * comportamiento ya probado en la web.
 */
export async function consultarEstadoPago(paymentId: number, demo = false): Promise<ApiResult<{ estado: EstadoPago }>> {
  if (demo) return { ok: true, data: { estado: estadoPagoDemo() as EstadoPago } };

  const resp = await wpAction<ConsultarPagoResponse>(WP_ACTIONS.PAGODIRECTO_CONSULTAR_PAGO, { payment_id: paymentId }, "GET");

  if (!resp?.ok || !resp.found || !resp.pago) {
    return { ok: true, data: { estado: "pendiente" } };
  }

  const interno = resp.pago.estado_interno;
  const estado: EstadoPago =
    interno === "pagado"
      ? "confirmado"
      : interno === "expirado"
      ? "expirado"
      : interno === "cancelado"
      ? "cancelado"
      : interno === "error"
      ? "error"
      : "pendiente"; // "creado" o "pendiente" del backend → seguir el polling

  return { ok: true, data: { estado } };
}
