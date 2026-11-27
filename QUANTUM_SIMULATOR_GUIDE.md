# QCTutor Quantum Simulation Engine & Studio Guide

All quantum state computations, measurements, circuit visualizations, and challenge grading in QCTutor run on genuine **Qiskit 2.4.2** and **Qiskit Aer 0.17.2** backends (`backend/app/quantum/`).

---

## 1. Core Simulation Endpoints

### `POST /api/v1/quantum/simulate`
- Validates circuit bounds (qubits `<= 8`, clbits `<= 8`, columns `<= 64`, operations `<= 256`, shots `<= 8192`), non-overlapping qubit slots per column, and angle expressions via `backend/app/quantum/validator.py`.
- Generates authentic Qiskit Python code and OpenQASM 2.0 export.
- Runs sampled shots via `qiskit_aer.AerSimulator` (`shots` and optional deterministic `seed`).
- Computes theoretical quantum state:
  - **Unitary circuits (or terminal measurements):** uses `qiskit.quantum_info.Statevector` for exact complex amplitudes, theoretical basis probabilities, Q-Sphere coordinates, and per-qubit reduced Bloch vectors (`partial_trace` purity).
  - **Mid-circuit measurements, resets, or classical feed-forward conditions (`condition`):** switches automatically to `AerSimulator(method="density_matrix")` (`DensityMatrix`) so ensemble diagonal probabilities and reduced single-qubit Bloch states remain physically exact.
- Generates deterministic plain-English `beginner_explanation` summarizing gate transformations, top outcomes, entanglement (`purity < 0.995` on any qubit), and sampling regime.

### `POST /api/v1/quantum/step-trace`
- Powers **Step-Through Circuit Execution Animation** in Circuit Studio (`frontend/components/circuit-composer/CircuitStudioWorkspace.tsx`).
- Evaluates the circuit column-by-column:
  - **Step 0 (`column: null`):** Exact initial ground state `|0...0⟩` (`100%` probability, pure state, zero entanglement).
  - **Step 1..K (ordered by circuit column `t0, t1, ...`):** Computes exact cumulative statevector while unitary (`is_pure_state: true`), and cleanly switches to Aer `density_matrix` (`is_pure_state: false`) once a column introduces mid-circuit `MEASURE`, `RESET`, or classical `condition` feed-forward control.
- Frontend synchronization highlights the active column (`activeColumn`) on `ComposerCanvas` and updates the Probability Histogram, 3D Bloch Spheres, and plain-English step banner live at `0.5x`, `1x`, or `2x` speed.

---

## 2. Qiskit Bitstring Ordering Convention

QCTutor preserves Qiskit's standard **little-endian qubit ordering** (`|q_{n-1} ... q_1 q_0⟩`):
- Rightmost bit = `q0`, leftmost bit = highest qubit (`q1` in a 2-qubit circuit).
- Example: Applying `H` on `q0` alone yields `|00⟩` (50%) and `|01⟩` (50%).
- Both the `SimulationResultsPanel` legend and `knowledge_base/11_qiskit_programming_guide.md` document this explicitly so beginners never misread multi-qubit basis labels.
