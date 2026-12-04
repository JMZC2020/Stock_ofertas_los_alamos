export type Tema = "claro" | "oscuro";
const CLAVE = "tema";

export function temaGuardado(): Tema {
  try {
    return localStorage.getItem(CLAVE) === "oscuro" ? "oscuro" : "claro"; 
  } catch {
    return "claro";
  }
}

export function aplicarTema(tema: Tema, _animar = false): void {
  const html = document.documentElement;
  
  html.classList.add("sin-transiciones");
  html.classList.toggle("dark", tema === "oscuro");
  requestAnimationFrame(() => requestAnimationFrame(() => html.classList.remove("sin-transiciones")));
  try {
    localStorage.setItem(CLAVE, tema);
  } catch {
    /* sin acceso a localStorage: el modo solo dura mientras la página está abierta */
  }
  window.dispatchEvent(new CustomEvent("tema:cambio", { detail: tema }));
}

export function iniciarTema(): void {
  aplicarTema(temaGuardado());
}