// Constantes globales de la aplicación.
// Nada relacionado a red o storage vive aquí — ver config/api.ts y config/storage.ts.

export const APP_NAME = "KusawaPay";
export const APP_VERSION = "1.0.0";

// Polling del estado de un pago QR (ver api/pagos.ts y hooks/usePago.ts).
// 5s — mismo intervalo que usa kpVerificarPagoQR en la web de PagoDirecto.
export const POLL_INTERVAL_MS = 5000;
export const POLL_TIMEOUT_MS = 5 * 60 * 1000;

// Pago manual por Yape — respaldo siempre visible debajo del pago real de
// PagoDirecto en RealizarPagoScreen (mismo patrón que la web: QR primero,
// Yape como alternativa). Ver docs/ROADMAP.md, Sprint 4.
export const PAGO_INFO = {
  yapeNumero: "933881015",
  titular: "Inversiones Kusawa Import Y Export S.A.C.",
} as const;
