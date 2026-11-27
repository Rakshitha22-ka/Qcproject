# QCTutor — Improvement Plan & Root Cause Audit

## 1. Diagnosed Problems in the Existing Codebase

### A. Typography & Styling Root Cause
- `frontend/tailwind.config.ts` configured `fontFamily.sans` and `fontFamily.mono` using CSS custom properties `var(--font-inter)` and `var(--font-jetbrains)`, which were no longer loaded in `frontend/app/layout.tsx` (removed earlier due to offline `next/font/google` build failure). Because those CSS variables were undefined, Tailwind's computed `font-family` failed and fell back to the browser default serif font (`Times New Roman`).
- `frontend/app/globals.css` had `@import "katex/dist/katex.min.css";` after `@tailwind` directives instead of importing in `layout.tsx`, and overall typography scale (`xs`/`11px` heavy usage) felt overly dense and technical for first-time learners.

### B. AI Quantum Tutor & RAG Root Causes
1. **Unconfigured LLM + Missing Local LLM Provider**: `GEMINI_API_KEY` was unset and local Ollama (`llama3.2:1b` available at `127.0.0.1:11434`) was not wired up, causing `generate_tutor_reply()` to emit the identical `**Retrieval-Only Mode (GEMINI_API_KEY not configured)**` template header on every message.
2. **Missing Similarity Threshold**: `QuantumRAGIndex.retrieve()` returned top-k results unconditionally even when similarity was `0.0` (e.g., `"What is photosynthesis"` returned 4 unrelated Bloch-sphere chunks).
3. **Lexical Token Loss on Quantum Gates**: `TfidfVectorizer` default `token_pattern` drops 1-character tokens (`X`, `Y`, `Z`, `H`, `S`, `T`, `P`, `I`), weakening gate-specific queries such as *"What is the difference between X and Z gates?"*.
4. **Coarse Knowledge Base & Non-Neural Embeddings**: Only 5 coarse Markdown files (20 chunks) existed, lacking dedicated topic-focused documents for individual concepts (Qubits, Dirac notation, Measurement, Hadamard `H²=I`, CNOT, Bell states in Qiskit), and used `TruncatedSVD` instead of a true dense neural embedding model + persistent FAISS vector index.
5. **Limited Tutor UX**: Missing explicit 6-mode teaching styles, clickable follow-up learning buttons, lesson/challenge context passing, and stop-generation controls.

### C. Educational Pedagogy & Visualizations
- Lessons (`seed_data.py`) began directly with complex Hilbert-space algebra rather than beginner intuition, lacked progressive Beginner / Intermediate / Advanced tabs, lacked real-life analogies with caveats, lacked interactive inline experiments and knowledge-check questions, and had no verified educational video section.
- No dedicated **Quantum Playground** existed for bite-sized guided experiments.

### D. Quantum Circuit Studio Enhancements
- Lacked a **Step-Through Circuit Execution Animation** (`Play`, `Pause`, `Next/Prev Step`, `Speed`) backed by sequential Qiskit state calculations.
- Simulation results lacked a plain-English beginner explanation card and an explicit Qiskit little-endian bitstring guide.

---

## 2. Proposed Improvements (Preserving All Existing Data)
1. **Data-Safe Additive Migrations**: Add new columns via `PRAGMA table_info` checks; update existing lessons and quizzes in place without deleting user rows (`profiles`, `lesson_progress`, `quiz_attempts`, `simulation_runs`, `tutor_conversations`).
2. **Self-Hosted Modern Typography & Dual Theme**: Install `@fontsource/inter`, `@fontsource/plus-jakarta-sans`, `@fontsource/jetbrains-mono` and fix `tailwind.config.ts`, `layout.tsx`, and `globals.css`.
3. **Genuine Persistent FAISS + FastEmbed Neural RAG + Ollama/Gemini LLM**: Multi-format ingestion (`.md`, `.txt`, `.html`, `.pdf`), `BAAI/bge-small-en-v1.5` (384-dim) embeddings, persistent `faiss.IndexFlatIP` index, hybrid gate-aware TF-IDF + semantic retrieval with relevance threshold, multi-provider LLM (`Gemini` -> `Ollama llama3.2:1b` -> honest `Retrieval-Only`), validated citations, and 6-mode interactive teaching.
4. **Beginner-First Lessons, 8 Educational Visualizers, Verified Videos, and Quantum Playground**: Rewrite all 18 lessons with progressive depth, interactive widgets, verified Qiskit/CQE YouTube embeds, and add `/playground`.
5. **Step-Through Circuit Animation & Redesigned Dashboard**: Add `POST /api/v1/quantum/step-trace` and 8-step Learning Roadmap on `/dashboard`.
