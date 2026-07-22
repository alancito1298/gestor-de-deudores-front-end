import { CheckCircle2, Info, X, XCircle } from "lucide-react";
import type { ToastItem } from "@/context/ToastContext";

interface ToastProps {
  toast: ToastItem;
  onClose: () => void;
}

const ESTILOS = {
  exito: {
    bg: "bg-success-bg border-success-border text-success",
    icono: CheckCircle2,
    iconoColor: "text-success-soft",
  },
  error: {
    bg: "bg-error-bg border-error-border text-error",
    icono: XCircle,
    iconoColor: "text-error-soft",
  },
  info: {
    bg: "bg-info-bg border-info-border text-info",
    icono: Info,
    iconoColor: "text-info-soft",
  },
} as const;

export default function Toast({ toast, onClose }: ToastProps) {
  const estilo = ESTILOS[toast.tipo];
  const Icono = estilo.icono;

  return (
    <div
      role="alert"
      className={`flex items-start gap-3 rounded-lg border shadow-lg px-4 py-3 ${estilo.bg}`}
    >
      <Icono size={20} className={`shrink-0 mt-0.5 ${estilo.iconoColor}`} />
      <p className="flex-1 text-sm font-medium">{toast.mensaje}</p>
      <button
        type="button"
        onClick={onClose}
        className="shrink-0 opacity-60 hover:opacity-100 transition-opacity"
        aria-label="Cerrar notificación"
      >
        <X size={16} />
      </button>
    </div>
  );
}
