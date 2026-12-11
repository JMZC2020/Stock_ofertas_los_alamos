import {
  AlignmentType,
  BorderStyle,
  Document,
  Footer,
  Header,
  HeadingLevel,
  ImageRun,
  Packer,
  PageNumber,
  PageOrientation,
  Paragraph,
  ShadingType,
  Table,
  TableCell,
  TableRow,
  TextRun,
  VerticalAlign,
  WidthType,
} from "docx";

const API_BASE = "/api";

export interface OpcionesInforme {
  ventas: boolean;
  inventario: boolean;
  alertas: boolean;
  clasificacion: boolean;
  anexoCatalogo: boolean;
}

export interface ResultadoInforme {
  nombreArchivo: string;
  advertencias: string[];
}



interface DashboardData {
  kpis: {
    productos_activos: number;
    stock_critico: number;
    sin_stock: number;
    por_vencer: number;
    vencidos: number;
    ventas_mes_total: number;
    ventas_mes_unidades: number;
  };
  ventas_diarias: { fecha: string; total: number }[];
  variacion_7d: number | null;
  top_productos: { producto: string; unidades: number; total: number }[];
  metodos_pago: { metodo: string; total: number; porcentaje: number }[];
}
interface ResumenVentas {
  total_ventas: number;
  hoy: { total: number; cantidad: number };
  semana_total: number;
  semana_cantidad: number;
  ticket_promedio: number;
}
interface ProductoApi {
  id: number;
  nombre: string;
  categoria: string;
  proveedor?: { nombre?: string } | null;
  stock_actual: number;
  precio_compra: number | string;
  precio_venta: number | string;
  fecha_caducidad?: string | null;
  ubicacion?: string | null;
}
interface AlertaApi {
  id: string;
  tipo: string;
  prioridad: "critica" | "alta" | "media";
  producto: string;
  detalle: string;
  fecha: string;
}
type Clase = "A" | "B" | "C";
interface ClasificacionApi {
  parametros: { umbral_a: number; umbral_b: number; dias: number };
  total_ingresos: number;
  total_productos: number;
  resumen: { clase: Clase; productos: number; ingresos: number; porcentaje_ingresos: number; porcentaje_productos: number }[];
  productos: {
    posicion: number;
    producto_id: number;
    nombre: string;
    categoria: string;
    unidades: number;
    ingresos: number;
    porcentaje: number;
    porcentaje_acumulado: number;
    clase: Clase;
  }[];
}

async function pedir<T>(ruta: string): Promise<T | null> {
  try {
    const res = await fetch(`${API_BASE}${ruta}`);
    if (!res.ok) return null;
    return (await res.json()) as T;
  } catch {
    return null;
  }
}

const AZUL = "1F5FA8";
const GRIS = "6B7785";
const ZEBRA = "F5F8FC";
const BORDE = "D5DEE9";
const ROJO = "B3261E";
const NARANJA = "B25E09";

const num = (v: number) => Math.round(v).toLocaleString("es-CL");
const clp = (v: number) => `$${Math.round(v).toLocaleString("es-CL")}`;
const pct = (v: number) => `${v.toLocaleString("es-CL", { maximumFractionDigits: 1 })} %`;
const dd_mm_aaaa = (iso: string) => {
  const [y, m, d] = (iso ?? "").slice(0, 10).split("-");
  return y && m && d ? `${d}/${m}/${y}` : iso || "—";
};
const dd_mm = (iso: string) => {
  const [, m, d] = (iso ?? "").slice(0, 10).split("-");
  return m && d ? `${d}/${m}` : iso;
};
const hoyLocal = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};



const ANCHO_VERTICAL = 9638; 
const ANCHO_HORIZONTAL = 14570;

const h1 = (texto: string) =>
  new Paragraph({ heading: HeadingLevel.HEADING_1, keepNext: true, children: [new TextRun(texto)] });
const h2 = (texto: string) =>
  new Paragraph({ heading: HeadingLevel.HEADING_2, keepNext: true, children: [new TextRun(texto)] });

const parrafo = (texto: string, opciones: { negrita?: boolean; color?: string; size?: number; despues?: number } = {}) =>
  new Paragraph({
    spacing: { after: opciones.despues ?? 120, line: 288 },
    children: [new TextRun({ text: texto, bold: opciones.negrita, color: opciones.color, size: opciones.size })],
  });


const rico = (partes: (string | { n: string })[]) =>
  new Paragraph({
    spacing: { after: 120, line: 288 },
    children: partes.map((p) => (typeof p === "string" ? new TextRun(p) : new TextRun({ text: p.n, bold: true }))),
  });

const nota = (texto: string) =>
  new Paragraph({ spacing: { before: 60, after: 160 }, children: [new TextRun({ text: texto, italics: true, color: GRIS, size: 18 })] });

const viñeta = (partes: (string | { n: string })[]) =>
  new Paragraph({
    bullet: { level: 0 },
    spacing: { after: 60 },
    children: partes.map((p) => (typeof p === "string" ? new TextRun(p) : new TextRun({ text: p.n, bold: true }))),
  });

const noDisponible = (seccion: string) =>
  new Paragraph({
    spacing: { after: 160 },
    shading: { type: ShadingType.CLEAR, color: "auto", fill: "FFF4E5" },
    children: [new TextRun({ text: `La sección «${seccion}» no está disponible: el servidor no entregó esos datos al generar el informe.`, color: NARANJA, size: 20 })],
  });

const bordeFino = { style: BorderStyle.SINGLE, size: 4, color: BORDE };
const bordes = { top: bordeFino, bottom: bordeFino, left: bordeFino, right: bordeFino };

type Alinear = "izq" | "der" | "centro";
const ALINEAR = { izq: AlignmentType.LEFT, der: AlignmentType.RIGHT, centro: AlignmentType.CENTER };


function repartir(pesos: number[], total: number): number[] {
  const suma = pesos.reduce((a, b) => a + b, 0);
  const anchos = pesos.map((p) => Math.floor((p / suma) * total));
  anchos[anchos.length - 1] += total - anchos.reduce((a, b) => a + b, 0);
  return anchos;
}

interface OpcionesTabla {
  pesos?: number[];
  alinear?: Alinear[];
  total?: number;
  size?: number;
  color?: (f: number, c: number) => string | undefined;
  negritaColumna?: number[];
}

function tabla(cabeceras: string[], filas: (string | number)[][], o: OpcionesTabla = {}): Table {
  const total = o.total ?? ANCHO_VERTICAL;
  const anchos = repartir(o.pesos ?? cabeceras.map(() => 1), total);
  const size = o.size ?? 19;
  const alin = (i: number) => ALINEAR[o.alinear?.[i] ?? "izq"];

  const celda = (texto: string | number, i: number, opts: { cab?: boolean; zebra?: boolean; color?: string; negrita?: boolean }) =>
    new TableCell({
      width: { size: anchos[i], type: WidthType.DXA },
      verticalAlign: VerticalAlign.CENTER,
      margins: { top: 55, bottom: 55, left: 90, right: 90 },
      borders: bordes,
      shading: opts.cab
        ? { type: ShadingType.CLEAR, color: "auto", fill: AZUL }
        : opts.zebra
          ? { type: ShadingType.CLEAR, color: "auto", fill: ZEBRA }
          : undefined,
      children: [
        new Paragraph({
          alignment: alin(i),
          children: [new TextRun({ text: String(texto), bold: opts.cab || opts.negrita, color: opts.cab ? "FFFFFF" : opts.color, size })],
        }),
      ],
    });

  return new Table({
    width: { size: total, type: WidthType.DXA },
    columnWidths: anchos,
    rows: [
      new TableRow({ tableHeader: true, cantSplit: true, children: cabeceras.map((c, i) => celda(c, i, { cab: true })) }),
      ...filas.map(
        (fila, f) =>
          new TableRow({
            cantSplit: true,
            children: fila.map((v, i) =>
              celda(v, i, { zebra: f % 2 === 1, color: o.color?.(f, i), negrita: o.negritaColumna?.includes(i) })
            ),
          })
      ),
    ],
  });
}

const espacio = () => new Paragraph({ spacing: { after: 120 }, children: [] });


async function graficoVentasDiarias(datos: { fecha: string; total: number }[]): Promise<Uint8Array | null> {
  if (typeof document === "undefined" || datos.length === 0) return null;
  const W = 1500;
  const H = 480;
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;

  const max = Math.max(...datos.map((d) => d.total), 1);
  const paso = (() => {
    const bruto = max / 4;
    const mag = Math.pow(10, Math.floor(Math.log10(bruto)));
    const f = bruto / mag;
    return (f <= 1 ? 1 : f <= 2 ? 2 : f <= 5 ? 5 : 10) * mag;
  })();
  const tope = Math.ceil(max / paso) * paso;
  const margen = { l: 110, r: 30, t: 30, b: 70 };
  const areaW = W - margen.l - margen.r;
  const areaH = H - margen.t - margen.b;
  const corto = (v: number) => (v >= 1_000_000 ? `$${(v / 1_000_000).toLocaleString("es-CL", { maximumFractionDigits: 1 })} M` : v >= 1000 ? `$${Math.round(v / 1000)} K` : `$${v}`);

  ctx.fillStyle = "#FFFFFF";
  ctx.fillRect(0, 0, W, H);
  ctx.font = "24px Arial, Helvetica, sans-serif";
  ctx.textBaseline = "middle";

  for (let v = 0; v <= tope + 1; v += paso) {
    const y = margen.t + areaH - (v / tope) * areaH;
    ctx.strokeStyle = "#E3E9F1";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(margen.l, y);
    ctx.lineTo(W - margen.r, y);
    ctx.stroke();
    ctx.fillStyle = "#6B7785";
    ctx.textAlign = "right";
    ctx.fillText(corto(v), margen.l - 14, y);
  }

  const n = datos.length;
  const ranura = areaW / n;
  const barra = Math.max(6, ranura * 0.62);
  ctx.textAlign = "center";
  datos.forEach((d, i) => {
    const x = margen.l + ranura * i + (ranura - barra) / 2;
    const alto = (d.total / tope) * areaH;
    ctx.fillStyle = "#3C91E6";
    const y = margen.t + areaH - alto;
    const r = Math.min(6, barra / 2, alto);
    ctx.beginPath();
    ctx.moveTo(x, y + alto);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.lineTo(x + barra - r, y);
    ctx.quadraticCurveTo(x + barra, y, x + barra, y + r);
    ctx.lineTo(x + barra, y + alto);
    ctx.closePath();
    if (alto > 0) ctx.fill();
    if (i % Math.ceil(n / 10) === 0 || i === n - 1) {
      ctx.fillStyle = "#6B7785";
      ctx.fillText(dd_mm(d.fecha), x + barra / 2, H - margen.b + 34);
    }
  });

  const blob: Blob | null = await new Promise((res) => canvas.toBlob(res, "image/png"));
  return blob ? new Uint8Array(await blob.arrayBuffer()) : null;
}


export async function generarInformeWord(opciones: OpcionesInforme): Promise<ResultadoInforme> {
  const advertencias: string[] = [];
  const ahora = new Date();
  const fechaLarga = ahora.toLocaleDateString("es-CL", { day: "numeric", month: "long", year: "numeric" });
  const hora = ahora.toLocaleTimeString("es-CL", { hour: "2-digit", minute: "2-digit", hour12: false });
  const necesitaDashboard = opciones.ventas;
  const necesitaProductos = opciones.inventario || opciones.anexoCatalogo;
  const necesitaClasif = opciones.clasificacion || opciones.anexoCatalogo;
  const [dash, resumenVentas, productos, alertas, clasif] = await Promise.all([
    necesitaDashboard ? pedir<DashboardData>("/dashboard/") : Promise.resolve(null),
    opciones.ventas ? pedir<ResumenVentas>(`/ventas/resumen?hoy=${hoyLocal()}`) : Promise.resolve(null),
    necesitaProductos ? pedir<ProductoApi[]>("/productos/") : Promise.resolve(null),
    opciones.alertas ? pedir<AlertaApi[]>("/alertas/") : Promise.resolve(null),
    necesitaClasif ? pedir<ClasificacionApi>("/clasificacion/?umbral_a=80&umbral_b=95&dias=90") : Promise.resolve(null),
  ]);

  if (opciones.ventas && !dash) advertencias.push("Ventas");
  if (necesitaProductos && !productos) advertencias.push("Inventario / catálogo");
  if (opciones.alertas && !alertas) advertencias.push("Alertas");
  if (opciones.clasificacion && !clasif) advertencias.push("Clasificación ABC");
  if (!dash && !productos && !alertas && !clasif) {
    throw new Error("No se pudo obtener información del servidor. Verifica que el sistema esté funcionando e inténtalo de nuevo.");
  }

  const cuerpo: (Paragraph | Table)[] = [];
  const indice: string[] = [];

  /* ── Resumen  ── */
  if (dash) {
    const k = dash.kpis;
    indice.push("Resumen ejecutivo");
    cuerpo.push(h1("Resumen ejecutivo"));
    cuerpo.push(
      rico([
        "El catálogo tiene ",
        { n: `${num(k.productos_activos)} productos activos` },
        `. De ellos, `,
        { n: `${num(k.stock_critico)} están en stock crítico` },
        ` (${num(k.sin_stock)} sin stock) y `,
        { n: `${num(k.por_vencer)} están por vencer` },
        ` (${num(k.vencidos)} ya vencidos).`,
      ])
    );
    cuerpo.push(
      rico([
        "En el período informado se vendieron ",
        { n: `${num(k.ventas_mes_unidades)} unidades` },
        " por un total de ",
        { n: clp(k.ventas_mes_total) },
        dash.variacion_7d != null
          ? `. En los últimos 7 días las ventas ${dash.variacion_7d >= 0 ? "subieron" : "bajaron"} un ${Math.abs(dash.variacion_7d).toLocaleString("es-CL")} % respecto de la semana anterior.`
          : ".",
      ])
    );
    cuerpo.push(
      tabla(
        ["Indicador", "Valor"],
        [
          ["Productos activos", num(k.productos_activos)],
          ["Productos en stock crítico", num(k.stock_critico)],
          ["Productos sin stock", num(k.sin_stock)],
          ["Productos por vencer", num(k.por_vencer)],
          ["Productos vencidos", num(k.vencidos)],
          ["Ventas del mes", clp(k.ventas_mes_total)],
          ["Unidades vendidas en el mes", num(k.ventas_mes_unidades)],
          ["Variación últimos 7 días vs. semana anterior", dash.variacion_7d == null ? "—" : `${dash.variacion_7d >= 0 ? "+" : ""}${dash.variacion_7d.toLocaleString("es-CL")} %`],
        ],
        {
          pesos: [3, 1.4],
          alinear: ["izq", "der"],
          negritaColumna: [1],
        }
      )
    );
    cuerpo.push(espacio());
  }

  /* ── Ventas ── */
  if (opciones.ventas) {
    indice.push("Ventas");
    cuerpo.push(h1("Detalle de ventas"));
    if (!dash) {
      cuerpo.push(noDisponible("Ventas"));
    } else {
      if (resumenVentas) {
        cuerpo.push(h2("Resumen reciente"));
        cuerpo.push(
          tabla(
            ["Período", "Ventas", "Transacciones"],
            [
              ["Hoy", clp(resumenVentas.hoy.total), num(resumenVentas.hoy.cantidad)],
              ["Últimos 7 días", clp(resumenVentas.semana_total), num(resumenVentas.semana_cantidad)],
              ["Ticket promedio (últimos 7 días)", clp(resumenVentas.ticket_promedio), "por transacción"],
            ],
            { pesos: [3, 2, 2], alinear: ["izq", "der", "der"], negritaColumna: [1] }
          )
        );
        cuerpo.push(nota(`Total de ventas registradas en el historial: ${num(resumenVentas.total_ventas)}.`));
      }

      cuerpo.push(h2("Ventas diarias · últimos 30 días"));
      const hayVentas = dash.ventas_diarias.some((d) => d.total > 0);
      if (!hayVentas) {
        cuerpo.push(parrafo("No hay ventas registradas en los últimos 30 días."));
      } else {
        const img = await graficoVentasDiarias(dash.ventas_diarias);
        if (img) {
          cuerpo.push(
            new Paragraph({
              alignment: AlignmentType.CENTER,
              spacing: { after: 80 },
              children: [new ImageRun({ type: "png", data: img, transformation: { width: 600, height: 192 } })],
            })
          );
        }
        const conVentas = dash.ventas_diarias.filter((d) => d.total > 0);
        const mejor = conVentas.reduce((a, b) => (b.total > a.total ? b : a));
        const total30 = dash.ventas_diarias.reduce((a, d) => a + d.total, 0);
        cuerpo.push(
          rico([
            "Total del período: ",
            { n: clp(total30) },
            ` · Promedio diario (días con ventas): `,
            { n: clp(total30 / conVentas.length) },
            ` · Mejor día: `,
            { n: `${dd_mm_aaaa(mejor.fecha)} (${clp(mejor.total)})` },
          ])
        );
        cuerpo.push(
          tabla(
            ["Fecha", "Ventas", "Fecha", "Ventas"],
            (() => {
              const mitad = Math.ceil(dash.ventas_diarias.length / 2);
              return Array.from({ length: mitad }, (_, i) => {
                const a = dash.ventas_diarias[i];
                const b = dash.ventas_diarias[i + mitad];
                return [dd_mm_aaaa(a.fecha), clp(a.total), b ? dd_mm_aaaa(b.fecha) : "", b ? clp(b.total) : ""];
              });
            })(),
            { pesos: [1.4, 1.6, 1.4, 1.6], alinear: ["izq", "der", "izq", "der"], size: 17 }
          )
        );
        cuerpo.push(espacio());
      }

      cuerpo.push(h2("Ventas por método de pago"));
      if (dash.metodos_pago.length === 0) {
        cuerpo.push(parrafo("Sin ventas para mostrar."));
      } else {
        cuerpo.push(
          tabla(
            ["Método de pago", "Total vendido", "Participación"],
            dash.metodos_pago.map((m) => [m.metodo, clp(m.total), pct(m.porcentaje)]),
            { pesos: [3, 2, 1.6], alinear: ["izq", "der", "der"] }
          )
        );
        cuerpo.push(espacio());
      }

      cuerpo.push(h2("Top 10 productos más vendidos (por unidades)"));
      if (dash.top_productos.length === 0) {
        cuerpo.push(parrafo("Aún no hay ventas registradas para mostrar un ranking."));
      } else {
        cuerpo.push(
          tabla(
            ["#", "Producto", "Unidades", "Total vendido"],
            dash.top_productos.map((p, i) => [i + 1, p.producto, num(p.unidades), clp(p.total)]),
            { pesos: [0.5, 5, 1.4, 1.8], alinear: ["centro", "izq", "der", "der"] }
          )
        );
        cuerpo.push(nota("Unidades y montos de los últimos 30 días."));
      }
    }
  }

  /* ── Inventario ── */
  if (opciones.inventario) {
    indice.push("Inventario");
    cuerpo.push(h1("Inventario y productos"));
    if (!productos) {
      cuerpo.push(noDisponible("Inventario"));
    } else {
      const items = productos.map((p) => ({
        categoria: p.categoria || "Sin categoría",
        stock: Number(p.stock_actual) || 0,
        costo: Number(p.precio_compra) || 0,
        venta: Number(p.precio_venta) || 0,
      }));
      const enStock = items.filter((p) => p.stock > 0);
      const unidades = enStock.reduce((a, p) => a + p.stock, 0);
      const valorCosto = enStock.reduce((a, p) => a + p.stock * p.costo, 0);
      const valorVenta = enStock.reduce((a, p) => a + p.stock * p.venta, 0);
      const agotados = items.filter((p) => p.stock <= 0).length;

      cuerpo.push(
        tabla(
          ["Indicador", "Valor"],
          [
            ["Productos en el catálogo", num(items.length)],
            ["Productos con stock", num(enStock.length)],
            ["Productos agotados", num(agotados)],
            ["Unidades en stock", num(unidades)],
            ["Valor del inventario a precio de compra", clp(valorCosto)],
            ["Valor del inventario a precio de venta", clp(valorVenta)],
            ["Margen potencial del inventario", clp(valorVenta - valorCosto)],
          ],
          { pesos: [3, 1.6], alinear: ["izq", "der"], negritaColumna: [1] }
        )
      );
      cuerpo.push(nota("Los valores consideran solo los productos con stock positivo."));

      const porCat = new Map<string, { n: number; unidades: number; costo: number; venta: number }>();
      for (const p of items) {
        const c = porCat.get(p.categoria) ?? { n: 0, unidades: 0, costo: 0, venta: 0 };
        c.n += 1;
        if (p.stock > 0) {
          c.unidades += p.stock;
          c.costo += p.stock * p.costo;
          c.venta += p.stock * p.venta;
        }
        porCat.set(p.categoria, c);
      }
      const filasCat = [...porCat.entries()].sort((a, b) => b[1].costo - a[1].costo);
      cuerpo.push(h2("Inventario por categoría"));
      cuerpo.push(
        tabla(
          ["Categoría", "Productos", "Unidades", "Valor a compra", "Valor a venta"],
          filasCat.map(([cat, c]) => [cat, num(c.n), num(c.unidades), clp(c.costo), clp(c.venta)]),
          { pesos: [3, 1.2, 1.3, 1.8, 1.8], alinear: ["izq", "der", "der", "der", "der"] }
        )
      );
      cuerpo.push(espacio());
    }
  }

  /* ── Alertas ── */
  if (opciones.alertas) {
    indice.push("Alertas");
    cuerpo.push(h1("Alertas activas"));
    if (!alertas) {
      cuerpo.push(noDisponible("Alertas"));
    } else {
      const orden = { critica: 0, alta: 1, media: 2 } as const;
      const etiqueta = { critica: "Crítica", alta: "Alta", media: "Media" } as const;
      const colorPrio = { critica: ROJO, alta: ROJO, media: NARANJA } as const;
      const ordenadas = [...alertas].sort((a, b) => orden[a.prioridad] - orden[b.prioridad] || a.producto.localeCompare(b.producto, "es"));
      const stock = ordenadas.filter((a) => a.tipo === "stock_critico");
      const venc = ordenadas.filter((a) => a.tipo === "vencimiento");
      const MAX = 40;

      cuerpo.push(
        rico([
          { n: `${num(alertas.length)} alertas activas`},
          `: ${num(stock.length)} de stock crítico o bajo, ${num(venc.length)} por vencimiento y ${num(alertas.filter((a) => a.prioridad === "critica").length)} de prioridad crítica.`,
        ])
      );

      const bloque = (titulo: string, lista: AlertaApi[], vacio: string) => {
        cuerpo.push(h2(titulo));
        if (lista.length === 0) {
          cuerpo.push(parrafo(vacio));
          return;
        }
        const visibles = lista.slice(0, MAX);
        cuerpo.push(
          tabla(
            ["Producto", "Prioridad", "Detalle"],
            visibles.map((a) => [a.producto, etiqueta[a.prioridad], a.detalle]),
            { pesos: [3.2, 1.2, 3.4], alinear: ["izq", "centro", "izq"], color: (f, c) => (c === 1 ? colorPrio[visibles[f].prioridad] : undefined), negritaColumna: [1] }
          )
        );
        if (lista.length > MAX) cuerpo.push(nota(`Se muestran las ${MAX} más urgentes de ${num(lista.length)}. El listado completo está en la sección Alertas del sistema.`));
        cuerpo.push(espacio());
      };
      bloque("Stock crítico o bajo", stock, "No hay alertas de stock por el momento.");
      bloque("Productos por vencer", venc, "No hay productos por vencer por el momento.");
    }
  }

  /* ── Clasificación ABC ── */
  if (opciones.clasificacion) {
    indice.push("Clasificación ABC");
    cuerpo.push(h1("Clasificación ABC"));
    if (!clasif) {
      cuerpo.push(noDisponible("Clasificación ABC"));
    } else {
      const sinDatos = clasif.total_ingresos === 0;
      const A = clasif.resumen.find((r) => r.clase === "A");
      cuerpo.push(
        parrafo(
          `Clasifica los productos según cuánto aportan a las ventas de los últimos ${clasif.parametros.dias} días: la clase A concentra hasta el ${clasif.parametros.umbral_a} % de las ventas, la B llega hasta el ${clasif.parametros.umbral_b} % y la C es el resto.`
        )
      );
      if (sinDatos) {
        cuerpo.push(parrafo("No hay ventas en el período, por lo que todos los productos quedan en clase C.", { color: NARANJA }));
      } else if (A && A.productos > 0) {
        cuerpo.push(rico(["Los ", { n: `${num(A.productos)} productos de clase A` }, ` (${pct(A.porcentaje_productos)} del catálogo) generan el `, { n: pct(A.porcentaje_ingresos) }, " de las ventas. Se ordenan por dinero vendido, no por unidades. Conviene que nunca falten en el almacén."]));
      }
      const desc = { A: "Más ingresos", B: "Ingresos medios", C: "Pocos ingresos" } as const;
      cuerpo.push(
        tabla(
          ["Clase", "Productos", "% del catálogo", "Ventas", "% de las ventas"],
          clasif.resumen.map((r) => [`${r.clase} · ${desc[r.clase]}`, num(r.productos), pct(r.porcentaje_productos), clp(r.ingresos), pct(r.porcentaje_ingresos)]),
          { pesos: [3, 1.2, 1.5, 1.8, 1.6], alinear: ["izq", "der", "der", "der", "der"] }
        )
      );
      cuerpo.push(espacio());
      if (!sinDatos) {
        const top = clasif.productos.slice(0, 15);
        cuerpo.push(h2("Los 15 productos con más ingresos"));
        cuerpo.push(
          tabla(
            ["#", "Producto", "Unidades", "Ventas", "% acum.", "Clase"],
            top.map((p) => [p.posicion, p.nombre, num(p.unidades), clp(p.ingresos), pct(p.porcentaje_acumulado), p.clase]),
            { pesos: [0.5, 4, 1.2, 1.6, 1.2, 0.8], alinear: ["centro", "izq", "der", "der", "der", "centro"], negritaColumna: [5] }
          )
        );
      }
    }
  }

  /* ── Portada ── */
  const portada: Paragraph[] = [
    new Paragraph({ spacing: { before: 2600 }, children: [] }),
    new Paragraph({
      spacing: { after: 120 },
      children: [new TextRun({ text: "OFERTA DE LOS ÁLAMOS", bold: true, color: AZUL, size: 28, characterSpacing: 60 })],
    }),
    new Paragraph({
      spacing: { after: 240 },
      border: { bottom: { style: BorderStyle.SINGLE, size: 18, color: "3C91E6", space: 12 } },
      children: [new TextRun({ text: "Informe de ventas e inventario", bold: true, size: 64, color: "16314F" })],
    }),
    new Paragraph({ spacing: { before: 120, after: 80 }, children: [new TextRun({ text: "Almacén Oferta de los Álamos · Talagante", size: 26, color: GRIS })] }),
    new Paragraph({ spacing: { after: 600 }, children: [new TextRun({ text: `Generado el ${fechaLarga}, ${hora} h`, size: 24, color: GRIS })] }),
  ];
  if (indice.length > 0) {
    portada.push(new Paragraph({ spacing: { after: 80 }, children: [new TextRun({ text: "Contenido", bold: true, color: AZUL, size: 24 })] }));
    for (const t of indice) portada.push(new Paragraph({ bullet: { level: 0 }, spacing: { after: 40 }, children: [new TextRun({ text: t, size: 22 })] }));
    if (opciones.anexoCatalogo) portada.push(new Paragraph({ bullet: { level: 0 }, spacing: { after: 40 }, children: [new TextRun({ text: "Anexo: catálogo completo de productos", size: 22 })] }));
  }
  portada.push(
    new Paragraph({
      spacing: { before: 700 },
      children: [new TextRun({ text: "Informe generado automáticamente por el sistema de gestión de stock con los datos vigentes al momento de la descarga.", italics: true, color: GRIS, size: 18 })],
    })
  );

  /* ── catálogo completo ── */
  const anexo: (Paragraph | Table)[] = [];
  if (opciones.anexoCatalogo) {
    anexo.push(h1("Anexo · Catálogo completo de productos"));
    if (!productos) {
      anexo.push(noDisponible("Catálogo"));
    } else {
      const clases = new Map<number, Clase>();
      clasif?.productos.forEach((p) => clases.set(p.producto_id, p.clase));
      const ordenados = [...productos].sort((a, b) => a.nombre.localeCompare(b.nombre, "es"));
      anexo.push(nota(`${num(ordenados.length)} productos, ordenados alfabéticamente.${clasif ? " La columna ABC corresponde a los últimos 90 días." : ""}`));
      anexo.push(
        tabla(
          ["Producto", "Categoría", "Proveedor", "Stock", "P. compra", "P. venta", "Vence", "ABC"],
          ordenados.map((p) => [
            p.nombre,
            p.categoria || "—",
            p.proveedor?.nombre || "—",
            num(Number(p.stock_actual) || 0),
            clp(Number(p.precio_compra) || 0),
            clp(Number(p.precio_venta) || 0),
            p.fecha_caducidad ? dd_mm_aaaa(p.fecha_caducidad) : "—",
            clases.get(p.id) ?? "—",
          ]),
          {
            total: ANCHO_HORIZONTAL,
            pesos: [4.2, 2, 2.2, 0.9, 1.3, 1.3, 1.4, 0.7],
            alinear: ["izq", "izq", "izq", "der", "der", "der", "centro", "centro"],
            size: 16,
            color: (f, c) => (c === 3 && (Number(ordenados[f].stock_actual) || 0) <= 0 ? ROJO : undefined),
          }
        )
      );
    }
  }

  const encabezado = () =>
    new Header({
      children: [
        new Paragraph({
          alignment: AlignmentType.RIGHT,
          border: { bottom: { style: BorderStyle.SINGLE, size: 4, color: BORDE, space: 4 } },
          children: [new TextRun({ text: "Oferta de los Álamos · Informe de ventas e inventario", color: GRIS, size: 18 })],
        }),
      ],
    });
  const pie = () =>
    new Footer({
      children: [
        new Paragraph({
          style: "PieDoc",
          alignment: AlignmentType.CENTER,
          children: [
            new TextRun(`Generado el ${fechaLarga} · Página `),
            new TextRun({ children: [PageNumber.CURRENT] }),
            new TextRun(" de "),
            new TextRun({ children: [PageNumber.TOTAL_PAGES] }),
          ],
        }),
      ],
    });
  const margen = { top: 1247, bottom: 1134, left: 1134, right: 1134, header: 567, footer: 567 };
  const paginaVertical = { size: { width: 11906, height: 16838 }, margin: margen };

  const secciones = [
    { properties: { page: paginaVertical }, children: portada },
  ];
  if (cuerpo.length > 0) {
    secciones.push({ properties: { page: paginaVertical }, children: cuerpo as Paragraph[], headers: { default: encabezado() }, footers: { default: pie() } } as never);
  }
  if (anexo.length > 0) {
    secciones.push({
      properties: { page: { size: { width: 11906, height: 16838, orientation: PageOrientation.LANDSCAPE }, margin: margen } },
      children: anexo as Paragraph[],
      headers: { default: encabezado() },
      footers: { default: pie() },
    } as never);
  }

  const doc = new Document({
    creator: "Oferta de los Álamos",
    title: "Informe de ventas e inventario",
    description: "Resumen de ventas y productos generado por el sistema de gestión de stock",
    styles: {
      default: { document: { run: { font: "Calibri", size: 22, color: "222B36" } } },
      paragraphStyles: [
        { id: "PieDoc", name: "Pie del informe", basedOn: "Normal", run: { size: 18, color: GRIS } },
        {
          id: "Heading1",
          name: "Heading 1",
          basedOn: "Normal",
          next: "Normal",
          quickFormat: true,
          run: { size: 34, bold: true, color: AZUL },
          paragraph: { spacing: { before: 360, after: 160 }, outlineLevel: 0 },
        },
        {
          id: "Heading2",
          name: "Heading 2",
          basedOn: "Normal",
          next: "Normal",
          quickFormat: true,
          run: { size: 26, bold: true, color: "16314F" },
          paragraph: { spacing: { before: 240, after: 100 }, outlineLevel: 1 },
        },
      ],
    },
    sections: secciones,
  });

  const blob = await Packer.toBlob(doc);
  const nombreArchivo = `Informe_Oferta_de_los_Alamos_${hoyLocal()}.docx`;
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = nombreArchivo;
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 10_000);

  return { nombreArchivo, advertencias };
}