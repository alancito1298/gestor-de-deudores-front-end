import { useEffect, useMemo, useState } from "react";
import type { FormEvent } from "react";
import { format } from "date-fns";
import { es } from "date-fns/locale";
import { Building2, CheckCircle2, Loader2, Pencil, Phone, Trash2, UploadCloud, Users, XCircle } from "lucide-react";
import { apiDelete, apiGet, apiPost, apiPut, ApiError } from "@/lib/api";
import type { ImportRecord, RespuestaPaginada, SucursalConStats } from "@/types";
import { useToast } from "@/context/ToastContext";
import CardKPI from "@/components/ui/CardKPI";
import ModalBase from "@/components/ui/ModalBase";
import EstadoVacio from "@/components/ui/EstadoVacio";

interface FormularioSucursal {
  nombre: string;
  localidad: string;
  telefono: string;
  direccion: string;
}

const FORM_VACIO: FormularioSucursal = { nombre: "", localidad: "", telefono: "", direccion: "" };

export default function SucursalesPage() {
  const { mostrarToast } = useToast();
  const [sucursales, setSucursales] = useState<SucursalConStats[]>([]);
  const [totalImports, setTotalImports] = useState(0);
  const [importsExitosos, setImportsExitosos] = useState(0);
  const [cargando, setCargando] = useState(true);
  const [guardando, setGuardando] = useState(false);

  const [modalAbierto, setModalAbierto] = useState(false);
  const [editando, setEditando] = useState<SucursalConStats | null>(null);
  const [form, setForm] = useState<FormularioSucursal>(FORM_VACIO);

  async function cargar() {
    setCargando(true);
    try {
      const [lista, importsRes] = await Promise.all([
        apiGet<SucursalConStats[]>("/sucursales"),
        apiGet<RespuestaPaginada<ImportRecord>>("/imports?pageSize=1000"),
      ]);
      setSucursales(lista);
      setTotalImports(importsRes.total);
      setImportsExitosos(importsRes.data.filter((i) => i.errores === 0).length);
    } catch (err) {
      mostrarToast(err instanceof ApiError ? err.message : "No se pudieron cargar las sucursales", "error");
    } finally {
      setCargando(false);
    }
  }

  useEffect(() => {
    cargar();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const totalAbonados = useMemo(() => sucursales.reduce((acc, s) => acc + s.totalAbonados, 0), [sucursales]);
  const tasaExito = totalImports === 0 ? 0 : Math.round((importsExitosos / totalImports) * 100);

  function abrirNueva() {
    setEditando(null);
    setForm(FORM_VACIO);
    setModalAbierto(true);
  }

  function abrirEdicion(s: SucursalConStats) {
    setEditando(s);
    setForm({ nombre: s.nombre, localidad: s.localidad, telefono: s.telefono ?? "", direccion: s.direccion ?? "" });
    setModalAbierto(true);
  }

  async function eliminar(s: SucursalConStats) {
    if (!window.confirm(`¿Eliminar la sucursal "${s.nombre}"? Esta acción no se puede deshacer.`)) return;
    try {
      await apiDelete(`/sucursales/${s.id}`);
      mostrarToast(`Sucursal "${s.nombre}" eliminada`, "exito");
      cargar();
    } catch (err) {
      mostrarToast(err instanceof ApiError ? err.message : "No se pudo eliminar la sucursal", "error");
    }
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!form.nombre.trim() || !form.localidad.trim()) {
      mostrarToast("Nombre y localidad son obligatorios", "error");
      return;
    }

    const body = {
      nombre: form.nombre,
      localidad: form.localidad,
      telefono: form.telefono || undefined,
      direccion: form.direccion || undefined,
    };

    setGuardando(true);
    try {
      if (editando) {
        await apiPut(`/sucursales/${editando.id}`, body);
        mostrarToast(`Sucursal "${form.nombre}" actualizada`, "exito");
      } else {
        await apiPost("/sucursales", body);
        mostrarToast(`Sucursal "${form.nombre}" creada`, "exito");
      }
      setModalAbierto(false);
      cargar();
    } catch (err) {
      mostrarToast(err instanceof ApiError ? err.message : "No se pudo guardar la sucursal", "error");
    } finally {
      setGuardando(false);
    }
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="flex items-center gap-2 text-xl font-semibold text-ink">
            <Building2 size={22} className="text-primary" />
            Gestión de Sucursales
          </h2>
          <p className="mt-1 text-sm text-muted">Administración centralizada de nodos regionales.</p>
        </div>
        <button
          type="button"
          onClick={abrirNueva}
          className="inline-flex items-center gap-2 rounded-xl bg-primary px-5 py-2.5 text-sm font-bold text-surface shadow-md hover:bg-primary-hover"
        >
          <Building2 size={16} />
          Nueva sucursal
        </button>
      </div>

      {cargando ? (
        <div className="flex items-center justify-center gap-2 rounded-xl border border-border bg-surface py-16 text-muted">
          <Loader2 size={18} className="animate-spin" />
          Cargando sucursales...
        </div>
      ) : (
        <>
          {/* Stats */}
          <div className="grid grid-cols-1 gap-4 md:grid-cols-4">
            <CardKPI icono={Building2} valor={String(sucursales.length).padStart(2, "0")} label="Sucursales activas" />
            <CardKPI icono={Users} valor={totalAbonados} label="Abonados totales" />
            <div className="flex items-center justify-between rounded-xl border border-border bg-sidebar p-4 text-surface shadow-sm md:col-span-2">
              <div>
                <p className="text-xs font-semibold uppercase tracking-widest text-surface/60">Estado de importaciones</p>
                <h3 className="mt-1 text-xl font-semibold">{tasaExito}% de éxito</h3>
              </div>
              <span className="rounded-full bg-success-soft/20 px-3 py-1 text-xs font-bold text-success-soft">
                {totalImports} REGISTROS
              </span>
            </div>
          </div>

          {/* Tabla */}
          <div className="overflow-hidden rounded-xl border border-border bg-surface shadow-sm">
            <div className="flex items-center justify-between border-b border-border bg-surface-muted px-6 py-4">
              <h3 className="text-base font-semibold text-ink">Listado de sucursales</h3>
            </div>

            {sucursales.length === 0 ? (
              <EstadoVacio titulo="No hay sucursales cargadas" accion={
                <button type="button" onClick={abrirNueva} className="text-sm font-medium text-primary hover:underline">
                  Crear la primera sucursal
                </button>
              } />
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full border-collapse text-sm">
                  <thead>
                    <tr className="bg-surface-muted">
                      <th className="border-b border-border p-4 text-left text-xs font-semibold uppercase tracking-wide text-muted">Nombre</th>
                      <th className="border-b border-border p-4 text-left text-xs font-semibold uppercase tracking-wide text-muted">Localidad</th>
                      <th className="border-b border-border p-4 text-left text-xs font-semibold uppercase tracking-wide text-muted">Teléfono</th>
                      <th className="border-b border-border p-4 text-right text-xs font-semibold uppercase tracking-wide text-muted">Abonados</th>
                      <th className="border-b border-border p-4 text-left text-xs font-semibold uppercase tracking-wide text-muted">Último import</th>
                      <th className="border-b border-border p-4 text-center text-xs font-semibold uppercase tracking-wide text-muted">Acciones</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {sucursales.map((s) => (
                      <tr key={s.id} className="hover:bg-surface-muted/70">
                        <td className="p-4">
                          <div className="flex items-center gap-3">
                            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary-bg text-primary">
                              <Building2 size={15} />
                            </div>
                            <span className="font-semibold text-ink">{s.nombre}</span>
                          </div>
                        </td>
                        <td className="p-4 text-muted">{s.localidad}</td>
                        <td className="p-4 font-mono tabular-nums text-text">
                          {s.telefono ? (
                            <span className="inline-flex items-center gap-1.5">
                              <Phone size={13} className="text-faint" />
                              {s.telefono}
                            </span>
                          ) : (
                            "—"
                          )}
                        </td>
                        <td className="p-4 text-right font-mono tabular-nums text-text">{s.totalAbonados}</td>
                        <td className="p-4">
                          {s.ultimoImport ? (
                            <div className="flex flex-col">
                              <span className="text-text">{format(new Date(s.ultimoImport.createdAt), "dd MMM, HH:mm", { locale: es })}</span>
                              <span
                                className={`inline-flex items-center gap-1 text-[11px] font-bold uppercase tracking-widest ${
                                  s.ultimoImport.errores === 0 ? "text-success" : "text-error"
                                }`}
                              >
                                {s.ultimoImport.errores === 0 ? <CheckCircle2 size={11} /> : <XCircle size={11} />}
                                {s.ultimoImport.errores === 0 ? "Éxito" : "Con errores"}
                              </span>
                            </div>
                          ) : (
                            <span className="inline-flex items-center gap-1.5 text-xs text-faint">
                              <UploadCloud size={13} />
                              Sin importaciones
                            </span>
                          )}
                        </td>
                        <td className="p-4">
                          <div className="flex items-center justify-center gap-1">
                            <button
                              type="button"
                              title="Editar sucursal"
                              onClick={() => abrirEdicion(s)}
                              className="rounded-lg p-2 text-primary hover:bg-primary-bg"
                            >
                              <Pencil size={16} />
                            </button>
                            <button
                              type="button"
                              title="Eliminar sucursal"
                              onClick={() => eliminar(s)}
                              className="rounded-lg p-2 text-error-soft hover:bg-error-bg"
                            >
                              <Trash2 size={16} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            <div className="flex items-center justify-between border-t border-border bg-surface-muted/50 px-6 py-3">
              <span className="text-sm text-muted">
                Mostrando <span className="font-medium text-text">{sucursales.length}</span> de{" "}
                <span className="font-medium text-text">{sucursales.length}</span> sucursales registradas.
              </span>
            </div>
          </div>
        </>
      )}

      <ModalBase
        abierto={modalAbierto}
        titulo={editando ? "Editar sucursal" : "Nueva sucursal"}
        onCerrar={() => setModalAbierto(false)}
        acciones={
          <>
            <button
              type="button"
              onClick={() => setModalAbierto(false)}
              className="px-4 py-2 text-sm font-semibold text-muted hover:text-text"
            >
              Cancelar
            </button>
            <button
              type="submit"
              form="form-sucursal"
              disabled={guardando}
              className="rounded-xl bg-primary px-6 py-2.5 text-sm font-bold text-surface shadow-md hover:bg-primary-hover disabled:opacity-60"
            >
              {guardando ? "Guardando..." : "Guardar sucursal"}
            </button>
          </>
        }
      >
        <form id="form-sucursal" onSubmit={handleSubmit} className="flex flex-col gap-4">
          <label className="block text-sm">
            <span className="mb-1 block text-xs font-semibold uppercase tracking-wide text-muted">Nombre de la sucursal</span>
            <input
              type="text"
              value={form.nombre}
              onChange={(e) => setForm((f) => ({ ...f, nombre: e.target.value }))}
              placeholder="Ej. Nodo Paraná"
              className="w-full rounded-lg border border-border px-4 py-2.5 text-sm focus:border-primary-border focus:outline-none focus:ring-2 focus:ring-primary-ring"
            />
          </label>

          <div className="grid grid-cols-2 gap-3">
            <label className="block text-sm">
              <span className="mb-1 block text-xs font-semibold uppercase tracking-wide text-muted">Localidad</span>
              <input
                type="text"
                value={form.localidad}
                onChange={(e) => setForm((f) => ({ ...f, localidad: e.target.value }))}
                placeholder="Ej. Paraná"
                className="w-full rounded-lg border border-border px-4 py-2.5 text-sm focus:border-primary-border focus:outline-none focus:ring-2 focus:ring-primary-ring"
              />
            </label>
            <label className="block text-sm">
              <span className="mb-1 block text-xs font-semibold uppercase tracking-wide text-muted">Teléfono</span>
              <input
                type="text"
                value={form.telefono}
                onChange={(e) => setForm((f) => ({ ...f, telefono: e.target.value }))}
                placeholder="034XX 000-000"
                className="w-full rounded-lg border border-border px-4 py-2.5 text-sm focus:border-primary-border focus:outline-none focus:ring-2 focus:ring-primary-ring"
              />
            </label>
          </div>

          <label className="block text-sm">
            <span className="mb-1 block text-xs font-semibold uppercase tracking-wide text-muted">Dirección física</span>
            <input
              type="text"
              value={form.direccion}
              onChange={(e) => setForm((f) => ({ ...f, direccion: e.target.value }))}
              placeholder="Calle y número..."
              className="w-full rounded-lg border border-border px-4 py-2.5 text-sm focus:border-primary-border focus:outline-none focus:ring-2 focus:ring-primary-ring"
            />
          </label>
        </form>
      </ModalBase>
    </div>
  );
}
