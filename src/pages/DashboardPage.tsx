import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { formatDistanceToNowStrict } from "date-fns";
import { es } from "date-fns/locale";
import {
  AlertTriangle,
  CheckCircle2,
  Eye,
  Loader2,
  Receipt,
  TrendingDown,
  TrendingUp,
  UploadCloud,
  UserX,
  Wallet,
} from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { apiGet, ApiError, construirQueryString } from "@/lib/api";
import { useToast } from "@/context/ToastContext";
import { formatPeriodo, formatPesos } from "@/utils/format";
import BadgeEstado from "@/components/ui/BadgeEstado";
import SelectFiltro from "@/components/ui/SelectFiltro";
import type { DashboardResponse, RespuestaPaginada, Sucursal } from "@/types";

const MESES_CORTOS = ["Ene", "Feb", "Mar", "Abr", "May", "Jun", "Jul", "Ago", "Sep", "Oct", "Nov", "Dic"];

const COLOR_FACTURADO = "var(--color-chart-facturado)";
const COLOR_COBRADO = "var(--color-chart-cobrado)";

function formatCompacto(valor: number): string {
  if (valor >= 1000) return `$${Math.round(valor / 1000)}k`;
  return `$${valor}`;
}

interface TooltipPayloadItem {
  dataKey: string;
  value: number;
}

function TooltipGrafico({ active, payload, label }: { active?: boolean; payload?: TooltipPayloadItem[]; label?: string }) {
  if (!active || !payload || payload.length === 0) return null;
  return (
    <div className="rounded-lg border border-border bg-surface px-3 py-2 shadow-lg">
      <p className="mb-1 text-xs font-semibold text-muted">{label}</p>
      {payload.map((item) => (
        <p key={item.dataKey} className="text-sm font-medium text-ink">
          {item.dataKey === "facturado" ? "Facturado" : "Cobrado"}: {formatPesos(item.value)}
        </p>
      ))}
    </div>
  );
}

export default function DashboardPage() {
  const navigate = useNavigate();
  const { mostrarToast } = useToast();

  const [sucursales, setSucursales] = useState<Sucursal[]>([]);
  const [filtroSucursal, setFiltroSucursal] = useState("");
  const [dashboard, setDashboard] = useState<DashboardResponse | null>(null);
  const [totalAbonados, setTotalAbonados] = useState(0);
  const [totalImports, setTotalImports] = useState(0);
  const [cargando, setCargando] = useState(true);

  useEffect(() => {
    apiGet<Sucursal[]>("/sucursales").then(setSucursales).catch(() => setSucursales([]));
  }, []);

  useEffect(() => {
    let cancelado = false;
    setCargando(true);
    const query = construirQueryString({ sucursalId: filtroSucursal });

    Promise.all([
      apiGet<DashboardResponse>(`/dashboard${query}`),
      apiGet<RespuestaPaginada<unknown>>(`/abonados${construirQueryString({ sucursalId: filtroSucursal, pageSize: 1 })}`),
      apiGet<RespuestaPaginada<unknown>>(`/imports${construirQueryString({ sucursalId: filtroSucursal, pageSize: 1 })}`),
    ])
      .then(([dash, abonadosRes, importsRes]) => {
        if (cancelado) return;
        setDashboard(dash);
        setTotalAbonados(abonadosRes.total);
        setTotalImports(importsRes.total);
      })
      .catch((err: unknown) => {
        if (cancelado) return;
        mostrarToast(err instanceof ApiError ? err.message : "No se pudo cargar el dashboard", "error");
      })
      .finally(() => {
        if (!cancelado) setCargando(false);
      });

    return () => {
      cancelado = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filtroSucursal]);

  const datosMensuales = (dashboard?.serieMensual ?? []).map((s) => ({
    label: `${MESES_CORTOS[s.mes - 1]} ${s.anio}`,
    mesLargo: formatPeriodo(s.mes, s.anio),
    facturado: s.facturado,
    cobrado: s.cobrado,
  }));

  const stats = dashboard
    ? [
        {
          icono: Wallet,
          color: "var(--color-primary)",
          bg: "var(--color-primary-bg)",
          label: "Recaudación total",
          valor: formatPesos(dashboard.kpis.recaudacionTotal),
          delta: dashboard.kpis.deltaRecaudacion,
        },
        {
          icono: UserX,
          color: "var(--color-error)",
          bg: "var(--color-error-bg)",
          label: "Abonados morosos",
          valor: String(dashboard.kpis.abonadosMorosos),
          subtitulo: `de ${totalAbonados} abonados`,
        },
        {
          icono: CheckCircle2,
          color: "var(--color-success)",
          bg: "var(--color-success-bg)",
          label: "Cobros conciliados",
          valor: String(dashboard.kpis.cobrosConciliados),
          delta: dashboard.kpis.deltaCobros,
        },
        {
          icono: UploadCloud,
          color: "var(--color-warning)",
          bg: "var(--color-warning-bg)",
          label: "Importaciones con errores",
          valor: String(dashboard.kpis.importsConErrores),
          subtitulo: `de ${totalImports} totales`,
        },
      ]
    : [];

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-xl font-semibold text-ink">Dashboard</h2>
          <p className="mt-1 text-sm text-muted">Resumen general de la operación de cobranza.</p>
        </div>
        <div className="w-full sm:w-56">
          <SelectFiltro
            label="Sucursal"
            valor={filtroSucursal}
            opciones={sucursales.map((s) => ({ value: s.id, label: s.nombre }))}
            onCambiar={setFiltroSucursal}
            placeholder="Todas las sucursales"
          />
        </div>
      </div>

      {cargando || !dashboard ? (
        <div className="flex items-center justify-center gap-2 rounded-xl border border-border bg-surface py-20 text-muted">
          <Loader2 size={18} className="animate-spin" />
          Cargando dashboard...
        </div>
      ) : (
        <>
          {/* Stat cards */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {stats.map((s) => (
              <div key={s.label} className="rounded-xl border border-border bg-surface p-4 shadow-sm">
                <div className="mb-3 flex items-start justify-between">
                  <div className="flex h-10 w-10 items-center justify-center rounded-lg" style={{ backgroundColor: s.bg, color: s.color }}>
                    <s.icono size={20} />
                  </div>
                  {s.delta !== undefined && (
                    <span
                      className={`inline-flex items-center gap-1 text-xs font-bold ${
                        s.delta >= 0 ? "text-success" : "text-error"
                      }`}
                    >
                      {s.delta >= 0 ? <TrendingUp size={13} /> : <TrendingDown size={13} />}
                      {s.delta >= 0 ? "+" : ""}
                      {s.delta}%
                    </span>
                  )}
                </div>
                <p className="text-xs font-semibold uppercase tracking-wide text-faint">{s.label}</p>
                <p className="mt-1 font-mono text-2xl font-bold tabular-nums text-ink">{s.valor}</p>
                {s.subtitulo && <p className="mt-0.5 text-xs text-faint">{s.subtitulo}</p>}
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
            {/* Chart */}
            <div className="rounded-xl border border-border bg-surface p-4 shadow-sm lg:col-span-2">
              <div className="mb-4">
                <h3 className="text-base font-semibold text-ink">Análisis de cobranza mensual</h3>
                <p className="text-sm text-muted">Facturado vs. cobrado por período</p>
              </div>
              {datosMensuales.length === 0 ? (
                <p className="py-16 text-center text-sm text-faint">Sin datos de facturación todavía.</p>
              ) : (
                <ResponsiveContainer width="100%" height={280}>
                  <BarChart data={datosMensuales} barCategoryGap="24%" barGap={2}>
                    <CartesianGrid vertical={false} stroke="var(--color-border)" strokeDasharray="0" />
                    <XAxis
                      dataKey="label"
                      tickLine={false}
                      axisLine={{ stroke: "var(--color-border)" }}
                      tick={{ fill: "var(--color-muted)", fontSize: 12 }}
                    />
                    <YAxis
                      tickLine={false}
                      axisLine={false}
                      tick={{ fill: "var(--color-muted)", fontSize: 12 }}
                      tickFormatter={formatCompacto}
                      width={48}
                    />
                    <Tooltip content={<TooltipGrafico />} cursor={{ fill: "var(--color-surface-strong)" }} />
                    <Legend
                      formatter={(value) => (value === "facturado" ? "Facturado" : "Cobrado")}
                      iconType="circle"
                      wrapperStyle={{ fontSize: 13, color: "var(--color-text)" }}
                    />
                    <Bar dataKey="facturado" fill={COLOR_FACTURADO} radius={[4, 4, 0, 0]} maxBarSize={22} />
                    <Bar dataKey="cobrado" fill={COLOR_COBRADO} radius={[4, 4, 0, 0]} maxBarSize={22} />
                  </BarChart>
                </ResponsiveContainer>
              )}
            </div>

            {/* Actividad reciente */}
            <div className="flex flex-col rounded-xl border border-border bg-surface p-4 shadow-sm">
              <h3 className="mb-3 text-base font-semibold text-ink">Actividad reciente</h3>
              {dashboard.actividadReciente.length === 0 ? (
                <p className="text-sm text-faint">Sin importaciones registradas.</p>
              ) : (
                <div className="flex-1 space-y-1">
                  {dashboard.actividadReciente.map((imp) => {
                    const sucursal = sucursales.find((s) => s.id === imp.sucursalId);
                    const exito = imp.errores === 0;
                    return (
                      <div key={imp.id} className="flex gap-3 rounded-lg p-2 hover:bg-surface-muted">
                        <div
                          className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full ${
                            exito ? "bg-success-bg text-success" : "bg-error-bg text-error"
                          }`}
                        >
                          {exito ? <CheckCircle2 size={17} /> : <AlertTriangle size={17} />}
                        </div>
                        <div className="min-w-0">
                          <p className="truncate text-sm font-semibold text-ink">
                            {exito ? "Importación completada" : "Importación con errores"}
                          </p>
                          <p className="truncate text-xs text-muted">
                            {sucursal?.nombre} — {formatPeriodo(imp.mes, imp.anio)}
                          </p>
                          <p className="mt-0.5 text-[11px] text-faint">
                            Hace {formatDistanceToNowStrict(new Date(imp.createdAt), { locale: es })}
                          </p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
              <Link
                to="/imports"
                className="mt-3 rounded-lg py-2 text-center text-sm font-semibold text-primary hover:underline"
              >
                Ver historial completo
              </Link>
            </div>
          </div>

          {/* Tabla de abonados con acción pendiente */}
          <div className="overflow-hidden rounded-xl border border-border bg-surface shadow-sm">
            <div className="flex items-center justify-between border-b border-border px-5 py-4">
              <h3 className="text-base font-semibold text-ink">Abonados con acción pendiente</h3>
              <Link to="/abonados" className="text-sm font-medium text-primary hover:underline">
                Ver todos
              </Link>
            </div>
            {dashboard.morososTop.length === 0 ? (
              <p className="px-5 py-8 text-center text-sm text-faint">No hay abonados con deuda pendiente.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full border-collapse text-sm">
                  <thead>
                    <tr className="bg-surface-muted">
                      <th className="border-b border-border p-4 text-left text-xs font-semibold uppercase tracking-wide text-muted">Abonado</th>
                      <th className="border-b border-border p-4 text-right text-xs font-semibold uppercase tracking-wide text-muted">Deuda pendiente</th>
                      <th className="border-b border-border p-4 text-center text-xs font-semibold uppercase tracking-wide text-muted">Estado</th>
                      <th className="border-b border-border p-4 text-right text-xs font-semibold uppercase tracking-wide text-muted">Acciones</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {dashboard.morososTop.map((a) => (
                      <tr key={a.id} className="hover:bg-surface-muted/70">
                        <td className="p-4">
                          <p className="font-semibold text-ink">{a.nombre}</p>
                          <p className="text-xs text-faint">N° {a.abonumero}</p>
                        </td>
                        <td className="p-4 text-right font-mono tabular-nums font-bold text-ink">{formatPesos(a.saldoActual)}</td>
                        <td className="p-4 text-center">
                          <BadgeEstado estado={a.estado} />
                        </td>
                        <td className="p-4">
                          <div className="flex items-center justify-end gap-1">
                            <button
                              type="button"
                              title="Ver detalle"
                              onClick={() => navigate(`/abonados/${a.id}`)}
                              className="rounded-full p-2 text-primary hover:bg-primary-bg"
                            >
                              <Eye size={16} />
                            </button>
                            <button
                              type="button"
                              title="Registrar pago"
                              onClick={() => navigate(`/abonados/${a.id}/pago`)}
                              className="rounded-full p-2 text-primary hover:bg-primary-bg"
                            >
                              <Receipt size={16} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}
