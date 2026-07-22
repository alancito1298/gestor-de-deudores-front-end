import type { ReactNode } from "react";
import { ArrowDown, ArrowUp, ArrowUpDown } from "lucide-react";
import EstadoVacio from "@/components/ui/EstadoVacio";

export interface ColumnaTabla<T> {
  key: string;
  label: string;
  ordenable?: boolean;
  render?: (item: T) => ReactNode;
  className?: string;
}

interface TablaBaseProps<T> {
  columnas: ColumnaTabla<T>[];
  datos: T[];
  claveFila: (item: T) => string;
  columnaOrden?: string | null;
  direccion?: "asc" | "desc";
  onOrdenar?: (columna: string) => void;
  onClickFila?: (item: T) => void;
  mensajeVacio?: string;
}

export default function TablaBase<T>({
  columnas,
  datos,
  claveFila,
  columnaOrden,
  direccion = "asc",
  onOrdenar,
  onClickFila,
  mensajeVacio = "No hay datos para mostrar",
}: TablaBaseProps<T>) {
  if (datos.length === 0) {
    return <EstadoVacio titulo={mensajeVacio} />;
  }

  return (
    <div className="w-full overflow-x-auto rounded-xl border border-border bg-surface">
      <table className="w-full min-w-max border-collapse text-sm">
        <thead>
          <tr className="border-b border-border bg-surface-muted">
            {columnas.map((columna) => {
              const activa = columnaOrden === columna.key;
              return (
                <th
                  key={columna.key}
                  className={`px-4 py-3 text-left font-semibold text-text ${columna.className ?? ""} ${
                    columna.ordenable ? "cursor-pointer select-none hover:text-ink" : ""
                  }`}
                  onClick={() => columna.ordenable && onOrdenar?.(columna.key)}
                >
                  <span className="inline-flex items-center gap-1">
                    {columna.label}
                    {columna.ordenable &&
                      (activa ? (
                        direccion === "asc" ? (
                          <ArrowUp size={13} />
                        ) : (
                          <ArrowDown size={13} />
                        )
                      ) : (
                        <ArrowUpDown size={13} className="opacity-30" />
                      ))}
                  </span>
                </th>
              );
            })}
          </tr>
        </thead>
        <tbody>
          {datos.map((item, index) => (
            <tr
              key={claveFila(item)}
              onClick={() => onClickFila?.(item)}
              className={`border-b border-border last:border-0 ${
                index % 2 === 1 ? "bg-surface-muted/50" : "bg-surface"
              } ${onClickFila ? "cursor-pointer hover:bg-primary-bg/50" : ""}`}
            >
              {columnas.map((columna) => (
                <td key={columna.key} className={`px-4 py-3 text-text ${columna.className ?? ""}`}>
                  {columna.render ? columna.render(item) : String((item as Record<string, unknown>)[columna.key] ?? "")}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
