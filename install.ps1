<#
====================================================================
  JARVIS - PM Project Assistant · Windows Installer (MVP)
====================================================================
  Esegue una CHECKLIST dei prerequisiti. Per ogni dipendenza:
    [ OK ]   presente e versione corretta
    [MISS]   mancante  -> mostra come installarla (winget + link)
    [WARN]   presente ma versione/condizione da verificare
  Se tutto e' OK, procede al setup dell'MVP (venv, deps, config).

  USO:
    - Click destro > "Esegui con PowerShell"   (oppure)
    - powershell -ExecutionPolicy Bypass -File install.ps1
    - Flag opzionali:
        -AutoInstall    prova a installare le dipendenze mancanti via winget
        -WithVoice      installa anche Whisper (trascrizione locale, pesante)
        -WithLocalLLM   installa anche llama-cpp-python (LLM locale offline)
        -CheckOnly      esegue solo la checklist, senza setup
====================================================================
#>

[CmdletBinding()]
param(
    [switch]$AutoInstall,
    [switch]$WithVoice,
    [switch]$WithLocalLLM,
    [switch]$CheckOnly
)

$ErrorActionPreference = "Stop"
$script:MissingRequired = @()
$script:Warnings = @()

# ----------------------------------------------------------------
#  UI helpers (Jarvis cyan theme)
# ----------------------------------------------------------------
function Write-Banner {
    Write-Host ""
    Write-Host "    ============================================" -ForegroundColor Cyan
    Write-Host "         J A R V I S   -   Installer  (MVP)" -ForegroundColor Cyan
    Write-Host "         PM Project Assistant" -ForegroundColor DarkCyan
    Write-Host "    ============================================" -ForegroundColor Cyan
    Write-Host ""
}

function Write-Section($title) {
    Write-Host ""
    Write-Host ">> $title" -ForegroundColor Cyan
    Write-Host ("-" * 60) -ForegroundColor DarkCyan
}

function Write-Ok($msg)   { Write-Host "  [ OK ] " -ForegroundColor Green -NoNewline; Write-Host $msg }
function Write-Miss($msg) { Write-Host "  [MISS] " -ForegroundColor Red   -NoNewline; Write-Host $msg }
function Write-Warn($msg) { Write-Host "  [WARN] " -ForegroundColor Yellow -NoNewline; Write-Host $msg }
function Write-Info($msg) { Write-Host "  [INFO] " -ForegroundColor DarkCyan -NoNewline; Write-Host $msg }

function Test-Command($name) {
    return [bool](Get-Command $name -ErrorAction SilentlyContinue)
}

# Parse a version like "Python 3.11.4" -> [version]
function Get-VersionFromString($str) {
    if ($str -match '(\d+)\.(\d+)(?:\.(\d+))?') {
        $maj = [int]$Matches[1]; $min = [int]$Matches[2]
        $pat = if ($Matches[3]) { [int]$Matches[3] } else { 0 }
        return [version]::new($maj, $min, $pat)
    }
    return $null
}

function Try-Winget($id, $name) {
    if (-not (Test-Command "winget")) {
        Write-Info "winget non disponibile: installa $name manualmente (vedi link sopra)."
        return $false
    }
    Write-Info "Installo $name via winget ($id) ..."
    try {
        winget install --id $id -e --accept-source-agreements --accept-package-agreements
        return $true
    } catch {
        Write-Warn "Installazione automatica di $name fallita. Procedi manualmente."
        return $false
    }
}

# ----------------------------------------------------------------
#  Individual checks
# ----------------------------------------------------------------
function Check-Windows {
    Write-Section "Sistema Operativo"
    $os = Get-CimInstance Win32_OperatingSystem
    $caption = $os.Caption
    $build = [int]$os.BuildNumber
    if ($build -ge 19041) {
        Write-Ok "$caption (build $build)"
    } else {
        Write-Warn "$caption (build $build) - consigliato Windows 10 20H1+ / 11"
        $script:Warnings += "Windows build datato ($build)"
    }
}

function Check-RAM {
    $ramGB = [math]::Round((Get-CimInstance Win32_ComputerSystem).TotalPhysicalMemory / 1GB, 1)
    if ($ramGB -ge 15) {
        Write-Ok "RAM: $ramGB GB (ok anche per LLM locale)"
    } elseif ($ramGB -ge 8) {
        Write-Warn "RAM: $ramGB GB - sufficiente in modalita' cloud-only; LLM locale sconsigliato"
        $script:Warnings += "RAM < 16GB: valuta cloud-only"
    } else {
        Write-Miss "RAM: $ramGB GB - insufficiente (min 8 GB)"
        $script:MissingRequired += "RAM"
    }
}

function Check-Disk {
    $drive = Get-PSDrive -Name ($env:SystemDrive.TrimEnd(':'))
    $freeGB = [math]::Round($drive.Free / 1GB, 1)
    if ($freeGB -ge 5) {
        Write-Ok "Spazio disco libero: $freeGB GB"
    } else {
        Write-Miss "Spazio disco libero: $freeGB GB - servono almeno 5 GB"
        $script:MissingRequired += "DiskSpace"
    }
}

function Check-Python {
    Write-Section "Python 3.11+"
    $found = $false
    foreach ($cmd in @("python", "python3", "py")) {
        if (Test-Command $cmd) {
            try {
                $ver = & $cmd --version 2>&1 | Out-String
                $v = Get-VersionFromString $ver
                if ($v -and $v -ge [version]"3.11.0") {
                    Write-Ok "Python $($v.ToString()) ($cmd)"
                    $script:PythonCmd = $cmd
                    $found = $true
                    break
                } elseif ($v) {
                    Write-Warn "Trovato Python $($v.ToString()) ($cmd) - richiesto 3.11+"
                }
            } catch {}
        }
    }
    if (-not $found) {
        Write-Miss "Python 3.11+ non trovato"
        Write-Info "  winget:  winget install --id Python.Python.3.11 -e"
        Write-Info "  download: https://www.python.org/downloads/windows/"
        Write-Info "  IMPORTANTE: spunta 'Add Python to PATH' durante l'installazione"
        $script:MissingRequired += "Python"
        if ($AutoInstall) { Try-Winget "Python.Python.3.11" "Python 3.11" | Out-Null }
    }
}

function Check-Node {
    Write-Section "Node.js 18 LTS+"
    if (Test-Command "node") {
        $ver = node --version 2>&1
        $v = Get-VersionFromString $ver
        if ($v -and $v.Major -ge 18) {
            Write-Ok "Node.js $($v.ToString())"
            if (Test-Command "npm") { Write-Ok "npm $(npm --version)" }
        } else {
            Write-Warn "Node.js $ver - richiesto 18+"
            $script:MissingRequired += "Node"
        }
    } else {
        Write-Miss "Node.js non trovato"
        Write-Info "  winget:  winget install --id OpenJS.NodeJS.LTS -e"
        Write-Info "  download: https://nodejs.org/en/download"
        $script:MissingRequired += "Node"
        if ($AutoInstall) { Try-Winget "OpenJS.NodeJS.LTS" "Node.js LTS" | Out-Null }
    }
}

function Check-Git {
    Write-Section "Git"
    if (Test-Command "git") {
        Write-Ok "$(git --version)"
    } else {
        Write-Miss "Git non trovato (necessario per l'audit trail dei file MD)"
        Write-Info "  winget:  winget install --id Git.Git -e"
        Write-Info "  download: https://git-scm.com/download/win"
        $script:MissingRequired += "Git"
        if ($AutoInstall) { Try-Winget "Git.Git" "Git" | Out-Null }
    }
}

function Check-Ffmpeg {
    Write-Section "ffmpeg (serve solo per la voce/Whisper)"
    if (Test-Command "ffmpeg") {
        $line = (ffmpeg -version 2>&1 | Select-Object -First 1)
        Write-Ok "$line"
    } elseif ($WithVoice) {
        Write-Miss "ffmpeg non trovato (obbligatorio con -WithVoice)"
        Write-Info "  winget:  winget install --id Gyan.FFmpeg -e"
        Write-Info "  download: https://www.gyan.dev/ffmpeg/builds/"
        $script:MissingRequired += "ffmpeg"
        if ($AutoInstall) { Try-Winget "Gyan.FFmpeg" "ffmpeg" | Out-Null }
    } else {
        Write-Warn "ffmpeg non trovato - ok, la voce e' disattivata (usa -WithVoice per abilitarla)"
        $script:Warnings += "ffmpeg mancante: input vocale disattivato"
    }
}

function Check-Engine {
    Write-Section "Motore LLM locale (nessuna API key)"
    $hasEngine = $false
    if (Test-Command "claude") {
        Write-Ok "Claude Code CLI rilevato -> usato per il reasoning complesso (limite mensile)"
        $hasEngine = $true
    } else {
        Write-Warn "Claude Code CLI ('claude') non nel PATH"
        Write-Info "  Il reasoning migliore passa da Claude Code. Se lo hai installato,"
        Write-Info "  assicurati che 'claude' sia raggiungibile dal terminale."
    }
    if ($WithLocalLLM) {
        Write-Info "LLM locale (Llama) verra' installato: ricordati un modello GGUF in backend/models/"
        $hasEngine = $true
    } else {
        Write-Info "LLM locale non richiesto (usa -WithLocalLLM per abilitarlo)."
    }
    if (-not $hasEngine) {
        Write-Warn "Nessun motore LLM attivo: JARVIS partira' in modalita' fallback"
        Write-Info "  (mostra estratti dei documenti). Installa Claude Code o usa -WithLocalLLM."
        $script:Warnings += "Nessun motore LLM: modalita' fallback"
    }
}

# ----------------------------------------------------------------
#  Setup phase (only if checks pass)
# ----------------------------------------------------------------
function Invoke-Setup {
    Write-Section "Setup & Installazione applicativo"
    $root = $PSScriptRoot
    $backend = Join-Path $root "backend"
    $frontend = Join-Path $root "frontend"

    # --- 1. Virtualenv Python + dipendenze backend ---
    Write-Info "Creo il virtualenv Python..."
    & $script:PythonCmd -m venv (Join-Path $backend ".venv")
    $venvPy = Join-Path $backend ".venv\Scripts\python.exe"

    Write-Info "Aggiorno pip e installo le dipendenze core del backend..."
    & $venvPy -m pip install --upgrade pip --quiet
    & $venvPy -m pip install -r (Join-Path $backend "requirements.txt")

    if ($WithVoice) {
        Write-Info "Installo l'extra VOCE (Whisper) - puo' richiedere diversi minuti..."
        & $venvPy -m pip install -r (Join-Path $backend "requirements-voice.txt")
    }
    if ($WithLocalLLM) {
        Write-Info "Installo l'extra LLM LOCALE (llama-cpp-python)..."
        & $venvPy -m pip install -r (Join-Path $backend "requirements-local-llm.txt")
        New-Item -ItemType Directory -Force -Path (Join-Path $backend "models") | Out-Null
        Write-Info "Metti un modello GGUF in backend\models\ e imposta LLAMA_MODEL_PATH nel .env"
    }

    # --- 2. Dipendenze frontend ---
    Write-Info "Installo le dipendenze del frontend (npm install)..."
    Push-Location $frontend
    npm install
    Write-Info "Compilo il frontend (npm run build)..."
    npm run build
    Pop-Location

    # --- 3. Cartella progetti di esempio ---
    $sample = Join-Path $root "sample-projects"
    if (-not (Test-Path $sample)) {
        Write-Info "Nessuna cartella progetti di esempio: la creo."
    }

    # --- 4. File .env ---
    $envFile = Join-Path $root ".env"
    if (-not (Test-Path $envFile)) {
        $useLocal = if ($WithLocalLLM) { "true" } else { "false" }
        @(
            "# JARVIS environment (nessuna API key necessaria)",
            "# PROJECTS_ROOT: cartella che contiene una sottocartella per progetto.",
            "PROJECTS_ROOT=$sample",
            "WHISPER_MODEL=base",
            "USE_LOCAL_LLM=$useLocal",
            "LLAMA_MODEL_PATH="
        ) | Set-Content -Encoding UTF8 $envFile
        Write-Info "Creato .env (PROJECTS_ROOT -> cartella di esempio, modificabile)"
    } else {
        Write-Info ".env gia' presente: lasciato invariato."
    }

    Write-Ok "Applicativo installato e pronto."
}

# ----------------------------------------------------------------
#  Main
# ----------------------------------------------------------------
Write-Banner

Write-Section "CHECKLIST PREREQUISITI"
Check-Windows
Check-RAM
Check-Disk
Check-Python
Check-Node
Check-Git
Check-Ffmpeg
Check-Engine

# --- Report ---
Write-Section "RIEPILOGO"
if ($script:MissingRequired.Count -eq 0) {
    Write-Ok "Tutti i prerequisiti OBBLIGATORI sono soddisfatti."
    if ($script:Warnings.Count -gt 0) {
        Write-Host ""
        Write-Host "  Avvisi (non bloccanti):" -ForegroundColor Yellow
        $script:Warnings | ForEach-Object { Write-Warn $_ }
    }
} else {
    Write-Host ""
    Write-Host "  Mancano prerequisiti OBBLIGATORI:" -ForegroundColor Red
    $script:MissingRequired | Select-Object -Unique | ForEach-Object { Write-Miss $_ }
    Write-Host ""
    Write-Host "  Installa quanto sopra e rilancia l'installer." -ForegroundColor Yellow
    Write-Host "  Suggerimento: rilancia con -AutoInstall per tentare via winget:" -ForegroundColor DarkCyan
    Write-Host "     powershell -ExecutionPolicy Bypass -File install.ps1 -AutoInstall" -ForegroundColor DarkCyan
    Write-Host ""
    exit 1
}

if ($CheckOnly) {
    Write-Info "Modalita' -CheckOnly: nessun setup eseguito."
    exit 0
}

Write-Host ""
$answer = Read-Host "Procedo con l'installazione dell'applicativo? (S/N)"
if ($answer -match '^[SsYy]') {
    Invoke-Setup
    Write-Host ""
    Write-Ok "JARVIS installato. Per avviarlo:"
    Write-Info "  -> Doppio click su  Start-Jarvis.bat"
    Write-Info "     (avvia backend + apre la finestra desktop Electron)"
    Write-Host ""
    Write-Info "Suggerimenti:"
    Write-Info "  - I progetti si leggono da PROJECTS_ROOT nel file .env"
    Write-Info "  - Metti una sottocartella per progetto con i suoi file (md/pdf/docx...)"
    if (-not $WithVoice)    { Write-Info "  - Per la voce:      rilancia con -WithVoice" }
    if (-not $WithLocalLLM) { Write-Info "  - Per l'LLM locale: rilancia con -WithLocalLLM" }
    Write-Host ""
    $go = Read-Host "Vuoi avviare JARVIS adesso? (S/N)"
    if ($go -match '^[SsYy]') {
        Start-Process -FilePath (Join-Path $PSScriptRoot "Start-Jarvis.bat")
    }
} else {
    Write-Info "Setup annullato. I prerequisiti restano verificati."
}
