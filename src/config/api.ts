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
} as const;
