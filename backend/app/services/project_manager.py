"""Gestione multi-progetto: scan cartelle, ingestion, TODO, contesto per LLM.

Convenzione: PROJECTS_ROOT contiene una sottocartella per ogni progetto.
Ogni sottocartella è un progetto; i suoi file (md/txt/pdf/docx...) vengono
convertiti in Markdown e indicizzati.
"""
from __future__ import annotations

import re
from datetime import datetime, timezone
from pathlib import Path

from app.config import settings
from app.models import Project, ProjectDetail, Todo
from app.services import document_processor as dp
from app.services.search_index import index
from app.services.todo_extractor import extract_todos


def _slug(name: str) -> str:
    return re.sub(r"[^a-z0-9]+", "-", name.lower()).strip("-")


class ProjectManager:
    def __init__(self) -> None:
        self._projects: dict[str, ProjectDetail] = {}

    # -- scan / ingestion ------------------------------------------------------
    def refresh(self) -> list[Project]:
        root = settings.projects_root_path
        self._projects.clear()
        if root is None:
            return []
        for child in sorted(root.iterdir()):
            if child.is_dir() and not child.name.startswith("."):
                self._ingest_project(child)
        return self.list_projects()

    def _ingest_project(self, folder: Path) -> None:
        pid = _slug(folder.name)
        index.clear_project(pid)

        todos: list[Todo] = []
        files: list[str] = []
        latest = 0.0

        for path in sorted(folder.rglob("*")):
            if not path.is_file() or not dp.is_supported(path):
                continue
            md = dp.to_markdown(path)
            if md is None:
                continue
            rel = str(path.relative_to(folder))
            files.append(rel)
            index.add_document(pid, rel, md)
            todos.extend(extract_todos(md, rel))
            try:
                latest = max(latest, path.stat().st_mtime)
            except OSError:
                pass

        open_todos = [t for t in todos if not t.done]
        detail = ProjectDetail(
            id=pid,
            name=folder.name,
            path=str(folder),
            status="active",
            doc_count=len(files),
            todo_count=len(open_todos),
            priority_count=len([t for t in open_todos if t.priority == "high"]),
            last_updated=(
                datetime.fromtimestamp(latest, tz=timezone.utc).isoformat()
                if latest else None
            ),
            todos=todos,
            files=files,
        )
        self._projects[pid] = detail

    # -- query -----------------------------------------------------------------
    def list_projects(self) -> list[Project]:
        return [Project(**p.model_dump(exclude={"todos", "files"}))
                for p in self._projects.values()]

    def get(self, pid: str) -> ProjectDetail | None:
        return self._projects.get(pid)

    def build_context(self, query: str, project_id: str | None) -> tuple[str, list[str]]:
        """Costruisce il contesto per l'LLM tramite ricerca semantica leggera."""
        chunks = index.search(query, project_id=project_id, top_k=6)
        sources = sorted({f"{c.project_id}/{c.file}" for c in chunks})

        parts: list[str] = []
        # Sintesi TODO (utile per query di stato/overview)
        targets = ([self._projects[project_id]] if project_id and project_id in self._projects
                   else list(self._projects.values()))
        for p in targets:
            open_todos = [t for t in p.todos if not t.done]
            if not open_todos:
                continue
            lines = "\n".join(
                f"  - [{t.priority}] {t.text} ({t.source_file}:{t.line})"
                for t in open_todos[:15]
            )
            parts.append(f"## Progetto: {p.name} — {len(open_todos)} TODO aperti\n{lines}")

        # Estratti rilevanti dai documenti
        for c in chunks:
            parts.append(f"## Estratto {c.project_id}/{c.file}\n{c.text[:800]}")

        return "\n\n".join(parts), sources


manager = ProjectManager()
