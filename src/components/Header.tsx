import React from "react";
import { View, Image, TouchableOpacity, Text, StyleSheet } from "react-native";
import { colors, spacing } from "../theme";

export interface HeaderProps {
  onLogout?: () => void;
}

/** Header superior con el logo (variante clara) sobre fondo azul marino. */
export default function Header({ onLogout }: HeaderProps) {
  return (
    <View style={styles.header}>
      <Image source={require("../../assets/kusawa-logo-light.png")} style={styles.logo} resizeMode="contain" />
      {!!onLogout && (
        <TouchableOpacity onPress={onLogout} style={styles.logoutBtn}>
          <Text style={styles.logoutIcon}>✕</Text>
        </TouchableOpacity>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  header: { backgroundColor: colors.primary, flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingTop: 52, paddingBottom: 16, paddingHorizontal: spacing.lg },
  logo: { width: 160, height: 54 },
  logoutBtn: { padding: 8 },
  logoutIcon: { color: "rgba(255,255,255,0.5)", fontSize: 18, fontWeight: "600" },
});
