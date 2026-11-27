from __future__ import annotations

from fastapi import APIRouter, Depends

from app.core.security import get_current_user
from app.db.database import db_session, parse_json_col
from app.services.personalization import recalculate_user_mastery_and_recommendations

router = APIRouter(prefix="/progress", tags=["Progress & Recommendations"])


@router.get("/dashboard")
def get_dashboard(user: dict = Depends(get_current_user)):
    uid = user["id"]
    personalization = recalculate_user_mastery_and_recommendations(uid)

    with db_session() as conn:
        total_lessons = conn.execute("SELECT COUNT(*) FROM lessons").fetchone()[0]
        completed_lessons = conn.execute(
            "SELECT COUNT(*) FROM lesson_progress WHERE user_id = ? AND completed = 1", (uid,)
        ).fetchone()[0]

        quiz_rows = conn.execute(
            """
            SELECT qa.id, qa.score, qa.total_questions, qa.percentage, qa.completed_at, t.title AS topic_title, t.slug AS topic_slug
            FROM quiz_attempts qa
            JOIN topics t ON qa.topic_id = t.id
            WHERE qa.user_id = ?
            ORDER BY qa.completed_at DESC
            """,
            (uid,),
        ).fetchall()
        avg_quiz_score = (
            round(sum(r["percentage"] for r in quiz_rows) / len(quiz_rows), 1) if quiz_rows else 0.0
        )

        total_challenges = conn.execute("SELECT COUNT(*) FROM challenges").fetchone()[0]
        completed_challenges = conn.execute(
            "SELECT COUNT(DISTINCT challenge_id) FROM challenge_submissions WHERE user_id = ? AND passed = 1",
            (uid,),
        ).fetchone()[0]

        saved_circuits_count = conn.execute(
            "SELECT COUNT(*) FROM circuits WHERE user_id = ?", (uid,)
        ).fetchone()[0]

        recent_circuits_rows = conn.execute(
            "SELECT id, name, description, num_qubits, updated_at, is_favorite FROM circuits WHERE user_id = ? ORDER BY updated_at DESC LIMIT 4",
            (uid,),
        ).fetchall()

        total_simulations = conn.execute(
            "SELECT COUNT(*) FROM simulation_runs WHERE user_id = ?", (uid,)
        ).fetchone()[0]

        recent_sims = conn.execute(
            "SELECT id, num_qubits, shots, gate_count, execution_time_ms, created_at FROM simulation_runs WHERE user_id = ? ORDER BY created_at DESC LIMIT 4",
            (uid,),
        ).fetchall()

        recent_lessons = conn.execute(
            """
            SELECT lp.completed_at, l.title, l.slug
            FROM lesson_progress lp
            JOIN lessons l ON lp.lesson_id = l.id
            WHERE lp.user_id = ? AND lp.completed = 1
            ORDER BY lp.completed_at DESC LIMIT 4
            """,
            (uid,),
        ).fetchall()

        recent_challenges = conn.execute(
            """
            SELECT cs.passed, cs.score, cs.created_at, c.title, c.slug
            FROM challenge_submissions cs
            JOIN challenges c ON cs.challenge_id = c.id
            WHERE cs.user_id = ?
            ORDER BY cs.created_at DESC LIMIT 4
            """,
            (uid,),
        ).fetchall()

        next_lesson_row = conn.execute(
            """
            SELECT l.slug, l.title, l.summary, l.estimated_minutes, t.title AS topic_title
            FROM lessons l
            JOIN topics t ON l.topic_id = t.id
            WHERE l.id NOT IN (SELECT lesson_id FROM lesson_progress WHERE user_id = ? AND completed = 1)
            ORDER BY l.order_index ASC LIMIT 1
            """,
            (uid,),
        ).fetchone()

    overall_progress_pct = round(
        ((completed_lessons / total_lessons) * 60.0 if total_lessons else 0.0)
        + ((completed_challenges / total_challenges) * 40.0 if total_challenges else 0.0),
        1,
    )

    activities = []
    for r in recent_lessons:
        activities.append({"type": "lesson", "title": f"Completed lesson: {r['title']}", "timestamp": r["completed_at"], "url": f"/learning/{r['slug']}"})
    for r in quiz_rows[:4]:
        activities.append({"type": "quiz", "title": f"Quiz ({r['topic_title']}): {r['percentage']:.0f}%", "timestamp": r["completed_at"], "url": f"/quizzes/results/{r['id']}"})
    for r in recent_challenges:
        status_word = "Solved" if r["passed"] else "Attempted"
        activities.append({"type": "challenge", "title": f"{status_word} {r['title']} ({r['score']} pts)", "timestamp": r["created_at"], "url": f"/challenges/{r['slug']}"})
    for r in recent_sims:
        activities.append({"type": "simulation", "title": f"Simulated {r['num_qubits']}-qubit circuit ({r['shots']} shots)", "timestamp": r["created_at"], "url": "/studio"})

    activities.sort(key=lambda a: a.get("timestamp") or "", reverse=True)

    achievements = [
        {"id": "first-sim", "title": "Quantum Explorer", "description": "Run your first Qiskit simulation", "unlocked": total_simulations >= 1},
        {"id": "first-lesson", "title": "Dirac Initiate", "description": "Complete your first structured lesson", "unlocked": completed_lessons >= 1},
        {"id": "first-circuit", "title": "Circuit Architect", "description": "Save a custom quantum circuit", "unlocked": saved_circuits_count >= 1},
        {"id": "quiz-ace", "title": "Amplitude Master", "description": "Score 80%+ on any topic quiz", "unlocked": any(q["percentage"] >= 80 for q in quiz_rows)},
        {"id": "challenge-solver", "title": "Entanglement Engineer", "description": "Pass at least 3 Arena challenges", "unlocked": completed_challenges >= 3},
    ]

    return {
        "stats": {
            "overall_progress_pct": overall_progress_pct,
            "completed_lessons": completed_lessons,
            "total_lessons": total_lessons,
            "avg_quiz_score": avg_quiz_score,
            "quiz_attempts_count": len(quiz_rows),
            "completed_challenges": completed_challenges,
            "total_challenges": total_challenges,
            "saved_circuits": saved_circuits_count,
            "total_simulations": total_simulations,
        },
        "topic_mastery": personalization["mastery"],
        "recommendations": personalization["recommendations"],
        "recommended_next_lesson": dict(next_lesson_row) if next_lesson_row else None,
        "recent_circuits": [dict(r) for r in recent_circuits_rows],
        "recent_activities": activities[:8],
        "achievements": achievements,
    }


@router.get("/summary")
def get_progress_summary(user: dict = Depends(get_current_user)):
    dash = get_dashboard(user)
    mastery = dash["topic_mastery"]
    return {
        "stats": dash["stats"],
        "topic_mastery": mastery,
        "weak_topics": [m for m in mastery if m["status"] == "needs_revision"],
        "strong_topics": [m for m in mastery if m["status"] in ("proficient", "mastered")],
        "unexplored_topics": [m for m in mastery if m["status"] == "unexplored"],
        "recommendations": dash["recommendations"],
        "achievements": dash["achievements"],
    }


@router.get("/recommendations")
def get_recommendations(user: dict = Depends(get_current_user)):
    personalization = recalculate_user_mastery_and_recommendations(user["id"])
    return {"recommendations": personalization["recommendations"], "topic_mastery": personalization["mastery"]}


@router.post("/recommendations/refresh")
def refresh_recommendations(user: dict = Depends(get_current_user)):
    personalization = recalculate_user_mastery_and_recommendations(user["id"])
    return {"recommendations": personalization["recommendations"], "topic_mastery": personalization["mastery"]}
