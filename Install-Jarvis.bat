@echo off
REM ====================================================================
REM  JARVIS - PM Project Assistant · Launcher installer (doppio click)
REM  Avvia install.ps1 aggirando la ExecutionPolicy di PowerShell.
REM ====================================================================
setlocal

echo.
echo   Avvio installer JARVIS...
echo.

REM Percorso dello script PowerShell nella stessa cartella del .bat
set "SCRIPT_DIR=%~dp0"
set "PS_SCRIPT=%SCRIPT_DIR%install.ps1"

if not exist "%PS_SCRIPT%" (
    echo   [ERRORE] install.ps1 non trovato in "%SCRIPT_DIR%"
    echo   Assicurati che install.ps1 sia nella stessa cartella di questo file.
    pause
    exit /b 1
)

REM Passa eventuali argomenti (es. -AutoInstall, -CheckOnly) al .ps1
powershell -NoProfile -ExecutionPolicy Bypass -File "%PS_SCRIPT%" %*

echo.
echo   Installer terminato.
pause
endlocal
