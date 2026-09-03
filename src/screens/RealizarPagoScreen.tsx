import React, { useEffect, useState } from "react";
import { View, Text, StyleSheet, StatusBar, ActivityIndicator, TouchableOpacity } from "react-native";
import { WebView } from "react-native-webview";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import { fechaLarga } from "../utils/fecha";
import PrimaryButton from "../components/PrimaryButton";
import LoadingOverlay from "../components/LoadingOverlay";
import { usePago } from "../hooks/usePago";
import { PAGO_INFO } from "../config/constants";
import { colors, radius, spacing, fontSize, shadow } from "../theme";
import type { RootStackParamList } from "../navigation/AppNavigator";

type Props = NativeStackScreenProps<RootStackParamList, "RealizarPago">;

const MENSAJES_ESTADO: Record<string, string> = {
  expirado: "El código de pago venció. Genera uno nuevo para continuar.",
  cancelado: "Este pago fue cancelado.",
  error: "Ocurrió un problema al procesar el pago.",
  timeout: "No detectamos tu pago a tiempo. Si ya pagaste, espera unos minutos o escribe a tu asesor.",
};

/**
 * Pantalla de pago — motor real de PagoDirecto (ver docs/API.md, Sprint 4).
 * Genera el voucher/QR vía el proxy de WordPress (nunca llama directo al
 * backend con la API Key — ver nota de seguridad en api/pagos.ts), lo
 * muestra en un WebView de pantalla completa dedicada, y hace polling del
 * estado hasta confirmar el pago. El pago manual por Yape se mantiene
 * siempre visible como respaldo, igual que en la web.
 */
export default function RealizarPagoScreen({ route, navigation }: Props) {
  const { cliente, proximoPago, companyId, onPagoExitoso } = route.params;
  const [mostrarYape, setMostrarYape] = useState(false);

  const { creando, webViewUrl, monto, estado, error } = usePago({
    demo: cliente.demo,
    saleId: Number(cliente.credito_id),
    companyId,
    tipoPago: "cuota",
  });

  const finalizado = estado === "expirado" || estado === "cancelado" || estado === "error" || estado === "timeout";

  // Si el pago se generó pero algo salió mal después, muestra el respaldo
  // de Yape automáticamente en vez de dejar al usuario frente a un WebView roto.
  useEffect(() => {
    if (finalizado || error) setMostrarYape(true);
  }, [finalizado, error]);

  useEffect(() => {
    if (estado === "confirmado") onPagoExitoso?.();
  }, [estado, onPagoExitoso]);

  const reintentar = () => navigation.replace("RealizarPago", route.params);

  return (
    <View style={s.root}>
      <StatusBar barStyle="light-content" backgroundColor={colors.primary} />

      <View style={s.resumen}>
        <Text style={s.resumenLabel}>Monto a pagar</Text>
        <Text style={s.resumenMonto}>S/ {monto ?? proximoPago?.monto}</Text>
        {!!proximoPago?.fecha_vencimiento && (
          <Text style={s.resumenFecha}>
            Cuota #{proximoPago.numero} · Vence {fechaLarga(proximoPago.fecha_vencimiento)}
          </Text>
        )}
      </View>

      {creando && <LoadingOverlay message="Generando tu código de pago…" />}

      {!creando && error && (
        <View style={s.avisoError}>
          <Text style={s.avisoErrorText}>No se pudo generar el pago automático. Puedes pagar por Yape mientras tanto.</Text>
        </View>
      )}

      {!creando && !error && estado === "confirmado" && (
        <View style={s.exito}>
          <Text style={s.exitoEmoji}>✅</Text>
          <Text style={s.exitoTitulo}>¡Pago confirmado!</Text>
          <Text style={s.exitoSub}>Tu cuota fue registrada correctamente.</Text>
          <PrimaryButton title="Volver" onPress={() => navigation.goBack()} />
        </View>
      )}

      {!creando && !error && finalizado && (
        <View style={s.avisoError}>
          <Text style={s.avisoErrorText}>{MENSAJES_ESTADO[estado] ?? "No se pudo completar el pago."}</Text>
          <TouchableOpacity onPress={reintentar} style={s.reintentarBtn}>
            <Text style={s.reintentarText}>Generar un nuevo código de pago</Text>
          </TouchableOpacity>
        </View>
      )}

      {!creando && !error && !finalizado && estado !== "confirmado" && webViewUrl && (
        <>
          <View style={s.pollingBar}>
            <ActivityIndicator size="small" color={colors.accent} />
            <Text style={s.pollingText}>Esperando la confirmación de tu pago…</Text>
          </View>
          <View style={s.webviewBox}>
            <WebView source={{ uri: webViewUrl }} startInLoadingState renderLoading={() => <LoadingOverlay message="Cargando código de pago…" />} />
          </View>
        </>
      )}

      <TouchableOpacity style={s.toggleYape} onPress={() => setMostrarYape((v) => !v)} activeOpacity={0.7}>
        <Text style={s.toggleYapeText}>{mostrarYape ? "Ocultar pago por Yape" : "¿Prefieres pagar por Yape?"}</Text>
      </TouchableOpacity>

      {mostrarYape && (
        <View style={s.yapeWrap}>
          <View style={s.yapeCard}>
            <View style={s.yapeIcon}>
              <Text style={s.yapeIconText}>Y</Text>
            </View>
            <View style={s.yapeInfo}>
              <Text style={s.yapeLabel}>Yape</Text>
              <Text style={s.yapeSub}>Yapea al número:</Text>
              <Text style={s.yapeNumero}>{PAGO_INFO.yapeNumero}</Text>
              <Text style={s.yapeTitular}>A nombre de: {PAGO_INFO.titular}</Text>
            </View>
          </View>
          <View style={s.notice}>
            <Text style={s.noticeText}>
              ✅ Una vez realizado el pago, envía tu captura de pantalla al WhatsApp de tu asesor para confirmar tu pago.
            </Text>
          </View>
        </View>
      )}
    </View>
  );
}

const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background, padding: spacing.lg },
  resumen: { backgroundColor: colors.surfaceGray, borderRadius: radius.lg, padding: spacing.md, alignItems: "center", marginBottom: spacing.sm, borderWidth: 0.5, borderColor: colors.border },
  resumenLabel: { fontSize: fontSize.sm, color: colors.textSecondary, marginBottom: 2 },
  resumenMonto: { fontSize: 34, fontWeight: "800", color: colors.primary, letterSpacing: -1 },
  resumenFecha: { fontSize: fontSize.sm, color: colors.textMuted, marginTop: 2, textAlign: "center" },

  pollingBar: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: spacing.sm, paddingVertical: spacing.sm },
  pollingText: { fontSize: fontSize.sm, color: colors.textSecondary },
  webviewBox: { flex: 1, borderRadius: radius.lg, overflow: "hidden", borderWidth: 0.5, borderColor: colors.border, marginBottom: spacing.sm, minHeight: 320 },

  avisoError: { backgroundColor: colors.dangerBg, borderRadius: radius.md, padding: spacing.md, marginBottom: spacing.md },
  avisoErrorText: { fontSize: fontSize.sm, color: colors.danger, lineHeight: 20 },
  reintentarBtn: { marginTop: spacing.sm, alignSelf: "flex-start" },
  reintentarText: { fontSize: fontSize.sm, color: colors.accentDark, fontWeight: "700" },

  exito: { flex: 1, alignItems: "center", justifyContent: "center", gap: spacing.sm },
  exitoEmoji: { fontSize: 56 },
  exitoTitulo: { fontSize: fontSize.xl, fontWeight: "800", color: colors.primary },
  exitoSub: { fontSize: fontSize.sm, color: colors.textSecondary, marginBottom: spacing.md, textAlign: "center" },

  toggleYape: { paddingVertical: spacing.sm, alignItems: "center" },
  toggleYapeText: { fontSize: fontSize.sm, color: colors.accentDark, fontWeight: "600" },
  yapeWrap: { marginTop: spacing.xs },
  yapeCard: { flexDirection: "row", alignItems: "center", gap: spacing.md, backgroundColor: colors.white, borderRadius: radius.lg, borderWidth: 0.5, borderColor: colors.border, padding: spacing.md, marginBottom: spacing.sm, ...shadow.card },
  yapeIcon: { width: 40, height: 40, borderRadius: radius.md, backgroundColor: "#6c2bd9", alignItems: "center", justifyContent: "center" },
  yapeIconText: { color: colors.white, fontWeight: "800", fontSize: fontSize.md },
  yapeInfo: { flex: 1 },
  yapeLabel: { fontSize: fontSize.md, fontWeight: "700", color: colors.primary },
  yapeSub: { fontSize: fontSize.xs, color: colors.textSecondary, marginTop: 2 },
  yapeNumero: { fontSize: fontSize.lg, fontWeight: "800", color: colors.primary, marginTop: 2 },
  yapeTitular: { fontSize: fontSize.xs, color: colors.textMuted, marginTop: 2 },
  notice: { backgroundColor: "#f0fdf4", borderRadius: radius.md, borderWidth: 1, borderColor: "#bbf7d0", padding: spacing.md },
  noticeText: { fontSize: fontSize.sm, color: "#166534", lineHeight: 20 },
});
