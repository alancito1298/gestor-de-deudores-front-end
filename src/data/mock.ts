import type { Abonado, EstadoDeuda, ImportRecord, PeriodoAbonado, Sucursal, Usuario } from "@/types";

export const sucursales: Sucursal[] = [
  { id: "1", nombre: "San Marcial", localidad: "San Marcial", telefono: "03446-421100" },
  { id: "2", nombre: "Rosario del Tala", localidad: "Rosario del Tala", telefono: "03437-421200" },
  { id: "3", nombre: "Villa Clara", localidad: "Villa Clara", telefono: "03436-421300" },
  { id: "4", nombre: "Villa Domínguez", localidad: "Villa Domínguez", telefono: "03436-421400" },
  { id: "5", nombre: "Basavilbaso", localidad: "Basavilbaso", telefono: "03436-421500" },
];

export const usuarios: Usuario[] = [
  { id: "u-1", nombre: "Daniel Delfino", email: "daniel.delfino@delco.com", password: "1234", rol: "ADMIN", sucursalId: null, activo: true },
  { id: "u-2", nombre: "María García", email: "maria.garcia@delco.com", password: "1234", rol: "COBRANZA", sucursalId: "1", activo: true },
  { id: "u-3", nombre: "Carlos López", email: "carlos.lopez@delco.com", password: "1234", rol: "COBRANZA", sucursalId: "2", activo: true },
  { id: "u-4", nombre: "Ana Martínez", email: "ana.martinez@delco.com", password: "1234", rol: "COBRANZA", sucursalId: "3", activo: true },
  { id: "u-5", nombre: "Roberto Sánchez", email: "roberto.sanchez@delco.com", password: "1234", rol: "COBRANZA", sucursalId: "4", activo: true },
  { id: "u-6", nombre: "Laura Fernández", email: "laura.fernandez@delco.com", password: "1234", rol: "COBRANZA", sucursalId: "5", activo: true },
];

const CALLES = [
  "J.G. ARTIGAS", "SAN MARTIN", "LA DELFINA", "HNOS. SOL", "FRATERNIDAD",
  "J.J. URQUIZA", "LIBERTAD", "JUSTICIA", "1º DE MAYO", "20 DE JUNIO",
  "DEMOCRACIA", "CALLE PUBLICA", "T. DE ROCAMORA", "J. HERNANDEZ", "RUTA 20",
  "9 DE JULIO", "DR. RENE FAVALORO",
];

const MONTOS = [25600, 30120, 35520, 37800, 40160, 45560, 50200];

const APELLIDOS = ["GONZALEZ", "RODRIGUEZ", "PEREZ", "FERNANDEZ", "LOPEZ", "MARTINEZ", "DIAZ", "ROMERO"];
const NOMBRES = ["JUAN CARLOS", "MARIA ELENA", "JOSE LUIS", "ANA MARIA", "RICARDO DANIEL"];

const PATRON_SUCURSAL_1_A_4: EstadoDeuda[] = [
  "AL_DIA", "AL_DIA", "AL_DIA", "AL_DIA", "DEUDA_1_MES", "DEUDA_1_MES", "DEUDA_2_MESES", "DEUDA_3_MAS",
];

const PATRON_SUCURSAL_5: EstadoDeuda[] = [
  "AL_DIA", "AL_DIA", "AL_DIA", "AL_DIA", "DEUDA_2_MESES", "DEUDA_2_MESES", "SIN_DEUDA", "SIN_DEUDA",
];

function generarHistorial(estadoFinal: EstadoDeuda, importeFacturado: number): PeriodoAbonado[] {
  const historial: PeriodoAbonado[] = [];

  for (let mes = 1; mes <= 6; mes++) {
    let estadoMes: EstadoDeuda = "AL_DIA";
    let saldo = 0;

    if (estadoFinal === "SIN_DEUDA") {
      estadoMes = "SIN_DEUDA";
      saldo = 0;
    } else if (estadoFinal === "DEUDA_1_MES" && mes === 6) {
      estadoMes = "DEUDA_1_MES";
      saldo = importeFacturado;
    } else if (estadoFinal === "DEUDA_2_MESES" && mes >= 5) {
      estadoMes = mes === 5 ? "DEUDA_1_MES" : "DEUDA_2_MESES";
      saldo = importeFacturado * (mes - 4);
    } else if (estadoFinal === "DEUDA_3_MAS" && mes >= 4) {
      const mesesAtraso = mes - 3;
      estadoMes = mesesAtraso === 1 ? "DEUDA_1_MES" : mesesAtraso === 2 ? "DEUDA_2_MESES" : "DEUDA_3_MAS";
      saldo = importeFacturado * mesesAtraso;
    }

    const periodo: PeriodoAbonado = {
      mes,
      anio: 2026,
      saldo,
      importeFacturado,
      estado: estadoMes,
    };

    if (saldo === 0) {
      periodo.fechaPago = `2026-${String(mes).padStart(2, "0")}-10T14:30:00`;
      periodo.mesPago = `${String(mes).padStart(2, "0")}/2026`;
      periodo.importePago = importeFacturado;
    } else {
      periodo.observaciones = "Pendiente de pago";
    }

    historial.push(periodo);
  }

  return historial;
}

function generarAbonados(): Abonado[] {
  const abonados: Abonado[] = [];
  let contador = 0;

  for (let s = 0; s < sucursales.length; s++) {
    const sucursal = sucursales[s];
    const patron = s === 4 ? PATRON_SUCURSAL_5 : PATRON_SUCURSAL_1_A_4;

    for (let i = 0; i < 8; i++) {
      const apellido = APELLIDOS[contador % APELLIDOS.length];
      const nombre = NOMBRES[(contador + s) % NOMBRES.length];
      const estado = patron[i];
      const importeFacturado = MONTOS[contador % MONTOS.length];
      const historial = generarHistorial(estado, importeFacturado);
      const saldoActual = historial[historial.length - 1].saldo;

      abonados.push({
        id: `a-${contador + 1}`,
        abonumero: String(300000101 + contador),
        nombre: `${apellido}, ${nombre}`,
        telefono: `03446-4${String(20000 + contador * 7).padStart(6, "0")}`,
        calle: `${CALLES[contador % CALLES.length]} ${100 + contador * 13}`,
        sucursalId: sucursal.id,
        saldoActual,
        estado,
        observaciones: estado === "DEUDA_3_MAS" ? "Aviso de corte enviado. Contactar con urgencia" : undefined,
        activo: estado !== "DEUDA_3_MAS",
        historial,
      });

      contador++;
    }
  }

  return abonados;
}

export const abonados: Abonado[] = generarAbonados();

export const importsMock: ImportRecord[] = [
  { id: "imp-1", sucursalId: "1", usuarioId: "u-2", mes: 1, anio: 2026, nombreArchivo: "san-marcial-enero-2026.xlsx", totalRegistros: 8, registrosNuevos: 8, registrosActualizados: 0, errores: 0, createdAt: "2026-01-05T09:15:00" },
  { id: "imp-2", sucursalId: "1", usuarioId: "u-2", mes: 2, anio: 2026, nombreArchivo: "san-marcial-febrero-2026.xlsx", totalRegistros: 8, registrosNuevos: 0, registrosActualizados: 8, errores: 0, createdAt: "2026-02-04T10:02:00" },
  { id: "imp-3", sucursalId: "2", usuarioId: "u-3", mes: 1, anio: 2026, nombreArchivo: "rosario-del-tala-enero-2026.xlsx", totalRegistros: 8, registrosNuevos: 8, registrosActualizados: 0, errores: 1, createdAt: "2026-01-06T08:40:00" },
  { id: "imp-4", sucursalId: "2", usuarioId: "u-3", mes: 3, anio: 2026, nombreArchivo: "rosario-del-tala-marzo-2026.xlsx", totalRegistros: 8, registrosNuevos: 0, registrosActualizados: 8, errores: 0, createdAt: "2026-03-05T11:20:00" },
  { id: "imp-5", sucursalId: "3", usuarioId: "u-4", mes: 2, anio: 2026, nombreArchivo: "villa-clara-febrero-2026.xlsx", totalRegistros: 8, registrosNuevos: 1, registrosActualizados: 7, errores: 0, createdAt: "2026-02-06T09:50:00" },
  { id: "imp-6", sucursalId: "3", usuarioId: "u-4", mes: 4, anio: 2026, nombreArchivo: "villa-clara-abril-2026.xlsx", totalRegistros: 8, registrosNuevos: 0, registrosActualizados: 8, errores: 0, createdAt: "2026-04-04T13:10:00" },
  { id: "imp-7", sucursalId: "4", usuarioId: "u-5", mes: 3, anio: 2026, nombreArchivo: "villa-dominguez-marzo-2026.xlsx", totalRegistros: 8, registrosNuevos: 0, registrosActualizados: 8, errores: 0, createdAt: "2026-03-07T15:30:00" },
  { id: "imp-8", sucursalId: "4", usuarioId: "u-5", mes: 5, anio: 2026, nombreArchivo: "villa-dominguez-mayo-2026.xlsx", totalRegistros: 8, registrosNuevos: 0, registrosActualizados: 7, errores: 1, createdAt: "2026-05-05T09:05:00" },
  { id: "imp-9", sucursalId: "5", usuarioId: "u-6", mes: 4, anio: 2026, nombreArchivo: "basavilbaso-abril-2026.xlsx", totalRegistros: 8, registrosNuevos: 0, registrosActualizados: 8, errores: 0, createdAt: "2026-04-06T10:45:00" },
  { id: "imp-10", sucursalId: "5", usuarioId: "u-6", mes: 6, anio: 2026, nombreArchivo: "basavilbaso-junio-2026.xlsx", totalRegistros: 8, registrosNuevos: 0, registrosActualizados: 8, errores: 0, createdAt: "2026-06-04T14:00:00" },
];
