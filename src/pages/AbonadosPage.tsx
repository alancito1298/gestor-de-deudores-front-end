import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Ban, CheckCircle2, Eye, FilterX, Receipt, UserPlus, Users } from "lucide-react";
import { abonados, sucursales } from "@/data/mock";
import type { Abonado, EstadoDeuda } from "@/types";
import { useAuth } from "@/context/AuthContext";
import { useToast } from "@/context/ToastContext";
import { useFiltradoPorRol } from "@/hooks/useFiltradoPorRol";
import { usePaginacion } from "@/hooks/usePaginacion";
import { useOrdenamiento } from "@/hooks/useOrdenamiento";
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

function exportarCsv(datos: Abonado[]) {
  const encabezado = ["Abonumero", "Nombre", "Calle", "Estado", "Deuda", "Saldo", "Observaciones"];
  const filas = datos.map((a) => [
    a.abonumero,
    a.nombre,
    a.calle,
    a.activo ? "Activo" : "Suspendido",
    ESTADOS_CONFIG[a.estado].label,
    a.saldoActual,
    a.observaciones ?? "",
  ]);
  const csv = [encabezado, ...filas].map((fila) => fila.map((v) => `"${v}"`).join(",")).join("\n");
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `abonados-${new Date().toISOString().slice(0, 10)}.csv`;
  link.click();
  URL.revokeObjectURL(url);
}

export default function AbonadosPage() {
  const { esAdmin } = useAuth();
  const { mostrarToast } = useToast();
  const navigate = useNavigate();

  const abonadosDeRol = useFiltradoPorRol(abonados);
  const opcionesCalle = useMemo(
    () => Array.from(new Set(abonadosDeRol.map((a) => a.calle.replace(/\s+\d+$/, "")))).sort(),
    [abonadosDeRol]
  );

  const [busqueda, setBusqueda] = useState("");
  const [filtroDeuda, setFiltroDeuda] = useState("");
  const [filtroSucursal, setFiltroSucursal] = useState("");
  const [filtroActivo, setFiltroActivo] = useState("");
  const [filtroCalle, setFiltroCalle] = useState("");
  const [saldoMin, setSaldoMin] = useState("");
  const [saldoMax, setSaldoMax] = useState("");

  function limpiarFiltros() {
    setBusqueda("");
    setFiltroDeuda("");
    setFiltroSucursal("");
    setFiltroActivo("");
    setFiltroCalle("");
    setSaldoMin("");
    setSaldoMax("");
  }

  const datosFiltrados = useMemo(() => {
    const texto = busqueda.trim().toLowerCase();
    const min = saldoMin ? Number(saldoMin) : null;
    const max = saldoMax ? Number(saldoMax) : null;

    return abonadosDeRol.filter((a) => {
      const coincideTexto =
        !texto || a.nombre.toLowerCase().includes(texto) || a.abonumero.includes(texto) || a.calle.toLowerCase().includes(texto);
      const coincideDeuda = !filtroDeuda || a.estado === filtroDeuda;
      const coincideSucursal = !filtroSucursal || a.sucursalId === filtroSucursal;
      const coincideActivo = !filtroActivo || (filtroActivo === "activo" ? a.activo : !a.activo);
      const coincideCalle = !filtroCalle || a.calle.startsWith(filtroCalle);
      const coincideMin = min === null || a.saldoActual >= min;
      const coincideMax = max === null || a.saldoActual <= max;
      return coincideTexto && coincideDeuda && coincideSucursal && coincideActivo && coincideCalle && coincideMin && coincideMax;
    });
  }, [abonadosDeRol, busqueda, filtroDeuda, filtroSucursal, filtroActivo, filtroCalle, saldoMin, saldoMax]);

  const { datosOrdenados, columnaOrden, direccion, ordenarPor } = useOrdenamiento(datosFiltrados);
  const { datosPagina, paginaActual, totalPaginas, totalItems, itemsPorPagina, setPaginaActual, setItemsPorPagina, desde, hasta } =
    usePaginacion(datosOrdenados, 20);

  useEffect(() => {
    setPaginaActual(1);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [busqueda, filtroDeuda, filtroSucursal, filtroActivo, filtroCalle, saldoMin, saldoMax]);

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
          <p className="text-[11px] text-faint">ID: {a.id}</p>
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
          <BotonExportar onClick={() => exportarCsv(datosOrdenados)} disabled={datosOrdenados.length === 0} />
          <button
            type="button"
            onClick={() => mostrarToast("Función en desarrollo", "info")}
            className="inline-flex items-center gap-2 rounded-md bg-primary px-3 py-2 text-sm font-medium text-surface hover:bg-primary-hover"
          >
            <UserPlus size={15} />
            Nuevo abonado
          </button>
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
            opciones={opcionesCalle.map((c) => ({ value: c, label: c }))}
            onCambiar={setFiltroCalle}
            placeholder="Todas las calles"
          />
        </div>

        <div className="flex flex-col items-end gap-3 border-t border-border pt-4 sm:flex-row">
          <div className="w-full sm:max-w-xs">
            <RangoNumerico label="Rango de saldo ($)" min={saldoMin} max={saldoMax} onCambiarMin={setSaldoMin} onCambiarMax={setSaldoMax} />
          </div>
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
          Mostrando <span className="font-semibold text-ink">{totalItems}</span> abonados registrados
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

      <TablaBase
        columnas={columnas}
        datos={datosPagina}
        claveFila={(a) => a.id}
        columnaOrden={columnaOrden}
        direccion={direccion}
        onOrdenar={ordenarPor}
        onClickFila={(a) => navigate(`/abonados/${a.id}`)}
        mensajeVacio="No se encontraron abonados con esos filtros"
      />

      {totalItems > 0 && (
        <Paginacion
          paginaActual={paginaActual}
          totalPaginas={totalPaginas}
          totalItems={totalItems}
          itemsPorPagina={itemsPorPagina}
          desde={desde}
          hasta={hasta}
          onCambiarPagina={setPaginaActual}
          onCambiarItemsPorPagina={setItemsPorPagina}
        />
      )}
    </div>
  );
}
