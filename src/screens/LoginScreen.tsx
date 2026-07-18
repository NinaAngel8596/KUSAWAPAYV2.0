import React, { useState } from "react";
import {
  View, Text, StyleSheet, Image, KeyboardAvoidingView, Platform, ScrollView,
} from "react-native";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import { useAuth } from "../context/AuthContext";
import { validarCodigo } from "../utils/acceso";
import PrimaryButton from "../components/PrimaryButton";
import InputCodigo from "../components/InputCodigo";
import { colors, spacing, fontSize } from "../theme";
import type { RootStackParamList } from "../navigation/AppNavigator";

type Props = NativeStackScreenProps<RootStackParamList, "Login">;

export default function LoginScreen({ navigation }: Props) {
  const { login } = useAuth();
  const [codigo, setCodigo]   = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError]     = useState("");

  const handleLogin = async () => {
    setError("");
    const v = validarCodigo(codigo);
    if (!v.ok) { setError(v.mensaje || "Código inválido"); return; }
    setLoading(true);
    try {
      const resp = await login(v.valor);
      if (resp.ok && resp.data) {
        navigation.replace("HomeCliente", { cliente: resp.data.cliente });
      } else {
        setError(resp.message || "Código no encontrado. Verifica e intenta de nuevo.");
      }
    } catch {
      setError("No se pudo conectar. Revisa tu conexión.");
    } finally { setLoading(false); }
  };

  return (
    <KeyboardAvoidingView style={styles.root} behavior={Platform.OS==="ios"?"padding":undefined}>
      <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>

        <View style={styles.logoWrap}>
          <Image source={require("../../assets/kusawa-logo.png")} style={styles.logo} resizeMode="contain" />
        </View>

        <Text style={styles.subtitle}>Ingresa el código de tu crédito</Text>

        <InputCodigo
          value={codigo}
          onChangeText={(t) => { setCodigo(t); setError(""); }}
          onSubmitEditing={handleLogin}
          editable={!loading}
        />

        {!!error && (
          <View style={styles.errorBox}>
            <Text style={styles.errorText}>{error}</Text>
          </View>
        )}

        <PrimaryButton title="Ingresar" onPress={handleLogin} loading={loading} style={styles.btn} />

        <View style={styles.divider}>
          <View style={styles.divLine} />
          <Text style={styles.divText}>¿Primera vez?</Text>
          <View style={styles.divLine} />
        </View>

        <Text style={styles.hint}>
          Tu asesor te entregó el código al cerrar tu crédito.{"\n"}
          Si no lo tienes, comunícate con él.
        </Text>

        <Text style={styles.version}>Versión 1.0.0</Text>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  root:   { flex:1, backgroundColor:colors.background },
  scroll: { flexGrow:1, alignItems:"center", justifyContent:"center", paddingHorizontal:32, paddingVertical:48 },

  logoWrap: { marginBottom:12, alignItems:"center" },
  logo:     { width:240, height:82 },

  subtitle: { fontSize:fontSize.md, color:colors.textSecondary, textAlign:"center", marginBottom:32, lineHeight:22 },

  errorBox:  { width:"100%", backgroundColor:colors.dangerBg, borderRadius:14, paddingHorizontal:16, paddingVertical:10, marginBottom:12 },
  errorText: { color:colors.danger, fontSize:fontSize.sm, textAlign:"center" },

  btn: { width:"100%", marginBottom:28 },

  divider: { flexDirection:"row", alignItems:"center", width:"100%", marginBottom:16 },
  divLine: { flex:1, height:0.5, backgroundColor:colors.border },
  divText: { fontSize:fontSize.xs, color:colors.textMuted, marginHorizontal:12 },

  hint:    { fontSize:fontSize.sm, color:colors.textMuted, textAlign:"center", lineHeight:20, marginBottom:40 },
  version: { fontSize:fontSize.xs, color:colors.textMuted },
});
