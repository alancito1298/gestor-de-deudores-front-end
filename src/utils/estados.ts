import type { EstadoDeuda } from "@/types";

interface ConfigEstado {
  label: string;
  color: string;
  bgColor: string;
  icono: string;
}

export const ESTADOS_CONFIG: Record<EstadoDeuda, ConfigEstado> = {
  SIN_DEUDA: {
    label: "Sin deuda",
    color: "var(--color-sin-deuda)",
    bgColor: "var(--color-sin-deuda-bg)",
    icono: "circle",
  },
  AL_DIA: {
    label: "Al día",
    color: "var(--color-al-dia)",
    bgColor: "var(--color-al-dia-bg)",
    icono: "check-circle",
  },
  DEUDA_1_MES: {
    label: "1 mes",
    color: "var(--color-deuda-1)",
    bgColor: "var(--color-deuda-1-bg)",
    icono: "alert-triangle",
  },
  DEUDA_2_MESES: {
    label: "2 meses",
    color: "var(--color-deuda-2)",
    bgColor: "var(--color-deuda-2-bg)",
    icono: "alert-triangle",
  },
  DEUDA_3_MAS: {
    label: "3+ meses",
    color: "var(--color-deuda-3)",
    bgColor: "var(--color-deuda-3-bg)",
    icono: "x-circle",
  },
};
