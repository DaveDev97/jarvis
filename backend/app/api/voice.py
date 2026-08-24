"""Endpoint voce: trascrizione via Whisper locale (opzionale).

Se openai-whisper non è installato, ritorna 501 con istruzioni. Il frontend
gestisce comunque la visualizzazione audio e l'input testuale.
"""
import tempfile
from pathlib import Path

from fastapi import APIRouter, HTTPException, UploadFile, File

from app.config import settings

router = APIRouter(prefix="/api/voice", tags=["voice"])

_model = None


def _get_model():
    global _model
    if _model is not None:
        return _model
    try:
        import whisper  # type: ignore

        _model = whisper.load_model(settings.whisper_model)
        return _model
    except Exception:
        return None


@router.get("/available")
def voice_available() -> dict:
    try:
        import whisper  # noqa: F401

        return {"available": True, "model": settings.whisper_model}
    except Exception:
        return {"available": False, "model": None}


@router.post("/transcribe")
async def transcribe(audio: UploadFile = File(...)) -> dict:
    model = _get_model()
    if model is None:
        raise HTTPException(
            status_code=501,
            detail="Whisper non installato. Rilancia l'installer con -WithVoice.",
        )
    suffix = Path(audio.filename or "audio.webm").suffix or ".webm"
    with tempfile.NamedTemporaryFile(delete=False, suffix=suffix) as tmp:
        tmp.write(await audio.read())
        tmp_path = tmp.name
    try:
        result = model.transcribe(tmp_path, language="it")
        return {"text": result.get("text", "").strip()}
    finally:
        Path(tmp_path).unlink(missing_ok=True)
