import React from "react";
import { TouchableOpacity, Text, ActivityIndicator, StyleSheet, StyleProp, ViewStyle } from "react-native";
import { colors, radius, spacing, fontSize, shadow } from "../theme";

export type PrimaryButtonVariant = "primary" | "outline" | "ghost";

export interface PrimaryButtonProps {
  title: string;
  onPress: () => void;
  loading?: boolean;
  disabled?: boolean;
  variant?: PrimaryButtonVariant;
  color?: string;
  style?: StyleProp<ViewStyle>;
}

/**
 * Botón único para toda la app. variant="primary" (CTA principal, pill con
 * fondo naranja), "outline" (borde + texto de un color, por defecto accent)
 * o "ghost" (borde neutro, texto secundario — para acciones de cancelar).
 */
export default function PrimaryButton({
  title,
  onPress,
  loading = false,
  disabled = false,
  variant = "primary",
  color,
  style,
}: PrimaryButtonProps) {
  const isDisabled = disabled || loading;
  const outlineColor = color || colors.accent;

  return (
    <TouchableOpacity
      style={[
        styles.base,
        variant === "primary" && (isDisabled ? styles.primaryDisabled : styles.primary),
        variant === "outline" && [styles.outline, { borderColor: outlineColor }],
        variant === "ghost" && styles.ghost,
        style,
      ]}
      onPress={onPress}
      disabled={isDisabled}
      activeOpacity={0.85}
    >
      {loading ? (
        <ActivityIndicator color={variant === "primary" ? colors.white : outlineColor} />
      ) : (
        <Text
          style={[
            styles.text,
            variant === "primary" && styles.textPrimary,
            variant === "outline" && [styles.textOutline, { color: outlineColor }],
            variant === "ghost" && styles.textGhost,
          ]}
        >
          {title}
        </Text>
      )}
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  base: { borderRadius: radius.pill, alignItems: "center", justifyContent: "center", paddingHorizontal: spacing.xl },
  primary: { height: 54, backgroundColor: colors.accent, ...shadow.btn },
  primaryDisabled: { height: 54, backgroundColor: colors.disabled },
  outline: { paddingVertical: 12, borderWidth: 2, backgroundColor: "transparent" },
  ghost: { paddingVertical: 14, borderWidth: 1.5, borderColor: colors.border, backgroundColor: "transparent" },
  text: { fontSize: fontSize.lg, fontWeight: "700", letterSpacing: 0.3 },
  textPrimary: { color: colors.white },
  textOutline: { fontSize: fontSize.md, fontWeight: "600" },
  textGhost: { fontSize: fontSize.md, color: colors.textSecondary, fontWeight: "400" },
});
