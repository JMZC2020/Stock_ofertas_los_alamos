# -*- mode: python ; coding: utf-8 -*-
from PyInstaller.utils.hooks import collect_submodules

hiddenimports = ['sqlalchemy.dialects.sqlite', 'multipart', 'tkinter', 'app.main']
hiddenimports += collect_submodules('uvicorn')
hiddenimports += collect_submodules('passlib')
hiddenimports += collect_submodules('jose')
hiddenimports += collect_submodules('numpy')
hiddenimports += collect_submodules('pandas')


a = Analysis(
    ['C:/Users/Matias/Desktop/Stock_ofertas_los_alamos 3.0/Fase 2/Evidencias Proyecto/pagina_oferta_alamos/backend/portable/launcher.py'],
    pathex=['C:/Users/Matias/Desktop/Stock_ofertas_los_alamos 3.0/Fase 2/Evidencias Proyecto/pagina_oferta_alamos/backend'],
    binaries=[],
    datas=[('C:/Users/Matias/Desktop/Stock_ofertas_los_alamos 3.0/Fase 2/Evidencias Proyecto/pagina_oferta_alamos/frontend/dist', 'web'), ('C:/Users/Matias/Desktop/Stock_ofertas_los_alamos 3.0/Fase 2/Evidencias Proyecto/pagina_oferta_alamos/backend/portable/icono.ico', '.')],
    hiddenimports=hiddenimports,
    hookspath=[],
    hooksconfig={},
    runtime_hooks=[],
    excludes=['pkg_resources', 'setuptools'],
    noarchive=False,
    optimize=0,
)
pyz = PYZ(a.pure)

exe = EXE(
    pyz,
    a.scripts,
    [],
    exclude_binaries=True,
    name='StockOferta',
    debug=False,
    bootloader_ignore_signals=False,
    strip=False,
    upx=True,
    console=False,
    disable_windowed_traceback=False,
    argv_emulation=False,
    target_arch=None,
    codesign_identity=None,
    entitlements_file=None,
    icon=['C:/Users/Matias/Desktop/Stock_ofertas_los_alamos 3.0/Fase 2/Evidencias Proyecto/pagina_oferta_alamos/backend/portable/icono.ico'],
)
coll = COLLECT(
    exe,
    a.binaries,
    a.datas,
    strip=False,
    upx=True,
    upx_exclude=[],
    name='StockOferta',
)
