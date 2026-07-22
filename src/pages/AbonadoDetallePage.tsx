import { Link } from "react-router-dom";
import { Receipt } from "lucide-react";
import { useAbonado } from "@/hooks/useAbonado";
import BadgeEstado from "@/components/ui/BadgeEstado";
import EstadoVacio from "@/components/ui/EstadoVacio";
import { formatPesos } from "@/utils/format";

export default function AbonadoDetallePage() {
  const { abonado, accesoPermitido } = useAbonado();

  if (!abonado || !accesoPermitido) {
    return (
      <EstadoVacio
        titulo="Abonado no encontrado"
        descripcion="No existe o no tenés acceso a este abonado."
        accion={
          <Link to="/abonados" className="text-sm font-medium text-primary hover:underline">
            Volver a Abonados
          </Link>
        }
      />
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-semibold text-ink">{abonado.nombre}</h2>
          <p className="text-sm text-muted">N° {abonado.abonumero}</p>
        </div>
        <div className="flex items-center gap-3">
          <BadgeEstado estado={abonado.estado} />
          <Link
            to={`/abonados/${abonado.id}/pago`}
            className="inline-flex items-center gap-2 rounded-md bg-primary px-4 py-2 text-sm font-medium text-surface hover:bg-primary-hover"
          >
            <Receipt size={16} />
            Registrar pago
          </Link>
        </div>
      </div>

      <div className="rounded-xl border border-border bg-surface p-4 text-sm text-muted shadow-sm">
        Saldo actual: <span className="font-semibold text-ink">{formatPesos(abonado.saldoActual)}</span>
        <p className="mt-2 text-faint">Página en desarrollo — historial y edición próximamente.</p>
      </div>
    </div>
  );
}
