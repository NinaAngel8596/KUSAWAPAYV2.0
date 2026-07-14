import React, { createContext, useContext, useEffect, useState } from "react";
import { KEYS, setItem, getItem, removeItem } from "../storage/secureStore";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [cliente, setCliente] = useState(null);
  const [cargando, setCargando] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        const guardado = await getItem(KEYS.CLIENTE);
        if (guardado) setCliente(guardado);
      } finally {
        setCargando(false);
      }
    })();
  }, []);

  const iniciarSesion = async ({ cliente: nuevoCliente, token }) => {
    if (token) await setItem(KEYS.TOKEN, token);
    await setItem(KEYS.CLIENTE, nuevoCliente);
    setCliente(nuevoCliente);
  };

  const cerrarSesion = async () => {
    await removeItem(KEYS.TOKEN);
    await removeItem(KEYS.CLIENTE);
    setCliente(null);
  };

  return (
    <AuthContext.Provider value={{ cliente, cargando, iniciarSesion, cerrarSesion }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth debe usarse dentro de <AuthProvider>");
  return ctx;
}
