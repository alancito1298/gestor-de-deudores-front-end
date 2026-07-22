import { Link } from "react-router-dom";
import { CompassIcon } from "lucide-react";

export default function NotFoundPage() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-3 bg-fondo px-4 text-center">
      <CompassIcon size={40} className="text-faint" />
      <h1 className="text-2xl font-semibold text-ink">404 — Página no encontrada</h1>
      <p className="text-sm text-muted">La página que buscás no existe o fue movida.</p>
      <Link to="/login" className="mt-2 rounded-md bg-primary px-4 py-2 text-sm font-medium text-surface hover:bg-primary-hover">
        Volver al inicio
      </Link>
    </div>
  );
}
