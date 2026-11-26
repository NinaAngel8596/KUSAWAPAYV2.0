// Constantes globales de la aplicación.
// Nada relacionado a red o storage vive aquí — ver config/api.ts y config/storage.ts.

export const APP_NAME = "KusawaPay";
export const APP_VERSION = "1.0.0";

// Polling del estado de un pago QR (ver api/pagos.ts y hooks/usePago.ts).
// 5s — mismo intervalo que usa kpVerificarPagoQR en la web de PagoDirecto.
// A propósito no hay un POLL_TIMEOUT: el voucher de PagoDirecto puede
// seguir siendo válido más tiempo del que el usuario deje esta pantalla
// abierta; es el backend (estado_interno) quien decide cuándo expira,
// no un límite inventado del lado de la app. Ver docs/CHANGELOG.md.
export const POLL_INTERVAL_MS = 5000;

// Recordatorios locales de cuota (ver notifications/notificaciones.ts).
// Se programan en el teléfono: días antes del vencimiento, a esta hora local.
export const RECORDATORIO_DIAS_ANTES = [3, 1, 0] as const;
export const RECORDATORIO_HORA = 9;
// Solo las próximas N cuotas no pagadas (evita programar todo el cronograma).
export const RECORDATORIO_MAX_CUOTAS = 3;

// Pago manual por Yape — respaldo siempre visible debajo del pago real de
// PagoDirecto en RealizarPagoScreen (mismo patrón que la web: QR primero,
// Yape como alternativa). Ver docs/ROADMAP.md, Sprint 4.
export const PAGO_INFO = {
  yapeNumero: "933881015",
  titular: "Inversiones Kusawa Import Y Export S.A.C.",
} as const;
