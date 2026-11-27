from __future__ import annotations

import json
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from app.db.seed_data import CHALLENGES_SEED, LESSONS_SEED, QUIZ_QUESTIONS_SEED, TOPICS_SEED


def _sql_str(val: str) -> str:
    return "'" + val.replace("'", "''") + "'"


def main() -> None:
    out_path = Path(__file__).resolve().parents[2] / "supabase" / "seed.sql"
    lines = [
        "-- QCTutor Supabase Educational Seed Data",
        "-- Idempotent seed for topics, lessons, quiz_questions, and challenges",
        "",
    ]

    for t in TOPICS_SEED:
        lines.append(
            f"INSERT INTO public.topics (slug, title, description, order_index, difficulty) VALUES ("
            f"{_sql_str(t['slug'])}, {_sql_str(t['title'])}, {_sql_str(t['description'])}, {t['order_index']}, {_sql_str(t['difficulty'])}) "
            f"ON CONFLICT (slug) DO UPDATE SET title = EXCLUDED.title, description = EXCLUDED.description, order_index = EXCLUDED.order_index;"
        )

    lines.append("")
    for l in LESSONS_SEED:
        sc = _sql_str(json.dumps(l["sample_circuit"])) + "::jsonb" if l.get("sample_circuit") else "NULL"
        lines.append(
            f"INSERT INTO public.lessons (topic_id, slug, title, summary, difficulty, estimated_minutes, order_index, objectives_json, content_markdown, equations_json, takeaways_json, practice_questions_json, sample_circuit_json) "
            f"SELECT id, {_sql_str(l['slug'])}, {_sql_str(l['title'])}, {_sql_str(l['summary'])}, {_sql_str(l['difficulty'])}, {l['estimated_minutes']}, {l['order_index']}, "
            f"{_sql_str(json.dumps(l['objectives']))}::jsonb, {_sql_str(l['content_markdown'])}, {_sql_str(json.dumps(l['equations']))}::jsonb, "
            f"{_sql_str(json.dumps(l['takeaways']))}::jsonb, {_sql_str(json.dumps(l['practice_questions']))}::jsonb, {sc} "
            f"FROM public.topics WHERE slug = {_sql_str(l['topic_slug'])} "
            f"ON CONFLICT (slug) DO UPDATE SET title = EXCLUDED.title, summary = EXCLUDED.summary, content_markdown = EXCLUDED.content_markdown, sample_circuit_json = EXCLUDED.sample_circuit_json;"
        )

    lines.append("")
    for idx, q in enumerate(QUIZ_QUESTIONS_SEED, start=1):
        lines.append(
            f"INSERT INTO public.quiz_questions (topic_id, difficulty, question_text, options_json, correct_option_index, explanation, order_index) "
            f"SELECT id, {_sql_str(q['difficulty'])}, {_sql_str(q['question_text'])}, {_sql_str(json.dumps(q['options']))}::jsonb, "
            f"{q['correct_option_index']}, {_sql_str(q['explanation'])}, {idx} "
            f"FROM public.topics WHERE slug = {_sql_str(q['topic_slug'])} "
            f"AND NOT EXISTS (SELECT 1 FROM public.quiz_questions qq WHERE qq.question_text = {_sql_str(q['question_text'])});"
        )

    lines.append("")
    for ch in CHALLENGES_SEED:
        lines.append(
            f"INSERT INTO public.challenges (topic_id, slug, title, difficulty, problem_statement, learning_objective, expected_result_description, num_qubits, starter_circuit_json, target_statevector_json, target_probabilities_json, evaluation_type, hints_json, solution_explanation, reference_circuit_json, order_index) "
            f"SELECT id, {_sql_str(ch['slug'])}, {_sql_str(ch['title'])}, {_sql_str(ch['difficulty'])}, {_sql_str(ch['problem_statement'])}, "
            f"{_sql_str(ch['learning_objective'])}, {_sql_str(ch['expected_result_description'])}, {ch['num_qubits']}, "
            f"{_sql_str(json.dumps(ch['starter_circuit']))}::jsonb, {_sql_str(json.dumps(ch['target_statevector']))}::jsonb, "
            f"{_sql_str(json.dumps(ch['target_probabilities']))}::jsonb, {_sql_str(ch['evaluation_type'])}, "
            f"{_sql_str(json.dumps(ch['hints']))}::jsonb, {_sql_str(ch['solution_explanation'])}, {_sql_str(json.dumps(ch['reference_circuit']))}::jsonb, {ch['order_index']} "
            f"FROM public.topics WHERE slug = {_sql_str(ch['topic_slug'])} "
            f"ON CONFLICT (slug) DO UPDATE SET title = EXCLUDED.title, problem_statement = EXCLUDED.problem_statement, reference_circuit_json = EXCLUDED.reference_circuit_json;"
        )

    out_path.write_text("\n".join(lines), encoding="utf-8")
    print(f"Generated {out_path} ({len(lines)} lines)")


if __name__ == "__main__":
    main()
