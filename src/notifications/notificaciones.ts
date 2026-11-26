// Único módulo que conoce expo-notifications. Ninguna pantalla, hook o
// contexto debe importar la librería directamente (mismo criterio que
// storage/secureStorage.ts con SecureStore).
//
// Hoy cubre:
//   - Recordatorios LOCALES de cuota: se programan en el teléfono a partir
//     del cronograma (no requieren servidor, Firebase ni conexión).
//   - Permiso de notificaciones y canales de Android.
//   - Obtención del Expo push token (para push remoto: promociones, etc.).
//     Si el proyecto aún no tiene Firebase (google-services.json), obtener
//     el token falla; eso se maneja devolviendo null, nunca rompe la app.

import * as Notifications from "expo-notifications";
import { Platform } from "react-native";
import Constants from "expo-constants";
import { fechaLarga } from "../utils/fecha";
import { logger } from "../utils/logger";
import {
  RECORDATORIO_DIAS_ANTES,
  RECORDATORIO_HORA,
  RECORDATORIO_MAX_CUOTAS,
} from "../config/constants";
import type { Cuota } from "../types";

export const CANAL_RECORDATORIOS = "recordatorios";
export const CANAL_PROMOCIONES = "promociones";
const PREFIJO_ID = "kp-recordatorio";

export type EstadoPermiso = "granted" | "denied" | "undetermined";

/** Qué hacer cuando llega una notificación con la app abierta: mostrarla. */
export function configurarManejadorEnPrimerPlano(): void {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: false,
      shouldSetBadge: false,
    }),
  });
}

/** En Android 8+ las notificaciones necesitan un canal; en Android 13+ el canal
 * debe existir ANTES de pedir el permiso, si no el diálogo no aparece. */
export async function crearCanalesAndroid(): Promise<void> {
  if (Platform.OS !== "android") return;
  await Notifications.setNotificationChannelAsync(CANAL_RECORDATORIOS, {
    name: "Recordatorios de pago",
    importance: Notifications.AndroidImportance.HIGH,
  });
  await Notifications.setNotificationChannelAsync(CANAL_PROMOCIONES, {
    name: "Promociones y novedades",
    importance: Notifications.AndroidImportance.DEFAULT,
  });
}

export async function estadoPermiso(): Promise<EstadoPermiso> {
  const p = await Notifications.getPermissionsAsync();
  if (p.granted) return "granted";
  return p.canAskAgain ? "undetermined" : "denied";
}

/** Dispara el diálogo del sistema. Devuelve true si quedó concedido. */
export async function pedirPermiso(): Promise<boolean> {
  await crearCanalesAndroid();
  const p = await Notifications.requestPermissionsAsync();
  return p.granted;
}

function fechaDeVencimiento(vencimiento: string | undefined, diasAntes: number): Date | null {
  if (!vencimiento) return null;
  const [y, m, d] = vencimiento.split("-").map(Number);
  if (!y || !m || !d) return null;
  // Hora local del teléfono: el cliente recibe el aviso a las RECORDATORIO_HORA.
  return new Date(y, m - 1, d - diasAntes, RECORDATORIO_HORA, 0, 0, 0);
}

function textoRecordatorio(cuota: Cuota, diasAntes: number): { title: string; body: string } {
  const monto = cuota.pendiente ?? cuota.monto;
  const montoTxt = monto ? ` por S/ ${monto}` : "";
  const vence = fechaLarga(cuota.vencimiento);
  if (diasAntes === 0) {
    return { title: "Tu cuota vence hoy", body: `Cuota #${cuota.numero}${montoTxt}. Págala hoy desde KusawaPay.` };
  }
  if (diasAntes === 1) {
    return { title: "Tu cuota vence mañana", body: `Cuota #${cuota.numero}${montoTxt} · ${vence}.` };
  }
  return { title: `Tu cuota vence en ${diasAntes} días`, body: `Cuota #${cuota.numero}${montoTxt} · ${vence}.` };
}

/**
 * Reemplaza los recordatorios programados por los que corresponden al
 * cronograma actual: las próximas RECORDATORIO_MAX_CUOTAS cuotas no pagadas,
 * a RECORDATORIO_DIAS_ANTES días de su vencimiento. Es idempotente: se puede
 * llamar cada vez que se carga el dashboard (cancela y vuelve a programar).
 * Devuelve cuántos recordatorios quedaron programados.
 */
export async function programarRecordatorios(cronograma: Cuota[]): Promise<number> {
  await cancelarRecordatorios();

  const ahora = Date.now();
  const proximas = cronograma
    .filter((c) => c.estado_app !== "pagado" && !!c.vencimiento)
    .sort((a, b) => String(a.vencimiento).localeCompare(String(b.vencimiento)))
    .slice(0, RECORDATORIO_MAX_CUOTAS);

  let programados = 0;
  for (const cuota of proximas) {
    for (const diasAntes of RECORDATORIO_DIAS_ANTES) {
      const fecha = fechaDeVencimiento(cuota.vencimiento, diasAntes);
      if (!fecha || fecha.getTime() <= ahora) continue;
      const { title, body } = textoRecordatorio(cuota, diasAntes);
      await Notifications.scheduleNotificationAsync({
        identifier: `${PREFIJO_ID}-${cuota.numero}-${diasAntes}`,
        content: { title, body, data: { tipo: "recordatorio", cuota: cuota.numero } },
        trigger: {
          type: Notifications.SchedulableTriggerInputTypes.DATE,
          date: fecha,
          channelId: CANAL_RECORDATORIOS,
        },
      });
      programados++;
    }
  }
  logger.info("recordatorios programados", { programados });
  return programados;
}

/** Cancela todos los recordatorios locales (al pagar todo o cerrar sesión). */
export async function cancelarRecordatorios(): Promise<void> {
  const pendientes = await Notifications.getAllScheduledNotificationsAsync();
  await Promise.all(
    pendientes
      .filter((n) => n.identifier.startsWith(PREFIJO_ID))
      .map((n) => Notifications.cancelScheduledNotificationAsync(n.identifier))
  );
}

/**
 * Expo push token del dispositivo, o null si no se puede obtener (permiso
 * denegado, emulador, o Firebase/FCM aún sin configurar en el build).
 */
export async function obtenerPushToken(): Promise<string | null> {
  try {
    const projectId =
      Constants.expoConfig?.extra?.eas?.projectId ?? Constants.easConfig?.projectId;
    if (!projectId) return null;
    const { data } = await Notifications.getExpoPushTokenAsync({ projectId });
    return data;
  } catch (e) {
    logger.warn("no se pudo obtener el push token", { error: String(e) });
    return null;
  }
}
