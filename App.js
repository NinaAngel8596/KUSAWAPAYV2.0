import React from "react";
import { NavigationContainer } from "@react-navigation/native";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { AuthProvider } from "./src/context/AuthContext";
import { colors } from "./src/theme";

import SplashScreen         from "./src/screens/SplashScreen";
import LoginScreen          from "./src/screens/LoginScreen";
import HomeClienteScreen    from "./src/screens/HomeClienteScreen";
import RealizarPagoScreen   from "./src/screens/RealizarPagoScreen";
import DetallesCuentaScreen from "./src/screens/DetallesCuentaScreen";

const Stack = createNativeStackNavigator();

export default function App() {
  return (
    <AuthProvider>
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
    </AuthProvider>
  );
}
