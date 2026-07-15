// Único archivo que conoce Axios, la BaseURL, el timeout, los interceptors
// y el manejo de errores de red. Ninguna pantalla ni servicio debe usar
// fetch/axios directamente: todo pasa por wpAction() (o por apiClient si en
// el futuro se agregan endpoints REST directos).

import axios, { AxiosError } from "axios";
import { API_BASE_URL, API_TIMEOUT_MS } from "../config/api";
import { leerToken } from "../storage/secureStorage";

export interface ApiError {
  ok: false;
  status: number | null;
  message: string;
}

export const apiClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: API_TIMEOUT_MS,
  headers: { Accept: "application/json" },
});

// Adjunta el Bearer token (si existe sesión) a toda petición saliente.
apiClient.interceptors.request.use(async (config) => {
  const token = await leerToken();
  if (token) {
    config.headers = config.headers ?? {};
    (config.headers as Record<string, string>).Authorization = `Bearer ${token}`;
  }
  return config;
});

// Normaliza cualquier error de red/HTTP a una forma predecible: { ok, status, message }.
apiClient.interceptors.response.use(
  (response) => response,
  (error: AxiosError<{ message?: string }>) => {
    const status = error.response?.status ?? null;
    const message =
      error.response?.data?.message ||
      (status ? `Error del servidor (${status})` : "No se pudo conectar. Revisa tu conexión.");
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
