from __future__ import annotations

import math

import pytest

from app.quantum.codegen import generate_qiskit_python_code
from app.quantum.examples import EXAMPLE_CIRCUITS
from app.quantum.math_parser import AngleExpressionError, parse_angle_expression
from app.quantum.simulator import simulate_circuit
from app.quantum.validator import validate_circuit
from app.schemas.quantum import CircuitDefinition, CircuitOperation, GateParam, GateType, SimulationRequest


def _op(oid: str, gate: GateType, col: int, targets, controls=None, expr=None, angle=None, unit="rad", cbit=None):
    params = GateParam(angle=angle, expression=expr, unit=unit) if (angle is not None or expr is not None) else None
    return CircuitOperation(
        id=oid,
        gate=gate,
        column=col,
        targets=targets,
        controls=controls or [],
        params=params,
        classical_bit=cbit,
    )


def test_pauli_x_flips_zero_to_one():
    c = CircuitDefinition(num_qubits=1, num_clbits=1, operations=[_op("1", GateType.X, 0, [0])])
    res = simulate_circuit(SimulationRequest(circuit=c, shots=512, seed=7))
    assert res.valid
    assert res.theoretical_probabilities["1"] == pytest.approx(1.0, abs=1e-6)
    assert res.theoretical_probabilities["0"] == pytest.approx(0.0, abs=1e-6)
    assert res.counts == {"1": 512}
    assert res.bloch_vectors[0].z == pytest.approx(-1.0, abs=1e-4)
    assert res.stats.has_entanglement is False


def test_hadamard_superposition_probabilities_and_tolerance():
    c = CircuitDefinition(num_qubits=1, num_clbits=1, operations=[_op("1", GateType.H, 0, [0])])
    res = simulate_circuit(SimulationRequest(circuit=c, shots=4096, seed=42))
    assert res.valid
    assert res.theoretical_probabilities["0"] == pytest.approx(0.5, abs=1e-6)
    assert res.theoretical_probabilities["1"] == pytest.approx(0.5, abs=1e-6)
    # Binomial 5-sigma statistical tolerance for 4096 shots (sigma = 32)
    assert abs(res.counts.get("0", 0) - 2048) < 160
    assert res.bloch_vectors[0].x == pytest.approx(1.0, abs=1e-4)
    assert res.bloch_vectors[0].purity == pytest.approx(1.0, abs=1e-4)


def test_bell_state_entanglement_and_reduced_bloch():
    c = CircuitDefinition(
        num_qubits=2,
        num_clbits=2,
        operations=[
            _op("1", GateType.H, 0, [0]),
            _op("2", GateType.CX, 1, [1], controls=[0]),
            _op("3", GateType.MEASURE, 2, [0], cbit=0),
            _op("4", GateType.MEASURE, 2, [1], cbit=1),
        ],
    )
    res = simulate_circuit(SimulationRequest(circuit=c, shots=2048, seed=123))
    assert res.valid
    assert "Pre-measurement pure statevector" in res.statevector_note
    assert res.theoretical_probabilities["00"] == pytest.approx(0.5, abs=1e-6)
    assert res.theoretical_probabilities["11"] == pytest.approx(0.5, abs=1e-6)
    assert res.theoretical_probabilities["01"] == pytest.approx(0.0, abs=1e-6)
    assert res.theoretical_probabilities["10"] == pytest.approx(0.0, abs=1e-6)
    # Only 00 and 11 observed in shots
    assert set(res.counts.keys()).issubset({"00", "11"})
    # Reduced single-qubit density matrices must show maximal entanglement
    for bv in res.bloch_vectors:
        assert bv.is_entangled is True
        assert bv.purity == pytest.approx(0.5, abs=1e-4)
        assert bv.bloch_length == pytest.approx(0.0, abs=1e-4)
    assert res.stats.has_entanglement is True


def test_cnot_on_computational_basis_is_not_entangled():
    c = CircuitDefinition(
        num_qubits=2,
        num_clbits=2,
        operations=[
            _op("1", GateType.X, 0, [0]),
            _op("2", GateType.CX, 1, [1], controls=[0]),
        ],
    )
    res = simulate_circuit(SimulationRequest(circuit=c, shots=256, seed=1))
    assert res.valid
    assert res.theoretical_probabilities["11"] == pytest.approx(1.0, abs=1e-6)
    assert res.stats.has_entanglement is False
    assert all(bv.purity == pytest.approx(1.0, abs=1e-4) for bv in res.bloch_vectors)


def test_ghz_state_generation():
    c = CircuitDefinition(
        num_qubits=3,
        num_clbits=3,
        operations=[
            _op("1", GateType.H, 0, [0]),
            _op("2", GateType.CX, 1, [1], controls=[0]),
            _op("3", GateType.CX, 2, [2], controls=[1]),
        ],
    )
    res = simulate_circuit(SimulationRequest(circuit=c, shots=1024, seed=9))
    assert res.valid
    assert res.theoretical_probabilities["000"] == pytest.approx(0.5, abs=1e-6)
    assert res.theoretical_probabilities["111"] == pytest.approx(0.5, abs=1e-6)
    assert res.stats.has_entanglement is True
    assert set(res.counts.keys()).issubset({"000", "111"})


def test_parameterized_gates_and_safe_math_parser():
    assert parse_angle_expression("pi/2") == pytest.approx(math.pi / 2)
    assert parse_angle_expression("π/4") == pytest.approx(math.pi / 4)
    assert parse_angle_expression("180", unit="deg") == pytest.approx(math.pi)
    with pytest.raises(AngleExpressionError):
        parse_angle_expression("__import__('os').system('echo hi')")
    with pytest.raises(AngleExpressionError):
        parse_angle_expression("1/0")

    c = CircuitDefinition(
        num_qubits=1,
        num_clbits=1,
        operations=[_op("1", GateType.RY, 0, [0], expr="pi/3")],
    )
    res = simulate_circuit(SimulationRequest(circuit=c, shots=1024, seed=5))
    assert res.valid
    assert res.theoretical_probabilities["0"] == pytest.approx(0.75, abs=1e-5)
    assert res.theoretical_probabilities["1"] == pytest.approx(0.25, abs=1e-5)


def test_validation_rejects_invalid_qubits_columns_and_arity():
    # Out-of-bounds qubit
    bad_q = CircuitDefinition(num_qubits=2, num_clbits=2, operations=[_op("1", GateType.H, 0, [3])])
    v1 = validate_circuit(bad_q)
    assert not v1.valid

    # Same column conflict
    conflict = CircuitDefinition(
        num_qubits=2,
        num_clbits=2,
        operations=[_op("1", GateType.H, 0, [0]), _op("2", GateType.X, 0, [0])],
    )
    v2 = validate_circuit(conflict)
    assert not v2.valid

    # Self-control CNOT
    self_cx = CircuitDefinition(num_qubits=2, num_clbits=2, operations=[_op("1", GateType.CX, 0, [0], controls=[0])])
    v3 = validate_circuit(self_cx)
    assert not v3.valid


def test_qiskit_codegen_and_all_examples():
    bell = next(e for e in EXAMPLE_CIRCUITS if e["slug"] == "bell-state")
    c = CircuitDefinition(**bell["circuit"])
    code = generate_qiskit_python_code(c)
    assert "QuantumCircuit(2, 2)" in code
    assert "qc.h(0)" in code
    assert "qc.cx(0, 1)" in code

    for ex in EXAMPLE_CIRCUITS:
        ex_def = CircuitDefinition(**ex["circuit"])
        res = simulate_circuit(SimulationRequest(circuit=ex_def, shots=512, seed=42))
        assert res.valid, f"Example {ex['slug']} failed: {res.errors}"
