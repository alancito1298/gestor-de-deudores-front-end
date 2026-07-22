import { useEffect, useState } from "react";
import { Search } from "lucide-react";

interface InputBusquedaProps {
  placeholder?: string;
  valor?: string;
  onBuscar: (texto: string) => void;
  debounceMs?: number;
}

export default function InputBusqueda({
  placeholder = "Buscar...",
  valor = "",
  onBuscar,
  debounceMs = 300,
}: InputBusquedaProps) {
  const [texto, setTexto] = useState(valor);

  useEffect(() => {
    const timeout = setTimeout(() => onBuscar(texto), debounceMs);
    return () => clearTimeout(timeout);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [texto, debounceMs]);

  return (
    <div className="relative">
      <Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-faint" />
      <input
        type="text"
        value={texto}
        onChange={(e) => setTexto(e.target.value)}
        placeholder={placeholder}
        className="w-full rounded-md border border-border bg-surface py-2 pl-9 pr-3 text-sm text-text placeholder:text-faint focus:border-primary-border focus:outline-none focus:ring-2 focus:ring-primary-ring"
      />
    </div>
  );
}
