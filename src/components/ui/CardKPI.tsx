import type { LucideIcon } from "lucide-react";

interface CardKPIProps {
  icono: LucideIcon;
  valor: string | number;
  label: string;
  color?: string;
  bgColor?: string;
}

export default function CardKPI({
  icono: Icono,
  valor,
  label,
  color = "var(--color-primary)",
  bgColor = "var(--color-primary-bg)",
}: CardKPIProps) {
  return (
    <div className="flex items-center gap-4 rounded-xl border border-border bg-surface p-4 shadow-sm">
      <div
        className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg"
        style={{ backgroundColor: bgColor, color }}
      >
        <Icono size={22} />
      </div>
      <div className="min-w-0">
        <p className="text-xl font-semibold text-ink truncate">{valor}</p>
        <p className="text-sm text-muted truncate">{label}</p>
      </div>
    </div>
  );
}
