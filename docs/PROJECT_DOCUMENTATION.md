# QCTutor — Technical Documentation & Viva Preparation Guide

## 1. Project Abstract
QCTutor is an interactive, AI-powered quantum computing educational and simulation platform designed to bridge theoretical Dirac-notation pedagogy with hands-on quantum circuit engineering. Learners design multi-qubit quantum circuits in an IBM Quantum Composer-inspired graphical editor, execute authentic simulations via Qiskit and Qiskit Aer, inspect exact statevectors and partial-trace 3D Bloch spheres, solve fidelity-graded challenges, complete structured lessons and quizzes, and interact with a Retrieval-Augmented Generation (RAG) AI Quantum Tutor.

## 2. Problem Statement
Beginner and intermediate students often struggle with quantum computing because:
1. Textbook equations ($|\psi\rangle = \alpha|0\rangle + \beta|1\rangle$) feel disconnected from real circuit behavior.
2. Coding-only SDKs create a steep syntax barrier before core concepts like superposition, interference, and entanglement are understood.
3. Static tutorials cannot adapt to individual student weaknesses or explain why a specific circuit produced its measurement outcomes.

## 3. Objectives
- Provide a graphical, drag-and-drop quantum circuit studio supporting 23 gates/operations and real Qiskit Aer execution.
- Visualize exact theoretical vs. sampled probabilities, complex statevectors, reduced Bloch spheres (with partial-trace entanglement detection), and Q-Spheres.
- Deliver 18 structured KaTeX lessons, 30+ original quiz questions, and 8 fidelity-graded challenges.
- Implement genuine RAG retrieval over curated quantum computing documentation with configurable Gemini LLM synthesis.
- Track real student progress and generate explainable personalized recommendations.

## 4. Proposed System & Architecture

```mermaid
flowchart LR
    U[Student Browser] --> FE[Next.js 15 + TypeScript + Tailwind]
    FE -->|REST JSON + JWT| API[FastAPI /api/v1]
    API --> VAL[Circuit Validator & Safe Math Parser]
    VAL --> QIS[Qiskit 2.4 + Aer 0.17 Simulator]
    API --> RAG[TF-IDF + SVD Cosine Vector Retriever]
    RAG --> KB[knowledge_base/*.md]
    RAG --> LLM[Gemini API / Retrieval-Only Fallback]
    API --> EVAL[Qiskit State-Fidelity Challenge Grader]
    API --> PERS[Explainable Personalization Engine]
    API --> DB[(SQLite Local / Supabase PostgreSQL)]
```

## 5. Data Flow Diagram (Quantum Simulation)

```mermaid
sequenceDiagram
    participant Student
    participant Composer as Circuit Studio UI
    participant API as FastAPI /quantum/simulate
    participant Qiskit as Qiskit + AerSimulator
    Student->>Composer: Drag H on q0, CX(q0->q1)
    Composer->>API: POST CircuitDefinition JSON + shots
    API->>API: Validate qubits, columns, angles
    API->>Qiskit: Construct QuantumCircuit + Statevector + partial_trace
    Qiskit-->>API: Exact probs, counts, Bloch vectors, Q-Sphere, Qiskit code
    API-->>Composer: SimulationResponse JSON
    Composer-->>Student: Update Histogram, Statevector, 3D Bloch, Code
```

## 6. Use Case Diagram

```mermaid
flowchart TD
    S((Student))
    S --> UC1[Design & Simulate Quantum Circuits]
    S --> UC2[Study 18 KaTeX Lessons]
    S --> UC3[Take Topic Quizzes]
    S --> UC4[Solve Fidelity-Graded Challenges]
    S --> UC5[Ask RAG AI Quantum Tutor]
    S --> UC6[Track Mastery & Recommendations]
```

## 7. Entity-Relationship (ER) Diagram

```mermaid
erDiagram
    PROFILES ||--o{ CIRCUITS : owns
    PROFILES ||--o{ SIMULATION_RUNS : executes
    PROFILES ||--o{ LESSON_PROGRESS : tracks
    PROFILES ||--o{ QUIZ_ATTEMPTS : takes
    PROFILES ||--o{ CHALLENGE_SUBMISSIONS : submits
    PROFILES ||--o{ TOPIC_MASTERY : has
    PROFILES ||--o{ RECOMMENDATIONS : receives
    PROFILES ||--o{ TUTOR_CONVERSATIONS : starts
    TOPICS ||--o{ LESSONS : contains
    TOPICS ||--o{ QUIZ_QUESTIONS : contains
    TOPICS ||--o{ CHALLENGES : contains
    QUIZ_ATTEMPTS ||--o{ QUIZ_ANSWERS : records
    TUTOR_CONVERSATIONS ||--o{ TUTOR_MESSAGES : contains
    TUTOR_SOURCES ||--o{ TUTOR_CHUNKS : splits_into
```

## 8. Quantum Circuit Simulation Workflow
1. **JSON Representation:** Circuits use a unified schema (`num_qubits`, `num_clbits`, `operations[]`).
2. **Validation:** `validator.py` enforces qubit bounds ($1\text{–}8$), shot limits ($1\text{–}8192$), arity checks, same-column conflict prevention, and AST-based safe angle expression parsing (`math_parser.py`).
3. **Simulation (`simulator.py`):**
   - Pure unitary prefixes compute exact `Statevector.from_instruction(qc)` and reduced single-qubit density matrices via `partial_trace(sv, ...)`.
   - Circuits with mid-circuit measurements, resets, or classical feed-forward (such as Quantum Teleportation) execute via `AerSimulator(method="density_matrix")`.
   - Shot sampling executes on `AerSimulator.run(qc, shots=N)`.

## 9. AI Tutor RAG Architecture
1. Markdown sources in `knowledge_base/` are split by section headings into overlapping chunks.
2. `QuantumRAGIndex` (`app/rag/retriever.py`) computes TF-IDF n-gram vectors and `TruncatedSVD` latent embeddings stored in `tutor_chunks.embedding_json`.
3. User queries are ranked via blended TF-IDF + SVD cosine similarity plus heading overlap boost.
4. If `GEMINI_API_KEY` is configured, retrieved chunks ground the Gemini prompt; otherwise, the tutor transparently enters **Retrieval-Only Mode** displaying exact retrieved excerpts and similarity scores.

## 10. Personalized Learning Algorithm
For each topic, `personalization.py` computes:
$$\text{Mastery} = 0.35 \times \text{Lesson\%} + 0.40 \times \text{QuizAvg\%} + 0.25 \times \text{ChallengePass\%}$$
Topics are classified as `unexplored`, `needs_revision` ($<55\%$), `developing` ($55\text{–}74\%$), `proficient` ($75\text{–}89\%$), or `mastered` ($\ge 90\%$). Every recommendation records a human-readable `reason`.

## 11. Limitations & Future Enhancements
- **Limitations:** Maximum 8 qubits for fast interactive browser/CPU simulation; local SQLite mode does not send real SMTP password-reset emails; LLM synthesis requires `GEMINI_API_KEY`.
- **Future Enhancements:** Custom noise models (depolarizing/T1/T2), IBM Quantum Runtime hardware job submission, multi-user classroom cohorts.

## 12. Live Demonstration Script
1. Open `/` (Landing Page) and highlight the Bell-state hero and dark/light theme toggle.
2. Navigate to `/studio`: drag `H` onto `q0` and `CX` onto `q0 → q1`, inspect live Probability Histogram (`00` and `11` at 50%), Bloch Sphere (`purity = 0.500` entangled), and generated Qiskit Python code.
3. Load **Quantum Teleportation** from Examples to demonstrate classical conditional feed-forward.
4. Click **Explain** to view circuit-telemetry-grounded RAG analysis.
5. Open `/learning`, `/quizzes`, and `/challenges/create-bell-state` to demonstrate fidelity grading and live dashboard mastery updates on `/dashboard`.

## 13. Technical Viva Questions & Answers
1. **Q: Why does an entangled Bell-state qubit sit at the center $(0,0,0)$ of the Bloch sphere?**
   *A:* Tracing out its partner yields a maximally mixed reduced density matrix $\rho_A = I/2$ with purity $\text{Tr}(\rho_A^2) = 0.5$ and Bloch vector length $0$.
2. **Q: Does placing a CNOT gate always create entanglement?**
   *A:* No. Applying CNOT to computational basis states like $|10\rangle$ yields separable $|11\rangle$. QCTutor verifies entanglement via partial-trace purity $< 1$, never merely by checking gate names.
3. **Q: How does Challenge Arena grade equivalent circuits (e.g., `RY(π)` vs `X`)?**
   *A:* Using Qiskit's `state_fidelity(user_sv, target_sv)` ($|\langle\psi_{\text{user}}|\psi_{\text{target}}\rangle|^2$), which is invariant to global phase and gate decomposition.
4. **Q: How do you prevent arbitrary code execution in parameterized gates?**
   *A:* `math_parser.py` parses expressions into a Python AST and evaluates only whitelisted arithmetic operators and math constants (`pi`, `tau`, `sqrt`, `sin`, `cos`)—never `eval()` or `exec()`.
