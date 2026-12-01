"""Stock Oferta de los Álamos — versión portable.

Al abrir el programa:
  1. Usa (o crea) la base de datos SQLite en la carpeta  datos/  junto al programa.
  2. Actualiza el esquema si la versión nueva trae columnas nuevas.
  3. Levanta el sistema SOLO en este computador (127.0.0.1), sin internet ni Docker.
  4. Abre el navegador y muestra una ventanita para cerrar el programa.

Opciones:  --sin-ventana  (sin ventanita, útil para pruebas)   --no-abrir  (no abre el navegador)
Variables: STOCK_DATOS (carpeta de datos), STOCK_PUERTO (puerto inicial, por defecto 8765)
"""
import logging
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
    os.chdir(carpeta_programa())  # así un archivo .env junto al programa (correo, etc.) sigue funcionando

    os.environ.setdefault("DATABASE_URL", f"sqlite:///{(datos / 'stock.db').as_posix()}")
    os.environ["FRONTEND_ORIGIN"] = f"http://localhost:{puerto}"

    # Clave de firma de las sesiones: se genera una vez, es única de cada instalación y se conserva.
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
    warnings.filterwarnings("ignore")  # avisos de SQLAlchemy sobre Numeric en SQLite: no son errores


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
    from app.main import app as api  # crea las tablas que falten

    agregado = reparar_esquema(engine, Base)
    if agregado:
        logging.info("Columnas agregadas a la base de datos: %s", ", ".join(agregado))

    # En algunos Windows el registro declara .js como "text/plain" y el navegador se niega a ejecutarlo
    # (pantalla en blanco). Se fijan los tipos correctos para no depender del computador.
    import mimetypes
    for ext, tipo in {".js": "text/javascript", ".mjs": "text/javascript", ".css": "text/css",
                      ".svg": "image/svg+xml", ".json": "application/json", ".woff2": "font/woff2",
                      ".woff": "font/woff", ".ico": "image/x-icon", ".png": "image/png",
                      ".webp": "image/webp", ".map": "application/json"}.items():
        mimetypes.add_type(tipo, ext)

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
            return FileResponse(candidato)
        return FileResponse(web / "index.html")  # la app React maneja las rutas

    return app


def crear_servidor(app, puerto: int):
    import uvicorn

    config = uvicorn.Config(
        app, host="127.0.0.1", port=puerto, log_config=None, log_level="warning",
        loop="asyncio", http="h11", ws="none", lifespan="on",
    )
    return uvicorn.Server(config)


def esperar_listo(puerto: int, segundos: int = 40) -> bool:
    limite = time.time() + segundos
    while time.time() < limite:
        try:
            with urllib.request.urlopen(f"http://127.0.0.1:{puerto}/api/health", timeout=1) as r:
                if r.status == 200:
                    return True
        except Exception:
            time.sleep(0.4)
    return False


def mostrar_ventana(url: str, servidor, icono: Path | None) -> bool:
    """Ventanita con 'Abrir' y 'Cerrar programa'. Devuelve False si no hay entorno gráfico."""
    try:
        import tkinter as tk
        from tkinter import messagebox

        raiz = tk.Tk()
    except Exception:
        return False

    MENTA, TINTA, FONDO = "#7FF1D2", "#0F2B26", "#F1FAF7"
    raiz.title(NOMBRE)
    raiz.configure(bg=FONDO)
    raiz.resizable(False, False)
    if icono and icono.exists() and sys.platform == "win32":
        try:
            raiz.iconbitmap(str(icono))
        except Exception:
            pass

    tk.Label(raiz, text=NOMBRE, bg=FONDO, fg=TINTA, font=("Segoe UI", 13, "bold")).pack(padx=28, pady=(20, 2))
    tk.Label(raiz, text="El sistema está en funcionamiento", bg=FONDO, fg="#3E5F57", font=("Segoe UI", 10)).pack()
    tk.Label(raiz, text=url, bg=FONDO, fg="#0B6B55", font=("Consolas", 10)).pack(pady=(6, 14))
    tk.Button(raiz, text="Abrir en el navegador", command=lambda: webbrowser.open(url), bg=MENTA, fg=TINTA,
              activebackground="#5EE3BE", relief="flat", font=("Segoe UI", 10, "bold"), padx=14, pady=7).pack(padx=28, fill="x")

    def cerrar():
        if messagebox.askyesno(NOMBRE, "¿Cerrar el programa?\nTendrás que abrirlo de nuevo para volver a usarlo."):
            servidor.should_exit = True
            raiz.after(300, raiz.destroy)

    tk.Button(raiz, text="Cerrar programa", command=cerrar, bg="white", fg="#3E5F57", relief="solid", bd=1,
              font=("Segoe UI", 10), padx=14, pady=6).pack(padx=28, pady=(8, 20), fill="x")
    tk.Label(raiz, text="Los datos se guardan en la carpeta «datos».", bg=FONDO, fg="#5F7F77",
             font=("Segoe UI", 8)).pack(pady=(0, 12))
    raiz.protocol("WM_DELETE_WINDOW", cerrar)
    raiz.mainloop()
    return True


def main() -> int:
    args = set(sys.argv[1:])
    datos = Path(os.environ.get("STOCK_DATOS", carpeta_programa() / "datos"))
    datos.mkdir(parents=True, exist_ok=True)
    configurar_registro(datos)

    try:
        existente = ya_esta_corriendo(PUERTO_INICIAL)
        if existente:  # ya estaba abierto: solo abrimos el navegador
            if "--no-abrir" not in args:
                webbrowser.open(f"http://localhost:{existente}")
            return 0

        puerto = puerto_libre(PUERTO_INICIAL)
        preparar_entorno(puerto, datos)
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

        icono = carpeta_recursos() / "icono.ico"
        if "--sin-ventana" in args or not mostrar_ventana(url, servidor, icono):
            while hilo.is_alive():  # modo consola: Ctrl+C para cerrar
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