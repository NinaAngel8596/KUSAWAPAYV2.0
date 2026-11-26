import { useEffect } from "react";
import { Alert, Platform } from "react-native";
import {
  configurarManejadorEnPrimerPlano,
  crearCanalesAndroid,
  estadoPermiso,
  pedirPermiso,
  programarRecordatorios,
  cancelarRecordatorios,
  obtenerPushToken,
} from "../notifications/notificaciones";
import { registrarPushToken } from "../api/notificaciones";
import type { Cliente, Dashboard } from "../types";

configurarManejadorEnPrimerPlano();

/**
 * Gestiona recordatorios y push del contrato activo. Las pantallas solo
 * llaman a este hook; no conocen expo-notifications.
 *
 * - Primera vez: explica para qué sirven y recién ahí lanza el diálogo del sistema.
 * - Si el permiso está concedido: reprograma recordatorios con el cronograma
 *   actual y registra el push token en el backend (best-effort).
 * - Si se denegó: no insiste.
 */
export function useNotificaciones(cliente: Cliente, dashboard: Dashboard | null | undefined) {
  useEffect(() => {
    if (!dashboard) return;
    let vivo = true;

    (async () => {
      await crearCanalesAndroid();

      let permiso = await estadoPermiso();
      if (permiso === "undetermined") {
        const acepto = await new Promise<boolean>((resolve) =>
          Alert.alert(
            "Recordatorios de pago",
            "¿Quieres que te avisemos antes de que venza tu cuota y de nuestras promociones?",
            [
              { text: "Ahora no", style: "cancel", onPress: () => resolve(false) },
              { text: "Sí, avisarme", onPress: () => resolve(true) },
            ],
            { cancelable: false }
          )
        );
        if (!acepto) return;
        permiso = (await pedirPermiso()) ? "granted" : "denied";
      }
      if (!vivo || permiso !== "granted") return;

      if (dashboard.tiene_prestamo_activo) await programarRecordatorios(dashboard.cronograma ?? []);
      else await cancelarRecordatorios();

      const token = await obtenerPushToken();
      if (token) await registrarPushToken(cliente, token, Platform.OS);
    })().catch(() => {
      /* las notificaciones nunca deben romper la pantalla */
    });

    return () => {
      vivo = false;
    };
  }, [cliente, dashboard]);
}
