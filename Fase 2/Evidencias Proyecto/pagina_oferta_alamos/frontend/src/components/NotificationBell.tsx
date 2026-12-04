import { useCallback, useEffect, useRef, useState } from "react";

const API_BASE = "/api";
const REFRESCO_MS = 60_000;

interface Alerta {
  id: string;
  tipo: "stock_critico" | "vencimiento";
  prioridad: "critica" | "alta" | "media";
  producto: string;
  detalle: string;
}

interface Props {
  
  refreshKey?: string;
  onVerTodas: () => void;
}

const ORDEN = { critica: 0, alta: 1, media: 2 } as const;
const ESTILO = {
  critica: { icono: "bxs-error-circle", color: "text-(color:--danger)", etiqueta: "Crítica", texto: "text-(color:--danger)" },
  alta: { icono: "bxs-error", color: "text-(color:--danger)", etiqueta: "Alta", texto: "text-(color:--danger)" },
  media: { icono: "bxs-info-circle", color: "text-(color:--warn)", etiqueta: "Media", texto: "text-(color:--warn)" },
} as const;

export default function NotificationBell({ refreshKey, onVerTodas }: Props) {
  const [alertas, setAlertas] = useState<Alerta[]>([]);
  const [abierto, setAbierto] = useState(false);
  const [fallo, setFallo] = useState(false);
  const contenedor = useRef<HTMLDivElement>(null);

  const cargar = useCallback(async () => {
    try {
      const res = await fetch(`${API_BASE}/alertas/`);
      if (!res.ok) throw new Error();
      setAlertas(await res.json());
      setFallo(false);
    } catch {
      setFallo(true);
    }
  }, []);

  useEffect(() => {
    cargar();
    const id = setInterval(cargar, REFRESCO_MS);
    return () => clearInterval(id);
  }, [cargar, refreshKey]);

  
  useEffect(() => {
    if (!abierto) return;
    const alClic = (e: MouseEvent) => {
      if (contenedor.current && !contenedor.current.contains(e.target as Node)) setAbierto(false);
    };
    const alTecla = (e: KeyboardEvent) => e.key === "Escape" && setAbierto(false);
    document.addEventListener("mousedown", alClic);
    document.addEventListener("keydown", alTecla);
    return () => {
      document.removeEventListener("mousedown", alClic);
      document.removeEventListener("keydown", alTecla);
    };
  }, [abierto]);

  const ordenadas = [...alertas].sort((a, b) => ORDEN[a.prioridad] - ORDEN[b.prioridad]);
  const visibles = ordenadas.slice(0, 6);
  const total = alertas.length;

  return (
    <div className="relative" ref={contenedor}>
      <button
        onClick={() => {
          setAbierto(!abierto);
          if (!abierto) cargar();
        }}
        className="relative w-8 h-8 rounded-lg flex items-center justify-center text-(color:--text-2) hover:text-(color:--text) hover:bg-(color:--text)/10 transition"
        title={total > 0 ? `${total} alerta(s) pendiente(s)` : "Notificaciones"}
        aria-label={total > 0 ? `Notificaciones: ${total} alertas pendientes` : "Notificaciones"}
        aria-expanded={abierto}
      >
        <i className="bx bxs-bell bx-tada-hover text-xl" aria-hidden="true" />
        {total > 0 && (
          <span className="absolute -top-1 -right-1 min-w-4 h-4 px-1 rounded-full bg-(color:--danger-solid) text-white text-[9px] flex items-center justify-center" style={{ fontWeight: 700 }}>
            {total > 9 ? "9+" : total}
          </span>
        )}
      </button>

      {abierto && (
        <div className="absolute right-0 top-10 w-80 bg-(color:--surface) rounded-xl shadow-xl border border-(color:--border) z-50 overflow-hidden">
          <div className="px-4 py-3 border-b border-(color:--surface-3) flex items-center justify-between">
            <span className="text-sm text-(color:--text)" style={{ fontWeight: 600 }}>Notificaciones</span>
            {total > 0 && <span className="text-xs text-(color:--text-3)">{total} pendiente{total === 1 ? "" : "s"}</span>}
          </div>

          {fallo && <p className="px-4 py-3 text-xs text-(color:--danger)">No se pudieron cargar las alertas.</p>}

          {!fallo && total === 0 && (
            <p className="px-4 py-6 text-sm text-center text-(color:--text-3)">Sin alertas pendientes. Todo en orden.</p>
          )}

          {visibles.map((a) => (
            <button
              key={a.id}
              onClick={() => {
                setAbierto(false);
                onVerTodas();
              }}
              className="w-full text-left flex items-start gap-3 px-4 py-3 hover:bg-(color:--surface-2) border-b border-(color:--surface-3) last:border-0"
            >
              <i className={`bx ${ESTILO[a.prioridad].icono} ${ESTILO[a.prioridad].color} text-lg shrink-0 mt-px`} aria-hidden="true" />
              <span className="min-w-0">
                <span className="block text-xs text-(color:--text) truncate" style={{ fontWeight: 600 }}>{a.producto}</span>
                <span className="block text-xs text-(color:--text-2)">{a.detalle}</span>
                <span className={`block text-[10px] uppercase tracking-wider mt-0.5 ${ESTILO[a.prioridad].texto}`} style={{ fontWeight: 600 }}>
                  {a.tipo === "vencimiento" ? "Vencimiento" : "Stock"} · {ESTILO[a.prioridad].etiqueta}
                </span>
              </span>
            </button>
          ))}

          {total > 0 && (
            <button
              onClick={() => {
                setAbierto(false);
                onVerTodas();
              }}
              className="w-full px-4 py-3 text-xs text-(color:--accent-text) bg-(color:--surface-2) hover:bg-(color:--surface-3) transition"
              style={{ fontWeight: 600 }}
            >
              {total > visibles.length ? `Ver las ${total} alertas` : "Ver todas las alertas"}
            </button>
          )}
        </div>
      )}
    </div>
  );
}