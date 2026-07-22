import { useState } from "react";
import type { FormEvent } from "react";
import { Navigate } from "react-router-dom";
import { Loader2, Lock, LogIn, Mail, Router } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { useToast } from "@/context/ToastContext";

export default function LoginPage() {
  const { usuario, login, cargando: cargandoSesion } = useAuth();
  const { mostrarToast } = useToast();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!cargandoSesion && usuario) {
    return <Navigate to={usuario.rol === "ADMIN" ? "/dashboard" : "/abonados"} replace />;
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setEnviando(true);
    try {
      await login(email, password);
      mostrarToast("Bienvenido/a de nuevo", "exito");
    } catch {
      setError("Email o contraseña incorrectos");
    } finally {
      setEnviando(false);
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-fondo px-4">
      <div className="w-full max-w-sm">
        <div className="mb-6 flex flex-col items-center gap-2">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary">
            <Router size={24} className="text-surface" />
          </div>
          <h1 className="text-lg font-semibold text-ink">Gestión de Deudores</h1>
          <p className="text-sm text-muted">Ingresá con tu cuenta para continuar</p>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col gap-4 rounded-xl border border-border bg-surface p-6 shadow-sm">
          <label className="flex flex-col gap-1.5 text-sm">
            <span className="font-medium text-text">Email</span>
            <div className="relative">
              <Mail size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-faint" />
              <input
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="tu.email@delco.com"
                className="w-full rounded-md border border-border py-2 pl-9 pr-3 text-sm text-text focus:border-primary-border focus:outline-none focus:ring-2 focus:ring-primary-ring"
              />
            </div>
          </label>

          <label className="flex flex-col gap-1.5 text-sm">
            <span className="font-medium text-text">Contraseña</span>
            <div className="relative">
              <Lock size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-faint" />
              <input
                type="password"
                required
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full rounded-md border border-border py-2 pl-9 pr-3 text-sm text-text focus:border-primary-border focus:outline-none focus:ring-2 focus:ring-primary-ring"
              />
            </div>
          </label>

          {error && <p className="text-sm text-error">{error}</p>}

          <button
            type="submit"
            disabled={enviando}
            className="mt-1 flex items-center justify-center gap-2 rounded-md bg-primary py-2.5 text-sm font-medium text-surface hover:bg-primary-hover disabled:opacity-60"
          >
            {enviando ? <Loader2 size={16} className="animate-spin" /> : <LogIn size={16} />}
            {enviando ? "Ingresando..." : "Ingresar"}
          </button>

          <p className="text-center text-xs text-faint">
            Demo: un email con "admin" ingresa como Administrador. Contraseña: 1234
          </p>
        </form>
      </div>
    </div>
  );
}
