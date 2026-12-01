"""Copia TODOS los datos de la base actual (PostgreSQL de Docker) a un archivo SQLite para la versión portable.

Uso (con Docker corriendo, desde la carpeta donde está docker-compose.yml):
    docker compose cp backend/scripts/exportar_sqlite.py backend:/tmp/exportar_sqlite.py
    docker compose exec backend python /tmp/exportar_sqlite.py /tmp/stock.db
    docker compose cp backend:/tmp/stock.db ./stock.db

Después copia stock.db a la carpeta  StockOferta/datos/  del programa portable.
No modifica la base original: solo lee de ella.
"""
import os
import sys

sys.path.insert(0, os.getcwd())  

from sqlalchemy import create_engine, select  

from app.core.config import settings  
from app.core.database import Base  
import app.models  


def main():
    if len(sys.argv) < 2:
        print("Uso: python exportar_sqlite.py <archivo_salida.db> [url_origen]")
        sys.exit(1)
    salida = sys.argv[1]
    origen_url = sys.argv[2] if len(sys.argv) > 2 else settings.DATABASE_URL
    if origen_url.startswith("sqlite") and os.path.abspath(origen_url.replace("sqlite:///", "")) == os.path.abspath(salida):
        sys.exit("El origen y el destino no pueden ser el mismo archivo.")

    if os.path.exists(salida):
        os.remove(salida)
    src = create_engine(origen_url)
    dst = create_engine(f"sqlite:///{salida}")
    Base.metadata.create_all(dst)

    with src.connect() as cs, dst.begin() as cd:
        for tabla in Base.metadata.sorted_tables:  
            filas = [dict(r) for r in cs.execute(select(tabla)).mappings()]
            if filas:
                cd.execute(tabla.insert(), filas)
            print(f"  {tabla.name}: {len(filas)} filas")
    print(f"Listo: {salida}")


if __name__ == "__main__":
    main()
