import React from "react";
import { View, Text, StyleSheet, StatusBar } from "react-native";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import { fechaLarga } from "../utils/fecha";
import PrimaryButton from "../components/PrimaryButton";
import { PAGO_INFO } from "../config/constants";
import { colors, radius, spacing, fontSize, shadow } from "../theme";
import type { RootStackParamList } from "../navigation/AppNavigator";

type Props = NativeStackScreenProps<RootStackParamList, "RealizarPago">;

/**
 * Pantalla de pago — v1 de Play Store: solo informativa (instrucciones de
 * Yape + confirmación por WhatsApp), sin WebView ni PagoDirecto real.
 * El motor real (api/pagos.ts + hooks/usePago.ts) sigue implementado y
 * probado, listo para reactivar — ver docs/ROADMAP.md.
 */
export default function RealizarPagoScreen({ route, navigation }: Props) {
  const { proximoPago } = route.params;

  return (
    <View style={s.root}>
      <StatusBar barStyle="light-content" backgroundColor={colors.primary} />

      <View style={s.resumen}>
        <Text style={s.resumenLabel}>Monto a pagar</Text>
        <Text style={s.resumenMonto}>S/ {proximoPago?.monto}</Text>
        {!!proximoPago?.fecha_vencimiento && (
          <Text style={s.resumenFecha}>
            Cuota #{proximoPago.numero} · Vence {fechaLarga(proximoPago.fecha_vencimiento)}
          </Text>
        )}
      </View>

      <Text style={s.sectionTitle}>¿Cómo realizar tu pago?</Text>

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

      <PrimaryButton title="Entendido" onPress={() => navigation.goBack()} />
    </View>
  );
}

const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background, padding: spacing.lg },
  resumen: { backgroundColor: colors.surfaceGray, borderRadius: radius.lg, padding: spacing.lg, alignItems: "center", marginBottom: spacing.lg, borderWidth: 0.5, borderColor: colors.border },
  resumenLabel: { fontSize: fontSize.sm, color: colors.textSecondary, marginBottom: 4 },
  resumenMonto: { fontSize: 44, fontWeight: "800", color: colors.primary, letterSpacing: -1 },
  resumenFecha: { fontSize: fontSize.sm, color: colors.textMuted, marginTop: 4, textAlign: "center" },
  sectionTitle: { fontSize: fontSize.lg, fontWeight: "700", color: colors.primary, marginBottom: spacing.md },
  yapeCard: { flexDirection: "row", alignItems: "center", gap: spacing.md, backgroundColor: colors.white, borderRadius: radius.lg, borderWidth: 0.5, borderColor: colors.border, padding: spacing.lg, marginBottom: spacing.lg, ...shadow.card },
  yapeIcon: { width: 48, height: 48, borderRadius: radius.md, backgroundColor: "#6c2bd9", alignItems: "center", justifyContent: "center" },
  yapeIconText: { color: colors.white, fontWeight: "800", fontSize: fontSize.md },
  yapeInfo: { flex: 1 },
  yapeLabel: { fontSize: fontSize.md, fontWeight: "700", color: colors.primary },
  yapeSub: { fontSize: fontSize.sm, color: colors.textSecondary, marginTop: 4 },
  yapeNumero: { fontSize: fontSize.xl, fontWeight: "800", color: colors.primary, marginTop: 2 },
  yapeTitular: { fontSize: fontSize.xs, color: colors.textMuted, marginTop: 4 },
  notice: { backgroundColor: "#f0fdf4", borderRadius: radius.md, borderWidth: 1, borderColor: "#bbf7d0", padding: spacing.md, marginBottom: spacing.lg },
  noticeText: { fontSize: fontSize.sm, color: "#166534", lineHeight: 20 },
});
