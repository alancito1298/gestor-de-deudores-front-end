import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Ban, CheckCircle2, Eye, FilterX, Loader2, Receipt, Users } from "lucide-react";
import type { Abonado, EstadoDeuda, RespuestaPaginada, Sucursal } from "@/types";
import { useAuth } from "@/context/AuthContext";
import { useToast } from "@/context/ToastContext";
import { apiDownload, apiGet, apiPost, ApiError, construirQueryString, descargarBlob } from "@/lib/api";
import { formatPesos } from "@/utils/format";
import { ESTADOS_CONFIG } from "@/utils/estados";
import TablaBase from "@/components/ui/TablaBase";
import type { ColumnaTabla } from "@/components/ui/TablaBase";
import Paginacion from "@/components/ui/Paginacion";
import InputBusqueda from "@/components/ui/InputBusqueda";
import SelectFiltro from "@/components/ui/SelectFiltro";
import RangoNumerico from "@/components/ui/RangoNumerico";
import BadgeEstado from "@/components/ui/BadgeEstado";
import BotonExportar from "@/components/ui/BotonExportar";

const OPCIONES_DEUDA = (Object.keys(ESTADOS_CONFIG) as EstadoDeuda[]).map((estado) => ({
  value: estado,
  label: ESTADOS_CONFIG[estado].label,
}));

const OPCIONES_ACTIVO = [
  { value: "activo", label: "Activo" },
  { value: "suspendido", label: "Suspendido" },
];

const LEYENDA = [
  { color: "bg-success-soft", label: "Al día" },
  { color: "bg-warning-soft", label: "Deuda 1-2 meses" },
  { color: "bg-error-soft", label: "Deuda 3+ meses" },
];

export default function AbonadosPage() {
  const { esAdmin } = useAuth();
  const { mostrarToast } = useToast();
  const navigate = useNavigate();

  const [sucursales, setSucursales] = useState<Sucursal[]>([]);
  const [calles, setCalles] = useState<string[]>([]);

  const [busqueda, setBusqueda] = useState("");
  const [filtroDeuda, setFiltroDeuda] = useState("");
  const [filtroSucursal, setFiltroSucursal] = useState("");
  const [filtroActivo, setFiltroActivo] = useState("");
  const [filtroCalle, setFiltroCalle] = useState("");
  const [saldoMin, setSaldoMin] = useState("");
  const [saldoMax, setSaldoMax] = useState("");
  const [sinPagarUltimoMes, setSinPagarUltimoMes] = useState(false);

  const [sortBy, setSortBy] = useState("abonumero");
  const [sortDir, setSortDir] = useState<"asc" | "desc">("asc");
  const [paginaActual, setPaginaActual] = useState(1);
  const [itemsPorPagina, setItemsPorPagina] = useState(20);

  const [datos, setDatos] = useState<Abonado[]>([]);
  const [total, setTotal] = useState(0);
  const [totalPaginas, setTotalPaginas] = useState(1);
  const [cargando, setCargando] = useState(true);
  const [exportando, setExportando] = useState(false);
  const [refrescar, setRefrescar] = useState(0);

  useEffect(() => {
    if (!esAdmin) return;
    apiGet<Sucursal[]>("/sucursales").then(setSucursales).catch(() => setSucursales([]));
  }, [esAdmin]);

  useEffect(() => {
    apiGet<string[]>(`/abonados/calles${construirQueryString({ sucursalId: filtroSucursal })}`)
      .then(setCalles)
      .catch(() => setCalles([]));
  }, [filtroSucursal]);

  function limpiarFiltros() {
    setBusqueda("");
    setFiltroDeuda("");
    setFiltroSucursal("");
    setFiltroActivo("");
    setFiltroCalle("");
    setSaldoMin("");
    setSaldoMax("");
    setSinPagarUltimoMes(false);
  }

  useEffect(() => {
    setPaginaActual(1);
  }, [busqueda, filtroDeuda, filtroSucursal, filtroActivo, filtroCalle, saldoMin, saldoMax, sinPagarUltimoMes]);

  useEffect(() => {
    let cancelado = false;
    setCargando(true);

    const query = construirQueryString({
      sucursalId: filtroSucursal,
      estado: filtroDeuda,
      activo: filtroActivo ? filtroActivo === "activo" : undefined,
      calle: filtroCalle,
      busqueda,
      saldoMin: saldoMin ? Number(saldoMin) : undefined,
      saldoMax: saldoMax ? Number(saldoMax) : undefined,
      sinPagarUltimoMes: sinPagarUltimoMes || undefined,
      page: paginaActual,
      pageSize: itemsPorPagina,
      sortBy,
      sortDir,
    });

    apiGet<RespuestaPaginada<Abonado>>(`/abonados${query}`)
      .then((res) => {
        if (cancelado) return;
        setDatos(res.data);
        setTotal(res.total);
        setTotalPaginas(res.totalPages);
      })
      .catch((err: unknown) => {
        if (cancelado) return;
        mostrarToast(err instanceof ApiError ? err.message : "No se pudo cargar el listado de abonados", "error");
      })
      .finally(() => {
        if (!cancelado) setCargando(false);
      });

    return () => {
      cancelado = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [busqueda, filtroDeuda, filtroSucursal, filtroActivo, filtroCalle, saldoMin, saldoMax, sinPagarUltimoMes, paginaActual, itemsPorPagina, sortBy, sortDir, refrescar]);

  async function toggleSuspension(a: Abonado) {
    if (a.suspendido) {
      if (!window.confirm(`¿Reactivar el servicio de "${a.nombre}"?`)) return;
      try {
        await apiPost(`/abonados/${a.id}/reactivar`);
        mostrarToast("Servicio reactivado", "exito");
        setRefrescar((v) => v + 1);
      } catch (err) {
        mostrarToast(err instanceof ApiError ? err.message : "No se pudo reactivar el servicio", "error");
      }
      return;
    }

    const motivo = window.prompt(`Motivo de suspensión para "${a.nombre}" (opcional):`);
    if (motivo === null) return;
    try {
      await apiPost(`/abonados/${a.id}/suspender`, { motivo: motivo || undefined });
      mostrarToast("Servicio suspendido", "exito");
      setRefrescar((v) => v + 1);
    } catch (err) {
      mostrarToast(err instanceof ApiError ? err.message : "No se pudo suspender el servicio", "error");
    }
  }

  function ordenarPor(columna: string) {
    if (columna === sortBy) {
      setSortDir((d) => (d === "asc" ? "desc" : "asc"));
    } else {
      setSortBy(columna);
      setSortDir("asc");
    }
  }

  async function exportar() {
    setExportando(true);
    try {
      const query = construirQueryString({
        sucursalId: filtroSucursal,
        estado: filtroDeuda,
        activo: filtroActivo ? filtroActivo === "activo" : undefined,
        calle: filtroCalle,
        busqueda,
        saldoMin: saldoMin ? Number(saldoMin) : undefined,
        saldoMax: saldoMax ? Number(saldoMax) : undefined,
        sinPagarUltimoMes: sinPagarUltimoMes || undefined,
      });
      const blob = await apiDownload(`/abonados/export${query}`);
      descargarBlob(blob, `abonados-${new Date().toISOString().slice(0, 10)}.xlsx`);
    } catch (err) {
      mostrarToast(err instanceof ApiError ? err.message : "No se pudo exportar el listado", "error");
    } finally {
      setExportando(false);
    }
  }

  const desde = total === 0 ? 0 : (paginaActual - 1) * itemsPorPagina + 1;
  const hasta = Math.min(paginaActual * itemsPorPagina, total);

  const columnas: ColumnaTabla<Abonado>[] = [
    {
      key: "abonumero",
      label: "N° Abonado",
      ordenable: true,
      className: "font-mono tabular-nums text-xs text-muted",
    },
    {
      key: "nombre",
      label: "Abonado",
      ordenable: true,
      render: (a) => (
        <div>
          <p className="font-semibold text-ink">{a.nombre}</p>
        </div>
      ),
    },
    { key: "calle", label: "Calle", ordenable: true, className: "text-muted" },
    ...(esAdmin
      ? [
          {
            key: "sucursalId",
            label: "Sucursal",
            render: (a: Abonado) => sucursales.find((s) => s.id === a.sucursalId)?.nombre ?? "—",
          } as ColumnaTabla<Abonado>,
        ]
      : []),
    {
      key: "saldoActual",
      label: "Saldo",
      ordenable: true,
      className: "text-right font-mono tabular-nums font-bold text-ink",
      render: (a) => formatPesos(a.saldoActual),
    },
    {
      key: "activo",
      label: "Estado",
      ordenable: true,
      className: "text-center",
      render: (a) =>
        a.activo ? (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-success-bg px-2.5 py-1 text-[11px] font-bold text-success">
            <CheckCircle2 size={13} />
            Activo
          </span>
        ) : (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-error-bg px-2.5 py-1 text-[11px] font-bold text-error">
            <Ban size={13} />
            Suspendido
          </span>
        ),
    },
    {
      key: "estado",
      label: "Deuda",
      ordenable: true,
      className: "text-center",
      render: (a) => <BadgeEstado estado={a.estado} />,
    },
    {
      key: "observaciones",
      label: "Observaciones",
      className: "text-xs italic text-faint max-w-[220px] truncate",
      render: (a) => a.observaciones ?? "—",
    },
    {
      key: "acciones",
      label: "",
      className: "text-right",
      render: (a) => (
        <div className="flex items-center justify-end gap-1">
          <button
            type="button"
            title="Ver detalle"
            onClick={(e) => {
              e.stopPropagation();
              navigate(`/abonados/${a.id}`);
            }}
            className="rounded-full p-2 text-primary hover:bg-primary-bg"
          >
            <Eye size={17} />
          </button>
          {a.saldoActual > 0 && (
            <button
              type="button"
              title="Registrar pago"
              onClick={(e) => {
                e.stopPropagation();
                navigate(`/abonados/${a.id}/pago`);
              }}
              className="rounded-full p-2 text-primary hover:bg-primary-bg"
            >
              <Receipt size={17} />
            </button>
          )}
          <button
            type="button"
            title={a.suspendido ? "Reactivar servicio" : "Suspender servicio"}
            onClick={(e) => {
              e.stopPropagation();
              toggleSuspension(a);
            }}
            className={`rounded-full p-2 hover:bg-error-bg ${a.suspendido ? "text-success" : "text-error-soft"}`}
          >
            {a.suspendido ? <CheckCircle2 size={17} /> : <Ban size={17} />}
          </button>
        </div>
      ),
    },
  ];

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <Users size={20} className="text-faint" />
            <h2 className="text-xl font-semibold text-ink">Listado de Abonados</h2>
          </div>
          <p className="mt-0.5 text-sm text-muted">Abonados con acción pendiente</p>
        </div>
        <div className="flex gap-2">
          <BotonExportar onClick={exportar} disabled={total === 0 || exportando} texto={exportando ? "Exportando..." : "Exportar"} />
        </div>
      </div>

      {/* Filtros */}
      <div className="flex flex-col gap-4 rounded-xl border border-border bg-surface p-4 shadow-sm">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <InputBusqueda placeholder="Nombre, N° abonado o calle..." onBuscar={setBusqueda} />
          {esAdmin && (
            <SelectFiltro
              label="Sucursal"
              valor={filtroSucursal}
              opciones={sucursales.map((s) => ({ value: s.id, label: s.nombre }))}
              onCambiar={setFiltroSucursal}
              placeholder="Todas las sucursales"
            />
          )}
          <SelectFiltro
            label="Estado"
            valor={filtroActivo}
            opciones={OPCIONES_ACTIVO}
            onCambiar={setFiltroActivo}
            placeholder="Todos"
          />
          <SelectFiltro label="Deuda" valor={filtroDeuda} opciones={OPCIONES_DEUDA} onCambiar={setFiltroDeuda} placeholder="Cualquier estado" />
          <SelectFiltro
            label="Calle / Zona"
            valor={filtroCalle}
            opciones={calles.map((c) => ({ value: c, label: c }))}
            onCambiar={setFiltroCalle}
            placeholder="Todas las calles"
          />
        </div>

        <div className="flex flex-col items-end gap-3 border-t border-border pt-4 sm:flex-row">
          <div className="w-full sm:max-w-xs">
            <RangoNumerico label="Rango de saldo ($)" min={saldoMin} max={saldoMax} onCambiarMin={setSaldoMin} onCambiarMax={setSaldoMax} />
          </div>
          <label className="flex w-full flex-1 cursor-pointer items-center gap-2 text-sm text-text">
            <input
              type="checkbox"
              checked={sinPagarUltimoMes}
              onChange={(e) => setSinPagarUltimoMes(e.target.checked)}
              className="h-4 w-4 rounded border-border-strong text-primary focus:ring-primary-border"
            />
            No pagaron el último mes
          </label>
          <button
            type="button"
            onClick={limpiarFiltros}
            className="inline-flex items-center gap-2 rounded-md border border-border px-4 py-2 text-sm font-medium text-muted hover:bg-surface-muted"
          >
            <FilterX size={15} />
            Limpiar filtros
          </button>
        </div>
      </div>

      {/* Resumen */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-1">
        <span className="text-sm text-muted">
          Mostrando <span className="font-semibold text-ink">{total}</span> abonados registrados
        </span>
        <div className="flex items-center gap-4 text-xs font-medium text-muted">
          {LEYENDA.map((item) => (
            <span key={item.label} className="flex items-center gap-1.5">
              <span className={`h-2.5 w-2.5 rounded-full ${item.color}`} />
              {item.label}
            </span>
          ))}
        </div>
      </div>

      {cargando ? (
        <div className="flex items-center justify-center gap-2 rounded-xl border border-border bg-surface py-16 text-muted">
          <Loader2 size={18} className="animate-spin" />
          Cargando abonados...
        </div>
      ) : (
        <TablaBase
          columnas={columnas}
          datos={datos}
          claveFila={(a) => a.id}
          columnaOrden={sortBy}
          direccion={sortDir}
          onOrdenar={ordenarPor}
          onClickFila={(a) => navigate(`/abonados/${a.id}`)}
          mensajeVacio="No se encontraron abonados con esos filtros"
        />
      )}

      {total > 0 && (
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
      )}
    </div>
  );
}
