@echo off
setlocal
cd /d "%~dp0"

if not exist "venv\Scripts\python.exe" (
    python -m venv venv
    if errorlevel 1 goto :failed
)

"venv\Scripts\python.exe" -m pip show fastapi uvicorn tensorflow numpy Pillow python-multipart >nul 2>&1
if errorlevel 1 (
    echo Installing required packages...
    "venv\Scripts\python.exe" -m pip install -r requirements.txt
    if errorlevel 1 goto :failed
)

echo Starting Fruit Freshness Classifier at http://127.0.0.1:8000
"venv\Scripts\python.exe" -m uvicorn app:app --reload
if errorlevel 1 goto :failed
exit /b 0

:failed
echo.
echo The application could not start. Check the error messages above.
pause
exit /b 1
