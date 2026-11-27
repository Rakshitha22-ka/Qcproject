from __future__ import annotations

import math
from typing import Dict, List, Set, Tuple

from app.core.config import settings
from app.quantum.math_parser import AngleExpressionError, parse_angle_expression
from app.schemas.quantum import CircuitDefinition, CircuitOperation, GateType, ValidationResponse

SINGLE_QUBIT_NON_PARAM_GATES: Set[GateType] = {
    GateType.I,
    GateType.X,
    GateType.Y,
    GateType.Z,
    GateType.H,
    GateType.S,
    GateType.SDG,
    GateType.T,
    GateType.TDG,
    GateType.SX,
    GateType.RESET,
}

PARAMETERIZED_SINGLE_QUBIT_GATES: Set[GateType] = {
    GateType.RX,
    GateType.RY,
    GateType.RZ,
    GateType.P,
}

TWO_QUBIT_CONTROLLED_GATES: Set[GateType] = {
    GateType.CX,
    GateType.CY,
    GateType.CZ,
    GateType.CH,
}


def resolve_operation_angle(op: CircuitOperation) -> float:
    """Resolve and validate the radian angle of a parameterized operation."""
    if op.params is None:
        raise AngleExpressionError(f"Gate {op.gate.value} on column {op.column} requires a rotation angle.")
    if op.params.expression:
        return parse_angle_expression(op.params.expression, op.params.unit)
    if op.params.angle is not None:
        if not math.isfinite(op.params.angle):
            raise AngleExpressionError("Rotation angle must be finite.")
        if op.params.unit == "deg":
            return math.radians(op.params.angle)
        return float(op.params.angle)
    raise AngleExpressionError(f"Gate {op.gate.value} on column {op.column} is missing a numeric angle or expression.")


def validate_circuit(circuit: CircuitDefinition) -> ValidationResponse:
    """Validate circuit dimensions, gate arities, qubit indices, column conflicts, and parameters."""
    errors: List[str] = []
    warnings: List[str] = []

    if circuit.num_qubits < 1 or circuit.num_qubits > settings.max_qubits:
        errors.append(f"Number of qubits must be between 1 and {settings.max_qubits}.")
    if circuit.num_clbits < 0 or circuit.num_clbits > settings.max_clbits:
        errors.append(f"Number of classical bits must be between 0 and {settings.max_clbits}.")
    if len(circuit.operations) > settings.max_operations:
        errors.append(f"Circuit exceeds maximum operation limit ({settings.max_operations}).")

    # Track occupied qubits per column for non-barrier gates
    column_occupancy: Dict[Tuple[int, int], str] = {}
    has_measure = False

    for idx, op in enumerate(circuit.operations):
        label = f"Operation #{idx + 1} ({op.gate.value} at col {op.column})"

        if op.column < 0 or op.column >= settings.max_columns:
            errors.append(f"{label}: column {op.column} out of bounds [0, {settings.max_columns - 1}].")

        all_qubits = list(op.targets) + list(op.controls)
        for q in all_qubits:
            if q < 0 or q >= circuit.num_qubits:
                errors.append(f"{label}: qubit index {q} out of bounds for {circuit.num_qubits} qubits.")

        if len(set(all_qubits)) != len(all_qubits):
            errors.append(f"{label}: control and target qubits must be distinct.")

        # Validate arities
        if op.gate in SINGLE_QUBIT_NON_PARAM_GATES:
            if len(op.targets) != 1 or len(op.controls) != 0:
                errors.append(f"{label}: requires exactly 1 target qubit and 0 control qubits.")
        elif op.gate in PARAMETERIZED_SINGLE_QUBIT_GATES:
            if len(op.targets) != 1 or len(op.controls) != 0:
                errors.append(f"{label}: requires exactly 1 target qubit and 0 control qubits.")
            try:
                resolve_operation_angle(op)
            except AngleExpressionError as exc:
                errors.append(f"{label}: {exc}")
        elif op.gate in TWO_QUBIT_CONTROLLED_GATES:
            if len(op.targets) != 1 or len(op.controls) != 1:
                errors.append(f"{label}: requires exactly 1 control qubit and 1 target qubit.")
        elif op.gate == GateType.SWAP:
            if len(op.targets) != 2 or len(op.controls) != 0:
                errors.append(f"{label}: SWAP requires exactly 2 target qubits and 0 control qubits.")
        elif op.gate == GateType.CCX:
            if len(op.targets) != 1 or len(op.controls) != 2:
                errors.append(f"{label}: Toffoli (CCX) requires exactly 2 control qubits and 1 target qubit.")
        elif op.gate == GateType.MEASURE:
            has_measure = True
            if len(op.targets) != 1 or len(op.controls) != 0:
                errors.append(f"{label}: MEASURE requires exactly 1 target qubit.")
            if circuit.num_clbits == 0:
                errors.append(f"{label}: circuit has 0 classical bits; cannot perform measurement.")
            else:
                cbit = op.classical_bit if op.classical_bit is not None else op.targets[0]
                if cbit < 0 or cbit >= circuit.num_clbits:
                    errors.append(f"{label}: classical bit index {cbit} out of bounds for {circuit.num_clbits} classical bits.")
        elif op.gate == GateType.BARRIER:
            if len(op.targets) < 1 or len(op.controls) != 0:
                errors.append(f"{label}: BARRIER requires at least 1 target qubit and 0 controls.")

        # Validate classical condition
        if op.condition is not None:
            if op.gate in (GateType.BARRIER, GateType.MEASURE):
                errors.append(f"{label}: BARRIER and MEASURE cannot carry classical conditions.")
            elif op.condition.classical_bit < 0 or op.condition.classical_bit >= circuit.num_clbits:
                errors.append(
                    f"{label}: condition classical bit {op.condition.classical_bit} out of bounds for {circuit.num_clbits} classical bits."
                )

        # Column conflict check (ignore BARRIER)
        if op.gate != GateType.BARRIER:
            # For multi-qubit gates, check both endpoint qubits and span?
            # Standard quantum circuit columns conflict when the same qubit wire is used twice in one column.
            for q in all_qubits:
                key = (op.column, q)
                if key in column_occupancy:
                    errors.append(
                        f"{label}: qubit q{q} already occupied in column {op.column} by {column_occupancy[key]}."
                    )
                else:
                    column_occupancy[key] = op.gate.value

    if not has_measure and len(circuit.operations) > 0:
        warnings.append(
            "No explicit Measure gates placed; simulator automatically appends computational-basis measurements for shot sampling."
        )

    return ValidationResponse(valid=len(errors) == 0, errors=errors, warnings=warnings)
