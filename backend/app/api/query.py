"""Endpoint query: risposta testuale (cross-project o su singolo progetto)."""
from fastapi import APIRouter

from app.models import QueryRequest, QueryResponse
from app.services import llm_router
from app.services.project_manager import manager

router = APIRouter(prefix="/api", tags=["query"])


@router.post("/query", response_model=QueryResponse)
def query(req: QueryRequest) -> QueryResponse:
    # Assicura che i progetti siano caricati
    if not manager.list_projects():
        manager.refresh()

    context, sources = manager.build_context(req.query, req.project_id)
    result = llm_router.answer(req.query, context)
    return QueryResponse(answer=result["answer"], model=result["model"], sources=sources)


@router.get("/engine-status")
def engine_status() -> dict:
    return llm_router.engine_status()
