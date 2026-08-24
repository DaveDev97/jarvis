"""Proposta e applicazione modifiche ai file MD con diff + Git commit."""
from __future__ import annotations

import difflib
import subprocess
from datetime import datetime, timezone
from pathlib import Path

from app.config import settings


def generate_diff(original: str, proposed: str, filename: str) -> str:
    """Genera un diff unified human-readable."""
    lines_original = original.splitlines(keepends=True)
    lines_proposed = proposed.splitlines(keepends=True)
    diff = difflib.unified_diff(
        lines_original, lines_proposed,
        fromfile=f"a/{filename}", tofile=f"b/{filename}",
        lineterm=""
    )
    return "".join(diff)


def propose_edit(project_id: str, file: str, proposed_text: str, summary: str) -> dict:
    """Propone una modifica a un file MD, restituendo diff e info."""
    root = settings.projects_root_path
    if root is None:
        raise ValueError("PROJECTS_ROOT non impostato")

    # Trova la cartella progetto
    project_dir = None
    for child in root.iterdir():
        if child.is_dir() and child.name.lower().replace("-", "").replace("_", "") == project_id.replace("-", ""):
            project_dir = child
            break

    if project_dir is None:
        raise FileNotFoundError(f"Progetto {project_id} non trovato")

    file_path = project_dir / file
    if not file_path.exists():
        raise FileNotFoundError(f"File {file} non trovato nel progetto")

    original = file_path.read_text(encoding="utf-8", errors="replace")
    diff_text = generate_diff(original, proposed_text, file)

    return {
        "project_id": project_id,
        "file": file,
        "original": original,
        "proposed": proposed_text,
        "diff": diff_text,
        "summary": summary,
    }


def apply_edit(project_id: str, file: str, proposed_text: str) -> dict:
    """Applica la modifica proposta: scrive il file e fa commit Git."""
    root = settings.projects_root_path
    if root is None:
        raise ValueError("PROJECTS_ROOT non impostato")

    project_dir = None
    for child in root.iterdir():
        if child.is_dir() and child.name.lower().replace("-", "").replace("_", "") == project_id.replace("-", ""):
            project_dir = child
            break

    if project_dir is None:
        raise FileNotFoundError(f"Progetto {project_id} non trovato")

    file_path = project_dir / file
    if not file_path.exists():
        raise FileNotFoundError(f"File {file} non trovato")

    # Scrivi il file
    file_path.write_text(proposed_text, encoding="utf-8")

    # Commit Git (se il progetto è un repo Git)
    commit_sha = None
    git_dir = project_dir / ".git"
    if git_dir.exists():
        try:
            # Stage il file
            subprocess.run(
                ["git", "add", file],
                cwd=project_dir, check=True, capture_output=True
            )
            # Commit
            timestamp = datetime.now(tz=timezone.utc).strftime("%Y-%m-%d %H:%M:%S UTC")
            message = f"Update {file} via JARVIS\n\n{timestamp}\nCo-Authored-By: JARVIS <jarvis@localhost>"
            result = subprocess.run(
                ["git", "commit", "-m", message],
                cwd=project_dir, check=True, capture_output=True, text=True
            )
            # Estrai SHA
            sha_match = result.stdout.strip().split()[0] if result.stdout else None
            if sha_match and len(sha_match) >= 7:
                commit_sha = sha_match[:7]
        except subprocess.CalledProcessError:
            pass  # Git non configurato o nessuna modifica, non è bloccante

    return {
        "success": True,
        "message": f"File {file} aggiornato con successo.",
        "commit_sha": commit_sha,
    }
