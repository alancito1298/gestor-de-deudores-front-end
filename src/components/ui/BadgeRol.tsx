import type { Rol } from "@/types";

interface BadgeRolProps {
  rol: Rol;
  sucursalNombre?: string | null;
}

export default function BadgeRol({ rol, sucursalNombre }: BadgeRolProps) {
  if (rol === "ADMIN") {
    return (
      <span className="inline-flex items-center rounded-full bg-primary-bg px-2.5 py-1 text-xs font-medium text-primary-hover whitespace-nowrap">
        Administrador
      </span>
    );
  }

  return (
    <span className="inline-flex items-center rounded-full bg-surface-strong px-2.5 py-1 text-xs font-medium text-text whitespace-nowrap">
      Cobranza{sucursalNombre ? ` — ${sucursalNombre}` : ""}
    </span>
  );
}
