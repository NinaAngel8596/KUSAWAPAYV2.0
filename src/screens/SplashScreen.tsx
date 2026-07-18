import React, { useEffect } from "react";
import { View, Image, StyleSheet, ActivityIndicator } from "react-native";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import { useAuth } from "../context/AuthContext";
import { colors } from "../theme";
import type { RootStackParamList } from "../navigation/AppNavigator";

type Props = NativeStackScreenProps<RootStackParamList, "Splash">;

export default function SplashScreen({ navigation }: Props) {
  const { cliente, loading } = useAuth();

  useEffect(() => {
    if (loading) return;
    const t = setTimeout(() => {
      if (cliente) navigation.replace("HomeCliente", { cliente });
      else navigation.replace("Login");
    }, 900);
    return () => clearTimeout(t);
  }, [loading, cliente]);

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
