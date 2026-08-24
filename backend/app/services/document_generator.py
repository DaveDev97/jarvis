"""Generazione documenti (PPT/DOCX/PDF/XLSX) da dati strutturati del progetto.

Factory pattern: ogni tipo documento ha un generatore dedicato. Il contesto
viene passato come dict con chiavi standard (project_name, todos, summary, ...).
"""
from __future__ import annotations

from datetime import datetime
from pathlib import Path
from typing import Any

from app.config import settings


def generate_ppt(project_id: str, context: dict[str, Any], filename: str | None = None) -> Path:
    """Genera una presentazione PowerPoint executive summary."""
    try:
        from pptx import Presentation
        from pptx.util import Inches, Pt
    except ImportError:
        raise RuntimeError("python-pptx non installato. Rilancia l'installer.")

    root = settings.projects_root_path
    if root is None:
        raise ValueError("PROJECTS_ROOT non impostato")

    project_dir = _find_project_dir(root, project_id)
    prs = Presentation()
    prs.slide_width = Inches(10)
    prs.slide_height = Inches(7.5)

    # Slide 1: Titolo
    slide = prs.slides.add_slide(prs.slide_layouts[0])
    title_shape = slide.shapes.title
    subtitle_shape = slide.placeholders[1]
    title_shape.text = context.get("project_name", project_id)
    subtitle_shape.text = f"Executive Summary\\n{datetime.now().strftime('%d/%m/%Y')}"

    # Slide 2: Summary
    if "summary" in context:
        slide = prs.slides.add_slide(prs.slide_layouts[1])
        title = slide.shapes.title
        body = slide.placeholders[1]
        title.text = "Riepilogo"
        tf = body.text_frame
        tf.text = context["summary"]

    # Slide 3: TODOs
    if "todos" in context and context["todos"]:
        slide = prs.slides.add_slide(prs.slide_layouts[1])
        title = slide.shapes.title
        body = slide.placeholders[1]
        title.text = f"Attività ({len(context['todos'])} aperti)"
        tf = body.text_frame
        for todo in context["todos"][:10]:
            p = tf.add_paragraph()
            p.text = f"• {todo.get('text', '')}"
            p.level = 0

    # Slide 4: Next Steps
    if "next_steps" in context:
        slide = prs.slides.add_slide(prs.slide_layouts[1])
        title = slide.shapes.title
        body = slide.placeholders[1]
        title.text = "Prossimi Passi"
        tf = body.text_frame
        tf.text = context["next_steps"]

    fname = filename or f"summary-{project_id}-{datetime.now().strftime('%Y%m%d')}.pptx"
    out_path = project_dir / fname
    prs.save(str(out_path))
    return out_path


def generate_docx(project_id: str, context: dict[str, Any], filename: str | None = None) -> Path:
    """Genera un documento Word."""
    try:
        from docx import Document
        from docx.shared import Pt
    except ImportError:
        raise RuntimeError("python-docx non installato.")

    root = settings.projects_root_path
    if root is None:
        raise ValueError("PROJECTS_ROOT non impostato")

    project_dir = _find_project_dir(root, project_id)
    doc = Document()

    # Titolo
    doc.add_heading(context.get("project_name", project_id), level=0)
    doc.add_paragraph(f"Generato il {datetime.now().strftime('%d/%m/%Y')}")

    # Summary
    if "summary" in context:
        doc.add_heading("Riepilogo", level=1)
        doc.add_paragraph(context["summary"])

    # TODOs
    if "todos" in context and context["todos"]:
        doc.add_heading("Attività Aperte", level=1)
        for todo in context["todos"]:
            doc.add_paragraph(f"• {todo.get('text', '')}", style="List Bullet")

    # Next Steps
    if "next_steps" in context:
        doc.add_heading("Prossimi Passi", level=1)
        doc.add_paragraph(context["next_steps"])

    fname = filename or f"report-{project_id}-{datetime.now().strftime('%Y%m%d')}.docx"
    out_path = project_dir / fname
    doc.save(str(out_path))
    return out_path


def generate_pdf(project_id: str, context: dict[str, Any], filename: str | None = None) -> Path:
    """Genera un PDF (via ReportLab)."""
    try:
        from reportlab.lib.pagesizes import A4
        from reportlab.lib.styles import getSampleStyleSheet
        from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer
    except ImportError:
        raise RuntimeError("reportlab non installato.")

    root = settings.projects_root_path
    if root is None:
        raise ValueError("PROJECTS_ROOT non impostato")

    project_dir = _find_project_dir(root, project_id)
    fname = filename or f"report-{project_id}-{datetime.now().strftime('%Y%m%d')}.pdf"
    out_path = project_dir / fname

    doc = SimpleDocTemplate(str(out_path), pagesize=A4)
    styles = getSampleStyleSheet()
    story = []

    # Titolo
    story.append(Paragraph(context.get("project_name", project_id), styles["Title"]))
    story.append(Spacer(1, 12))

    # Summary
    if "summary" in context:
        story.append(Paragraph("Riepilogo", styles["Heading1"]))
        story.append(Paragraph(context["summary"], styles["BodyText"]))
        story.append(Spacer(1, 12))

    # TODOs
    if "todos" in context and context["todos"]:
        story.append(Paragraph("Attività Aperte", styles["Heading1"]))
        for todo in context["todos"][:15]:
            story.append(Paragraph(f"• {todo.get('text', '')}", styles["BodyText"]))
        story.append(Spacer(1, 12))

    doc.build(story)
    return out_path


def generate_xlsx(project_id: str, context: dict[str, Any], filename: str | None = None) -> Path:
    """Genera un Excel con i TODO."""
    try:
        from openpyxl import Workbook
    except ImportError:
        raise RuntimeError("openpyxl non installato.")

    root = settings.projects_root_path
    if root is None:
        raise ValueError("PROJECTS_ROOT non impostato")

    project_dir = _find_project_dir(root, project_id)
    fname = filename or f"todos-{project_id}-{datetime.now().strftime('%Y%m%d')}.xlsx"
    out_path = project_dir / fname

    wb = Workbook()
    ws = wb.active
    ws.title = "TODO"
    ws.append(["Priorità", "Testo", "File", "Linea", "Completato"])

    for todo in context.get("todos", []):
        ws.append([
            todo.get("priority", "normal"),
            todo.get("text", ""),
            todo.get("source_file", ""),
            todo.get("line", ""),
            "Sì" if todo.get("done") else "No",
        ])

    wb.save(str(out_path))
    return out_path


def _find_project_dir(root: Path, project_id: str) -> Path:
    """Trova la directory del progetto (case-insensitive, ignora - e _)."""
    normalized = project_id.lower().replace("-", "").replace("_", "")
    for child in root.iterdir():
        if child.is_dir():
            child_norm = child.name.lower().replace("-", "").replace("_", "")
            if child_norm == normalized:
                return child
    raise FileNotFoundError(f"Progetto {project_id} non trovato")


GENERATORS = {
    "pptx": generate_ppt,
    "ppt": generate_ppt,
    "docx": generate_docx,
    "doc": generate_docx,
    "pdf": generate_pdf,
    "xlsx": generate_xlsx,
    "xls": generate_xlsx,
}


def generate_document(
    project_id: str, doc_type: str, context: dict[str, Any], filename: str | None = None
) -> Path:
    """Factory principale: genera un documento del tipo richiesto."""
    ext = doc_type.lower().lstrip(".")
    generator = GENERATORS.get(ext)
    if generator is None:
        raise ValueError(f"Tipo documento {doc_type} non supportato. Usa: {list(GENERATORS.keys())}")
    return generator(project_id, context, filename)
