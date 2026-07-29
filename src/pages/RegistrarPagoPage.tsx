import { useEffect, useMemo, useState } from "react";
import type { FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { format, parseISO } from "date-fns";
import { es } from "date-fns/locale";
import {
  ArrowLeft,
  Banknote,
  CheckCircle2,
  CreditCard,
  Landmark,
  Loader2,
  Lock,
  User,
  Wallet,
} from "lucide-react";
import { useAbonado } from "@/hooks/useAbonado";
import { useAuth } from "@/context/AuthContext";
import { useToast } from "@/context/ToastContext";
import { apiGet, apiPost, ApiError } from "@/lib/api";
import { formatPeriodo, formatPesos } from "@/utils/format";
import BadgeEstado from "@/components/ui/BadgeEstado";
import EstadoVacio from "@/components/ui/EstadoVacio";
import type { Configuracion, PeriodoAbonado, Sucursal } from "@/types";

type MetodoPago = "efectivo" | "banco" | "tarjeta";

const METODOS: { value: MetodoPago; label: string; icono: typeof Banknote }[] = [
  { value: "efectivo", label: "Efectivo", icono: Banknote },
  { value: "banco", label: "Banco", icono: Landmark },
  { value: "tarjeta", label: "Tarjeta", icono: CreditCard },
];

function clavePeriodo(p: PeriodoAbonado): string {
  return `${p.anio}-${p.mes}`;
}

function formatMonto(valor: number): string {
  return new Intl.NumberFormat("es-AR", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(valor);
}

function parsearMonto(texto: string): number {
  const limpio = texto.replace(/\./g, "").replace(",", ".");
  const numero = parseFloat(limpio);
  return Number.isNaN(numero) ? 0 : Math.round(numero);
}

function calcularMontoConRecargo(config: Configuracion, fecha: Date): number {
  const dia = fecha.getDate();
  let monto = config.montoMensual;

  if (dia >= config.recargoDia1) monto += config.recargoMonto1;
  if (dia >= config.recargoDia2) monto += config.recargoMonto2;
  if (dia >= config.recargoDia3) monto += config.recargoMonto3;

  return monto;
}

export default function RegistrarPagoPage() {
  const { abonado, cargando, accesoPermitido } = useAbonado();
  const { esAdmin } = useAuth();
  const { mostrarToast } = useToast();
  const navigate = useNavigate();

  const [sucursal, setSucursal] = useState<Sucursal | null>(null);
  const [enviando, setEnviando] = useState(false);
  const [config, setConfig] = useState<Configuracion | null>(null);

  useEffect(() => {
    if (!esAdmin || !abonado) {
      setSucursal(null);
      return;
    }
    apiGet<Sucursal[]>("/sucursales")
      .then((lista) => setSucursal(lista.find((s) => s.id === abonado.sucursalId) ?? null))
      .catch(() => setSucursal(null));
  }, [esAdmin, abonado]);

  useEffect(() => {
    apiGet<Configuracion>("/configuracion")
      .then(setConfig)
      .catch(() => setConfig(null));
  }, []);

  const periodosPendientes = useMemo(
    () => (abonado ? abonado.historial.filter((p) => p.saldo > 0 && !p.fechaPago) : []),
    [abonado]
  );
  const periodosPagados = useMemo(
    () => (abonado ? abonado.historial.filter((p) => p.saldo === 0 || !!p.fechaPago) : []),
    [abonado]
  );

  const [seleccionados, setSeleccionados] = useState<Set<string>>(new Set());
  const [monto, setMonto] = useState("0,00");
  const [metodoPago, setMetodoPago] = useState<MetodoPago>("efectivo");
  const [fecha, setFecha] = useState(() => new Date().toISOString().slice(0, 10));
  const [comprobante, setComprobante] = useState("");
  const [observaciones, setObservaciones] = useState("");

  useEffect(() => {
    setSeleccionados(new Set(periodosPendientes.map(clavePeriodo)));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [abonado?.id]);

  const hoy = new Date();

  const periodoMasReciente = useMemo(() => {
    const seleccionadosPendientes = periodosPendientes.filter((p) => seleccionados.has(clavePeriodo(p)));
    if (seleccionadosPendientes.length === 0) return null;
    return [...seleccionadosPendientes].sort((a, b) => b.anio - a.anio || b.mes - a.mes)[0];
  }, [periodosPendientes, seleccionados]);

  const mesActualConRecargo = useMemo(() => {
    if (!config || !periodoMasReciente) return null;
    return calcularMontoConRecargo(config, hoy);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [periodoMasReciente, config]);

  const subtotal = useMemo(
    () =>
      periodosPendientes
        .filter((p) => seleccionados.has(clavePeriodo(p)))
        .reduce((acc, p) => {
          const esElMasReciente = config && periodoMasReciente && clavePeriodo(p) === clavePeriodo(periodoMasReciente);
          return acc + (esElMasReciente ? calcularMontoConRecargo(config, hoy) : p.importeFacturado);
        }, 0),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [periodosPendientes, seleccionados, config, periodoMasReciente]
  );

  useEffect(() => {
    setMonto(formatMonto(subtotal));
  }, [subtotal]);

  if (cargando) {
    return (
      <div className="flex items-center justify-center gap-2 py-20 text-muted">
        <Loader2 size={18} className="animate-spin" />
        Cargando abonado...
      </div>
    );
  }

  if (!abonado || !accesoPermitido) {
    return (
      <EstadoVacio
        titulo="Abonado no encontrado"
        descripcion="No existe o no tenés acceso a este abonado."
        accion={
          <Link to="/abonados" className="text-sm font-medium text-primary hover:underline">
            Volver a Abonados
          </Link>
        }
      />
    );
  }

  const abonadoId = abonado.id;

  function toggleSeleccion(clave: string) {
    setSeleccionados((prev) => {
      const nuevo = new Set(prev);
      if (nuevo.has(clave)) nuevo.delete(clave);
      else nuevo.add(clave);
      return nuevo;
    });
  }

  function marcarTodos() {
    setSeleccionados(new Set(periodosPendientes.map(clavePeriodo)));
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (seleccionados.size === 0) {
      mostrarToast("Seleccioná al menos un período para registrar el pago", "error");
      return;
    }

    const periodos = periodosPendientes
      .filter((p) => seleccionados.has(clavePeriodo(p)))
      .map((p) => ({ mes: p.mes, anio: p.anio }));

    setEnviando(true);
    try {
      await apiPost(`/abonados/${abonadoId}/pagos`, {
        periodos,
        monto: parsearMonto(monto),
        metodoPago,
        fecha,
        comprobante: comprobante || undefined,
        observaciones: observaciones || undefined,
      });
      mostrarToast(`Pago de ${formatPesos(subtotal)} registrado correctamente`, "exito");
      navigate(`/abonados/${abonadoId}`);
    } catch (err) {
      mostrarToast(err instanceof ApiError ? err.message : "No se pudo registrar el pago", "error");
    } finally {
      setEnviando(false);
    }
  }

  return (
    <div className="mx-auto flex max-w-6xl flex-col gap-6">
      <div>
        <Link
          to={`/abonados/${abonado.id}`}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-muted hover:text-text"
        >
          <ArrowLeft size={16} />
          Volver al abonado
        </Link>
      </div>

      {/* Resumen del abonado */}
      <section className="grid grid-cols-1 gap-6 md:grid-cols-3">
        <div className="flex items-start justify-between rounded-xl border border-border bg-surface p-6 shadow-sm md:col-span-2">
          <div className="flex items-center gap-6">
            <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-xl bg-primary-bg text-primary">
              <User size={36} />
            </div>
            <div>
              <h2 className="text-lg font-semibold text-ink">{abonado.nombre}</h2>
              <div className="mt-1 flex flex-wrap items-center gap-2 text-sm text-muted">
                <span>N° {abonado.abonumero}</span>
                <span className="h-1 w-1 rounded-full bg-border-strong" />
                <span>{abonado.calle}</span>
                {esAdmin && sucursal && (
                  <>
                    <span className="h-1 w-1 rounded-full bg-border-strong" />
                    <span>{sucursal.nombre}</span>
                  </>
                )}
              </div>
              <div className="mt-3">
                <BadgeEstado estado={abonado.estado} />
              </div>
            </div>
          </div>
        </div>

        <div className="relative flex flex-col justify-between overflow-hidden rounded-xl bg-primary p-6 text-surface shadow-sm">
          <div className="relative z-10">
            <div className="mb-2 flex items-center justify-between">
              <p className="text-xs font-semibold uppercase tracking-wider opacity-80">
                Saldo total adeudado
              </p>
              <Wallet size={20} className="opacity-70" />
            </div>
            <p className="font-mono tabular-nums text-3xl font-extrabold tracking-tight">
              {formatPesos(abonado.saldoActual)}
            </p>
          </div>
          <Wallet size={110} className="pointer-events-none absolute -bottom-4 -right-4 opacity-10" />
        </div>
      </section>

      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
        {/* Selección de períodos */}
        <section className="flex flex-col gap-3 lg:col-span-7">
          <div className="mb-1 flex items-center justify-between">
            <h3 className="text-base font-semibold text-ink">Seleccionar períodos</h3>
            {periodosPendientes.length > 0 && (
              <button
                type="button"
                onClick={marcarTodos}
                className="text-xs font-semibold uppercase tracking-wide text-primary hover:underline"
              >
                Marcar todos
              </button>
            )}
          </div>

          {periodosPendientes.length === 0 ? (
            <EstadoVacio titulo="Sin deuda pendiente" descripcion="Este abonado no tiene períodos por cancelar." />
          ) : (
            <div className="flex flex-col gap-2">
              {periodosPendientes.map((p) => {
                const clave = clavePeriodo(p);
                const marcado = seleccionados.has(clave);
                return (
                  <label
                    key={clave}
                    className={`flex cursor-pointer items-center justify-between rounded-xl border bg-surface p-4 shadow-sm transition-colors ${
                      marcado ? "border-primary" : "border-border hover:border-primary-border"
                    }`}
                  >
                    <div className="flex items-center gap-4">
                      <input
                        type="checkbox"
                        checked={marcado}
                        onChange={() => toggleSeleccion(clave)}
                        className="h-5 w-5 rounded border-border-strong text-primary focus:ring-primary-border"
                      />
                      <div>
                        <p className="font-semibold text-ink">{formatPeriodo(p.mes, p.anio)}</p>
                        <p className="text-xs text-muted">
                          Vencimiento: {format(new Date(p.anio, p.mes - 1, 10), "dd/MM/yyyy")}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-6 text-right">
                      <BadgeEstado estado={p.estado} />
                      <span className="font-mono tabular-nums text-sm font-bold text-ink">
                        {formatPesos(p.importeFacturado)}
                      </span>
                    </div>
                  </label>
                );
              })}
            </div>
          )}

          {periodosPagados.length > 0 && (
            <div className="mt-2 flex flex-col gap-2">
              {periodosPagados.map((p) => (
                <div
                  key={clavePeriodo(p)}
                  className="flex items-center justify-between rounded-xl border border-border/70 bg-surface-muted p-4 opacity-70"
                >
                  <div className="flex items-center gap-4">
                    <CheckCircle2 size={20} className="text-success-soft" />
                    <div>
                      <p className="text-text">{formatPeriodo(p.mes, p.anio)}</p>
                      <p className="text-xs text-muted">
                        Pagado el{" "}
                        {p.fechaPago
                          ? format(parseISO(p.fechaPago), "dd/MM/yyyy", { locale: es })
                          : "—"}
                      </p>
                    </div>
                  </div>
                  <span className="font-mono tabular-nums text-sm text-faint">
                    {formatPesos(p.importeFacturado)}
                  </span>
                </div>
              ))}
            </div>
          )}

          <div className="mt-2 flex items-center justify-between rounded-xl border border-dashed border-border-strong bg-surface-muted p-4">
            <span className="text-sm text-muted">Subtotal seleccionado</span>
            <span className="font-mono tabular-nums text-lg font-bold text-ink">{formatPesos(subtotal)}</span>
          </div>

          {mesActualConRecargo !== null && (
            <p className="text-xs text-warning">
              El período más reciente incluye recargo por mora según el día de hoy ({formatPesos(mesActualConRecargo)}).
            </p>
          )}
        </section>

        {/* Formulario de pago */}
        <section className="flex flex-col gap-6 lg:col-span-5">
          <div className="rounded-xl border border-border bg-surface p-6 shadow-sm">
            <h3 className="mb-6 text-base font-semibold text-ink">Detalles del pago</h3>

            <form onSubmit={handleSubmit} className="flex flex-col gap-4">
              <label className="block text-sm">
                <span className="mb-1 block text-xs font-semibold uppercase tracking-wide text-muted">
                  Monto a cancelar
                </span>
                <div className="relative">
                  <span className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 font-bold text-ink">
                    $
                  </span>
                  <input
                    type="text"
                    value={monto}
                    onChange={(e) => setMonto(e.target.value)}
                    className="w-full rounded-lg border border-border py-3 pl-8 pr-4 text-lg font-bold text-primary focus:border-primary-border focus:outline-none focus:ring-4 focus:ring-primary-ring"
                  />
                </div>
              </label>

              <div>
                <span className="mb-1 block text-xs font-semibold uppercase tracking-wide text-muted">
                  Método de pago
                </span>
                <div className="grid grid-cols-3 gap-3">
                  {METODOS.map((m) => (
                    <label key={m.value} className="cursor-pointer">
                      <input
                        type="radio"
                        name="metodo_pago"
                        className="peer hidden"
                        checked={metodoPago === m.value}
                        onChange={() => setMetodoPago(m.value)}
                      />
                      <div className="rounded-lg border border-border p-3 text-center text-muted transition-all peer-checked:border-primary peer-checked:bg-primary-bg peer-checked:text-primary">
                        <m.icono size={18} className="mx-auto mb-1" />
                        <span className="text-xs font-bold uppercase">{m.label}</span>
                      </div>
                    </label>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <label className="block text-sm">
                  <span className="mb-1 block text-xs font-semibold uppercase tracking-wide text-muted">
                    Fecha
                  </span>
                  <input
                    type="date"
                    value={fecha}
                    onChange={(e) => setFecha(e.target.value)}
                    className="w-full rounded-lg border border-border px-4 py-2 text-sm text-text focus:border-primary-border focus:outline-none focus:ring-2 focus:ring-primary-ring"
                  />
                </label>
                <label className="block text-sm">
                  <span className="mb-1 block text-xs font-semibold uppercase tracking-wide text-muted">
                    Comprobante
                  </span>
                  <input
                    type="text"
                    value={comprobante}
                    onChange={(e) => setComprobante(e.target.value)}
                    placeholder="Nro operación"
                    className="w-full rounded-lg border border-border px-4 py-2 text-sm text-text focus:border-primary-border focus:outline-none focus:ring-2 focus:ring-primary-ring"
                  />
                </label>
              </div>

              <label className="block text-sm">
                <span className="mb-1 block text-xs font-semibold uppercase tracking-wide text-muted">
                  Observaciones
                </span>
                <textarea
                  value={observaciones}
                  onChange={(e) => setObservaciones(e.target.value)}
                  placeholder="Anotaciones adicionales..."
                  rows={3}
                  className="w-full resize-none rounded-lg border border-border px-4 py-2 text-sm text-text focus:border-primary-border focus:outline-none focus:ring-2 focus:ring-primary-ring"
                />
              </label>

              <div className="mt-4 flex flex-col gap-4 border-t border-border pt-4">
                <div className="flex items-center justify-between text-ink">
                  <span className="text-sm">Total a acreditar:</span>
                  <span className="font-mono tabular-nums text-xl font-extrabold">{formatPesos(subtotal)}</span>
                </div>

                <div className="flex flex-col gap-2">
                  <button
                    type="submit"
                    disabled={enviando}
                    className="flex w-full items-center justify-center gap-2 rounded-xl bg-primary py-3.5 text-sm font-bold text-surface shadow-lg transition-all hover:bg-primary-hover active:scale-[0.98] disabled:opacity-60"
                  >
                    {enviando ? <Loader2 size={18} className="animate-spin" /> : <CheckCircle2 size={18} />}
                    {enviando ? "Registrando..." : "Confirmar pago"}
                  </button>
                  <button
                    type="button"
                    onClick={() => navigate(`/abonados/${abonadoId}`)}
                    className="w-full rounded-xl border border-border bg-surface py-2.5 text-sm font-semibold text-text transition-all hover:bg-surface-muted"
                  >
                    Cancelar
                  </button>
                </div>
              </div>
            </form>
          </div>

          <div className="flex items-center justify-center gap-2 text-faint">
            <Lock size={13} />
            <p className="text-xs font-medium uppercase tracking-wide">Transacción segura y auditada</p>
          </div>
        </section>
      </div>
    </div>
  );
}
