interface ToggleSwitchProps {
  activo: boolean;
  onCambiar: (activo: boolean) => void;
  label?: string;
  disabled?: boolean;
}

export default function ToggleSwitch({ activo, onCambiar, label, disabled }: ToggleSwitchProps) {
  return (
    <label className={`inline-flex items-center gap-2 ${disabled ? "opacity-50" : "cursor-pointer"}`}>
      <button
        type="button"
        role="switch"
        aria-checked={activo}
        disabled={disabled}
        onClick={() => onCambiar(!activo)}
        className={`relative h-5 w-9 shrink-0 rounded-full transition-colors ${
          activo ? "bg-primary" : "bg-border-strong"
        } ${disabled ? "cursor-not-allowed" : "cursor-pointer"}`}
      >
        <span
          className={`absolute top-0.5 h-4 w-4 rounded-full bg-surface shadow transition-transform ${
            activo ? "translate-x-4" : "translate-x-0.5"
          }`}
        />
      </button>
      {label && <span className="text-sm text-text">{label}</span>}
    </label>
  );
}
