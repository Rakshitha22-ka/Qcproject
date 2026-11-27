# QCTutor — AI-Powered Interactive Quantum Computing Learning & Simulation Platform

> **Learn Quantum Computing. Build Circuits. Think Quantum.**

QCTutor is a full-stack quantum computing educational and simulation platform featuring an IBM Quantum Composer-inspired interactive circuit studio powered by **Qiskit 2.4 & Qiskit Aer**, a **RAG-grounded AI Quantum Tutor**, 18 structured KaTeX lessons, topic quizzes, a fidelity-graded Challenge Arena, and an explainable Personalized Learning Engine.

---

## Core Features

1. **IBM Quantum Composer-Inspired Circuit Studio (`/studio`)**
   - 23 quantum gates & operations: Single-qubit (`I`, `X`, `Y`, `Z`, `H`, `S`, `S†`, `T`, `T†`, `√X`), Parameterized (`RX`, `RY`, `RZ`, `P` with safe math expression parser for `π/2`, `π/4`, radians/degrees), Multi-qubit (`CX`, `CY`, `CZ`, `SWAP`, `CH`, `CCX` Toffoli), and Operations (`MEASURE`, `BARRIER`, `RESET`, classical feed-forward conditions).
   - Drag-and-drop gate placement (`@dnd-kit/core`), click-to-place, move, delete, undo/redo, qubit/column controls, zoom, keyboard shortcuts (`Ctrl+Z`, `Ctrl+Y`, `Delete`, `Ctrl+Enter`).
   - Real **Qiskit + Qiskit Aer** backend execution: exact theoretical vs. sampled probability histograms, shot count tables, complex statevector amplitudes, interactive 3D **Bloch Sphere** with partial-trace purity & entanglement detection, interactive 3D **Q-Sphere**, circuit statistics, live Qiskit Python + OpenQASM + JSON export/import, and 11 curated examples (including Quantum Teleportation, Deutsch–Jozsa, Grover's Search, QFT, and Bernstein–Vazirani).
2. **AI Quantum Tutor & Genuine RAG (`/tutor`)**
   - Vector-indexed Markdown knowledge base (`knowledge_base/*.md`) chunked and indexed with `scikit-learn` TF-IDF + TruncatedSVD embeddings and cosine similarity retrieval.
   - Configurable **Google Gemini API** (`GEMINI_API_KEY`), with an honest, clearly labeled **Retrieval-Only Mode** when no API key is set.
   - 5 explanation modes (`Beginner`, `Intermediate`, `Advanced`, `Mathematical`, `Explain with Examples`), source citations, conversation history, and "Explain This Circuit" telemetry analysis.
3. **Interactive Learning Center (`/learning`)**
   - 18 structured lessons with learning objectives, KaTeX equations, takeaways, practice questions, completion tracking, and **"Try in Circuit Studio"** one-click loading.
4. **Quiz System (`/quizzes`) & Challenge Arena (`/challenges`)**
   - 30 original multiple-choice questions across 6 topics with detailed explanations and attempt history.
   - 8 interactive quantum challenges graded using genuine Qiskit `state_fidelity` and probability distribution checks (accepting any mathematically equivalent circuit).
5. **Student Dashboard (`/dashboard`) & Personalized Learning Engine (`/progress`)**
   - Real database-driven metrics, topic mastery scores, weak/strong/unexplored classification, and transparent recommendations with explicit reasons.

---

## Technology Stack

- **Frontend:** Next.js 15 (App Router), React 19, TypeScript, Tailwind CSS, `@dnd-kit/core`, Recharts, KaTeX, Lucide React
- **Backend:** Python 3.13, FastAPI, Uvicorn, Pydantic v2, Argon2 (`argon2-cffi`), PyJWT
- **Quantum Simulation:** Qiskit 2.4.2, Qiskit Aer 0.17.2, NumPy, SciPy
- **AI & RAG:** `google-genai`, `scikit-learn` (TF-IDF + TruncatedSVD cosine vector search)
- **Database & Auth:** SQLite Local Dev Mode (zero external setup) + Supabase PostgreSQL & Row-Level Security migrations (`supabase/migrations/001_initial_schema.sql`, `supabase/seed.sql`)

---

## Installation & Local Startup

### 1. Backend Setup (FastAPI + Qiskit)

```powershell
cd backend
python -m venv --system-site-packages .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
copy .env.example .env
.\.venv\Scripts\python.exe -m uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload
```

- **Backend API:** `http://localhost:8000/api/v1`
- **Swagger Documentation:** `http://localhost:8000/docs`

### 2. Frontend Setup (Next.js)

```powershell
cd frontend
npm install
copy .env.example .env.local
npm run dev
```

- **Local Web Application:** `http://localhost:3000`

### 3. One-Command Startup (Windows PowerShell)

```powershell
.\scripts\start-dev.ps1
```

---

## Environment Variables

### `backend/.env`
- `LOCAL_DB_PATH=data/qctutor.db` — SQLite file used in local development mode
- `JWT_SECRET=...` — Secret key for local JWT signing
- `GEMINI_API_KEY=...` — Optional Google Gemini API key (if omitted, Tutor runs in transparent Retrieval-Only mode)
- `GEMINI_MODEL=gemini-2.5-flash`
- `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `SUPABASE_JWT_SECRET` — Optional Supabase production credentials

### `frontend/.env.local`
- `NEXT_PUBLIC_API_URL=http://localhost:8000/api/v1`

---

## Testing

```powershell
# Backend Pytest suite (quantum physics, validator, auth, quizzes, challenges, RAG, personalization)
.\backend\.venv\Scripts\python.exe -m pytest backend\tests -v

# Frontend TypeScript & Production Build
cd frontend
npm run typecheck
npm run build
```

---

## Deployment

- **Frontend (Vercel):** Connect `frontend/`, set `NEXT_PUBLIC_API_URL` to your deployed FastAPI URL (`/api/v1`), and deploy.
- **Backend (Render / Railway):** Use `backend/render.yaml` or `backend/Procfile`, set `JWT_SECRET`, `FRONTEND_URL`, `GEMINI_API_KEY`, and Supabase environment variables.
- **Database (Supabase):** Run `supabase/migrations/001_initial_schema.sql` followed by `supabase/seed.sql` in the Supabase SQL Editor.

---

## Troubleshooting

- **Tutor shows "Retrieval-Only Mode":** Add a valid `GEMINI_API_KEY` to `backend/.env` and restart Uvicorn.
- **CORS error in browser:** Ensure `FRONTEND_URL` / `CORS_ORIGINS` in `backend/.env` includes `http://localhost:3000`.
- **Port already in use:** Stop existing processes on ports `3000` or `8000` before restarting.
