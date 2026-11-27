from __future__ import annotations

import uuid
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel

from app.core.security import get_current_user, get_current_user_optional
from app.db.database import db_session, parse_json_col, utc_now_iso
from app.services.personalization import recalculate_user_mastery_and_recommendations

router = APIRouter(prefix="/learning", tags=["Learning Center"])


class CompleteLessonRequest(BaseModel):
    completed: bool = True


@router.get("/topics")
def list_topics():
    with db_session() as conn:
        rows = conn.execute("SELECT * FROM topics ORDER BY order_index ASC").fetchall()
    return {"topics": [dict(r) for r in rows]}


@router.get("/lessons")
def list_lessons(user: Optional[dict] = Depends(get_current_user_optional)):
    with db_session() as conn:
        topics = {r["id"]: dict(r) for r in conn.execute("SELECT * FROM topics ORDER BY order_index ASC").fetchall()}
        lessons = [dict(r) for r in conn.execute("SELECT * FROM lessons ORDER BY order_index ASC").fetchall()]
        completed_ids = set()
        if user:
            completed_ids = {
                r["lesson_id"]
                for r in conn.execute(
                    "SELECT lesson_id FROM lesson_progress WHERE user_id = ? AND completed = 1", (user["id"],)
                ).fetchall()
            }

    formatted = []
    for l in lessons:
        topic = topics.get(l["topic_id"], {})
        formatted.append(
            {
                "id": l["id"],
                "slug": l["slug"],
                "title": l["title"],
                "summary": l["summary"],
                "difficulty": l["difficulty"],
                "estimated_minutes": l["estimated_minutes"],
                "order_index": l["order_index"],
                "topic_id": l["topic_id"],
                "topic_slug": topic.get("slug", ""),
                "topic_title": topic.get("title", ""),
                "completed": l["id"] in completed_ids,
            }
        )
    return {"lessons": formatted, "topics": list(topics.values())}


@router.get("/lessons/{slug}")
def get_lesson(slug: str, user: Optional[dict] = Depends(get_current_user_optional)):
    with db_session() as conn:
        all_lessons = [dict(r) for r in conn.execute("SELECT * FROM lessons ORDER BY order_index ASC").fetchall()]
        idx = next((i for i, l in enumerate(all_lessons) if l["slug"] == slug), None)
        if idx is None:
            raise HTTPException(status_code=404, detail="Lesson not found.")
        lesson = all_lessons[idx]
        topic = dict(conn.execute("SELECT * FROM topics WHERE id = ?", (lesson["topic_id"],)).fetchone())
        completed = False
        if user:
            row = conn.execute(
                "SELECT completed FROM lesson_progress WHERE user_id = ? AND lesson_id = ?",
                (user["id"], lesson["id"]),
            ).fetchone()
            completed = bool(row and row["completed"])

    prev_lesson = (
        {"slug": all_lessons[idx - 1]["slug"], "title": all_lessons[idx - 1]["title"]} if idx > 0 else None
    )
    next_lesson = (
        {"slug": all_lessons[idx + 1]["slug"], "title": all_lessons[idx + 1]["title"]}
        if idx + 1 < len(all_lessons)
        else None
    )

    return {
        "lesson": {
            "id": lesson["id"],
            "slug": lesson["slug"],
            "title": lesson["title"],
            "summary": lesson["summary"],
            "difficulty": lesson["difficulty"],
            "estimated_minutes": lesson["estimated_minutes"],
            "order_index": lesson["order_index"],
            "topic_id": lesson["topic_id"],
            "topic_slug": topic["slug"],
            "topic_title": topic["title"],
            "objectives": parse_json_col(lesson["objectives_json"], []),
            "content_markdown": lesson["content_markdown"],
            "equations": parse_json_col(lesson["equations_json"], []),
            "takeaways": parse_json_col(lesson["takeaways_json"], []),
            "practice_questions": parse_json_col(lesson["practice_questions_json"], []),
            "sample_circuit": parse_json_col(lesson["sample_circuit_json"], None),
            "completed": completed,
            "prev_lesson": prev_lesson,
            "next_lesson": next_lesson,
        }
    }


@router.post("/lessons/{slug}/complete")
def complete_lesson(
    slug: str,
    payload: CompleteLessonRequest,
    user: dict = Depends(get_current_user),
):
    now = utc_now_iso()
    with db_session() as conn:
        lesson = conn.execute("SELECT id FROM lessons WHERE slug = ?", (slug,)).fetchone()
        if not lesson:
            raise HTTPException(status_code=404, detail="Lesson not found.")
        lid = lesson["id"]
        existing = conn.execute(
            "SELECT id FROM lesson_progress WHERE user_id = ? AND lesson_id = ?",
            (user["id"], lid),
        ).fetchone()
        completed_val = 1 if payload.completed else 0
        completed_at = now if payload.completed else None
        if existing:
            conn.execute(
                "UPDATE lesson_progress SET completed = ?, completed_at = ?, updated_at = ? WHERE id = ?",
                (completed_val, completed_at, now, existing["id"]),
            )
        else:
            conn.execute(
                """
                INSERT INTO lesson_progress (id, user_id, lesson_id, completed, completed_at, updated_at)
                VALUES (?, ?, ?, ?, ?, ?)
                """,
                (str(uuid.uuid4()), user["id"], lid, completed_val, completed_at, now),
            )

    personalization = recalculate_user_mastery_and_recommendations(user["id"])
    return {"completed": payload.completed, "personalization": personalization}
