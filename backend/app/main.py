from __future__ import annotations

from contextlib import asynccontextmanager

import httpx
import qiskit
import qiskit_aer
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api.v1.router import api_router
from app.core.config import settings
from app.db.database import init_db
from app.db.seed_data import seed_all
from app.rag.retriever import rag_index
from app.services.tutor_service import check_gemini_availability


def _detect_active_llm() -> tuple[str, str | None, str | None]:
    if settings.llm_provider == "none":
        return "retrieval_only", None, "LLM synthesis disabled (LLM_PROVIDER=none)."
    if settings.llm_provider in ("gemini", "auto"):
        ok, model_name, err = check_gemini_availability()
        if ok and model_name:
            return "gemini", model_name, None
        if settings.llm_provider == "gemini":
            return "retrieval_only", None, err
    if settings.llm_provider in ("auto", "ollama"):
        try:
            r = httpx.get(f"{settings.ollama_base_url}/api/tags", timeout=1.5)
            if r.status_code == 200:
                return "ollama", settings.ollama_model, None
        except Exception:
            pass
        return "retrieval_only", None, "Neither Gemini API nor local Ollama is currently available."
    return "retrieval_only", None, "GEMINI_API_KEY is not configured in backend/.env"


@asynccontextmanager
async def lifespan(_app: FastAPI):
    init_db()
    seed_all()
    yield


app = FastAPI(
    title=settings.app_name,
    version=settings.app_version,
    description="QCTutor — AI-Powered Interactive Quantum Computing Learning and Simulation Platform API",
    lifespan=lifespan,
    docs_url="/docs",
    redoc_url="/redoc",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get(f"{settings.api_v1_prefix}/health", tags=["Health"])
def health_check():
    active_provider, active_model, status_detail = _detect_active_llm()
    return {
        "status": "ok",
        "app": settings.app_name,
        "version": settings.app_version,
        "qiskit_version": qiskit.__version__,
        "qiskit_aer_version": qiskit_aer.__version__,
        "database_mode": settings.database_mode,
        "llm_configured": active_provider != "retrieval_only",
        "llm_provider": active_provider,
        "llm_model": active_model,
        "llm_status_detail": status_detail,
        "embedding_model": settings.embedding_model,
        "vector_store": "faiss",
        "rag_chunks_indexed": rag_index.chunk_count,
        "rag_embedding_dim": rag_index.embedding_dim,
    }


app.include_router(api_router, prefix=settings.api_v1_prefix)
