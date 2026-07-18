import React from "react";
import { View, Text, StyleSheet } from "react-native";
import { colors, spacing, fontSize } from "../theme";

export interface EmptyStateProps {
  emoji?: string;
  message?: string;
}

/** Estado vacío (ej. "aún no tienes pagos registrados"). */
export default function EmptyState({ emoji = "📭", message }: EmptyStateProps) {
  return (
    <View style={styles.center}>
      <Text style={styles.emoji}>{emoji}</Text>
      <Text style={styles.text}>{message}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  center: { alignItems: "center", paddingVertical: 60 },
  emoji: { fontSize: 48, marginBottom: spacing.md },
  text: { color: colors.textSecondary, fontSize: fontSize.md },
});
