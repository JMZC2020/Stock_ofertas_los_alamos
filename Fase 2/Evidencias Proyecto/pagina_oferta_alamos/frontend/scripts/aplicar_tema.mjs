import fs from "node:fs";
import path from "node:path";

const SRC = path.resolve("src");
if (!fs.existsSync(SRC)) { console.error("Ejecuta este script dentro de la carpeta frontend (donde está src)."); process.exit(1); }


const RESPALDO = path.resolve("..", "frontend_src_respaldo_antes_del_tema");
if (!fs.existsSync(RESPALDO)) { fs.cpSync(SRC, RESPALDO, { recursive: true }); console.log("Respaldo creado en:", RESPALDO); }

const MAPA = {
  
  "7ff1d2": "accent", "5ee3be": "accent-hover", "12a582": "accent", "0e8f72": "accent",
  "0b6b55": "accent-text", "0b5a47": "accent-dark",
  
  "0f2b26": "text", "3e5f57": "text-2", "5f7f77": "text-3",
  "d3ebe4": "border", "f1faf7": "surface-2", "f4fbf8": "surface-2", "f1f3f2": "surface-2",
  "e4f5f0": "surface-3", "eaf8f3": "surface-3",
  
  "c0392b": "danger", "d32f2f": "danger", "c62828": "danger", "e53935": "danger",
  "fde8e6": "danger-bg", "f5c6c2": "danger-border", "e74c3c": "danger-solid",
  "e67e22": "warn", "fdf3e3": "warn-bg", "1a7a4a": "ok", "e8f8ef": "ok-bg",
};


Object.assign(MAPA, {
  "3554a5": "accent", "4a6bbf": "accent-hover", "dde2ef": "border", "8891b0": "text-3", "4a5580": "text-2",
  "f5f7fc": "surface-2", "f0f4fc": "surface-2", "eef1f8": "surface-3", "a8bde8": "accent-text", "27ae60": "ok",
  "0d1530": "text", "1e2d5a": "accent", "152045": "accent-dark",
});

const MAPA_USO = {
  "bg:0d1530": "accent-dark", "bg:1e2d5a": "accent", "text:1e2d5a": "accent-text", "border:1e2d5a": "accent",
  "bg:152045": "accent-dark", "border:152045": "accent-dark", "text:3554a5": "accent-text",
};

for (const h of ["c0392b", "d32f2f", "c62828", "e53935", "e74c3c"]) for (const u of ["bg", "from", "via", "to"]) MAPA_USO[`${u}:${h}`] = "danger-solid";
for (const u of ["bg", "from", "via", "to"]) { MAPA_USO[`${u}:e67e22`] = "warn-solid"; MAPA_USO[`${u}:1a7a4a`] = "ok-solid"; MAPA_USO[`${u}:27ae60`] = "ok-solid"; }


function nombreParaVerde(hex, uso) {
  const r = parseInt(hex.slice(0, 2), 16) / 255, g = parseInt(hex.slice(2, 4), 16) / 255, b = parseInt(hex.slice(4, 6), 16) / 255;
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2, d = mx - mn;
  if (d < 0.06) return null; // gris
  const sat = d / (1 - Math.abs(2 * l - 1));
  let h = 0;
  if (mx === g) h = 60 * ((b - r) / d + 2); else if (mx === r) h = 60 * (((g - b) / d) % 6); else h = 60 * ((r - g) / d + 4);
  if (h < 0) h += 360;
  if (h < 135 || h > 195 || sat < 0.15) return null; // no es verde/turquesa
  if (uso === "text") return l < 0.3 ? "text-2" : l < 0.7 ? "accent-text" : "text-3";
  if (uso === "bg" || uso === "from" || uso === "via" || uso === "to") return l > 0.88 ? "surface-3" : l > 0.7 ? "accent-soft" : l > 0.4 ? "accent" : "accent-dark";
  if (uso === "border" || uso === "divide" || uso === "ring" || uso === "outline") return l > 0.7 ? "border" : "accent";
  return l > 0.7 ? "accent-soft" : l > 0.4 ? "accent" : "accent-dark";
}
const UTIL_COLOR = "bg|text|border|border-[trblxy]|ring|ring-offset|divide|outline|from|via|to|fill|stroke|shadow|decoration|accent|caret|placeholder";

const reHexClase = new RegExp(`\\b(${UTIL_COLOR})-\\[#([0-9a-fA-F]{6})\\]`, "g");
const reBgBlanco = /\bbg-white\b(?!-)/g;
const reHexTexto = /(["'`])#([0-9a-fA-F]{6})\1/g;          
const reLiteral = /"[^"\n]*"|'[^'\n]*'|`[^`]*`/g;

const informe = { layout: 0, solidos: 0, verdes: [], archivos: 0, clase: 0, blanco: 0, enLinea: [], sinMapa: new Map(), alfa: [], sobreAcento: 0, interruptor: "no aplicado" };

function procesar(codigo, archivo) {
  let c = codigo;

  c = c.replace(reHexClase, (m, util, hex) => {
    const uso = util.split("-")[0];
    let v = MAPA_USO[`${uso}:${hex.toLowerCase()}`] || MAPA[hex.toLowerCase()];
    if (!v && (v = nombreParaVerde(hex, uso))) informe.verdes.push(`${path.relative(SRC, archivo)}  ${util}-[#${hex}] -> --${v}`);
    if (!v) { const k = `#${hex.toUpperCase()}`; informe.sinMapa.set(k, (informe.sinMapa.get(k) || new Set()).add(path.relative(SRC, archivo))); return m; }
    informe.clase++;
    return `${util}-(color:--${v})`;
  });


  c = c.replace(/\b(bg|from|via|to)-\(color:--(danger|warn|ok)\)/g, (m, u, n) => { informe.solidos++; return `${u}-(color:--${n}-solid)`; });

  c = c.replace(reBgBlanco, () => { informe.blanco++; return "bg-(color:--surface)"; });


  c = c.replace(reLiteral, (lit) => {
    if (/\bbg-\(color:--(accent|accent-hover|danger-solid|warn-solid|ok-solid)\)(?!\/)/.test(lit) && /\btext-\(color:--text\)/.test(lit)) {
      informe.sobreAcento++;
      return lit.replace(/\btext-\(color:--text\)/g, "text-(color:--on-accent)");
    }
    return lit;
  });


  const lineas = c.split("\n");
  c = lineas.map((ln, i) => ln.replace(reHexTexto, (m, q, hex) => {
    const v = MAPA[hex.toLowerCase()] || nombreParaVerde(hex, "");
    if (!v) { const k = `#${hex.toUpperCase()}`; informe.sinMapa.set(k, (informe.sinMapa.get(k) || new Set()).add(path.relative(SRC, archivo))); return m; }
    informe.enLinea.push(`${path.relative(SRC, archivo)}:${i + 1}  ${m} -> var(--${v})`);
    return `${q}var(--${v})${q}`;
  })).join("\n");


  lineas.forEach((ln, i) => {
    const m = ln.match(/#[0-9a-fA-F]{8}\b|\[[^\]]*#[0-9a-fA-F]{6}[^\]]*[a-z0-9_]\]/);
    if (m && !/^\s*(\/\/|\*)/.test(ln)) informe.alfa.push(`${path.relative(SRC, archivo)}:${i + 1}  ${m[0].slice(0, 70)}`);
  });
  return c;
}

function recorrer(dir) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) { recorrer(p); continue; }
    if (!/\.(tsx|ts)$/.test(e.name) || /^(theme|auth|vite-env)/.test(e.name) || e.name === "ThemeToggle.tsx") continue;
    const original = fs.readFileSync(p, "utf8");
    const nuevo = procesar(original, p);
    informe.archivos++;
    if (nuevo !== original) fs.writeFileSync(p, nuevo);
  }
}
recorrer(SRC);


const layoutArchivo = path.join(SRC, "pages", "DashboardLayout.tsx");
if (fs.existsSync(layoutArchivo)) {
  let l = fs.readFileSync(layoutArchivo, "utf8");
  let cambios = 0;
  
  l = l.replace(/<(aside|header)\b[\s\S]{0,700}?>/g, (tag) => tag
    .replace(/\bbg-\(color:--(accent|accent-hover|accent-dark)\)(?!\/)/g, () => { cambios++; return "bg-(color:--sidebar)"; })
    .replace(/\btext-\(color:--on-accent\)/g, "text-(color:--text)"));

  l = l.replace(reLiteral, (lit) => (/\bh-screen\b/.test(lit) && /\bbg-\(color:--(surface-2|surface-3|surface)\)/.test(lit)
    ? lit.replace(/\bbg-\(color:--(surface-2|surface-3|surface)\)/, () => { cambios++; return "bg-(color:--bg)"; })
    : lit));

  l = l.replace(reLiteral, (lit) => {
    if (/\bbg-\(color:--(danger|warn|ok|accent)(-solid)?\)(?!\/)/.test(lit) && /\btext-white\b/.test(lit)) return lit;
    return lit
      .replace(/\bhover:bg-white\/\d+/g, () => { cambios++; return "hover:bg-(color:--surface-3)"; })
      .replace(/\bborder-white\/\d+/g, () => { cambios++; return "border-(color:--border)"; })
      .replace(/\bhover:text-white\b/g, () => { cambios++; return "hover:text-(color:--text)"; })
      .replace(/(?<![:\w-])text-white\b(?!\/)/g, () => { cambios++; return "text-(color:--text)"; });
  });
 
  l = l.replace(reLiteral, (lit) => (/\bbg-\(color:--accent(-hover)?\)\/\d+/.test(lit)
    ? lit.replace(/\bbg-\(color:--accent(-hover)?\)\/\d+/g, "bg-(color:--accent-soft)").replace(/\btext-\(color:--on-accent\)/g, "text-(color:--accent-text)")
    : lit));
  if (cambios) { fs.writeFileSync(layoutArchivo, l); informe.layout = cambios; }
}


const layout = path.join(SRC, "pages", "DashboardLayout.tsx");
if (fs.existsSync(layout)) {
  let l = fs.readFileSync(layout, "utf8");
  if (l.includes("<ThemeToggle")) informe.interruptor = "ya estaba";
  else if (/<NotificationBell\b/.test(l)) {
    l = l.replace(/(\s*)<NotificationBell\b/, "$1<ThemeToggle />$1<NotificationBell");
    const imports = [...l.matchAll(/^import .*;?$/gm)];
    const ultimo = imports[imports.length - 1];
    l = l.slice(0, ultimo.index + ultimo[0].length) + '\nimport ThemeToggle from "../components/ThemeToggle";' + l.slice(ultimo.index + ultimo[0].length);
    fs.writeFileSync(layout, l);
    informe.interruptor = "agregado antes de la campana";
  } else informe.interruptor = "NO se encontró <NotificationBell /> en DashboardLayout.tsx: agrega <ThemeToggle /> a mano (ver instrucciones)";
} else informe.interruptor = "no existe src/pages/DashboardLayout.tsx";


console.log(`\nArchivos revisados: ${informe.archivos}`);
console.log(`Colores convertidos en clases: ${informe.clase}   |   bg-white convertidos: ${informe.blanco}`);
console.log(`Botones azules con letra blanca ajustados: ${informe.sobreAcento}`);
console.log(`Rojo/naranja/verde de fondo ajustados a versión sólida: ${informe.solidos}   |   Menú lateral y encabezado ajustados: ${informe.layout}`);
if (informe.verdes.length) { console.log(`\nRestos de verde detectados y convertidos al azul (${informe.verdes.length}):`); informe.verdes.slice(0, 40).forEach((x) => console.log("  " + x)); }
console.log(`Interruptor luna/sol: ${informe.interruptor}`);
if (informe.enLinea.length) { console.log(`\nColores en línea convertidos (${informe.enLinea.length}) — revisa que se vean bien:`); informe.enLinea.slice(0, 40).forEach((x) => console.log("  " + x)); }
if (informe.sinMapa.size) { console.log("\nColores que NO se convirtieron (no estaban en la tabla):"); for (const [k, v] of informe.sinMapa) console.log(`  ${k}  en: ${[...v].join(", ")}`); }
if (informe.alfa.length) { console.log("\nLíneas con colores con transparencia/sombras para revisar a mano:"); informe.alfa.slice(0, 40).forEach((x) => console.log("  " + x)); }
console.log("\nListo.");
