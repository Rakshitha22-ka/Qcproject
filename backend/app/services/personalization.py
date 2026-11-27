from __future__ import annotations

import uuid
from typing import Any, Dict, List

from app.db.database import db_session, utc_now_iso


def classify_mastery(score: float, has_activity: bool) -> str:
    if not has_activity:
        return "unexplored"
    if score < 55.0:
        return "needs_revision"
    if score < 75.0:
        return "developing"
    if score < 90.0:
        return "proficient"
    return "mastered"


def recalculate_user_mastery_and_recommendations(user_id: str) -> Dict[str, Any]:
    """
    Transparent, explainable rule-based Personalized Learning Engine.
    Aggregates real lesson completions, quiz attempts, challenge passes, and simulations
    per topic, updates topic_mastery, and writes personalized recommendations with clear reasons.
    """
    now = utc_now_iso()
    with db_session() as conn:
        topics = [dict(r) for r in conn.execute("SELECT * FROM topics ORDER BY order_index ASC").fetchall()]
        lessons = [dict(r) for r in conn.execute("SELECT id, topic_id, slug, title, order_index FROM lessons ORDER BY order_index ASC").fetchall()]
        completed_lesson_ids = {
            r["lesson_id"]
            for r in conn.execute(
                "SELECT lesson_id FROM lesson_progress WHERE user_id = ? AND completed = 1", (user_id,)
            ).fetchall()
        }
        quiz_rows = [
            dict(r)
            for r in conn.execute(
                "SELECT topic_id, percentage, completed_at FROM quiz_attempts WHERE user_id = ? ORDER BY completed_at DESC",
                (user_id,),
            ).fetchall()
        ]
        challenge_rows = [dict(r) for r in conn.execute("SELECT id, topic_id, slug, title FROM challenges").fetchall()]
        passed_challenge_ids = {
            r["challenge_id"]
            for r in conn.execute(
                "SELECT DISTINCT challenge_id FROM challenge_submissions WHERE user_id = ? AND passed = 1",
                (user_id,),
            ).fetchall()
        }
        sim_count = conn.execute(
            "SELECT COUNT(*) FROM simulation_runs WHERE user_id = ?", (user_id,)
        ).fetchone()[0]

        mastery_records: List[Dict[str, Any]] = []
        recommendations: List[Dict[str, Any]] = []

        for topic in topics:
            tid = topic["id"]
            t_lessons = [l for l in lessons if l["topic_id"] == tid]
            t_completed = sum(1 for l in t_lessons if l["id"] in completed_lesson_ids)
            lesson_pct = (t_completed / len(t_lessons) * 100.0) if t_lessons else 0.0

            t_quizzes = [q for q in quiz_rows if q["topic_id"] == tid]
            quiz_avg = (sum(q["percentage"] for q in t_quizzes) / len(t_quizzes)) if t_quizzes else 0.0
            latest_quiz = t_quizzes[0]["percentage"] if t_quizzes else None

            t_challenges = [c for c in challenge_rows if c["topic_id"] == tid]
            t_passed_challenges = sum(1 for c in t_challenges if c["id"] in passed_challenge_ids)
            challenge_pct = (t_passed_challenges / len(t_challenges) * 100.0) if t_challenges else 0.0

            has_activity = bool(t_completed > 0 or t_quizzes or t_passed_challenges > 0)

            # Explainable composite formula
            if t_challenges and t_quizzes:
                score = 0.35 * lesson_pct + 0.40 * quiz_avg + 0.25 * challenge_pct
            elif t_challenges:
                score = 0.55 * lesson_pct + 0.45 * challenge_pct
            elif t_quizzes:
                score = 0.45 * lesson_pct + 0.55 * quiz_avg
            else:
                score = lesson_pct

            score = round(min(100.0, max(0.0, score)), 2)
            status = classify_mastery(score, has_activity)

            existing = conn.execute(
                "SELECT id FROM topic_mastery WHERE user_id = ? AND topic_id = ?", (user_id, tid)
            ).fetchone()
            if existing:
                conn.execute(
                    """
                    UPDATE topic_mastery
                    SET mastery_score = ?, status = ?, lesson_completion_pct = ?,
                        quiz_avg_pct = ?, challenge_pass_pct = ?, simulation_count = ?, updated_at = ?
                    WHERE id = ?
                    """,
                    (score, status, round(lesson_pct, 2), round(quiz_avg, 2), round(challenge_pct, 2), sim_count, now, existing["id"]),
                )
            else:
                conn.execute(
                    """
                    INSERT INTO topic_mastery
                    (id, user_id, topic_id, mastery_score, status, lesson_completion_pct, quiz_avg_pct, challenge_pass_pct, simulation_count, updated_at)
                    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                    """,
                    (str(uuid.uuid4()), user_id, tid, score, status, round(lesson_pct, 2), round(quiz_avg, 2), round(challenge_pct, 2), sim_count, now),
                )

            mastery_records.append(
                {
                    "topic_id": tid,
                    "topic_slug": topic["slug"],
                    "topic_title": topic["title"],
                    "mastery_score": score,
                    "status": status,
                    "lesson_completion_pct": round(lesson_pct, 2),
                    "quiz_avg_pct": round(quiz_avg, 2),
                    "challenge_pass_pct": round(challenge_pct, 2),
                }
            )

            # Generate genuine rule-based recommendations
            first_incomplete_lesson = next((l for l in t_lessons if l["id"] not in completed_lesson_ids), t_lessons[0] if t_lessons else None)
            first_unpassed_challenge = next((c for c in t_challenges if c["id"] not in passed_challenge_ids), None)

            if latest_quiz is not None and latest_quiz < 60.0 and first_incomplete_lesson:
                recommendations.append(
                    {
                        "topic_id": tid,
                        "recommendation_type": "review_lesson",
                        "title": f"Let's Practice {topic['title']} Again",
                        "message": f"Let's strengthen your {topic['title']} skills together! A quick look at '{first_incomplete_lesson['title']}' and an interactive experiment will make these ideas click.",
                        "reason": f"Your latest quiz score in {topic['title']} was {latest_quiz:.0f}% (below our 60% comfort milestone).",
                        "target_url": f"/learning/{first_incomplete_lesson['slug']}",
                        "priority": 1,
                    }
                )
            elif t_completed == len(t_lessons) and len(t_lessons) > 0 and not t_quizzes:
                recommendations.append(
                    {
                        "topic_id": tid,
                        "recommendation_type": "take_quiz",
                        "title": f"Ready for Your {topic['title']} Quiz!",
                        "message": f"Great job completing every lesson in {topic['title']}! Try the short topic quiz to check what stuck.",
                        "reason": f"You finished 100% of lessons in {topic['title']} and haven't taken this quiz yet.",
                        "target_url": f"/quizzes/{topic['slug']}",
                        "priority": 2,
                    }
                )
            elif first_unpassed_challenge and (t_completed > 0 or latest_quiz is not None):
                recommendations.append(
                    {
                        "topic_id": tid,
                        "recommendation_type": "solve_challenge",
                        "title": f"Try Hands-On Puzzle: {first_unpassed_challenge['title']}",
                        "message": f"Put your {topic['title']} knowledge into action by building a real quantum circuit in the Challenge Arena.",
                        "reason": f"You're making steady progress in {topic['title']} and haven't solved '{first_unpassed_challenge['title']}' yet.",
                        "target_url": f"/challenges/{first_unpassed_challenge['slug']}",
                        "priority": 3,
                    }
                )

        # Recommend next unexplored lesson in curriculum order
        next_lesson = next((l for l in lessons if l["id"] not in completed_lesson_ids), None)
        if next_lesson:
            recommendations.append(
                {
                    "topic_id": next_lesson["topic_id"],
                    "recommendation_type": "next_lesson",
                    "title": f"Continue Learning: {next_lesson['title']}",
                    "message": f"Your next bite-sized step is '{next_lesson['title']}', featuring an interactive visualization and analogy.",
                    "reason": "Next sequential lesson in your learning path.",
                    "target_url": f"/learning/{next_lesson['slug']}",
                    "priority": 2 if recommendations else 1,
                }
            )

        if sim_count == 0:
            recommendations.append(
                {
                    "topic_id": None,
                    "recommendation_type": "explore_simulator",
                    "title": "Experiment in Quantum Circuit Studio",
                    "message": "Open the Quantum Playground or Circuit Studio, drop an H gate onto q0, and watch the probabilities split 50/50!",
                    "reason": "No saved circuit simulation runs recorded yet on your account.",
                    "target_url": "/playground",
                    "priority": 2,
                }
            )

        # Deduplicate by target_url and persist top 5
        seen_urls = set()
        unique_recs: List[Dict[str, Any]] = []
        for rec in sorted(recommendations, key=lambda r: r["priority"]):
            if rec["target_url"] not in seen_urls:
                seen_urls.add(rec["target_url"])
                unique_recs.append(rec)
            if len(unique_recs) >= 5:
                break

        conn.execute("DELETE FROM recommendations WHERE user_id = ?", (user_id,))
        for rec in unique_recs:
            conn.execute(
                """
                INSERT INTO recommendations
                (id, user_id, topic_id, recommendation_type, title, message, reason, target_url, priority, created_at)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                """,
                (
                    str(uuid.uuid4()),
                    user_id,
                    rec["topic_id"],
                    rec["recommendation_type"],
                    rec["title"],
                    rec["message"],
                    rec["reason"],
                    rec["target_url"],
                    rec["priority"],
                    now,
                ),
            )

    return {
        "mastery": mastery_records,
        "recommendations": unique_recs,
    }
