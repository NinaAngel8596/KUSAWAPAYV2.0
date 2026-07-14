import React, { useEffect, useState } from "react";
import { View, Text, StyleSheet, ActivityIndicator, TouchableOpacity, Alert, StatusBar } from "react-native";
import { WebView } from "react-native-webview";
import { crearPagoQR } from "../services/pagosService";
import { usePagoStatus } from "../hooks/usePagoStatus";
import { esSesionDemo } from "../demo/demoData";
import { fechaLarga } from "../utils/fecha";
import { colors, radius, spacing, fontSize, shadow } from "../theme";

export default function RealizarPagoScreen({ route, navigation }) {
  const { cliente, proximoPago, onPagoExitoso } = route.params;
  const demo = esSesionDemo(cliente);

  const [creando, setCreando]       = useState(true);
  const [voucherUrl, setVoucherUrl] = useState(null);
  const [pagoId, setPagoId]         = useState(null);
  const [error, setError]           = useState(null);

  const estado = usePagoStatus(pagoId, { activo:!!pagoId, demo });

  useEffect(() => {
    let ok = true;
    (async () => {
      try {
        const r = await crearPagoQR(proximoPago?.id, demo, { creditoId:cliente.credito_id, monto:proximoPago?.monto });
        if (!ok) return;
        if (r.ok) { setVoucherUrl(r.data.voucher_url); setPagoId(r.data.pago_id); }
        else setError(r.message || "No se pudo generar el QR");
      } catch { if (ok) setError("No se pudo generar el QR de pago"); }
      finally  { if (ok) setCreando(false); }
    })();
    return () => { ok = false; };
  }, []);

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

  if (creando) return (
    <View style={s.center}>
      <ActivityIndicator size="large" color={colors.accent}/>
      <Text style={s.creandoText}>Generando tu QR de pago…</Text>
    </View>
  );

  if (error) return (
    <View style={s.center}>
      <Text style={{fontSize:40,marginBottom:spacing.md}}>⚠️</Text>
      <Text style={s.errorText}>{error}</Text>
      <TouchableOpacity style={s.btnVolver} onPress={()=>navigation.goBack()}>
        <Text style={s.btnVolverText}>Volver</Text>
      </TouchableOpacity>
    </View>
  );

  return (
    <View style={s.root}>
      <StatusBar barStyle="light-content" backgroundColor={colors.primary}/>

      <View style={s.resumen}>
        <Text style={s.resumenLabel}>Monto a pagar</Text>
        <Text style={s.resumenMonto}>S/ {proximoPago?.monto}</Text>
        {proximoPago?.fecha_vencimiento && (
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
        ) : (
          <WebView source={{ uri:voucherUrl }} style={{flex:1}}
            startInLoadingState
            renderLoading={()=><View style={s.center}><ActivityIndicator size="large" color={colors.accent}/></View>}
          />
        )}
      </View>

      <View style={s.statusRow}>
        <ActivityIndicator color={colors.accent} size="small"/>
        <Text style={s.statusText}>Esperando confirmación del pago…</Text>
      </View>
      <Text style={s.instruccion}>Escanea el QR con tu app bancaria{"\n"}(Yape, BCP, BBVA, Interbank…)</Text>

      <TouchableOpacity style={s.btnCancelar} onPress={()=>navigation.goBack()}>
        <Text style={s.btnCancelarText}>Cancelar</Text>
      </TouchableOpacity>
    </View>
  );
}

const s = StyleSheet.create({
  root:   { flex:1, backgroundColor:colors.background, padding:spacing.lg },
  center: { flex:1, alignItems:"center", justifyContent:"center", backgroundColor:colors.background, padding:spacing.xl },
  creandoText:{ marginTop:spacing.md, color:colors.textSecondary, fontSize:fontSize.md },
  errorText:  { color:colors.danger, fontSize:fontSize.lg, textAlign:"center", marginBottom:spacing.xl },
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
  btnVolver: { borderWidth:2, borderColor:colors.primary, borderRadius:radius.pill, paddingVertical:12, paddingHorizontal:spacing.xl },
  btnVolverText:{ color:colors.primary, fontSize:fontSize.md, fontWeight:"600" },
  btnCancelar:{ paddingVertical:14, borderRadius:radius.pill, borderWidth:1.5, borderColor:colors.border, alignItems:"center" },
  btnCancelarText:{ color:colors.textSecondary, fontSize:fontSize.md },
});
