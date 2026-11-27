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
        bloch_vectors=bloch_vectors,
        qsphere_nodes=qsphere_nodes,
        stats=stats,
        qiskit_code=qiskit_code,
        openqasm_code=openqasm_code,
    )
