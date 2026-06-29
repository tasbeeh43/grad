@echo off
title DentScan - Stop Laravel on port 8000
echo Stopping all processes on port 8000...
powershell -NoProfile -Command "$p = Get-NetTCPConnection -LocalPort 8000 -State Listen -ErrorAction SilentlyContinue | Select-Object -ExpandProperty OwningProcess -Unique; if ($p) { $p | ForEach-Object { Stop-Process -Id $_ -Force -ErrorAction SilentlyContinue }; Write-Host ('Stopped PIDs: ' + ($p -join ', ')) } else { Write-Host 'Port 8000 is already free.' }"
echo Done.
pause
