import { createContext, useCallback, useContext, useRef, useState } from "react";
import type { ReactNode } from "react";
import Toast from "@/components/ui/Toast";

export type TipoToast = "exito" | "error" | "info";

export interface ToastItem {
  id: number;
  mensaje: string;
  tipo: TipoToast;
}

interface ToastContextValue {
  mostrarToast: (mensaje: string, tipo?: TipoToast) => void;
}

const ToastContext = createContext<ToastContextValue | undefined>(undefined);

const DURACION_MS = 3000;

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const idRef = useRef(0);

  const cerrarToast = useCallback((id: number) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const mostrarToast = useCallback(
    (mensaje: string, tipo: TipoToast = "info") => {
      const id = idRef.current++;
      setToasts((prev) => [...prev, { id, mensaje, tipo }]);
      setTimeout(() => cerrarToast(id), DURACION_MS);
    },
    [cerrarToast]
  );

  return (
    <ToastContext.Provider value={{ mostrarToast }}>
      {children}
      <div className="fixed top-4 right-4 z-50 flex flex-col gap-2 w-full max-w-sm px-4 sm:px-0">
        {toasts.map((toast) => (
          <Toast key={toast.id} toast={toast} onClose={() => cerrarToast(toast.id)} />
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast(): ToastContextValue {
  const context = useContext(ToastContext);
  if (!context) {
    throw new Error("useToast debe usarse dentro de un ToastProvider");
  }
  return context;
}
