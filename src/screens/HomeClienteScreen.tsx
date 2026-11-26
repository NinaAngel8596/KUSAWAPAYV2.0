import React, { useEffect } from "react";
import {
  View, Text, StyleSheet, TouchableOpacity, Alert,
  ScrollView, RefreshControl, StatusBar,
} from "react-native";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import { useAuth } from "../context/AuthContext";
import { useContrato } from "../hooks/useContrato";
import { useNotificaciones } from "../hooks/useNotificaciones";
import Header from "../components/Header";
import EstadoCredito from "../components/EstadoCredito";
import LoadingOverlay from "../components/LoadingOverlay";
import PrimaryButton from "../components/PrimaryButton";
import { colors, radius, spacing, fontSize, shadow } from "../theme";
import type { RootStackParamList } from "../navigation/AppNavigator";

type Props = NativeStackScreenProps<RootStackParamList, "HomeCliente">;

export default function HomeClienteScreen({ route, navigation }: Props) {
  const { cliente }  = route.params;
  const { logout }   = useAuth();
  const { dashboard, loading, refreshing, error, refresh } = useContrato(cliente);
  useNotificaciones(cliente, dashboard);

  useEffect(() => {
    if (error) Alert.alert("Error", error);
  }, [error]);

  const confirmarLogout = () =>
    Alert.alert("Cerrar sesión","¿Deseas salir de tu cuenta?",[
      { text:"Cancelar", style:"cancel" },
      { text:"Salir", style:"destructive", onPress: async () => { await logout(); navigation.replace("Login"); } },
    ]);

  if (loading) return <LoadingOverlay message="Cargando tu cuenta…" />;

  if (!dashboard?.tiene_prestamo_activo) return (
    <View style={s.center}>
      <Text style={s.bigEmoji}>🎉</Text>
      <Text style={s.completadoTitle}>¡Estás al día!</Text>
      <Text style={s.completadoSub}>No tienes cuotas pendientes.</Text>
      <PrimaryButton title="Cerrar sesión" onPress={confirmarLogout} variant="outline" />
    </View>
  );

  const { tiempo_restante_dias, proximo_pago, progreso_pago, equipo } = dashboard;

  return (
    <View style={s.root}>
      <StatusBar barStyle="light-content" backgroundColor={colors.primary} />

      <Header />

      <ScrollView style={s.scroll} contentContainerStyle={s.content}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={colors.accent} colors={[colors.accent]} />}
        showsVerticalScrollIndicator={false}>

        <Text style={s.greeting}>Hola, {cliente.nombre?.split(" ")[0] || "cliente"} 👋</Text>
        {!!equipo?.marca && <Text style={s.greetingSub}>{equipo.marca} {equipo.modelo}</Text>}

        {!!proximo_pago && (
          <EstadoCredito
            proximoPago={proximo_pago}
            tiempoRestanteDias={tiempo_restante_dias}
            onPagar={() => navigation.navigate("RealizarPago", { cliente, proximoPago: proximo_pago, companyId: dashboard.companyId, onPagoExitoso: refresh })}
          />
        )}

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
  scroll:  { flex:1 },
  content: { padding:spacing.lg, paddingBottom:40 },
  greeting:    { fontSize:fontSize.xl, fontWeight:"700", color:colors.primary, marginBottom:2 },
  greetingSub: { fontSize:fontSize.sm, color:colors.textSecondary, marginBottom:spacing.lg },
  card:      { backgroundColor:colors.white, borderRadius:radius.lg, padding:spacing.lg, marginBottom:spacing.md, borderWidth:0.5, borderColor:colors.border, ...shadow.card },
  row:       { flexDirection:"row", alignItems:"center", justifyContent:"space-between", marginBottom:spacing.sm },
  cardLabel: { fontSize:fontSize.sm, color:colors.textSecondary, fontWeight:"500" },
  barra:     { height:8, backgroundColor:colors.track, borderRadius:radius.pill, overflow:"hidden", marginVertical:spacing.sm },
  barraFill: { height:"100%", backgroundColor:colors.accent, borderRadius:radius.pill },
  progresoNum:{ fontSize:fontSize.lg, fontWeight:"700", color:colors.accent },
  progresoSub:{ fontSize:fontSize.sm, color:colors.textMuted, marginBottom:spacing.md },
  btnDetalles:{ backgroundColor:colors.white, borderRadius:radius.lg, paddingVertical:16, paddingHorizontal:spacing.lg, flexDirection:"row", alignItems:"center", justifyContent:"space-between", borderWidth:0.5, borderColor:colors.border, marginBottom:spacing.md, ...shadow.card },
  btnDetallesText:{ fontSize:fontSize.md, color:colors.primary, fontWeight:"500" },
  btnDetallesArrow:{ fontSize:22, color:colors.textMuted },
  bigEmoji:       { fontSize:56, marginBottom:spacing.md },
  completadoTitle:{ fontSize:fontSize.xl, fontWeight:"700", color:colors.primary, marginBottom:spacing.sm },
  completadoSub:  { fontSize:fontSize.md, color:colors.textSecondary, textAlign:"center", marginBottom:spacing.xl },
});
