import React from "react";
import { NavigationContainer } from "@react-navigation/native";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { colors } from "../theme";

import SplashScreen from "../screens/SplashScreen";
import LoginScreen from "../screens/LoginScreen";
import HomeClienteScreen from "../screens/HomeClienteScreen";
import RealizarPagoScreen from "../screens/RealizarPagoScreen";
import DetallesCuentaScreen from "../screens/DetallesCuentaScreen";
import type { Cliente, Dashboard, ProximoPago } from "../types";

/** Params por pantalla. Las pantallas siguen en JS, pero esto deja el
 * contrato de navegación tipado y documentado en un solo lugar. */
export type RootStackParamList = {
  Splash: undefined;
  Login: undefined;
  HomeCliente: { cliente: Cliente };
  RealizarPago: { cliente: Cliente; proximoPago: ProximoPago; companyId: number; onPagoExitoso?: () => void };
  DetallesCuenta: { cliente: Cliente; dashboard?: Dashboard };
};

const Stack = createNativeStackNavigator<RootStackParamList>();

export default function AppNavigator() {
  return (
    <NavigationContainer>
      <Stack.Navigator
        initialRouteName="Splash"
        screenOptions={{
          headerStyle: { backgroundColor: colors.primary },
          headerTintColor: colors.white,
          headerTitleStyle: { fontWeight: "700", fontSize: 17 },
          headerShadowVisible: false,
          contentStyle: { backgroundColor: colors.background },
        }}
      >
        <Stack.Screen name="Splash"          component={SplashScreen}         options={{ headerShown: false }} />
        <Stack.Screen name="Login"           component={LoginScreen}          options={{ headerShown: false }} />
        <Stack.Screen name="HomeCliente"     component={HomeClienteScreen}    options={{ headerShown: false }} />
        <Stack.Screen name="RealizarPago"    component={RealizarPagoScreen}   options={{ title: "Realizar pago" }} />
        <Stack.Screen name="DetallesCuenta"  component={DetallesCuentaScreen} options={{ title: "Historial de pagos" }} />
      </Stack.Navigator>
    </NavigationContainer>
  );
}
