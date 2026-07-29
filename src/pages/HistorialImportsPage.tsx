import { useEffect, useState } from "react";
import { format } from "date-fns";
import { es } from "date-fns/locale";
import { CheckCircle2, ClipboardList, Loader2, XCircle } from "lucide-react";
import { apiGet, ApiError, construirQueryString } from "@/lib/api";
import { useAuth } from "@/context/AuthContext";
import { useToast } from "@/context/ToastContext";
import { formatPeriodo } from "@/utils/format";
import EstadoVacio from "@/components/ui/EstadoVacio";
import Paginacion from "@/components/ui/Paginacion";
import SelectFiltro from "@/components/ui/SelectFiltro";
import type { ImportRecord, RespuestaPaginada, Sucursal } from "@/types";

export default function HistorialImportsPage() {
  const { esAdmin } = useAuth();
  const { mostrarToast } = useToast();

  const [sucursales, setSucursales] = useState<Sucursal[]>([]);
  const [filtroSucursal, setFiltroSucursal] = useState("");
  const [datos, setDatos] = useState<ImportRecord[]>([]);
  const [total, setTotal] = useState(0);
  const [totalPaginas, setTotalPaginas] = useState(1);
  const [paginaActual, setPaginaActual] = useState(1);
  const [itemsPorPagina, setItemsPorPagina] = useState(20);
  const [cargando, setCargando] = useState(true);

  useEffect(() => {
    if (!esAdmin) return;
    apiGet<Sucursal[]>("/sucursales").then(setSucursales).catch(() => setSucursales([]));
  }, [esAdmin]);

  useEffect(() => {
    setPaginaActual(1);
  }, [filtroSucursal]);

  useEffect(() => {
    let cancelado = false;
    setCargando(true);
    const query = construirQueryString({ sucursalId: filtroSucursal, page: paginaActual, pageSize: itemsPorPagina });

    apiGet<RespuestaPaginada<ImportRecord>>(`/imports${query}`)
      .then((res) => {
        if (cancelado) return;
        setDatos(res.data);
        setTotal(res.total);
        setTotalPaginas(res.totalPages);
      })
      .catch((err: unknown) => {
        if (cancelado) return;
        mostrarToast(err instanceof ApiError ? err.message : "No se pudo cargar el historial de importaciones", "error");
      })
      .finally(() => {
        if (!cancelado) setCargando(false);
      });

    return () => {
      cancelado = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filtroSucursal, paginaActual, itemsPorPagina]);

  const desde = total === 0 ? 0 : (paginaActual - 1) * itemsPorPagina + 1;
  const hasta = Math.min(paginaActual * itemsPorPagina, total);

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="flex items-center gap-2 text-xl font-semibold text-ink">
            <ClipboardList size={20} className="text-faint" />
            Historial de importaciones
          </h2>
          <p className="mt-1 text-sm text-muted">Registro de todas las cargas de planillas realizadas.</p>
        </div>
        {esAdmin && (
          <div className="w-full sm:w-56">
            <SelectFiltro
              label="Sucursal"
              valor={filtroSucursal}
              opciones={sucursales.map((s) => ({ value: s.id, label: s.nombre }))}
              onCambiar={setFiltroSucursal}
              placeholder="Todas las sucursales"
            />
          </div>
        )}
      </div>

      {cargando ? (
        <div className="flex items-center justify-center gap-2 rounded-xl border border-border bg-surface py-16 text-muted">
          <Loader2 size={18} className="animate-spin" />
          Cargando historial...
        </div>
      ) : datos.length === 0 ? (
        <EstadoVacio titulo="Sin importaciones registradas" descripcion="Todavía no se cargó ninguna planilla." />
      ) : (
        <div className="overflow-hidden rounded-xl border border-border bg-surface shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-sm">
              <thead>
                <tr className="bg-surface-muted">
                  {esAdmin && (
                    <th className="border-b border-border p-3 text-left text-xs font-semibold uppercase tracking-wide text-muted">Sucursal</th>
                  )}
                  <th className="border-b border-border p-3 text-left text-xs font-semibold uppercase tracking-wide text-muted">Período</th>
                  <th className="border-b border-border p-3 text-left text-xs font-semibold uppercase tracking-wide text-muted">Archivo</th>
                  <th className="border-b border-border p-3 text-right text-xs font-semibold uppercase tracking-wide text-muted">Registros</th>
                  <th className="border-b border-border p-3 text-right text-xs font-semibold uppercase tracking-wide text-muted">Nuevos</th>
                  <th className="border-b border-border p-3 text-right text-xs font-semibold uppercase tracking-wide text-muted">Actualizados</th>
                  <th className="border-b border-border p-3 text-center text-xs font-semibold uppercase tracking-wide text-muted">Resultado</th>
                  <th className="border-b border-border p-3 text-left text-xs font-semibold uppercase tracking-wide text-muted">Fecha</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {datos.map((imp) => {
                  const sucursal = sucursales.find((s) => s.id === imp.sucursalId);
                  const exito = imp.errores === 0;
                  return (
                    <tr key={imp.id} className="hover:bg-surface-muted/70">
                      {esAdmin && <td className="p-3 font-medium text-ink">{sucursal?.nombre ?? "—"}</td>}
                      <td className="p-3 text-text">{formatPeriodo(imp.mes, imp.anio)}</td>
                      <td className="p-3 text-xs text-muted">{imp.nombreArchivo}</td>
                      <td className="p-3 text-right font-mono tabular-nums text-text">{imp.totalRegistros}</td>
                      <td className="p-3 text-right font-mono tabular-nums text-text">{imp.registrosNuevos}</td>
                      <td className="p-3 text-right font-mono tabular-nums text-text">{imp.registrosActualizados}</td>
                      <td className="p-3 text-center">
                        <span
                          className={`inline-flex items-center gap-1 text-[11px] font-bold uppercase tracking-widest ${
                            exito ? "text-success" : "text-error"
                          }`}
                        >
                          {exito ? <CheckCircle2 size={12} /> : <XCircle size={12} />}
                          {exito ? "Éxito" : `${imp.errores} errores`}
                        </span>
                      </td>
                      <td className="p-3 text-xs text-muted">{format(new Date(imp.createdAt), "dd MMM yyyy, HH:mm", { locale: es })}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <Paginacion
            paginaActual={paginaActual}
            totalPaginas={totalPaginas}
            totalItems={total}
            itemsPorPagina={itemsPorPagina}
            desde={desde}
            hasta={hasta}
            onCambiarPagina={setPaginaActual}
            onCambiarItemsPorPagina={(cantidad) => {
              setItemsPorPagina(cantidad);
              setPaginaActual(1);
            }}
          />
        </div>
      )}
    </div>
  );
}
