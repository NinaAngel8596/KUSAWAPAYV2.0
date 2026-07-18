import React from "react";
import { View, Text, StyleSheet } from "react-native";
import { fechaLarga } from "../utils/fecha";
import { colors, radius, spacing, fontSize, shadow } from "../theme";

/**
 * Tarjeta informativa de "liquidación": monto para cancelar el crédito de
 * una sola vez. Es distinta de la cuota próxima (EstadoCredito) — el cliente
 * puede pagar solo la cuota, o liquidar todo. Solo se muestra cuando el
 * backend indica disponible=true (no siempre aplica, ej. si falta 1 cuota).
 */
export default function LiquidacionCard({ liquidacion }) {
  if (!liquidacion?.disponible) return null;

  return (
    <View style={styles.card}>
      <View style={styles.row}>
        <Text style={styles.label}>Liquidación</Text>
        <View style={styles.chip}>
          <Text style={styles.chipText}>INFORMATIVO</Text>
        </View>
      </View>
      <View style={styles.rowBottom}>
        <View>
          <Text style={styles.subLabel}>Vence:</Text>
          <Text style={styles.fecha}>{fechaLarga(liquidacion.vencimiento)}</Text>
          {!!liquidacion.reciboNo && <Text style={styles.recibo}>N° recibo: {liquidacion.reciboNo}</Text>}
          <Text style={styles.cuotas}>{liquidacion.cuotasFaltantes} cuota(s) restantes</Text>
        </View>
        <Text style={styles.monto}>{liquidacion.montoLabel}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: colors.white, borderRadius: radius.lg, padding: spacing.lg, marginBottom: spacing.md, borderWidth: 0.5, borderColor: colors.border, ...shadow.card },
  row: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: spacing.sm },
  label: { fontSize: fontSize.sm, color: colors.textSecondary, fontWeight: "500" },
  chip: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: radius.pill, backgroundColor: colors.track },
  chipText: { fontSize: fontSize.xs, fontWeight: "700", color: colors.textMuted },
  rowBottom: { flexDirection: "row", alignItems: "flex-end", justifyContent: "space-between" },
  subLabel: { fontSize: fontSize.xs, color: colors.textMuted },
  fecha: { fontSize: fontSize.sm, fontWeight: "700", color: colors.textPrimary, marginTop: 2, marginBottom: 4 },
  recibo: { fontSize: fontSize.xs, color: colors.textMuted },
  cuotas: { fontSize: fontSize.xs, color: colors.textMuted, marginTop: 4 },
  monto: { fontSize: 22, fontWeight: "800", color: colors.textPrimary },
});
