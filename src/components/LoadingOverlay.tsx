import React from "react";
import { View, Text, ActivityIndicator, StyleSheet } from "react-native";
import { colors, spacing, fontSize } from "../theme";

export interface LoadingOverlayProps {
  message?: string;
}

/** Estado de carga centrado, a pantalla completa. */
export default function LoadingOverlay({ message = "Cargando…" }: LoadingOverlayProps) {
  return (
    <View style={styles.center}>
      <ActivityIndicator size="large" color={colors.accent} />
      <Text style={styles.text}>{message}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: "center", justifyContent: "center", backgroundColor: colors.background, padding: spacing.xl },
  text: { marginTop: spacing.sm, color: colors.textSecondary, fontSize: fontSize.md },
});
