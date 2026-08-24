"""Orchestrazione workflow conversazionali multi-step.

L'LLM viene istruito a rispondere con azioni strutturate (JSON tool call style)
quando l'utente chiede di aggiornare file, generare documenti, ecc. Il router
interpreta la risposta e propone l'azione al frontend.
"""
from __future__ import annotations

import json
import re
from typing import Any

from app.services import llm_router

WORKFLOW_SYSTEM = """Sei JARVIS, assistente per la gestione di progetti di un consulente di sicurezza informatica.

Quando l'utente chiede di:
- **aggiornare file MD** (es. "aggiungi un TODO", "segna completato", "nel meeting è stato deciso X")
  → rispondi con JSON:
  ```json
  {
    "action": "propose_edit",
    "project_id": "acme-pentest",
    "file": "10-todo.md",
    "summary": "Aggiungi TODO: richiedere credenziali",
    "proposed_content": "<intero file MD aggiornato>"
  }
  ```

- **generare un documento** (PPT, DOCX, PDF, XLSX):
  → rispondi con JSON:
  ```json
  {
    "action": "generate_document",
    "project_id": "acme-pentest",
    "doc_type": "pptx",
    "summary": "Executive summary per il cliente",
    "next_steps": "Presentare al PM entro venerdì"
  }
  ```

- **draft email/testo**:
  → rispondi con JSON:
  ```json
  {
    "action": "draft_text",
    "type": "email",
    "subject": "Richiesta credenziali test",
    "body": "Gentile Luca,\\n\\nper proseguire con i test autenticati..."
  }
  ```

Se la richiesta è solo informativa (query, stato), rispondi normalmente in testo.

Usa SOLO le informazioni del contesto fornito. Se mancano file o dati, dillo esplicitamente.
"""


def parse_action(text: str) -> dict[str, Any] | None:
    """Estrae un'azione JSON dalla risposta dell'LLM (se presente)."""
    # Cerca blocchi ```json ... ```
    json_match = re.search(r"```json\s*(\{.*?\})\s*```", text, re.DOTALL)
    if json_match:
        try:
            return json.loads(json_match.group(1))
        except json.JSONDecodeError:
            pass

    # Fallback: cerca { ... } isolato
    brace_match = re.search(r"(\{[^}]+\"action\"[^}]+\})", text, re.DOTALL)
    if brace_match:
        try:
            return json.loads(brace_match.group(1))
        except json.JSONDecodeError:
            pass

    return None


def orchestrate_query(query: str, context: str) -> dict:
    """Esegue una query conversazionale con orchestrazione workflow.

    Ritorna:
      - answer (str): risposta testuale
      - model (str): engine usato
      - action (dict | None): azione strutturata da proporre (edit, doc gen, draft)
    """
    prompt = f"{WORKFLOW_SYSTEM}\n\n=== CONTESTO PROGETTI ===\n{context}\n\n=== RICHIESTA UTENTE ===\n{query}\n\n=== RISPOSTA ==="
    result = llm_router.answer(query, context)
    answer_text = result["answer"]

    # Cerca azioni strutturate nella risposta
    action = parse_action(answer_text)

    # Rimuovi il blocco JSON dalla risposta testuale (così l'utente vede solo il testo)
    if action:
        clean_text = re.sub(r"```json\s*\{.*?\}\s*```", "", answer_text, flags=re.DOTALL).strip()
        answer_text = clean_text if clean_text else "Azione proposta."

    return {
        "answer": answer_text,
        "model": result["model"],
        "action": action,
    }
