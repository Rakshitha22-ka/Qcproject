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
    app_version: str = "1.0.0"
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

    # LLM / AI Tutor
    gemini_api_key: str = os.getenv("GEMINI_API_KEY", "").strip()
    gemini_model: str = os.getenv("GEMINI_MODEL", "gemini-2.5-flash").strip()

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
    def is_llm_configured(self) -> bool:
        return bool(self.gemini_api_key)


settings = Settings()
