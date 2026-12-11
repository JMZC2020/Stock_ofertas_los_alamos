@echo off
setlocal
chcp 65001 >nul
title Construir Stock Oferta de los Alamos (portable)

rem 
set "PORTABLE=%~dp0"
cd /d "%PORTABLE%.."
set "BACKEND=%CD%"
cd /d "%PORTABLE%..\..\frontend" || (echo No se encontro la carpeta frontend junto a backend. & pause & exit /b 1)
set "FRONTEND=%CD%"
set "SALIDA=%BACKEND%\portable_salida"

echo.
echo === 1/4  Revisando programas necesarios ===
python --version || (echo Falta Python 3.11. Instalalo desde python.org marcando "Add to PATH". & pause & exit /b 1)
call npm --version || (echo Falta Node.js. Instalalo desde nodejs.org. & pause & exit /b 1)

echo.
echo === 2/4  Compilando la pagina web (frontend) ===
findstr /s /i /m "localhost:8000" "%FRONTEND%\src\*.ts" "%FRONTEND%\src\*.tsx" >nul 2>&1
if %errorlevel%==0 (
  echo AVISO: hay archivos que usan "localhost:8000" directamente. En la version portable deben usar "/api".
  echo        Revisa:  findstr /s /i "localhost:8000" frontend\src\*.tsx
  pause
)
cd /d "%FRONTEND%"
call npm install || (echo Fallo npm install & pause & exit /b 1)
call npm run build || (echo Fallo la compilacion del frontend & pause & exit /b 1)

echo.
echo === 3/4  Preparando Python y empaquetando el programa ===
cd /d "%BACKEND%"
set "VENV=%BACKEND%\.venv-portable"
set "VPY=%VENV%\Scripts\python.exe"

rem 
if exist "%VPY%" (
  "%VPY%" -c "import sys" >nul 2>&1
  if errorlevel 1 (
    echo El entorno .venv-portable esta danado. Se creara de nuevo...
    rmdir /s /q "%VENV%"
  )
)
if not exist "%VPY%" (
  python -m venv "%VENV%" || (echo No se pudo crear el entorno virtual & pause & exit /b 1)
)
if not exist "%VPY%" (echo No se encontro %VPY% & pause & exit /b 1)

echo Python que se usara para empaquetar:
"%VPY%" -c "import sys; print(sys.executable)"

"%VPY%" -m pip install --upgrade pip
"%VPY%" -m pip install -r portable\requirements-portable.txt || (echo Fallo la instalacion de dependencias & pause & exit /b 1)
"%VPY%" -m PyInstaller --version >nul 2>&1 || (echo PyInstaller no quedo instalado en el entorno & pause & exit /b 1)

if exist "%SALIDA%" rmdir /s /q "%SALIDA%"
"%VPY%" -m PyInstaller --noconfirm --clean --onedir --noconsole --name StockOferta ^
  --icon "%BACKEND%\portable\icono.ico" --paths "%BACKEND%" ^
  --distpath "%SALIDA%" --workpath "%BACKEND%\build_portable" --specpath "%BACKEND%\build_portable" ^
  --add-data "%FRONTEND%\dist;web" --add-data "%BACKEND%\portable\icono.ico;." ^
  --collect-submodules uvicorn --collect-submodules passlib --collect-submodules jose ^
  --collect-submodules numpy --collect-submodules pandas --exclude-module pkg_resources --exclude-module setuptools ^
  --hidden-import sqlalchemy.dialects.sqlite --hidden-import multipart ^
  --hidden-import tkinter --hidden-import app.main ^
  "%BACKEND%\portable\launcher.py" || (echo Fallo PyInstaller & pause & exit /b 1)

echo.
echo === 4/4  Dejando la carpeta lista ===
mkdir "%SALIDA%\StockOferta\datos" 2>nul
if exist "%BACKEND%\portable\LEEME_CLIENTE.txt" copy /y "%BACKEND%\portable\LEEME_CLIENTE.txt" "%SALIDA%\StockOferta\LEEME.txt" >nul
if exist "%BACKEND%\portable\Crear_acceso_directo.bat" copy /y "%BACKEND%\portable\Crear_acceso_directo.bat" "%SALIDA%\StockOferta\" >nul
if exist "%BACKEND%\stock.db" (
  copy /y "%BACKEND%\stock.db" "%SALIDA%\StockOferta\datos\stock.db" >nul
  echo Se copio stock.db con tus datos a la carpeta datos.
) else (
  echo AVISO: no hay backend\stock.db. El programa arrancara con la base VACIA ^(sin usuario administrador^).
)

echo.
echo ================================================================
echo  LISTO. La carpeta del programa esta en:
echo  %SALIDA%\StockOferta
echo  Copia esa carpeta completa al pendrive o al computador del cliente.
echo  Para abrirlo: doble clic en StockOferta.exe
echo ================================================================
pause