import { useEffect, useState } from "react";
import type { OpcionesInforme } from "../utils/informeWord";

const SECCIONES: { clave: keyof OpcionesInforme; titulo: string; detalle: string }[] = [
  { clave: "ventas", titulo: "Ventas", detalle: "Resumen, gráfico de los últimos 30 días, métodos de pago y Top 10 de productos." },
  { clave: "inventario", titulo: "Inventario y productos", detalle: "Valor del inventario y detalle por categoría." },
  { clave: "alertas", titulo: "Alertas", detalle: "Stock crítico o bajo y productos por vencer." },
  { clave: "clasificacion", titulo: "Clasificación ABC", detalle: "Qué productos sostienen las ventas (últimos 90 días)." },
  { clave: "anexoCatalogo", titulo: "Anexo: catálogo completo", detalle: "Todos los productos con stock, precios y vencimiento. Puede ocupar varias páginas." },
];

export default function BotonInforme() {
  const [abierto, setAbierto] = useState(false);
  const [generando, setGenerando] = useState(false);
  const [mensaje, setMensaje] = useState<{ tipo: "ok" | "error"; texto: string } | null>(null);
  const [opciones, setOpciones] = useState<OpcionesInforme>({
    ventas: true,
    inventario: true,
    alertas: true,
    clasificacion: true,
    anexoCatalogo: false,
  });

  useEffect(() => {
    if (!abierto) return;
    const alTeclear = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !generando) setAbierto(false);
    };
    window.addEventListener("keydown", alTeclear);
    return () => window.removeEventListener("keydown", alTeclear);
  }, [abierto, generando]);

  const algunaElegida = Object.values(opciones).some(Boolean);

  const abrir = () => {
    setMensaje(null);
    setAbierto(true);
  };

  const generar = async () => {
    setGenerando(true);
    setMensaje(null);
    try {
    
      const { generarInformeWord } = await import("../utils/informeWord");
      const r = await generarInformeWord(opciones);
      setMensaje({
        tipo: "ok",
        texto:
          `Se descargó «${r.nombreArchivo}».` +
          (r.advertencias.length ? ` Atención: no se pudieron incluir estas secciones: ${r.advertencias.join(", ")}.` : ""),
      });
    } catch (e: any) {
      setMensaje({ tipo: "error", texto: e?.message ?? "No se pudo generar el informe." });
    } finally {
      setGenerando(false);
    }
  };

  return (
    <>
      <button
        onClick={abrir}
        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs rounded-lg bg-(color:--accent) hover:bg-(color:--accent-hover) text-(color:--on-accent) shadow-sm"
        style={{ fontWeight: 600 }}
        title="Descargar un informe de ventas y productos en formato Word"
      >
        <i className="bx bxs-file-doc text-base" aria-hidden="true"></i>
        Informe Word
      </button>

      {abierto && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget && !generando) setAbierto(false);
          }}
        >
          <div role="dialog" aria-modal="true" aria-labelledby="titulo-informe" className="w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-2xl border border-(color:--border) bg-(color:--surface) shadow-2xl">
            <div className="flex items-center justify-between px-6 py-4 border-b border-(color:--surface-3)">
              <h2 id="titulo-informe" className="flex items-center gap-2 text-(color:--text)" style={{ fontWeight: 700 }}>
                <i className="bx bxs-file-doc text-xl text-(color:--accent-text)" aria-hidden="true"></i>
                Informe en Word
              </h2>
              <button
                onClick={() => setAbierto(false)}
                disabled={generando}
                aria-label="Cerrar"
                className="w-8 h-8 rounded-lg flex items-center justify-center text-(color:--text-3) hover:text-(color:--text) hover:bg-(color:--surface-3) disabled:opacity-40"
              >
                <i className="bx bx-x text-xl" aria-hidden="true"></i>
              </button>
            </div>

            <div className="px-6 py-5 space-y-4">
              <p className="text-sm text-(color:--text-2)">
                Elige qué incluir. Se descargará un archivo <b>.docx</b> con los datos actuales del sistema, listo para abrir en Word.
              </p>

              <div className="space-y-2">
                {SECCIONES.map((s) => (
                  <label
                    key={s.clave}
                    className={`flex items-start gap-3 p-3 rounded-xl border cursor-pointer ${opciones[s.clave] ? "border-(color:--accent) bg-(color:--surface-2)" : "border-(color:--border)"}`}
                  >
                    <input
                      type="checkbox"
                      checked={opciones[s.clave]}
                      disabled={generando}
                      onChange={(e) => setOpciones({ ...opciones, [s.clave]: e.target.checked })}
                      className="mt-1 w-4 h-4 accent-(--accent)"
                    />
                    <span>
                      <span className="block text-sm text-(color:--text)" style={{ fontWeight: 600 }}>{s.titulo}</span>
                      <span className="block text-xs text-(color:--text-3) mt-0.5">{s.detalle}</span>
                    </span>
                  </label>
                ))}
              </div>

              {mensaje && (
                <div
                  role="status"
                  className={`flex items-start gap-2 text-sm rounded-lg px-4 py-2.5 ${mensaje.tipo === "ok" ? "bg-(color:--ok-bg) text-(color:--ok)" : "bg-(color:--danger-bg) text-(color:--danger)"}`}
                >
                  <i className={`bx ${mensaje.tipo === "ok" ? "bx-check-circle" : "bx-error"} text-lg mt-px`} aria-hidden="true"></i>
                  <span>{mensaje.texto}</span>
                </div>
              )}

              <div className="flex gap-3 pt-1">
                <button
                  onClick={() => setAbierto(false)}
                  disabled={generando}
                  className="flex-1 py-3 rounded-xl bg-(color:--surface-2) text-(color:--text-2) text-sm hover:bg-(color:--surface-3) disabled:opacity-50"
                  style={{ fontWeight: 600 }}
                >
                  {mensaje?.tipo === "ok" ? "Cerrar" : "Cancelar"}
                </button>
                <button
                  onClick={generar}
                  disabled={generando || !algunaElegida}
                  className="flex-1 inline-flex items-center justify-center gap-2 py-3 rounded-xl bg-(color:--accent) hover:bg-(color:--accent-hover) text-(color:--on-accent) text-sm disabled:opacity-50"
                  style={{ fontWeight: 600 }}
                >
                  <i className={`bx ${generando ? "bx-loader-alt bx-spin" : "bx-download"} text-lg`} aria-hidden="true"></i>
                  {generando ? "Generando…" : "Descargar informe"}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}