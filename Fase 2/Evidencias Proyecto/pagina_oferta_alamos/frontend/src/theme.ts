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
  html.classList.toggle("dark", tema === "oscuro");
  try {
    localStorage.setItem(CLAVE, tema);
  } catch {
    
  }
  window.dispatchEvent(new CustomEvent("tema:cambio", { detail: tema }));
}

export function iniciarTema(): void {
  aplicarTema(temaGuardado());
}
