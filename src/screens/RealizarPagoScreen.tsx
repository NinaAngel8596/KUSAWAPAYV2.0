import React, { useEffect } from "react";
import { View, Text, StyleSheet, ActivityIndicator, Alert, StatusBar } from "react-native";
import { WebView } from "react-native-webview";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import { usePago } from "../hooks/usePago";
import { esSesionDemo } from "../demo/demoData";
import { fechaLarga } from "../utils/fecha";
import LoadingOverlay from "../components/LoadingOverlay";
import ErrorState from "../components/ErrorState";
import PrimaryButton from "../components/PrimaryButton";
import { colors, radius, spacing, fontSize, shadow } from "../theme";
import type { RootStackParamList } from "../navigation/AppNavigator";

type Props = NativeStackScreenProps<RootStackParamList, "RealizarPago">;

export default function RealizarPagoScreen({ route, navigation }: Props) {
  const { cliente, proximoPago, onPagoExitoso } = route.params;
  const demo = esSesionDemo(cliente);

  const { creando, voucherUrl, estado, error } = usePago(proximoPago?.id, {
    demo,
    creditoId: cliente.credito_id,
    monto: proximoPago?.monto,
  });

  useEffect(() => {
    if (estado === "confirmado") {
      onPagoExitoso?.();
      Alert.alert("✅ ¡Pago confirmado!","Tu pago se registró correctamente.",[
        { text:"Listo", onPress:()=>navigation.goBack() },
      ]);
    } else if (estado === "expirado" || estado === "cancelado") {
      Alert.alert("Pago no completado","El QR venció o fue cancelado. Genera uno nuevo.",[
        { text:"OK", onPress:()=>navigation.goBack() },
      ]);
    }
  }, [estado]);

  if (creando) return <LoadingOverlay message="Generando tu QR de pago…" />;

  if (error) return (
    <ErrorState message={error} actionLabel="Volver" onAction={() => navigation.goBack()} />
  );

  return (
    <View style={s.root}>
      <StatusBar barStyle="light-content" backgroundColor={colors.primary}/>

      <View style={s.resumen}>
        <Text style={s.resumenLabel}>Monto a pagar</Text>
        <Text style={s.resumenMonto}>S/ {proximoPago?.monto}</Text>
        {!!proximoPago?.fecha_vencimiento && (
          <Text style={s.resumenFecha}>
            Cuota #{proximoPago.numero} · Vence {fechaLarga(proximoPago.fecha_vencimiento)}
          </Text>
        )}
      </View>

      <View style={s.qrCard}>
        {demo ? (
          <View style={s.demoBox}>
            <View style={s.demoQr}><Text style={s.demoQrText}>QR</Text></View>
            <Text style={s.demoLabel}>Modo demostración</Text>
            <Text style={s.demoSub}>El pago se confirmará automáticamente en 5 segundos.</Text>
          </View>
        ) : voucherUrl ? (
          <WebView source={{ uri: voucherUrl }} style={{flex:1}}
            startInLoadingState
            renderLoading={()=><View style={s.center}><ActivityIndicator size="large" color={colors.accent}/></View>}
          />
        ) : (
          <View style={s.center}><ActivityIndicator size="large" color={colors.accent}/></View>
        )}
      </View>

      <View style={s.statusRow}>
        <ActivityIndicator color={colors.accent} size="small"/>
        <Text style={s.statusText}>Esperando confirmación del pago…</Text>
      </View>
      <Text style={s.instruccion}>Escanea el QR con tu app bancaria{"\n"}(Yape, BCP, BBVA, Interbank…)</Text>

      <PrimaryButton title="Cancelar" onPress={()=>navigation.goBack()} variant="ghost" />
    </View>
  );
}

const s = StyleSheet.create({
  root:   { flex:1, backgroundColor:colors.background, padding:spacing.lg },
  center: { flex:1, alignItems:"center", justifyContent:"center", backgroundColor:colors.background, padding:spacing.xl },
  resumen:     { backgroundColor:colors.surfaceGray, borderRadius:radius.lg, padding:spacing.lg, alignItems:"center", marginBottom:spacing.md, borderWidth:0.5, borderColor:colors.border },
  resumenLabel:{ fontSize:fontSize.sm, color:colors.textSecondary, marginBottom:4 },
  resumenMonto:{ fontSize:44, fontWeight:"800", color:colors.primary, letterSpacing:-1 },
  resumenFecha:{ fontSize:fontSize.sm, color:colors.textMuted, marginTop:4, textAlign:"center" },
  qrCard: { flex:1, backgroundColor:colors.white, borderRadius:radius.lg, overflow:"hidden", borderWidth:0.5, borderColor:colors.border, marginBottom:spacing.md, ...shadow.card },
  demoBox:{ flex:1, alignItems:"center", justifyContent:"center", padding:spacing.xl },
  demoQr: { width:140, height:140, borderRadius:radius.lg, borderWidth:2, borderStyle:"dashed", borderColor:colors.accent, alignItems:"center", justifyContent:"center", marginBottom:spacing.lg },
  demoQrText:{ fontSize:36, fontWeight:"800", color:colors.accent, letterSpacing:4 },
  demoLabel: { fontSize:fontSize.lg, fontWeight:"600", color:colors.primary },
  demoSub:   { fontSize:fontSize.sm, color:colors.textSecondary, textAlign:"center", marginTop:spacing.sm },
  statusRow: { flexDirection:"row", alignItems:"center", justifyContent:"center", gap:spacing.sm, marginBottom:spacing.sm },
  statusText:{ color:colors.textSecondary, fontSize:fontSize.sm },
  instruccion:{ fontSize:fontSize.sm, color:colors.textMuted, textAlign:"center", lineHeight:20, marginBottom:spacing.md },
});
