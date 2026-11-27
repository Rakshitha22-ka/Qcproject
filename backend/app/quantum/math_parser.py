from __future__ import annotations

import ast
import math
import operator
from typing import Dict

_ALLOWED_BINOPS = {
    ast.Add: operator.add,
    ast.Sub: operator.sub,
    ast.Mult: operator.mul,
    ast.Div: operator.truediv,
    ast.Pow: operator.pow,
}

_ALLOWED_UNARYOPS = {
    ast.UAdd: operator.pos,
    ast.USub: operator.neg,
}

_ALLOWED_CONSTANTS: Dict[str, float] = {
    "pi": math.pi,
    "π": math.pi,
    "tau": math.tau,
    "e": math.e,
}

_ALLOWED_FUNCS = {
    "sqrt": math.sqrt,
    "sin": math.sin,
    "cos": math.cos,
    "tan": math.tan,
    "abs": abs,
    "radians": math.radians,
    "degrees": math.degrees,
}


class AngleExpressionError(ValueError):
    """Raised when a parameter angle expression is invalid or unsafe."""


def _eval_node(node: ast.AST) -> float:
    if isinstance(node, ast.Expression):
        return _eval_node(node.body)
    if isinstance(node, ast.Constant):
        if isinstance(node.value, (int, float)) and not isinstance(node.value, bool):
            return float(node.value)
        raise AngleExpressionError("Only numeric constants are permitted.")
    if isinstance(node, ast.Name):
        key = node.id.lower()
        if key in _ALLOWED_CONSTANTS:
            return _ALLOWED_CONSTANTS[key]
        if node.id in _ALLOWED_CONSTANTS:
            return _ALLOWED_CONSTANTS[node.id]
        raise AngleExpressionError(f"Unknown symbol '{node.id}' in angle expression.")
    if isinstance(node, ast.BinOp):
        op_type = type(node.op)
        if op_type not in _ALLOWED_BINOPS:
            raise AngleExpressionError(f"Unsupported binary operator '{op_type.__name__}'.")
        left = _eval_node(node.left)
        right = _eval_node(node.right)
        if op_type is ast.Div and right == 0:
            raise AngleExpressionError("Division by zero in angle expression.")
        if op_type is ast.Pow and abs(right) > 16:
            raise AngleExpressionError("Exponent magnitude too large in angle expression.")
        return float(_ALLOWED_BINOPS[op_type](left, right))
    if isinstance(node, ast.UnaryOp):
        op_type = type(node.op)
        if op_type not in _ALLOWED_UNARYOPS:
            raise AngleExpressionError(f"Unsupported unary operator '{op_type.__name__}'.")
        return float(_ALLOWED_UNARYOPS[op_type](_eval_node(node.operand)))
    if isinstance(node, ast.Call):
        if not isinstance(node.func, ast.Name) or node.keywords or len(node.args) != 1:
            raise AngleExpressionError("Only single-argument math functions are permitted.")
        func_name = node.func.id.lower()
        if func_name not in _ALLOWED_FUNCS:
            raise AngleExpressionError(f"Unsupported function '{func_name}' in angle expression.")
        arg_val = _eval_node(node.args[0])
        return float(_ALLOWED_FUNCS[func_name](arg_val))
    raise AngleExpressionError(f"Unsupported syntax element '{type(node).__name__}'.")


def parse_angle_expression(expression: str, unit: str = "rad") -> float:
    """Safely parse a mathematical angle expression into radians without eval/exec."""
    if not isinstance(expression, str):
        raise AngleExpressionError("Angle expression must be a string.")
    cleaned = expression.strip()
    if not cleaned:
        raise AngleExpressionError("Angle expression cannot be empty.")
    if len(cleaned) > 80:
        raise AngleExpressionError("Angle expression exceeds maximum length (80 characters).")

    # Normalize Unicode pi and multiplication characters cleanly
    normalized = cleaned.replace("π", "pi").replace("×", "*").replace("÷", "/").replace("^", "**")

    unit_norm = unit.lower().strip()
    if normalized.lower().endswith("deg"):
        normalized = normalized[:-3].strip()
        unit_norm = "deg"
    elif normalized.lower().endswith("rad"):
        normalized = normalized[:-3].strip()
        unit_norm = "rad"

    try:
        tree = ast.parse(normalized, mode="eval")
    except SyntaxError as exc:
        raise AngleExpressionError(f"Invalid mathematical expression '{expression}'.") from exc

    value = _eval_node(tree)
    if not math.isfinite(value):
        raise AngleExpressionError("Angle expression evaluated to a non-finite number.")

    if unit_norm == "deg":
        value = math.radians(value)
    elif unit_norm != "rad":
        raise AngleExpressionError(f"Unsupported angle unit '{unit}'.")

    if abs(value) > 1000 * math.pi:
        raise AngleExpressionError("Angle magnitude is excessively large.")

    return value
