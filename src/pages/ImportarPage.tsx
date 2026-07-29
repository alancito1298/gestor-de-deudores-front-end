import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  Check,
  CheckCircle2,
  ClipboardList,
  Download,
  Info,
  Loader2,
  PlayCircle,
  RotateCcw,
  UploadCloud,
  XCircle,
} from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { useToast } from "@/context/ToastContext";
import { apiDownload, apiGet, apiPost, ApiError, construirQueryString, descargarBlob } from "@/lib/api";
import type { EstadoDeuda, PestanaDetectada, ProcesarImportResponse, Sucursal, UploadImportResponse } from "@/types";
import { ESTADOS_CONFIG } from "@/utils/estados";
import ZonaUpload from "@/components/ui/ZonaUpload";
import SelectFiltro from "@/components/ui/SelectFiltro";
import BotonExportar from "@/components/ui/BotonExportar";

const MESES_NOMBRES = [
  "Enero", "Febrero", "Marzo", "Abril", "Mayo", "Junio",
  "Julio", "Agosto", "Septiembre", "Octubre", "Noviembre", "Diciembre",
];
const ANIO_ACTUAL = new Date().getFullYear();
const OPCIONES_ANIO = [ANIO_ACTUAL - 2, ANIO_ACTUAL - 1, ANIO_ACTUAL, ANIO_ACTUAL + 1].map((a) => ({
  value: String(a),
  label: String(a),
}));
const OPCIONES_MES = MESES_NOMBRES.map((m, idx) => ({ value: String(idx + 1), label: m }));
const OPCIONES_ESTADO = (Object.keys(ESTADOS_CONFIG) as EstadoDeuda[]).map((estado) => ({
  value: estado,
  label: ESTADOS_CONFIG[estado].label,
}));

const PASOS = [
  { numero: 1, label: "Archivo" },
  { numero: 2, label: "Períodos" },
  { numero: 3, label: "Resultado" },
];

function clavePestana(t: { mes: number; anio: number }): string {
  return `${t.anio}-${t.mes}`;
}

export default function ImportarPage() {
  const { esAdmin, sucursalId: sucursalIdUsuario } = useAuth();
  const { mostrarToast } = useToast();
  const navigate = useNavigate();

  const [sucursales, setSucursales] = useState<Sucursal[]>([]);

  useEffect(() => {
    if (!esAdmin) return;
    apiGet<Sucursal[]>("/sucursales").then(setSucursales).catch(() => setSucursales([]));
  }, [esAdmin]);

  const [tabActiva, setTabActiva] = useState<"cargar" | "descargar">("cargar");

  // --- Cargar archivo ---
  const [paso, setPaso] = useState<1 | 2 | 3>(1);
  const [sucursalId, setSucursalId] = useState(sucursalIdUsuario ?? "");
  const [archivo, setArchivo] = useState<File | null>(null);
  const [subiendo, setSubiendo] = useState(false);
  const [uploadId, setUploadId] = useState<string | null>(null);
  const [tabs, setTabs] = useState<PestanaDetectada[]>([]);
  const [seleccionadas, setSeleccionadas] = useState<Set<string>>(new Set());
  const [procesando, setProcesando] = useState(false);
  const [resultado, setResultado] = useState<ProcesarImportResponse | null>(null);

  const sucursalActual = sucursales.find((s) => s.id === sucursalId);

  async function handleArchivo(nuevoArchivo: File) {
    if (!sucursalId) {
      mostrarToast("Seleccioná una sucursal antes de subir el archivo", "error");
      return;
    }

    setArchivo(nuevoArchivo);
    setSubiendo(true);
    try {
      const formData = new FormData();
      formData.append("archivo", nuevoArchivo);
      formData.append("sucursalId", sucursalId);
      const res = await apiPost<UploadImportResponse>("/imports/upload", formData);
      setUploadId(res.uploadId);
      setTabs(res.pestanas);
      setSeleccionadas(new Set(res.pestanas.filter((t) => !t.yaImportado).map(clavePestana)));
      setPaso(2);
    } catch (err) {
      mostrarToast(err instanceof ApiError ? err.message : "No se pudo procesar el archivo", "error");
      setArchivo(null);
    } finally {
      setSubiendo(false);
    }
  }

  function toggleTab(clave: string) {
    setSeleccionadas((prev) => {
      const nuevo = new Set(prev);
      if (nuevo.has(clave)) nuevo.delete(clave);
      else nuevo.add(clave);
      return nuevo;
    });
  }

  async function procesarImportacion() {
    if (seleccionadas.size === 0) {
      mostrarToast("Seleccioná al menos un período para procesar", "error");
      return;
    }
    if (!uploadId) return;

    setProcesando(true);
    try {
      const periodos = tabs.filter((t) => seleccionadas.has(clavePestana(t))).map((t) => ({ mes: t.mes, anio: t.anio }));
      const res = await apiPost<ProcesarImportResponse>(`/imports/${uploadId}/procesar`, { periodos });
      setResultado(res);
      setPaso(3);
    } catch (err) {
      mostrarToast(err instanceof ApiError ? err.message : "No se pudo procesar la importación", "error");
    } finally {
      setProcesando(false);
    }
  }

  function reiniciar() {
    setPaso(1);
    setArchivo(null);
    setUploadId(null);
    setTabs([]);
    setSeleccionadas(new Set());
    setResultado(null);
  }

  // --- Descargar planilla ---
  const [descSucursalId, setDescSucursalId] = useState(sucursalIdUsuario ?? "");
  const [descMes, setDescMes] = useState("");
  const [descAnio, setDescAnio] = useState(String(ANIO_ACTUAL));
  const [descEstado, setDescEstado] = useState("");
  const [descargando, setDescargando] = useState(false);

  const descSucursalActual = sucursales.find((s) => s.id === descSucursalId);

  async function descargarPlanilla() {
    if (!descSucursalId || !descMes || !descAnio) {
      mostrarToast("Seleccioná sucursal, mes y año para descargar", "error");
      return;
    }

    setDescargando(true);
    try {
      const query = construirQueryString({
        sucursalId: descSucursalId,
        mes: Number(descMes),
        anio: Number(descAnio),
        estado: descEstado,
      });
      const blob = await apiDownload(`/abonados/descargar${query}`);
      const nombreSucursal = descSucursalActual?.nombre.toLowerCase().replace(/\s+/g, "-") ?? "sucursal";
      descargarBlob(blob, `planilla-${nombreSucursal}-${descMes.padStart(2, "0")}-${descAnio}.xlsx`);
      mostrarToast("Planilla descargada", "exito");
    } catch (err) {
      mostrarToast(err instanceof ApiError ? err.message : "No se pudo descargar la planilla", "error");
    } finally {
      setDescargando(false);
    }
  }

  return (
    <div className="mx-auto flex max-w-5xl flex-col gap-6">
      <div>
        <h2 className="text-xl font-semibold text-ink">Importar Excel de recaudación</h2>
        <p className="mt-1 text-sm text-muted">
          Cargá los pagos recibidos o descargá la planilla de un período para trabajarla.
        </p>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 rounded-xl border border-border bg-surface-muted p-1">
        <button
          type="button"
          onClick={() => setTabActiva("cargar")}
          className={`flex flex-1 items-center justify-center gap-2 rounded-lg py-2.5 text-sm font-bold transition-colors ${
            tabActiva === "cargar" ? "bg-surface text-primary shadow-sm" : "text-muted hover:text-ink"
          }`}
        >
          <UploadCloud size={16} />
          Cargar archivo
        </button>
        <button
          type="button"
          onClick={() => setTabActiva("descargar")}
          className={`flex flex-1 items-center justify-center gap-2 rounded-lg py-2.5 text-sm font-bold transition-colors ${
            tabActiva === "descargar" ? "bg-surface text-primary shadow-sm" : "text-muted hover:text-ink"
          }`}
        >
          <Download size={16} />
          Descargar planilla
        </button>
      </div>

      {tabActiva === "cargar" && (
        <div className="flex flex-col gap-8">
          {/* Stepper */}
          <div className="flex items-center">
            {PASOS.map((p, idx) => (
              <div key={p.numero} className="flex flex-1 items-center last:flex-none">
                <div className="flex flex-col items-center gap-1.5">
                  <div
                    className={`flex h-9 w-9 items-center justify-center rounded-full text-sm font-bold transition-colors ${
                      paso >= p.numero ? "bg-primary text-surface" : "bg-surface-strong text-faint"
                    }`}
                  >
                    {paso > p.numero ? <Check size={16} /> : p.numero}
                  </div>
                  <span className={`text-xs font-medium ${paso >= p.numero ? "text-primary" : "text-faint"}`}>{p.label}</span>
                </div>
                {idx < PASOS.length - 1 && (
                  <div className={`mx-2 h-0.5 flex-1 transition-colors ${paso > p.numero ? "bg-primary" : "bg-border"}`} />
                )}
              </div>
            ))}
          </div>

          {/* Paso 1: Sucursal + archivo */}
          {paso === 1 && (
            <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
              <div className="flex flex-col gap-4 md:col-span-1">
                <div className="rounded-xl border border-border bg-surface p-5 shadow-sm">
                  {esAdmin ? (
                    <SelectFiltro
                      label="Sucursal de destino"
                      valor={sucursalId}
                      opciones={sucursales.map((s) => ({ value: s.id, label: s.nombre }))}
                      onCambiar={setSucursalId}
                      placeholder="Seleccionar..."
                    />
                  ) : (
                    <div>
                      <span className="mb-1 block text-xs font-semibold uppercase tracking-wide text-muted">Sucursal de destino</span>
                      <p className="font-semibold text-ink">{sucursalActual?.nombre ?? "—"}</p>
                    </div>
                  )}
                  <p className="mt-3 text-xs italic text-muted">
                    {esAdmin ? "Rol: Administrador. Podés seleccionar cualquier sucursal." : "Rol: Cobranza. Sucursal fija."}
                  </p>
                </div>

                <div className="rounded-xl border border-primary-border/40 bg-primary-bg p-5">
                  <h4 className="mb-2 flex items-center gap-2 font-bold text-primary">
                    <Info size={16} />
                    Instrucciones
                  </h4>
                  <ul className="space-y-2 text-sm text-text">
                    <li>• El archivo debe estar en formato .xlsx</li>
                    <li>• Las pestañas deben seguir el formato MES-AÑO.</li>
                    <li>• No modifiques el orden de las columnas del template.</li>
                  </ul>
                </div>
              </div>

              <div className="md:col-span-2">
                {subiendo ? (
                  <div className="flex h-full flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-border-strong bg-surface-muted px-6 py-10 text-center">
                    <Loader2 size={28} className="animate-spin text-primary" />
                    <p className="text-sm font-medium text-text">Leyendo el archivo...</p>
                  </div>
                ) : (
                  <ZonaUpload onArchivoSeleccionado={handleArchivo} archivoActual={archivo} />
                )}
              </div>
            </div>
          )}

          {/* Paso 2: Selección de pestañas */}
          {paso === 2 && (
            <div className="overflow-hidden rounded-xl border border-border bg-surface shadow-sm">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border bg-surface-muted px-6 py-4">
                <h3 className="font-bold text-ink">
                  Pestañas detectadas en: <span className="text-primary">{archivo?.name}</span>
                </h3>
                <div className="flex items-center gap-2 text-sm">
                  <button
                    type="button"
                    onClick={() => setSeleccionadas(new Set(tabs.map(clavePestana)))}
                    className="font-bold text-primary hover:underline"
                  >
                    Marcar todo
                  </button>
                  <span className="text-faint">|</span>
                  <button
                    type="button"
                    onClick={() => setSeleccionadas(new Set())}
                    className="text-muted hover:underline"
                  >
                    Desmarcar
                  </button>
                </div>
              </div>

              <div className="p-6">
                {tabs.length === 0 ? (
                  <p className="text-center text-sm text-faint">
                    No se detectaron pestañas con formato MES-AÑO en este archivo.
                  </p>
                ) : (
                  <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                    {tabs.map((tab) => {
                      const clave = clavePestana(tab);
                      const marcada = seleccionadas.has(clave);
                      return (
                        <label
                          key={clave}
                          className={`flex cursor-pointer items-center justify-between rounded-xl border border-border p-4 transition-colors hover:border-primary-border ${
                            tab.yaImportado ? "opacity-70" : ""
                          }`}
                        >
                          <div className="flex items-center gap-4">
                            <input
                              type="checkbox"
                              checked={marcada}
                              onChange={() => toggleTab(clave)}
                              className="h-5 w-5 rounded border-border-strong text-primary focus:ring-primary-border"
                            />
                            <div>
                              <p className="font-bold text-ink">{tab.label}</p>
                              <p className="text-xs text-muted">{tab.registros} registros detectados</p>
                            </div>
                          </div>
                          <span
                            className={`rounded px-2 py-1 text-[10px] font-bold uppercase tracking-wider ${
                              tab.yaImportado ? "bg-success-bg text-success" : "bg-primary-bg text-primary"
                            }`}
                          >
                            {tab.yaImportado ? "Ya importado" : "Nuevo"}
                          </span>
                        </label>
                      );
                    })}
                  </div>
                )}
              </div>

              <div className="flex justify-end gap-3 border-t border-border bg-surface-muted p-6">
                <button
                  type="button"
                  onClick={() => setPaso(1)}
                  className="inline-flex items-center gap-2 rounded-lg px-6 py-2 font-bold text-muted transition-colors hover:bg-surface-strong"
                >
                  <ArrowLeft size={16} />
                  Volver
                </button>
                <button
                  type="button"
                  onClick={procesarImportacion}
                  disabled={procesando || tabs.length === 0}
                  className="inline-flex items-center gap-2 rounded-lg bg-primary px-8 py-2 font-bold text-surface shadow-md transition-all hover:bg-primary-hover disabled:opacity-60"
                >
                  {procesando ? <Loader2 size={16} className="animate-spin" /> : <PlayCircle size={16} />}
                  {procesando ? "Procesando..." : "Procesar importación"}
                </button>
              </div>
            </div>
          )}

          {/* Paso 3: Resultado */}
          {paso === 3 && resultado && (
            <div className="rounded-xl border border-border bg-surface p-8 shadow-lg">
              <div className="mb-10 flex flex-col items-center text-center">
                <div
                  className={`mb-4 flex h-20 w-20 items-center justify-center rounded-full ${
                    resultado.errores === 0 ? "bg-success-bg" : "bg-error-bg"
                  }`}
                >
                  {resultado.errores === 0 ? (
                    <CheckCircle2 size={40} className="text-success" />
                  ) : (
                    <XCircle size={40} className="text-error" />
                  )}
                </div>
                <h3 className="text-xl font-semibold text-ink">
                  {resultado.errores === 0 ? "¡Importación completada!" : "Importación completada con errores"}
                </h3>
                <p className="max-w-lg text-muted">
                  El proceso de sincronización finalizó. Se actualizaron las cuentas correspondientes.
                </p>
              </div>

              <div className="mb-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <div className="rounded-xl border border-border bg-surface p-5">
                  <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-muted">Procesados</p>
                  <p className="font-mono text-3xl font-bold tabular-nums text-ink">{resultado.procesados}</p>
                </div>
                <div className="rounded-xl border border-primary-border/40 bg-primary-bg p-5">
                  <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-primary">Nuevos</p>
                  <p className="font-mono text-3xl font-bold tabular-nums text-primary">{resultado.nuevos}</p>
                </div>
                <div className="rounded-xl border border-border bg-surface p-5">
                  <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-muted">Actualizados</p>
                  <p className="font-mono text-3xl font-bold tabular-nums text-ink">{resultado.actualizados}</p>
                </div>
                <div className="rounded-xl border border-error-border/40 bg-error-bg p-5">
                  <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-error">Errores</p>
                  <p className="font-mono text-3xl font-bold tabular-nums text-error">{resultado.errores}</p>
                </div>
              </div>

              <div className="rounded-xl border border-border bg-surface-muted p-4">
                <div className="mb-3 flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-muted">
                  <ClipboardList size={14} />
                  Registro de actividad
                </div>
                <div className="max-h-32 space-y-2 overflow-y-auto font-mono text-xs">
                  {resultado.log.map((linea, idx) => (
                    <div key={idx} className="flex justify-between border-b border-border/60 pb-1 last:border-0">
                      <span className="text-muted">[{linea.hora}]</span>
                      <span className="flex-1 px-3 text-ink">{linea.texto}</span>
                      <span className={`font-bold ${linea.ok ? "text-success" : "text-error"}`}>{linea.ok ? "OK" : "ERROR"}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="mt-10 flex flex-wrap justify-center gap-3">
                <button
                  type="button"
                  onClick={() => navigate("/imports")}
                  className="rounded-lg bg-primary px-8 py-3 font-bold text-surface shadow-lg transition-all hover:bg-primary-hover"
                >
                  Terminar y salir
                </button>
                <button
                  type="button"
                  onClick={reiniciar}
                  className="inline-flex items-center gap-2 rounded-lg border border-border px-6 py-3 font-bold text-ink transition-all hover:bg-surface-muted"
                >
                  <RotateCcw size={15} />
                  Importar otro archivo
                </button>
              </div>
            </div>
          )}

          {paso === 1 && !sucursalId && (
            <p className="flex items-center gap-2 text-sm text-muted">
              <UploadCloud size={14} />
              Seleccioná una sucursal para habilitar la carga del archivo.
            </p>
          )}
        </div>
      )}

      {tabActiva === "descargar" && (
        <div className="flex flex-col gap-4">
          <div className="rounded-xl border border-border bg-surface p-5 shadow-sm">
            <h3 className="mb-4 font-bold text-ink">Filtrar planilla a descargar</h3>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {esAdmin ? (
                <SelectFiltro
                  label="Sucursal"
                  valor={descSucursalId}
                  opciones={sucursales.map((s) => ({ value: s.id, label: s.nombre }))}
                  onCambiar={setDescSucursalId}
                  placeholder="Seleccionar..."
                />
              ) : (
                <div>
                  <span className="mb-1 block text-xs font-semibold uppercase tracking-wide text-muted">Sucursal</span>
                  <p className="font-semibold text-ink">{descSucursalActual?.nombre ?? "—"}</p>
                </div>
              )}
              <SelectFiltro label="Mes" valor={descMes} opciones={OPCIONES_MES} onCambiar={setDescMes} placeholder="Seleccionar..." />
              <SelectFiltro label="Año" valor={descAnio} opciones={OPCIONES_ANIO} onCambiar={setDescAnio} placeholder="Seleccionar..." />
              <SelectFiltro
                label="Estado de deuda (opcional)"
                valor={descEstado}
                opciones={OPCIONES_ESTADO}
                onCambiar={setDescEstado}
                placeholder="Todos"
              />
            </div>
          </div>

          <div className="flex items-center justify-between rounded-xl border border-border bg-surface p-6 shadow-sm">
            <div>
              <p className="text-sm text-text">
                {descSucursalId && descMes && descAnio
                  ? `Se descargará la planilla de ${descSucursalActual?.nombre ?? "la sucursal seleccionada"} — ${MESES_NOMBRES[Number(descMes) - 1]} ${descAnio}.`
                  : "Elegí sucursal, mes y año para habilitar la descarga."}
              </p>
              <p className="mt-1 text-xs text-faint">Formato: Excel (.xlsx), columnas Abonumero, Nombre, Calle, Período, Importe Facturado, Importe Pagado, Estado y Observaciones.</p>
            </div>
            <BotonExportar
              onClick={descargarPlanilla}
              disabled={!descSucursalId || !descMes || !descAnio || descargando}
              texto={descargando ? "Descargando..." : "Descargar Excel"}
            />
          </div>
        </div>
      )}
    </div>
  );
}
