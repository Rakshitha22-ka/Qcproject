# QCTutor — Architecture & Implementation Plan

## System Overview
QCTutor is a full-stack AI-powered interactive quantum computing educational and simulation platform built with:
- **Frontend**: Next.js (App Router, TypeScript, Tailwind CSS, dnd-kit, KaTeX, Lucide React, Recharts/SVG 3D scientific visualizers).
- **Backend**: FastAPI (Python 3.13, Uvicorn, Pydantic v2) with `/api/v1` versioned REST APIs.
- **Quantum Engine**: Qiskit 2.4 + Qiskit Aer 0.17 + NumPy/SciPy executing genuine statevector, density matrix partial-trace Bloch vectors, Q-Sphere projections, and shot-sampled circuit simulations.
- **AI & RAG**: Grounded retrieval over `knowledge_base/` using dense/TF-IDF + cosine vector indexing (`scikit-learn` / `numpy`, optional `sentence-transformers`/`FAISS`), integrated with the Google Gemini API (`GEMINI_API_KEY`) and honest retrieval-only mode when unconfigured.
- **Persistence & Auth**: Dual-mode architecture supporting zero-config local SQLite + JWT/Argon2 auth for immediate local execution AND full Supabase PostgreSQL + Supabase Auth + Row-Level Security (`supabase/migrations/001_initial_schema.sql`).

## Shared Circuit Schema
Every layer (Circuit Studio UI, Challenge Arena, Lesson examples, AI Tutor circuit cards, FastAPI validator, Qiskit simulator, and Code Generator) shares one validated JSON contract (`num_qubits`, `num_clbits`, `operations[]` with `gate`, `column`, `targets`, `controls`, `params`, `classical_bit`, `condition`).

## Verification Strategy
1. Backend Pytest suite validating quantum physics (Pauli-X, Hadamard, Bell, GHZ, parameterized angles, reduced density matrices, state fidelity, limits, auth, quiz/challenge evaluators, RAG).
2. Frontend TypeScript/build checks (`npm run build`) and automated Playwright browser E2E verification against live FastAPI + Next.js servers.
