import { ChevronLeft, ChevronRight } from "lucide-react";

interface PaginacionProps {
  paginaActual: number;
  totalPaginas: number;
  totalItems: number;
  itemsPorPagina: number;
  desde: number;
  hasta: number;
  onCambiarPagina: (pagina: number) => void;
  onCambiarItemsPorPagina?: (cantidad: number) => void;
}

const OPCIONES_POR_PAGINA = [10, 20, 50, 100];

export default function Paginacion({
  paginaActual,
  totalPaginas,
  totalItems,
  itemsPorPagina,
  desde,
  hasta,
  onCambiarPagina,
  onCambiarItemsPorPagina,
}: PaginacionProps) {
  return (
    <div className="flex flex-col gap-3 border-t border-border px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex items-center gap-3 text-sm text-muted">
        <span>
          Mostrando <span className="font-medium text-text">{desde}</span>–
          <span className="font-medium text-text">{hasta}</span> de{" "}
          <span className="font-medium text-text">{totalItems}</span>
        </span>
        {onCambiarItemsPorPagina && (
          <select
            value={itemsPorPagina}
            onChange={(e) => onCambiarItemsPorPagina(Number(e.target.value))}
            className="rounded-md border border-border bg-surface px-2 py-1 text-sm text-text"
          >
            {OPCIONES_POR_PAGINA.map((opcion) => (
              <option key={opcion} value={opcion}>
                {opcion} / página
              </option>
            ))}
          </select>
        )}
      </div>

      <div className="flex items-center gap-1">
        <button
          type="button"
          onClick={() => onCambiarPagina(paginaActual - 1)}
          disabled={paginaActual <= 1}
          className="flex h-8 w-8 items-center justify-center rounded-md border border-border text-muted disabled:opacity-40 hover:bg-surface-muted"
          aria-label="Página anterior"
        >
          <ChevronLeft size={16} />
        </button>
        <span className="px-3 text-sm text-text">
          Página <span className="font-medium">{paginaActual}</span> de{" "}
          <span className="font-medium">{totalPaginas}</span>
        </span>
        <button
          type="button"
          onClick={() => onCambiarPagina(paginaActual + 1)}
          disabled={paginaActual >= totalPaginas}
          className="flex h-8 w-8 items-center justify-center rounded-md border border-border text-muted disabled:opacity-40 hover:bg-surface-muted"
          aria-label="Página siguiente"
        >
          <ChevronRight size={16} />
        </button>
      </div>
    </div>
  );
}
