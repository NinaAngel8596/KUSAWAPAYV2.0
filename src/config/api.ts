// Configuración del cliente HTTP. Único lugar donde vive la BaseURL del
// proxy WordPress y los nombres de las acciones admin-ajax que la app conoce.
// Desde el Sprint 2, también es la única fuente de configuración de red
// (config/env.js fue retirado; api/pagos.ts ya usa este archivo).

export const API_BASE_URL = "https://kusawa.com.pe/wp-admin/admin-ajax.php";
export const API_TIMEOUT_MS = 15000;

export const WP_ACTIONS = {
  LOGIN_CODIGO: "kp_login_codigo",
  HISTORIAL: "kp_historial",
  CREAR_PAGO_QR: "kp_crear_pago_qr",
  ESTADO_PAGO: "kp_estado_pago",
  // PagoDirecto (pago real) — proxies AJAX definidos en functions.php,
  // reenvían a angel.jportales.com con X-API-Key. Ver docs/API.md.
  PAGODIRECTO_CREAR_PAGO: "kp_pagodirecto_crear_pago",
  PAGODIRECTO_CONSULTAR_PAGO: "kp_pagodirecto_consultar_pago",
  // Push remoto: registra/borra el Expo push token del dispositivo para el
  // contrato. Proxy WP -> angel.jportales.com/api/push_token.php (ver docs/API.md).
  PUSH_TOKEN_REGISTRAR: "kp_push_token_registrar",
  PUSH_TOKEN_ELIMINAR: "kp_push_token_eliminar",
} as const;
