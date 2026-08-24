"""Estrazione TODO / next step dai documenti Markdown (regex, offline)."""
from __future__ import annotations

import re

from app.models import Todo

# Pattern che indicano un action item
_CHECKBOX = re.compile(r"^\s*[-*]\s*\[( |x|X)\]\s+(.*)")
_KEYWORDS = re.compile(
    r"\b(TODO|TO-DO|FIXME|TBD|action item|next step|da fare|todo)\b[:\-\s]+(.*)",
    re.IGNORECASE,
)
_HIGH = re.compile(r"\b(urgent|asap|urgente|critico|critical|high|alta|blocca|blocker)\b", re.IGNORECASE)
_LOW = re.compile(r"\b(nice to have|opzionale|optional|low|bassa|someday)\b", re.IGNORECASE)


def _priority(text: str) -> str:
    if _HIGH.search(text) or text.count("!") >= 2:
        return "high"
    if _LOW.search(text):
        return "low"
    return "normal"


def extract_todos(markdown: str, source_file: str) -> list[Todo]:
    todos: list[Todo] = []
    for i, line in enumerate(markdown.splitlines(), start=1):
        # Salta gli heading Markdown (es. "# TODO — ...") per evitare falsi TODO
        if line.lstrip().startswith("#"):
            continue

        m = _CHECKBOX.match(line)
        if m:
            done = m.group(1).lower() == "x"
            text = m.group(2).strip()
            if text:
                todos.append(
                    Todo(text=text, source_file=source_file, line=i,
                         done=done, priority=_priority(text))
                )
            continue

        m = _KEYWORDS.search(line)
        if m:
            text = m.group(2).strip() or line.strip()
            todos.append(
                Todo(text=text, source_file=source_file, line=i,
                     done=False, priority=_priority(text))
            )
    return todos
