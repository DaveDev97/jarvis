@echo off
REM ====================================================================
REM  JARVIS - Avvio applicativo (desktop Electron + backend FastAPI)
REM ====================================================================
setlocal
set "ROOT=%~dp0"
set "FRONTEND=%ROOT%frontend"
set "VENV_PY=%ROOT%backend\.venv\Scripts\python.exe"

if not exist "%VENV_PY%" (
    echo   [ERRORE] Ambiente non installato. Esegui prima Install-Jarvis.bat
    pause
    exit /b 1
)

echo.
echo   Avvio JARVIS...
echo   (backend su http://127.0.0.1:8000 - la finestra desktop si aprira' a breve)
echo.

REM electron:dev avvia Vite + Electron; Electron a sua volta avvia il backend.
REM Se il frontend e' gia' compilato, si puo' usare "npm run electron".
cd /d "%FRONTEND%"

REM Se esiste la build, avvia direttamente Electron (piu' veloce);
REM altrimenti usa la modalita' dev con Vite.
if exist "%FRONTEND%\dist\index.html" (
    call npm run electron
) else (
    call npm run electron:dev
)

endlocal
