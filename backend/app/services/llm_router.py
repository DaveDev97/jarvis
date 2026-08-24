"""Router LLM ibrido — SENZA API key.

Strategia:
  - Task SEMPLICI  -> Llama locale (llama-cpp-python), se installato. Costo 0.
  - Task COMPLESSI -> CLI di Claude Code (`claude -p`), che usa la tua
    installazione locale e il tuo limite mensile di token (output migliore).
  - Fallback       -> risposta deterministica basata sul contesto recuperato.

Nessuna chiamata all'API Anthropic e nessuna ANTHROPIC_API_KEY richiesta.
"""
from __future__ import annotations

import shutil
import subprocess

from app.config import settings

# --- Llama locale (opzionale) -------------------------------------------------
_llama = None


def _get_llama():
    global _llama
    if _llama is not None:
        return _llama
    if not settings.use_local_llm or not settings.llama_model_path:
        return None
    try:
        from llama_cpp import Llama  # type: ignore

        _llama = Llama(
            model_path=settings.llama_model_path,
            n_ctx=4096,
            verbose=False,
        )
        return _llama
    except Exception:
        return None


def _llama_generate(prompt: str, max_tokens: int = 512) -> str | None:
    llm = _get_llama()
    if llm is None:
        return None
    try:
        out = llm.create_completion(prompt=prompt, max_tokens=max_tokens,
                                    temperature=0.2, stop=["</s>"])
        return out["choices"][0]["text"].strip()
    except Exception:
        return None


# --- Claude Code CLI (nessuna API key) ---------------------------------------
def _claude_cli_available() -> bool:
    return shutil.which("claude") is not None


def _claude_cli_generate(prompt: str, timeout: int = 120) -> str | None:
    if not _claude_cli_available():
        return None
    try:
        proc = subprocess.run(
            ["claude", "-p", prompt],
            capture_output=True, text=True, timeout=timeout,
        )
        if proc.returncode == 0 and proc.stdout.strip():
            return proc.stdout.strip()
    except Exception:
        return None
    return None


# --- Classificazione complessità ---------------------------------------------
_COMPLEX_HINTS = ("priorit", "rischi", "risk", "strateg", "gap", "compliance",
                  "overview", "piano", "plan", "decid", "consigl", "suggeris")


def _is_complex(query: str) -> bool:
    q = query.lower()
    return any(h in q for h in _COMPLEX_HINTS) or len(q) > 160


# --- Fallback deterministico --------------------------------------------------
def _fallback(query: str, context: str) -> str:
    if not context.strip():
        return ("Non ho ancora contesto sufficiente. Aggiungi documenti alla "
                "cartella di progetto e riprova.")
    snippet = context.strip()[:1500]
    return (
        "⚠️ Nessun motore LLM disponibile (Llama locale non configurato e "
        "Claude Code non trovato). Ecco gli estratti più pertinenti dai tuoi "
        f"documenti per: «{query}»\n\n{snippet}\n\n"
        "Installa un modello locale (-WithLocalLLM) oppure Claude Code per "
        "risposte ragionate."
    )


SYSTEM = (
    "Sei JARVIS, assistente per la gestione di progetti di un consulente di "
    "sicurezza informatica. Rispondi in italiano, conciso e operativo. Usa "
    "SOLO le informazioni del contesto fornito; se manca qualcosa, dillo."
)


def answer(query: str, context: str) -> dict:
    """Ritorna {answer, model} instradando al motore adeguato."""
    prompt = (
        f"{SYSTEM}\n\n=== CONTESTO PROGETTI ===\n{context}\n\n"
        f"=== DOMANDA ===\n{query}\n\n=== RISPOSTA ==="
    )

    if _is_complex(query):
        # Reasoning migliore: prima Claude Code CLI, poi Llama, poi fallback.
        out = _claude_cli_generate(prompt)
        if out:
            return {"answer": out, "model": "claude-code-cli"}
        out = _llama_generate(prompt, max_tokens=768)
        if out:
            return {"answer": out, "model": "llama-local"}
    else:
        # Task semplice: prima Llama (gratis), poi Claude Code, poi fallback.
        out = _llama_generate(prompt, max_tokens=512)
        if out:
            return {"answer": out, "model": "llama-local"}
        out = _claude_cli_generate(prompt)
        if out:
            return {"answer": out, "model": "claude-code-cli"}

    return {"answer": _fallback(query, context), "model": "fallback"}


def engine_status() -> dict:
    return {
        "llama_local": _get_llama() is not None,
        "claude_cli": _claude_cli_available(),
    }
