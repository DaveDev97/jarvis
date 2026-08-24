"""Conversione documenti -> Markdown (MarkItDown) con cache per hash.

.md / .txt vengono letti nativamente. PDF/DOCX/XLSX/PPTX passano da MarkItDown
se disponibile; in caso contrario vengono saltati con un avviso.
"""
from __future__ import annotations

import hashlib
from pathlib import Path

# MarkItDown è opzionale a runtime: se non c'è, gestiamo solo md/txt.
try:
    from markitdown import MarkItDown  # type: ignore

    _MD = MarkItDown()
except Exception:  # pragma: no cover
    _MD = None

NATIVE_EXT = {".md", ".markdown", ".txt"}
CONVERTIBLE_EXT = {".pdf", ".docx", ".doc", ".xlsx", ".pptx", ".html", ".htm"}

_cache: dict[str, str] = {}  # file_hash -> markdown


def _file_hash(path: Path) -> str:
    h = hashlib.sha256()
    h.update(str(path).encode())
    try:
        h.update(str(path.stat().st_mtime_ns).encode())
    except OSError:
        pass
    return h.hexdigest()


def to_markdown(path: Path) -> str | None:
    """Restituisce il contenuto Markdown del file, o None se non gestibile."""
    key = _file_hash(path)
    if key in _cache:
        return _cache[key]

    ext = path.suffix.lower()
    text: str | None = None

    if ext in NATIVE_EXT:
        try:
            text = path.read_text(encoding="utf-8", errors="replace")
        except OSError:
            text = None
    elif ext in CONVERTIBLE_EXT and _MD is not None:
        try:
            text = _MD.convert(str(path)).text_content
        except Exception:
            text = None

    if text is not None:
        _cache[key] = text
    return text


def is_supported(path: Path) -> bool:
    ext = path.suffix.lower()
    if ext in NATIVE_EXT:
        return True
    return ext in CONVERTIBLE_EXT and _MD is not None
