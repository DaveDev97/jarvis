# JARVIS — PM Project Assistant · Requirements Specification

> **Owner:** Consulente di Sicurezza Informatica (ingaggi PM)
> **Versione:** 0.1 (MVP)
> **Data:** 2026-08-24
> **Piattaforma target:** Windows 10/11 · HP ZBook Firefly (16 GB RAM)

---

## 1. Visione

Assistente desktop stile **Jarvis** che:

1. **Legge** tutta la documentazione di progetto (PDF, DOCX, XLSX, MD, ...) convertendola in Markdown per ridurre i token.
2. **Comprende** lo stato del progetto: TODO, next steps, rischi, timeline, priorità.
3. **Assiste** l'utente con decisioni: cosa fare, cosa manca, in che ordine.
4. **Aggiorna** i file MD di progetto in automatico dagli aggiornamenti vocali/testuali dell'utente — sempre con approvazione umana (diff preview).
5. **Gestisce più progetti** contemporaneamente e risponde a query cross-project nella stessa sessione.

L'interazione primaria è **vocale**, con una UI Jarvis-style (onde audio reattive, microfono che si colora in ascolto). Una **dashboard** elenca i progetti attivi con stato e attività pending.

---

## 2. Requisiti Funzionali

### RF-1 · Ingestion Documenti
- **RF-1.1** L'utente indica una o più cartelle di progetto (path locali).
- **RF-1.2** Il sistema converte automaticamente PDF/DOCX/XLSX/PPTX/TXT in Markdown tramite **MarkItDown**.
- **RF-1.3** Deduplica per hash del file (non riprocessa file invariati).
- **RF-1.4** Watch delle cartelle: rileva nuovi file o modifiche e re-ingesta in automatico.
- **RF-1.5** Chunking + embedding dei documenti per la ricerca semantica (RAG).

### RF-2 · Comprensione dello Stato Progetto
- **RF-2.1** Estrazione automatica di TODO / action item / next step dai documenti.
- **RF-2.2** Estrazione di rischi, scadenze, milestone.
- **RF-2.3** Priority scoring dei task (urgenza × impatto).
- **RF-2.4** Gap analysis basata su **template YAML/JSON** definiti dall'utente (es. RACI, risk register) — **mai** requisiti inventati da inferenza AI.

### RF-3 · Assistenza Decisionale
- **RF-3.1** Risponde a "cosa manca da fare?", "quali priorità?", "stato del progetto X".
- **RF-3.2** Query cross-project: es. *"Fammi un overview dello stato e delle attività pending tra tutti i progetti"*.
- **RF-3.3** Suggerimenti strategici (mitigazioni rischi, prossimi passi) — via LLM cloud per reasoning complesso.

### RF-4 · Aggiornamento File MD (Human-in-the-loop)
- **RF-4.1** L'utente detta un aggiornamento (voce o testo).
- **RF-4.2** Il sistema genera una **proposta di modifica** (change-set), NON scrive direttamente.
- **RF-4.3** UI mostra un **diff in stile Git** (prima/dopo) da approvare.
- **RF-4.4** Solo dopo approvazione esplicita il file MD viene scritto.
- **RF-4.5** Ogni modifica AI è taggata con metadata (timestamp, confidence, origine voce) e committata in Git per audit trail.
- **RF-4.6** Un edit manuale invalida i draft AI in conflitto (filesystem = ground truth).

### RF-5 · Interfaccia Vocale
- **RF-5.1** Trascrizione locale via **Whisper** (privacy dei dati cliente).
- **RF-5.2** UI Jarvis: onde audio reattive al microfono, microfono che si colora quando in ascolto.
- **RF-5.3** Push-to-talk o wake-word (MVP: push-to-talk / click sul microfono).
- **RF-5.4** Display del transcript in tempo reale.

### RF-6 · Dashboard Multi-Progetto
- **RF-6.1** Lista progetti con: nome, stato (active/on-hold/completed), #TODO, #priority task, ultimo aggiornamento.
- **RF-6.2** Apertura di un progetto per vista dettagliata.
- **RF-6.3** Switch di contesto tra progetti nella stessa sessione.

---

## 3. Requisiti Non Funzionali

| ID | Requisito | Target |
|----|-----------|--------|
| RNF-1 | **Privacy** — dati cliente non lasciano il PC se non anonimizzati | Whisper + embeddings locali; solo reasoning astratto va al cloud |
| RNF-2 | **Latenza** voice → risposta | < 4 s per query cross-project |
| RNF-3 | **RAM** a runtime (3 progetti attivi) | ≤ 6 GB (fits 16 GB) |
| RNF-4 | **Risparmio token** cloud (prompt caching) | ≥ 70% rispetto a cloud-only |
| RNF-5 | **Offline graceful degradation** | Comandi base via Llama locale; feature cloud flaggate come non disponibili |
| RNF-6 | **Audit** — tracciabilità modifiche | Git commit per ogni change, metadata human/AI |
| RNF-7 | **Installazione** su Windows | 1 script con checklist dipendenze e guida |

---

## 4. Architettura (riepilogo)

```
Electron App
├── Frontend  : React + Vite + Tailwind + framer-motion (Jarvis UI, dashboard)
├── Backend   : FastAPI (processo locale su localhost)
│   ├── DocumentProcessor : MarkItDown (PDF/DOCX → MD)
│   ├── VectorStore       : SQLite + sqlite-vss + MiniLM-L6-v2 embeddings
│   ├── LLMRouter         : Llama 3B local ↔ Claude API (hybrid, prompt caching)
│   ├── ProjectManager    : multi-project context, TODO extraction, priority
│   └── VoicePipeline     : Whisper local + intent router
└── Storage   : filesystem (ground truth) + Git (audit) + SQLite (index)
```

> **Deviazione da AGENTS.md:** per un tool desktop single-user si abbandona Docker e PostgreSQL in favore di packaging nativo Electron + SQLite. La scelta è giustificata dal profilo single-user/offline-first; una futura variante multi-utente potrebbe reintrodurre FastAPI containerizzato + Postgres/pgvector.

---

## 5. Strategia LLM Ibrida (risparmio token)

| Tipo query | Motore | Costo token |
|------------|--------|-------------|
| Status, lista TODO, show projects | **Llama 3.2 3B locale** | 0 |
| Prioritizzazione, summary | **Claude Haiku** + prompt caching | basso |
| Planning strategico, gap compliance | **Claude Sonnet** + prompt caching | medio (input ~90% cached) |

- Intent classification eseguita **localmente** da Llama per decidere il routing.
- System prompt e contesto RAG per-progetto marcati con `cache_control` → riletture quasi gratuite.
- Integrazione opzionale con **Claude Code locale** (limite mensile token) per task di editing/refactor complessi.

---

## 6. Stack & Footprint

| Componente | Tecnologia | Footprint |
|------------|-----------|-----------|
| Desktop shell | Electron | ~150 MB |
| Frontend | React + Vite + Tailwind | ~5 MB |
| Backend | FastAPI (Python 3.11+) | ~50 MB |
| Voice | Whisper (tiny/base) | ~75–140 MB |
| LLM locale | Llama 3.2 3B Q4 (GGUF) | ~2 GB (opzionale, lazy-load) |
| Embeddings | all-MiniLM-L6-v2 | ~80 MB |
| Vector DB | SQLite + sqlite-vss | ~5 MB |
| Doc converter | MarkItDown | ~20 MB |

**Totale con Llama:** ~2.4 GB · **senza Llama (cloud-only):** ~400 MB

---

## 7. Prerequisiti di Sistema (per l'installer)

| Dipendenza | Versione minima | Obbligatoria | Note |
|------------|-----------------|--------------|------|
| Windows | 10 (64-bit) / 11 | ✅ | |
| Python | 3.11+ | ✅ | Backend + Whisper + embeddings |
| Node.js | 18 LTS+ | ✅ | Frontend + Electron |
| Git | 2.x | ✅ | Audit trail / versioning MD |
| ffmpeg | recente | ✅ | Richiesto da Whisper per l'audio |
| RAM | 16 GB | ⚠️ consigliata | 8 GB min (cloud-only) |
| Spazio disco | 5 GB liberi | ✅ | Modelli + dipendenze |
| Chiave API Claude | — | ⚠️ opzionale | Necessaria per reasoning cloud |

---

## 8. Scope MVP vs. Future

**In scope (MVP):**
- Ingestion cartelle + MarkItDown → MD
- Estrazione TODO/next steps + dashboard multi-progetto
- Query vocali (push-to-talk) e testuali, incluse cross-project
- Diff preview + approvazione prima della scrittura MD
- Hybrid LLM router (Llama locale + Claude API con caching)

**Out of scope (future):**
- Wake-word ("Hey Jarvis")
- Multi-utente / collaborazione real-time
- Sync cloud / mobile companion
- Export report audit per cliente (PDF)

---

## 9. Rischi & Mitigazioni

| Rischio | Mitigazione |
|---------|-------------|
| Dati cliente inviati al cloud | Whisper + embeddings locali; anonimizzazione prima di chiamate cloud |
| Sovrascrittura silenziosa MD | Diff preview obbligatorio + Git backup |
| Hallucination gap analysis | Template-based, non inferenza libera |
| Consumo token Claude | Prompt caching + routing locale per task semplici |
| RAM insufficiente | Lazy-load Llama, unload dopo inattività, fallback cloud-only |
