import ENV from "../config/env";

const URL = ENV.wpAjaxUrl;

async function wpGet(action, params = {}) {
  const u = new URL(URL);
  u.searchParams.set("action", action);
  Object.entries(params).forEach(([k,v]) => u.searchParams.set(k,v));
  const res = await fetch(u.toString(), { headers:{ Accept:"application/json" } });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.json();
}

async function wpPost(action, body = {}) {
  const form = new URLSearchParams({ action, ...body });
  const res = await fetch(URL, {
    method:"POST",
    headers:{ "Content-Type":"application/x-www-form-urlencoded", Accept:"application/json" },
    body: form.toString(),
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.json();
}

export const wpLoginCodigo   = (codigo)                          => wpPost("kp_login_codigo", { codigo });
export const wpGetHistorial  = (dni)                             => wpGet("kp_historial", { dni });
export const wpCrearPagoQR   = (credito_id, cuota_id, monto)    => wpPost("kp_crear_pago_qr", { credito_id, cuota_id, monto });
export const wpEstadoPago    = (pago_id)                         => wpGet("kp_estado_pago", { pago_id });
