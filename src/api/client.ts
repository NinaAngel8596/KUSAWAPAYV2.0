// Único archivo que conoce Axios, la BaseURL, el timeout, los interceptors
// y el manejo de errores de red. Ninguna pantalla ni servicio debe usar
// fetch/axios directamente: todo pasa por wpAction() (o por apiClient si en
// el futuro se agregan endpoints REST directos).

import axios, { AxiosError, InternalAxiosRequestConfig } from "axios";
import { API_BASE_URL, API_TIMEOUT_MS } from "../config/api";
import { leerToken } from "../storage/secureStorage";
import { logger } from "../utils/logger";

export interface ApiError {
  ok: false;
  status: number | null;
  message: string;
}

// Axios no tipa un campo de metadata propio; se agrega así para medir
// cuánto tarda cada request (observabilidad básica, sin dependencias
// nuevas). Ver también extractAction() más abajo.
interface ConfigConMetadata extends InternalAxiosRequestConfig {
  metadata?: { startedAt: number };
}

/** Saca el nombre de la acción de WordPress (admin-ajax) de la request, ya
 * sea que haya venido por querystring (GET) o por body form-urlencoded
 * (POST) — para que los logs digan "kp_historial" y no solo una URL vacía
 * (admin-ajax.php se llama siempre igual, la acción va en el body/params). */
function extractAction(config: ConfigConMetadata): string | undefined {
  const params = config.params as Record<string, unknown> | undefined;
  if (params?.action) return String(params.action);
  if (typeof config.data === "string") {
    const match = config.data.match(/(?:^|&)action=([^&]+)/);
    if (match) return decodeURIComponent(match[1]);
  }
  return undefined;
}

export const apiClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: API_TIMEOUT_MS,
  headers: { Accept: "application/json" },
});

// Adjunta el Bearer token (si existe sesión) a toda petición saliente, y
// marca cuándo arrancó (para medir duración en el interceptor de respuesta).
apiClient.interceptors.request.use(async (config: ConfigConMetadata) => {
  const token = await leerToken();
  if (token) {
    config.headers = config.headers ?? {};
    (config.headers as Record<string, string>).Authorization = `Bearer ${token}`;
  }
  config.metadata = { startedAt: Date.now() };
  return config;
});

// Normaliza cualquier error de red/HTTP a una forma predecible: { ok, status, message }.
// De paso, esto es el único lugar por donde pasa CADA request de la app
// (ver comentario arriba del archivo) — por eso es el punto natural para
// loggear fallos de red con contexto (acción, status, duración).
apiClient.interceptors.response.use(
  (response) => {
    const config = response.config as ConfigConMetadata;
    const durationMs = config.metadata ? Date.now() - config.metadata.startedAt : undefined;
    logger.debug("wpAction ok", { action: extractAction(config), status: response.status, durationMs });
    return response;
  },
  (error: AxiosError<{ message?: string }>) => {
    const config = error.config as ConfigConMetadata | undefined;
    const durationMs = config?.metadata ? Date.now() - config.metadata.startedAt : undefined;
    const status = error.response?.status ?? null;
    const message =
      error.response?.data?.message ||
      (status ? `Error del servidor (${status})` : "No se pudo conectar. Revisa tu conexión.");

    logger.error("wpAction fallo", {
      action: config ? extractAction(config) : undefined,
      status,
      message,
      durationMs,
    });

    const apiError: ApiError = { ok: false, status, message };
    return Promise.reject(apiError);
  }
);

/**
 * Llama a una acción del proxy WordPress (admin-ajax.php?action=...).
 * Todos los endpoints actuales del backend se consumen así.
 */
export async function wpAction<T = any>(
  action: string,
  params: Record<string, string | number> = {},
  method: "GET" | "POST" = "POST"
): Promise<T> {
  if (method === "GET") {
    const { data } = await apiClient.get<T>("", { params: { action, ...params } });
    return data;
  }
  const body = new URLSearchParams({ action, ...(params as Record<string, string>) }).toString();
  const { data } = await apiClient.post<T>("", body, {
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
  });
  return data;
}

export default apiClient;
