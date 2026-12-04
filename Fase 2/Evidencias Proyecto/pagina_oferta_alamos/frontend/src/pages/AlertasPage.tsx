import { useState, useEffect, useMemo, useCallback, memo } from "react";

const API_BASE = "/api";

interface Alerta {
  id: string;
  tipo: string;
  prioridad: "critica" | "alta" | "media";
  productoId: number;
  producto: string;
  detalle: string;
  fecha: string;
}

function mapFromApi(a: any): Alerta {
  return {
    id: a.id,
    tipo: a.tipo,
    prioridad: a.prioridad,
    productoId: a.producto_id,
    producto: a.producto,
    detalle: a.detalle,
    fecha: a.fecha,
  };
}

const prioridadConfig = {
  critica: { label: "Crítica", bg: "bg-(color:--danger-bg)", border: "border-(color:--danger)/40 border-l-4 border-l-(color:--danger)", text: "text-(color:--danger)", badge: "bg-(color:--danger-solid) text-white", panel: "bg-(color:--danger-solid)" },
  alta: { label: "Alta", bg: "bg-(color:--danger-bg)", border: "border-(color:--danger)/30 border-l-4 border-l-(color:--danger)", text: "text-(color:--danger)", badge: "bg-(color:--danger-solid) text-white", panel: "bg-(color:--danger-solid)" },
  media: { label: "Media", bg: "bg-(color:--warn-bg)", border: "border-(color:--warn)/20", text: "text-(color:--warn)", badge: "bg-(color:--warn-solid) text-white", panel: "bg-(color:--warn-solid)" },
};

const prioridadIcono = { critica: "bxs-error-circle", alta: "bxs-error", media: "bxs-info-circle" } as const;

const tipoIcon = (tipo: string, prioridad: Alerta["prioridad"]) => (
  <i
    className={`bx ${tipo === "stock_critico" ? prioridadIcono[prioridad] : "bx-time-five"} text-xl`}
    aria-hidden="true"
  ></i>
);

const bloqueIcono: Record<Alerta["prioridad"], string> = {
  critica: "bg-(color:--danger-solid)",
  alta: "bg-(color:--danger-solid)",
  media: "bg-(color:--warn-solid)",
};

const AlertaCard = memo(function AlertaCard({ a, onVista }: { a: Alerta; onVista: (id: string) => void }) {
  const cfg = prioridadConfig[a.prioridad];
  const [saliendo, setSaliendo] = useState(false);

  const marcarVista = () => {
    setSaliendo(true);
    window.setTimeout(() => onVista(a.id), 220);
  };

  return (
    <div
      className={`group relative flex overflow-hidden ${cfg.bg} border ${cfg.border} rounded-xl [content-visibility:auto] [contain-intrinsic-size:auto_132px] transition-[opacity,transform] duration-200 ease-out ${saliendo ? "opacity-0 scale-95 -translate-y-1" : ""}`}
    >
      {/* Bloque del ícono */}
      <div className={`${bloqueIcono[a.prioridad]} text-white w-14 sm:w-16 shrink-0 flex items-center justify-center`}>
        <span className="[&>i]:text-2xl">{tipoIcon(a.tipo, a.prioridad)}</span>
      </div>

      {/* Contenido */}
      <div className="flex-1 min-w-0 p-4 pr-12">
        <div className="flex items-center gap-2 flex-wrap mb-0.5">
          <p className="font-600 text-(color:--text) text-sm" style={{ fontWeight: 600 }}>{a.producto}</p>
          <span className={`px-2 py-0.5 rounded-full text-[10px] font-700 ${cfg.badge}`} style={{ fontWeight: 700 }}>{cfg.label}</span>
        </div>
        <p className="text-xs text-(color:--text-2)">{a.detalle}</p>
        <p className="text-[11px] text-(color:--text-3) mt-1">{a.fecha}</p>
        <button
          onClick={marcarVista}
          className="mt-3 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs bg-(color:--text)/20 hover:bg-(color:--text)/30 shadow-[0_3px_0_rgba(0,0,0,0.25)] active:translate-y-[3px] active:shadow-none transition"
          style={{ fontWeight: 600 }}
        >
          <i className="bx bx-check-double text-base" aria-hidden="true"></i>
          Marcar como vista
        </button>
      </div>

      {/* Cerrar (aparece al pasar el mouse; siempre visible en pantallas táctiles) */}
      <button
        onClick={marcarVista}
        aria-label={`Descartar alerta de ${a.producto}`}
        title="Descartar"
        className="absolute top-2 right-2 w-7 h-7 rounded-md flex items-center justify-center text-(color:--text-2) bg-(color:--text)/10 hover:bg-(color:--text)/20 opacity-0 group-hover:opacity-100 focus-visible:opacity-100 [@media(hover:none)]:opacity-100 transition"
      >
        <i className="bx bx-x text-xl" aria-hidden="true"></i>
      </button>
    </div>
  );
});

const LOTE = 20; 

type Filtro = "todas" | "sin_stock" | "stock_bajo" | "vencimiento";

const FILTROS: { value: Filtro; label: string; icono: string }[] = [
  { value: "todas", label: "Todas", icono: "bx-filter" },
  { value: "sin_stock", label: "Sin stock", icono: "bxs-error-circle" },
  { value: "stock_bajo", label: "Stock bajo", icono: "bxs-error" },
  { value: "vencimiento", label: "Por vencer", icono: "bx-time-five" },
];

function coincideFiltro(a: Alerta, filtro: Filtro): boolean {
  if (filtro === "todas") return true;
  if (filtro === "sin_stock") return a.tipo === "stock_critico" && a.prioridad === "critica";
  if (filtro === "stock_bajo") return a.tipo === "stock_critico" && a.prioridad !== "critica";
  if (filtro === "vencimiento") return a.tipo === "vencimiento";
  return true;
}

function MostrarMas({ restantes, onClick }: { restantes: number; onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      className="w-full py-2.5 rounded-xl text-sm text-(color:--accent-text) bg-(color:--surface) border border-(color:--border) hover:border-(color:--accent)"
      style={{ fontWeight: 600 }}
    >
      <i className="bx bx-chevron-down text-lg align-[-4px]" aria-hidden="true"></i> Mostrar más ({restantes} restantes)
    </button>
  );
}

export default function AlertasPage() {
  const [alertas, setAlertas] = useState<Alerta[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filtro, setFiltro] = useState<Filtro>("todas");
  const [vistas, setVistas] = useState<Set<string>>(new Set());
  const marcarVista = useCallback((id: string) => setVistas((prev) => new Set(prev).add(id)), []);
  const [limiteCriticas, setLimiteCriticas] = useState(LOTE);
  const [limiteMedias, setLimiteMedias] = useState(LOTE);

  const cargarAlertas = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`${API_BASE}/alertas/`);
      if (!res.ok) throw new Error(`Error ${res.status} al cargar alertas`);
      const data = await res.json();
      setAlertas(data.map(mapFromApi));
    } catch (err: any) {
      setError(err.message ?? "No se pudo conectar con el servidor");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    cargarAlertas();
  }, []);

  const { stockCount, vencimientoCount, urgentesCount, conteoFiltros } = useMemo(() => ({
    stockCount: alertas.filter((a) => a.tipo === "stock_critico").length,
    vencimientoCount: alertas.filter((a) => a.tipo === "vencimiento").length,
    urgentesCount: alertas.filter((a) => a.prioridad === "critica").length,
    conteoFiltros: Object.fromEntries(FILTROS.map((f) => [f.value, alertas.filter((a) => coincideFiltro(a, f.value)).length])) as Record<Filtro, number>,
  }), [alertas]);

  const { criticas, medias, vistasCount } = useMemo(() => {
    const visibles = alertas.filter((a) => coincideFiltro(a, filtro) && !vistas.has(a.id));
    return {
      criticas: visibles.filter((a) => a.prioridad === "critica" || a.prioridad === "alta"),
      medias: visibles.filter((a) => a.prioridad === "media"),
      vistasCount: alertas.filter((a) => vistas.has(a.id)).length,
    };
  }, [alertas, filtro, vistas]);

  const cambiarFiltro = (f: Filtro) => { setFiltro(f); setLimiteCriticas(LOTE); setLimiteMedias(LOTE); };

  return (
    <div className="p-6 space-y-5">
      <div>
        <h1 className="text-xl font-700 text-(color:--text)" style={{ fontWeight: 700 }}>Centro de Alertas</h1>
        <p className="text-sm text-(color:--text-3) mt-0.5">
          {loading ? "Cargando..." : `${alertas.length} alertas activas requieren atención`}
        </p>
      </div>

      {error && (
        <div className="bg-(color:--danger-bg) text-(color:--danger) text-sm rounded-xl p-4 border border-(color:--danger-border)">
          {error} — verifica que el backend esté corriendo en {API_BASE}.
        </div>
      )}

      {/* Summary row */}
      <div className="grid grid-cols-3 gap-4">
        {[
          { label: "Stock crítico / bajo", count: stockCount, color: "text-white", bg: "bg-(color:--danger-solid) shadow-md", labelColor: "text-red-100", peligro: true, icono: "bxs-package" },
          { label: "Por vencer", count: vencimientoCount, color: "text-(color:--warn)", bg: "bg-(color:--warn-bg)", labelColor: "text-(color:--text-2)", peligro: false, icono: "bxs-calendar-exclamation" },
          { label: "Urgentes (crítica)", count: urgentesCount, color: "text-(color:--ok)", bg: "bg-(color:--ok-bg)", labelColor: "text-(color:--text-2)", peligro: false, icono: "bxs-error-circle" },
        ].map((s) => (
          <div key={s.label} className={`${s.bg} rounded-xl p-4 border border-transparent`}>
            <p className={`text-xs font-500 ${s.labelColor} uppercase tracking-wider mb-1 flex items-center gap-1.5`} style={{ fontWeight: 500 }}>
              <i className={`bx ${s.icono} text-base`} aria-hidden="true"></i>
              {s.label}
            </p>
            <p className={`text-3xl font-800 font-mono ${s.color}`} style={{ fontWeight: 800, fontFamily: "'JetBrains Mono', monospace" }}>{s.count}</p>
          </div>
        ))}
      </div>

      {/* Filtros */}
      <div className="flex flex-wrap gap-2">
        {FILTROS.map((f) => {
          const count = conteoFiltros[f.value];
          const activo = filtro === f.value;
          return (
            <button
              key={f.value}
              onClick={() => cambiarFiltro(f.value)}
              className={`px-3.5 py-2 rounded-xl text-sm font-600 transition ${activo ? "bg-(color:--accent) text-(color:--on-accent) shadow" : "bg-(color:--surface) text-(color:--text-2) border border-(color:--border) hover:border-(color:--accent)"}`}
              style={{ fontWeight: 600 }}
            >
              <i className={`bx ${f.icono} text-base align-[-2px] mr-1`} aria-hidden="true"></i>{f.label} <span className={activo ? "opacity-70" : "text-(color:--text-3)"}>({count})</span>
            </button>
          );
        })}
      </div>

      {/* Alerts list */}
      <div className="space-y-3">
        <h2 className="text-sm font-600 text-(color:--text) uppercase tracking-wider" style={{ fontWeight: 600 }}>Prioridad crítica y alta</h2>
        {!loading && criticas.length === 0 && (
          <p className="text-sm text-(color:--text-3) py-2">No hay alertas de prioridad crítica o alta por el momento.</p>
        )}
        {criticas.slice(0, limiteCriticas).map((a) => <AlertaCard key={a.id} a={a} onVista={marcarVista} />)}
        {criticas.length > limiteCriticas && (
          <MostrarMas restantes={criticas.length - limiteCriticas} onClick={() => setLimiteCriticas((n) => n + LOTE)} />
        )}

        <h2 className="text-sm font-600 text-(color:--text) uppercase tracking-wider pt-2" style={{ fontWeight: 600 }}>Prioridad media</h2>
        {!loading && medias.length === 0 && (
          <p className="text-sm text-(color:--text-3) py-2">No hay alertas de prioridad media por el momento.</p>
        )}
        {medias.slice(0, limiteMedias).map((a) => <AlertaCard key={a.id} a={a} onVista={marcarVista} />)}
        {medias.length > limiteMedias && (
          <MostrarMas restantes={medias.length - limiteMedias} onClick={() => setLimiteMedias((n) => n + LOTE)} />
        )}

        {vistasCount > 0 && (
          <button
            onClick={() => setVistas(new Set())}
            className="inline-flex items-center gap-1.5 text-xs text-(color:--accent-text) hover:underline pt-2"
          >
            <i className="bx bx-undo text-base" aria-hidden="true"></i>
            Mostrar {vistasCount} {vistasCount === 1 ? "alerta vista" : "alertas vistas"}
          </button>
        )}
      </div>
    </div>
  );
}