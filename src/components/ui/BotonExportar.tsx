import { Download } from "lucide-react";

interface BotonExportarProps {
  onClick: () => void;
  texto?: string;
  disabled?: boolean;
}

export default function BotonExportar({ onClick, texto = "Exportar", disabled }: BotonExportarProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className="inline-flex items-center gap-2 rounded-md border border-border bg-surface px-3 py-2 text-sm font-medium text-text hover:bg-surface-muted disabled:opacity-50 disabled:cursor-not-allowed"
    >
      <Download size={15} />
      {texto}
    </button>
  );
}
