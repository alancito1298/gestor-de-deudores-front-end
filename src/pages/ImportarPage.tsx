import { useMemo, useState } from "react";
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
} from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { useToast } from "@/context/ToastContext";
import { abonados, importsMock, sucursales } from "@/data/mock";
import type { EstadoDeuda } from "@/types";
import { formatPesos } from "@/utils/format";
import { ESTADOS_CONFIG } from "@/utils/estados";
import ZonaUpload from "@/components/ui/ZonaUpload";
import SelectFiltro from "@/components/ui/SelectFiltro";
import BadgeEstado from "@/components/ui/BadgeEstado";
import BotonExportar from "@/components/ui/BotonExportar";
import EstadoVacio from "@/components/ui/EstadoVacio";

const MESES = ["ENERO", "FEBRERO", "MARZO", "ABRIL", "MAYO", "JUNIO"];
const ANIO = 2026;

const OPCIONES_MES = MESES.map((m, idx) => ({ value: String(idx + 1), label: `${m} ${ANIO}` }));
const OPCIONES_ESTADO = (Object.keys(ESTADOS_CONFIG) as EstadoDeuda[]).map((estado) => ({
  value: estado,
  label: ESTADOS_CONFIG[estado].label,
}));

interface TabDetectada {
  mes: number;
  anio: number;
  label: string;
  registros: number;
  yaImportado: boolean;
}

interface LineaLog {
  hora: string;
  texto: string;
}

interface Resultado {
  procesados: number;
  nuevos: number;
  actualizados: number;
  errores: number;
  log: LineaLog[];
}

const PASOS = [
  { numero: 1, label: "Archivo" },
  { numero: 2, label: "Períodos" },
  { numero: 3, label: "Resultado" },
];

function horaActual(): string {
  return new Date().toLocaleTimeString("es-AR", { hour: "2-digit", minute: "2-digit", second: "2-digit" });
}

function descargarCsv(nombreArchivo: string, encabezado: string[], filas: (string | number)[][]) {
  const csv = [encabezado, ...filas].map((fila) => fila.map((v) => `"${v}"`).join(",")).join("\n");
  const blob = new Blob(["﻿" + csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = nombreArchivo;
  link.click();
  URL.revokeObjectURL(url);
}

export default function ImportarPage() {
  const { esAdmin, sucursalId: sucursalIdUsuario } = useAuth();
  const { mostrarToast } = useToast();
  const navigate = useNavigate();

  const [tabActiva, setTabActiva] = useState<"cargar" | "descargar">("cargar");

  // --- Cargar archivo ---
  const [paso, setPaso] = useState<1 | 2 | 3>(1);
  const [sucursalId, setSucursalId] = useState(sucursalIdUsuario ?? "");
  const [archivo, setArchivo] = useState<File | null>(null);
  const [tabs, setTabs] = useState<TabDetectada[]>([]);
  const [seleccionadas, setSeleccionadas] = useState<Set<number>>(new Set());
  const [procesando, setProcesando] = useState(false);
  const [resultado, setResultado] = useState<Resultado | null>(null);

  const sucursalActual = sucursales.find((s) => s.id === sucursalId);

  const abonadosSucursal = useMemo(
    () => abonados.filter((a) => a.sucursalId === sucursalId).length,
    [sucursalId]
  );

  function generarTabs(): TabDetectada[] {
    return MESES.map((label, idx) => {
      const mes = idx + 1;
      const yaImportado = importsMock.some((i) => i.sucursalId === sucursalId && i.mes === mes && i.anio === ANIO);
      return {
        mes,
        anio: ANIO,
        label: `${label}-${ANIO}`,
        registros: abonadosSucursal + (idx % 3) * 2,
        yaImportado,
      };
    });
  }

  function handleArchivo(nuevoArchivo: File) {
    if (!sucursalId) {
      mostrarToast("Seleccioná una sucursal antes de subir el archivo", "error");
      return;
    }
    setArchivo(nuevoArchivo);
    const nuevasTabs = generarTabs();
    setTabs(nuevasTabs);
    setSeleccionadas(new Set(nuevasTabs.filter((t) => !t.yaImportado).map((t) => t.mes)));
    setPaso(2);
  }

  function toggleTab(mes: number) {
    setSeleccionadas((prev) => {
      const nuevo = new Set(prev);
      if (nuevo.has(mes)) nuevo.delete(mes);
      else nuevo.add(mes);
      return nuevo;
    });
  }

  function procesarImportacion() {
    if (seleccionadas.size === 0) {
      mostrarToast("Seleccioná al menos un período para procesar", "error");
      return;
    }
    setProcesando(true);

    setTimeout(() => {
      const tabsSeleccionadas = tabs.filter((t) => seleccionadas.has(t.mes));
      const nuevos = tabsSeleccionadas.filter((t) => !t.yaImportado).reduce((acc, t) => acc + t.registros, 0);
      const actualizados = tabsSeleccionadas.filter((t) => t.yaImportado).reduce((acc, t) => acc + t.registros, 0);
      const log: LineaLog[] = tabsSeleccionadas.map((t) => ({
        hora: horaActual(),
        texto: `${t.yaImportado ? "Actualizando" : "Procesando"} ${t.label}...`,
      }));

      setResultado({
        procesados: nuevos + actualizados,
        nuevos,
        actualizados,
        errores: 0,
        log,
      });
      setProcesando(false);
      setPaso(3);
    }, 1200);
  }

  function reiniciar() {
    setPaso(1);
    setArchivo(null);
    setTabs([]);
    setSeleccionadas(new Set());
    setResultado(null);
  }

  // --- Descargar planilla ---
  const [descSucursalId, setDescSucursalId] = useState(sucursalIdUsuario ?? "");
  const [descMes, setDescMes] = useState("");
  const [descEstado, setDescEstado] = useState("");

  const descSucursalActual = sucursales.find((s) => s.id === descSucursalId);

  const filasDescarga = useMemo(() => {
    if (!descSucursalId || !descMes) return [];
    const mes = Number(descMes);
    return abonados
      .filter((a) => a.sucursalId === descSucursalId)
      .map((a) => ({ abonado: a, periodo: a.historial.find((p) => p.mes === mes && p.anio === ANIO) }))
      .filter((x): x is { abonado: (typeof abonados)[number]; periodo: NonNullable<(typeof abonados)[number]["historial"][number]> } => !!x.periodo)
      .filter((x) => !descEstado || x.periodo.estado === descEstado);
  }, [descSucursalId, descMes, descEstado]);

  function descargarPlanilla() {
    if (!descSucursalId || !descMes) {
      mostrarToast("Seleccioná sucursal y período para descargar", "error");
      return;
    }
    if (filasDescarga.length === 0) {
      mostrarToast("No hay registros para los filtros seleccionados", "error");
      return;
    }
    const mes = Number(descMes);
    const encabezado = ["Abonumero", "Nombre", "Calle", "Periodo", "Importe Facturado", "Importe Pagado", "Estado", "Observaciones"];
    const filas = filasDescarga.map(({ abonado: a, periodo: p }) => [
      a.abonumero,
      a.nombre,
      a.calle,
      `${MESES[p.mes - 1]}-${p.anio}`,
      p.importeFacturado,
      p.saldo === 0 ? (p.importePago ?? p.importeFacturado) : "",
      ESTADOS_CONFIG[p.estado].label,
      a.observaciones ?? "",
    ]);
    const nombreSucursal = descSucursalActual?.nombre.toLowerCase().replace(/\s+/g, "-") ?? "sucursal";
    descargarCsv(`planilla-${nombreSucursal}-${MESES[mes - 1].toLowerCase()}-${ANIO}.csv`, encabezado, filas);
    mostrarToast(`Planilla descargada: ${filasDescarga.length} registros`, "exito");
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
                <ZonaUpload onArchivoSeleccionado={handleArchivo} archivoActual={archivo} />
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
                    onClick={() => setSeleccionadas(new Set(tabs.map((t) => t.mes)))}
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
                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                  {tabs.map((tab) => {
                    const marcada = seleccionadas.has(tab.mes);
                    return (
                      <label
                        key={tab.mes}
                        className={`flex cursor-pointer items-center justify-between rounded-xl border border-border p-4 transition-colors hover:border-primary-border ${
                          tab.yaImportado ? "opacity-70" : ""
                        }`}
                      >
                        <div className="flex items-center gap-4">
                          <input
                            type="checkbox"
                            checked={marcada}
                            onChange={() => toggleTab(tab.mes)}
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
                  disabled={procesando}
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
                <div className="mb-4 flex h-20 w-20 items-center justify-center rounded-full bg-success-bg">
                  <CheckCircle2 size={40} className="text-success" />
                </div>
                <h3 className="text-xl font-semibold text-ink">¡Importación completada!</h3>
                <p className="max-w-lg text-muted">
                  El proceso de sincronización finalizó correctamente. Se actualizaron las cuentas correspondientes.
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
                      <span className="font-bold text-success">OK</span>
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
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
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
              <SelectFiltro
                label="Período"
                valor={descMes}
                opciones={OPCIONES_MES}
                onCambiar={setDescMes}
                placeholder="Seleccionar..."
              />
              <SelectFiltro
                label="Estado de deuda (opcional)"
                valor={descEstado}
                opciones={OPCIONES_ESTADO}
                onCambiar={setDescEstado}
                placeholder="Todos"
              />
            </div>
          </div>

          {!descSucursalId || !descMes ? (
            <EstadoVacio
              icono={Download}
              titulo="Elegí sucursal y período"
              descripcion="Los filtros determinan qué abonados se incluyen en la planilla a descargar."
            />
          ) : filasDescarga.length === 0 ? (
            <EstadoVacio titulo="Sin registros para esos filtros" descripcion="Probá con otro período, sucursal o estado." />
          ) : (
            <div className="overflow-hidden rounded-xl border border-border bg-surface shadow-sm">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border bg-surface-muted px-6 py-4">
                <p className="text-sm text-text">
                  Se incluirán <span className="font-bold text-ink">{filasDescarga.length}</span> registros de{" "}
                  <span className="font-bold text-ink">{descSucursalActual?.nombre}</span> —{" "}
                  {MESES[Number(descMes) - 1]} {ANIO}
                </p>
                <BotonExportar onClick={descargarPlanilla} texto="Descargar CSV" />
              </div>
              <div className="overflow-x-auto">
                <table className="w-full border-collapse text-sm">
                  <thead>
                    <tr className="bg-surface-muted">
                      <th className="border-b border-border p-3 text-left text-xs font-semibold uppercase tracking-wide text-muted">Abonado</th>
                      <th className="border-b border-border p-3 text-right text-xs font-semibold uppercase tracking-wide text-muted">Importe facturado</th>
                      <th className="border-b border-border p-3 text-center text-xs font-semibold uppercase tracking-wide text-muted">Estado</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {filasDescarga.slice(0, 5).map(({ abonado: a, periodo: p }) => (
                      <tr key={a.id}>
                        <td className="p-3">
                          <p className="font-medium text-ink">{a.nombre}</p>
                          <p className="text-xs text-faint">N° {a.abonumero}</p>
                        </td>
                        <td className="p-3 text-right font-mono tabular-nums text-text">{formatPesos(p.importeFacturado)}</td>
                        <td className="p-3 text-center">
                          <BadgeEstado estado={p.estado} />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                {filasDescarga.length > 5 && (
                  <p className="border-t border-border bg-surface-muted px-6 py-2 text-center text-xs text-muted">
                    + {filasDescarga.length - 5} registros más incluidos en el archivo
                  </p>
                )}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
