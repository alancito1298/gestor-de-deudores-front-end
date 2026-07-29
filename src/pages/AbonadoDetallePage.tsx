import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import { Link } from "react-router-dom";
import { Ban, CheckCircle2, Loader2, MapPin, Phone, Receipt } from "lucide-react";
import { useAbonado } from "@/hooks/useAbonado";
import { useAuth } from "@/context/AuthContext";
import { useToast } from "@/context/ToastContext";
import { apiGet, apiPost, ApiError } from "@/lib/api";
import BadgeEstado from "@/components/ui/BadgeEstado";
import EstadoVacio from "@/components/ui/EstadoVacio";
import ModalBase from "@/components/ui/ModalBase";
import { formatFecha, formatPeriodo, formatPesos } from "@/utils/format";
import type { Sucursal } from "@/types";

export default function AbonadoDetallePage() {
  const { abonado, cargando, accesoPermitido, recargar } = useAbonado();
  const { esAdmin } = useAuth();
  const { mostrarToast } = useToast();
  const [sucursal, setSucursal] = useState<Sucursal | null>(null);

  const [modalSuspensionAbierto, setModalSuspensionAbierto] = useState(false);
  const [motivoSuspension, setMotivoSuspension] = useState("");
  const [procesandoSuspension, setProcesandoSuspension] = useState(false);

  useEffect(() => {
    if (!esAdmin || !abonado) {
      setSucursal(null);
      return;
    }
    apiGet<Sucursal[]>("/sucursales")
      .then((lista) => setSucursal(lista.find((s) => s.id === abonado.sucursalId) ?? null))
      .catch(() => setSucursal(null));
  }, [esAdmin, abonado]);

  async function confirmarSuspension(e: FormEvent) {
    e.preventDefault();
    if (!abonado) return;
    setProcesandoSuspension(true);
    try {
      await apiPost(`/abonados/${abonado.id}/suspender`, { motivo: motivoSuspension || undefined });
      mostrarToast("Servicio suspendido", "exito");
      setModalSuspensionAbierto(false);
      setMotivoSuspension("");
      recargar();
    } catch (err) {
      mostrarToast(err instanceof ApiError ? err.message : "No se pudo suspender el servicio", "error");
    } finally {
      setProcesandoSuspension(false);
    }
  }

  async function reactivarServicio() {
    if (!abonado) return;
    if (!window.confirm(`¿Reactivar el servicio de "${abonado.nombre}"?`)) return;
    try {
      await apiPost(`/abonados/${abonado.id}/reactivar`);
      mostrarToast("Servicio reactivado", "exito");
      recargar();
    } catch (err) {
      mostrarToast(err instanceof ApiError ? err.message : "No se pudo reactivar el servicio", "error");
    }
  }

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

  const historialOrdenado = [...abonado.historial].sort((a, b) => (b.anio - a.anio) || (b.mes - a.mes));

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-semibold text-ink">{abonado.nombre}</h2>
          <p className="text-sm text-muted">N° {abonado.abonumero}</p>
        </div>
        <div className="flex items-center gap-3">
          <BadgeEstado estado={abonado.estado} />
          {abonado.suspendido ? (
            <button
              type="button"
              onClick={reactivarServicio}
              className="inline-flex items-center gap-2 rounded-md border border-border bg-surface px-4 py-2 text-sm font-medium text-success hover:bg-success-bg"
            >
              <CheckCircle2 size={16} />
              Reactivar servicio
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setModalSuspensionAbierto(true)}
              className="inline-flex items-center gap-2 rounded-md border border-border bg-surface px-4 py-2 text-sm font-medium text-error hover:bg-error-bg"
            >
              <Ban size={16} />
              Suspender servicio
            </button>
          )}
          <Link
            to={`/abonados/${abonado.id}/pago`}
            className="inline-flex items-center gap-2 rounded-md bg-primary px-4 py-2 text-sm font-medium text-surface hover:bg-primary-hover"
          >
            <Receipt size={16} />
            Registrar pago
          </Link>
        </div>
      </div>

      {abonado.suspendido && (
        <div className="flex items-center gap-2 rounded-xl border border-error-border/40 bg-error-bg px-4 py-3 text-sm text-error">
          <Ban size={16} />
          <span>
            Servicio suspendido{abonado.motivoSuspension ? ` — ${abonado.motivoSuspension}` : ""}
          </span>
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-xl border border-border bg-surface p-4 shadow-sm sm:col-span-2">
          <p className="mb-3 text-xs font-semibold uppercase tracking-wide text-faint">Datos del abonado</p>
          <div className="flex flex-col gap-2 text-sm text-text">
            <span className="flex items-center gap-2">
              <MapPin size={14} className="text-faint" />
              {abonado.calle}
              {esAdmin && sucursal && <span className="text-muted">— {sucursal.nombre}</span>}
            </span>
            {abonado.telefono && (
              <span className="flex items-center gap-2">
                <Phone size={14} className="text-faint" />
                {abonado.telefono}
              </span>
            )}
            {abonado.observaciones && <p className="text-xs italic text-muted">{abonado.observaciones}</p>}
          </div>
        </div>

        <div className="rounded-xl border border-border bg-surface p-4 shadow-sm">
          <p className="text-xs font-semibold uppercase tracking-wide text-faint">Saldo actual</p>
          <p className="mt-1 font-mono text-2xl font-bold tabular-nums text-ink">{formatPesos(abonado.saldoActual)}</p>
        </div>
      </div>

      <div className="overflow-hidden rounded-xl border border-border bg-surface shadow-sm">
        <div className="border-b border-border bg-surface-muted px-5 py-4">
          <h3 className="text-base font-semibold text-ink">Historial de períodos</h3>
        </div>
        {historialOrdenado.length === 0 ? (
          <p className="px-5 py-8 text-center text-sm text-faint">Sin períodos registrados todavía.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-sm">
              <thead>
                <tr className="bg-surface-muted">
                  <th className="border-b border-border p-3 text-left text-xs font-semibold uppercase tracking-wide text-muted">Período</th>
                  <th className="border-b border-border p-3 text-right text-xs font-semibold uppercase tracking-wide text-muted">Facturado</th>
                  <th className="border-b border-border p-3 text-right text-xs font-semibold uppercase tracking-wide text-muted">Saldo</th>
                  <th className="border-b border-border p-3 text-center text-xs font-semibold uppercase tracking-wide text-muted">Estado</th>
                  <th className="border-b border-border p-3 text-left text-xs font-semibold uppercase tracking-wide text-muted">Pago</th>
                  <th className="border-b border-border p-3 text-left text-xs font-semibold uppercase tracking-wide text-muted">Observaciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {historialOrdenado.map((p) => (
                  <tr key={`${p.anio}-${p.mes}`}>
                    <td className="p-3 font-medium text-ink">{formatPeriodo(p.mes, p.anio)}</td>
                    <td className="p-3 text-right font-mono tabular-nums text-text">{formatPesos(p.importeFacturado)}</td>
                    <td className="p-3 text-right font-mono tabular-nums text-text">{formatPesos(p.saldo)}</td>
                    <td className="p-3 text-center">
                      <BadgeEstado estado={p.estado} />
                    </td>
                    <td className="p-3 text-xs text-muted">
                      {p.fechaPago ? formatFecha(p.fechaPago) : "—"}
                    </td>
                    <td className="p-3 text-xs italic text-faint">{p.observaciones ?? "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <ModalBase
        abierto={modalSuspensionAbierto}
        titulo="Suspender servicio"
        onCerrar={() => setModalSuspensionAbierto(false)}
        acciones={
          <>
            <button
              type="button"
              onClick={() => setModalSuspensionAbierto(false)}
              className="px-4 py-2 text-sm font-semibold text-muted hover:text-text"
            >
              Cancelar
            </button>
            <button
              type="submit"
              form="form-suspender"
              disabled={procesandoSuspension}
              className="rounded-xl bg-error px-6 py-2.5 text-sm font-bold text-surface shadow-md hover:opacity-90 disabled:opacity-60"
            >
              {procesandoSuspension ? "Suspendiendo..." : "Suspender servicio"}
            </button>
          </>
        }
      >
        <form id="form-suspender" onSubmit={confirmarSuspension} className="flex flex-col gap-4">
          <p className="text-sm text-muted">
            Esto marca a <span className="font-semibold text-ink">{abonado.nombre}</span> como inactivo, independientemente de su estado de deuda.
          </p>
          <label className="block text-sm">
            <span className="mb-1 block text-xs font-semibold uppercase tracking-wide text-muted">Motivo (opcional)</span>
            <textarea
              value={motivoSuspension}
              onChange={(e) => setMotivoSuspension(e.target.value)}
              placeholder="Ej. Corte por falta de pago, pedido del cliente..."
              rows={3}
              className="w-full resize-none rounded-lg border border-border px-4 py-2 text-sm text-text focus:border-primary-border focus:outline-none focus:ring-2 focus:ring-primary-ring"
            />
          </label>
        </form>
      </ModalBase>
    </div>
  );
}
