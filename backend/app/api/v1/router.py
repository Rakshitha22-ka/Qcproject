from __future__ import annotations

from fastapi import APIRouter

from app.api.v1 import auth, challenges, circuits, learning, progress, quantum, quizzes, tutor

api_router = APIRouter()
api_router.include_router(auth.router)
api_router.include_router(quantum.router)
api_router.include_router(circuits.router)
api_router.include_router(learning.router)
api_router.include_router(quizzes.router)
api_router.include_router(challenges.router)
api_router.include_router(tutor.router)
api_router.include_router(progress.router)
