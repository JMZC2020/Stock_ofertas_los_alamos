"""Stock Oferta de los Álamos — versión portable.

Al abrir el programa:
  1. Usa (o crea) la base de datos SQLite en la carpeta  datos/  junto al programa.
  2. Actualiza el esquema si la versión nueva trae columnas nuevas.
  3. Levanta el sistema SOLO en este computador (127.0.0.1), sin internet ni Docker.
  4. Muestra una ventanita al instante ("Iniciando...") y, cuando el sistema está listo, abre el navegador.

Opciones:  --sin-ventana  (sin ventanita, útil para pruebas)   --no-abrir  (no abre el navegador)
Variables: STOCK_DATOS (carpeta de datos), STOCK_PUERTO (puerto inicial, por defecto 8765)
"""
import logging
import mimetypes
import os
import secrets
import socket
import sys
import threading
import time
import traceback
import urllib.request
import warnings
import webbrowser
from pathlib import Path



TIPOS = {
    ".js": "text/javascript", ".mjs": "text/javascript", ".css": "text/css",
    ".html": "text/html", ".json": "application/json", ".svg": "image/svg+xml",
    ".png": "image/png", ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".ico": "image/x-icon",
    ".woff": "font/woff", ".woff2": "font/woff2", ".ttf": "font/ttf", ".map": "application/json",
    ".webmanifest": "application/manifest+json", ".txt": "text/plain",
}
for _ext, _tipo in TIPOS.items():
    mimetypes.add_type(_tipo, _ext)

T0 = time.time()  
NOMBRE = "Stock Oferta de los Álamos"
PUERTO_INICIAL = int(os.environ.get("STOCK_PUERTO", "8765"))


def carpeta_programa() -> Path:
    """Carpeta donde está el .exe (o este archivo, si se ejecuta con Python)."""
    if getattr(sys, "frozen", False):
        return Path(sys.executable).resolve().parent
    return Path(__file__).resolve().parent


def carpeta_recursos() -> Path:
    """Carpeta con los archivos empaquetados (la página web ya compilada)."""
    return Path(getattr(sys, "_MEIPASS", Path(__file__).resolve().parent))


def preparar_entorno(puerto: int, datos: Path) -> None:
    """Configura las variables ANTES de importar la aplicación."""
    datos.mkdir(parents=True, exist_ok=True)
    os.chdir(carpeta_programa())  

    os.environ.setdefault("DATABASE_URL", f"sqlite:///{(datos / 'stock.db').as_posix()}")
    os.environ["FRONTEND_ORIGIN"] = f"http://localhost:{puerto}"

    
    clave = datos / "secret.key"
    if not clave.exists():
        clave.write_text(secrets.token_urlsafe(48), encoding="utf-8")
    os.environ.setdefault("SECRET_KEY", clave.read_text(encoding="utf-8").strip())


def configurar_registro(datos: Path) -> None:
    """Sin consola, los mensajes se guardan en datos/registro.txt."""
    archivo = datos / "registro.txt"
    if archivo.exists() and archivo.stat().st_size > 1_000_000:
        archivo.write_text("", encoding="utf-8")
    flujo = open(archivo, "a", encoding="utf-8", buffering=1)
    if sys.stdout is None:
        sys.stdout = flujo
    if sys.stderr is None:
        sys.stderr = flujo
    logging.basicConfig(
        filename=str(archivo), level=logging.INFO, encoding="utf-8",
        format="%(asctime)s %(levelname)s %(name)s: %(message)s",
    )
    warnings.filterwarnings("ignore")  


def puerto_libre(inicio: int) -> int:
    for p in range(inicio, inicio + 20):
        with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as s:
            if s.connect_ex(("127.0.0.1", p)) != 0:
                return p
    raise RuntimeError("No hay un puerto libre para iniciar el sistema.")


def ya_esta_corriendo(inicio: int):
    """Si el programa ya está abierto devuelve su puerto, para no abrirlo dos veces."""
    for p in range(inicio, inicio + 20):
        try:
            with urllib.request.urlopen(f"http://127.0.0.1:{p}/api/health", timeout=1) as r:
                if b'"ok"' in r.read() and r.headers.get("X-Stock-Oferta") == "portable":
                    return p
        except Exception:
            continue
    return None


def crear_aplicacion():
    """Une la API (en /api) con la página web ya compilada (en /)."""
    from fastapi import FastAPI, Request
    from fastapi.responses import FileResponse, JSONResponse
    from app.core.database import Base, engine
    from app.core.migraciones import reparar_esquema
    from app.main import app as api  

    agregado = reparar_esquema(engine, Base)
    if agregado:
        logging.info("Columnas agregadas a la base de datos: %s", ", ".join(agregado))

    web = carpeta_recursos() / "web"
    if not (web / "index.html").exists():
        raise RuntimeError(f"No se encontró la página web empaquetada en {web}")

    app = FastAPI(docs_url=None, redoc_url=None, openapi_url=None)

    @app.middleware("http")
    async def marca(request: Request, call_next):
        resp = await call_next(request)
        resp.headers["X-Stock-Oferta"] = "portable"
        return resp

    app.mount("/api", api)

    @app.get("/{ruta:path}", include_in_schema=False)
    def pagina(ruta: str):
        if ruta.startswith("api/"):
            return JSONResponse({"detail": "No encontrado"}, status_code=404)
        candidato = (web / ruta).resolve()
        if ruta and candidato.is_file() and web.resolve() in candidato.parents:
            return FileResponse(candidato, media_type=TIPOS.get(candidato.suffix.lower()))
        return FileResponse(web / "index.html")  

    return app


def crear_servidor(app, puerto: int):
    import uvicorn

    config = uvicorn.Config(
        app, host="127.0.0.1", port=puerto, log_config=None, log_level="warning",
        loop="asyncio", http="h11", ws="none", lifespan="on",
    )
    return uvicorn.Server(config)


def esperar_listo(puerto: int, segundos: int = 90) -> bool:
    limite = time.time() + segundos
    while time.time() < limite:
        try:
            with urllib.request.urlopen(f"http://127.0.0.1:{puerto}/api/health", timeout=1) as r:
                if r.status == 200:
                    return True
        except Exception:
            time.sleep(0.15)
    return False



AZUL, AZUL_OSCURO, TINTA, FONDO, GRIS = "#3c91e6", "#2f7fe0", "#16314F", "#F4F7FB", "#5B6B7F"


def ejecutar_con_ventana(puerto: int, args: set, icono: "Path | None") -> "int | None":
    """Muestra la ventanita DE INMEDIATO ("Iniciando...") y carga el sistema por detrás.

    Antes no se veía nada hasta que todo estaba cargado, y parecía que el programa no respondía.
    Devuelve el código de salida, o None si no hay entorno gráfico (se usa el modo consola).
    """
    try:
        import tkinter as tk
        from tkinter import messagebox, ttk

        raiz = tk.Tk()
    except Exception:
        return None

    url = f"http://localhost:{puerto}"
    estado = {"servidor": None, "hilo": None, "listo": False, "error": None}

    raiz.title(NOMBRE)
    raiz.configure(bg=FONDO)
    raiz.resizable(False, False)
    if icono and icono.exists() and sys.platform == "win32":
        try:
            raiz.iconbitmap(str(icono))
        except Exception:
            pass

    tk.Label(raiz, text=NOMBRE, bg=FONDO, fg=TINTA, font=("Segoe UI", 13, "bold")).pack(padx=28, pady=(20, 2))
    lbl_estado = tk.Label(raiz, text="Iniciando el sistema…", bg=FONDO, fg=GRIS, font=("Segoe UI", 10))
    lbl_estado.pack()
    barra = ttk.Progressbar(raiz, mode="indeterminate", length=220)
    barra.pack(pady=(8, 6))
    barra.start(12)
    lbl_url = tk.Label(raiz, text="Esto puede tardar unos segundos la primera vez.", bg=FONDO, fg=GRIS, font=("Segoe UI", 9))
    lbl_url.pack(pady=(0, 12))

    btn_abrir = tk.Button(raiz, text="Abrir en el navegador", command=lambda: webbrowser.open(url), bg=AZUL, fg="white",
                          activebackground=AZUL_OSCURO, activeforeground="white", disabledforeground="#DCE8F7",
                          relief="flat", font=("Segoe UI", 10, "bold"), padx=14, pady=7, state="disabled")
    btn_abrir.pack(padx=28, fill="x")

    def cerrar():
        if estado["listo"] and not messagebox.askyesno(NOMBRE, "¿Cerrar el programa?\nTendrás que abrirlo de nuevo para volver a usarlo."):
            return
        if estado["servidor"] is not None:
            estado["servidor"].should_exit = True
        raiz.after(200, raiz.destroy)

    tk.Button(raiz, text="Cerrar programa", command=cerrar, bg="white", fg=GRIS, relief="solid", bd=1,
              font=("Segoe UI", 10), padx=14, pady=6).pack(padx=28, pady=(8, 20), fill="x")
    raiz.protocol("WM_DELETE_WINDOW", cerrar)

   
    raiz.update_idletasks()
    x = (raiz.winfo_screenwidth() - raiz.winfo_width()) // 2
    y = (raiz.winfo_screenheight() - raiz.winfo_height()) // 3
    raiz.geometry(f"+{max(x, 0)}+{max(y, 0)}")

    def arrancar():
        try:
            servidor = crear_servidor(crear_aplicacion(), puerto)
            estado["servidor"] = servidor
            hilo = threading.Thread(target=servidor.run, daemon=True)
            estado["hilo"] = hilo
            hilo.start()
            if not esperar_listo(puerto):
                raise RuntimeError("El sistema no alcanzó a iniciar. Revisa datos/registro.txt")
            estado["listo"] = True
        except Exception:
            estado["error"] = traceback.format_exc()
            logging.error(estado["error"])

    def revisar():
        if estado["error"]:
            barra.stop()
            messagebox.showerror(NOMBRE, "No se pudo iniciar el sistema.\n\nRevisa el archivo datos/registro.txt\n\n" + estado["error"][-600:])
            raiz.destroy()
            return
        if estado["listo"]:
            barra.stop()
            barra.pack_forget()
            lbl_estado.config(text="El sistema está en funcionamiento", fg=TINTA)
            lbl_url.config(text=url, fg=AZUL_OSCURO, font=("Consolas", 10))
            btn_abrir.config(state="normal")
            logging.info("Sistema listo en %s (%.1f s desde que se abrió el programa)", url, time.time() - T0)
            print(f"{NOMBRE} listo en {url}", flush=True)
            if "--no-abrir" not in args:
                webbrowser.open(url)
            return
        raiz.after(120, revisar)

    threading.Thread(target=arrancar, daemon=True).start()
    raiz.after(120, revisar)
    raiz.mainloop()

    if estado["servidor"] is not None:
        estado["servidor"].should_exit = True
        if estado["hilo"] is not None:
            estado["hilo"].join(5)
    return 1 if estado["error"] else 0


def main() -> int:
    args = set(sys.argv[1:])
    datos = Path(os.environ.get("STOCK_DATOS", carpeta_programa() / "datos"))
    datos.mkdir(parents=True, exist_ok=True)
    configurar_registro(datos)

    try:
        existente = ya_esta_corriendo(PUERTO_INICIAL)
        if existente: 
            if "--no-abrir" not in args:
                webbrowser.open(f"http://localhost:{existente}")
            return 0

        puerto = puerto_libre(PUERTO_INICIAL)
        preparar_entorno(puerto, datos)
        icono = carpeta_recursos() / "icono.ico"

        if "--sin-ventana" not in args:
            codigo = ejecutar_con_ventana(puerto, args, icono)
            if codigo is not None:
                return codigo

       
        servidor = crear_servidor(crear_aplicacion(), puerto)
        hilo = threading.Thread(target=servidor.run, daemon=True)
        hilo.start()
        if not esperar_listo(puerto):
            raise RuntimeError("El sistema no alcanzó a iniciar. Revisa datos/registro.txt")
        url = f"http://localhost:{puerto}"
        logging.info("Sistema listo en %s", url)
        print(f"{NOMBRE} listo en {url}", flush=True)
        if "--no-abrir" not in args:
            webbrowser.open(url)
        while hilo.is_alive():
            hilo.join(1)
        servidor.should_exit = True
        hilo.join(5)
        return 0
    except Exception:
        detalle = traceback.format_exc()
        logging.error(detalle)
        try:
            import tkinter as tk
            from tkinter import messagebox

            r = tk.Tk()
            r.withdraw()
            messagebox.showerror(NOMBRE, "No se pudo iniciar el sistema.\n\nRevisa el archivo datos/registro.txt\n\n" + detalle[-600:])
        except Exception:
            print(detalle, file=sys.stderr)
        return 1


if __name__ == "__main__":
    sys.exit(main())