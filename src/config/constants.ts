// Constantes globales de la aplicación.
// Nada relacionado a red o storage vive aquí — ver config/api.ts y config/storage.ts.

export const APP_NAME = "KusawaPay";
export const APP_VERSION = "1.0.0";

// Polling del estado de un pago QR (ver api/pagos.ts y hooks/usePago.ts).
export const POLL_INTERVAL_MS = 4000;
export const POLL_TIMEOUT_MS = 5 * 60 * 1000;
