import { useEffect, useRef, useState } from "react";
import { ChevronDown } from "lucide-react";

export interface OpcionMultiSelect {
  value: string;
  label: string;
}

interface MultiSelectProps {
  label?: string;
  opciones: OpcionMultiSelect[];
  seleccionados: string[];
  onCambiar: (valores: string[]) => void;
  placeholder?: string;
}

export default function MultiSelect({
  label,
  opciones,
  seleccionados,
  onCambiar,
  placeholder = "Seleccionar",
}: MultiSelectProps) {
  const [abierto, setAbierto] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClickFuera(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setAbierto(false);
      }
    }
    document.addEventListener("mousedown", handleClickFuera);
    return () => document.removeEventListener("mousedown", handleClickFuera);
  }, []);

  function toggleValor(value: string) {
    if (seleccionados.includes(value)) {
      onCambiar(seleccionados.filter((v) => v !== value));
    } else {
      onCambiar([...seleccionados, value]);
    }
  }

  const textoResumen =
    seleccionados.length === 0
      ? placeholder
      : seleccionados.length === 1
        ? opciones.find((o) => o.value === seleccionados[0])?.label ?? placeholder
        : `${seleccionados.length} seleccionados`;

  return (
    <div className="flex flex-col gap-1 text-sm" ref={ref}>
      {label && <span className="font-medium text-text">{label}</span>}
      <div className="relative">
        <button
          type="button"
          onClick={() => setAbierto((prev) => !prev)}
          className="flex w-full items-center justify-between gap-2 rounded-md border border-border bg-surface py-2 px-3 text-sm text-text focus:border-primary-border focus:outline-none focus:ring-2 focus:ring-primary-ring"
        >
          <span className="truncate">{textoResumen}</span>
          <ChevronDown size={15} className="shrink-0 text-faint" />
        </button>

        {abierto && (
          <div className="absolute z-20 mt-1 max-h-56 w-full min-w-[12rem] overflow-y-auto rounded-md border border-border bg-surface py-1 shadow-lg">
            {opciones.map((opcion) => (
              <label
                key={opcion.value}
                className="flex items-center gap-2 px-3 py-1.5 text-sm text-text hover:bg-surface-muted cursor-pointer"
              >
                <input
                  type="checkbox"
                  checked={seleccionados.includes(opcion.value)}
                  onChange={() => toggleValor(opcion.value)}
                  className="h-3.5 w-3.5 rounded border-border-strong text-primary focus:ring-primary-border"
                />
                {opcion.label}
              </label>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
