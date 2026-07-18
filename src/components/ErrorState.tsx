import React from "react";
import { View, Text, StyleSheet } from "react-native";
import PrimaryButton from "./PrimaryButton";
import { colors, spacing, fontSize } from "../theme";

export interface ErrorStateProps {
  emoji?: string;
  message?: string;
  actionLabel?: string;
  onAction?: () => void;
}

/** Estado de error centrado, con acción opcional (ej. "Volver"/"Reintentar"). */
export default function ErrorState({ emoji = "⚠️", message, actionLabel, onAction }: ErrorStateProps) {
  return (
    <View style={styles.center}>
      <Text style={styles.emoji}>{emoji}</Text>
      <Text style={styles.text}>{message}</Text>
      {!!actionLabel && !!onAction && (
        <PrimaryButton title={actionLabel} onPress={onAction} variant="outline" color={colors.primary} />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: "center", justifyContent: "center", backgroundColor: colors.background, padding: spacing.xl },
  emoji: { fontSize: 40, marginBottom: spacing.md },
  text: { color: colors.danger, fontSize: fontSize.lg, textAlign: "center", marginBottom: spacing.xl },
});
