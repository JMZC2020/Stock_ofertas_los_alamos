@echo off
rem Crea un acceso directo con el icono en el Escritorio.
set "CARPETA=%~dp0"
powershell -NoProfile -ExecutionPolicy Bypass -Command "$s=(New-Object -ComObject WScript.Shell).CreateShortcut([Environment]::GetFolderPath('Desktop')+'\Stock Oferta de los Alamos.lnk'); $s.TargetPath='%CARPETA%StockOferta.exe'; $s.WorkingDirectory='%CARPETA%'; $s.IconLocation='%CARPETA%StockOferta.exe,0'; $s.Save()"
echo Listo: se creo "Stock Oferta de los Alamos" en el Escritorio.
pause
