"""Endpoint per proporre e applicare modifiche ai file MD."""
from fastapi import APIRouter, HTTPException

from app.models import ApplyEditRequest, ApplyEditResponse, ProposeEditResponse
from app.services import md_editor

router = APIRouter(prefix="/api/edits", tags=["edits"])


@router.post("/propose", response_model=ProposeEditResponse)
def propose_edit(project_id: str, file: str, proposed: str, summary: str) -> ProposeEditResponse:
    """Propone una modifica a un file MD, restituendo il diff per approvazione."""
    try:
        result = md_editor.propose_edit(project_id, file, proposed, summary)
        return ProposeEditResponse(**result)
    except FileNotFoundError as e:
        raise HTTPException(status_code=404, detail=str(e))
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))


@router.post("/apply", response_model=ApplyEditResponse)
def apply_edit(req: ApplyEditRequest) -> ApplyEditResponse:
    """Applica la modifica proposta: scrive il file e fa commit Git."""
    try:
        result = md_editor.apply_edit(req.project_id, req.file, req.proposed)
        return ApplyEditResponse(**result)
    except FileNotFoundError as e:
        raise HTTPException(status_code=404, detail=str(e))
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
