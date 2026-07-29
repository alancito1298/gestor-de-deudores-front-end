import { createContext, useContext, useEffect, useState } from "react";
import type { ReactNode } from "react";
import { useNavigate } from "react-router-dom";
import type { Usuario } from "@/types";
import { apiGet, apiPost, clearToken, registrarManejadorNoAutorizado, setToken } from "@/lib/api";

interface AuthContextValue {
  usuario: Usuario | null;
  esAdmin: boolean;
  sucursalId: string | null;
  cargando: boolean;
  login: (email: string, password: string) => Promise<void>;
  logout: () => void;
}

interface LoginResponse {
  token: string;
  usuario: Usuario;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const navigate = useNavigate();
  const [usuario, setUsuario] = useState<Usuario | null>(null);
  const [cargando, setCargando] = useState(true);

  useEffect(() => {
    registrarManejadorNoAutorizado(() => setUsuario(null));
  }, []);

  useEffect(() => {
    let cancelado = false;

    async function validarSesion() {
      try {
        const data = await apiGet<Usuario>("/auth/me");
        if (!cancelado) setUsuario(data);
      } catch {
        clearToken();
        if (!cancelado) setUsuario(null);
      } finally {
        if (!cancelado) setCargando(false);
      }
    }

    validarSesion();
    return () => {
      cancelado = true;
    };
  }, []);

  async function login(email: string, password: string): Promise<void> {
    const data = await apiPost<LoginResponse>("/auth/login", { email, password });
    setToken(data.token);
    setUsuario(data.usuario);
  }

  function logout(): void {
    setUsuario(null);
    clearToken();
    navigate("/login");
  }

  const value: AuthContextValue = {
    usuario,
    esAdmin: usuario?.rol === "ADMIN",
    sucursalId: usuario?.sucursalId ?? null,
    cargando,
    login,
    logout,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth debe usarse dentro de un AuthProvider");
  }
  return context;
}
