"""Endpoint query: risposta testuale (cross-project o su singolo progetto)."""
from fastapi import APIRouter

from app.models import QueryRequest, QueryResponse
from app.services import workflow_orchestrator
from app.services.project_manager import manager

router = APIRouter(prefix="/api", tags=["query"])


@router.post("/query")
def query(req: QueryRequest) -> dict:
    """Risponde a una query con orchestrazione workflow (può proporre azioni)."""
    # Assicura che i progetti siano caricati
    if not manager.list_projects():
        manager.refresh()

    context, sources = manager.build_context(req.query, req.project_id)
    result = workflow_orchestrator.orchestrate_query(req.query, context)

    return {
        "answer": result["answer"],
        "model": result["model"],
        "sources": sources,
        "action": result.get("action"),  # Azione strutturata (edit, doc gen, draft) o None
    }


@router.get("/engine-status")
def engine_status() -> dict:
    return llm_router.engine_status()
