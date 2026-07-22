import { useLocation } from "react-router-dom";
import { LogOut, Menu } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import BadgeRol from "@/components/ui/BadgeRol";
import { NAV_ITEMS } from "@/components/layout/navItems";
import { sucursales } from "@/data/mock";

interface HeaderProps {
  onAbrirMenu: () => void;
}

function obtenerTitulo(pathname: string): string {
  if (pathname.endsWith("/pago")) return "Registrar pago";
  if (pathname.startsWith("/abonados/")) return "Detalle del abonado";
  const item = NAV_ITEMS.find((i) => pathname.startsWith(i.path));
  return item?.label ?? "Gestión Deudores";
}

function obtenerIniciales(nombre: string): string {
  const partes = nombre.trim().split(/\s+/);
  const primeras = partes.slice(0, 2).map((p) => p[0]?.toUpperCase() ?? "");
  return primeras.join("");
}

export default function Header({ onAbrirMenu }: HeaderProps) {
  const { usuario, logout } = useAuth();
  const location = useLocation();
  const titulo = obtenerTitulo(location.pathname);
  const sucursal = sucursales.find((s) => s.id === usuario?.sucursalId);

  if (!usuario) return null;

  return (
    <header className="flex items-center justify-between border-b border-border bg-surface px-4 py-3 lg:px-6">
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={onAbrirMenu}
          className="rounded-md p-1.5 text-muted hover:bg-surface-strong lg:hidden"
          aria-label="Abrir menú"
        >
          <Menu size={20} />
        </button>
        <h1 className="text-base font-semibold text-ink">{titulo}</h1>
      </div>

      <div className="flex items-center gap-3">
        <span className="hidden text-sm font-medium text-text sm:inline">{usuario.nombre}</span>
        <div className="hidden sm:block">
          <BadgeRol rol={usuario.rol} sucursalNombre={sucursal?.nombre} />
        </div>
        <div className="flex h-8 w-8 items-center justify-center rounded-full bg-primary-ring text-xs font-semibold text-primary-hover">
          {obtenerIniciales(usuario.nombre)}
        </div>
        <button
          type="button"
          onClick={logout}
          className="rounded-md p-1.5 text-muted hover:bg-surface-strong"
          aria-label="Cerrar sesión"
          title="Cerrar sesión"
        >
          <LogOut size={18} />
        </button>
      </div>
    </header>
  );
}
