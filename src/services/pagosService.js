import { wpCrearPagoQR, wpEstadoPago } from "../api/wordpress";
import { crearPagoDemo, estadoPagoDemo } from "../demo/demoData";

export async function crearPagoQR(cuotaId, demo = false, extra = {}) {
  if (demo) return { ok: true, data: crearPagoDemo() };
  const resp = await wpCrearPagoQR(extra.creditoId, cuotaId, extra.monto);
  if (!resp.ok) throw new Error(resp.message || "No se pudo generar el QR");
  return { ok: true, data: { pago_id: resp.pago_id, voucher_url: resp.voucher_url } };
}

export async function consultarEstadoPago(pagoId, demo = false) {
  if (demo) return { ok: true, data: { estado: estadoPagoDemo() } };
  const resp = await wpEstadoPago(pagoId);
  return { ok: true, data: { estado: resp.estado || "pendiente" } };
}
