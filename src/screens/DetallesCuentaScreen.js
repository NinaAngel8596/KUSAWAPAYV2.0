import React, { useState, useEffect } from "react";
import { View, Text, StyleSheet, ScrollView, ActivityIndicator, Alert, TouchableOpacity, StatusBar } from "react-native";
import { useAuth } from "../context/AuthContext";
import { getHistorialPagos } from "../services/clientesService";
import { fechaCorta } from "../utils/fecha";
import { colors, radius, spacing, fontSize, shadow } from "../theme";

export default function DetallesCuentaScreen({ route, navigation }) {
  const { cliente, dashboard }   = route.params;
  const { cerrarSesion: logout } = useAuth();
  const [historial, setHistorial] = useState([]);
  const [loading, setLoading]     = useState(true);

  useEffect(() => {
    (async () => {
      try {
        const r = await getHistorialPagos(cliente);
        if (r.ok) setHistorial(r.data);
      } catch { Alert.alert("Error","No se pudo cargar el historial"); }
      finally { setLoading(false); }
    })();
  }, []);

  const confirmarLogout = () =>
    Alert.alert("Cerrar sesión","¿Deseas salir?",[
      { text:"Cancelar", style:"cancel" },
      { text:"Salir", style:"destructive", onPress: async () => { await logout(); navigation.replace("Login"); } },
    ]);

  return (
    <View style={s.root}>
      <StatusBar barStyle="light-content" backgroundColor={colors.primary} />
      <ScrollView contentContainerStyle={s.content} showsVerticalScrollIndicator={false}>

        {loading ? (
          <View style={s.center}>
            <ActivityIndicator size="large" color={colors.accent}/>
            <Text style={s.loadingText}>Cargando historial…</Text>
          </View>
        ) : historial.length === 0 ? (
          <View style={s.center}>
            <Text style={{fontSize:48,marginBottom:spacing.md}}>📭</Text>
            <Text style={s.emptyText}>Aún no tienes pagos registrados.</Text>
          </View>
        ) : (
          <>
          {/* ── Tarjeta de monto a liquidar ── */}
          {dashboard?.resumen?.saldo && (
            <View style={s.liquidCard}>
              <View style={s.liquidLeft}>
                <Text style={s.liquidLabel}>Monto a liquidar</Text>
                <Text style={s.liquidSub}>
                  {dashboard.progreso_pago
                    ? `${dashboard.progreso_pago.total - dashboard.progreso_pago.pagadas} cuota(s) pendientes`
                    : "Saldo total restante"}
                </Text>
              </View>
              <Text style={s.liquidMonto}>S/ {dashboard.resumen.saldo}</Text>
            </View>
          )}

          <View style={s.card}>
            <Text style={s.cardTitle}>Historial de cuotas</Text>
            <Text style={s.cardSub}>{historial.length} cuotas en total</Text>

            {historial.map((p, i) => {
              const ok  = p.estado === "Confirmado";
              const bad = p.estado === "Vencida";
              return (
                <View key={i} style={[s.item, i===historial.length-1 && s.itemLast]}>
                  <View style={s.itemL}>
                    <View style={[s.dot, ok ? s.dotOk : bad ? s.dotDanger : s.dotPend]}/>
                    <View>
                      <Text style={s.itemTitle}>Cuota #{p.numero_cuota}</Text>
                      <Text style={s.itemSub}>{ok ? `Pagado ${fechaCorta(p.fecha_pago_real)}` : `Vence ${fechaCorta(p.fecha_vencimiento)}`}</Text>
                      {p.metodo_pago && p.metodo_pago!=="—" && <Text style={s.itemMetodo}>{p.metodo_pago}</Text>}
                    </View>
                  </View>
                  <View style={s.itemR}>
                    <Text style={s.itemMonto}>S/ {p.monto}</Text>
                    <View style={[s.badge, ok ? s.badgeOk : bad ? s.badgeDanger : s.badgePend]}>
                      <Text style={[s.badgeText, ok ? s.btOk : bad ? s.btDanger : s.btPend]}>
                        {ok?"Pagada":bad?"Vencida":"Pendiente"}
                      </Text>
                    </View>
                  </View>
                </View>
              );
            })}
          </View>
          </>
        )}

        <TouchableOpacity style={s.logoutLink} onPress={confirmarLogout}>
          <Text style={s.logoutText}>Cerrar sesión</Text>
        </TouchableOpacity>
      </ScrollView>
    </View>
  );
}

const s = StyleSheet.create({
  root:    { flex:1, backgroundColor:colors.background },
  content: { padding:spacing.lg, paddingBottom:48 },
  center:  { alignItems:"center", paddingVertical:60 },
  loadingText:{ marginTop:spacing.sm, color:colors.textSecondary, fontSize:fontSize.md },
  emptyText:  { color:colors.textSecondary, fontSize:fontSize.md },
  card:    { backgroundColor:colors.white, borderRadius:radius.lg, padding:spacing.lg, borderWidth:0.5, borderColor:colors.border, marginBottom:spacing.lg, ...shadow.card },
  cardTitle:{ fontSize:fontSize.xl, fontWeight:"700", color:colors.primary, marginBottom:2 },
  cardSub:  { fontSize:fontSize.sm, color:colors.textMuted, marginBottom:spacing.lg },
  item:    { flexDirection:"row", justifyContent:"space-between", alignItems:"center", paddingVertical:spacing.md, borderBottomWidth:0.5, borderBottomColor:colors.border },
  itemLast:{ borderBottomWidth:0 },
  itemL:   { flexDirection:"row", alignItems:"flex-start", gap:12, flex:1 },
  dot:     { width:10, height:10, borderRadius:5, marginTop:4 },
  dotOk:   { backgroundColor:colors.success },
  dotPend: { backgroundColor:colors.accent },
  dotDanger:{ backgroundColor:colors.danger },
  itemTitle:{ fontSize:fontSize.md, fontWeight:"600", color:colors.primary },
  itemSub:  { fontSize:fontSize.sm, color:colors.textSecondary, marginTop:2 },
  itemMetodo:{ fontSize:fontSize.xs, color:colors.textMuted, marginTop:2 },
  itemR:   { alignItems:"flex-end", gap:4 },
  itemMonto:{ fontSize:fontSize.lg, fontWeight:"700", color:colors.primary },
  badge:   { paddingHorizontal:8, paddingVertical:3, borderRadius:radius.pill },
  badgeOk:    { backgroundColor:colors.successBg },
  badgePend:  { backgroundColor:colors.accentSoft },
  badgeDanger:{ backgroundColor:colors.dangerBg },
  badgeText:{ fontSize:fontSize.xs, fontWeight:"700" },
  btOk:    { color:colors.success },
  btPend:  { color:colors.accentDark },
  btDanger:{ color:colors.danger },
  logoutLink:{ alignItems:"center", paddingVertical:spacing.md },
  logoutText:{ fontSize:fontSize.sm, color:colors.textMuted },

  // Tarjeta liquidación
  liquidCard: {
    backgroundColor: colors.primary,
    borderRadius: radius.lg,
    padding: spacing.lg,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: spacing.md,
    ...shadow.btn,
  },
  liquidLeft:  { flex: 1 },
  liquidLabel: { fontSize: fontSize.lg, fontWeight: "700", color: colors.white, marginBottom: 3 },
  liquidSub:   { fontSize: fontSize.sm, color: "rgba(255,255,255,0.65)" },
  liquidMonto: { fontSize: 28, fontWeight: "800", color: colors.accent },
});
