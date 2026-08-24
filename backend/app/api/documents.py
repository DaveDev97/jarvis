"""Endpoint generazione documenti (PPT/DOCX/PDF/XLSX)."""
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel

from app.services import document_generator
from app.services.project_manager import manager

router = APIRouter(prefix="/api/documents", tags=["documents"])


class GenerateDocumentRequest(BaseModel):
    project_id: str
    doc_type: str  # pptx, docx, pdf, xlsx
    summary: str | None = None
    next_steps: str | None = None


class GenerateDocumentResponse(BaseModel):
    success: bool
    filename: str
    path: str


@router.post("/generate", response_model=GenerateDocumentResponse)
def generate_document(req: GenerateDocumentRequest) -> GenerateDocumentResponse:
    """Genera un documento per il progetto (executive summary PPT, report DOCX, ecc.)."""
    # Recupera i dati del progetto
    detail = manager.get(req.project_id)
    if detail is None:
        raise HTTPException(status_code=404, detail=f"Progetto {req.project_id} non trovato")

    # Prepara il context
    context = {
        "project_name": detail.name,
        "todos": [t.model_dump() for t in detail.todos if not t.done],
        "summary": req.summary or f"Progetto {detail.name}: {detail.todo_count} TODO aperti, "
        f"{detail.priority_count} alta priorità.",
        "next_steps": req.next_steps or "Da definire.",
    }

    try:
        out_path = document_generator.generate_document(
            req.project_id, req.doc_type, context
        )
        return GenerateDocumentResponse(
            success=True, filename=out_path.name, path=str(out_path)
        )
    except FileNotFoundError as e:
        raise HTTPException(status_code=404, detail=str(e))
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
    except RuntimeError as e:
        raise HTTPException(status_code=500, detail=str(e))
