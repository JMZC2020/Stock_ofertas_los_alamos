"""Actualización automática del esquema (usada por la versión portable).

`Base.metadata.create_all()` crea las tablas que faltan, pero NO agrega columnas nuevas a tablas que
ya existen. Cuando una versión nueva del programa trae columnas nuevas (como pasó con `foto_perfil`
o `folio`), esta función las agrega sola, así el cliente no tiene que escribir SQL.
Nunca borra ni modifica columnas o datos existentes.
"""
from sqlalchemy import inspect, text


def _literal_por_defecto(col):
    d = col.default
    if d is None or not getattr(d, "is_scalar", False):
        return None
    v = d.arg
    if isinstance(v, bool):
        return "1" if v else "0"
    if isinstance(v, (int, float)):
        return str(v)
    if isinstance(v, str):
        return "'" + v.replace("'", "''") + "'"
    return None



def reparar_esquema(engine, base):
    """Agrega las columnas (e índices) que existen en los modelos pero faltan en la base. Devuelve lo agregado."""
    agregado = []
    insp = inspect(engine)
    with engine.begin() as con:
        for tabla in base.metadata.sorted_tables:
            if not insp.has_table(tabla.name):
                continue
            existentes = {c["name"] for c in insp.get_columns(tabla.name)}
            for col in tabla.columns:
                if col.name in existentes:
                    continue
                tipo = col.type.compile(dialect=engine.dialect)
                sql = f'ALTER TABLE "{tabla.name}" ADD COLUMN "{col.name}" {tipo}'
                por_defecto = _literal_por_defecto(col)
                if por_defecto is not None:
                    sql += f" DEFAULT {por_defecto}"
                con.execute(text(sql))
                if col.index:
                    con.execute(text(
                        f'CREATE INDEX IF NOT EXISTS "ix_{tabla.name}_{col.name}" ON "{tabla.name}" ("{col.name}")'
                    ))
                agregado.append(f"{tabla.name}.{col.name}")
    return agregado
