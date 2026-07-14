import React, { useEffect } from "react";
import { View, Image, StyleSheet, ActivityIndicator } from "react-native";
import { useAuth } from "../context/AuthContext";
import { colors } from "../theme";

export default function SplashScreen({ navigation }) {
  const { cliente, cargando } = useAuth();
  useEffect(() => {
    if (cargando) return;
    const t = setTimeout(() =>
      navigation.replace(cliente ? "HomeCliente" : "Login", cliente ? { cliente } : undefined), 900);
    return () => clearTimeout(t);
  }, [cargando, cliente]);

  return (
    <View style={styles.root}>
      <Image source={require("../../assets/kusawa-logo.png")} style={styles.logo} resizeMode="contain" />
      <ActivityIndicator color={colors.accent} size="small" style={styles.loader} />
    </View>
  );
}

const styles = StyleSheet.create({
  root:   { flex:1, backgroundColor:colors.background, alignItems:"center", justifyContent:"center" },
  logo:   { width:240, height:82 },
  loader: { marginTop:48 },
});
