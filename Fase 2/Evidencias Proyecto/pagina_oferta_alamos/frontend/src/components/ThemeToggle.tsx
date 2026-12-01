import { useEffect, useState } from "react";
import { aplicarTema, temaGuardado, type Tema } from "../theme";

/** Interruptor luna / sol para el encabezado. */
export default function ThemeToggle() {
  const [tema, setTema] = useState<Tema>(temaGuardado);

  useEffect(() => {
    const alCambiar = (e: Event) => setTema((e as CustomEvent<Tema>).detail);
    window.addEventListener("tema:cambio", alCambiar);
    return () => window.removeEventListener("tema:cambio", alCambiar);
  }, []);

  const oscuro = tema === "oscuro";
  const cambiar = () => aplicarTema(oscuro ? "claro" : "oscuro", true);

  return (
    <button
      onClick={cambiar}
      role="switch"
      aria-checked={oscuro}
      aria-label={oscuro ? "Cambiar a modo claro" : "Cambiar a modo oscuro"}
      title={oscuro ? "Modo claro" : "Modo oscuro"}
      className="relative flex items-center gap-1 rounded-full p-1 bg-(color:--surface-2) border border-(color:--border) cursor-pointer"
    >
      <span
        className={`w-7 h-7 rounded-full flex items-center justify-center transition-all duration-300 ${
          oscuro ? "bg-(color:--accent) text-(color:--on-accent) shadow" : "text-(color:--text-3)"
        }`}
      >
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M21 12.8A9 9 0 1111.2 3a7 7 0 009.8 9.8z" />
        </svg>
      </span>
      <span
        className={`w-7 h-7 rounded-full flex items-center justify-center transition-all duration-300 ${
          !oscuro ? "bg-(color:--accent) text-(color:--on-accent) shadow" : "text-(color:--text-3)"
        }`}
      >
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="12" cy="12" r="4" />
          <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
        </svg>
      </span>
    </button>
  );
}
