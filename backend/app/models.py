"""Schemi Pydantic per i confini API."""
from pydantic import BaseModel


class Todo(BaseModel):
    text: str
    source_file: str
    line: int
    done: bool = False
    priority: str = "normal"  # high | normal | low


class Project(BaseModel):
    id: str
    name: str
    path: str
    status: str = "active"  # active | on-hold | completed
    doc_count: int = 0
    todo_count: int = 0
    priority_count: int = 0
    last_updated: str | None = None


class ProjectDetail(Project):
    todos: list[Todo] = []
    files: list[str] = []


class QueryRequest(BaseModel):
    query: str
    project_id: str | None = None  # None => cross-project


class QueryResponse(BaseModel):
    answer: str
    model: str
    sources: list[str] = []


class ProposedEdit(BaseModel):
    project_id: str
    file: str
    original: str
    proposed: str
    summary: str


class ApplyEditRequest(BaseModel):
    project_id: str
    file: str
    proposed: str


class ProposeEditResponse(BaseModel):
    project_id: str
    file: str
    original: str
    proposed: str
    diff: str
    summary: str


class ApplyEditResponse(BaseModel):
    success: bool
    message: str
    commit_sha: str | None = None
