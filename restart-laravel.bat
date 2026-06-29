@echo off
title DentScan - Single Laravel server on port 8000
echo.
echo Stopping ALL processes listening on port 8000...
powershell -NoProfile -Command ^
  "$p = Get-NetTCPConnection -LocalPort 8000 -State Listen -ErrorAction SilentlyContinue | Select-Object -ExpandProperty OwningProcess -Unique; ^
   if ($p) { $p | ForEach-Object { Stop-Process -Id $_ -Force -ErrorAction SilentlyContinue }; Write-Host ('Stopped PIDs: ' + ($p -join ', ')) } else { Write-Host 'Port 8000 is free.' }"
timeout /t 2 /nobreak >nul

echo.
echo Starting ONE Laravel server at http://127.0.0.1:8000
echo Keep this window OPEN.
echo.
cd /d C:\Users\JMN-UK\Desktop\grad-ver-2\backend
C:\xampp\php\php.exe artisan serve --host=127.0.0.1 --port=8000
pause
