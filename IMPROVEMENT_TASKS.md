# QCTutor — Improvement Tasks Checklist

## Stage 1: Checkpoint & Diagnostics
- [x] Inspect codebase, database records, typography root cause, and RAG root causes
- [x] Stop old daemon servers and create database backup (`backend/data/qctutor.db.pre-upgrade.bak`)
- [x] Initialize isolated Git checkpoint commit inside workspace
- [x] Create `IMPROVEMENT_PLAN.md` and `IMPROVEMENT_TASKS.md`

## Stage 2: Genuine RAG Pipeline & Real LLM Backend
- [x] Install `faiss-cpu`, `fastembed`, `pypdf`, and `@fontsource/*` packages
- [x] Expand `knowledge_base/` into 12 topic-focused educational Markdown guides
- [x] Apply additive SQLite & Supabase schema migrations preserving all user data
- [x] Implement multi-format `ingestion.py` (MD/TXT/HTML/PDF, 450 target / 650 max tokens + overlap, SHA-256 hash deduplication)
- [x] Implement `BAAI/bge-small-en-v1.5` + persistent `FAISS` + gate-aware hybrid retrieval with relevance threshold
- [x] Implement multi-provider LLM client (Gemini API + local Ollama `llama3.2:1b` + honest fallback)
- [x] Upgrade `tutor_service.py` & `/api/v1/tutor/chat` (6 modes, context awareness, validated citations, out-of-scope handling)

## Stage 3: Quantum Simulator Step-Trace & Beginner Explanations
- [x] Add `POST /api/v1/quantum/step-trace` computing authentic sequential Qiskit state/density-matrix steps
- [x] Add deterministic `beginner_explanation` to `SimulationResponse`

## Stage 4: Beginner-First Content & Personalization
- [x] Rewrite all 18 lessons in `seed_data.py` + `lesson_enrichment.py` in-place with Beginner/Intermediate/Advanced layers, analogies, visual widget keys, verified oEmbed YouTube videos, quick checks, and definitions
- [x] Upgrade quiz question explanations in-place without deleting user attempts
- [x] Polish personalized recommendation messages into friendly plain English

## Stage 5: Typography, Design System & Dashboard Redesign
- [x] Fix root font loading with `@fontsource/inter`, `@fontsource/plus-jakarta-sans`, `@fontsource/jetbrains-mono`
- [x] Update `AppShell.tsx` with Quantum Playground nav link and clean light/dark surface tokens
- [x] Redesign `/dashboard` with Welcome Banner, 8-Step Learning Roadmap, Continue Learning, and friendly Recommendations

## Stage 6: Educational Visualizers, Lesson Redesign, Learning Center & Playground
- [x] Build 8 interactive educational visualization components (`ClassicalVsQubitWidget`, `SuperpositionExperimentWidget`, `InteractiveBlochExplorer`, `MeasurementLabWidget`, `EntanglementBellWidget`, `QuantumGatesAnimator`, `InterferenceWaveWidget`, `AlgorithmsStepperWidget`) + `LessonVisualDispatcher`
- [x] Build lazy `WatchAndLearnCard` with verified Qiskit/CQE YouTube oEmbed videos
- [x] Redesign `/learning/[slug]` (11 beginner-first sections) and `/learning` (guided paths & difficulty filters)
- [x] Create `/playground` with all 7 guided interactive experiments

## Stage 7: Circuit Studio, AI Tutor UI, Quizzes & Challenges Upgrades
- [x] Add Step-Through Circuit Execution Animation (`Play`, `Pause`, `Prev`, `Next`, `Restart`, `0.5x/1x/2x Speed`) to Circuit Studio
- [x] Add beginner results explanation & Qiskit bitstring legend to `SimulationResultsPanel`
- [x] Upgrade `/tutor` with 6 modes, follow-up buttons, context pills, stop generation, and verified citations
- [x] Upgrade `/quizzes/results/[attempt_id]` and `/challenges/[slug]` with visual feedback and progressive hints

## Stage 8: Testing, Live Verification & Documentation
- [x] Rebuild FAISS index & verify retrieval metrics (`Hits@1=1.000`, `Recall@3=1.000`, `Recall@5=1.000`, `MRR=1.0000`, out-of-domain rejection)
- [x] Run backend Pytest suite (`18 passed, 0 failed` across quantum, RAG, step-trace, API & regression)
- [x] Run frontend `typecheck`, `lint`, and `next build` (`Exit 0`, 0 ESLint warnings/errors)
- [x] Start live backend & frontend servers and verify 15 HTTP 200 routes, CSS fonts, live `ollama_rag` answers, and existing user records
- [ ] Run interactive headless Chrome visual check *(blocked by missing local `DevToolsActivePort` remote debugging session; documented in `TEST_REPORT.md`)*
- [x] Write `RAG_DIAGNOSTICS.md`, `RAG_ARCHITECTURE.md`, `KNOWLEDGE_BASE_GUIDE.md`, `QUANTUM_SIMULATOR_GUIDE.md`, `TEST_REPORT.md`, and update `README.md` & `.env.example`
