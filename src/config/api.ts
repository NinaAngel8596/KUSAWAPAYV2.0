// Configuración del cliente HTTP. Único lugar donde vive la BaseURL del
// proxy WordPress y los nombres de las acciones admin-ajax que la app conoce.
//
// Nota de migración: src/config/env.js sigue existiendo para el módulo de
// pagos (pagosService.js), que aún no fue migrado a la arquitectura V2.
// Cuando se migre api/pagos.ts (sprint futuro), env.js debe desaparecer y
// todo debe apuntar únicamente a este archivo.

export const API_BASE_URL = "https://kusawa.com.pe/wp-admin/admin-ajax.php";
export const API_TIMEOUT_MS = 15000;

export const WP_ACTIONS = {
  LOGIN_CODIGO: "kp_login_codigo",
  HISTORIAL: "kp_historial",
  CREAR_PAGO_QR: "kp_crear_pago_qr",
  ESTADO_PAGO: "kp_estado_pago",
} as const;
