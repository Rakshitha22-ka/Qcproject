from __future__ import annotations

import math
from typing import List

from qiskit import ClassicalRegister, QuantumCircuit, QuantumRegister

from app.quantum.validator import resolve_operation_angle
from app.schemas.quantum import CircuitDefinition, CircuitOperation, GateType


def _format_angle_for_python(op: CircuitOperation) -> str:
    """Format an operation's parameter angle cleanly for generated Qiskit Python code."""
    rad = resolve_operation_angle(op)
    if op.params and op.params.expression:
        expr = op.params.expression.strip()
        # Keep clean pi expressions readable
        if op.params.unit == "deg":
            return f"math.radians({round(math.degrees(rad), 6)})"
        safe_pi = expr.replace("π", "math.pi").replace("pi", "math.pi")
        if all(ch in "0123456789.+-*/() mathpi" for ch in safe_pi):
            return safe_pi
    # Check neat multiples of pi
    ratio = rad / math.pi
    for denom in (1, 2, 3, 4, 6, 8):
        scaled = ratio * denom
        if abs(scaled - round(scaled)) < 1e-6:
            num = int(round(scaled))
            if num == 0:
                return "0.0"
            if denom == 1:
                return "math.pi" if num == 1 else ("-math.pi" if num == -1 else f"{num} * math.pi")
            if num == 1:
                return f"math.pi / {denom}"
            if num == -1:
                return f"-math.pi / {denom}"
            return f"{num} * math.pi / {denom}"
    return f"{round(rad, 6)}"


def sort_operations(operations: List[CircuitOperation]) -> List[CircuitOperation]:
    """Deterministically sort operations by column then lowest qubit index."""
    return sorted(
        operations,
        key=lambda op: (op.column, min(op.targets + op.controls) if (op.targets or op.controls) else 0, op.id),
    )


def build_qiskit_circuit(circuit: CircuitDefinition, include_measurements: bool = True) -> QuantumCircuit:
    """Construct an authentic Qiskit QuantumCircuit from a validated CircuitDefinition."""
    qreg = QuantumRegister(circuit.num_qubits, "q")
    if circuit.num_clbits > 0:
        creg = ClassicalRegister(circuit.num_clbits, "c")
        qc = QuantumCircuit(qreg, creg)
    else:
        creg = None
        qc = QuantumCircuit(qreg)

    for op in sort_operations(circuit.operations):
        if not include_measurements and op.gate == GateType.MEASURE:
            continue

        def _apply_gate(target_circuit: QuantumCircuit) -> None:
            g = op.gate
            t = op.targets
            c = op.controls
            if g == GateType.I:
                target_circuit.id(t[0])
            elif g == GateType.X:
                target_circuit.x(t[0])
            elif g == GateType.Y:
                target_circuit.y(t[0])
            elif g == GateType.Z:
                target_circuit.z(t[0])
            elif g == GateType.H:
                target_circuit.h(t[0])
            elif g == GateType.S:
                target_circuit.s(t[0])
            elif g == GateType.SDG:
                target_circuit.sdg(t[0])
            elif g == GateType.T:
                target_circuit.t(t[0])
            elif g == GateType.TDG:
                target_circuit.tdg(t[0])
            elif g == GateType.SX:
                target_circuit.sx(t[0])
            elif g == GateType.RX:
                target_circuit.rx(resolve_operation_angle(op), t[0])
            elif g == GateType.RY:
                target_circuit.ry(resolve_operation_angle(op), t[0])
            elif g == GateType.RZ:
                target_circuit.rz(resolve_operation_angle(op), t[0])
            elif g == GateType.P:
                target_circuit.p(resolve_operation_angle(op), t[0])
            elif g == GateType.CX:
                target_circuit.cx(c[0], t[0])
            elif g == GateType.CY:
                target_circuit.cy(c[0], t[0])
            elif g == GateType.CZ:
                target_circuit.cz(c[0], t[0])
            elif g == GateType.SWAP:
                target_circuit.swap(t[0], t[1])
            elif g == GateType.CH:
                target_circuit.ch(c[0], t[0])
            elif g == GateType.CCX:
                target_circuit.ccx(c[0], c[1], t[0])
            elif g == GateType.RESET:
                target_circuit.reset(t[0])
            elif g == GateType.BARRIER:
                target_circuit.barrier(t)
            elif g == GateType.MEASURE:
                cbit = op.classical_bit if op.classical_bit is not None else t[0]
                target_circuit.measure(t[0], cbit)

        if op.condition is not None and creg is not None:
            with qc.if_test((creg[op.condition.classical_bit], op.condition.value)):
                _apply_gate(qc)
        else:
            _apply_gate(qc)

    return qc


def generate_qiskit_python_code(circuit: CircuitDefinition) -> str:
    """Generate clean, executable Qiskit Python code matching the visual circuit."""
    lines: List[str] = ["import math", "from qiskit import QuantumCircuit", ""]
    if circuit.num_clbits > 0:
        lines.append(f"qc = QuantumCircuit({circuit.num_qubits}, {circuit.num_clbits})")
    else:
        lines.append(f"qc = QuantumCircuit({circuit.num_qubits})")
    lines.append("")

    sorted_ops = sort_operations(circuit.operations)
    last_col = None

    for op in sorted_ops:
        if last_col is not None and op.column != last_col:
            lines.append("")
        last_col = op.column

        indent = ""
        if op.condition is not None:
            lines.append(f"with qc.if_test((qc.clbits[{op.condition.classical_bit}], {op.condition.value})):")
            indent = "    "

        g = op.gate
        t = op.targets
        c = op.controls

        if g == GateType.I:
            stmt = f"qc.id({t[0]})"
        elif g in (GateType.X, GateType.Y, GateType.Z, GateType.H, GateType.S, GateType.SDG, GateType.T, GateType.TDG, GateType.SX, GateType.RESET):
            stmt = f"qc.{g.value.lower()}({t[0]})"
        elif g in (GateType.RX, GateType.RY, GateType.RZ, GateType.P):
            angle_str = _format_angle_for_python(op)
            stmt = f"qc.{g.value.lower()}({angle_str}, {t[0]})"
        elif g in (GateType.CX, GateType.CY, GateType.CZ, GateType.CH):
            stmt = f"qc.{g.value.lower()}({c[0]}, {t[0]})"
        elif g == GateType.SWAP:
            stmt = f"qc.swap({t[0]}, {t[1]})"
        elif g == GateType.CCX:
            stmt = f"qc.ccx({c[0]}, {c[1]}, {t[0]})"
        elif g == GateType.BARRIER:
            if len(t) == circuit.num_qubits:
                stmt = "qc.barrier()"
            else:
                args = ", ".join(str(q) for q in t)
                stmt = f"qc.barrier({args})"
        elif g == GateType.MEASURE:
            cbit = op.classical_bit if op.classical_bit is not None else t[0]
            stmt = f"qc.measure({t[0]}, {cbit})"
        else:
            stmt = f"# Unsupported operation: {g.value}"

        lines.append(f"{indent}{stmt}")

    if not sorted_ops:
        lines.append("# Empty circuit initialized to |0...0>")

    lines.extend(["", "print(qc.draw())"])
    return "\n".join(lines)


def generate_openqasm_code(circuit: CircuitDefinition) -> str:
    """Export OpenQASM 2.0 (or OpenQASM 3.0 when classical control is used)."""
    try:
        qc = build_qiskit_circuit(circuit, include_measurements=True)
        has_cond = any(op.condition is not None for op in circuit.operations)
        if not has_cond:
            from qiskit import qasm2
            return qasm2.dumps(qc)
        from qiskit import qasm3
        return qasm3.dumps(qc)
    except Exception as exc:
        return f"// OpenQASM export unavailable for this circuit configuration: {exc}"
