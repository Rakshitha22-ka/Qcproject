from __future__ import annotations

import math
from typing import Any, Dict, List

import numpy as np
from qiskit.quantum_info import Statevector, state_fidelity

from app.quantum.codegen import build_qiskit_circuit
from app.quantum.simulator import simulate_circuit
from app.quantum.validator import validate_circuit
from app.schemas.quantum import CircuitDefinition, GateType, SimulationRequest


def evaluate_challenge_submission(
    challenge: Dict[str, Any],
    submitted: CircuitDefinition,
) -> Dict[str, Any]:
    """
    Evaluate a student's challenge circuit using genuine Qiskit state fidelity
    and probability distribution verification (accepting equivalent gate sequences).
    """
    val = validate_circuit(submitted)
    if not val.valid:
        return {
            "passed": False,
            "score": 0,
            "fidelity": 0.0,
            "feedback": "Circuit validation failed: " + "; ".join(val.errors),
            "simulation": None,
        }

    required_qubits = int(challenge["num_qubits"])
    if submitted.num_qubits != required_qubits:
        return {
            "passed": False,
            "score": 0,
            "fidelity": 0.0,
            "feedback": f"This challenge requires exactly {required_qubits} qubit(s), but your circuit has {submitted.num_qubits}.",
            "simulation": None,
        }

    # Check non-empty circuit
    non_trivial_ops = [op for op in submitted.operations if op.gate not in (GateType.MEASURE, GateType.BARRIER)]
    if not non_trivial_ops:
        return {
            "passed": False,
            "score": 0,
            "fidelity": 0.0,
            "feedback": "Place quantum gates onto the circuit wires before submitting your solution.",
            "simulation": None,
        }

    sim = simulate_circuit(SimulationRequest(circuit=submitted, shots=1024, seed=42))
    eval_type = challenge["evaluation_type"]

    if eval_type == "state_fidelity":
        target_pairs = challenge.get("target_statevector_json") or []
        target_vec = np.array([complex(p[0], p[1]) for p in target_pairs], dtype=complex)
        has_nonunitary = any(op.gate == GateType.RESET or op.condition is not None for op in submitted.operations)
        if has_nonunitary:
            return {
                "passed": False,
                "score": 0,
                "fidelity": 0.0,
                "feedback": "This state-preparation challenge expects a unitary gate circuit without mid-circuit resets or classical conditions.",
                "simulation": sim.model_dump(),
            }

        qc_unitary = build_qiskit_circuit(submitted, include_measurements=False)
        user_sv = Statevector.from_instruction(qc_unitary)
        target_sv = Statevector(target_vec)
        fid = float(state_fidelity(user_sv, target_sv))
        fid = max(0.0, min(1.0, fid))
        passed = fid >= 0.99
        score = 100 if passed else int(round(fid * 85))

        if passed:
            feedback = (
                f"Excellent! Your circuit achieved {fid * 100:.2f}% quantum state fidelity against the target state "
                "(any mathematically equivalent gate decomposition is accepted)."
            )
        else:
            probs_preview = ", ".join(
                f"|{k}⟩: {v * 100:.1f}%" for k, v in sorted(sim.theoretical_probabilities.items()) if v > 0.01
            )
            feedback = (
                f"State fidelity is {fid * 100:.2f}% (requires ≥ 99.0%). "
                f"Your circuit currently produces probabilities: {probs_preview}. Check relative phases and gate targets!"
            )

        return {
            "passed": passed,
            "score": score,
            "fidelity": round(fid, 4),
            "feedback": feedback,
            "simulation": sim.model_dump(),
        }

    if eval_type == "probability_distribution":
        target_probs: Dict[str, float] = challenge.get("target_probabilities_json") or {}
        actual_probs = sim.theoretical_probabilities
        all_keys = set(target_probs.keys()) | set(actual_probs.keys())
        # Classical fidelity (Bhattacharyya coefficient): (sum sqrt(p_i * q_i))^2
        bc = sum(math.sqrt(max(0.0, target_probs.get(k, 0.0)) * max(0.0, actual_probs.get(k, 0.0))) for k in all_keys)
        fid = max(0.0, min(1.0, bc * bc))
        passed = fid >= 0.98
        score = 100 if passed else int(round(fid * 85))
        feedback = (
            f"Success! Probability distribution match is {fid * 100:.2f}%."
            if passed
            else f"Probability match is {fid * 100:.2f}% (requires ≥ 98%). Verify your basis outcome weights."
        )
        return {
            "passed": passed,
            "score": score,
            "fidelity": round(fid, 4),
            "feedback": feedback,
            "simulation": sim.model_dump(),
        }

    if eval_type == "interference_contrast":
        # Requires at least 2 Hadamard gates (demonstrating superposition -> phase -> interference) and target |1> prob >= 0.99
        h_count = sum(1 for op in submitted.operations if op.gate == GateType.H)
        p1 = sim.theoretical_probabilities.get("1", 0.0)
        passed = h_count >= 2 and p1 >= 0.99
        score = 100 if passed else int(round(p1 * 60 + min(h_count, 2) * 15))
        if passed:
            feedback = (
                f"Verified quantum interference! Using {h_count} Hadamard gates with intermediate phase control yielded P(|1⟩) = {p1 * 100:.1f}%."
            )
        elif h_count < 2:
            feedback = (
                f"Your circuit produced P(|1⟩) = {p1 * 100:.1f}%, but this challenge specifically requires demonstrating interference "
                "with at least two Hadamard gates (e.g., H → Z → H, not just a single X gate)."
            )
        else:
            feedback = f"Hadamard gates detected ({h_count}), but destructive interference on |0⟩ is incomplete: P(|1⟩) = {p1 * 100:.1f}% (need ≥ 99%)."
        return {
            "passed": passed,
            "score": score,
            "fidelity": round(p1, 4),
            "feedback": feedback,
            "simulation": sim.model_dump(),
        }

    return {
        "passed": False,
        "score": 0,
        "fidelity": 0.0,
        "feedback": f"Unsupported evaluation type: {eval_type}",
        "simulation": sim.model_dump(),
    }
