from __future__ import annotations

import json
import uuid
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException

from app.core.security import get_current_user, get_current_user_optional
from app.db.database import db_session, parse_json_col, utc_now_iso
from app.schemas.quantum import CircuitDefinition
from app.services.challenge_evaluator import evaluate_challenge_submission
from app.services.personalization import recalculate_user_mastery_and_recommendations

router = APIRouter(prefix="/challenges", tags=["Challenge Arena"])


def _hydrate_challenge(row: dict, include_solution: bool = False) -> dict:
    data = {
        "id": row["id"],
        "topic_id": row["topic_id"],
        "topic_slug": row.get("topic_slug", ""),
        "topic_title": row.get("topic_title", ""),
        "slug": row["slug"],
        "title": row["title"],
        "difficulty": row["difficulty"],
        "problem_statement": row["problem_statement"],
        "learning_objective": row["learning_objective"],
        "expected_result_description": row["expected_result_description"],
        "num_qubits": row["num_qubits"],
        "starter_circuit": parse_json_col(row["starter_circuit_json"], {}),
        "evaluation_type": row["evaluation_type"],
        "hints": parse_json_col(row["hints_json"], []),
        "order_index": row["order_index"],
    }
    if include_solution:
        data["solution_explanation"] = row["solution_explanation"]
        data["reference_circuit"] = parse_json_col(row["reference_circuit_json"], {})
    return data


@router.get("")
def list_challenges(user: Optional[dict] = Depends(get_current_user_optional)):
    with db_session() as conn:
        rows = conn.execute(
            """
            SELECT c.*, t.slug AS topic_slug, t.title AS topic_title
            FROM challenges c
            JOIN topics t ON c.topic_id = t.id
            ORDER BY c.order_index ASC
            """
        ).fetchall()
        subs = []
        if user:
            subs = [
                dict(r)
                for r in conn.execute(
                    "SELECT challenge_id, passed, score FROM challenge_submissions WHERE user_id = ? ORDER BY created_at DESC",
                    (user["id"],),
                ).fetchall()
            ]

    items = []
    for r in rows:
        row = dict(r)
        c_subs = [s for s in subs if s["challenge_id"] == row["id"]]
        hydrated = _hydrate_challenge(row, include_solution=False)
        hydrated["passed"] = any(bool(s["passed"]) for s in c_subs)
        hydrated["best_score"] = max((s["score"] for s in c_subs), default=None)
        hydrated["attempts_count"] = len(c_subs)
        items.append(hydrated)
    return {"challenges": items}


@router.get("/{slug}")
def get_challenge(slug: str, user: Optional[dict] = Depends(get_current_user_optional)):
    with db_session() as conn:
        row = conn.execute(
            """
            SELECT c.*, t.slug AS topic_slug, t.title AS topic_title
            FROM challenges c
            JOIN topics t ON c.topic_id = t.id
            WHERE c.slug = ?
            """,
            (slug,),
        ).fetchone()
        if not row:
            raise HTTPException(status_code=404, detail="Challenge not found.")
        row_dict = dict(row)
        attempts = []
        passed = False
        if user:
            sub_rows = conn.execute(
                "SELECT * FROM challenge_submissions WHERE user_id = ? AND challenge_id = ? ORDER BY created_at DESC LIMIT 20",
                (user["id"], row_dict["id"]),
            ).fetchall()
            attempts = [
                {
                    "id": s["id"],
                    "passed": bool(s["passed"]),
                    "score": s["score"],
                    "fidelity": s["fidelity"],
                    "feedback": s["feedback"],
                    "created_at": s["created_at"],
                }
                for s in sub_rows
            ]
            passed = any(a["passed"] for a in attempts)

    hydrated = _hydrate_challenge(row_dict, include_solution=passed)
    hydrated["passed"] = passed
    hydrated["attempts"] = attempts
    return {"challenge": hydrated}


@router.post("/{slug}/submit")
def submit_challenge(slug: str, circuit: CircuitDefinition, user: dict = Depends(get_current_user)):
    with db_session() as conn:
        row = conn.execute("SELECT * FROM challenges WHERE slug = ?", (slug,)).fetchone()
        if not row:
            raise HTTPException(status_code=404, detail="Challenge not found.")
        ch = dict(row)
        ch["target_statevector_json"] = parse_json_col(ch["target_statevector_json"], [])
        ch["target_probabilities_json"] = parse_json_col(ch["target_probabilities_json"], {})

    evaluation = evaluate_challenge_submission(ch, circuit)
    sub_id = str(uuid.uuid4())
    now = utc_now_iso()

    with db_session() as conn:
        conn.execute(
            """
            INSERT INTO challenge_submissions (
                id, user_id, challenge_id, submitted_circuit_json, passed, score, fidelity, feedback, created_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (
                sub_id,
                user["id"],
                ch["id"],
                json.dumps(circuit.model_dump()),
                1 if evaluation["passed"] else 0,
                evaluation["score"],
                evaluation["fidelity"],
                evaluation["feedback"],
                now,
            ),
        )

    personalization = recalculate_user_mastery_and_recommendations(user["id"])
    return {
        "submission_id": sub_id,
        "passed": evaluation["passed"],
        "score": evaluation["score"],
        "fidelity": evaluation["fidelity"],
        "feedback": evaluation["feedback"],
        "simulation": evaluation["simulation"],
        "solution_explanation": ch["solution_explanation"] if evaluation["passed"] else None,
        "personalization": personalization,
    }


@router.get("/{slug}/attempts")
def list_challenge_attempts(slug: str, user: dict = Depends(get_current_user)):
    with db_session() as conn:
        ch = conn.execute("SELECT id FROM challenges WHERE slug = ?", (slug,)).fetchone()
        if not ch:
            raise HTTPException(status_code=404, detail="Challenge not found.")
        rows = conn.execute(
            "SELECT * FROM challenge_submissions WHERE user_id = ? AND challenge_id = ? ORDER BY created_at DESC",
            (user["id"], ch["id"]),
        ).fetchall()
    return {
        "attempts": [
            {
                "id": r["id"],
                "passed": bool(r["passed"]),
                "score": r["score"],
                "fidelity": r["fidelity"],
                "feedback": r["feedback"],
                "submitted_circuit": parse_json_col(r["submitted_circuit_json"], {}),
                "created_at": r["created_at"],
            }
            for r in rows
        ]
    }
