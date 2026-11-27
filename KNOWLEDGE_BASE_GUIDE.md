# QCTutor Knowledge Base Guide

QCTutor's AI Quantum Tutor is grounded in curated, beginner-friendly quantum computing documents stored in `knowledge_base/`.

---

## 1. Current Corpus (`12` Topic-Focused Files, `30` Chunks)

| File | Core Topics Covered |
| --- | --- |
| `knowledge_base/01_foundations_and_qubits.md` | Classical bits vs. qubits, computational basis `|0⟩` and `|1⟩`, linear combinations |
| `knowledge_base/02_dirac_notation_and_amplitudes.md` | Bra-ket notation, complex probability amplitudes, normalization |
| `knowledge_base/03_superposition_and_measurement.md` | Wave analogies & limits, Born's rule measurement collapse, basis choice |
| `knowledge_base/04_bloch_sphere_and_reduced_states.md` | Spherical angles `θ` and `φ`, global vs. relative phase, reduced purity |
| `knowledge_base/05_single_qubit_gates_and_rotations.md` | `H` (`H² = I`), `X`, `Y`, `Z`, `S`, `T`, `√X`, `RX`, `RY`, `RZ`, `P(φ)` |
| `knowledge_base/06_multi_qubit_gates_and_circuits.md` | Tensor products, `CX` (CNOT), `CY`, `CZ`, `CH`, `SWAP`, `CCX` (Toffoli) |
| `knowledge_base/07_entanglement_bell_and_ghz_states.md` | Bell pair synthesis (`H + CX`), GHZ states, reduced mixed states |
| `knowledge_base/08_quantum_teleportation.md` | No-Cloning Theorem, Bell measurement, classical feed-forward corrections |
| `knowledge_base/09_quantum_interference_and_oracles.md` | Phase kickback, Deutsch–Jozsa constant vs. balanced oracles, Bernstein–Vazirani |
| `knowledge_base/10_grover_and_qft_algorithms.md` | Grover oracle & diffusion amplification, Quantum Fourier Transform & Shor intuition |
| `knowledge_base/11_qiskit_programming_guide.md` | Qiskit little-endian qubit ordering (`q[n-1]...q[0]`), Aer counts vs. Statevector |
| `knowledge_base/12_quantum_applications_and_hardware.md` | QKD/BB84, quantum chemistry, optimization, NISQ decoherence, superconducting/trapped-ion hardware |

---

## 2. Adding New Sources (`.md`, `.txt`, `.html`, `.pdf`)

1. Drop any `.md`, `.markdown`, `.txt`, `.html`, `.htm`, or `.pdf` file into `knowledge_base/`.
2. For Markdown files, optionally include a metadata comment near the top so citations link directly to the relevant QCTutor route:
   ```markdown
   # Title of Concept

   <!-- topic: algorithms | url: /learning/grovers-search-intro -->

   ## Section Heading
   Clear explanation with analogies, circuit behavior, and KaTeX math...
   ```
3. Rebuild the persistent FAISS index and SQLite vector store:
   ```powershell
   .\backend\.venv\Scripts\python.exe backend\scripts\rebuild_rag_index.py
   ```
   Expected output prints indexed document count, stored deduplicated chunks, model `BAAI/bge-small-en-v1.5`, and embedding dimension `384`.
4. Verify retrieval behavior via `.\backend\.venv\Scripts\python.exe -m pytest backend\tests\test_rag_pipeline.py -v` or `POST /api/v1/tutor/retrieve`.

---

## 3. Out-of-Scope Behavior

When a user asks an unrelated non-quantum question (e.g., `"What is photosynthesis?"` or `"Bake cookies"`), `QuantumRAGIndex.retrieve()` enforces `min_semantic=0.58` and `min_blended=0.46`. Queries below threshold produce empty citations (`[]`) and trigger `generation_mode="out_of_scope"`, refusing honestly instead of fabricating citations.
