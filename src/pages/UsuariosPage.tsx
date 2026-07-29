import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import { Ban, CheckCircle2, KeyRound, Loader2, Pencil, UserPlus, Users } from "lucide-react";
import { apiGet, apiPatch, apiPost, apiPut, ApiError, construirQueryString } from "@/lib/api";
import type { Rol, RespuestaPaginada, Sucursal, Usuario } from "@/types";
import { useAuth } from "@/context/AuthContext";
import { useToast } from "@/context/ToastContext";
import BadgeRol from "@/components/ui/BadgeRol";
import CardKPI from "@/components/ui/CardKPI";
import EstadoVacio from "@/components/ui/EstadoVacio";
import ModalBase from "@/components/ui/ModalBase";
import Paginacion from "@/components/ui/Paginacion";
import SelectFiltro from "@/components/ui/SelectFiltro";

interface FormularioUsuario {
  nombre: string;
  email: string;
  password: string;
  rol: Rol;
  sucursalId: string;
}

const FORM_VACIO: FormularioUsuario = { nombre: "", email: "", password: "", rol: "COBRANZA", sucursalId: "" };

const OPCIONES_ROL = [
  { value: "ADMIN", label: "Administrador" },
  { value: "COBRANZA", label: "Cobranza" },
];

const OPCIONES_ACTIVO = [
  { value: "true", label: "Activo" },
  { value: "false", label: "Inactivo" },
];

export default function UsuariosPage() {
  const { usuario: usuarioActual } = useAuth();
  const { mostrarToast } = useToast();

  const [sucursales, setSucursales] = useState<Sucursal[]>([]);
  const [filtroRol, setFiltroRol] = useState("");
  const [filtroActivo, setFiltroActivo] = useState("");
  const [paginaActual, setPaginaActual] = useState(1);
  const [itemsPorPagina, setItemsPorPagina] = useState(20);

  const [datos, setDatos] = useState<Usuario[]>([]);
  const [total, setTotal] = useState(0);
  const [totalPaginas, setTotalPaginas] = useState(1);
  const [cargando, setCargando] = useState(true);
  const [guardando, setGuardando] = useState(false);

  const [modalAbierto, setModalAbierto] = useState(false);
  const [editando, setEditando] = useState<Usuario | null>(null);
  const [form, setForm] = useState<FormularioUsuario>(FORM_VACIO);

  const [passwordTemporal, setPasswordTemporal] = useState<{ nombre: string; password: string } | null>(null);

  useEffect(() => {
    apiGet<Sucursal[]>("/sucursales").then(setSucursales).catch(() => setSucursales([]));
  }, []);

  useEffect(() => {
    setPaginaActual(1);
  }, [filtroRol, filtroActivo]);

  async function cargar() {
    setCargando(true);
    try {
      const query = construirQueryString({
        rol: filtroRol,
        activo: filtroActivo,
        page: paginaActual,
        pageSize: itemsPorPagina,
      });
      const res = await apiGet<RespuestaPaginada<Usuario>>(`/usuarios${query}`);
      setDatos(res.data);
      setTotal(res.total);
      setTotalPaginas(res.totalPages);
    } catch (err) {
      mostrarToast(err instanceof ApiError ? err.message : "No se pudieron cargar los usuarios", "error");
    } finally {
      setCargando(false);
    }
  }

  useEffect(() => {
    cargar();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filtroRol, filtroActivo, paginaActual, itemsPorPagina]);

  const desde = total === 0 ? 0 : (paginaActual - 1) * itemsPorPagina + 1;
  const hasta = Math.min(paginaActual * itemsPorPagina, total);

  function abrirNuevo() {
    setEditando(null);
    setForm(FORM_VACIO);
    setModalAbierto(true);
  }

  function abrirEdicion(u: Usuario) {
    setEditando(u);
    setForm({ nombre: u.nombre, email: u.email, password: "", rol: u.rol, sucursalId: u.sucursalId ?? "" });
    setModalAbierto(true);
  }

  async function toggleActivo(u: Usuario) {
    try {
      await apiPatch(`/usuarios/${u.id}/toggle-activo`);
      mostrarToast(`Usuario ${u.activo ? "desactivado" : "activado"}`, "exito");
      cargar();
    } catch (err) {
      mostrarToast(err instanceof ApiError ? err.message : "No se pudo cambiar el estado del usuario", "error");
    }
  }

  async function resetearPassword(u: Usuario) {
    if (!window.confirm(`¿Generar una contraseña temporal para "${u.nombre}"?`)) return;
    try {
      const res = await apiPost<{ passwordTemporal: string }>(`/usuarios/${u.id}/reset-password`);
      setPasswordTemporal({ nombre: u.nombre, password: res.passwordTemporal });
    } catch (err) {
      mostrarToast(err instanceof ApiError ? err.message : "No se pudo resetear la contraseña", "error");
    }
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!form.nombre.trim() || !form.email.trim()) {
      mostrarToast("Nombre y email son obligatorios", "error");
      return;
    }
    if (!editando && form.password.trim().length < 4) {
      mostrarToast("La contraseña debe tener al menos 4 caracteres", "error");
      return;
    }
    if (form.rol === "COBRANZA" && !form.sucursalId) {
      mostrarToast("Un usuario de cobranza necesita una sucursal asignada", "error");
      return;
    }

    setGuardando(true);
    try {
      if (editando) {
        await apiPut(`/usuarios/${editando.id}`, {
          nombre: form.nombre,
          email: form.email,
          rol: form.rol,
          sucursalId: form.rol === "ADMIN" ? null : form.sucursalId,
        });
        mostrarToast(`Usuario "${form.nombre}" actualizado`, "exito");
      } else {
        await apiPost("/usuarios", {
          nombre: form.nombre,
          email: form.email,
          password: form.password,
          rol: form.rol,
          sucursalId: form.rol === "ADMIN" ? undefined : form.sucursalId,
        });
        mostrarToast(`Usuario "${form.nombre}" creado`, "exito");
      }
      setModalAbierto(false);
      cargar();
    } catch (err) {
      mostrarToast(err instanceof ApiError ? err.message : "No se pudo guardar el usuario", "error");
    } finally {
      setGuardando(false);
    }
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="flex items-center gap-2 text-xl font-semibold text-ink">
            <Users size={22} className="text-primary" />
            Gestión de Usuarios
          </h2>
          <p className="mt-1 text-sm text-muted">Administración de accesos al sistema.</p>
        </div>
        <button
          type="button"
          onClick={abrirNuevo}
          className="inline-flex items-center gap-2 rounded-xl bg-primary px-5 py-2.5 text-sm font-bold text-surface shadow-md hover:bg-primary-hover"
        >
          <UserPlus size={16} />
          Nuevo usuario
        </button>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <CardKPI icono={Users} valor={total} label="Usuarios registrados" />
      </div>

      <div className="flex flex-col gap-4 rounded-xl border border-border bg-surface p-4 shadow-sm sm:flex-row">
        <div className="w-full sm:max-w-xs">
          <SelectFiltro label="Rol" valor={filtroRol} opciones={OPCIONES_ROL} onCambiar={setFiltroRol} placeholder="Todos los roles" />
        </div>
        <div className="w-full sm:max-w-xs">
          <SelectFiltro label="Estado" valor={filtroActivo} opciones={OPCIONES_ACTIVO} onCambiar={setFiltroActivo} placeholder="Todos" />
        </div>
      </div>

      {cargando ? (
        <div className="flex items-center justify-center gap-2 rounded-xl border border-border bg-surface py-16 text-muted">
          <Loader2 size={18} className="animate-spin" />
          Cargando usuarios...
        </div>
      ) : datos.length === 0 ? (
        <EstadoVacio titulo="No hay usuarios con esos filtros" />
      ) : (
        <div className="overflow-hidden rounded-xl border border-border bg-surface shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-sm">
              <thead>
                <tr className="bg-surface-muted">
                  <th className="border-b border-border p-4 text-left text-xs font-semibold uppercase tracking-wide text-muted">Nombre</th>
                  <th className="border-b border-border p-4 text-left text-xs font-semibold uppercase tracking-wide text-muted">Email</th>
                  <th className="border-b border-border p-4 text-left text-xs font-semibold uppercase tracking-wide text-muted">Rol</th>
                  <th className="border-b border-border p-4 text-center text-xs font-semibold uppercase tracking-wide text-muted">Estado</th>
                  <th className="border-b border-border p-4 text-center text-xs font-semibold uppercase tracking-wide text-muted">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {datos.map((u) => {
                  const sucursal = sucursales.find((s) => s.id === u.sucursalId);
                  const esUnoMismo = u.id === usuarioActual?.id;
                  return (
                    <tr key={u.id} className="hover:bg-surface-muted/70">
                      <td className="p-4 font-semibold text-ink">{u.nombre}</td>
                      <td className="p-4 text-muted">{u.email}</td>
                      <td className="p-4">
                        <BadgeRol rol={u.rol} sucursalNombre={sucursal?.nombre} />
                      </td>
                      <td className="p-4 text-center">
                        {u.activo ? (
                          <span className="inline-flex items-center gap-1.5 rounded-full bg-success-bg px-2.5 py-1 text-[11px] font-bold text-success">
                            <CheckCircle2 size={13} />
                            Activo
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1.5 rounded-full bg-error-bg px-2.5 py-1 text-[11px] font-bold text-error">
                            <Ban size={13} />
                            Inactivo
                          </span>
                        )}
                      </td>
                      <td className="p-4">
                        <div className="flex items-center justify-center gap-1">
                          <button
                            type="button"
                            title="Editar usuario"
                            onClick={() => abrirEdicion(u)}
                            className="rounded-lg p-2 text-primary hover:bg-primary-bg"
                          >
                            <Pencil size={16} />
                          </button>
                          <button
                            type="button"
                            title="Resetear contraseña"
                            onClick={() => resetearPassword(u)}
                            className="rounded-lg p-2 text-primary hover:bg-primary-bg"
                          >
                            <KeyRound size={16} />
                          </button>
                          <button
                            type="button"
                            title={esUnoMismo ? "No podés desactivarte a vos mismo" : u.activo ? "Desactivar" : "Activar"}
                            onClick={() => toggleActivo(u)}
                            disabled={esUnoMismo}
                            className="rounded-lg p-2 text-error-soft hover:bg-error-bg disabled:cursor-not-allowed disabled:opacity-30"
                          >
                            {u.activo ? <Ban size={16} /> : <CheckCircle2 size={16} />}
                          </button>
                        </div>
                      </td>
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

      <ModalBase
        abierto={modalAbierto}
        titulo={editando ? "Editar usuario" : "Nuevo usuario"}
        onCerrar={() => setModalAbierto(false)}
        acciones={
          <>
            <button type="button" onClick={() => setModalAbierto(false)} className="px-4 py-2 text-sm font-semibold text-muted hover:text-text">
              Cancelar
            </button>
            <button
              type="submit"
              form="form-usuario"
              disabled={guardando}
              className="rounded-xl bg-primary px-6 py-2.5 text-sm font-bold text-surface shadow-md hover:bg-primary-hover disabled:opacity-60"
            >
              {guardando ? "Guardando..." : "Guardar usuario"}
            </button>
          </>
        }
      >
        <form id="form-usuario" onSubmit={handleSubmit} className="flex flex-col gap-4">
          <label className="block text-sm">
            <span className="mb-1 block text-xs font-semibold uppercase tracking-wide text-muted">Nombre</span>
            <input
              type="text"
              value={form.nombre}
              onChange={(e) => setForm((f) => ({ ...f, nombre: e.target.value }))}
              className="w-full rounded-lg border border-border px-4 py-2.5 text-sm focus:border-primary-border focus:outline-none focus:ring-2 focus:ring-primary-ring"
            />
          </label>

          <label className="block text-sm">
            <span className="mb-1 block text-xs font-semibold uppercase tracking-wide text-muted">Email</span>
            <input
              type="email"
              value={form.email}
              onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
              className="w-full rounded-lg border border-border px-4 py-2.5 text-sm focus:border-primary-border focus:outline-none focus:ring-2 focus:ring-primary-ring"
            />
          </label>

          {!editando && (
            <label className="block text-sm">
              <span className="mb-1 block text-xs font-semibold uppercase tracking-wide text-muted">Contraseña inicial</span>
              <input
                type="text"
                value={form.password}
                onChange={(e) => setForm((f) => ({ ...f, password: e.target.value }))}
                className="w-full rounded-lg border border-border px-4 py-2.5 text-sm focus:border-primary-border focus:outline-none focus:ring-2 focus:ring-primary-ring"
              />
            </label>
          )}

          <div className="grid grid-cols-2 gap-3">
            <SelectFiltro
              label="Rol"
              valor={form.rol}
              opciones={OPCIONES_ROL}
              onCambiar={(valor) => setForm((f) => ({ ...f, rol: valor as Rol, sucursalId: valor === "ADMIN" ? "" : f.sucursalId }))}
              placeholder="Seleccionar..."
            />
            {form.rol === "COBRANZA" && (
              <SelectFiltro
                label="Sucursal"
                valor={form.sucursalId}
                opciones={sucursales.map((s) => ({ value: s.id, label: s.nombre }))}
                onCambiar={(valor) => setForm((f) => ({ ...f, sucursalId: valor }))}
                placeholder="Seleccionar..."
              />
            )}
          </div>
        </form>
      </ModalBase>

      <ModalBase
        abierto={passwordTemporal !== null}
        titulo="Contraseña temporal generada"
        onCerrar={() => setPasswordTemporal(null)}
        acciones={
          <button
            type="button"
            onClick={() => setPasswordTemporal(null)}
            className="rounded-xl bg-primary px-6 py-2.5 text-sm font-bold text-surface shadow-md hover:bg-primary-hover"
          >
            Entendido
          </button>
        }
      >
        {passwordTemporal && (
          <div className="flex flex-col gap-2 text-sm">
            <p className="text-muted">
              Nueva contraseña temporal para <span className="font-semibold text-ink">{passwordTemporal.nombre}</span>:
            </p>
            <p className="rounded-lg border border-dashed border-border-strong bg-surface-muted px-4 py-3 text-center font-mono text-lg font-bold tracking-wider text-ink">
              {passwordTemporal.password}
            </p>
            <p className="text-xs text-faint">Comunicásela al usuario para que ingrese y la cambie.</p>
          </div>
        )}
      </ModalBase>
    </div>
  );
}
