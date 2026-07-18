import React from "react";
import { View, Text, StyleSheet } from "react-native";
import PrimaryButton from "./PrimaryButton";
import { fechaLarga } from "../utils/fecha";
import { colors, radius, spacing, fontSize, shadow } from "../theme";
import type { ProximoPago } from "../types";

export interface EstadoCreditoProps {
  proximoPago: ProximoPago;
  tiempoRestanteDias: number | null;
  onPagar: () => void;
}

/** Tarjeta de "próximo pago": chip de estado, monto, fecha y botón de pago. */
export default function EstadoCredito({ proximoPago, tiempoRestanteDias, onPagar }: EstadoCreditoProps) {
  const vencida = proximoPago?.vencida;

  return (
    <View style={[styles.card, vencida && styles.cardDanger]}>
      <View style={styles.row}>
        <Text style={styles.label}>Próximo pago</Text>
        <View style={[styles.chip, vencida ? styles.chipDanger : styles.chipWarn]}>
          <Text style={[styles.chipText, vencida ? styles.chipTextDanger : styles.chipTextWarn]}>
            {vencida ? "VENCIDA" : tiempoRestanteDias != null ? `${Math.max(0, tiempoRestanteDias)} días` : "Pendiente"}
          </Text>
        </View>
      </View>
      <Text style={styles.monto}>S/ {proximoPago.monto}</Text>
      <Text style={styles.fecha}>Vence {fechaLarga(proximoPago.fecha_vencimiento)}</Text>
      <PrimaryButton title="Pagar ahora" onPress={onPagar} />
    </View>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: colors.white, borderRadius: radius.lg, padding: spacing.lg, marginBottom: spacing.md, borderWidth: 0.5, borderColor: colors.border, ...shadow.card },
  cardDanger: { borderColor: "#FCA5A5" },
  row: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: spacing.sm },
  label: { fontSize: fontSize.sm, color: colors.textSecondary, fontWeight: "500" },
  chip: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: radius.pill },
  chipWarn: { backgroundColor: colors.warningBg },
  chipDanger: { backgroundColor: colors.dangerBg },
  chipText: { fontSize: fontSize.xs, fontWeight: "700" },
  chipTextWarn: { color: colors.warning },
  chipTextDanger: { color: colors.danger },
  monto: { fontSize: 40, fontWeight: "800", color: colors.primary, letterSpacing: -0.5 },
  fecha: { fontSize: fontSize.sm, color: colors.textSecondary, marginTop: 4, marginBottom: spacing.lg },
});
