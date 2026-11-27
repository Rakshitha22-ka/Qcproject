from __future__ import annotations

import json
import uuid
from typing import Any, Dict, Literal, Optional

from fastapi import APIRouter, Depends, HTTPException
from fastapi.responses import StreamingResponse
from pydantic import BaseModel, Field

from app.core.config import settings
from app.core.security import get_current_user, get_current_user_optional, tutor_rate_limiter
from app.db.database import db_session, parse_json_col, utc_now_iso
from app.rag.retriever import rag_index
from app.schemas.quantum import CircuitDefinition, SimulationResponse
from app.services.tutor_service import explain_circuit_with_rag, generate_tutor_reply, stream_tutor_reply

router = APIRouter(prefix="/tutor", tags=["AI Quantum Tutor & RAG"])

TutorMode = Literal[
    "simply",
    "step_by_step",
    "example",
    "mathematics",
    "circuit",
    "practice_question",
    "beginner",
    "intermediate",
    "advanced",
    "mathematical",
    "examples",
]


class RetrieveRequest(BaseModel):
    query: str = Field(..., min_length=2, max_length=600)
    top_k: int = Field(default=5, ge=1, le=10)


class CreateConversationRequest(BaseModel):
    title: str = Field(default="New Quantum Discussion", max_length=140)
    mode: TutorMode = "simply"


class ChatRequest(BaseModel):
    conversation_id: Optional[str] = None
    message: str = Field(..., min_length=1, max_length=2000)
    mode: TutorMode = "simply"
    context: Optional[Dict[str, Any]] = None


class ExplainCircuitRequest(BaseModel):
    circuit: CircuitDefinition
    simulation: Optional[SimulationResponse] = None
    mode: TutorMode = "simply"


@router.post("/retrieve")
def retrieve_knowledge(payload: RetrieveRequest):
    chunks = rag_index.retrieve(payload.query, top_k=payload.top_k)
    return {
        "query": payload.query,
        "llm_configured": settings.is_llm_configured,
        "embedding_model": settings.embedding_model,
        "results": [
            {
                "chunk_id": c.chunk_id,
                "source_slug": c.source_slug,
                "source_title": c.source_title,
                "source_path": c.source_path,
                "source_url": c.source_url,
                "topic": c.topic,
                "heading": c.heading,
                "content": c.content,
                "page_number": c.page_number,
                "similarity": c.similarity,
                "semantic_score": c.semantic_score,
                "lexical_score": c.lexical_score,
            }
            for c in chunks
        ],
    }


@router.get("/conversations")
def list_conversations(user: dict = Depends(get_current_user)):
    with db_session() as conn:
        rows = conn.execute(
            "SELECT * FROM tutor_conversations WHERE user_id = ? ORDER BY updated_at DESC",
            (user["id"],),
        ).fetchall()
    return {"conversations": [dict(r) for r in rows]}


@router.post("/conversations")
def create_conversation(payload: CreateConversationRequest, user: dict = Depends(get_current_user)):
    cid = str(uuid.uuid4())
    now = utc_now_iso()
    with db_session() as conn:
        conn.execute(
            "INSERT INTO tutor_conversations (id, user_id, title, mode, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?)",
            (cid, user["id"], payload.title.strip() or "New Quantum Discussion", payload.mode, now, now),
        )
        row = conn.execute("SELECT * FROM tutor_conversations WHERE id = ?", (cid,)).fetchone()
    return {"conversation": dict(row)}


@router.get("/conversations/{conversation_id}")
def get_conversation(conversation_id: str, user: dict = Depends(get_current_user)):
    with db_session() as conn:
        conv = conn.execute(
            "SELECT * FROM tutor_conversations WHERE id = ? AND user_id = ?",
            (conversation_id, user["id"]),
        ).fetchone()
        if not conv:
            raise HTTPException(status_code=404, detail="Conversation not found.")
        msgs = conn.execute(
            "SELECT * FROM tutor_messages WHERE conversation_id = ? ORDER BY created_at ASC",
            (conversation_id,),
        ).fetchall()
    return {
        "conversation": dict(conv),
        "messages": [
            {
                "id": m["id"],
                "role": m["role"],
                "content": m["content"],
                "mode": m["mode"],
                "citations": parse_json_col(m["citations_json"], []),
                "suggested_circuit": parse_json_col(m["suggested_circuit_json"], None),
                "generation_mode": m["generation_mode"],
                "created_at": m["created_at"],
            }
            for m in msgs
        ],
    }


@router.delete("/conversations/{conversation_id}")
def delete_conversation(conversation_id: str, user: dict = Depends(get_current_user)):
    with db_session() as conn:
        cur = conn.execute(
            "DELETE FROM tutor_conversations WHERE id = ? AND user_id = ?",
            (conversation_id, user["id"]),
        )
        if cur.rowcount == 0:
            raise HTTPException(status_code=404, detail="Conversation not found.")
    return {"message": "Conversation deleted."}


@router.post("/chat", dependencies=[Depends(tutor_rate_limiter)])
def chat_with_tutor(
    payload: ChatRequest,
    user: Optional[dict] = Depends(get_current_user_optional),
):
    history = []
    conv_id = payload.conversation_id
    now = utc_now_iso()

    if user and conv_id:
        with db_session() as conn:
            conv = conn.execute(
                "SELECT * FROM tutor_conversations WHERE id = ? AND user_id = ?",
                (conv_id, user["id"]),
            ).fetchone()
            if not conv:
                raise HTTPException(status_code=404, detail="Conversation not found.")
            prev = conn.execute(
                "SELECT role, content FROM tutor_messages WHERE conversation_id = ? ORDER BY created_at ASC",
                (conv_id,),
            ).fetchall()
            history = [dict(r) for r in prev]

    reply = generate_tutor_reply(
        payload.message,
        mode=payload.mode,
        history=history,
        context=payload.context,
    )

    if user:
        with db_session() as conn:
            if not conv_id:
                conv_id = str(uuid.uuid4())
                title = payload.message.strip()[:56] + ("..." if len(payload.message.strip()) > 56 else "")
                conn.execute(
                    "INSERT INTO tutor_conversations (id, user_id, title, mode, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?)",
                    (conv_id, user["id"], title or "Quantum Question", payload.mode, now, now),
                )
            else:
                conn.execute(
                    "UPDATE tutor_conversations SET mode = ?, updated_at = ? WHERE id = ?",
                    (payload.mode, now, conv_id),
                )

            user_msg_id = str(uuid.uuid4())
            asst_msg_id = str(uuid.uuid4())
            conn.execute(
                """
                INSERT INTO tutor_messages (id, conversation_id, role, content, mode, citations_json, suggested_circuit_json, generation_mode, created_at)
                VALUES (?, ?, 'user', ?, ?, '[]', NULL, 'user_input', ?)
                """,
                (user_msg_id, conv_id, payload.message, payload.mode, now),
            )
            conn.execute(
                """
                INSERT INTO tutor_messages (id, conversation_id, role, content, mode, citations_json, suggested_circuit_json, generation_mode, created_at)
                VALUES (?, ?, 'assistant', ?, ?, ?, ?, ?, ?)
                """,
                (
                    asst_msg_id,
                    conv_id,
                    reply["content"],
                    payload.mode,
                    json.dumps(reply["citations"]),
                    json.dumps(reply["suggested_circuit"]) if reply["suggested_circuit"] else None,
                    reply["generation_mode"],
                    utc_now_iso(),
                ),
            )

    return {
        "conversation_id": conv_id,
        "llm_configured": settings.is_llm_configured,
        "llm_provider": reply.get("llm_provider", "none"),
        "llm_error": reply.get("llm_error"),
        "generation_mode": reply["generation_mode"],
        "content": reply["content"],
        "citations": reply["citations"],
        "suggested_circuit": reply["suggested_circuit"],
    }


def _save_chat_turn(
    user_id: str,
    conv_id: Optional[str],
    message: str,
    mode: str,
    reply: Dict[str, Any],
) -> str:
    now = utc_now_iso()
    with db_session() as conn:
        if not conv_id:
            conv_id = str(uuid.uuid4())
            title = message.strip()[:56] + ("..." if len(message.strip()) > 56 else "")
            conn.execute(
                "INSERT INTO tutor_conversations (id, user_id, title, mode, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?)",
                (conv_id, user_id, title or "Quantum Question", mode, now, now),
            )
        else:
            conn.execute(
                "UPDATE tutor_conversations SET mode = ?, updated_at = ? WHERE id = ?",
                (mode, now, conv_id),
            )

        conn.execute(
            """
            INSERT INTO tutor_messages (id, conversation_id, role, content, mode, citations_json, suggested_circuit_json, generation_mode, created_at)
            VALUES (?, ?, 'user', ?, ?, '[]', NULL, 'user_input', ?)
            """,
            (str(uuid.uuid4()), conv_id, message, mode, now),
        )
        conn.execute(
            """
            INSERT INTO tutor_messages (id, conversation_id, role, content, mode, citations_json, suggested_circuit_json, generation_mode, created_at)
            VALUES (?, ?, 'assistant', ?, ?, ?, ?, ?, ?)
            """,
            (
                str(uuid.uuid4()),
                conv_id,
                reply["content"],
                mode,
                json.dumps(reply.get("citations", [])),
                json.dumps(reply["suggested_circuit"]) if reply.get("suggested_circuit") else None,
                reply["generation_mode"],
                utc_now_iso(),
            ),
        )
    return conv_id


@router.post("/chat/stream", dependencies=[Depends(tutor_rate_limiter)])
def stream_chat_with_tutor(
    payload: ChatRequest,
    user: Optional[dict] = Depends(get_current_user_optional),
):
    history = []
    conv_id = payload.conversation_id

    if user and conv_id:
        with db_session() as conn:
            conv = conn.execute(
                "SELECT * FROM tutor_conversations WHERE id = ? AND user_id = ?",
                (conv_id, user["id"]),
            ).fetchone()
            if not conv:
                raise HTTPException(status_code=404, detail="Conversation not found.")
            prev = conn.execute(
                "SELECT role, content FROM tutor_messages WHERE conversation_id = ? ORDER BY created_at ASC",
                (conv_id,),
            ).fetchall()
            history = [dict(r) for r in prev]

    def _event_stream():
        nonlocal conv_id
        for event in stream_tutor_reply(
            payload.message,
            mode=payload.mode,
            history=history,
            context=payload.context,
        ):
            if event.get("type") == "done":
                if user:
                    conv_id = _save_chat_turn(
                        user_id=user["id"],
                        conv_id=conv_id,
                        message=payload.message,
                        mode=payload.mode,
                        reply=event,
                    )
                event["conversation_id"] = conv_id
            yield f"data: {json.dumps(event)}\n\n"

    return StreamingResponse(
        _event_stream(),
        media_type="text/event-stream",
        headers={
            "Cache-Control": "no-cache",
            "Connection": "keep-alive",
            "X-Accel-Buffering": "no",
        },
    )


@router.post("/explain-circuit", dependencies=[Depends(tutor_rate_limiter)])
def explain_circuit(payload: ExplainCircuitRequest):
    result = explain_circuit_with_rag(
        circuit=payload.circuit,
        simulation=payload.simulation,
        mode=payload.mode,
    )
    result["llm_configured"] = settings.is_llm_configured
    return result
