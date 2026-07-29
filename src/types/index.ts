export type Rol = "ADMIN" | "COBRANZA";

export type EstadoDeuda =
  | "SIN_DEUDA"
  | "AL_DIA"
  | "DEUDA_1_MES"
  | "DEUDA_2_MESES"
  | "DEUDA_3_MAS";

export interface Sucursal {
  id: string;
  nombre: string;
  localidad: string;
  telefono?: string;
  direccion?: string;
}

export interface Usuario {
  id: string;
  nombre: string;
  email: string;
  password?: string;
  rol: Rol;
  sucursalId: string | null; // null si es ADMIN
  activo: boolean;
}

export interface Abonado {
  id: string;
  abonumero: string;
  nombre: string;
  telefono?: string;
  calle: string;
  sucursalId: string;
  saldoActual: number;
  estado: EstadoDeuda;
  observaciones?: string;
  activo: boolean;
  suspendido: boolean;
  motivoSuspension?: string | null;
  historial: PeriodoAbonado[];
}

export interface PeriodoAbonado {
  mes: number;
  anio: number;
  saldo: number;
  importeFacturado: number;
  estado: EstadoDeuda;
  observaciones?: string;
  fechaPago?: string;
  mesPago?: string;
  importePago?: number;
}

export interface ImportRecord {
  id: string;
  sucursalId: string;
  usuarioId: string;
  mes: number;
  anio: number;
  nombreArchivo: string;
  totalRegistros: number;
  registrosNuevos: number;
  registrosActualizados: number;
  errores: number;
  createdAt: string;
}

export interface RespuestaPaginada<T> {
  data: T[];
  total: number;
  page: number;
  totalPages: number;
}

export interface DashboardKpis {
  recaudacionTotal: number;
  abonadosMorosos: number;
  cobrosConciliados: number;
  importsConErrores: number;
  deltaRecaudacion: number;
  deltaCobros: number;
}

export interface SerieMensualItem {
  mes: number;
  anio: number;
  facturado: number;
  cobrado: number;
}

export type MorosoTop = Pick<Abonado, "id" | "abonumero" | "nombre" | "saldoActual" | "estado" | "calle">;

export type ActividadImport = Pick<ImportRecord, "id" | "sucursalId" | "mes" | "anio" | "nombreArchivo" | "errores" | "createdAt">;

export interface DashboardResponse {
  kpis: DashboardKpis;
  serieMensual: SerieMensualItem[];
  actividadReciente: ActividadImport[];
  morososTop: MorosoTop[];
}

export interface SucursalConStats extends Sucursal {
  totalAbonados: number;
  ultimoImport: { createdAt: string; errores: number } | null;
}

export interface PestanaDetectada {
  mes: number;
  anio: number;
  label: string;
  registros: number;
  yaImportado: boolean;
}

export interface UploadImportResponse {
  uploadId: string;
  pestanas: PestanaDetectada[];
}

export interface LogImport {
  hora: string;
  texto: string;
  ok: boolean;
}

export interface Configuracion {
  id: string;
  montoMensual: number;
  recargoDia1: number;
  recargoMonto1: number;
  recargoDia2: number;
  recargoMonto2: number;
  recargoDia3: number;
  recargoMonto3: number;
  updatedAt: string;
}

export interface ProcesarImportResponse {
  procesados: number;
  nuevos: number;
  actualizados: number;
  errores: number;
  log: LogImport[];
}
