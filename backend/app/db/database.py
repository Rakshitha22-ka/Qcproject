from __future__ import annotations

import json
import sqlite3
from contextlib import contextmanager
from datetime import datetime, timezone
from pathlib import Path
from typing import Any, Dict, Generator, List, Optional

from app.core.config import settings


def utc_now_iso() -> str:
    return datetime.now(timezone.utc).isoformat()


def get_connection(db_path: Optional[Path] = None) -> sqlite3.Connection:
    target = db_path or settings.local_db_path
    target.parent.mkdir(parents=True, exist_ok=True)
    conn = sqlite3.connect(str(target), check_same_thread=False)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA foreign_keys = ON;")
    return conn


@contextmanager
def db_session(db_path: Optional[Path] = None) -> Generator[sqlite3.Connection, None, None]:
    conn = get_connection(db_path)
    try:
        yield conn
        conn.commit()
    except Exception:
        conn.rollback()
        raise
    finally:
        conn.close()


SQLITE_SCHEMA = """
CREATE TABLE IF NOT EXISTS profiles (
    id TEXT PRIMARY KEY,
    email TEXT NOT NULL UNIQUE,
    password_hash TEXT NOT NULL DEFAULT '',
    full_name TEXT NOT NULL DEFAULT '',
    avatar_url TEXT,
    skill_level TEXT NOT NULL DEFAULT 'beginner',
    learning_goal TEXT NOT NULL DEFAULT '',
    preferred_tutor_mode TEXT NOT NULL DEFAULT 'beginner',
    reset_token TEXT,
    reset_token_expires_at TEXT,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS revoked_tokens (
    jti TEXT PRIMARY KEY,
    revoked_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS topics (
    id TEXT PRIMARY KEY,
    slug TEXT NOT NULL UNIQUE,
    title TEXT NOT NULL,
    description TEXT NOT NULL,
    order_index INTEGER NOT NULL DEFAULT 0,
    difficulty TEXT NOT NULL DEFAULT 'beginner',
    created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS lessons (
    id TEXT PRIMARY KEY,
    topic_id TEXT NOT NULL REFERENCES topics(id) ON DELETE CASCADE,
    slug TEXT NOT NULL UNIQUE,
    title TEXT NOT NULL,
    summary TEXT NOT NULL,
    difficulty TEXT NOT NULL DEFAULT 'beginner',
    estimated_minutes INTEGER NOT NULL DEFAULT 12,
    order_index INTEGER NOT NULL DEFAULT 0,
    objectives_json TEXT NOT NULL DEFAULT '[]',
    content_markdown TEXT NOT NULL,
    equations_json TEXT NOT NULL DEFAULT '[]',
    takeaways_json TEXT NOT NULL DEFAULT '[]',
    practice_questions_json TEXT NOT NULL DEFAULT '[]',
    sample_circuit_json TEXT,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_lessons_topic_id ON lessons(topic_id);

CREATE TABLE IF NOT EXISTS quiz_questions (
    id TEXT PRIMARY KEY,
    topic_id TEXT NOT NULL REFERENCES topics(id) ON DELETE CASCADE,
    difficulty TEXT NOT NULL DEFAULT 'beginner',
    question_text TEXT NOT NULL,
    options_json TEXT NOT NULL,
    correct_option_index INTEGER NOT NULL,
    explanation TEXT NOT NULL,
    order_index INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_quiz_questions_topic_id ON quiz_questions(topic_id);

CREATE TABLE IF NOT EXISTS quiz_attempts (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
    topic_id TEXT NOT NULL REFERENCES topics(id) ON DELETE CASCADE,
    score INTEGER NOT NULL,
    total_questions INTEGER NOT NULL,
    percentage REAL NOT NULL,
    difficulty TEXT NOT NULL DEFAULT 'all',
    completed_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_quiz_attempts_user_id ON quiz_attempts(user_id);

CREATE TABLE IF NOT EXISTS quiz_answers (
    id TEXT PRIMARY KEY,
    attempt_id TEXT NOT NULL REFERENCES quiz_attempts(id) ON DELETE CASCADE,
    question_id TEXT NOT NULL REFERENCES quiz_questions(id) ON DELETE CASCADE,
    selected_option_index INTEGER NOT NULL,
    is_correct INTEGER NOT NULL,
    created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_quiz_answers_attempt_id ON quiz_answers(attempt_id);

CREATE TABLE IF NOT EXISTS lesson_progress (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
    lesson_id TEXT NOT NULL REFERENCES lessons(id) ON DELETE CASCADE,
    completed INTEGER NOT NULL DEFAULT 0,
    completed_at TEXT,
    updated_at TEXT NOT NULL,
    UNIQUE(user_id, lesson_id)
);
CREATE INDEX IF NOT EXISTS idx_lesson_progress_user_id ON lesson_progress(user_id);

CREATE TABLE IF NOT EXISTS topic_mastery (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
    topic_id TEXT NOT NULL REFERENCES topics(id) ON DELETE CASCADE,
    mastery_score REAL NOT NULL DEFAULT 0,
    status TEXT NOT NULL DEFAULT 'unexplored',
    lesson_completion_pct REAL NOT NULL DEFAULT 0,
    quiz_avg_pct REAL NOT NULL DEFAULT 0,
    challenge_pass_pct REAL NOT NULL DEFAULT 0,
    simulation_count INTEGER NOT NULL DEFAULT 0,
    updated_at TEXT NOT NULL,
    UNIQUE(user_id, topic_id)
);
CREATE INDEX IF NOT EXISTS idx_topic_mastery_user_id ON topic_mastery(user_id);

CREATE TABLE IF NOT EXISTS circuits (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    description TEXT NOT NULL DEFAULT '',
    num_qubits INTEGER NOT NULL,
    num_clbits INTEGER NOT NULL,
    circuit_json TEXT NOT NULL,
    qiskit_code TEXT NOT NULL DEFAULT '',
    is_favorite INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_circuits_user_id ON circuits(user_id);

CREATE TABLE IF NOT EXISTS simulation_runs (
    id TEXT PRIMARY KEY,
    user_id TEXT REFERENCES profiles(id) ON DELETE SET NULL,
    circuit_id TEXT REFERENCES circuits(id) ON DELETE SET NULL,
    num_qubits INTEGER NOT NULL,
    shots INTEGER NOT NULL,
    circuit_depth INTEGER NOT NULL DEFAULT 0,
    gate_count INTEGER NOT NULL DEFAULT 0,
    execution_time_ms REAL NOT NULL DEFAULT 0,
    circuit_json TEXT NOT NULL,
    results_summary_json TEXT NOT NULL,
    created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_simulation_runs_user_id ON simulation_runs(user_id);

CREATE TABLE IF NOT EXISTS recommendations (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
    topic_id TEXT REFERENCES topics(id) ON DELETE SET NULL,
    recommendation_type TEXT NOT NULL,
    title TEXT NOT NULL,
    message TEXT NOT NULL,
    reason TEXT NOT NULL,
    target_url TEXT NOT NULL,
    priority INTEGER NOT NULL DEFAULT 1,
    created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_recommendations_user_id ON recommendations(user_id);

CREATE TABLE IF NOT EXISTS tutor_sources (
    id TEXT PRIMARY KEY,
    slug TEXT NOT NULL UNIQUE,
    title TEXT NOT NULL,
    source_path TEXT NOT NULL,
    attribution TEXT NOT NULL DEFAULT 'QCTutor Educational Knowledge Base',
    topic TEXT NOT NULL DEFAULT '',
    source_url TEXT NOT NULL DEFAULT '',
    content_hash TEXT NOT NULL DEFAULT '',
    created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS tutor_chunks (
    id TEXT PRIMARY KEY,
    source_id TEXT NOT NULL REFERENCES tutor_sources(id) ON DELETE CASCADE,
    chunk_index INTEGER NOT NULL,
    heading TEXT NOT NULL DEFAULT '',
    content TEXT NOT NULL,
    embedding_json TEXT,
    topic TEXT NOT NULL DEFAULT '',
    source_url TEXT NOT NULL DEFAULT '',
    page_number INTEGER,
    content_hash TEXT NOT NULL DEFAULT '',
    embedding_model TEXT NOT NULL DEFAULT '',
    embedding_dim INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_tutor_chunks_source_id ON tutor_chunks(source_id);

CREATE TABLE IF NOT EXISTS rag_index_meta (
    key TEXT PRIMARY KEY,
    value TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS tutor_conversations (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
    title TEXT NOT NULL DEFAULT 'New Quantum Discussion',
    mode TEXT NOT NULL DEFAULT 'beginner',
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_tutor_conversations_user_id ON tutor_conversations(user_id);

CREATE TABLE IF NOT EXISTS tutor_messages (
    id TEXT PRIMARY KEY,
    conversation_id TEXT NOT NULL REFERENCES tutor_conversations(id) ON DELETE CASCADE,
    role TEXT NOT NULL,
    content TEXT NOT NULL,
    mode TEXT NOT NULL DEFAULT 'beginner',
    citations_json TEXT NOT NULL DEFAULT '[]',
    suggested_circuit_json TEXT,
    generation_mode TEXT NOT NULL DEFAULT 'retrieval_only',
    created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_tutor_messages_conversation_id ON tutor_messages(conversation_id);

CREATE TABLE IF NOT EXISTS challenges (
    id TEXT PRIMARY KEY,
    topic_id TEXT NOT NULL REFERENCES topics(id) ON DELETE CASCADE,
    slug TEXT NOT NULL UNIQUE,
    title TEXT NOT NULL,
    difficulty TEXT NOT NULL,
    problem_statement TEXT NOT NULL,
    learning_objective TEXT NOT NULL,
    expected_result_description TEXT NOT NULL,
    num_qubits INTEGER NOT NULL,
    starter_circuit_json TEXT NOT NULL,
    target_statevector_json TEXT,
    target_probabilities_json TEXT,
    evaluation_type TEXT NOT NULL,
    hints_json TEXT NOT NULL DEFAULT '[]',
    solution_explanation TEXT NOT NULL,
    reference_circuit_json TEXT NOT NULL,
    order_index INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_challenges_topic_id ON challenges(topic_id);

CREATE TABLE IF NOT EXISTS challenge_submissions (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
    challenge_id TEXT NOT NULL REFERENCES challenges(id) ON DELETE CASCADE,
    submitted_circuit_json TEXT NOT NULL,
    passed INTEGER NOT NULL,
    score INTEGER NOT NULL,
    fidelity REAL,
    feedback TEXT NOT NULL,
    created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_challenge_submissions_user_id ON challenge_submissions(user_id);
"""


def _ensure_column(conn: sqlite3.Connection, table: str, column: str, definition: str) -> None:
    """Safely add a column to an existing SQLite table without losing any existing rows."""
    cols = {row["name"] for row in conn.execute(f"PRAGMA table_info({table})").fetchall()}
    if column not in cols:
        conn.execute(f"ALTER TABLE {table} ADD COLUMN {column} {definition}")


def init_db(db_path: Optional[Path] = None) -> None:
    """Create all local SQLite tables and apply additive migrations idempotently."""
    with db_session(db_path) as conn:
        conn.executescript(SQLITE_SCHEMA)
        _ensure_column(conn, "tutor_sources", "topic", "TEXT NOT NULL DEFAULT ''")
        _ensure_column(conn, "tutor_sources", "source_url", "TEXT NOT NULL DEFAULT ''")
        _ensure_column(conn, "tutor_sources", "content_hash", "TEXT NOT NULL DEFAULT ''")

        _ensure_column(conn, "tutor_chunks", "topic", "TEXT NOT NULL DEFAULT ''")
        _ensure_column(conn, "tutor_chunks", "source_url", "TEXT NOT NULL DEFAULT ''")
        _ensure_column(conn, "tutor_chunks", "page_number", "INTEGER")
        _ensure_column(conn, "tutor_chunks", "content_hash", "TEXT NOT NULL DEFAULT ''")
        _ensure_column(conn, "tutor_chunks", "embedding_model", "TEXT NOT NULL DEFAULT ''")
        _ensure_column(conn, "tutor_chunks", "embedding_dim", "INTEGER NOT NULL DEFAULT 0")

        _ensure_column(conn, "lessons", "beginner_explanation", "TEXT NOT NULL DEFAULT ''")
        _ensure_column(conn, "lessons", "intermediate_explanation", "TEXT NOT NULL DEFAULT ''")
        _ensure_column(conn, "lessons", "advanced_explanation", "TEXT NOT NULL DEFAULT ''")
        _ensure_column(conn, "lessons", "analogy_json", "TEXT NOT NULL DEFAULT '{}'")
        _ensure_column(conn, "lessons", "visual_widget_type", "TEXT NOT NULL DEFAULT ''")
        _ensure_column(conn, "lessons", "video_json", "TEXT")
        _ensure_column(conn, "lessons", "quick_check_json", "TEXT NOT NULL DEFAULT '[]'")
        _ensure_column(conn, "lessons", "key_definitions_json", "TEXT NOT NULL DEFAULT '[]'")


def row_to_dict(row: Optional[sqlite3.Row]) -> Optional[Dict[str, Any]]:
    if row is None:
        return None
    return dict(row)


def parse_json_col(raw: Any, default: Any) -> Any:
    if raw is None or raw == "":
        return default
    if isinstance(raw, (dict, list)):
        return raw
    try:
        return json.loads(raw)
    except Exception:
        return default
