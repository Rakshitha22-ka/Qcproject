from __future__ import annotations

import json
import math
import uuid
from typing import Any, Dict, List

from app.db.database import db_session, utc_now_iso
from app.db.lesson_enrichment import LESSON_ENRICHMENT
from app.rag.retriever import rag_index

SQRT1_2 = 1.0 / math.sqrt(2.0)


def _c(
    num_qubits: int,
    ops: List[Dict[str, Any]],
    name: str,
    description: str = "",
    num_clbits: int | None = None,
) -> Dict[str, Any]:
    return {
        "num_qubits": num_qubits,
        "num_clbits": num_clbits if num_clbits is not None else num_qubits,
        "name": name,
        "description": description,
        "operations": ops,
    }


def _op(
    op_id: str,
    gate: str,
    col: int,
    targets: List[int],
    controls: List[int] | None = None,
    angle: float | None = None,
    expr: str | None = None,
    cbit: int | None = None,
    cond_bit: int | None = None,
) -> Dict[str, Any]:
    d: Dict[str, Any] = {
        "id": op_id,
        "gate": gate,
        "column": col,
        "targets": targets,
        "controls": controls or [],
    }
    if angle is not None or expr is not None:
        d["params"] = {"angle": angle, "expression": expr, "unit": "rad"}
    if cbit is not None:
        d["classical_bit"] = cbit
    if cond_bit is not None:
        d["condition"] = {"classical_bit": cond_bit, "value": 1}
    return d


TOPICS_SEED: List[Dict[str, Any]] = [
    {
        "slug": "quantum-foundations",
        "title": "Quantum Foundations & Qubits",
        "description": "Transition from classical binary logic to qubits, Dirac bra-ket notation, complex probability amplitudes, and the Bloch sphere.",
        "order_index": 1,
        "difficulty": "beginner",
    },
    {
        "slug": "superposition-measurement",
        "title": "Superposition & Measurement",
        "description": "Explore linear combinations of basis states, Born's rule, projective measurement collapse, and sampling statistics.",
        "order_index": 2,
        "difficulty": "beginner",
    },
    {
        "slug": "quantum-gates-circuits",
        "title": "Quantum Gates & Circuits",
        "description": "Master unitary single-qubit rotations, Pauli/Hadamard/Phase gates, multi-qubit controlled logic, and quantum circuit depth.",
        "order_index": 3,
        "difficulty": "beginner",
    },
    {
        "slug": "entanglement-protocols",
        "title": "Entanglement & Quantum Protocols",
        "description": "Understand non-separable Bell and GHZ states, reduced density matrices, and Quantum Teleportation with classical feed-forward.",
        "order_index": 4,
        "difficulty": "intermediate",
    },
    {
        "slug": "interference-oracles",
        "title": "Quantum Interference & Oracle Algorithms",
        "description": "Harness relative phases for constructive/destructive interference in Deutsch–Jozsa and Bernstein–Vazirani.",
        "order_index": 5,
        "difficulty": "intermediate",
    },
    {
        "slug": "advanced-algorithms-apps",
        "title": "Grover, QFT & Real-World Applications",
        "description": "Dive into amplitude amplification, Quantum Fourier Transform, cryptography, quantum chemistry, and optimization.",
        "order_index": 6,
        "difficulty": "advanced",
    },
]


LESSONS_SEED: List[Dict[str, Any]] = [
    {
        "topic_slug": "quantum-foundations",
        "slug": "intro-to-quantum-computing",
        "title": "Introduction to Quantum Computing",
        "summary": "Discover why quantum mechanics enables fundamentally new information processing beyond classical transistors.",
        "difficulty": "beginner",
        "estimated_minutes": 10,
        "order_index": 1,
        "objectives": [
            "Explain the physical limits motivating quantum computation",
            "Distinguish exponential quantum state spaces from classical registers",
            "Identify problems suited for quantum speedups",
        ],
        "equations": ["\\dim(\\mathcal{H}_n) = 2^n", "|\\psi\\rangle = \\alpha|0\\rangle + \\beta|1\\rangle"],
        "content_markdown": """### Why Quantum Computing?
Classical computers encode all data as sequences of bits (`0` or `1`) manipulated by deterministic Boolean logic gates. While extraordinarily versatile, simulating quantum systems or searching exponentially large structured spaces quickly overwhelms classical memory because tracking $n$ interacting quantum particles requires $2^n$ complex amplitudes.

### Computing with Quantum Mechanics
Quantum computers encode information in **qubits**—two-level physical quantum systems such as superconducting transmon circuits, trapped ions, or photonic polarizations—and manipulate them using **superposition**, **interference**, and **entanglement**.

### Not Faster at Everything
Quantum computers do not blindly try all answers at once like a parallel brute-force search. Instead, quantum algorithms carefully choreograph probability amplitudes so wrong answers cancel (**destructive interference**) while correct solutions reinforce (**constructive interference**).""",
        "takeaways": [
            "An n-qubit register spans a 2^n-dimensional complex vector space.",
            "Quantum speedups rely on interference and entanglement, not brute-force parallelism.",
        ],
        "practice_questions": [
            {"q": "How many complex amplitudes describe a pure 4-qubit state?", "a": "2^4 = 16 complex amplitudes."},
        ],
        "sample_circuit": _c(1, [_op("l1-h", "H", 0, [0]), _op("l1-m", "MEASURE", 1, [0], cbit=0)], "First Quantum Superposition", "Prepare |+⟩ with a Hadamard gate."),
    },
    {
        "topic_slug": "quantum-foundations",
        "slug": "classical-bits-vs-qubits",
        "title": "Classical Bits vs. Quantum Bits",
        "summary": "Compare deterministic binary voltage levels with coherent two-state quantum vectors.",
        "difficulty": "beginner",
        "estimated_minutes": 10,
        "order_index": 2,
        "objectives": [
            "Contrast classical bit operations with reversible unitary qubit gates",
            "Understand why reading a qubit alters its state",
        ],
        "equations": ["0, 1 \\in \\{0, 1\\} \\quad \\text{vs.} \\quad |\\psi\\rangle \\in \\mathbb{C}^2"],
        "content_markdown": """### Classical Bits
A classical bit is always unambiguously `0` or `1` before, during, and after reading it. Classical gates like `AND` and `OR` are irreversible: given `AND(a, b) = 0`, you cannot uniquely reconstruct `(a, b)`.

### Quantum Bits (Qubits)
A qubit can reside in a coherent linear combination of $|0\\rangle$ and $|1\\rangle$ prior to measurement. Every quantum gate (other than measurement and reset) is **reversible and unitary** ($U^\\dagger U = I$).

### Flipping a Qubit with Pauli-X
The quantum analog of the classical `NOT` gate is the **Pauli-X** gate: it maps $|0\\rangle \\to |1\\rangle$ and $|1\\rangle \\to |0\\rangle$.""",
        "takeaways": [
            "Classical gates can discard bits; unitary quantum gates are strictly reversible.",
            "Pauli-X acts like a classical NOT gate on basis states.",
        ],
        "practice_questions": [
            {"q": "What does applying Pauli-X twice to |0⟩ produce?", "a": "|0⟩, because X^2 = I."},
        ],
        "sample_circuit": _c(1, [_op("l2-x", "X", 0, [0]), _op("l2-m", "MEASURE", 1, [0], cbit=0)], "Quantum NOT (Pauli-X)", "Flips |0⟩ to |1⟩ deterministically."),
    },
    {
        "topic_slug": "quantum-foundations",
        "slug": "qubits-and-dirac-notation",
        "title": "Qubits and Dirac Notation",
        "summary": "Read and write quantum states fluently using ket vectors, bra dual vectors, and inner/outer products.",
        "difficulty": "beginner",
        "estimated_minutes": 12,
        "order_index": 3,
        "objectives": [
            "Represent |0⟩, |1⟩, |+⟩, and |-⟩ as column vectors",
            "Compute inner products ⟨φ|ψ⟩ and tensor products |a⟩⊗|b⟩",
        ],
        "equations": ["|0\\rangle = \\begin{bmatrix}1\\\\0\\end{bmatrix}, \\quad |1\\rangle = \\begin{bmatrix}0\\\\1\\end{bmatrix}", "\\langle\\phi|\\psi\\rangle = \\alpha^*\\gamma + \\beta^*\\delta"],
        "content_markdown": """### Kets and Bras
In Dirac notation, a column vector is called a **ket** $|\\psi\\rangle$, and its conjugate transpose (row vector) is a **bra** $\\langle\\psi| = (|\\psi\\rangle)^\\dagger$.

### Computational Basis States
The orthonormal computational basis vectors are $|0\\rangle = [1, 0]^T$ and $|1\\rangle = [0, 1]^T$. Their orthogonality is expressed as $\\langle 0|1\\rangle = 0$ and normalization as $\\langle 0|0\\rangle = \\langle 1|1\\rangle = 1$.

### Tensor Products for Multiple Qubits
Two qubits $|q_1\\rangle$ and $|q_0\\rangle$ combine via the Kronecker product $|q_1\\rangle \\otimes |q_0\\rangle = |q_1 q_0\\rangle$. Note that Qiskit labels the rightmost bit as `q0`.""",
        "takeaways": [
            "A ket |ψ⟩ is a column vector; a bra ⟨ψ| is its conjugate-transpose row vector.",
            "Inner product ⟨0|1⟩ = 0 confirms computational basis orthogonality.",
        ],
        "practice_questions": [
            {"q": "What is ⟨+|−⟩?", "a": "0, because |+⟩ and |−⟩ are orthogonal."},
        ],
        "sample_circuit": _c(2, [_op("l3-x", "X", 0, [1]), _op("l3-h", "H", 0, [0]), _op("l3-m0", "MEASURE", 1, [0], cbit=0), _op("l3-m1", "MEASURE", 1, [1], cbit=1)], "Tensor Product |1⟩ ⊗ |+⟩", "Prepares q1=|1⟩ and q0=|+⟩."),
    },
    {
        "topic_slug": "quantum-foundations",
        "slug": "complex-numbers-and-quantum-states",
        "title": "Complex Numbers and Quantum States",
        "summary": "Understand complex amplitudes, magnitudes, normalization, and global vs. relative quantum phases.",
        "difficulty": "beginner",
        "estimated_minutes": 14,
        "order_index": 4,
        "objectives": [
            "Verify state normalization |α|² + |β|² = 1",
            "Distinguish unobservable global phase from physically meaningful relative phase",
        ],
        "equations": ["|\\alpha|^2 + |\\beta|^2 = 1", "|\\pm i\\rangle = \\frac{|0\\rangle \\pm i|1\\rangle}{\\sqrt{2}}"],
        "content_markdown": """### Why Complex Amplitudes?
Quantum probabilities are computed as squared magnitudes of complex numbers: $P(0) = |\\alpha|^2 = \\alpha^*\\alpha$. Allowing $\\alpha, \\beta \\in \\mathbb{C}$ provides an extra **phase angle** degree of freedom critical for interference.

### Global vs. Relative Phase
Multiplying an entire state by $e^{i\\gamma}$ changes nothing observable. However, changing the **relative phase** between $|0\\rangle$ and $|1\\rangle$—such as applying $S$ to $|+\\rangle$ to produce $|+i\\rangle = \\frac{|0\\rangle + i|1\\rangle}{\\sqrt{2}}$—rotates the qubit around the Bloch Z-axis!""",
        "takeaways": [
            "Probabilities equal squared magnitudes |α|² and sum to 1.",
            "Relative phase is measurable through basis-change gates like H.",
        ],
        "practice_questions": [
            {"q": "What are P(0) and P(1) for (|0⟩ + i|1⟩)/√2?", "a": "P(0) = 0.5 and P(1) = |i/√2|² = 0.5."},
        ],
        "sample_circuit": _c(1, [_op("l4-h", "H", 0, [0]), _op("l4-s", "S", 1, [0])], "Complex Relative Phase |+i⟩", "H followed by S places state at +Y on the Bloch sphere."),
    },
    {
        "topic_slug": "quantum-foundations",
        "slug": "the-bloch-sphere",
        "title": "The Bloch Sphere",
        "summary": "Visualize single-qubit pure and mixed states geometrically in 3D Cartesian and spherical coordinates.",
        "difficulty": "beginner",
        "estimated_minutes": 12,
        "order_index": 5,
        "objectives": [
            "Map spherical angles (θ, φ) to Cartesian Bloch coordinates (x, y, z)",
            "Interpret single-qubit gates as 3D axis rotations",
        ],
        "equations": ["|\\psi\\rangle = \\cos(\\theta/2)|0\\rangle + e^{i\\phi}\\sin(\\theta/2)|1\\rangle", "(x, y, z) = (\\sin\\theta\\cos\\phi, \\sin\\theta\\sin\\phi, \\cos\\theta)"],
        "content_markdown": """### Geometry of a Single Qubit
After factoring out global phase and normalization, any single-qubit pure state maps bijectively onto the surface of the unit sphere—the **Bloch sphere**:
- North pole ($+Z$): $|0\\rangle$
- South pole ($-Z$): $|1\\rangle$
- Equator ($+X, -X$): $|+\\rangle, |-\\rangle$
- Equator ($+Y, -Y$): $|+i\\rangle, |-i\\rangle$

### Rotations and Entanglement
Parameterized gates $R_X(\\theta), R_Y(\\theta), R_Z(\\theta)$ rotate the Bloch vector continuously by $\\theta$ radians around the respective axis. Notice that if a qubit becomes entangled with another qubit, its reduced Bloch vector shrinks inside the sphere ($|\\vec{r}| < 1$)!""",
        "takeaways": [
            "Pure single-qubit states lie on the surface of the unit Bloch sphere (|r| = 1).",
            "Orthogonal states like |0⟩ and |1⟩ sit at antipodal points (180° apart).",
        ],
        "practice_questions": [
            {"q": "Where does RY(π/2)|0⟩ point on the Bloch sphere?", "a": "Along +X (the |+⟩ state at θ=π/2, φ=0)."},
        ],
        "sample_circuit": _c(1, [_op("l5-ry", "RY", 0, [0], angle=math.pi / 3, expr="pi/3"), _op("l5-rz", "RZ", 1, [0], angle=math.pi / 4, expr="pi/4")], "Bloch Rotation Trajectory", "Rotates state by θ=π/3 and azimuth φ=π/4."),
    },
    {
        "topic_slug": "superposition-measurement",
        "slug": "quantum-superposition",
        "title": "Quantum Superposition",
        "summary": "Build uniform and biased superpositions across one or more qubits using Hadamard and rotation gates.",
        "difficulty": "beginner",
        "estimated_minutes": 12,
        "order_index": 6,
        "objectives": [
            "Construct equal superpositions across n qubits using H⊗n",
            "Create biased superpositions using RY(θ)",
        ],
        "equations": ["H^{\\otimes n}|0\\rangle^{\\otimes n} = \\frac{1}{\\sqrt{2^n}}\\sum_{x\\in\\{0,1\\}^n}|x\\rangle"],
        "content_markdown": """### Uniform Superposition
Applying a Hadamard gate to every qubit initialized in $|0\\rangle$ creates a uniform superposition over all $2^n$ bitstrings simultaneously. For 2 qubits, $H^{\\otimes 2}|00\\rangle = \\frac{1}{2}(|00\\rangle + |01\\rangle + |10\\rangle + |11\\rangle)$.

### Tunable Superpositions
Using $R_Y(\\theta)|0\\rangle = \\cos(\\theta/2)|0\\rangle + \\sin(\\theta/2)|1\\rangle$, you can continuously tune outcome probabilities between 0% and 100%.""",
        "takeaways": [
            "Hadamard transforms |0⟩ and |1⟩ into equal-amplitude superpositions.",
            "n parallel Hadamards span all 2^n basis states equally.",
        ],
        "practice_questions": [
            {"q": "What is the probability of measuring each outcome in H⊗3|000⟩?", "a": "1/8 = 12.5%."},
        ],
        "sample_circuit": _c(2, [_op("l6-h0", "H", 0, [0]), _op("l6-h1", "H", 0, [1]), _op("l6-m0", "MEASURE", 1, [0], cbit=0), _op("l6-m1", "MEASURE", 1, [1], cbit=1)], "2-Qubit Uniform Superposition", "Equal 25% probabilities across 00, 01, 10, 11."),
    },
    {
        "topic_slug": "superposition-measurement",
        "slug": "quantum-measurement",
        "title": "Quantum Measurement & Born's Rule",
        "summary": "Understand projective measurement, Born probabilities, wavefunction collapse, and shot-sampling variance.",
        "difficulty": "beginner",
        "estimated_minutes": 12,
        "order_index": 7,
        "objectives": [
            "Apply Born's rule to compute measurement probabilities from amplitudes",
            "Explain why multiple shots are required to estimate probabilities experimentally",
        ],
        "equations": ["P(m) = |\\langle m|\\psi\\rangle|^2", "\\sigma_{\\hat{p}} = \\sqrt{\\frac{p(1-p)}{N_{\\text{shots}}}}"],
        "content_markdown": """### Born's Rule & Collapse
Measuring a qubit in the computational basis projects it onto either $|0\\rangle$ or $|1\\rangle$ with probabilities $|\\alpha|^2$ and $|\\beta|^2$. A single measurement returns only one classical bit, destroying the superposition.

### Shot Sampling
To reconstruct the probability distribution on real hardware or Qiskit Aer, we repeat the identical circuit `N` times (**shots**). Because sampling is stochastic, finite shot counts fluctuate around theoretical Born probabilities by $\\sim 1/\\sqrt{N}$.""",
        "takeaways": [
            "Measurement is non-unitary and collapses coherent superpositions.",
            "Increasing shots reduces statistical sampling noise proportional to 1/√N.",
        ],
        "practice_questions": [
            {"q": "If a state has P(0)=0.25 and you run 1000 shots, roughly how many 0s are expected?", "a": "Around 250 ± 14 counts."},
        ],
        "sample_circuit": _c(1, [_op("l7-ry", "RY", 0, [0], angle=math.pi / 3, expr="pi/3"), _op("l7-m", "MEASURE", 1, [0], cbit=0)], "Biased Born Sampling (75% / 25%)", "RY(pi/3) yields P(0)=0.75 and P(1)=0.25."),
    },
    {
        "topic_slug": "quantum-gates-circuits",
        "slug": "single-qubit-gates",
        "title": "Single-Qubit Quantum Gates",
        "summary": "Master Pauli X/Y/Z, Hadamard, S/T phase gates, SX, and continuous RX/RY/RZ/Phase rotations.",
        "difficulty": "beginner",
        "estimated_minutes": 14,
        "order_index": 8,
        "objectives": [
            "Recognize the matrix actions of Pauli, Hadamard, and Clifford+T gates",
            "Decompose arbitrary single-qubit unitaries using ZYZ/rotation gates",
        ],
        "equations": ["H = \\frac{1}{\\sqrt{2}}\\begin{bmatrix}1&1\\\\1&-1\\end{bmatrix}, \\quad T = \\begin{bmatrix}1&0\\\\0&e^{i\\pi/4}\\end{bmatrix}"],
        "content_markdown": """### Core Single-Qubit Gates
- **Pauli Group ($I, X, Y, Z$)**: Bit flip ($X$), bit+phase flip ($Y$), and phase flip ($Z$).
- **Clifford Phase ($S, S^\\dagger, SX$)**: $S^2 = Z$, $(SX)^2 = X$.
- **Non-Clifford $T$ Gate**: $T^2 = S$, essential for universal fault-tolerant quantum computing.
- **Continuous Rotations ($R_X, R_Y, R_Z, P$)**: Parameterized by an angle $\\theta$. Every single-qubit gate can be built from rotations.""",
        "takeaways": [
            "All single-qubit gates are 2×2 unitary matrices.",
            "Adding T to Clifford gates {H, S, CX} unlocks universal quantum computation.",
        ],
        "practice_questions": [
            {"q": "Which single-qubit gate squares to X?", "a": "The SX (√X) gate."},
        ],
        "sample_circuit": _c(1, [_op("l8-sx", "SX", 0, [0]), _op("l8-sx2", "SX", 1, [0]), _op("l8-m", "MEASURE", 2, [0], cbit=0)], "Two SX Gates Equal X", "Applying SX twice flips |0⟩ to |1⟩."),
    },
    {
        "topic_slug": "quantum-gates-circuits",
        "slug": "multi-qubit-gates",
        "title": "Multi-Qubit Controlled & SWAP Gates",
        "summary": "Learn how CX, CY, CZ, CH, SWAP, and Toffoli (CCX) couple qubits together.",
        "difficulty": "beginner",
        "estimated_minutes": 14,
        "order_index": 9,
        "objectives": [
            "Trace truth tables and matrix actions for CNOT, CZ, SWAP, and Toffoli",
            "Understand why CNOT requires a superposed control to generate entanglement",
        ],
        "equations": ["\\text{CNOT}|c, t\\rangle = |c, t \\oplus c\\rangle", "\\text{CCX}|a, b, c\\rangle = |a, b, c \\oplus (a \\cdot b)\\rangle"],
        "content_markdown": """### Controlled Two-Qubit Logic
Controlled gates apply a unitary operation to a **target** qubit only when the **control** qubit is in state $|1\\rangle$:
- **CNOT ($CX$)**: Flips target when control is $|1\\rangle$. Notice that `CX` applied to $|10\\rangle$ simply produces $|11\\rangle$—a separable classical state, NOT entanglement!
- **CZ**: Flips the phase of $|11\\rangle \\to -|11\\rangle$, symmetric between both qubits.
- **SWAP**: Exchanges qubit states $|ab\\rangle \\to |ba\\rangle$.
- **Toffoli ($CCX$)**: Flips target only when both controls are $|1\\rangle$.""",
        "takeaways": [
            "A CNOT gate alone does not guarantee entanglement—the control must be in superposition.",
            "Toffoli (CCX) can implement universal classical reversible logic like NAND.",
        ],
        "practice_questions": [
            {"q": "What is the output of CCX applied to |110⟩?", "a": "|111⟩ (both controls are 1, so the target flips from 0 to 1)."},
        ],
        "sample_circuit": _c(3, [_op("l9-x0", "X", 0, [0]), _op("l9-x1", "X", 0, [1]), _op("l9-ccx", "CCX", 1, [2], controls=[0, 1]), _op("l9-m0", "MEASURE", 2, [0], cbit=0), _op("l9-m1", "MEASURE", 2, [1], cbit=1), _op("l9-m2", "MEASURE", 2, [2], cbit=2)], "Toffoli (CCX) Reversible AND", "Flips q2 only when q0=1 and q1=1."),
    },
    {
        "topic_slug": "quantum-gates-circuits",
        "slug": "quantum-circuits",
        "title": "Quantum Circuits, Depth & Execution",
        "summary": "Compose multi-column gate schedules, barriers, resets, and measurements cleanly.",
        "difficulty": "beginner",
        "estimated_minutes": 10,
        "order_index": 10,
        "objectives": [
            "Read horizontal qubit wires left-to-right (reverse of matrix multiplication order)",
            "Measure circuit depth and understand parallel gate columns",
        ],
        "equations": ["|\\psi_{\\text{out}}\\rangle = U_k \\cdots U_2 U_1 |0\\rangle"],
        "content_markdown": """### Reading Quantum Circuit Diagrams
Time flows **left to right** along horizontal qubit wires (`q0, q1, ...`), whereas operator multiplication applies right to left ($U_2 U_1 |\\psi\\rangle$ applies $U_1$ first).

### Parallelism & Circuit Depth
Gates on disjoint qubits in the same time slice execute in parallel and contribute only 1 layer to the **circuit depth**. Minimizing circuit depth is crucial on real hardware to limit decoherence.""",
        "takeaways": [
            "Circuit diagrams execute left-to-right; matrix algebra multiplies right-to-left.",
            "Barriers organize visual stages and prevent compiler reordering across boundaries.",
        ],
        "practice_questions": [
            {"q": "If H is on q0 at col 0 and X is on q1 at col 0, what is the circuit depth?", "a": "Depth 1 (both gates run in parallel)."},
        ],
        "sample_circuit": _c(2, [_op("l10-h0", "H", 0, [0]), _op("l10-x1", "X", 0, [1]), _op("l10-bar", "BARRIER", 1, [0, 1]), _op("l10-swap", "SWAP", 2, [0, 1])], "Parallel Gates + SWAP", "Shows depth-1 parallel layer followed by SWAP."),
    },
    {
        "topic_slug": "entanglement-protocols",
        "slug": "quantum-entanglement",
        "title": "Quantum Entanglement & Reduced States",
        "summary": "Distinguish separable product states from entangled states using partial trace and purity.",
        "difficulty": "intermediate",
        "estimated_minutes": 15,
        "order_index": 11,
        "objectives": [
            "Test whether a two-qubit state factors as |ψ_A⟩ ⊗ |ψ_B⟩",
            "Interpret reduced density matrix purity Tr(ρ_k²) < 1 as an entanglement signature",
        ],
        "equations": ["|\\Psi\\rangle \\neq |\\psi_A\\rangle \\otimes |\\psi_B\\rangle", "\\rho_A = \\text{Tr}_B(|\\Psi\\rangle\\langle\\Psi|)"],
        "content_markdown": """### Non-Separable Correlations
Two qubits are **entangled** if their joint state cannot be written as a single product $|\\psi_A\\rangle \\otimes |\\psi_B\\rangle$.

### Inspecting Entanglement via Partial Trace
When you trace out qubit B from a maximally entangled Bell state, the remaining single-qubit state $\\rho_A = I/2$ has purity $0.5$ and Bloch vector length $0$. In QCTutor's Bloch Sphere tab, entangled qubits are explicitly marked as mixed reduced states rather than misleadingly plotted on the sphere surface!""",
        "takeaways": [
            "Entangled subsystems do not possess independent pure statevectors.",
            "Single-qubit purity < 1 for a global pure state certifies entanglement.",
        ],
        "practice_questions": [
            {"q": "What is the Bloch vector length of each qubit in (|00⟩+|11⟩)/√2?", "a": "0 (completely mixed reduced state at the origin)."},
        ],
        "sample_circuit": _c(2, [_op("l11-h", "H", 0, [0]), _op("l11-cx", "CX", 1, [1], controls=[0])], "Entanglement Purity Check", "Inspect the Bloch Sphere panel to see purity = 0.5!"),
    },
    {
        "topic_slug": "entanglement-protocols",
        "slug": "bell-states",
        "title": "The Four Bell States",
        "summary": "Construct all four maximally entangled Bell basis states |Φ±⟩ and |Ψ±⟩.",
        "difficulty": "intermediate",
        "estimated_minutes": 14,
        "order_index": 12,
        "objectives": [
            "Generate |Φ+⟩, |Φ-⟩, |Ψ+⟩, and |Ψ-⟩ from computational basis inputs",
            "Predict correlated and anti-correlated measurement outcomes",
        ],
        "equations": ["|\\Phi^{\\pm}\\rangle = \\frac{|00\\rangle \\pm |11\\rangle}{\\sqrt{2}}, \\quad |\\Psi^{\\pm}\\rangle = \\frac{|01\\rangle \\pm |10\\rangle}{\\sqrt{2}}"],
        "content_markdown": """### The Bell Basis
The four Bell states form a complete maximally entangled orthonormal basis for two qubits:
1. $|\\Phi^+\\rangle$: `H(0); CX(0,1)` on $|00\\rangle$
2. $|\\Phi^-\\rangle$: `X(0); H(0); CX(0,1)` on $|00\\rangle$
3. $|\\Psi^+\\rangle$: `H(0); X(1); CX(0,1)` on $|00\\rangle$
4. $|\\Psi^-\\rangle$: `X(0); X(1); H(0); CX(0,1)` on $|00\\rangle$

Notice how flipping `q1` before `CX` swaps correlated (`00/11`) outcomes into anti-correlated (`01/10`) outcomes!""",
        "takeaways": [
            "Bell states exhibit 100% correlation (|Φ±⟩) or anti-correlation (|Ψ±⟩) in the Z-basis.",
            "Changing input basis states prior to H+CX selects among the four Bell states.",
        ],
        "practice_questions": [
            {"q": "Which Bell state only measures '01' and '10'?", "a": "|Ψ+⟩ or |Ψ-⟩."},
        ],
        "sample_circuit": _c(2, [_op("l12-h", "H", 0, [0]), _op("l12-x1", "X", 0, [1]), _op("l12-cx", "CX", 1, [1], controls=[0]), _op("l12-m0", "MEASURE", 2, [0], cbit=0), _op("l12-m1", "MEASURE", 2, [1], cbit=1)], "Bell State |Ψ+⟩", "Produces anti-correlated outcomes 01 and 10."),
    },
    {
        "topic_slug": "entanglement-protocols",
        "slug": "quantum-teleportation",
        "title": "Quantum Teleportation",
        "summary": "Transfer an unknown quantum state across space using a shared Bell pair and two classical bits.",
        "difficulty": "intermediate",
        "estimated_minutes": 16,
        "order_index": 13,
        "objectives": [
            "Trace the three stages of quantum teleportation: Bell sharing, Bell projection, and Pauli correction",
            "Explain why teleportation obeys no-cloning and causality",
        ],
        "equations": ["|\\psi\\rangle_A |\\Phi^+\\rangle_{AB} = \\frac{1}{2}\\sum_{a,b\\in\\{0,1\\}} |B_{ab}\\rangle \\otimes (Z^a X^b |\\psi\\rangle)_B"],
        "content_markdown": """### Teleporting a Quantum State
Alice wants to send an unknown state $|\\psi\\rangle$ on `q0` to Bob (`q2`) without physically transmitting the qubit:
1. Share a Bell pair $|\\Phi^+\\rangle$ across `q1` (Alice) and `q2` (Bob).
2. Alice applies `CX(q0, q1)` and `H(q0)`, then measures `q0 -> c0` and `q1 -> c1`.
3. Alice sends classical bits `(c0, c1)` to Bob. Bob applies `X(q2)` if `c1 == 1` and `Z(q2)` if `c0 == 1`.

Because Bob needs Alice's 2 classical bits before recovering $|\\psi\\rangle$, no faster-than-light signaling occurs, and Alice's copy collapses—satisfying the no-cloning theorem!""",
        "takeaways": [
            "Teleportation moves quantum information, not matter, and requires 2 classical bits.",
            "Classical feed-forward gates X and Z restore the exact original Bloch vector on Bob's qubit.",
        ],
        "practice_questions": [
            {"q": "Why doesn't quantum teleportation violate the no-cloning theorem?", "a": "Alice's measurement destroys her copy of |ψ⟩ when projecting onto the Bell basis."},
        ],
        "sample_circuit": _c(3, [
            _op("l13-ry", "RY", 0, [0], angle=math.pi / 3, expr="pi/3"),
            _op("l13-h1", "H", 0, [1]),
            _op("l13-cx12", "CX", 1, [2], controls=[1]),
            _op("l13-bar", "BARRIER", 2, [0, 1, 2]),
            _op("l13-cx01", "CX", 3, [1], controls=[0]),
            _op("l13-h0", "H", 4, [0]),
            _op("l13-m0", "MEASURE", 5, [0], cbit=0),
            _op("l13-m1", "MEASURE", 5, [1], cbit=1),
            _op("l13-x2", "X", 6, [2], cond_bit=1),
            _op("l13-z2", "Z", 7, [2], cond_bit=0),
            _op("l13-m2", "MEASURE", 8, [2], cbit=2),
        ], "Quantum Teleportation", "Teleports RY(pi/3)|0⟩ from q0 to q2."),
    },
    {
        "topic_slug": "interference-oracles",
        "slug": "quantum-interference",
        "title": "Quantum Interference & Phase Kickback",
        "summary": "See how relative phases convert constructive/destructive interference into deterministic answers.",
        "difficulty": "intermediate",
        "estimated_minutes": 14,
        "order_index": 14,
        "objectives": [
            "Compute output probabilities of H → P(φ) → H interference circuits",
            "Explain phase kickback from a target qubit in |-⟩ back onto a control qubit",
        ],
        "equations": ["H P(\\phi) H |0\\rangle = e^{i\\phi/2}\\left(\\cos(\\phi/2)|0\\rangle - i\\sin(\\phi/2)|1\\rangle\\right)"],
        "content_markdown": """### Interferometers on a Qubit
Think of $H \\to P(\\phi) \\to H$ as a quantum Mach–Zehnder interferometer. The first `H` splits $|0\\rangle$ into two paths ($|0\\rangle$ and $|1\\rangle$). `P(φ)` shifts the relative phase of the $|1\\rangle$ arm. The second `H` recombines the paths so amplitudes interfere:
- At $\\phi = 0$: constructive on $|0\\rangle$ ($P(0)=1$).
- At $\\phi = \\pi$ (`Z`): destructive on $|0\\rangle$, constructive on $|1\\rangle$ ($P(1)=1$).

### Phase Kickback
When a controlled gate targets an eigenstate $|u\\rangle$ ($U|u\\rangle = e^{i\\theta}|u\\rangle$), the eigenvalue phase kicks back onto the **control** qubit!""",
        "takeaways": [
            "Relative phase drives quantum interference when followed by Hadamard.",
            "Phase kickback lets oracles encode classical function values into control qubit phases.",
        ],
        "practice_questions": [
            {"q": "What does H → Z → H do to |0⟩?", "a": "Produces |1⟩ deterministically (HZH = X)."},
        ],
        "sample_circuit": _c(1, [_op("l14-h1", "H", 0, [0]), _op("l14-z", "Z", 1, [0]), _op("l14-h2", "H", 2, [0]), _op("l14-m", "MEASURE", 3, [0], cbit=0)], "H-Z-H Quantum Interference", "Destructive interference eliminates |0⟩ completely."),
    },
    {
        "topic_slug": "interference-oracles",
        "slug": "deutsch-jozsa-algorithm",
        "title": "Deutsch–Jozsa Algorithm",
        "summary": "Distinguish constant vs. balanced Boolean functions in a single quantum oracle query.",
        "difficulty": "intermediate",
        "estimated_minutes": 16,
        "order_index": 15,
        "objectives": [
            "Contrast 2^(n-1)+1 worst-case classical queries with 1 quantum query",
            "Build a balanced CNOT oracle with an ancilla in |-⟩",
        ],
        "equations": ["U_f |x\\rangle|-\\rangle = (-1)^{f(x)}|x\\rangle|-\\rangle"],
        "content_markdown": """### The Promise Problem
Given $f:\\{0,1\\}^n \\to \\{0,1\\}$ promised to be either constant or balanced, a deterministic classical solver must query up to $2^{n-1} + 1$ inputs.

### Single-Query Quantum Solution
1. Prepare $n$ input qubits in $|0\\rangle$ and ancilla in $|1\\rangle$ (`X`).
2. Apply `H` to all $n+1$ qubits.
3. Call the oracle $U_f$: balanced `CX` gates kick back $(-1)^{f(x)}$ phases.
4. Apply `H` to the $n$ input qubits and measure.
If $f$ is constant, the input register measures `0...0` with 100% probability; if balanced, `0...0` has **0% probability**.""",
        "takeaways": [
            "Deutsch–Jozsa demonstrates an exponential deterministic query separation.",
            "Phase kickback turns bit-addition on the ancilla into relative phase flips on inputs.",
        ],
        "practice_questions": [
            {"q": "What input measurement outcome proves the oracle is NOT constant?", "a": "Any bitstring other than 00...0."},
        ],
        "sample_circuit": _c(3, [
            _op("l15-x2", "X", 0, [2]),
            _op("l15-h0", "H", 1, [0]),
            _op("l15-h1", "H", 1, [1]),
            _op("l15-h2", "H", 1, [2]),
            _op("l15-cx0", "CX", 2, [2], controls=[0]),
            _op("l15-cx1", "CX", 3, [2], controls=[1]),
            _op("l15-hf0", "H", 4, [0]),
            _op("l15-hf1", "H", 4, [1]),
            _op("l15-m0", "MEASURE", 5, [0], cbit=0),
            _op("l15-m1", "MEASURE", 5, [1], cbit=1),
        ], "Deutsch–Jozsa Balanced Oracle", "Measures '11' (never '00') in one query.", num_clbits=2),
    },
    {
        "topic_slug": "advanced-algorithms-apps",
        "slug": "grovers-algorithm",
        "title": "Grover's Search Algorithm",
        "summary": "Achieve quadratic O(√N) unstructured search speedup using phase oracles and amplitude amplification.",
        "difficulty": "advanced",
        "estimated_minutes": 18,
        "order_index": 16,
        "objectives": [
            "Construct a phase-flip oracle and Grover diffusion operator",
            "Explain geometrically how each Grover iteration rotates toward the marked state",
        ],
        "equations": ["G = (2|s\\rangle\\langle s| - I) O_w, \\quad k_{\\text{opt}} \\approx \\frac{\\pi}{4}\\sqrt{N}"],
        "content_markdown": """### Unstructured Search
Finding a marked entry among $N = 2^n$ items classically takes $O(N)$ queries. Grover's algorithm achieves $O(\\sqrt{N})$ queries by repeating two reflections:
1. **Phase Oracle ($O_w$)**: Negates the amplitude of the marked state $|w\\rangle$.
2. **Diffusion Operator ($2|s\\rangle\\langle s| - I$)**: Reflects all amplitudes about their mean, boosting $|w\\rangle$ while shrinking unmarked states.

For $N=4$ ($n=2$), $\\frac{\\pi}{4}\\sqrt{4} \\approx 1.57 \\to$ **1 iteration** yields exact 100% probability!""",
        "takeaways": [
            "Grover gives a provably optimal quadratic speedup for unstructured search.",
            "In 2 qubits, one oracle + diffusion round reaches 100% success probability.",
        ],
        "practice_questions": [
            {"q": "How many queries does Grover need for N = 1,000,000 items roughly?", "a": "Approximately (π/4)√1,000,000 ≈ 785 queries instead of 500,000 average classical queries."},
        ],
        "sample_circuit": _c(2, [
            _op("l16-h0", "H", 0, [0]),
            _op("l16-h1", "H", 0, [1]),
            _op("l16-cz1", "CZ", 1, [1], controls=[0]),
            _op("l16-dh0", "H", 2, [0]),
            _op("l16-dh1", "H", 2, [1]),
            _op("l16-z0", "Z", 3, [0]),
            _op("l16-z1", "Z", 3, [1]),
            _op("l16-cz2", "CZ", 4, [1], controls=[0]),
            _op("l16-fh0", "H", 5, [0]),
            _op("l16-fh1", "H", 5, [1]),
            _op("l16-m0", "MEASURE", 6, [0], cbit=0),
            _op("l16-m1", "MEASURE", 6, [1], cbit=1),
        ], "2-Qubit Grover Search for |11⟩", "Amplifies |11⟩ to 100% probability in 1 iteration."),
    },
    {
        "topic_slug": "advanced-algorithms-apps",
        "slug": "quantum-fourier-transform",
        "title": "Quantum Fourier Transform (QFT)",
        "summary": "Transform computational basis states into phase-encoded frequency superpositions in O(n²) gates.",
        "difficulty": "advanced",
        "estimated_minutes": 18,
        "order_index": 17,
        "objectives": [
            "Understand how QFT encodes integers into relative phase rotations",
            "Identify the role of QFT inside Phase Estimation and Shor's algorithm",
        ],
        "equations": ["\\text{QFT}|j\\rangle = \\frac{1}{\\sqrt{2^n}}\\sum_{k=0}^{2^n-1} e^{2\\pi i j k / 2^n}|k\\rangle"],
        "content_markdown": """### Fourier Analysis in Hilbert Space
The classical Fast Fourier Transform requires $O(n 2^n)$ operations on a $2^n$-element vector. The **Quantum Fourier Transform** operates directly on quantum amplitudes in only $O(n^2)$ gates (`H`, controlled-$R_k$ phase gates, and final bit-reversal `SWAP`s).

### Why QFT Matters
While you cannot read out all $2^n$ Fourier amplitudes directly, QFT serves as the indispensable phase-extraction subroutine in **Quantum Phase Estimation (QPE)** and **Shor's integer factoring algorithm**.""",
        "takeaways": [
            "QFT maps basis integers into uniform magnitudes with periodic phase twists.",
            "Controlled phase angles halve with qubit distance: π/2, π/4, π/8, ...",
        ],
        "practice_questions": [
            {"q": "What gate count complexity does an n-qubit QFT circuit have?", "a": "O(n²) gates."},
        ],
        "sample_circuit": _c(2, [
            _op("l17-x0", "X", 0, [0]),
            _op("l17-h1", "H", 1, [1]),
            _op("l17-p1", "P", 2, [0], angle=math.pi / 4, expr="pi/4"),
            _op("l17-p2", "P", 2, [1], angle=math.pi / 4, expr="pi/4"),
            _op("l17-cx1", "CX", 3, [1], controls=[0]),
            _op("l17-p3", "P", 4, [1], angle=-math.pi / 4, expr="-pi/4"),
            _op("l17-cx2", "CX", 5, [1], controls=[0]),
            _op("l17-h0", "H", 6, [0]),
            _op("l17-swap", "SWAP", 7, [0, 1]),
        ], "2-Qubit QFT on |01⟩", "Encodes value 1 into exact 2-qubit Fourier phases."),
    },
    {
        "topic_slug": "advanced-algorithms-apps",
        "slug": "applications-of-quantum-computing",
        "title": "Applications of Quantum Computing",
        "summary": "Explore quantum chemistry, combinatorial optimization, cryptography, and quantum error correction.",
        "difficulty": "beginner",
        "estimated_minutes": 12,
        "order_index": 18,
        "objectives": [
            "Evaluate realistic near-term (NISQ) vs. fault-tolerant quantum applications",
            "Understand why Post-Quantum Cryptography (PQC) is rising alongside Shor's algorithm",
        ],
        "equations": ["E_0 \\le \\langle\\psi(\\vec{\\theta})|\\hat{H}|\\psi(\\vec{\\theta})\\rangle"],
        "content_markdown": """### Where Quantum Computing Shines
- **Quantum Chemistry & Materials**: Simulating molecular ground-state energies (VQE, QPE) for catalyst design, battery electrolytes, and nitrogen fixation.
- **Cryptography & Security**: Shor's algorithm threatens RSA/ECC at fault-tolerant scale, motivating NIST-standardized **Post-Quantum Cryptography** alongside Quantum Key Distribution (BB84).
- **Optimization & Finance**: QAOA and amplitude estimation for routing, portfolio risk analysis, and scheduling.
- **Quantum Error Correction**: Surface codes and logical qubits protect fragile superpositions against noise.""",
        "takeaways": [
            "Chemistry simulation is widely considered one of the strongest physical fits for quantum computers.",
            "Fault-tolerant error correction bridges today's noisy NISQ chips to large-scale algorithms.",
        ],
        "practice_questions": [
            {"q": "Which quantum algorithm motivates migrating from RSA to post-quantum cryptography?", "a": "Shor's algorithm."},
        ],
        "sample_circuit": _c(2, [_op("l18-ry0", "RY", 0, [0], angle=math.pi / 4, expr="pi/4"), _op("l18-ry1", "RY", 0, [1], angle=math.pi / 2, expr="pi/2"), _op("l18-cx", "CX", 1, [1], controls=[0]), _op("l18-rz", "RZ", 2, [1], angle=math.pi / 3, expr="pi/3")], "Variational Ansatz (VQE Building Block)", "Parameterized RY/RZ + entangling CX layer used in VQE/QAOA."),
    },
]


QUIZ_QUESTIONS_SEED: List[Dict[str, Any]] = [
    # Topic 1: quantum-foundations
    {
        "topic_slug": "quantum-foundations",
        "difficulty": "beginner",
        "question_text": "What is the dimension of the complex Hilbert space describing a pure 5-qubit quantum register?",
        "options": ["5", "10", "32", "64"],
        "correct_option_index": 2,
        "explanation": "An n-qubit register spans 2^n basis states, so 5 qubits span 2^5 = 32 dimensions.",
    },
    {
        "topic_slug": "quantum-foundations",
        "difficulty": "beginner",
        "question_text": "Which condition must the complex amplitudes α and β of a valid single-qubit state |ψ⟩ = α|0⟩ + β|1⟩ satisfy?",
        "options": ["α + β = 1", "|α|² + |β|² = 1", "|α| + |β| = 1", "α² - β² = 0"],
        "correct_option_index": 1,
        "explanation": "Normalization requires total probability |α|² + |β|² = 1.",
    },
    {
        "topic_slug": "quantum-foundations",
        "difficulty": "beginner",
        "question_text": "Which point on the Bloch sphere corresponds to the state |+⟩ = (|0⟩ + |1⟩)/√2?",
        "options": ["North pole (+Z)", "South pole (-Z)", "Positive X-axis (+X)", "Positive Y-axis (+Y)"],
        "correct_option_index": 2,
        "explanation": "On the Bloch sphere, |+⟩ has θ=π/2, φ=0, giving Cartesian coordinates (1, 0, 0) along +X.",
    },
    {
        "topic_slug": "quantum-foundations",
        "difficulty": "intermediate",
        "question_text": "In Qiskit's little-endian bitstring convention, what does the basis string '10' represent?",
        "options": ["q0 = 1, q1 = 0", "q0 = 0, q1 = 1", "Both qubits equal 1", "An invalid measurement"],
        "correct_option_index": 1,
        "explanation": "Qiskit places q0 as the rightmost bit ('0') and q1 to its left ('1').",
    },
    {
        "topic_slug": "quantum-foundations",
        "difficulty": "intermediate",
        "question_text": "Why are |ψ⟩ and e^(iπ/3)|ψ⟩ physically indistinguishable when measured on their own?",
        "options": ["Global phase cancels when taking squared magnitudes |α|²", "e^(iπ/3) equals 1", "Measurement resets phases to 0", "Only real amplitudes exist"],
        "correct_option_index": 0,
        "explanation": "A global phase e^(iγ) has modulus 1 and drops out of all Born probabilities and expectation values.",
    },
    # Topic 2: superposition-measurement
    {
        "topic_slug": "superposition-measurement",
        "difficulty": "beginner",
        "question_text": "What are the theoretical probabilities after applying a Hadamard gate H to |0⟩?",
        "options": ["100% |0⟩", "100% |1⟩", "50% |0⟩ and 50% |1⟩", "75% |0⟩ and 25% |1⟩"],
        "correct_option_index": 2,
        "explanation": "H|0⟩ = (|0⟩ + |1⟩)/√2, giving (1/√2)² = 0.5 probability for both 0 and 1.",
    },
    {
        "topic_slug": "superposition-measurement",
        "difficulty": "beginner",
        "question_text": "According to Born's rule, if |ψ⟩ = 0.6|0⟩ + 0.8i|1⟩, what is P(1)?",
        "options": ["0.80", "0.64", "0.36", "0.16"],
        "correct_option_index": 1,
        "explanation": "P(1) = |0.8i|² = 0.64 (while P(0) = 0.6² = 0.36; 0.36 + 0.64 = 1).",
    },
    {
        "topic_slug": "superposition-measurement",
        "difficulty": "beginner",
        "question_text": "What happens immediately after measuring a superposed qubit in the computational basis?",
        "options": ["It remains in superposition", "It collapses to the measured basis state |0⟩ or |1⟩", "It entangles with the environment permanently", "Its phase doubles"],
        "correct_option_index": 1,
        "explanation": "Projective measurement collapses the qubit to the observed eigenstate |0⟩ or |1⟩.",
    },
    {
        "topic_slug": "superposition-measurement",
        "difficulty": "intermediate",
        "question_text": "What rotation angle θ in RY(θ)|0⟩ yields exact probabilities P(0) = 0.75 and P(1) = 0.25?",
        "options": ["π/4", "π/3", "π/2", "2π/3"],
        "correct_option_index": 1,
        "explanation": "RY(θ)|0⟩ = cos(θ/2)|0⟩ + sin(θ/2)|1⟩; at θ = π/3, cos²(π/6) = 3/4 = 0.75 and sin²(π/6) = 1/4 = 0.25.",
    },
    {
        "topic_slug": "superposition-measurement",
        "difficulty": "intermediate",
        "question_text": "Why do sampled histogram bars for H|0⟩ at 1024 shots rarely equal exactly 512 and 512?",
        "options": ["Qiskit Aer adds artificial bugs", "Quantum measurement outcomes are genuinely probabilistic binomial samples", "Hadamard is not symmetric", "Floating-point rounding error"],
        "correct_option_index": 1,
        "explanation": "Each shot samples independently with p=0.5, producing binomial variance with standard deviation √(npq) ≈ 16 counts.",
    },
    # Topic 3: quantum-gates-circuits
    {
        "topic_slug": "quantum-gates-circuits",
        "difficulty": "beginner",
        "question_text": "Which matrix condition holds for every unitary quantum gate U?",
        "options": ["U² = 0", "U†U = I", "det(U) = 0", "U = U^T"],
        "correct_option_index": 1,
        "explanation": "Quantum gates are unitary (U†U = UU† = I), preserving norm and guaranteeing reversibility.",
    },
    {
        "topic_slug": "quantum-gates-circuits",
        "difficulty": "beginner",
        "question_text": "Applying the Pauli-Z gate to |+⟩ transforms it into which state?",
        "options": ["|0⟩", "|1⟩", "|-⟩", "|+i⟩"],
        "correct_option_index": 2,
        "explanation": "Z flips the sign of |1⟩, mapping (|0⟩ + |1⟩)/√2 to (|0⟩ - |1⟩)/√2 = |-⟩.",
    },
    {
        "topic_slug": "quantum-gates-circuits",
        "difficulty": "beginner",
        "question_text": "Which single-qubit gate applies a π/4 phase shift to |1⟩ and satisfies T² = S?",
        "options": ["Pauli-X", "T gate", "Hadamard", "SWAP"],
        "correct_option_index": 1,
        "explanation": "T = diag(1, e^(iπ/4)), so T² = diag(1, i) = S.",
    },
    {
        "topic_slug": "quantum-gates-circuits",
        "difficulty": "intermediate",
        "question_text": "What happens if you apply CNOT(q0 → q1) directly to the computational basis state |10⟩ (q0=1, q1=0)?",
        "options": ["It creates a Bell entangled state", "It outputs |11⟩ (a separable product state)", "It outputs |00⟩", "It outputs (|10⟩+|11⟩)/√2"],
        "correct_option_index": 1,
        "explanation": "Because q0 is |1⟩ (not in superposition), CNOT simply flips q1 to |1⟩, producing separable |11⟩.",
    },
    {
        "topic_slug": "quantum-gates-circuits",
        "difficulty": "intermediate",
        "question_text": "How many CNOT gates are needed in general to implement a two-qubit SWAP gate?",
        "options": ["1", "2", "3", "4"],
        "correct_option_index": 2,
        "explanation": "SWAP decomposes into three alternating CNOTs: CX(0,1), CX(1,0), CX(0,1).",
    },
    # Topic 4: entanglement-protocols
    {
        "topic_slug": "entanglement-protocols",
        "difficulty": "beginner",
        "question_text": "Which two-gate circuit produces the Bell state |Φ+⟩ = (|00⟩ + |11⟩)/√2 from |00⟩?",
        "options": ["X(0), CX(0,1)", "H(0), CX(0,1)", "H(0), H(1)", "CX(0,1), H(0)"],
        "correct_option_index": 1,
        "explanation": "H(0) creates (|0⟩+|1⟩)/√2 ⊗ |0⟩, and CX(0,1) flips q1 conditioned on q0 to form (|00⟩+|11⟩)/√2.",
    },
    {
        "topic_slug": "entanglement-protocols",
        "difficulty": "intermediate",
        "question_text": "Why does the Bloch sphere show length 0 and purity 0.5 for each qubit in a Bell state?",
        "options": ["An error in the simulator", "Entangled qubits have maximally mixed reduced density matrices ρ = I/2", "Both qubits are in |0⟩", "Measurement already ran"],
        "correct_option_index": 1,
        "explanation": "Tracing out one partner of a maximally entangled Bell state yields ρ = I/2, sitting at the center (0,0,0) of the Bloch sphere.",
    },
    {
        "topic_slug": "entanglement-protocols",
        "difficulty": "intermediate",
        "question_text": "What are the only two measurement bitstrings ideally observed for a 3-qubit GHZ state (|000⟩ + |111⟩)/√2?",
        "options": ["000 and 111", "001 and 110", "010 and 101", "All 8 outcomes equally"],
        "correct_option_index": 0,
        "explanation": "GHZ superposes |000⟩ and |111⟩ equally at 50% each.",
    },
    {
        "topic_slug": "entanglement-protocols",
        "difficulty": "intermediate",
        "question_text": "In Quantum Teleportation, how many classical bits must Alice transmit to Bob so he can reconstruct |ψ⟩?",
        "options": ["0 bits", "1 bit", "2 classical bits", "Infinite bits"],
        "correct_option_index": 2,
        "explanation": "Alice measures 2 qubits and transmits 2 classical bits so Bob knows whether to apply X and/or Z corrections.",
    },
    {
        "topic_slug": "entanglement-protocols",
        "difficulty": "intermediate",
        "question_text": "In Quantum Teleportation, if Alice's Bell measurement yields c1=1, c0=1, which correction gate(s) must Bob apply?",
        "options": ["No gates", "Only X", "Only Z", "Both X and Z"],
        "correct_option_index": 3,
        "explanation": "c1=1 triggers X correction and c0=1 triggers Z correction on Bob's qubit.",
    },
    # Topic 5: interference-oracles
    {
        "topic_slug": "interference-oracles",
        "difficulty": "beginner",
        "question_text": "What single-qubit gate is mathematically equivalent to the sequence H → Z → H?",
        "options": ["Identity I", "Pauli-X", "Pauli-Y", "S gate"],
        "correct_option_index": 1,
        "explanation": "HZH = X, converting |0⟩ into |1⟩ via constructive/destructive interference.",
    },
    {
        "topic_slug": "interference-oracles",
        "difficulty": "intermediate",
        "question_text": "How many oracle queries does the Deutsch–Jozsa algorithm need to distinguish a constant from a balanced function on n bits?",
        "options": ["1 query", "n queries", "2^(n-1)+1 queries", "2^n queries"],
        "correct_option_index": 0,
        "explanation": "Deutsch–Jozsa requires exactly 1 quantum oracle evaluation regardless of n.",
    },
    {
        "topic_slug": "interference-oracles",
        "difficulty": "intermediate",
        "question_text": "In Deutsch–Jozsa, why is the ancilla qubit prepared in state |-⟩ = H X |0⟩?",
        "options": ["To store the final answer", "To enable phase kickback (-1)^f(x) onto the input superposition", "To double the shot count", "To eliminate entanglement"],
        "correct_option_index": 1,
        "explanation": "Because |-⟩ is an eigenstate of X with eigenvalue -1, f(x)=1 kicks back a -1 phase onto |x⟩.",
    },
    {
        "topic_slug": "interference-oracles",
        "difficulty": "intermediate",
        "question_text": "What does the Bernstein–Vazirani algorithm output when given an oracle for f(x) = s · x (mod 2) with s = 101?",
        "options": ["Always 000", "Always 101 on the input register", "50% 000 and 50% 111", "Random uniform distribution"],
        "correct_option_index": 1,
        "explanation": "A single Hadamard–Oracle–Hadamard pass recovers the full hidden bitstring s = 101 deterministically.",
    },
    {
        "topic_slug": "interference-oracles",
        "difficulty": "intermediate",
        "question_text": "In the circuit H → P(φ) → H starting from |0⟩, what angle φ gives P(0) = 0.5 and P(1) = 0.5?",
        "options": ["0", "π/2", "π", "2π"],
        "correct_option_index": 1,
        "explanation": "P(1) = sin²(φ/2); at φ = π/2, sin²(π/4) = 0.5.",
    },
    # Topic 6: advanced-algorithms-apps
    {
        "topic_slug": "advanced-algorithms-apps",
        "difficulty": "intermediate",
        "question_text": "What asymptotic query speedup does Grover's search algorithm provide over classical unstructured search of N items?",
        "options": ["Exponential: O(log N)", "Quadratic: O(√N)", "Linear: O(N)", "Constant: O(1)"],
        "correct_option_index": 1,
        "explanation": "Grover's amplitude amplification requires O(√N) oracle queries instead of O(N).",
    },
    {
        "topic_slug": "advanced-algorithms-apps",
        "difficulty": "intermediate",
        "question_text": "What are the two core components inside each Grover iteration?",
        "options": ["Measurement and Reset", "Phase Oracle and Diffusion (Inversion about Mean)", "QFT and Inverse QFT", "Teleportation and SWAP"],
        "correct_option_index": 1,
        "explanation": "Each Grover step applies the phase-flip oracle followed by the diffusion operator 2|s⟩⟨s| - I.",
    },
    {
        "topic_slug": "advanced-algorithms-apps",
        "difficulty": "advanced",
        "question_text": "Why does the 3-qubit Quantum Fourier Transform end with a SWAP(0, 2) operation?",
        "options": ["To entangle all qubits", "To reverse qubit ordering after sequential Hadamard/controlled-phase stages", "To discard ancillas", "To measure the state"],
        "correct_option_index": 1,
        "explanation": "QFT produces output bits in reversed significance order, so SWAP gates restore canonical ordering.",
    },
    {
        "topic_slug": "advanced-algorithms-apps",
        "difficulty": "beginner",
        "question_text": "Which field naturally matches quantum computers because simulating many-body wavefunctions classically scales exponentially?",
        "options": ["Text file compression", "Quantum chemistry & molecular energy simulation", "Static HTML rendering", "SQL indexing"],
        "correct_option_index": 1,
        "explanation": "Simulating molecular Hamiltonians and electronic structure is a foundational quantum computing application.",
    },
    {
        "topic_slug": "advanced-algorithms-apps",
        "difficulty": "intermediate",
        "question_text": "Which algorithm poses a threat to RSA public-key encryption on future fault-tolerant quantum computers?",
        "options": ["Grover's algorithm", "Shor's factoring algorithm", "Deutsch's algorithm", "Bell state preparation"],
        "correct_option_index": 1,
        "explanation": "Shor's algorithm factors large integers in polynomial time using QFT-based period finding.",
    },
]


CHALLENGES_SEED: List[Dict[str, Any]] = [
    {
        "topic_slug": "quantum-foundations",
        "slug": "flip-zero-to-one",
        "title": "Challenge 1: Flip |0⟩ into |1⟩",
        "difficulty": "beginner",
        "problem_statement": "Starting from the default initialized qubit |0⟩, transform the single-qubit state into |1⟩ with ≥ 99% fidelity.",
        "learning_objective": "Apply basic single-qubit bit-flip or rotation transformations.",
        "expected_result_description": "Exact target state |1⟩ (amplitudes [0, 1] up to global phase, P(1) = 100%).",
        "num_qubits": 1,
        "starter_circuit": _c(1, [], "Challenge 1 Starter", "Place gates on q0 to reach |1⟩.", num_clbits=1),
        "target_statevector": [[0.0, 0.0], [1.0, 0.0]],
        "target_probabilities": {"0": 0.0, "1": 1.0},
        "evaluation_type": "state_fidelity",
        "hints": [
            "Which Pauli gate acts as a quantum NOT gate?",
            "Any equivalent sequence—such as X, RX(π), RY(π), or H → Z → H—achieves 100% fidelity!",
        ],
        "solution_explanation": "Placing a Pauli-X gate (or equivalent π rotation like RY(π) or H–Z–H) maps |0⟩ directly to |1⟩.",
        "reference_circuit": _c(1, [_op("ch1-x", "X", 0, [0])], "Challenge 1 Solution", num_clbits=1),
        "order_index": 1,
    },
    {
        "topic_slug": "superposition-measurement",
        "slug": "create-equal-superposition",
        "title": "Challenge 2: Equal Superposition |+⟩",
        "difficulty": "beginner",
        "problem_statement": "Create the exact positive equal superposition state |+⟩ = (|0⟩ + |1⟩)/√2 on qubit q0.",
        "learning_objective": "Create coherent equal superposition with zero relative phase.",
        "expected_result_description": "Target statevector [1/√2, 1/√2] (Bloch vector pointing along +X).",
        "num_qubits": 1,
        "starter_circuit": _c(1, [], "Challenge 2 Starter", "Place gates to reach |+⟩.", num_clbits=1),
        "target_statevector": [[SQRT1_2, 0.0], [SQRT1_2, 0.0]],
        "target_probabilities": {"0": 0.5, "1": 0.5},
        "evaluation_type": "state_fidelity",
        "hints": [
            "The Hadamard (H) gate maps |0⟩ directly to |+⟩.",
            "Alternatively, RY(π/2) also rotates |0⟩ onto the +X axis!",
        ],
        "solution_explanation": "Applying H (or RY(π/2)) rotates |0⟩ from +Z onto +X, yielding |+⟩ = (|0⟩ + |1⟩)/√2.",
        "reference_circuit": _c(1, [_op("ch2-h", "H", 0, [0])], "Challenge 2 Solution", num_clbits=1),
        "order_index": 2,
    },
    {
        "topic_slug": "quantum-gates-circuits",
        "slug": "prepare-plus-i-state",
        "title": "Challenge 3: Complex Phase State |+i⟩",
        "difficulty": "beginner",
        "problem_statement": "Transform |0⟩ into |+i⟩ = (|0⟩ + i|1⟩)/√2 so the Bloch vector points along +Y.",
        "learning_objective": "Combine superposition and π/2 relative phase rotation.",
        "expected_result_description": "Statevector [1/√2, i/√2] with Bloch coordinates (0, +1, 0).",
        "num_qubits": 1,
        "starter_circuit": _c(1, [], "Challenge 3 Starter", "Target +Y on the Bloch sphere.", num_clbits=1),
        "target_statevector": [[SQRT1_2, 0.0], [0.0, SQRT1_2]],
        "target_probabilities": {"0": 0.5, "1": 0.5},
        "evaluation_type": "state_fidelity",
        "hints": [
            "First create |+⟩ with H, then apply a π/2 phase shift around Z.",
            "H followed by S (or RX(-π/2)) reaches |+i⟩!",
        ],
        "solution_explanation": "H|0⟩ = (|0⟩+|1⟩)/√2, and S applies a factor of i to |1⟩, producing (|0⟩+i|1⟩)/√2.",
        "reference_circuit": _c(1, [_op("ch3-h", "H", 0, [0]), _op("ch3-s", "S", 1, [0])], "Challenge 3 Solution", num_clbits=1),
        "order_index": 3,
    },
    {
        "topic_slug": "entanglement-protocols",
        "slug": "create-bell-state",
        "title": "Challenge 4: Create Bell State |Φ+⟩",
        "difficulty": "beginner",
        "problem_statement": "Entangle two qubits into the maximally entangled Bell state |Φ+⟩ = (|00⟩ + |11⟩)/√2.",
        "learning_objective": "Combine Hadamard superposition with CNOT entanglement.",
        "expected_result_description": "Statevector [1/√2, 0, 0, 1/√2] with 50% '00' and 50% '11'.",
        "num_qubits": 2,
        "starter_circuit": _c(2, [], "Challenge 4 Starter", "Entangle q0 and q1 into |Φ+⟩.", num_clbits=2),
        "target_statevector": [[SQRT1_2, 0.0], [0.0, 0.0], [0.0, 0.0], [SQRT1_2, 0.0]],
        "target_probabilities": {"00": 0.5, "11": 0.5},
        "evaluation_type": "state_fidelity",
        "hints": [
            "Place H on one qubit first so the control enters superposition.",
            "Connect a CNOT (CX) gate from q0 (control) to q1 (target).",
        ],
        "solution_explanation": "H(0) followed by CX(0→1) creates the canonical Bell state (|00⟩ + |11⟩)/√2.",
        "reference_circuit": _c(2, [_op("ch4-h", "H", 0, [0]), _op("ch4-cx", "CX", 1, [1], controls=[0])], "Challenge 4 Solution", num_clbits=2),
        "order_index": 4,
    },
    {
        "topic_slug": "entanglement-protocols",
        "slug": "anticorrelated-bell-psi-plus",
        "title": "Challenge 5: Anti-Correlated Bell State |Ψ+⟩",
        "difficulty": "intermediate",
        "problem_statement": "Construct the Bell state |Ψ+⟩ = (|01⟩ + |10⟩)/√2 where both qubits always measure opposite bits.",
        "learning_objective": "Prepare non-trivial Bell basis states.",
        "expected_result_description": "Statevector [0, 1/√2, 1/√2, 0] with 50% '01' and 50% '10'.",
        "num_qubits": 2,
        "starter_circuit": _c(2, [], "Challenge 5 Starter", "Build |Ψ+⟩ across q0 and q1.", num_clbits=2),
        "target_statevector": [[0.0, 0.0], [SQRT1_2, 0.0], [SQRT1_2, 0.0], [0.0, 0.0]],
        "target_probabilities": {"01": 0.5, "10": 0.5},
        "evaluation_type": "state_fidelity",
        "hints": [
            "Start with the |Φ+⟩ circuit, or flip q1 before/after CX.",
            "H(0), X(1), CX(0→1) turns (|00⟩+|11⟩)/√2 into (|01⟩+|10⟩)/√2.",
        ],
        "solution_explanation": "Flipping one qubit alongside H + CX transforms correlated pairs (00, 11) into anti-correlated pairs (01, 10).",
        "reference_circuit": _c(2, [_op("ch5-h", "H", 0, [0]), _op("ch5-x", "X", 0, [1]), _op("ch5-cx", "CX", 1, [1], controls=[0])], "Challenge 5 Solution", num_clbits=2),
        "order_index": 5,
    },
    {
        "topic_slug": "entanglement-protocols",
        "slug": "three-qubit-ghz-state",
        "title": "Challenge 6: Three-Qubit GHZ State",
        "difficulty": "intermediate",
        "problem_statement": "Generate the 3-qubit GHZ state (|000⟩ + |111⟩)/√2.",
        "learning_objective": "Scale pairwise entanglement into multipartite GHZ entanglement.",
        "expected_result_description": "Exact amplitudes 1/√2 on |000⟩ and |111⟩, 0 elsewhere.",
        "num_qubits": 3,
        "starter_circuit": _c(3, [], "Challenge 6 Starter", "Entangle all three qubits into GHZ.", num_clbits=3),
        "target_statevector": [[SQRT1_2, 0.0], [0.0, 0.0], [0.0, 0.0], [0.0, 0.0], [0.0, 0.0], [0.0, 0.0], [0.0, 0.0], [SQRT1_2, 0.0]],
        "target_probabilities": {"000": 0.5, "111": 0.5},
        "evaluation_type": "state_fidelity",
        "hints": [
            "Put q0 into superposition with H.",
            "Chain two CNOT gates: CX(0→1) and CX(1→2) (or CX(0→2)).",
        ],
        "solution_explanation": "H(0) followed by CX(0→1) and CX(1→2) propagates superposition coherently across all 3 qubits.",
        "reference_circuit": _c(3, [_op("ch6-h", "H", 0, [0]), _op("ch6-cx1", "CX", 1, [1], controls=[0]), _op("ch6-cx2", "CX", 2, [2], controls=[1])], "Challenge 6 Solution", num_clbits=3),
        "order_index": 6,
    },
    {
        "topic_slug": "interference-oracles",
        "slug": "quantum-interference-flip",
        "title": "Challenge 7: Quantum Interference (No X Gate)",
        "difficulty": "intermediate",
        "problem_statement": "Demonstrate destructive interference on |0⟩ to produce |1⟩ with 100% probability using at least TWO Hadamard gates and phase control.",
        "learning_objective": "Manipulate relative phase inside a Hadamard interferometer to steer probabilities.",
        "expected_result_description": "Use ≥ 2 Hadamard gates and produce P(|1⟩) ≥ 99%.",
        "num_qubits": 1,
        "starter_circuit": _c(1, [], "Challenge 7 Starter", "Use H + phase + H to reach |1⟩.", num_clbits=1),
        "target_statevector": [[0.0, 0.0], [1.0, 0.0]],
        "target_probabilities": {"0": 0.0, "1": 1.0},
        "evaluation_type": "interference_contrast",
        "hints": [
            "First H creates (|0⟩ + |1⟩)/√2. How can you turn it into (|0⟩ - |1⟩)/√2?",
            "H → Z → H (or H → P(π) → H or H → S → S → H) flips |0⟩ to |1⟩ via interference.",
        ],
        "solution_explanation": "Because HZH = X, inserting a π phase gate (Z, P(π), or RZ(π)) between two Hadamards flips |0⟩ to |1⟩ purely via wave interference.",
        "reference_circuit": _c(1, [_op("ch7-h1", "H", 0, [0]), _op("ch7-z", "Z", 1, [0]), _op("ch7-h2", "H", 2, [0])], "Challenge 7 Solution", num_clbits=1),
        "order_index": 7,
    },
    {
        "topic_slug": "advanced-algorithms-apps",
        "slug": "grover-amplify-11",
        "title": "Challenge 8: Grover's Search for |11⟩",
        "difficulty": "advanced",
        "problem_statement": "Implement 2-qubit Grover's algorithm (superposition, oracle marking |11⟩, and diffusion) to reach |11⟩ with ≥ 99% fidelity.",
        "learning_objective": "Build a complete oracle + diffusion amplitude amplification circuit.",
        "expected_result_description": "Target state |11⟩ with probability 100% (up to global phase).",
        "num_qubits": 2,
        "starter_circuit": _c(2, [], "Challenge 8 Starter", "Amplify |11⟩ via Grover iteration.", num_clbits=2),
        "target_statevector": [[0.0, 0.0], [0.0, 0.0], [0.0, 0.0], [1.0, 0.0]],
        "target_probabilities": {"11": 1.0},
        "evaluation_type": "state_fidelity",
        "hints": [
            "Start with H on both q0 and q1. Mark |11⟩ with a CZ gate!",
            "Diffusion on 2 qubits is H⊗2 → Z⊗2 → CZ → H⊗2.",
        ],
        "solution_explanation": "H(0,1) creates uniform amplitudes 0.5; CZ flips |11⟩ phase; H(0,1) → Z(0,1) → CZ(0,1) → H(0,1) reflects about the mean to yield |11⟩ with probability 1.0.",
        "reference_circuit": _c(2, [
            _op("ch8-h0", "H", 0, [0]),
            _op("ch8-h1", "H", 0, [1]),
            _op("ch8-orc", "CZ", 1, [1], controls=[0]),
            _op("ch8-dh0", "H", 2, [0]),
            _op("ch8-dh1", "H", 2, [1]),
            _op("ch8-z0", "Z", 3, [0]),
            _op("ch8-z1", "Z", 3, [1]),
            _op("ch8-cz", "CZ", 4, [1], controls=[0]),
            _op("ch8-fh0", "H", 5, [0]),
            _op("ch8-fh1", "H", 5, [1]),
        ], "Challenge 8 Solution", num_clbits=2),
        "order_index": 8,
    },
]


def seed_all() -> None:
    """Idempotently populate topics, lessons, quiz questions, challenges, and RAG corpus."""
    now = utc_now_iso()
    with db_session() as conn:
        topic_id_by_slug: Dict[str, str] = {}

        for t in TOPICS_SEED:
            row = conn.execute("SELECT id FROM topics WHERE slug = ?", (t["slug"],)).fetchone()
            if row:
                tid = row["id"]
                conn.execute(
                    "UPDATE topics SET title = ?, description = ?, order_index = ?, difficulty = ? WHERE id = ?",
                    (t["title"], t["description"], t["order_index"], t["difficulty"], tid),
                )
            else:
                tid = str(uuid.uuid4())
                conn.execute(
                    """
                    INSERT INTO topics (id, slug, title, description, order_index, difficulty, created_at)
                    VALUES (?, ?, ?, ?, ?, ?, ?)
                    """,
                    (tid, t["slug"], t["title"], t["description"], t["order_index"], t["difficulty"], now),
                )
            topic_id_by_slug[t["slug"]] = tid

        for l in LESSONS_SEED:
            tid = topic_id_by_slug[l["topic_slug"]]
            enr = LESSON_ENRICHMENT.get(l["slug"], {})
            beginner_exp = enr.get("beginner_explanation") or l["content_markdown"]
            intermediate_exp = enr.get("intermediate_explanation") or l["content_markdown"]
            advanced_exp = enr.get("advanced_explanation") or l["content_markdown"]
            analogy_json = json.dumps(enr.get("analogy", {}))
            visual_widget = enr.get("visual_widget_type", "superposition")
            video_json = json.dumps(enr["video"]) if enr.get("video") else None
            quick_check_json = json.dumps(enr.get("quick_check", []))
            key_defs_json = json.dumps(enr.get("key_definitions", []))

            row = conn.execute("SELECT id FROM lessons WHERE slug = ?", (l["slug"],)).fetchone()
            if row:
                conn.execute(
                    """
                    UPDATE lessons SET topic_id = ?, title = ?, summary = ?, difficulty = ?,
                    estimated_minutes = ?, order_index = ?, objectives_json = ?, content_markdown = ?,
                    equations_json = ?, takeaways_json = ?, practice_questions_json = ?, sample_circuit_json = ?,
                    beginner_explanation = ?, intermediate_explanation = ?, advanced_explanation = ?,
                    analogy_json = ?, visual_widget_type = ?, video_json = ?, quick_check_json = ?,
                    key_definitions_json = ?, updated_at = ?
                    WHERE id = ?
                    """,
                    (
                        tid,
                        l["title"],
                        l["summary"],
                        l["difficulty"],
                        l["estimated_minutes"],
                        l["order_index"],
                        json.dumps(l["objectives"]),
                        l["content_markdown"],
                        json.dumps(l["equations"]),
                        json.dumps(l["takeaways"]),
                        json.dumps(l["practice_questions"]),
                        json.dumps(l["sample_circuit"]),
                        beginner_exp,
                        intermediate_exp,
                        advanced_exp,
                        analogy_json,
                        visual_widget,
                        video_json,
                        quick_check_json,
                        key_defs_json,
                        now,
                        row["id"],
                    ),
                )
            else:
                conn.execute(
                    """
                    INSERT INTO lessons (
                        id, topic_id, slug, title, summary, difficulty, estimated_minutes, order_index,
                        objectives_json, content_markdown, equations_json, takeaways_json,
                        practice_questions_json, sample_circuit_json,
                        beginner_explanation, intermediate_explanation, advanced_explanation,
                        analogy_json, visual_widget_type, video_json, quick_check_json,
                        key_definitions_json, created_at, updated_at
                    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                    """,
                    (
                        str(uuid.uuid4()),
                        tid,
                        l["slug"],
                        l["title"],
                        l["summary"],
                        l["difficulty"],
                        l["estimated_minutes"],
                        l["order_index"],
                        json.dumps(l["objectives"]),
                        l["content_markdown"],
                        json.dumps(l["equations"]),
                        json.dumps(l["takeaways"]),
                        json.dumps(l["practice_questions"]),
                        json.dumps(l["sample_circuit"]),
                        beginner_exp,
                        intermediate_exp,
                        advanced_exp,
                        analogy_json,
                        visual_widget,
                        video_json,
                        quick_check_json,
                        key_defs_json,
                        now,
                        now,
                    ),
                )

        # Data-safe quiz upsert: update existing questions in-place without deleting user quiz_answers!
        for idx, q in enumerate(QUIZ_QUESTIONS_SEED, start=1):
            tid = topic_id_by_slug[q["topic_slug"]]
            existing_q = conn.execute(
                "SELECT id FROM quiz_questions WHERE topic_id = ? AND order_index = ?",
                (tid, idx),
            ).fetchone()
            if existing_q:
                conn.execute(
                    """
                    UPDATE quiz_questions
                    SET difficulty = ?, question_text = ?, options_json = ?,
                        correct_option_index = ?, explanation = ?
                    WHERE id = ?
                    """,
                    (
                        q["difficulty"],
                        q["question_text"],
                        json.dumps(q["options"]),
                        q["correct_option_index"],
                        q["explanation"],
                        existing_q["id"],
                    ),
                )
            else:
                conn.execute(
                    """
                    INSERT INTO quiz_questions (
                        id, topic_id, difficulty, question_text, options_json,
                        correct_option_index, explanation, order_index, created_at
                    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
                    """,
                    (
                        str(uuid.uuid4()),
                        tid,
                        q["difficulty"],
                        q["question_text"],
                        json.dumps(q["options"]),
                        q["correct_option_index"],
                        q["explanation"],
                        idx,
                        now,
                    ),
                )

        for ch in CHALLENGES_SEED:
            tid = topic_id_by_slug[ch["topic_slug"]]
            row = conn.execute("SELECT id FROM challenges WHERE slug = ?", (ch["slug"],)).fetchone()
            if row:
                conn.execute(
                    """
                    UPDATE challenges SET topic_id = ?, title = ?, difficulty = ?, problem_statement = ?,
                    learning_objective = ?, expected_result_description = ?, num_qubits = ?,
                    starter_circuit_json = ?, target_statevector_json = ?, target_probabilities_json = ?,
                    evaluation_type = ?, hints_json = ?, solution_explanation = ?, reference_circuit_json = ?, order_index = ?
                    WHERE id = ?
                    """,
                    (
                        tid,
                        ch["title"],
                        ch["difficulty"],
                        ch["problem_statement"],
                        ch["learning_objective"],
                        ch["expected_result_description"],
                        ch["num_qubits"],
                        json.dumps(ch["starter_circuit"]),
                        json.dumps(ch["target_statevector"]),
                        json.dumps(ch["target_probabilities"]),
                        ch["evaluation_type"],
                        json.dumps(ch["hints"]),
                        ch["solution_explanation"],
                        json.dumps(ch["reference_circuit"]),
                        ch["order_index"],
                        row["id"],
                    ),
                )
            else:
                conn.execute(
                    """
                    INSERT INTO challenges (
                        id, topic_id, slug, title, difficulty, problem_statement, learning_objective,
                        expected_result_description, num_qubits, starter_circuit_json,
                        target_statevector_json, target_probabilities_json, evaluation_type,
                        hints_json, solution_explanation, reference_circuit_json, order_index, created_at
                    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                    """,
                    (
                        str(uuid.uuid4()),
                        tid,
                        ch["slug"],
                        ch["title"],
                        ch["difficulty"],
                        ch["problem_statement"],
                        ch["learning_objective"],
                        ch["expected_result_description"],
                        ch["num_qubits"],
                        json.dumps(ch["starter_circuit"]),
                        json.dumps(ch["target_statevector"]),
                        json.dumps(ch["target_probabilities"]),
                        ch["evaluation_type"],
                        json.dumps(ch["hints"]),
                        ch["solution_explanation"],
                        json.dumps(ch["reference_circuit"]),
                        ch["order_index"],
                        now,
                    ),
                )

    rag_index.index_knowledge_base(force=False)
