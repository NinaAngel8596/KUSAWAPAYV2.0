import React from "react";
import { View, Text, StyleSheet } from "react-native";
import PrimaryButton from "./PrimaryButton";
import { colors, spacing, fontSize } from "../theme";

/** Estado de error centrado, con acción opcional (ej. "Volver"). */
export default function ErrorState({ emoji = "⚠️", message, actionLabel, onAction }) {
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
