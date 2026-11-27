# QCTutor — Implementation Checklist

## Stage 1: Environment Inspection & Setup
- [x] Inspect OS, Python, Node.js, npm, Git, Qiskit, Aer, Chrome availability
- [x] Create project folder structure and install backend/frontend dependencies
- [x] Create root `.gitignore`, `README.md`, `IMPLEMENTATION_PLAN.md`, `TASKS.md`

## Stage 2: Core Quantum Computing Engine (Backend)
- [x] Design shared Circuit JSON schema & Pydantic validation models
- [x] Implement safe mathematical expression parser (`pi/2`, `pi/4`, `deg`, etc.)
- [x] Implement Qiskit + Qiskit Aer simulation engine (counts, theoretical probabilities, statevector, partial trace Bloch vectors, Q-Sphere coordinates, circuit stats)
- [x] Implement Qiskit Python & OpenQASM code generator
- [x] Implement all 11 curated example quantum circuits (including Teleportation, Deutsch-Jozsa, Grover, QFT, Bernstein-Vazirani)
- [x] Write comprehensive Pytest suite for quantum physics & limits

## Stage 3: IBM-Inspired Interactive Quantum Circuit Studio (Frontend)
- [x] Build shared Circuit Studio layout (4 collapsible panels: Gate Library, Composer Canvas, Visualizations, Generated Code)
- [x] Implement all 23 quantum gates & operations with tooltips (symbol, matrix, description, examples)
- [x] Build SVG wire & multi-qubit connection canvas (CNOT, CY, CZ, SWAP, CH, Toffoli, conditional gates, barriers, measurements)
- [x] Implement dnd-kit drag-and-drop + click-to-place + move + delete + undo/redo + zoom + keyboard shortcuts
- [x] Build Parameterized Gate dialog (`RX`, `RY`, `RZ`, `P` with radians/degrees & `pi` expressions)
- [x] Build Simulation Visualizations: Probability Histogram (exact vs sampled), Measurement Counts + Table, Statevector amplitudes/phase, Interactive 3D Bloch Sphere (with partial trace purity warning), Interactive 3D Q-Sphere, Circuit Statistics
- [x] Build Generated Qiskit Python / OpenQASM / JSON export & import panel
- [x] Integrate AI "Explain This Circuit" drawer grounded in real simulation outputs

## Stage 4: Complete Application UI & Pages
- [x] Create QCTutor design system (deep navy, electric blue, cyan, purple, dark/light theme toggle, custom QCTutor SVG logo)
- [x] Build Landing Page (hero, quantum circuit illustration, features, composer preview, AI tutor & personalization sections, footer)
- [x] Build App Shell with collapsible navigation sidebar
- [x] Build Login, Registration, Forgot Password, Profile & Settings pages
- [x] Build Student Dashboard with real database-driven analytics & quick actions
- [x] Build Saved Circuits gallery
- [x] Build Learning Center + Individual Lesson pages with KaTeX math & "Try in Circuit Studio"
- [x] Build Quiz Hub, Interactive Quiz Runner, and Quiz Results pages
- [x] Build AI Quantum Tutor workspace with RAG citations, modes, and circuit loading
- [x] Build Challenge Arena + Individual Challenge workspace with live Qiskit evaluator
- [x] Build My Progress analytics page & custom Error/404 pages

## Stage 5: Database, Auth & Persistence
- [x] Create SQLite local dev engine with full schema parity + seed scripts
- [x] Create Supabase PostgreSQL migrations (`supabase/migrations/001_initial_schema.sql`) with RLS policies and `supabase/seed.sql`
- [x] Implement JWT auth, Argon2 password hashing, password reset flow, and Supabase Auth token compatibility

## Stage 6: Learning Content, Quizzes, RAG & Personalization
- [x] Write 18 structured educational lessons with KaTeX equations & interactive circuits
- [x] Author 30 original quiz questions across 6 topics & difficulties
- [x] Author 8 quantum coding challenges with fidelity/probability/interference evaluators
- [x] Create original `knowledge_base/` corpus, chunking, TF-IDF + SVD vector index, and RAG retrieval pipeline
- [x] Integrate configurable Gemini API client with transparent retrieval-only fallback when API key is missing
- [x] Implement explainable rule-based Personalized Learning Engine

## Stage 7: Testing & Verification
- [x] Run backend Pytest suite (`10 passed in 0.68s`)
- [x] Run frontend type-check (`tsc --noEmit`) & production `next build` (all routes compiled cleanly)
- [x] Start both live servers (`uvicorn` on `:8000` and `next start` on `:3000`) and verify all 16 frontend routes + backend health/docs/Qiskit simulation endpoints return HTTP 200
- [ ] Interactive Chrome DevTools inspection (blocked by `DevToolsActivePort` not enabled in local Chrome; user can open `http://localhost:3000` directly in their browser)

## Stage 8: Final Delivery & Documentation
- [x] Complete `README.md` and `docs/PROJECT_DOCUMENTATION.md`
- [x] Provide startup scripts in `scripts/` (`start-dev.ps1`, `start-backend.ps1`, `start-frontend.ps1`)
- [x] Prepare deployment configs (`backend/Procfile`, `backend/render.yaml`)
