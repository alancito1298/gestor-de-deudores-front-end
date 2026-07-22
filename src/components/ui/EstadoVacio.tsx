import type { ReactNode } from "react";
import { Inbox, type LucideIcon } from "lucide-react";

interface EstadoVacioProps {
  icono?: LucideIcon;
  titulo: string;
  descripcion?: string;
  accion?: ReactNode;
}

export default function EstadoVacio({ icono: Icono = Inbox, titulo, descripcion, accion }: EstadoVacioProps) {
  return (
    <div className="flex flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-border bg-surface px-6 py-14 text-center">
      <Icono size={36} className="text-faint" />
      <p className="text-sm font-medium text-text">{titulo}</p>
      {descripcion && <p className="text-sm text-faint">{descripcion}</p>}
      {accion && <div className="mt-2">{accion}</div>}
    </div>
  );
}
