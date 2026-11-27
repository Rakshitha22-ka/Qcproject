-- Additive, non-destructive schema upgrade for QCTutor v2 (Learning & RAG)
-- Preserves all existing user accounts, circuits, progress, quiz attempts, and chat history.

ALTER TABLE public.tutor_sources
  ADD COLUMN IF NOT EXISTS topic TEXT NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS source_url TEXT NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS content_hash TEXT NOT NULL DEFAULT '';

ALTER TABLE public.tutor_chunks
  ADD COLUMN IF NOT EXISTS topic TEXT NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS source_url TEXT NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS page_number INTEGER,
  ADD COLUMN IF NOT EXISTS content_hash TEXT NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS embedding_model TEXT NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS embedding_dim INTEGER NOT NULL DEFAULT 0;

CREATE TABLE IF NOT EXISTS public.rag_index_meta (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL
);

ALTER TABLE public.lessons
  ADD COLUMN IF NOT EXISTS beginner_explanation TEXT NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS intermediate_explanation TEXT NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS advanced_explanation TEXT NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS analogy_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  ADD COLUMN IF NOT EXISTS visual_widget_type TEXT NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS video_json JSONB,
  ADD COLUMN IF NOT EXISTS quick_check_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS key_definitions_json JSONB NOT NULL DEFAULT '[]'::jsonb;
