import { AlertTriangle, CheckCircle2, Circle, XCircle, type LucideIcon } from "lucide-react";
import type { EstadoDeuda } from "@/types";
import { ESTADOS_CONFIG } from "@/utils/estados";

interface BadgeEstadoProps {
  estado: EstadoDeuda;
}

const ICONOS: Record<string, LucideIcon> = {
  circle: Circle,
  "check-circle": CheckCircle2,
  "alert-triangle": AlertTriangle,
  "x-circle": XCircle,
};

export default function BadgeEstado({ estado }: BadgeEstadoProps) {
  const config = ESTADOS_CONFIG[estado];
  const Icono = ICONOS[config.icono] ?? Circle;

  return (
    <span
      className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium whitespace-nowrap"
      style={{ color: config.color, backgroundColor: config.bgColor }}
    >
      <Icono size={13} />
      {config.label}
    </span>
  );
}
