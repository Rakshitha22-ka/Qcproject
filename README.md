# QCTutor — AI-Powered Interactive Quantum Computing Learning & Simulation Platform

> **Understand -> Visualize -> Experiment -> Practice -> Get Feedback -> Improve**

QCTutor is a full-stack interactive quantum computing educational and simulation platform combining beginner-first visual pedagogy, an IBM Quantum Composer-inspired Circuit Studio powered by **Qiskit 2.4 & Qiskit Aer 0.17**, a 7-experiment **Quantum Playground**, and a genuinely grounded **FAISS + FastEmbed AI Quantum Tutor** (Gemini API or local Ollama).

---

## Core Features

1. **Beginner-Friendly Student Dashboard (`/dashboard`) & Learning Center (`/learning`)**
   - 8-step **Beginner Learning Roadmap** guiding students cleanly from qubits through Grover's algorithm.
   - 18 enriched lessons with an **11-section guided template**: Simple Intuition, Everyday Analogy (with caveats), Interactive Visual Experiment (`8` custom educational visualizers via `LessonVisualDispatcher`), Watch & Learn (lazy verified Qiskit/CQE YouTube embeds), Beginner/Intermediate/Advanced tabs, Key Definitions, Try-This-Circuit Studio launch, Quick Knowledge Checks, and Contextual AI Tutor prompts.

2. **Quantum Playground (`/playground`)**
   - 7 hands-on guided micro-experiments: Classical vs. Qubit, Hadamard Superposition, Real Qiskit Pauli-X Flip, Born's Rule Measurement Shot Lab, Real Qiskit RX/RY/RZ 3D Bloch Rotations, Live Entangled Bell Pair Lab, and Quantum Phase Interference (`H -> P(φ) -> H`), each with one-click Studio handoff.

3. **Quantum Circuit Studio (`/studio`)**
   - 23 quantum gates & operations across 6 categories (`Foundations`, `Superposition & Phase`, `Rotations`, `Entanglement`, `Multi-Qubit`, `Measurement & Control`).
   - **Step-Through Circuit Execution Animation** (`Play`, `Pause`, `Prev`, `Next`, `Restart`, `0.5x/1x/2x` speed) powered by `POST /api/v1/quantum/step-trace`, highlighting the active column on `ComposerCanvas` and syncing real Qiskit probabilities and 3D Bloch vectors step-by-step (cleanly transitioning from pure statevectors to `AerSimulator` density matrices on mid-circuit measurement/reset/feed-forward).
   - Plain-English **Beginner Result Summary**, Qiskit little-endian bitstring legend, Q-Sphere, live Qiskit/OpenQASM/JSON export, and 11 curated circuits.

4. **AI Quantum Tutor & Persistent Neural RAG (`/tutor`)**
   - Multi-format ingestion (`backend/app/rag/ingestion.py`) for `.md`, `.txt`, `.html`, and `.pdf` with math/code preservation and SHA-256 deduplication.
   - `BAAI/bge-small-en-v1.5` (384-dim via `fastembed`) + persistent `FAISS IndexFlatIP` (`backend/data/qctutor_rag.faiss`) + gate-aware TF-IDF hybrid retrieval (`X`, `Y`, `Z`, `H`, `S`, `T` preserved) with out-of-domain threshold rejection (`generation_mode="out_of_scope"`).
   - Configurable **Google Gemini API** or zero-cost local **Ollama (`llama3.2:1b`)**, plus honest `Retrieval-Only Mode` fallback.
   - 6 interactive teaching modes (`Explain Simply`, `Step by Step`, `Show an Example`, `Show the Mathematics`, `Generate a Circuit`, `Quiz Me`), verified inline citations, follow-up quick actions, stop generation, and Qiskit telemetry circuit explanation.

5. **Quizzes (`/quizzes`), Challenge Arena (`/challenges`), & Personalized Progress (`/progress`)**
   - 30 beginner-clarified quiz questions with detailed answer review (`/quizzes/results/[attempt_id]`).
   - 8 interactive challenges graded with authentic Qiskit `state_fidelity` and probability checks plus progressive hints.

---

## Technology Stack

- **Frontend:** Next.js 15 (App Router), React 19, TypeScript, Tailwind CSS, self-hosted `@fontsource/plus-jakarta-sans`, `@fontsource/inter`, `@fontsource/jetbrains-mono`, `@dnd-kit/core`, Recharts, KaTeX, Lucide React
- **Backend:** Python 3.13, FastAPI, Uvicorn, Pydantic v2, Argon2 (`argon2-cffi`), PyJWT, `httpx`, `beautifulsoup4`, `pypdf`
- **Quantum Simulation:** Qiskit 2.4.2, Qiskit Aer 0.17.2, NumPy, SciPy
- **AI & RAG:** `google-genai`, Local Ollama (`llama3.2:1b`), `fastembed` (`BAAI/bge-small-en-v1.5`), `faiss-cpu`, `scikit-learn` TF-IDF
- **Database & Auth:** SQLite Local Dev Mode (`backend/data/qctutor.db`) + Supabase PostgreSQL & RLS migrations (`supabase/migrations/`)

---

## Quick Start

### 1. Backend (FastAPI + Qiskit + FAISS RAG)

```powershell
cd backend
python -m venv --system-site-packages .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
copy .env.example .env
.\.venv\Scripts\python.exe scripts\rebuild_rag_index.py
.\.venv\Scripts\python.exe -m uvicorn app.main:app --host 127.0.0.1 --port 8000
```

- Enable AI Tutor synthesis with either `GEMINI_API_KEY=...` in `backend/.env` OR local Ollama (`ollama pull llama3.2:1b`).
- Swagger docs: `http://localhost:8000/docs` | Health: `http://localhost:8000/api/v1/health`

### 2. Frontend (Next.js)

```powershell
cd frontend
npm install
copy .env.example .env.local
npm run dev
```

- Open `http://localhost:3000`.

---

## Testing

```powershell
# Backend Pytest suite (quantum, RAG benchmark, out-of-domain guard, step-trace, E2E API, DB regression)
.\backend\.venv\Scripts\python.exe -m pytest backend\tests -v

# Frontend TypeScript, ESLint & Production Build
cd frontend
npm run typecheck
npm run lint
npm run build
```

---

## Project Documentation

- [RAG Diagnostics Report](file:///c:/Users/raksh/Desktop/Qcmini/RAG_DIAGNOSTICS.md)
- [RAG System Architecture](file:///c:/Users/raksh/Desktop/Qcmini/RAG_ARCHITECTURE.md)
- [Knowledge Base Maintenance Guide](file:///c:/Users/raksh/Desktop/Qcmini/KNOWLEDGE_BASE_GUIDE.md)
- [Quantum Simulator & Step-Trace Guide](file:///c:/Users/raksh/Desktop/Qcmini/QUANTUM_SIMULATOR_GUIDE.md)
- [Verification & Test Report](file:///c:/Users/raksh/Desktop/Qcmini/TEST_REPORT.md)
- [Improvement Plan](file:///c:/Users/raksh/Desktop/Qcmini/IMPROVEMENT_PLAN.md) & [Tasks Checklist](file:///c:/Users/raksh/Desktop/Qcmini/IMPROVEMENT_TASKS.md)
