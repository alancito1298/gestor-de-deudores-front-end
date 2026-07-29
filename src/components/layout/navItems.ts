import { Building2, Clock, LayoutDashboard, Settings, Upload, UserPlus, Users, type LucideIcon } from "lucide-react";

export interface NavItem {
  path: string;
  label: string;
  labelCorto: string;
  icon: LucideIcon;
  soloAdmin: boolean;
}

export const NAV_ITEMS: NavItem[] = [
  { path: "/dashboard", label: "Dashboard", labelCorto: "Dashboard", icon: LayoutDashboard, soloAdmin: true },
  { path: "/abonados", label: "Abonados", labelCorto: "Abonados", icon: Users, soloAdmin: false },
  { path: "/importar", label: "Importar", labelCorto: "Importar", icon: Upload, soloAdmin: false },
  { path: "/imports", label: "Historial", labelCorto: "Historial", icon: Clock, soloAdmin: false },
  { path: "/sucursales", label: "Sucursales", labelCorto: "Sucursales", icon: Building2, soloAdmin: true },
  { path: "/usuarios", label: "Usuarios", labelCorto: "Usuarios", icon: UserPlus, soloAdmin: true },
  { path: "/configuracion", label: "Configuración", labelCorto: "Config.", icon: Settings, soloAdmin: true },
];
