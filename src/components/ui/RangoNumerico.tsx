interface RangoNumericoProps {
  label?: string;
  min: string;
  max: string;
  onCambiarMin: (valor: string) => void;
  onCambiarMax: (valor: string) => void;
}

export default function RangoNumerico({ label, min, max, onCambiarMin, onCambiarMax }: RangoNumericoProps) {
  return (
    <div className="flex flex-col gap-1 text-sm">
      {label && <span className="font-medium text-text">{label}</span>}
      <div className="flex items-center gap-2">
        <input
          type="number"
          value={min}
          onChange={(e) => onCambiarMin(e.target.value)}
          placeholder="Mín"
          className="w-full rounded-md border border-border bg-surface py-2 px-3 text-sm text-text focus:border-primary-border focus:outline-none focus:ring-2 focus:ring-primary-ring"
        />
        <span className="text-faint">–</span>
        <input
          type="number"
          value={max}
          onChange={(e) => onCambiarMax(e.target.value)}
          placeholder="Máx"
          className="w-full rounded-md border border-border bg-surface py-2 px-3 text-sm text-text focus:border-primary-border focus:outline-none focus:ring-2 focus:ring-primary-ring"
        />
      </div>
    </div>
  );
}
