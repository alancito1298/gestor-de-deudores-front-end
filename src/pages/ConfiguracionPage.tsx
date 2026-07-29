import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import { Loader2, Save, Settings } from "lucide-react";
import { apiGet, apiPut, ApiError } from "@/lib/api";
import { useToast } from "@/context/ToastContext";
import { formatPesos } from "@/utils/format";
import type { Configuracion } from "@/types";

interface Formulario {
  montoMensual: string;
  recargoDia1: string;
  recargoMonto1: string;
  recargoDia2: string;
  recargoMonto2: string;
  recargoDia3: string;
  recargoMonto3: string;
}

function configAFormulario(c: Configuracion): Formulario {
  return {
    montoMensual: String(c.montoMensual),
    recargoDia1: String(c.recargoDia1),
    recargoMonto1: String(c.recargoMonto1),
    recargoDia2: String(c.recargoDia2),
    recargoMonto2: String(c.recargoMonto2),
    recargoDia3: String(c.recargoDia3),
    recargoMonto3: String(c.recargoMonto3),
  };
}

export default function ConfiguracionPage() {
  const { mostrarToast } = useToast();
  const [config, setConfig] = useState<Configuracion | null>(null);
  const [form, setForm] = useState<Formulario | null>(null);
  const [cargando, setCargando] = useState(true);
  const [guardando, setGuardando] = useState(false);

  useEffect(() => {
    apiGet<Configuracion>("/configuracion")
      .then((data) => {
        setConfig(data);
        setForm(configAFormulario(data));
      })
      .catch((err: unknown) => {
        mostrarToast(err instanceof ApiError ? err.message : "No se pudo cargar la configuración", "error");
      })
      .finally(() => setCargando(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function actualizarCampo(campo: keyof Formulario, valor: string) {
    setForm((f) => (f ? { ...f, [campo]: valor } : f));
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!form) return;

    const body = {
      montoMensual: Number(form.montoMensual),
      recargoDia1: Number(form.recargoDia1),
      recargoMonto1: Number(form.recargoMonto1),
      recargoDia2: Number(form.recargoDia2),
      recargoMonto2: Number(form.recargoMonto2),
      recargoDia3: Number(form.recargoDia3),
      recargoMonto3: Number(form.recargoMonto3),
    };

    if (Object.values(body).some((v) => Number.isNaN(v) || v < 0)) {
      mostrarToast("Todos los valores deben ser números válidos", "error");
      return;
    }

    setGuardando(true);
    try {
      const actualizado = await apiPut<Configuracion>("/configuracion", body);
      setConfig(actualizado);
      setForm(configAFormulario(actualizado));
      mostrarToast("Configuración actualizada", "exito");
    } catch (err) {
      mostrarToast(err instanceof ApiError ? err.message : "No se pudo guardar la configuración", "error");
    } finally {
      setGuardando(false);
    }
  }

  if (cargando || !form || !config) {
    return (
      <div className="flex items-center justify-center gap-2 py-20 text-muted">
        <Loader2 size={18} className="animate-spin" />
        Cargando configuración...
      </div>
    );
  }

  const montoPreview =
    Number(form.montoMensual) +
    Number(form.recargoMonto1) +
    Number(form.recargoMonto2) +
    Number(form.recargoMonto3);

  return (
    <div className="mx-auto flex max-w-2xl flex-col gap-6">
      <div>
        <h2 className="flex items-center gap-2 text-xl font-semibold text-ink">
          <Settings size={22} className="text-primary" />
          Configuración
        </h2>
        <p className="mt-1 text-sm text-muted">
          Monto mensual y recargos por mora aplicados según el día del mes.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="flex flex-col gap-6 rounded-xl border border-border bg-surface p-6 shadow-sm">
        <label className="block text-sm">
          <span className="mb-1 block text-xs font-semibold uppercase tracking-wide text-muted">Monto mensual base</span>
          <div className="relative max-w-xs">
            <span className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 font-bold text-ink">$</span>
            <input
              type="number"
              min={0}
              value={form.montoMensual}
              onChange={(e) => actualizarCampo("montoMensual", e.target.value)}
              className="w-full rounded-lg border border-border py-2.5 pl-8 pr-4 text-sm font-bold text-primary focus:border-primary-border focus:outline-none focus:ring-2 focus:ring-primary-ring"
            />
          </div>
        </label>

        <div>
          <span className="mb-2 block text-xs font-semibold uppercase tracking-wide text-muted">
            Recargos por mora (se acumulan si no se pagó para esa fecha)
          </span>
          <div className="flex flex-col gap-3">
            {(
              [
                ["recargoDia1", "recargoMonto1", "Primer recargo"],
                ["recargoDia2", "recargoMonto2", "Segundo recargo"],
                ["recargoDia3", "recargoMonto3", "Tercer recargo"],
              ] as const
            ).map(([campoDia, campoMonto, label]) => (
              <div key={campoDia} className="grid grid-cols-3 items-end gap-3 rounded-lg border border-border p-3">
                <span className="col-span-3 text-xs font-semibold text-muted sm:col-span-1 sm:self-center">{label}</span>
                <label className="block text-sm">
                  <span className="mb-1 block text-[11px] font-medium uppercase tracking-wide text-faint">Día del mes</span>
                  <input
                    type="number"
                    min={1}
                    max={31}
                    value={form[campoDia]}
                    onChange={(e) => actualizarCampo(campoDia, e.target.value)}
                    className="w-full rounded-md border border-border px-3 py-2 text-sm focus:border-primary-border focus:outline-none focus:ring-2 focus:ring-primary-ring"
                  />
                </label>
                <label className="block text-sm">
                  <span className="mb-1 block text-[11px] font-medium uppercase tracking-wide text-faint">Recargo ($)</span>
                  <input
                    type="number"
                    min={0}
                    value={form[campoMonto]}
                    onChange={(e) => actualizarCampo(campoMonto, e.target.value)}
                    className="w-full rounded-md border border-border px-3 py-2 text-sm focus:border-primary-border focus:outline-none focus:ring-2 focus:ring-primary-ring"
                  />
                </label>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-lg border border-dashed border-border-strong bg-surface-muted p-4 text-sm text-muted">
          Si un abonado no paga en todo el mes, el monto a cobrar llega a{" "}
          <span className="font-mono font-bold text-ink">{formatPesos(montoPreview)}</span> a partir del día{" "}
          {form.recargoDia3}.
        </div>

        <button
          type="submit"
          disabled={guardando}
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-primary py-3 text-sm font-bold text-surface shadow-md transition-all hover:bg-primary-hover disabled:opacity-60 sm:w-auto sm:px-8"
        >
          {guardando ? <Loader2 size={16} className="animate-spin" /> : <Save size={16} />}
          {guardando ? "Guardando..." : "Guardar configuración"}
        </button>
      </form>
    </div>
  );
}
