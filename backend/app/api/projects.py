"""Endpoint progetti: lista, dettaglio, refresh."""
from fastapi import APIRouter, HTTPException

from app.models import Project, ProjectDetail
from app.services.project_manager import manager

router = APIRouter(prefix="/api/projects", tags=["projects"])


@router.get("", response_model=list[Project])
def list_projects() -> list[Project]:
    projects = manager.list_projects()
    if not projects:
        projects = manager.refresh()
    return projects


@router.post("/refresh", response_model=list[Project])
def refresh_projects() -> list[Project]:
    return manager.refresh()


@router.get("/{project_id}", response_model=ProjectDetail)
def get_project(project_id: str) -> ProjectDetail:
    detail = manager.get(project_id)
    if detail is None:
        raise HTTPException(status_code=404, detail="Progetto non trovato")
    return detail
