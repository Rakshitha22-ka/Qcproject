from __future__ import annotations

import os
from dataclasses import dataclass
from pathlib import Path
from typing import List

from dotenv import load_dotenv

BASE_DIR = Path(__file__).resolve().parents[2]
load_dotenv(BASE_DIR / ".env")


@dataclass(frozen=True)
class Settings:
    app_name: str = "QCTutor API"
    app_version: str = "2.0.0"
    api_v1_prefix: str = "/api/v1"

    # Database & Auth
    supabase_url: str = os.getenv("SUPABASE_URL", "").strip()
    supabase_anon_key: str = os.getenv("SUPABASE_ANON_KEY", "").strip()
    supabase_service_role_key: str = os.getenv("SUPABASE_SERVICE_ROLE_KEY", "").strip()
    supabase_jwt_secret: str = os.getenv("SUPABASE_JWT_SECRET", "").strip()
    local_db_path: Path = Path(os.getenv("LOCAL_DB_PATH", str(BASE_DIR / "data" / "qctutor.db")))
    jwt_secret: str = os.getenv("JWT_SECRET", "qctutor-local-dev-secret-change-in-production")
    jwt_algorithm: str = "HS256"
    jwt_expire_minutes: int = int(os.getenv("JWT_EXPIRE_MINUTES", "1440"))

    # LLM / AI Tutor Providers
    llm_provider: str = os.getenv("LLM_PROVIDER", "auto").strip().lower()
    gemini_api_key: str = os.getenv("GEMINI_API_KEY", "").strip()
    gemini_model: str = os.getenv("GEMINI_MODEL", "gemini-2.5-flash").strip()
    ollama_base_url: str = os.getenv("OLLAMA_BASE_URL", "http://127.0.0.1:11434").strip().rstrip("/")
    ollama_model: str = os.getenv("OLLAMA_MODEL", "llama3.2:1b").strip()
    ollama_timeout: float = float(os.getenv("OLLAMA_TIMEOUT", "90"))

    # RAG Embeddings & Vector Store
    embedding_model: str = os.getenv("EMBEDDING_MODEL", "BAAI/bge-small-en-v1.5").strip()
    faiss_index_path: Path = Path(os.getenv("FAISS_INDEX_PATH", str(BASE_DIR / "data" / "qctutor_rag.faiss")))
    fastembed_cache_path: Path = Path(os.getenv("FASTEMBED_CACHE_PATH", str(BASE_DIR / "data" / "fastembed_cache")))

    # CORS
    frontend_url: str = os.getenv("FRONTEND_URL", "http://localhost:3000").strip()

    # Quantum Resource Limits
    max_qubits: int = 8
    max_clbits: int = 8
    max_columns: int = 64
    max_operations: int = 256
    max_shots: int = 8192
    default_shots: int = 1024

    # Rate limits (per IP/user per minute)
    simulation_rate_limit: int = int(os.getenv("SIMULATION_RATE_LIMIT", "120"))
    tutor_rate_limit: int = int(os.getenv("TUTOR_RATE_LIMIT", "30"))

    @property
    def cors_origins(self) -> List[str]:
        origins = [
            "http://localhost:3000",
            "http://127.0.0.1:3000",
        ]
        if self.frontend_url and self.frontend_url not in origins:
            origins.append(self.frontend_url)
        extra = os.getenv("CORS_ORIGINS", "")
        for item in extra.split(","):
            cleaned = item.strip()
            if cleaned and cleaned not in origins:
                origins.append(cleaned)
        return origins

    @property
    def is_supabase_configured(self) -> bool:
        return bool(self.supabase_url and (self.supabase_service_role_key or self.supabase_anon_key))

    @property
    def database_mode(self) -> str:
        return "supabase" if self.is_supabase_configured else "sqlite_local"

    @property
    def is_gemini_configured(self) -> bool:
        return bool(self.gemini_api_key)

    @property
    def is_llm_configured(self) -> bool:
        return self.is_gemini_configured or self.llm_provider in ("auto", "ollama")


settings = Settings()
