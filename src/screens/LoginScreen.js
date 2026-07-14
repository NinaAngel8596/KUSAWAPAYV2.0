import React, { useState } from "react";
import {
  View, Text, TextInput, TouchableOpacity, StyleSheet,
  ActivityIndicator, Image, KeyboardAvoidingView, Platform, ScrollView,
} from "react-native";
import { useAuth } from "../context/AuthContext";
import { loginConCodigo } from "../services/authService";
import { validarCodigo } from "../utils/acceso";
import { colors, radius, spacing, fontSize, shadow } from "../theme";

export default function LoginScreen({ navigation }) {
  const { iniciarSesion } = useAuth();
  const [codigo, setCodigo]   = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError]     = useState("");
  const [focused, setFocused] = useState(false);

  const handleLogin = async () => {
    setError("");
    const v = validarCodigo(codigo);
    if (!v.ok) { setError(v.mensaje); return; }
    setLoading(true);
    try {
      const resp = await loginConCodigo(v.valor);
      if (resp.ok || resp.status) {
        await iniciarSesion({ cliente: resp.data, token: resp.token });
        navigation.replace("HomeCliente", { cliente: resp.data });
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

        <View style={[styles.inputWrap, focused && styles.inputFocused]}>
          <Text style={styles.icon}>🔑</Text>
          <TextInput
            style={styles.input}
            placeholder="Ej: KUS-7F3K-9A2D"
            placeholderTextColor={colors.textMuted}
            autoCapitalize="characters"
            autoCorrect={false}
            value={codigo}
            onChangeText={t => { setCodigo(t); setError(""); }}
            maxLength={20}
            editable={!loading}
            onFocus={() => setFocused(true)}
            onBlur={() => setFocused(false)}
            returnKeyType="go"
            onSubmitEditing={handleLogin}
          />
        </View>

        {!!error && (
          <View style={styles.errorBox}>
            <Text style={styles.errorText}>{error}</Text>
          </View>
        )}

        <TouchableOpacity style={[styles.btn, loading && styles.btnOff]} onPress={handleLogin} disabled={loading} activeOpacity={0.85}>
          {loading
            ? <ActivityIndicator color={colors.white} />
            : <Text style={styles.btnText}>Ingresar</Text>}
        </TouchableOpacity>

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

  inputWrap:    { flexDirection:"row", alignItems:"center", width:"100%", backgroundColor:colors.surfaceGray, borderRadius:radius.pill, borderWidth:1.5, borderColor:colors.border, paddingHorizontal:20, marginBottom:12, height:54 },
  inputFocused: { borderColor:colors.accent, backgroundColor:colors.white },
  icon:  { fontSize:18, marginRight:10 },
  input: { flex:1, fontSize:fontSize.md, color:colors.textPrimary, letterSpacing:1.5, height:"100%" },

  errorBox:  { width:"100%", backgroundColor:colors.dangerBg, borderRadius:radius.md, paddingHorizontal:16, paddingVertical:10, marginBottom:12 },
  errorText: { color:colors.danger, fontSize:fontSize.sm, textAlign:"center" },

  btn:    { width:"100%", height:54, backgroundColor:colors.accent, borderRadius:radius.pill, alignItems:"center", justifyContent:"center", marginBottom:28, ...shadow.btn },
  btnOff: { backgroundColor:colors.disabled, elevation:0, shadowOpacity:0 },
  btnText:{ color:colors.white, fontSize:fontSize.lg, fontWeight:"600", letterSpacing:0.3 },

  divider: { flexDirection:"row", alignItems:"center", width:"100%", marginBottom:16 },
  divLine: { flex:1, height:0.5, backgroundColor:colors.border },
  divText: { fontSize:fontSize.xs, color:colors.textMuted, marginHorizontal:12 },

  hint:    { fontSize:fontSize.sm, color:colors.textMuted, textAlign:"center", lineHeight:20, marginBottom:40 },
  version: { fontSize:fontSize.xs, color:colors.textMuted },
});
