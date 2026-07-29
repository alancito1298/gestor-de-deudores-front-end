import { Download, FileSpreadsheet, Router } from "lucide-react";
import { API_URL } from "@/lib/api";

export default function DescargaPublicaPage() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-fondo px-4">
      <div className="w-full max-w-md rounded-xl border border-border bg-surface p-8 text-center shadow-sm">
        <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-primary">
          <Router size={24} className="text-surface" />
        </div>
        <h1 className="text-lg font-semibold text-ink">Gestión de Deudores</h1>
        <p className="mt-2 text-sm text-muted">
          Descargá el Excel completo con todos los abonados y su historial de períodos.
        </p>

        <div className="mt-6 flex flex-col items-center gap-3 rounded-lg border border-dashed border-border-strong bg-surface-muted p-5">
          <FileSpreadsheet size={32} className="text-success-soft" />
          <p className="text-xs text-faint">Incluye dos hojas: Abonados y Historial de períodos.</p>
        </div>

        <a
          href={`${API_URL}/publico/abonados-excel`}
          className="mt-6 inline-flex w-full items-center justify-center gap-2 rounded-md bg-primary py-2.5 text-sm font-medium text-surface hover:bg-primary-hover"
        >
          <Download size={16} />
          Descargar Excel completo
        </a>
      </div>
    </div>
  );
}
