import { useEffect, useState } from "react";
import { aplicarTema, temaGuardado, type Tema } from "../theme";


export default function ThemeToggle() {
  const [tema, setTema] = useState<Tema>(temaGuardado);

  useEffect(() => {
    const alCambiar = (e: Event) => setTema((e as CustomEvent<Tema>).detail);
    window.addEventListener("tema:cambio", alCambiar);
    return () => window.removeEventListener("tema:cambio", alCambiar);
  }, []);

  const oscuro = tema === "oscuro";
  const cambiar = () => aplicarTema(oscuro ? "claro" : "oscuro");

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
        className={`w-7 h-7 rounded-full flex items-center justify-center text-base transition-colors duration-200 ${
          oscuro ? "bg-(color:--accent) text-(color:--on-accent) shadow" : "text-(color:--text-3)"
        }`}
      >
        <i key={`luna-${oscuro}`} className={`bx bxs-moon ${oscuro ? "bx-tada" : ""}`} aria-hidden="true" />
      </span>
      <span
        className={`w-7 h-7 rounded-full flex items-center justify-center text-base transition-colors duration-200 ${
          !oscuro ? "bg-(color:--accent) text-(color:--on-accent) shadow" : "text-(color:--text-3)"
        }`}
      >
        <i key={`sol-${oscuro}`} className={`bx bx-sun ${!oscuro ? "bx-spin" : ""}`} style={!oscuro ? { animationIterationCount: 1, animationDuration: "0.9s" } : undefined} aria-hidden="true" />
      </span>
    </button>
  );
}
