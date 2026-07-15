// Claves usadas en SecureStore. Ningún componente debe escribir estas
// claves directamente: siempre a través de storage/secureStorage.ts.

export const STORAGE_KEYS = {
  TOKEN: "kusawa_token",
  CLIENTE: "kusawa_cliente",
  CONTRATO_ACTIVO: "kusawa_contrato_activo",
} as const;
