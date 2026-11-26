// Registro del push token del dispositivo en el backend (vía proxy WordPress,
// igual que el resto de la app: la API Key nunca vive en el APK).
// Fallar aquí nunca debe afectar al usuario: las notificaciones remotas son un
// extra, los recordatorios locales funcionan sin esto.

import { wpAction } from "./client";
import { WP_ACTIONS } from "../config/api";
import { logger } from "../utils/logger";
import type { ApiResult, Cliente } from "../types";

export async function registrarPushToken(cliente: Cliente, pushToken: string, plataforma: string): Promise<ApiResult<null>> {
  if (cliente.demo) return { ok: true };
  try {
    const resp = await wpAction<{ ok: boolean; message?: string }>(WP_ACTIONS.PUSH_TOKEN_REGISTRAR, {
      sale_id: cliente.credito_id,
      push_token: pushToken,
      plataforma,
    });
    return { ok: !!resp?.ok, message: resp?.message };
  } catch (e) {
    logger.warn("no se pudo registrar el push token", { error: String(e) });
    return { ok: false };
  }
}

export async function eliminarPushToken(cliente: Cliente, pushToken: string): Promise<void> {
  if (cliente.demo) return;
  try {
    await wpAction(WP_ACTIONS.PUSH_TOKEN_ELIMINAR, { sale_id: cliente.credito_id, push_token: pushToken });
  } catch (e) {
    logger.warn("no se pudo eliminar el push token", { error: String(e) });
  }
}
