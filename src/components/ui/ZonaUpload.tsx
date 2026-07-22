import { useRef, useState } from "react";
import type { DragEvent } from "react";
import { FileSpreadsheet, UploadCloud } from "lucide-react";

interface ZonaUploadProps {
  onArchivoSeleccionado: (archivo: File) => void;
  accept?: string;
  archivoActual?: File | null;
}

export default function ZonaUpload({
  onArchivoSeleccionado,
  accept = ".xlsx,.xls,.csv",
  archivoActual,
}: ZonaUploadProps) {
  const [arrastrando, setArrastrando] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  function handleDrop(e: DragEvent<HTMLDivElement>) {
    e.preventDefault();
    setArrastrando(false);
    const archivo = e.dataTransfer.files?.[0];
    if (archivo) onArchivoSeleccionado(archivo);
  }

  return (
    <div
      onDragOver={(e) => {
        e.preventDefault();
        setArrastrando(true);
      }}
      onDragLeave={() => setArrastrando(false)}
      onDrop={handleDrop}
      onClick={() => inputRef.current?.click()}
      role="button"
      tabIndex={0}
      className={`flex cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed px-6 py-10 text-center transition-colors ${
        arrastrando ? "border-primary-border bg-primary-bg" : "border-border-strong bg-surface-muted hover:bg-surface-strong"
      }`}
    >
      <input
        ref={inputRef}
        type="file"
        accept={accept}
        className="hidden"
        onChange={(e) => {
          const archivo = e.target.files?.[0];
          if (archivo) onArchivoSeleccionado(archivo);
        }}
      />

      {archivoActual ? (
        <>
          <FileSpreadsheet size={32} className="text-success-soft" />
          <p className="text-sm font-medium text-text">{archivoActual.name}</p>
          <p className="text-xs text-faint">Clic para seleccionar otro archivo</p>
        </>
      ) : (
        <>
          <UploadCloud size={32} className="text-faint" />
          <p className="text-sm font-medium text-text">Arrastrá tu archivo o hacé clic para seleccionar</p>
          <p className="text-xs text-faint">Formatos aceptados: {accept}</p>
        </>
      )}
    </div>
  );
}
