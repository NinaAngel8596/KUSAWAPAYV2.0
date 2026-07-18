import React, { useEffect } from "react";
import { View, Text, StyleSheet, ScrollView, Alert, TouchableOpacity, StatusBar } from "react-native";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import { useAuth } from "../context/AuthContext";
import { useHistorial } from "../hooks/useHistorial";
import LoadingOverlay from "../components/LoadingOverlay";
import EmptyState from "../components/EmptyState";
import CuotaCard from "../components/CuotaCard";
import { colors, radius, spacing, fontSize, shadow } from "../theme";
import type { RootStackParamList } from "../navigation/AppNavigator";

type Props = NativeStackScreenProps<RootStackParamList, "DetallesCuenta">;

export default function DetallesCuentaScreen({ route, navigation }: Props) {
  const { cliente, dashboard } = route.params;
  const { logout } = useAuth();
  const { historial, loading, error } = useHistorial(cliente);

  useEffect(() => {
    if (error) Alert.alert("Error", "No se pudo cargar el historial");
  }, [error]);

  const confirmarLogout = () =>
    Alert.alert("Cerrar sesión","¿Deseas salir?",[
      { text:"Cancelar", style:"cancel" },
      { text:"Salir", style:"destructive", onPress: async () => { await logout(); navigation.replace("Login"); } },
    ]);

  if (loading) return <LoadingOverlay message="Cargando historial…" />;

  return (
    <View style={s.root}>
      <StatusBar barStyle="light-content" backgroundColor={colors.primary} />
      <ScrollView contentContainerStyle={s.content} showsVerticalScrollIndicator={false}>

        {historial.length === 0 ? (
          <EmptyState message="Aún no tienes pagos registrados." />
        ) : (
          <>
          {!!dashboard?.liquidacion?.disponible && (
            <View style={s.liquidCard}>
              <View style={s.liquidLeft}>
                <Text style={s.liquidLabel}>Monto a liquidar</Text>
                <Text style={s.liquidSub}>
                  {dashboard.liquidacion.cuotasFaltantes} cuota(s) pendientes
                </Text>
              </View>
              <Text style={s.liquidMonto}>{dashboard.liquidacion.montoLabel}</Text>
            </View>
          )}

          <View style={s.card}>
            <Text style={s.cardTitle}>Historial de cuotas</Text>
            <Text style={s.cardSub}>{historial.length} cuotas en total</Text>

            {historial.map((item, i) => (
              <CuotaCard key={i} item={item} isLast={i === historial.length - 1} />
            ))}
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
  card:    { backgroundColor:colors.white, borderRadius:radius.lg, padding:spacing.lg, borderWidth:0.5, borderColor:colors.border, marginBottom:spacing.lg, ...shadow.card },
  cardTitle:{ fontSize:fontSize.xl, fontWeight:"700", color:colors.primary, marginBottom:2 },
  cardSub:  { fontSize:fontSize.sm, color:colors.textMuted, marginBottom:spacing.lg },
  logoutLink:{ alignItems:"center", paddingVertical:spacing.md },
  logoutText:{ fontSize:fontSize.sm, color:colors.textMuted },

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
