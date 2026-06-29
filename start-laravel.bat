@echo off
title DentScan Laravel API - port 8000
cd /d "%~dp0"

echo If register/login says "Cannot reach the API", use restart-laravel.bat instead.
echo.

for /f "tokens=5" %%a in ('netstat -ano ^| findstr ":8000" ^| findstr "LISTENING"') do (
  echo WARNING: Port 8000 already in use by PID %%a
  echo Close other "php artisan serve" windows or run restart-laravel.bat
  pause
  exit /b 1
)

cd backend
echo Starting Laravel at http://127.0.0.1:8000
echo Keep this window OPEN while using the doctor portal.
echo.
php artisan serve --host=127.0.0.1 --port=8000
pause
