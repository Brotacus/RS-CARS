@echo off
setlocal
cd /d "%~dp0"
set "PY=.venv\Scripts\python.exe"
if not exist "%PY%" (
  echo Instaleaza Python 3.12 si urmeaza instructiunile din README.md.
  pause
  exit /b 1
)
if not exist ".env" copy ".env.example" ".env" >nul
echo RS CARS - http://127.0.0.1:8000/
echo Administrare - http://127.0.0.1:8000/admin
"%PY%" -m uvicorn app.main:app --host 127.0.0.1 --port 8000 --no-proxy-headers
if errorlevel 1 pause
