from __future__ import annotations

import uuid
from typing import List, Optional

from fastapi import APIRouter, Depends, HTTPException, Query
from pydantic import BaseModel, Field

from app.core.security import get_current_user, get_current_user_optional
from app.db.database import db_session, parse_json_col, utc_now_iso
from app.services.personalization import recalculate_user_mastery_and_recommendations

router = APIRouter(prefix="/quizzes", tags=["Quizzes"])


class AnswerItem(BaseModel):
    question_id: str
    selected_option_index: int = Field(..., ge=0, le=10)


class SubmitQuizRequest(BaseModel):
    difficulty: str = "all"
    answers: List[AnswerItem] = Field(..., min_length=1)


@router.get("")
def list_quizzes(user: Optional[dict] = Depends(get_current_user_optional)):
    with db_session() as conn:
        topics = [dict(r) for r in conn.execute("SELECT * FROM topics ORDER BY order_index ASC").fetchall()]
        questions = [dict(r) for r in conn.execute("SELECT topic_id, difficulty FROM quiz_questions").fetchall()]
        attempts = []
        if user:
            attempts = [
                dict(r)
                for r in conn.execute(
                    "SELECT topic_id, percentage, completed_at FROM quiz_attempts WHERE user_id = ? ORDER BY completed_at DESC",
                    (user["id"],),
                ).fetchall()
            ]

    quizzes = []
    for t in topics:
        t_qs = [q for q in questions if q["topic_id"] == t["id"]]
        t_atts = [a for a in attempts if a["topic_id"] == t["id"]]
        quizzes.append(
            {
                "topic_id": t["id"],
                "topic_slug": t["slug"],
                "title": t["title"],
                "description": t["description"],
                "difficulty": t["difficulty"],
                "question_count": len(t_qs),
                "attempts_count": len(t_atts),
                "best_percentage": max((a["percentage"] for a in t_atts), default=None),
                "latest_percentage": t_atts[0]["percentage"] if t_atts else None,
            }
        )
    return {"quizzes": quizzes}


@router.get("/attempts/history")
def quiz_history(user: dict = Depends(get_current_user)):
    with db_session() as conn:
        rows = conn.execute(
            """
            SELECT qa.*, t.slug AS topic_slug, t.title AS topic_title
            FROM quiz_attempts qa
            JOIN topics t ON qa.topic_id = t.id
            WHERE qa.user_id = ?
            ORDER BY qa.completed_at DESC
            """,
            (user["id"],),
        ).fetchall()
    return {"attempts": [dict(r) for r in rows]}


@router.get("/attempts/{attempt_id}")
def get_attempt_detail(attempt_id: str, user: dict = Depends(get_current_user)):
    with db_session() as conn:
        att = conn.execute(
            """
            SELECT qa.*, t.slug AS topic_slug, t.title AS topic_title
            FROM quiz_attempts qa
            JOIN topics t ON qa.topic_id = t.id
            WHERE qa.id = ? AND qa.user_id = ?
            """,
            (attempt_id, user["id"]),
        ).fetchone()
        if not att:
            raise HTTPException(status_code=404, detail="Quiz attempt not found.")
        answers = conn.execute(
            """
            SELECT ans.*, q.question_text, q.options_json, q.correct_option_index, q.explanation, q.difficulty
            FROM quiz_answers ans
            JOIN quiz_questions q ON ans.question_id = q.id
            WHERE ans.attempt_id = ?
            ORDER BY q.order_index ASC
            """,
            (attempt_id,),
        ).fetchall()

    formatted_answers = [
        {
            "question_id": a["question_id"],
            "question_text": a["question_text"],
            "options": parse_json_col(a["options_json"], []),
            "selected_option_index": a["selected_option_index"],
            "correct_option_index": a["correct_option_index"],
            "is_correct": bool(a["is_correct"]),
            "explanation": a["explanation"],
            "difficulty": a["difficulty"],
        }
        for a in answers
    ]
    return {"attempt": dict(att), "answers": formatted_answers}


@router.get("/{topic_slug}")
def get_quiz_questions(
    topic_slug: str,
    difficulty: str = Query(default="all"),
):
    with db_session() as conn:
        topic = conn.execute("SELECT * FROM topics WHERE slug = ?", (topic_slug,)).fetchone()
        if not topic:
            raise HTTPException(status_code=404, detail="Quiz topic not found.")
        if difficulty in ("beginner", "intermediate", "advanced"):
            rows = conn.execute(
                "SELECT * FROM quiz_questions WHERE topic_id = ? AND difficulty = ? ORDER BY order_index ASC",
                (topic["id"], difficulty),
            ).fetchall()
        else:
            rows = conn.execute(
                "SELECT * FROM quiz_questions WHERE topic_id = ? ORDER BY order_index ASC",
                (topic["id"],),
            ).fetchall()

    questions = [
        {
            "id": r["id"],
            "difficulty": r["difficulty"],
            "question_text": r["question_text"],
            "options": parse_json_col(r["options_json"], []),
        }
        for r in rows
    ]
    return {"topic": dict(topic), "questions": questions}


@router.post("/{topic_slug}/submit")
def submit_quiz(
    topic_slug: str,
    payload: SubmitQuizRequest,
    user: dict = Depends(get_current_user),
):
    now = utc_now_iso()
    with db_session() as conn:
        topic = conn.execute("SELECT * FROM topics WHERE slug = ?", (topic_slug,)).fetchone()
        if not topic:
            raise HTTPException(status_code=404, detail="Quiz topic not found.")

        q_rows = {
            r["id"]: dict(r)
            for r in conn.execute("SELECT * FROM quiz_questions WHERE topic_id = ?", (topic["id"],)).fetchall()
        }
        if not q_rows:
            raise HTTPException(status_code=404, detail="No questions configured for this topic.")

        graded = []
        correct_count = 0
        seen_qids = set()
        for ans in payload.answers:
            if ans.question_id in seen_qids:
                continue
            q = q_rows.get(ans.question_id)
            if not q:
                raise HTTPException(status_code=422, detail=f"Question '{ans.question_id}' does not belong to topic '{topic_slug}'.")
            seen_qids.add(ans.question_id)
            is_correct = ans.selected_option_index == q["correct_option_index"]
            if is_correct:
                correct_count += 1
            graded.append(
                {
                    "question": q,
                    "selected_option_index": ans.selected_option_index,
                    "is_correct": is_correct,
                }
            )

        total = len(graded)
        percentage = round((correct_count / total) * 100.0, 2) if total > 0 else 0.0
        attempt_id = str(uuid.uuid4())
        conn.execute(
            """
            INSERT INTO quiz_attempts (id, user_id, topic_id, score, total_questions, percentage, difficulty, completed_at)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (attempt_id, user["id"], topic["id"], correct_count, total, percentage, payload.difficulty, now),
        )
        for item in graded:
            q = item["question"]
            conn.execute(
                """
                INSERT INTO quiz_answers (id, attempt_id, question_id, selected_option_index, is_correct, created_at)
                VALUES (?, ?, ?, ?, ?, ?)
                """,
                (
                    str(uuid.uuid4()),
                    attempt_id,
                    q["id"],
                    item["selected_option_index"],
                    1 if item["is_correct"] else 0,
                    now,
                ),
            )

    personalization = recalculate_user_mastery_and_recommendations(user["id"])

    return {
        "attempt_id": attempt_id,
        "topic_slug": topic_slug,
        "topic_title": topic["title"],
        "score": correct_count,
        "total_questions": total,
        "percentage": percentage,
        "results": [
            {
                "question_id": item["question"]["id"],
                "question_text": item["question"]["question_text"],
                "options": parse_json_col(item["question"]["options_json"], []),
                "selected_option_index": item["selected_option_index"],
                "correct_option_index": item["question"]["correct_option_index"],
                "is_correct": item["is_correct"],
                "explanation": item["question"]["explanation"],
            }
            for item in graded
        ],
        "personalization": personalization,
    }
