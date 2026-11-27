from __future__ import annotations

import math
import time
from collections import defaultdict
from itertools import combinations
from typing import Dict, List, Optional, Tuple

import numpy as np
from qiskit import ClassicalRegister, QuantumCircuit, QuantumRegister
from qiskit.quantum_info import DensityMatrix, Statevector, partial_trace
from qiskit_aer import AerSimulator

from app.quantum.codegen import (
    build_qiskit_circuit,
    generate_openqasm_code,
    generate_qiskit_python_code,
    sort_operations,
)
from app.quantum.validator import validate_circuit
from app.schemas.quantum import (
    BlochVectorResult,
    CircuitDefinition,
    CircuitOperation,
    CircuitStats,
    ComplexAmplitude,
    GateType,
    QSphereNode,
    SimulationRequest,
    SimulationResponse,
    StepTraceItem,
    StepTraceResponse,
)

_PAULI_X = np.array([[0, 1], [1, 0]], dtype=complex)
_PAULI_Y = np.array([[0, -1j], [1j, 0]], dtype=complex)
_PAULI_Z = np.array([[1, 0], [0, -1]], dtype=complex)


def _describe_single_qubit_state(x: float, y: float, z: float, purity: float, num_qubits: int) -> str:
    if num_qubits > 1 and purity < 0.995:
        if purity <= 0.505:
            return "Maximally entangled (mixed reduced state)"
        return f"Entangled mixed reduced state (purity {purity:.3f})"
    tol = 0.04
    if abs(x) < tol and abs(y) < tol and abs(z - 1) < tol:
        return "|0⟩"
    if abs(x) < tol and abs(y) < tol and abs(z + 1) < tol:
        return "|1⟩"
    if abs(x - 1) < tol and abs(y) < tol and abs(z) < tol:
        return "|+⟩"
    if abs(x + 1) < tol and abs(y) < tol and abs(z) < tol:
        return "|-⟩"
    if abs(x) < tol and abs(y - 1) < tol and abs(z) < tol:
        return "|+i⟩"
    if abs(x) < tol and abs(y + 1) < tol and abs(z) < tol:
        return "|-i⟩"
    theta = math.degrees(math.acos(max(-1.0, min(1.0, z))))
    phi = math.degrees(math.atan2(y, x))
    return f"Pure state (θ={theta:.1f}°, φ={phi:.1f}°)"


def _bloch_from_state(state_obj: Statevector | DensityMatrix, num_qubits: int) -> List[BlochVectorResult]:
    results: List[BlochVectorResult] = []
    for k in range(num_qubits):
        trace_out = [i for i in range(num_qubits) if i != k]
        rho_k = DensityMatrix(state_obj) if not trace_out else partial_trace(state_obj, trace_out)
        mat = np.asarray(rho_k.data, dtype=complex)
        x = float(np.real(np.trace(mat @ _PAULI_X)))
        y = float(np.real(np.trace(mat @ _PAULI_Y)))
        z = float(np.real(np.trace(mat @ _PAULI_Z)))
        purity = float(np.real(np.trace(mat @ mat)))
        purity = max(0.5, min(1.0, purity))
        bloch_len = math.sqrt(max(0.0, x * x + y * y + z * z))
        theta = math.acos(max(-1.0, min(1.0, z / bloch_len))) if bloch_len > 1e-6 else math.pi / 2
        phi = math.atan2(y, x) if (abs(x) > 1e-6 or abs(y) > 1e-6) else 0.0
        is_entangled = num_qubits > 1 and purity < 0.995
        results.append(
            BlochVectorResult(
                qubit=k,
                x=round(x, 6),
                y=round(y, 6),
                z=round(z, 6),
                bloch_length=round(bloch_len, 6),
                purity=round(purity, 6),
                is_entangled=is_entangled,
                theta=round(theta, 6),
                phi=round(phi, 6),
                state_label=_describe_single_qubit_state(x, y, z, purity, num_qubits),
            )
        )
    return results


def _build_qsphere_nodes(
    num_qubits: int,
    probs: Dict[str, float],
    phases: Dict[str, float],
) -> List[QSphereNode]:
    """Compute genuine Q-Sphere 3D coordinates grouped by Hamming weight."""
    by_weight: Dict[int, List[str]] = defaultdict(list)
    for w in range(num_qubits + 1):
        for ones in combinations(range(num_qubits), w):
            chars = ["0"] * num_qubits
            for pos in ones:
                chars[pos] = "1"
            by_weight[w].append("".join(chars))

    nodes: List[QSphereNode] = []
    for w, states in sorted(by_weight.items()):
        z = 1.0 - (2.0 * w / num_qubits) if num_qubits > 0 else 0.0
        r_perp = math.sqrt(max(0.0, 1.0 - z * z))
        count = len(states)
        for idx, state in enumerate(states):
            prob = probs.get(state, 0.0)
            if num_qubits > 4 and prob < 1e-6:
                continue
            azim = (2.0 * math.pi * idx / count) if count > 1 else 0.0
            x = r_perp * math.cos(azim)
            y = r_perp * math.sin(azim)
            phase_rad = phases.get(state, 0.0)
            phase_norm = (phase_rad % (2.0 * math.pi)) / (2.0 * math.pi)
            nodes.append(
                QSphereNode(
                    basis_state=state,
                    probability=round(prob, 8),
                    phase_rad=round(phase_rad, 6),
                    phase_norm=round(phase_norm, 6),
                    hamming_weight=w,
                    x=round(x, 6),
                    y=round(y, 6),
                    z=round(z, 6),
                )
            )
    return nodes


def _classify_operations(circuit: CircuitDefinition) -> Tuple[bool, bool, bool, bool]:
    """Return (has_measurements, has_resets, has_classical_control, has_mid_circuit_nonunitary)."""
    sorted_ops = sort_operations(circuit.operations)
    has_measurements = any(op.gate == GateType.MEASURE for op in sorted_ops)
    has_resets = any(op.gate == GateType.RESET for op in sorted_ops)
    has_classical_control = any(op.condition is not None for op in sorted_ops)

    # Mid-circuit non-unitary check: any gate (except BARRIER/MEASURE) after a MEASURE on any qubit
    seen_measure = False
    mid_circuit_nonunitary = has_resets or has_classical_control
    for op in sorted_ops:
        if op.gate == GateType.MEASURE:
            seen_measure = True
        elif seen_measure and op.gate != GateType.BARRIER:
            mid_circuit_nonunitary = True
            break

    return has_measurements, has_resets, has_classical_control, mid_circuit_nonunitary


def _strip_terminal_measurements(circuit: CircuitDefinition) -> CircuitDefinition:
    """Remove only terminal MEASURE gates (gates on qubits with no later non-measure ops)."""
    sorted_ops = sort_operations(circuit.operations)
    last_non_measure_col: Dict[int, int] = {}
    for op in sorted_ops:
        if op.gate not in (GateType.MEASURE, GateType.BARRIER):
            for q in op.targets + op.controls:
                last_non_measure_col[q] = max(last_non_measure_col.get(q, -1), op.column)

    kept_ops: List[CircuitOperation] = []
    for op in sorted_ops:
        if op.gate == GateType.MEASURE:
            q = op.targets[0]
            # Keep if another operation occurs strictly after this measurement on any qubit (mid-circuit)
            has_later_op = any(
                other.column > op.column and other.gate not in (GateType.MEASURE, GateType.BARRIER)
                for other in sorted_ops
            )
            if has_later_op:
                kept_ops.append(op)
        else:
            kept_ops.append(op)

    return CircuitDefinition(
        num_qubits=circuit.num_qubits,
        num_clbits=circuit.num_clbits,
        operations=kept_ops,
        name=circuit.name,
        description=circuit.description,
    )


def simulate_circuit(request: SimulationRequest) -> SimulationResponse:
    """Validate and execute a genuine Qiskit + Qiskit Aer simulation."""
    validation = validate_circuit(request.circuit)
    if not validation.valid:
        return SimulationResponse(
            valid=False,
            errors=validation.errors,
            warnings=validation.warnings,
        )

    start_ns = time.perf_counter_ns()
    circuit = request.circuit
    n = circuit.num_qubits
    has_measurements, has_resets, has_classical_control, mid_circuit_nonunitary = _classify_operations(circuit)

    qc_full = build_qiskit_circuit(circuit, include_measurements=True)
    qiskit_code = generate_qiskit_python_code(circuit)
    openqasm_code = generate_openqasm_code(circuit)

    # 1. Shot-sampled simulation using Qiskit Aer
    qc_shots = qc_full.copy()
    if not has_measurements:
        if qc_shots.num_clbits < n:
            extra_creg = ClassicalRegister(n, "m")
            qc_shots.add_register(extra_creg)
            qc_shots.measure(range(n), extra_creg)
        else:
            qc_shots.measure(range(n), range(n))

    aer_sampler = AerSimulator(seed_simulator=request.seed) if request.seed is not None else AerSimulator()
    job = aer_sampler.run(qc_shots, shots=request.shots)
    raw_counts = job.result().get_counts()

    counts: Dict[str, int] = {str(k).replace(" ", ""): int(v) for k, v in raw_counts.items()}
    counts = dict(sorted(counts.items(), key=lambda kv: kv[0]))
    sampled_probabilities = {k: round(v / request.shots, 8) for k, v in counts.items()}

    # 2. Exact statevector / reduced Bloch / theoretical probabilities
    theoretical_probabilities: Dict[str, float] = {}
    statevector_items: List[ComplexAmplitude] = []
    bloch_vectors: List[BlochVectorResult] = []
    qsphere_nodes: List[QSphereNode] = []
    statevector_note = ""

    if not mid_circuit_nonunitary:
        qc_unitary = build_qiskit_circuit(circuit, include_measurements=False)
        sv = Statevector.from_instruction(qc_unitary)
        data = np.asarray(sv.data, dtype=complex)

        phases: Dict[str, float] = {}
        for idx in range(1 << n):
            amp = data[idx]
            bitstring = format(idx, f"0{n}b")
            prob = float(abs(amp) ** 2)
            phase = float(np.angle(amp)) if abs(amp) > 1e-12 else 0.0
            theoretical_probabilities[bitstring] = round(prob, 8)
            phases[bitstring] = phase
            if request.include_statevector:
                statevector_items.append(
                    ComplexAmplitude(
                        basis_state=bitstring,
                        real=round(float(np.real(amp)), 8),
                        imag=round(float(np.imag(amp)), 8),
                        magnitude=round(float(abs(amp)), 8),
                        phase_rad=round(phase, 6),
                        probability=round(prob, 8),
                    )
                )

        if request.include_bloch:
            bloch_vectors = _bloch_from_state(sv, n)
        if request.include_qsphere:
            qsphere_nodes = _build_qsphere_nodes(n, theoretical_probabilities, phases)

        if has_measurements:
            statevector_note = (
                "Pre-measurement pure statevector (exact unitary quantum state immediately prior to projective measurement)."
            )
        else:
            statevector_note = "Exact final pure quantum statevector."
    else:
        # Mid-circuit measurements, resets, or classical conditional feedback (e.g., Teleportation)
        stripped = _strip_terminal_measurements(circuit)
        qc_dm = build_qiskit_circuit(stripped, include_measurements=True)
        qc_dm.save_density_matrix()
        dm_sim = AerSimulator(method="density_matrix", seed_simulator=request.seed)
        dm_result = dm_sim.run(qc_dm, shots=1).result()
        rho = DensityMatrix(dm_result.data(0)["density_matrix"])
        diag_probs = np.real(np.diag(rho.data))
        phases = {}
        for idx in range(1 << n):
            bitstring = format(idx, f"0{n}b")
            prob = max(0.0, float(diag_probs[idx]))
            theoretical_probabilities[bitstring] = round(prob, 8)
            phases[bitstring] = 0.0
            if request.include_statevector:
                statevector_items.append(
                    ComplexAmplitude(
                        basis_state=bitstring,
                        real=round(math.sqrt(prob), 8),
                        imag=0.0,
                        magnitude=round(math.sqrt(prob), 8),
                        phase_rad=0.0,
                        probability=round(prob, 8),
                    )
                )
        if request.include_bloch:
            bloch_vectors = _bloch_from_state(rho, n)
        if request.include_qsphere:
            qsphere_nodes = _build_qsphere_nodes(n, theoretical_probabilities, phases)
        statevector_note = (
            "Circuit contains mid-circuit measurement, reset, or classical feed-forward control. "
            "Theoretical probabilities and reduced single-qubit Bloch states were computed from the exact Aer ensemble density matrix (statevector magnitudes reflect diagonal probabilities √p)."
        )

    # Compute true circuit statistics
    qc_ops_count: Dict[str, int] = {}
    for op in circuit.operations:
        key = op.gate.value
        qc_ops_count[key] = qc_ops_count.get(key, 0) + 1

    non_barrier_ops = sum(1 for op in circuit.operations if op.gate != GateType.BARRIER)
    has_entanglement = any(bv.is_entangled for bv in bloch_vectors)
    elapsed_ms = round((time.perf_counter_ns() - start_ns) / 1_000_000.0, 3)

    # Calculate Qiskit circuit depth accurately (excluding BARRIER if empty, or using qc_full.depth())
    try:
        depth = int(qc_full.depth(lambda instr: instr.operation.name != "barrier"))
    except Exception:
        depth = int(qc_full.depth())

    stats = CircuitStats(
        num_qubits=n,
        num_clbits=circuit.num_clbits,
        depth=depth,
        total_gates=non_barrier_ops,
        gate_counts=qc_ops_count,
        execution_time_ms=elapsed_ms,
        shots=request.shots,
        has_entanglement=has_entanglement,
        has_measurements=has_measurements,
        has_resets=has_resets,
        has_classical_control=has_classical_control,
    )

    return SimulationResponse(
        valid=True,
        errors=[],
        warnings=validation.warnings,
        counts=counts,
        sampled_probabilities=sampled_probabilities,
        theoretical_probabilities=theoretical_probabilities,
        statevector=statevector_items,
        statevector_note=statevector_note,
        beginner_explanation=_build_beginner_explanation(
            circuit=circuit,
            theoretical_probabilities=theoretical_probabilities,
            has_entanglement=has_entanglement,
            shots=request.shots,
            mid_circuit_nonunitary=mid_circuit_nonunitary,
        ),
        bloch_vectors=bloch_vectors,
        qsphere_nodes=qsphere_nodes,
        stats=stats,
        qiskit_code=qiskit_code,
        openqasm_code=openqasm_code,
    )


def _describe_operation(op: CircuitOperation) -> str:
    g = op.gate.value
    if g == "H":
        return f"H(q{op.targets[0]}): puts q{op.targets[0]} into equal superposition"
    if g == "X":
        return f"X(q{op.targets[0]}): flips q{op.targets[0]} (|0⟩ ↔ |1⟩)"
    if g == "Y":
        return f"Y(q{op.targets[0]}): bit + phase flip around Y-axis"
    if g == "Z":
        return f"Z(q{op.targets[0]}): flips relative phase of |1⟩"
    if g in ("S", "SDG", "T", "TDG", "SX"):
        return f"{g}(q{op.targets[0]}): rotates quantum phase/state on q{op.targets[0]}"
    if g in ("RX", "RY", "RZ", "P"):
        expr = op.params.expression if op.params and op.params.expression else "θ"
        return f"{g}({expr}) on q{op.targets[0]}"
    if g in ("CX", "CY", "CZ", "CH"):
        return f"{g}(q{op.controls[0]} → q{op.targets[0]}): conditional {g[1:]} when q{op.controls[0]} is |1⟩"
    if g == "SWAP":
        return f"SWAP(q{op.targets[0]} ↔ q{op.targets[1]}): exchanges states of q{op.targets[0]} and q{op.targets[1]}"
    if g == "CCX":
        return f"Toffoli(q{op.controls[0]}, q{op.controls[1]} → q{op.targets[0]}): flips q{op.targets[0]} when both controls are |1⟩"
    if g == "MEASURE":
        cbit = op.classical_bit if op.classical_bit is not None else op.targets[0]
        return f"Measure q{op.targets[0]} → c{cbit}"
    if g == "RESET":
        return f"Reset q{op.targets[0]} → |0⟩"
    return f"Barrier across {len(op.targets)} qubit(s)"


def _build_beginner_explanation(
    circuit: CircuitDefinition,
    theoretical_probabilities: Dict[str, float],
    has_entanglement: bool,
    shots: int,
    mid_circuit_nonunitary: bool,
) -> str:
    n = circuit.num_qubits
    non_barrier = [op for op in sort_operations(circuit.operations) if op.gate != GateType.BARRIER]
    if not non_barrier:
        return (
            f"All {n} qubit(s) start in the default ground state |{'0' * n}⟩, giving 100% probability of measuring {'0' * n}. "
            "Drag any gate onto the horizontal wires to transform the state."
        )

    active_outcomes = [(k, v) for k, v in sorted(theoretical_probabilities.items()) if v > 0.005]
    top_str = ", ".join(f"|{k}⟩ ({v * 100:.1f}%)" for k, v in active_outcomes[:4])
    gate_summary = "; ".join(_describe_operation(op) for op in non_barrier[:4])
    if len(non_barrier) > 4:
        gate_summary += f" (+ {len(non_barrier) - 4} more operation(s))"

    ent_text = (
        " Your qubits are genuinely **entangled** (measuring one correlates directly with the other)."
        if has_entanglement
        else " The qubits remain **separable** (not entangled)."
    )
    regime_text = (
        " Because this circuit uses mid-circuit measurement, reset, or classical control, outcomes reflect the ensemble density matrix."
        if mid_circuit_nonunitary
        else f" Sampled counts over {shots} shots may vary slightly from exact percentages due to natural quantum randomness."
    )
    return f"{gate_summary}. Theoretical probabilities: {top_str}.{ent_text}{regime_text}"


def compute_step_trace(circuit: CircuitDefinition) -> StepTraceResponse:
    """Compute column-by-column genuine Qiskit quantum states for Circuit Execution Animation."""
    validation = validate_circuit(circuit)
    if not validation.valid:
        return StepTraceResponse(valid=False, errors=validation.errors, steps=[])

    n = circuit.num_qubits
    sorted_ops = sort_operations(circuit.operations)
    columns = sorted({op.column for op in sorted_ops})

    steps: List[StepTraceItem] = []

    # Step 0: Initial |0...0⟩ state
    init_circ = CircuitDefinition(num_qubits=n, num_clbits=circuit.num_clbits, operations=[])
    init_sv = Statevector.from_instruction(build_qiskit_circuit(init_circ, include_measurements=False))
    init_probs = {format(i, f"0{n}b"): (1.0 if i == 0 else 0.0) for i in range(1 << n)}
    steps.append(
        StepTraceItem(
            step_index=0,
            column=None,
            gate_labels=["INIT |0⟩"],
            explanation=f"Initial state: all {n} qubit(s) begin cleanly in |{'0' * n}⟩ (100% probability).",
            theoretical_probabilities=init_probs,
            bloch_vectors=_bloch_from_state(init_sv, n),
            has_entanglement=False,
            is_pure_state=True,
            state_note="Pure computational basis ground state.",
        )
    )

    cumulative_ops: List[CircuitOperation] = []
    entered_mixed_regime = False

    for step_idx, col in enumerate(columns, start=1):
        col_ops = [op for op in sorted_ops if op.column == col]
        cumulative_ops.extend(col_ops)
        labels = [_describe_operation(op) for op in col_ops]

        if any(op.gate in (GateType.MEASURE, GateType.RESET) or op.condition is not None for op in col_ops):
            entered_mixed_regime = True

        prefix_circ = CircuitDefinition(
            num_qubits=n,
            num_clbits=circuit.num_clbits,
            operations=list(cumulative_ops),
        )

        if not entered_mixed_regime:
            qc_u = build_qiskit_circuit(prefix_circ, include_measurements=False)
            sv = Statevector.from_instruction(qc_u)
            data = np.asarray(sv.data, dtype=complex)
            probs = {format(i, f"0{n}b"): round(float(abs(data[i]) ** 2), 6) for i in range(1 << n)}
            bloch = _bloch_from_state(sv, n)
            has_ent = any(b.is_entangled for b in bloch)
            active = ", ".join(f"|{k}⟩: {v * 100:.1f}%" for k, v in sorted(probs.items()) if v > 0.005)
            steps.append(
                StepTraceItem(
                    step_index=step_idx,
                    column=col,
                    gate_labels=labels,
                    explanation=f"Step {step_idx} (t{col}): {'; '.join(labels)}. Result probabilities: {active}."
                    + (" Entanglement created!" if has_ent else ""),
                    theoretical_probabilities=probs,
                    bloch_vectors=bloch,
                    has_entanglement=has_ent,
                    is_pure_state=True,
                    state_note="Exact pure statevector computed by Qiskit.",
                )
            )
        else:
            stripped = _strip_terminal_measurements(prefix_circ)
            qc_dm = build_qiskit_circuit(stripped, include_measurements=True)
            qc_dm.save_density_matrix()
            dm_sim = AerSimulator(method="density_matrix", seed_simulator=42)
            rho = DensityMatrix(dm_sim.run(qc_dm, shots=1).result().data(0)["density_matrix"])
            diag = np.real(np.diag(rho.data))
            probs = {format(i, f"0{n}b"): round(max(0.0, float(diag[i])), 6) for i in range(1 << n)}
            bloch = _bloch_from_state(rho, n)
            has_ent = any(b.is_entangled for b in bloch)
            steps.append(
                StepTraceItem(
                    step_index=step_idx,
                    column=col,
                    gate_labels=labels,
                    explanation=f"Step {step_idx} (t{col}): {'; '.join(labels)}. Non-unitary measurement/reset/classical control collapses pure superposition into a probabilistic ensemble.",
                    theoretical_probabilities=probs,
                    bloch_vectors=bloch,
                    has_entanglement=has_ent,
                    is_pure_state=False,
                    state_note="Mixed / collapsed ensemble state computed via Qiskit Aer density_matrix simulator (single pure statevector omitted).",
                )
            )

    return StepTraceResponse(valid=True, errors=[], steps=steps)
