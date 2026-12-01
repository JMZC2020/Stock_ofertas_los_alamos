import { useState, useEffect } from "react";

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
  critica: { label: "Crítica", bg: "bg-[#fdecea]", border: "border-(color:--danger)/40 border-l-4 border-l-(color:--danger)", text: "text-(color:--danger)", badge: "bg-(color:--danger-solid) text-white" },
  alta: { label: "Alta", bg: "bg-[#fdecea]", border: "border-(color:--danger)/30 border-l-4 border-l-(color:--danger)", text: "text-(color:--danger)", badge: "bg-(color:--danger-solid) text-white" },
  media: { label: "Media", bg: "bg-(color:--warn-bg)", border: "border-(color:--warn)/20", text: "text-(color:--warn)", badge: "bg-(color:--warn-solid) text-white" },
};

const tipoIcon = (tipo: string) => tipo === "stock_critico" ? (
  <svg width="16" height="16" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
    <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" />
    <line x1="12" y1="9" x2="12" y2="13" /><line x1="12" y1="17" x2="12.01" y2="17" />
  </svg>
) : (
  <svg width="16" height="16" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
    <circle cx="12" cy="12" r="10" />
    <polyline points="12 6 12 12 16 14" />
  </svg>
);

function AlertaCard({ a }: { a: Alerta }) {
  const cfg = prioridadConfig[a.prioridad];
  return (
    <div className={`${cfg.bg} border ${cfg.border} rounded-xl p-4 flex items-start gap-4`}>
      <div className={`mt-0.5 ${cfg.text} shrink-0`}>{tipoIcon(a.tipo)}</div>
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 flex-wrap mb-0.5">
          <p className="font-600 text-(color:--text) text-sm" style={{ fontWeight: 600 }}>{a.producto}</p>
          <span className={`px-2 py-0.5 rounded-full text-[10px] font-700 ${cfg.badge}`} style={{ fontWeight: 700 }}>{cfg.label}</span>
        </div>
        <p className="text-xs text-(color:--text-2)">{a.detalle}</p>
        <p className="text-[11px] text-(color:--text-3) mt-1">{a.fecha}</p>
      </div>
    </div>
  );
}

type Filtro = "todas" | "sin_stock" | "stock_bajo" | "vencimiento";

const FILTROS: { value: Filtro; label: string }[] = [
  { value: "todas", label: "Todas" },
  { value: "sin_stock", label: "Sin stock" },
  { value: "stock_bajo", label: "Stock bajo" },
  { value: "vencimiento", label: "Por vencer" },
];

function coincideFiltro(a: Alerta, filtro: Filtro): boolean {
  if (filtro === "todas") return true;
  if (filtro === "sin_stock") return a.tipo === "stock_critico" && a.prioridad === "critica";
  if (filtro === "stock_bajo") return a.tipo === "stock_critico" && a.prioridad !== "critica";
  if (filtro === "vencimiento") return a.tipo === "vencimiento";
  return true;
}

export default function AlertasPage() {
  const [alertas, setAlertas] = useState<Alerta[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filtro, setFiltro] = useState<Filtro>("todas");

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

  const stockCount = alertas.filter((a) => a.tipo === "stock_critico").length;
  const vencimientoCount = alertas.filter((a) => a.tipo === "vencimiento").length;
  const urgentesCount = alertas.filter((a) => a.prioridad === "critica").length;

  const visibles = alertas.filter((a) => coincideFiltro(a, filtro));
  const criticas = visibles.filter((a) => a.prioridad === "critica" || a.prioridad === "alta");
  const medias = visibles.filter((a) => a.prioridad === "media");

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
          { label: "Stock crítico / bajo", count: stockCount, color: "text-white", bg: "bg-(color:--danger-solid) shadow-md", labelColor: "text-red-100", peligro: true },
          { label: "Por vencer", count: vencimientoCount, color: "text-(color:--warn)", bg: "bg-(color:--warn-bg)", labelColor: "text-(color:--text-2)", peligro: false },
          { label: "Urgentes (crítica)", count: urgentesCount, color: "text-(color:--ok)", bg: "bg-(color:--ok-bg)", labelColor: "text-(color:--text-2)", peligro: false },
        ].map((s) => (
          <div key={s.label} className={`${s.bg} rounded-xl p-4 border border-transparent`}>
            <p className={`text-xs font-500 ${s.labelColor} uppercase tracking-wider mb-1 flex items-center gap-1.5`} style={{ fontWeight: 500 }}>
              {s.peligro && (
                <svg width="14" height="14" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.5">
                  <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" />
                  <line x1="12" y1="9" x2="12" y2="13" /><line x1="12" y1="17" x2="12.01" y2="17" />
                </svg>
              )}
              {s.label}
            </p>
            <p className={`text-3xl font-800 font-mono ${s.color}`} style={{ fontWeight: 800, fontFamily: "'JetBrains Mono', monospace" }}>{s.count}</p>
          </div>
        ))}
      </div>

      {/* Filtros */}
      <div className="flex flex-wrap gap-2">
        {FILTROS.map((f) => {
          const count = f.value === "todas" ? alertas.length : alertas.filter((a) => coincideFiltro(a, f.value)).length;
          const activo = filtro === f.value;
          return (
            <button
              key={f.value}
              onClick={() => setFiltro(f.value)}
              className={`px-3.5 py-2 rounded-xl text-sm font-600 transition ${activo ? "bg-(color:--accent) text-(color:--on-accent) shadow" : "bg-(color:--surface) text-(color:--text-2) border border-(color:--border) hover:border-(color:--accent)"}`}
              style={{ fontWeight: 600 }}
            >
              {f.label} <span className={activo ? "opacity-70" : "text-(color:--text-3)"}>({count})</span>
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
        {criticas.map((a) => <AlertaCard key={a.id} a={a} />)}

        <h2 className="text-sm font-600 text-(color:--text) uppercase tracking-wider pt-2" style={{ fontWeight: 600 }}>Prioridad media</h2>
        {!loading && medias.length === 0 && (
          <p className="text-sm text-(color:--text-3) py-2">No hay alertas de prioridad media por el momento.</p>
        )}
        {medias.map((a) => <AlertaCard key={a.id} a={a} />)}
      </div>
    </div>
  );
}
