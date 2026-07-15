import React, { createContext, useContext, useEffect, useState, ReactNode } from "react";
import { login as apiLogin, logout as apiLogout, me as apiMe } from "../api/auth";
import type { ApiResult, Cliente, ContratoActivo, SesionLogin } from "../types";

interface AuthContextValue {
  token: string | null;
  cliente: Cliente | null;
  contratoActivo: ContratoActivo | null;
  loading: boolean;
  login: (codigoAcceso: string) => Promise<ApiResult<SesionLogin>>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

// El contexto solo guarda estado de sesión (token, cliente, contratoActivo,
// loading). Toda la lógica de red/almacenamiento vive en api/auth.ts.
export function AuthProvider({ children }: { children: ReactNode }) {
  const [token, setToken] = useState<string | null>(null);
  const [cliente, setCliente] = useState<Cliente | null>(null);
  const [contratoActivo, setContratoActivo] = useState<ContratoActivo | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        const resp = await apiMe();
        if (resp.ok && resp.data) {
          setCliente(resp.data.cliente);
          setContratoActivo(resp.data.contratoActivo);
          setToken(resp.data.token);
        }
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const login: AuthContextValue["login"] = async (codigoAcceso) => {
    const resp = await apiLogin(codigoAcceso);
    if (resp.ok && resp.data) {
      setCliente(resp.data.cliente);
      setContratoActivo(resp.data.contratoActivo);
      setToken(resp.data.token);
    }
    return resp;
  };

  const logout = async () => {
    await apiLogout();
    setCliente(null);
    setContratoActivo(null);
    setToken(null);
  };

  return (
    <AuthContext.Provider value={{ token, cliente, contratoActivo, loading, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth debe usarse dentro de <AuthProvider>");
  return ctx;
}
