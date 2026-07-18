import React from "react";
import { View, Text, StyleSheet } from "react-native";
import { fechaCorta } from "../utils/fecha";
import { colors, radius, spacing, fontSize } from "../theme";
import type { HistorialItem } from "../types";

export interface CuotaCardProps {
  item: HistorialItem;
  isLast?: boolean;
}

/** Fila del historial de pagos. "Pagado" es la etiqueta real del backend; "Confirmado" se mantiene por compatibilidad con el modo demo. */
export default function CuotaCard({ item, isLast = false }: CuotaCardProps) {
  const ok = item.estado === "Pagado" || item.estado === "Confirmado";
  const bad = item.estado === "Vencida";

  return (
    <View style={[styles.item, isLast && styles.itemLast]}>
      <View style={styles.itemL}>
        <View style={[styles.dot, ok ? styles.dotOk : bad ? styles.dotDanger : styles.dotPend]} />
        <View>
          <Text style={styles.itemTitle}>Cuota #{item.numero_cuota}</Text>
          <Text style={styles.itemSub}>
            {ok ? `Pagado ${fechaCorta(item.fecha_pago_real)}` : `Vence ${fechaCorta(item.fecha_vencimiento)}`}
          </Text>
          {!!item.metodo_pago && item.metodo_pago !== "—" && <Text style={styles.itemMetodo}>{item.metodo_pago}</Text>}
        </View>
      </View>
      <View style={styles.itemR}>
        <Text style={styles.itemMonto}>S/ {item.monto}</Text>
        <View style={[styles.badge, ok ? styles.badgeOk : bad ? styles.badgeDanger : styles.badgePend]}>
          <Text style={[styles.badgeText, ok ? styles.btOk : bad ? styles.btDanger : styles.btPend]}>
            {ok ? "Pagada" : bad ? "Vencida" : "Pendiente"}
          </Text>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  item: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", paddingVertical: spacing.md, borderBottomWidth: 0.5, borderBottomColor: colors.border },
  itemLast: { borderBottomWidth: 0 },
  itemL: { flexDirection: "row", alignItems: "flex-start", gap: 12, flex: 1 },
  dot: { width: 10, height: 10, borderRadius: 5, marginTop: 4 },
  dotOk: { backgroundColor: colors.success },
  dotPend: { backgroundColor: colors.accent },
  dotDanger: { backgroundColor: colors.danger },
  itemTitle: { fontSize: fontSize.md, fontWeight: "600", color: colors.primary },
  itemSub: { fontSize: fontSize.sm, color: colors.textSecondary, marginTop: 2 },
  itemMetodo: { fontSize: fontSize.xs, color: colors.textMuted, marginTop: 2 },
  itemR: { alignItems: "flex-end", gap: 4 },
  itemMonto: { fontSize: fontSize.lg, fontWeight: "700", color: colors.primary },
  badge: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: radius.pill },
  badgeOk: { backgroundColor: colors.successBg },
  badgePend: { backgroundColor: colors.accentSoft },
  badgeDanger: { backgroundColor: colors.dangerBg },
  badgeText: { fontSize: fontSize.xs, fontWeight: "700" },
  btOk: { color: colors.success },
  btPend: { color: colors.accentDark },
  btDanger: { color: colors.danger },
});
