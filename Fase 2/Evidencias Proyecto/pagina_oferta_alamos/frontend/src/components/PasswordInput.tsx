import { useState } from "react";

interface Props {
  value: string;
  onChange: (valor: string) => void;
  onKeyDown?: (e: React.KeyboardEvent<HTMLInputElement>) => void;
  placeholder?: string;
  conCandado?: boolean;
  autoComplete?: string;
}

export default function PasswordInput({ value, onChange, onKeyDown, placeholder, conCandado = false, autoComplete }: Props) {
  const [visible, setVisible] = useState(false);

  return (
    <div className="relative">
      {conCandado && (
        <i className="bx bx-lock-alt absolute left-3.5 top-1/2 -translate-y-1/2 text-xl text-(color:--text-3)" aria-hidden="true"></i>
      )}
      <input
        type={visible ? "text" : "password"}
        value={value}
        placeholder={placeholder}
        autoComplete={autoComplete}
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={onKeyDown}
        className={`w-full ${conCandado ? "pl-10" : "pl-4"} pr-11 py-3 rounded-xl border border-(color:--border) bg-(color:--surface-2) text-(color:--text) text-sm ${visible ? "" : "tracking-widest"} focus:outline-none focus:ring-2 focus:ring-(color:--accent)/30 focus:border-(color:--accent) transition`}
      />
      <button
        type="button"
        onClick={() => setVisible((v) => !v)}
        onMouseDown={(e) => e.preventDefault()}
        aria-label={visible ? "Ocultar contraseña" : "Mostrar contraseña"}
        aria-pressed={visible}
        title={visible ? "Ocultar contraseña" : "Mostrar contraseña"}
        className="absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 rounded-lg flex items-center justify-center text-(color:--text-3) hover:text-(color:--accent-text) hover:bg-(color:--surface-3) transition"
      >
        <i className={`bx ${visible ? "bx-hide" : "bx-show"} text-xl`} aria-hidden="true"></i>
      </button>
    </div>
  );
}