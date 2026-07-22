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
