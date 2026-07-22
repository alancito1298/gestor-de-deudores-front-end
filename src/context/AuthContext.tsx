import { createContext, useContext, useEffect, useState } from "react";
import type { ReactNode } from "react";
import { useNavigate } from "react-router-dom";
import type { Rol, Usuario } from "@/types";

interface AuthContextValue {
  usuario: Usuario | null;
  esAdmin: boolean;
  sucursalId: string | null;
  cargando: boolean;
  login: (email: string, password: string) => Promise<void>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

const STORAGE_KEY = "gestion-deudores:usuario";

function construirUsuarioMock(email: string): Usuario {
  const esAdmin = email.toLowerCase().includes("admin");

  if (esAdmin) {
    return {
      id: "u-admin",
      nombre: "Daniel Delfino",
      email,
      rol: "ADMIN" as Rol,
      sucursalId: null,
      activo: true,
    };
  }

  return {
    id: "u-cobranza-1",
    nombre: "María García",
    email,
    rol: "COBRANZA" as Rol,
    sucursalId: "1",
    activo: true,
  };
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const navigate = useNavigate();
  const [usuario, setUsuario] = useState<Usuario | null>(null);
  const [cargando, setCargando] = useState(true);

  useEffect(() => {
    const guardado = localStorage.getItem(STORAGE_KEY);
    if (guardado) {
      try {
        setUsuario(JSON.parse(guardado) as Usuario);
      } catch {
        localStorage.removeItem(STORAGE_KEY);
      }
    }
    setCargando(false);
  }, []);

  async function login(email: string, password: string): Promise<void> {
    await new Promise((resolve) => setTimeout(resolve, 800));

    if (password !== "1234") {
      throw new Error("Credenciales inválidas");
    }

    const nuevoUsuario = construirUsuarioMock(email);
    setUsuario(nuevoUsuario);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(nuevoUsuario));
  }

  function logout(): void {
    setUsuario(null);
    localStorage.removeItem(STORAGE_KEY);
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
