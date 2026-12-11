import { useEffect, useMemo, useState, memo } from "react";

const API_BASE = "/api";

type Clase = "A" | "B" | "C";

interface ProductoABC {
  posicion: number;
  producto_id: number;
  nombre: string;
  categoria: string;
  unidades: number;
  ingresos: number;
  porcentaje: number;
  porcentaje_acumulado: number;
  clase: Clase;
}
interface ResumenClase {
  clase: Clase;
  productos: number;
  ingresos: number;
  porcentaje_ingresos: number;
  porcentaje_productos: number;
}
interface Clasificacion {
  parametros: { umbral_a: number; umbral_b: number; dias: number };
  total_ingresos: number;
  total_productos: number;
  resumen: ResumenClase[];
  productos: ProductoABC[];
}

const ESTILO: Record<Clase, { barra: string; badge: string; titulo: string; descripcion: string }> = {
  A: { barra: "var(--accent-dark)", badge: "bg-(color:--accent-dark) text-white", titulo: "Más ingresos", descripcion: "Los que más dinero dejan en ventas." },
  B: { barra: "var(--accent)", badge: "bg-(color:--accent) text-white", titulo: "Ingresos medios", descripcion: "Aportan un ingreso medio. Mantén stock suficiente." },
  C: { barra: "var(--accent-soft)", badge: "bg-(color:--border) text-(color:--accent-text)", titulo: "Pocos ingresos", descripcion: "Aportan poco o nada de dinero. Revisa si conviene seguir comprándolos." },
};


const NIVELES = [
  { id: "estandar", label: "Estándar (recomendado)", a: 80, b: 95, ayuda: "Lo habitual: los de «Más ingresos» generan el 80 % del dinero de las ventas." },
  { id: "estricto", label: "Estricto: menos productos en «Más ingresos»", a: 70, b: 90, ayuda: "Solo los que más dinero aportan quedan en «Más ingresos» (70 % de las ventas)." },
  { id: "amplio", label: "Amplio: más productos en «Más ingresos»", a: 90, b: 98, ayuda: "Más productos entran en «Más ingresos» (90 % de las ventas)." },
  { id: "personalizado", label: "Personalizado", a: 80, b: 95, ayuda: "Tú eliges los porcentajes." },
] as const;
type NivelId = (typeof NIVELES)[number]["id"];

const PERIODOS = [
  { dias: 30, label: "Últimos 30 días" },
  { dias: 90, label: "Últimos 90 días" },
  { dias: 180, label: "Últimos 6 meses" },
  { dias: 365, label: "Último año" },
  { dias: 0, label: "Todo el historial" },
];

const LOTE = 25; 

const pesos = (n: number) => `$${Math.round(n).toLocaleString("es-CL")}`;

const FilaProducto = memo(function FilaProducto({ p }: { p: ProductoABC }) {
  return (
    <tr className="hover:bg-(color:--surface-2)">
      <td className="px-4 py-3 text-xs text-(color:--text-3)" style={{ fontFamily: "'JetBrains Mono', monospace" }}>{p.posicion}</td>
      <td className="px-4 py-3 text-(color:--text)" style={{ fontWeight: 500 }}>{p.nombre}</td>
      <td className="px-4 py-3 text-(color:--text-2)">{p.categoria}</td>
      <td className="px-4 py-3 text-(color:--text-2)" style={{ fontFamily: "'JetBrains Mono', monospace" }}>{p.unidades}</td>
      <td className="px-4 py-3 text-(color:--text)" style={{ fontWeight: 600, fontFamily: "'JetBrains Mono', monospace" }}>{pesos(p.ingresos)}</td>
      <td className="px-4 py-3 text-(color:--text-2)" style={{ fontFamily: "'JetBrains Mono', monospace" }}>{p.porcentaje}%</td>
      <td className="px-4 py-3 text-(color:--text-2)" style={{ fontFamily: "'JetBrains Mono', monospace" }}>{p.porcentaje_acumulado}%</td>
      <td className="px-4 py-3">
        <span className={`inline-flex w-7 h-7 rounded-lg items-center justify-center text-xs ${ESTILO[p.clase].badge}`} style={{ fontWeight: 700 }}>{p.clase}</span>
      </td>
    </tr>
  );
});

export default function ClasificacionPage() {
  const [datos, setDatos] = useState<Clasificacion | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  
  const [nivel, setNivel] = useState<NivelId>("estandar");
  const [umbralA, setUmbralA] = useState("80");
  const [umbralB, setUmbralB] = useState("95");
  const [dias, setDias] = useState(90);
  const [filtroClase, setFiltroClase] = useState<"todas" | Clase>("todas");
  const [errorForm, setErrorForm] = useState<string | null>(null);
  const [limite, setLimite] = useState(LOTE);

  const cargar = async (a: string, b: string, d: number) => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`${API_BASE}/clasificacion/?umbral_a=${a}&umbral_b=${b}&dias=${d}`);
      if (!res.ok) {
        const detalle = await res.json().catch(() => null);
        throw new Error(typeof detalle?.detail === "string" ? detalle.detail : `Error ${res.status} al cargar la clasificación`);
      }
      setDatos(await res.json());
      setLimite(LOTE);
    } catch (err: any) {
      setError(err.message ?? "No se pudo conectar con el servidor");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    cargar("80", "95", 90);
  }, []);

  const cambiarNivel = (id: NivelId) => {
    setNivel(id);
    setErrorForm(null);
    if (id === "personalizado") return; 
    const n = NIVELES.find((x) => x.id === id)!;
    setUmbralA(String(n.a));
    setUmbralB(String(n.b));
    cargar(String(n.a), String(n.b), dias);
  };

  const cambiarPeriodo = (d: number) => {
    setDias(d);
    cargar(umbralA, umbralB, d);
  };

  const aplicarPersonalizado = () => {
    const a = Number(umbralA);
    const b = Number(umbralB);
    if (!Number.isFinite(a) || !Number.isFinite(b) || a <= 0 || b > 100 || a >= b) {
      setErrorForm("El porcentaje de «Más ingresos» (A) debe ser menor que el de «Ingresos medios» (B), y ninguno puede pasar de 100 (ejemplo: 80 y 95).");
      return;
    }
    setErrorForm(null);
    cargar(String(a), String(b), dias);
  };

  const productos = datos?.productos ?? [];
  const visibles = useMemo(
    () => (filtroClase === "todas" ? productos : productos.filter((p) => p.clase === filtroClase)),
    [productos, filtroClase]
  );
  const sinVentas = useMemo(() => productos.filter((p) => p.ingresos === 0).length, [productos]);
  const sinDatos = !loading && datos !== null && datos.total_ingresos === 0;

  return (
    <div className="p-6 space-y-5">
      <div>
        <h1 className="text-xl font-700 text-(color:--text)" style={{ fontWeight: 700 }}>Clasificación ABC</h1>
        <p className="text-sm text-(color:--text-3) mt-0.5">
          Descubre qué productos sostienen tu negocio y cuáles venden poco.
        </p>
      </div>

      {/* Parámetros */}
      <div className="bg-(color:--surface) rounded-xl p-5 border border-(color:--border) shadow-sm">
        <div className="flex flex-wrap items-end gap-4">
          <div>
            <label className="block text-xs text-(color:--text-2) mb-1.5" style={{ fontWeight: 500 }}>¿Qué tan exigente quieres ser?</label>
            <select value={nivel} onChange={(e) => cambiarNivel(e.target.value as NivelId)} disabled={loading}
              className="px-3 py-2 rounded-lg border border-(color:--border) bg-(color:--surface-2) text-sm focus:outline-none focus:ring-2 focus:ring-(color:--accent)/30 focus:border-(color:--accent) cursor-pointer">
              {NIVELES.map((n) => <option key={n.id} value={n.id}>{n.label}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-xs text-(color:--text-2) mb-1.5" style={{ fontWeight: 500 }}>Ventas de qué período</label>
            <select value={dias} onChange={(e) => cambiarPeriodo(Number(e.target.value))} disabled={loading}
              className="px-3 py-2 rounded-lg border border-(color:--border) bg-(color:--surface-2) text-sm focus:outline-none focus:ring-2 focus:ring-(color:--accent)/30 focus:border-(color:--accent) cursor-pointer">
              {PERIODOS.map((p) => <option key={p.dias} value={p.dias}>{p.label}</option>)}
            </select>
          </div>
          {loading && <span className="text-xs text-(color:--text-3) pb-2.5">Calculando...</span>}
        </div>

        <p className="text-xs text-(color:--text-3) mt-3">{NIVELES.find((n) => n.id === nivel)?.ayuda}</p>

        {nivel === "personalizado" && (
          <div className="mt-4 pt-4 border-t border-(color:--surface-3) flex flex-wrap items-end gap-4">
            <div>
              <label className="block text-xs text-(color:--text-2) mb-1.5" style={{ fontWeight: 500 }}>Los de «Más ingresos» (A) suman hasta el… % de las ventas</label>
              <input type="number" min={1} max={99} value={umbralA} onChange={(e) => setUmbralA(e.target.value)}
                className="w-28 px-3 py-2 rounded-lg border border-(color:--border) bg-(color:--surface-2) text-sm focus:outline-none focus:ring-2 focus:ring-(color:--accent)/30 focus:border-(color:--accent)" />
            </div>
            <div>
              <label className="block text-xs text-(color:--text-2) mb-1.5" style={{ fontWeight: 500 }}>Con los de «Ingresos medios» (B) llegan hasta el… %</label>
              <input type="number" min={2} max={100} value={umbralB} onChange={(e) => setUmbralB(e.target.value)}
                className="w-28 px-3 py-2 rounded-lg border border-(color:--border) bg-(color:--surface-2) text-sm focus:outline-none focus:ring-2 focus:ring-(color:--accent)/30 focus:border-(color:--accent)" />
            </div>
            <button onClick={aplicarPersonalizado} disabled={loading}
              className="px-4 py-2.5 rounded-xl bg-(color:--accent) hover:bg-(color:--accent-hover) text-(color:--on-accent) text-sm shadow transition disabled:opacity-50" style={{ fontWeight: 600 }}>
              Aplicar
            </button>
            <p className="text-xs text-(color:--text-3) w-full">Ejemplo: 80 y 95 significa que A cubre el 80 % de las ventas, B el siguiente 15 % y C el 5 % restante.</p>
          </div>
        )}
        {errorForm && <p className="text-sm text-(color:--danger) mt-3">{errorForm}</p>}
      </div>

      {error && (
        <div className="bg-(color:--danger-bg) text-(color:--danger) text-sm rounded-xl p-4 border border-(color:--danger-border)">
          {error} — verifica que el backend esté corriendo en {API_BASE}.
        </div>
      )}

      {sinDatos && (
        <div className="bg-(color:--warn-bg) text-(color:--warn) text-sm rounded-xl p-4 border border-(color:--warn-border)">
          No hay ventas en el período elegido, así que todos los productos quedan en clase C. Prueba con un período más largo o importa ventas.
        </div>
      )}

      {datos && (
        <>
          {/* Resumen en una frase */}
          {!sinDatos && datos.resumen[0].productos > 0 && (
            <div className="bg-(color:--surface-3) rounded-xl px-5 py-4 text-sm text-(color:--text) leading-relaxed">
              Tus <b>{datos.resumen[0].productos} productos de «Más ingresos»</b> ({datos.resumen[0].porcentaje_productos} % de tu catálogo) generan el{" "}
              <b>{datos.resumen[0].porcentaje_ingresos} % del dinero de tus ventas</b>. Priorízalos al reponer stock.
              <span className="block text-xs text-(color:--text-3) mt-1.5">Esta clasificación ordena por dinero vendido ($), no por unidades. Por eso puede diferir del Top 10 del Dashboard, que cuenta unidades.</span>
            </div>
          )}

          {/* Resumen por clase */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {datos.resumen.map((r) => (
              <button key={r.clase} onClick={() => { setFiltroClase(filtroClase === r.clase ? "todas" : r.clase); setLimite(LOTE); }}
                className={`text-left bg-(color:--surface) rounded-xl p-4 border shadow-sm transition ${filtroClase === r.clase ? "border-(color:--accent) ring-1 ring-(color:--accent)" : "border-(color:--border) hover:border-(color:--accent)"}`}>
                <div className="flex items-center gap-2 mb-2">
                  <span className={`w-7 h-7 rounded-lg flex items-center justify-center text-sm ${ESTILO[r.clase].badge}`} style={{ fontWeight: 700 }}>{r.clase}</span>
                  <span className="text-sm text-(color:--text)" style={{ fontWeight: 600 }}>{ESTILO[r.clase].titulo}</span>
                </div>
                <p className="text-2xl text-(color:--text)" style={{ fontWeight: 800, fontFamily: "'JetBrains Mono', monospace" }}>
                  {r.productos} <span className="text-sm text-(color:--text-3)" style={{ fontWeight: 500 }}>productos ({r.porcentaje_productos}%)</span>
                </p>
                <p className="text-sm text-(color:--text-2) mt-1">
                  {pesos(r.ingresos)} · <b>{r.porcentaje_ingresos}%</b> de las ventas
                </p>
                <p className="text-xs text-(color:--text-3) mt-1.5">{ESTILO[r.clase].descripcion}</p>
              </button>
            ))}
          </div>

          {/* Comparación visual: pocos productos, muchas ventas */}
          {!sinDatos && (
            <div className="bg-(color:--surface) rounded-xl p-5 border border-(color:--border) shadow-sm space-y-4">
              {[
                { titulo: "Productos", valor: (r: ResumenClase) => r.porcentaje_productos, cantidad: (r: ResumenClase) => `${r.productos}` },
                { titulo: "Ventas", valor: (r: ResumenClase) => r.porcentaje_ingresos, cantidad: (r: ResumenClase) => pesos(r.ingresos) },
              ].map((fila) => (
                <div key={fila.titulo} className="flex items-center gap-4">
                  <span className="w-20 shrink-0 text-sm text-(color:--text)" style={{ fontWeight: 600 }}>{fila.titulo}</span>
                  <div className="flex-1 flex h-11 gap-0.5 rounded-lg overflow-hidden">
                    {datos.resumen.map((r) => {
                      const pct = fila.valor(r);
                      if (pct <= 0) return null;
                      return (
                        <div
                          key={r.clase}
                          style={{ width: `${pct}%`, background: ESTILO[r.clase].barra }}
                          title={`${ESTILO[r.clase].titulo}: ${fila.cantidad(r)} (${pct}%)`}
                          className={`flex items-center justify-center text-xs overflow-hidden whitespace-nowrap ${r.clase === "C" ? "text-(color:--accent-text)" : "text-white"}`}
                          
                        >
                          {pct >= 9 && <span style={{ fontWeight: 700 }}>{r.clase} · {pct}%</span>}
                        </div>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Tabla */}
          <div className="bg-(color:--surface) rounded-xl border border-(color:--border) shadow-sm overflow-hidden">
            <div className="px-5 py-3.5 border-b border-(color:--surface-3) flex items-center justify-between flex-wrap gap-2">
              <h2 className="text-sm font-600 text-(color:--text)" style={{ fontWeight: 600 }}>
                Detalle por producto {filtroClase !== "todas" && `· clase ${filtroClase}`}
              </h2>
              <p className="text-xs text-(color:--text-3)">
                {visibles.length} de {datos.total_productos} productos · Total {pesos(datos.total_ingresos)}
                {sinVentas > 0 && ` · ${sinVentas} sin ventas en el período`}
              </p>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="bg-(color:--surface-2) border-b border-(color:--border)">
                    {["#", "Producto", "Categoría", "Unidades", "Ventas ($)", "% de las ventas", "% acumulado", "Grupo"].map((h) => (
                      <th key={h} className="px-4 py-3 text-left text-xs font-600 text-(color:--text-3) uppercase tracking-wider whitespace-nowrap" style={{ fontWeight: 600 }}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-(color:--surface-3)">
                  {visibles.length === 0 && (
                    <tr><td colSpan={8} className="px-4 py-10 text-center text-sm text-(color:--text-3)">No hay productos para mostrar.</td></tr>
                  )}
                  {visibles.slice(0, limite).map((p) => <FilaProducto key={p.producto_id} p={p} />)}
                </tbody>
              </table>
            </div>
            {visibles.length > limite && (
              <div className="px-5 py-3 border-t border-(color:--surface-3) flex items-center justify-center">
                <button
                  onClick={() => setLimite((n) => n + LOTE)}
                  className="px-4 py-2 rounded-lg text-sm text-(color:--accent-text) bg-(color:--surface-2) border border-(color:--border) hover:border-(color:--accent)"
                  style={{ fontWeight: 600 }}
                >
                  Mostrar {Math.min(LOTE, visibles.length - limite)} más ({visibles.length - limite} restantes)
                </button>
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}