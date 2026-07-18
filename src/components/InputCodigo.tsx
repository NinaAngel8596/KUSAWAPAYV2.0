import React, { useState } from "react";
import { View, TextInput, Text, StyleSheet } from "react-native";
import { colors, radius, fontSize } from "../theme";

export interface InputCodigoProps {
  value: string;
  onChangeText: (texto: string) => void;
  onSubmitEditing?: () => void;
  editable?: boolean;
  placeholder?: string;
}

/** Input estilizado para el código de acceso del contrato (login). */
export default function InputCodigo({
  value,
  onChangeText,
  onSubmitEditing,
  editable = true,
  placeholder = "Ej: KUS-7F3K-9A2D",
}: InputCodigoProps) {
  const [focused, setFocused] = useState(false);

  return (
    <View style={[styles.wrap, focused && styles.focused]}>
      <Text style={styles.icon}>🔑</Text>
      <TextInput
        style={styles.input}
        placeholder={placeholder}
        placeholderTextColor={colors.textMuted}
        autoCapitalize="characters"
        autoCorrect={false}
        value={value}
        onChangeText={onChangeText}
        maxLength={20}
        editable={editable}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        returnKeyType="go"
        onSubmitEditing={onSubmitEditing}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flexDirection: "row", alignItems: "center", width: "100%", backgroundColor: colors.surfaceGray, borderRadius: radius.pill, borderWidth: 1.5, borderColor: colors.border, paddingHorizontal: 20, marginBottom: 12, height: 54 },
  focused: { borderColor: colors.accent, backgroundColor: colors.white },
  icon: { fontSize: 18, marginRight: 10 },
  input: { flex: 1, fontSize: fontSize.md, color: colors.textPrimary, letterSpacing: 1.5, height: "100%" },
});
