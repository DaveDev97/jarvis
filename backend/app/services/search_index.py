"""Indice di ricerca leggero (keyword scoring, zero dipendenze pesanti).

Sufficiente per l'MVP: niente torch/embeddings. Ogni documento è spezzato in
chunk e la ricerca usa overlap di termini + boost sul titolo/nome file.
"""
from __future__ import annotations

import re
from dataclasses import dataclass, field

_WORD = re.compile(r"[a-zA-ZàèéìòùÀÈÉÌÒÙ0-9_]+")


def _tokens(text: str) -> list[str]:
    return [t.lower() for t in _WORD.findall(text)]


@dataclass
class Chunk:
    project_id: str
    file: str
    index: int
    text: str
    tokens: set[str] = field(default_factory=set)


class SearchIndex:
    def __init__(self) -> None:
        self._chunks: list[Chunk] = []

    def clear_project(self, project_id: str) -> None:
        self._chunks = [c for c in self._chunks if c.project_id != project_id]

    def add_document(self, project_id: str, file: str, markdown: str,
                     chunk_chars: int = 1200) -> None:
        paragraphs = re.split(r"\n\s*\n", markdown)
        buf, idx = "", 0
        for para in paragraphs:
            if len(buf) + len(para) > chunk_chars and buf:
                self._store(project_id, file, idx, buf)
                idx += 1
                buf = para
            else:
                buf = f"{buf}\n\n{para}" if buf else para
        if buf.strip():
            self._store(project_id, file, idx, buf)

    def _store(self, project_id: str, file: str, idx: int, text: str) -> None:
        self._chunks.append(
            Chunk(project_id, file, idx, text.strip(), set(_tokens(text)))
        )

    def search(self, query: str, project_id: str | None = None,
               top_k: int = 6) -> list[Chunk]:
        q = set(_tokens(query))
        if not q:
            return []
        scored: list[tuple[float, Chunk]] = []
        for c in self._chunks:
            if project_id and c.project_id != project_id:
                continue
            overlap = len(q & c.tokens)
            if overlap == 0:
                continue
            score = overlap / (len(q) ** 0.5)
            if any(t in c.file.lower() for t in q):
                score += 1.0  # boost se il nome file matcha
            scored.append((score, c))
        scored.sort(key=lambda x: x[0], reverse=True)
        return [c for _, c in scored[:top_k]]


index = SearchIndex()
