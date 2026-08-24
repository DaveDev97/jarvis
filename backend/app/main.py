"""JARVIS backend — FastAPI entrypoint."""
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api import documents, edits, projects, query, voice
from app.services.project_manager import manager

app = FastAPI(title="JARVIS PM Assistant", version="0.1.0")

# Il frontend gira su Vite (5173) o dentro Electron.
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://127.0.0.1:5173", "app://."],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(documents.router)
app.include_router(edits.router)
app.include_router(projects.router)
app.include_router(query.router)
app.include_router(voice.router)


@app.on_event("startup")
def _startup() -> None:
    # Primo scan dei progetti (non blocca se PROJECTS_ROOT non è impostato)
    manager.refresh()


@app.get("/api/health")
def health() -> dict:
    return {"status": "ok", "projects": len(manager.list_projects())}
