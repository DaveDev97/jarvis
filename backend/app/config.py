"""Configurazione applicativa: caricata da jarvis/.env."""
from pathlib import Path
from pydantic_settings import BaseSettings, SettingsConfigDict

# jarvis/.env  (config.py -> app -> backend -> jarvis)
_ENV_PATH = Path(__file__).resolve().parents[2] / ".env"


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=str(_ENV_PATH),
        env_file_encoding="utf-8",
        extra="ignore",
    )

    # Cloud LLM
    anthropic_api_key: str = ""
    claude_model_medium: str = "claude-haiku-4-5-20251001"
    claude_model_complex: str = "claude-sonnet-4-6"

    # Progetti: cartella che contiene una sottocartella per progetto
    projects_root: str = ""

    # Voice / local LLM (opzionali)
    whisper_model: str = "base"
    use_local_llm: bool = False
    llama_model_path: str = ""

    @property
    def projects_root_path(self) -> Path | None:
        if not self.projects_root:
            return None
        p = Path(self.projects_root).expanduser()
        return p if p.exists() else None


settings = Settings()
