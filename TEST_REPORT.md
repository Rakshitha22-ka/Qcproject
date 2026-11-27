# QCTutor Verification & Test Report

All checks below reflect executed commands and observed outputs collected after the final edits on this repository.

---

## 1. Summary Matrix

| Verification Check | Command / Target | Result | Notes |
| --- | --- | --- | --- |
| Persistent FAISS Index Build | `.\backend\.venv\Scripts\python.exe backend\scripts\rebuild_rag_index.py` | Passed (`Exit 0`) | 12 documents, 30 chunks, `BAAI/bge-small-en-v1.5`, 384 dims |
| Backend Pytest Suite | `.\backend\.venv\Scripts\python.exe -m pytest backend\tests -v` | **18 passed, 0 failed** (`156.64s`) | Covers E2E API, Qiskit engine, multi-format RAG, 12-query benchmark, live `ollama_rag`, out-of-domain guard, step-trace, DB regression |
| TypeScript Type Check | `cd frontend; npm run typecheck` (`tsc --noEmit`) | Passed (`Exit 0`) | 0 type errors |
| ESLint Check | `cd frontend; npm run lint` (`next lint`) | Passed (`Exit 0`) | `✔ No ESLint warnings or errors` |
| Next.js Production Build | `cd frontend; npm run build` | Passed (`Exit 0`) | 19 app routes compiled (`17` static + dynamic pages) including `/playground` |
| Live HTTP & API Probe | `verify_live.py` against `127.0.0.1:8000` & `localhost:3000` | Passed (`Exit 0`) | 15/15 frontend routes HTTP 200; live step-trace, live `ollama_rag`, font bundles, DB row counts verified |
| Automated Chrome DevTools | `browser` subagent on `http://localhost:3000` | **Blocked (Environment)** | Chrome remote debugging port unavailable (`ENOENT: ... DevToolsActivePort`) |

---

## 2. Observed 12-Query RAG Retrieval Benchmark

Run against the persisted `BAAI/bge-small-en-v1.5` + `FAISS IndexFlatIP` + gate-aware TF-IDF retriever (`top_k=5`):

- **Documents indexed:** `12` (`30` chunks, `384` dimensions)
- **Hits@1:** `12 / 12` (**`1.000`**)
- **Recall@3:** **`1.000`**
- **Recall@5:** **`1.000`**
- **Mean Reciprocal Rank (MRR):** **`1.0000`**
- Observed top-1 blended scores across all 12 queries ranged from `0.6967` (`01_foundations_and_qubits`) to `0.8334` (`09_quantum_interference_and_oracles`).

---

## 3. Observed Live AI Tutor Chat Outputs (`ollama:llama3.2:1b`)

| Query & Mode | Latency | `generation_mode` | Provider | Citations | Distinct Content Check |
| --- | --- | --- | --- | --- | --- |
| `"What is a qubit?"` (`simply`) | `39.89s` | `ollama_rag` | `ollama:llama3.2:1b` | 5 | Coin analogy + qubit explanation |
| `"What is the difference between X and Z gates?"` (`step_by_step`) | `39.99s` | `ollama_rag` | `ollama:llama3.2:1b` | 5 | Step-by-step Pauli-X vs Pauli-Z |
| `"How does a Bell state work?"` (`example`) | `38.92s` | `ollama_rag` | `ollama:llama3.2:1b` | 5 | Entangled pair example (`07_entanglement...`, `06_multi_qubit...`) |
| `"What is Grover's algorithm?"` (`simply`) | `36.26s` | `ollama_rag` | `ollama:llama3.2:1b` | 5 | Unstructured search intuition (`10_grover_and_qft...`) |
| `"What is photosynthesis?"` (`simply`) | `0.37s` | `out_of_scope` | `none` | 0 (`[]`) | Clean refusal without fabricated citations |

All 4 quantum answers were verified unique (`4 of 4`).

---

## 4. Live Quantum Step-Trace Verification (`POST /api/v1/quantum/step-trace`)

1. **Bell State (`H(q0)` -> `CX(q0, q1)`):**
   - Step 0 (`col=null`): `is_pure_state=true`, `has_entanglement=false`, `|00⟩: 1.0`.
   - Step 1 (`col=0`): `is_pure_state=true`, `has_entanglement=false`, `|00⟩: 0.5, |01⟩: 0.5`.
   - Step 2 (`col=1`): `is_pure_state=true`, `has_entanglement=true`, `|00⟩: 0.5, |11⟩: 0.5`.
2. **Teleportation-style Mid-Circuit Measurement (`H -> CX -> MEASURE`):**
   - Transitions final step to `is_pure_state=false` with note: *"Mixed / collapsed ensemble state computed via Qiskit Aer density_matrix simulator (single pure statevector omitted)."*

---

## 5. Production Font, Route & Data Preservation Verification

- **HTTP 200 Verified Routes (15 tested):** `/`, `/dashboard`, `/learning`, `/learning/intro-to-quantum-computing`, `/playground`, `/studio`, `/circuits`, `/tutor`, `/challenges`, `/challenges/create-bell-state`, `/quizzes`, `/progress`, `/settings`, `/login`, `/register`.
- **Self-Hosted CSS Fonts:** Inspected served `/_next/static/css/*.css` bundles; verified presence of `'Plus Jakarta Sans'`, `'Inter'`, and `'JetBrains Mono'`.
- **SQLite User Data Preservation (`backend/data/qctutor.db`):**
  - Pre-upgrade backup preserved at `backend/data/qctutor.db.pre-upgrade.bak`.
  - Live database row counts verified intact: `profiles=1`, `simulation_runs=2`, `lesson_progress=1`, `quiz_attempts=1`, `tutor_conversations=1`, `tutor_messages=6`, `lessons=18`, `quiz_questions=30`, `challenges=8`, `tutor_sources=12`, `tutor_chunks=30`.

---

## 6. Known Environment Limitation (Browser Tool)

Automated Chrome DevTools visual inspection (`browser` subagent) could not connect to a running Chrome remote-debugging instance (`ENOENT: no such file or directory, open 'C:\Users\raksh\AppData\Local\Google\Chrome\User Data\DevToolsActivePort'`). Route HTML responses, production Next.js compilation, ESLint rules, and bundled CSS font-family definitions were all verified directly via HTTP and CLI tooling instead.
