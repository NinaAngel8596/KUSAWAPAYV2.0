// Módulo de autenticación. La pantalla de Login (y AuthContext) solo
// deben hablar con este archivo — nunca con wpAction/SecureStore directamente.

import { wpAction } from "./client";
import { WP_ACTIONS } from "../config/api";
import {
  guardarToken,
  guardarCliente,
  guardarContrato,
  leerCliente,
  leerContrato,
  leerToken,
  eliminarSesion,
} from "../storage/secureStorage";
import { esCodigoDemo, demoClienteParaCodigo } from "../demo/demoData";
import { cancelarRecordatorios } from "../notifications/notificaciones";
import type { ApiResult, Cliente, ContratoActivo, SesionLogin } from "../types";

interface LoginCodigoResponse {
  ok: boolean;
  message?: string;
  data?: Cliente;
  token?: string;
}

async function persistirSesion(sesion: SesionLogin): Promise<void> {
  if (sesion.token) await guardarToken(sesion.token);
  await guardarCliente(sesion.cliente);
  await guardarContrato(sesion.contratoActivo);
}

/**
 * Inicia sesión con el codigo_acceso del contrato (no con DNI).
 * En modo demo, no llega a tocar el backend.
 */
export async function login(codigoAcceso: string): Promise<ApiResult<SesionLogin>> {
  if (esCodigoDemo(codigoAcceso)) {
    const cliente = demoClienteParaCodigo(codigoAcceso) as Cliente;
    const contratoActivo: ContratoActivo = { credito_id: cliente.credito_id, venta_idx: cliente.venta_idx };
    const sesion: SesionLogin = { cliente, contratoActivo, token: "demo-token" };
    await persistirSesion(sesion);
    return { ok: true, data: sesion };
  }

  const resp = await wpAction<LoginCodigoResponse>(WP_ACTIONS.LOGIN_CODIGO, { codigo: codigoAcceso });
  if (!resp?.ok || !resp.data) {
    return { ok: false, message: resp?.message || "Código inválido o crédito no encontrado" };
  }

  const cliente = resp.data;
  const contratoActivo: ContratoActivo = { credito_id: cliente.credito_id, venta_idx: cliente.venta_idx ?? 0 };
  const sesion: SesionLogin = { cliente, contratoActivo, token: resp.token ?? null };

  await persistirSesion(sesion);
  return { ok: true, data: sesion };
}

/** Cierra sesión y borra todo lo persistido en SecureStore. */
export async function logout(): Promise<void> {
  // Sin sesión no tiene sentido seguir recordando cuotas de ese contrato.
  try {
    await cancelarRecordatorios();
  } catch {
    /* no debe impedir cerrar sesión */
  }
  await eliminarSesion();
}

/** Restaura la sesión guardada (usado al abrir la app). */
export async function me(): Promise<ApiResult<SesionLogin>> {
  const [cliente, contratoActivo, token] = await Promise.all([
    leerCliente<Cliente>(),
    leerContrato<ContratoActivo>(),
    leerToken(),
  ]);
  if (!cliente) return { ok: false, message: "No hay sesión activa" };
  return { ok: true, data: { cliente, contratoActivo: contratoActivo as ContratoActivo, token } };
}
