import React, { useState, useEffect } from "react";
import {
  View, Text, StyleSheet, TouchableOpacity, Image, Alert,
  ActivityIndicator, ScrollView, RefreshControl, StatusBar,
} from "react-native";
import { useAuth } from "../context/AuthContext";
import { getDashboard } from "../services/clientesService";
import { fechaLarga } from "../utils/fecha";
import { colors, radius, spacing, fontSize, shadow } from "../theme";

export default function HomeClienteScreen({ route, navigation }) {
  const { cliente }           = route.params;
  const { cerrarSesion: logout } = useAuth();
  const [loading, setLoading]     = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [dashboard, setDashboard] = useState(null);

  useEffect(() => { cargar(); }, []);

  const cargar = async () => {
    try {
      const r = await getDashboard(cliente);
      if (r.ok) setDashboard(r.data);
      else Alert.alert("Error", r.message || "No se pudo cargar la información");
    } catch { Alert.alert("Error", "Revisa tu conexión"); }
    finally { setLoading(false); setRefreshing(false); }
  };

  const onRefresh = () => { setRefreshing(true); cargar(); };

  const confirmarLogout = () =>
    Alert.alert("Cerrar sesión","¿Deseas salir de tu cuenta?",[
      { text:"Cancelar", style:"cancel" },
      { text:"Salir", style:"destructive", onPress: async () => { await logout(); navigation.replace("Login"); } },
    ]);

  if (loading) return (
    <View style={s.center}>
      <ActivityIndicator size="large" color={colors.accent} />
      <Text style={s.loadingText}>Cargando tu cuenta…</Text>
    </View>
  );

  if (!dashboard?.tiene_prestamo_activo) return (
    <View style={s.center}>
      <Text style={s.bigEmoji}>🎉</Text>
      <Text style={s.completadoTitle}>¡Estás al día!</Text>
      <Text style={s.completadoSub}>{dashboard?.mensaje || "No tienes cuotas pendientes."}</Text>
      <TouchableOpacity style={s.btnOutline} onPress={confirmarLogout}>
        <Text style={s.btnOutlineText}>Cerrar sesión</Text>
      </TouchableOpacity>
    </View>
  );

  const { tiempo_restante_dias, proximo_pago, progreso_pago, equipo, resumen } = dashboard;
  const vencida = proximo_pago?.vencida;

  return (
    <View style={s.root}>
      <StatusBar barStyle="light-content" backgroundColor={colors.primary} />

      <View style={s.header}>
        <Image source={require("../../assets/kusawa-logo.png")} style={s.logo} resizeMode="contain" />
        <TouchableOpacity onPress={confirmarLogout} style={s.logoutBtn}>
          <Text style={s.logoutIcon}>✕</Text>
        </TouchableOpacity>
      </View>

      <ScrollView style={s.scroll} contentContainerStyle={s.content}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.accent} colors={[colors.accent]} />}
        showsVerticalScrollIndicator={false}>

        <Text style={s.greeting}>Hola, {cliente.nombre?.split(" ")[0] || "cliente"} 👋</Text>
        {equipo?.marca && <Text style={s.greetingSub}>{equipo.marca} {equipo.modelo}</Text>}

        {/* Próximo pago */}
        <View style={[s.card, vencida && s.cardDanger]}>
          <View style={s.row}>
            <Text style={s.cardLabel}>Próximo pago</Text>
            <View style={[s.chip, vencida ? s.chipDanger : s.chipWarn]}>
              <Text style={[s.chipText, vencida ? s.chipTextDanger : s.chipTextWarn]}>
                {vencida ? "VENCIDA" : tiempo_restante_dias != null ? `${Math.max(0,tiempo_restante_dias)} días` : "Pendiente"}
              </Text>
            </View>
          </View>
          <Text style={s.monto}>S/ {proximo_pago.monto}</Text>
          <Text style={s.fechaVence}>Vence {fechaLarga(proximo_pago.fecha_vencimiento)}</Text>
          <TouchableOpacity style={s.btnPagar} onPress={() =>
            navigation.navigate("RealizarPago",{ cliente, proximoPago:proximo_pago, onPagoExitoso:cargar })}
            activeOpacity={0.85}>
            <Text style={s.btnPagarText}>Pagar ahora</Text>
          </TouchableOpacity>
        </View>

        {/* Progreso */}
        <View style={s.card}>
          <View style={s.row}>
            <Text style={s.cardLabel}>Progreso del crédito</Text>
            <Text style={s.progresoNum}>{progreso_pago.porcentaje}%</Text>
          </View>
          <View style={s.barra}><View style={[s.barraFill,{width:`${progreso_pago.porcentaje}%`}]}/></View>
          <Text style={s.progresoSub}>{progreso_pago.pagadas} de {progreso_pago.total} cuotas pagadas</Text>
        </View>

        <TouchableOpacity style={s.btnDetalles} onPress={() => navigation.navigate("DetallesCuenta",{cliente,dashboard})} activeOpacity={0.7}>
          <Text style={s.btnDetallesText}>Ver historial de pagos</Text>
          <Text style={s.btnDetallesArrow}>›</Text>
        </TouchableOpacity>


      </ScrollView>
    </View>
  );
}

const s = StyleSheet.create({
  root:   { flex:1, backgroundColor:colors.background },
  center: { flex:1, alignItems:"center", justifyContent:"center", backgroundColor:colors.background, padding:spacing.xl },
  header: { backgroundColor:colors.primary, flexDirection:"row", alignItems:"center", justifyContent:"space-between", paddingTop:52, paddingBottom:16, paddingHorizontal:spacing.lg },
  logo:   { width:160, height:54 },
  logoutBtn: { padding:8 },
  logoutIcon:{ color:"rgba(255,255,255,0.5)", fontSize:18, fontWeight:"600" },
  scroll:  { flex:1 },
  content: { padding:spacing.lg, paddingBottom:40 },
  greeting:    { fontSize:fontSize.xl, fontWeight:"700", color:colors.primary, marginBottom:2 },
  greetingSub: { fontSize:fontSize.sm, color:colors.textSecondary, marginBottom:spacing.lg },
  card:      { backgroundColor:colors.white, borderRadius:radius.lg, padding:spacing.lg, marginBottom:spacing.md, borderWidth:0.5, borderColor:colors.border, ...shadow.card },
  cardDanger:{ borderColor:"#FCA5A5" },
  row:       { flexDirection:"row", alignItems:"center", justifyContent:"space-between", marginBottom:spacing.sm },
  cardLabel: { fontSize:fontSize.sm, color:colors.textSecondary, fontWeight:"500" },
  chip:      { paddingHorizontal:10, paddingVertical:4, borderRadius:radius.pill },
  chipWarn:  { backgroundColor:colors.warningBg },
  chipDanger:{ backgroundColor:colors.dangerBg },
  chipText:  { fontSize:fontSize.xs, fontWeight:"700" },
  chipTextWarn:  { color:colors.warning },
  chipTextDanger:{ color:colors.danger },
  monto:     { fontSize:40, fontWeight:"800", color:colors.primary, letterSpacing:-0.5 },
  fechaVence:{ fontSize:fontSize.sm, color:colors.textSecondary, marginTop:4, marginBottom:spacing.lg },
  btnPagar:  { backgroundColor:colors.accent, borderRadius:radius.pill, paddingVertical:14, alignItems:"center", ...shadow.btn },
  btnPagarText:{ color:colors.white, fontSize:fontSize.lg, fontWeight:"700" },
  barra:     { height:8, backgroundColor:colors.track, borderRadius:radius.pill, overflow:"hidden", marginVertical:spacing.sm },
  barraFill: { height:"100%", backgroundColor:colors.accent, borderRadius:radius.pill },
  progresoNum:{ fontSize:fontSize.lg, fontWeight:"700", color:colors.accent },
  progresoSub:{ fontSize:fontSize.sm, color:colors.textMuted, marginBottom:spacing.md },
  resumenRow: { flexDirection:"row", borderTopWidth:0.5, borderTopColor:colors.border, paddingTop:spacing.md },
  resumenItem:{ flex:1, alignItems:"center" },
  resumenDiv: { width:0.5, backgroundColor:colors.border },
  resumenLabel:{ fontSize:fontSize.xs, color:colors.textMuted, marginBottom:2 },
  resumenVal: { fontSize:fontSize.md, fontWeight:"700", color:colors.primary },
  btnDetalles:{ backgroundColor:colors.white, borderRadius:radius.lg, paddingVertical:16, paddingHorizontal:spacing.lg, flexDirection:"row", alignItems:"center", justifyContent:"space-between", borderWidth:0.5, borderColor:colors.border, marginBottom:spacing.md, ...shadow.card },
  btnDetallesText:{ fontSize:fontSize.md, color:colors.primary, fontWeight:"500" },
  btnDetallesArrow:{ fontSize:22, color:colors.textMuted },
  logoutLink:    { alignItems:"center", paddingVertical:spacing.md },
  logoutLinkText:{ fontSize:fontSize.sm, color:colors.textMuted },
  bigEmoji:       { fontSize:56, marginBottom:spacing.md },
  completadoTitle:{ fontSize:fontSize.xl, fontWeight:"700", color:colors.primary, marginBottom:spacing.sm },
  completadoSub:  { fontSize:fontSize.md, color:colors.textSecondary, textAlign:"center", marginBottom:spacing.xl },
  btnOutline:    { borderWidth:2, borderColor:colors.accent, borderRadius:radius.pill, paddingVertical:12, paddingHorizontal:spacing.xl },
  btnOutlineText:{ color:colors.accent, fontSize:fontSize.md, fontWeight:"600" },
  loadingText:   { marginTop:spacing.sm, color:colors.textSecondary, fontSize:fontSize.md },
});
