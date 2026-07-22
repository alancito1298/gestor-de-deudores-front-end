import { NavLink } from "react-router-dom";
import { ChevronLeft, ChevronRight, Router, X } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { NAV_ITEMS } from "@/components/layout/navItems";

interface SidebarProps {
  colapsada: boolean;
  onToggleColapsar: () => void;
  abierta: boolean;
  onCerrar: () => void;
}

export default function Sidebar({ colapsada, onToggleColapsar, abierta, onCerrar }: SidebarProps) {
  const { esAdmin } = useAuth();
  const items = NAV_ITEMS.filter((item) => !item.soloAdmin || esAdmin);

  return (
    <>
      {/* Overlay mobile */}
      {abierta && (
        <div className="fixed inset-0 z-40 bg-overlay lg:hidden" onClick={onCerrar} aria-hidden="true" />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-72 flex-col bg-sidebar text-faint transition-transform duration-200 lg:static lg:translate-x-0 ${
          abierta ? "translate-x-0" : "-translate-x-full"
        } ${colapsada ? "lg:w-[72px]" : "lg:w-64"}`}
      >
        <div className="flex items-center gap-2 px-4 py-5">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary">
            <Router size={18} className="text-surface" />
          </div>
          {!colapsada && <span className="truncate text-sm font-semibold text-surface">Gestión Deudores</span>}
          <button
            type="button"
            onClick={onCerrar}
            className="ml-auto rounded-md p-1 text-faint hover:text-surface lg:hidden"
            aria-label="Cerrar menú"
          >
            <X size={18} />
          </button>
        </div>

        <nav className="flex-1 space-y-1 px-3">
          {items.map((item) => (
            <NavLink
              key={item.path}
              to={item.path}
              onClick={onCerrar}
              className={({ isActive }) =>
                `flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors ${
                  isActive ? "bg-primary text-surface" : "text-faint hover:bg-surface/5 hover:text-surface"
                }`
              }
              title={colapsada ? item.label : undefined}
            >
              <item.icon size={18} className="shrink-0" />
              {!colapsada && <span className="truncate">{item.label}</span>}
            </NavLink>
          ))}
        </nav>

        <button
          type="button"
          onClick={onToggleColapsar}
          className="hidden items-center justify-center gap-2 border-t border-surface/10 px-3 py-3 text-faint hover:text-surface lg:flex"
          aria-label={colapsada ? "Expandir sidebar" : "Colapsar sidebar"}
        >
          {colapsada ? <ChevronRight size={18} /> : <ChevronLeft size={18} />}
        </button>
      </aside>
    </>
  );
}
