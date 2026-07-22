import { ChevronDown } from "lucide-react";

export interface OpcionSelect {
  value: string;
  label: string;
}

interface SelectFiltroProps {
  label?: string;
  valor: string;
  opciones: OpcionSelect[];
  onCambiar: (valor: string) => void;
  placeholder?: string;
}

export default function SelectFiltro({ label, valor, opciones, onCambiar, placeholder = "Todos" }: SelectFiltroProps) {
  return (
    <label className="flex flex-col gap-1 text-sm">
      {label && <span className="font-medium text-text">{label}</span>}
      <div className="relative">
        <select
          value={valor}
          onChange={(e) => onCambiar(e.target.value)}
          className="w-full appearance-none rounded-md border border-border bg-surface py-2 pl-3 pr-8 text-sm text-text focus:border-primary-border focus:outline-none focus:ring-2 focus:ring-primary-ring"
        >
          <option value="">{placeholder}</option>
          {opciones.map((opcion) => (
            <option key={opcion.value} value={opcion.value}>
              {opcion.label}
            </option>
          ))}
        </select>
        <ChevronDown size={15} className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-faint" />
      </div>
    </label>
  );
}
