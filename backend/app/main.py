from __future__ import annotations

from contextlib import asynccontextmanager

import qiskit
import qiskit_aer
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api.v1.router import api_router
from app.core.config import settings
from app.db.database import init_db
from app.db.seed_data import seed_all
from app.rag.retriever import rag_index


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
    return {
        "status": "ok",
        "app": settings.app_name,
        "version": settings.app_version,
        "qiskit_version": qiskit.__version__,
        "qiskit_aer_version": qiskit_aer.__version__,
        "database_mode": settings.database_mode,
        "llm_configured": settings.is_llm_configured,
        "llm_model": settings.gemini_model if settings.is_llm_configured else None,
        "rag_chunks_indexed": rag_index.chunk_count,
    }


app.include_router(api_router, prefix=settings.api_v1_prefix)
