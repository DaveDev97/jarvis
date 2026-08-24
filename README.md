# JARVIS — PM Project Assistant (MVP)

Assistente desktop stile Jarvis per consulenti/PM: legge la documentazione di
progetto (PDF/DOCX/… → Markdown), tiene traccia di TODO e next step, risponde a
domande (anche cross-project) e — con approvazione umana — aggiorna i file MD.

**Nessuna API key richiesta.** Il reasoning "buono" passa dalla **CLI di Claude
Code** locale (`claude -p`, usa il tuo limite mensile) e/o da un **LLM locale**
(Llama). Se nessuno dei due è presente, JARVIS parte comunque in modalità
fallback mostrando gli estratti rilevanti dei documenti.

Requisiti completi: [REQUIREMENTS.md](REQUIREMENTS.md).

---

## 1. Installazione (Windows)

### Doppio click (consigliato)
1. Copia la cartella `jarvis` sul PC.
2. Doppio click su **`Install-Jarvis.bat`**.
3. L'installer esegue la **checklist prerequisiti**; se manca qualcosa ti dice
   cosa installare (comando `winget` + link). Se è tutto ok, **installa l'intera
   app** (venv + dipendenze backend, `npm install`, build frontend, `.env`,
   progetti di esempio).
4. A fine installazione può **avviare JARVIS** direttamente.

### Da PowerShell (con extra opzionali)
```powershell
# base (interazione testuale + Claude Code se presente)
powershell -ExecutionPolicy Bypass -File install.ps1

# con voce (Whisper) e/o LLM locale (Llama)
powershell -ExecutionPolicy Bypass -File install.ps1 -WithVoice -WithLocalLLM
```

| Flag | Effetto |
|------|---------|
| `-CheckOnly` | Solo checklist, nessuna installazione |
| `-AutoInstall` | Tenta di installare le dipendenze mancanti via `winget` |
| `-WithVoice` | Aggiunge Whisper (trascrizione vocale locale) |
| `-WithLocalLLM` | Aggiunge llama-cpp-python (reasoning offline) |

---

## 2. Avvio

Doppio click su **`Start-Jarvis.bat`** → avvia il backend FastAPI e apre la
finestra desktop (Electron) con la UI Jarvis.

---

## 3. Come si usa

- I progetti vengono letti da `PROJECTS_ROOT` (nel file `.env`). Ogni
  **sottocartella** = un progetto; dentro metti i suoi file (md/pdf/docx…).
  All'inizio punta a `sample-projects/` (due progetti demo già pronti).
- **Dashboard** a sinistra: progetti con #doc, #TODO, #priorità.
- **Cerchio Jarvis** al centro: click sul microfono → onde reattive all'audio →
  la trascrizione (se `-WithVoice`) diventa una domanda.
- **Chat** a destra: scrivi domande/aggiornamenti. Seleziona un progetto o
  "Tutti i progetti" per query cross-project, es.
  *"Fammi un overview dello stato e delle attività pending tra tutti i progetti"*.

> **Nota MVP:** l'aggiornamento automatico dei file MD con diff-preview è
> descritto nei requisiti ma non ancora attivo in questa build: l'MVP legge,
> comprende e risponde. La scrittura con approvazione è il prossimo step.

---

## 4. Motore LLM (locale, senza API key)

| Task | Motore | Note |
|------|--------|------|
| Stato, lista TODO (semplici) | Llama locale se presente, altrimenti Claude Code | costo ~0 |
| Priorità, overview, rischi, gap (complessi) | Claude Code CLI, altrimenti Llama | output migliore |
| Nessun motore disponibile | Fallback | mostra estratti dei documenti |

Per abilitare Llama locale: installa con `-WithLocalLLM`, metti un modello GGUF
(es. Llama 3.2 3B Q4) in `backend/models/`, imposta `LLAMA_MODEL_PATH` e
`USE_LOCAL_LLM=true` nel `.env`.

---

## 5. Struttura

```
jarvis/
├── REQUIREMENTS.md          # specifica requisiti
├── README.md                # questo file
├── install.ps1              # installer: checklist + build completa
├── Install-Jarvis.bat       # launcher installer (doppio click)
├── Start-Jarvis.bat         # avvio app (backend + Electron)
├── .env.example
├── backend/                 # FastAPI + servizi (RAG leggero, LLM router, voce)
│   ├── requirements.txt             # core
│   ├── requirements-voice.txt       # extra Whisper
│   ├── requirements-local-llm.txt   # extra Llama
│   └── app/{main,config,models}.py, api/, services/
├── frontend/                # React + Vite + Tailwind + Electron
│   ├── src/components/{JarvisVoice,ProjectDashboard,ChatPanel}.tsx
│   └── electron/{main,preload}.cjs
└── sample-projects/         # 2 progetti demo (PenTest, GDPR audit)
```

---

## 6. Avvio manuale (debug)

```powershell
# Backend
backend\.venv\Scripts\python -m uvicorn app.main:app --reload   # da backend/
# Frontend (dev, nel browser)
cd frontend; npm run dev        # http://localhost:5173
```
