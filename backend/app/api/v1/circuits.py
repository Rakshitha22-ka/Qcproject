from __future__ import annotations

import json
import uuid
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel, Field

from app.core.security import get_current_user
from app.db.database import db_session, parse_json_col, row_to_dict, utc_now_iso
from app.quantum.codegen import generate_qiskit_python_code
from app.quantum.validator import validate_circuit
from app.schemas.quantum import CircuitDefinition

router = APIRouter(prefix="/circuits", tags=["Saved Circuits"])


class SaveCircuitRequest(BaseModel):
    name: str = Field(..., min_length=1, max_length=120)
    description: str = Field(default="", max_length=1000)
    circuit: CircuitDefinition
    is_favorite: bool = False


class UpdateCircuitRequest(BaseModel):
    name: Optional[str] = Field(default=None, min_length=1, max_length=120)
    description: Optional[str] = Field(default=None, max_length=1000)
    circuit: Optional[CircuitDefinition] = None
    is_favorite: Optional[bool] = None


def _serialize_circuit_row(row: dict) -> dict:
    return {
        "id": row["id"],
        "user_id": row["user_id"],
        "name": row["name"],
        "description": row["description"],
        "num_qubits": row["num_qubits"],
        "num_clbits": row["num_clbits"],
        "circuit": parse_json_col(row["circuit_json"], {}),
        "qiskit_code": row["qiskit_code"],
        "is_favorite": bool(row["is_favorite"]),
        "created_at": row["created_at"],
        "updated_at": row["updated_at"],
    }


@router.get("")
def list_circuits(user: dict = Depends(get_current_user)):
    with db_session() as conn:
        rows = conn.execute(
            "SELECT * FROM circuits WHERE user_id = ? ORDER BY is_favorite DESC, updated_at DESC",
            (user["id"],),
        ).fetchall()
    return {"circuits": [_serialize_circuit_row(dict(r)) for r in rows]}


@router.post("", status_code=status.HTTP_201_CREATED)
def create_circuit(payload: SaveCircuitRequest, user: dict = Depends(get_current_user)):
    val = validate_circuit(payload.circuit)
    if not val.valid:
        raise HTTPException(status_code=422, detail=val.errors)

    cid = str(uuid.uuid4())
    now = utc_now_iso()
    circuit_dict = payload.circuit.model_dump()
    circuit_dict["name"] = payload.name.strip()
    circuit_dict["description"] = payload.description.strip()
    qiskit_code = generate_qiskit_python_code(payload.circuit)

    with db_session() as conn:
        conn.execute(
            """
            INSERT INTO circuits (
                id, user_id, name, description, num_qubits, num_clbits,
                circuit_json, qiskit_code, is_favorite, created_at, updated_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (
                cid,
                user["id"],
                payload.name.strip(),
                payload.description.strip(),
                payload.circuit.num_qubits,
                payload.circuit.num_clbits,
                json.dumps(circuit_dict),
                qiskit_code,
                1 if payload.is_favorite else 0,
                now,
                now,
            ),
        )
        created = row_to_dict(conn.execute("SELECT * FROM circuits WHERE id = ?", (cid,)).fetchone())

    return {"circuit": _serialize_circuit_row(created)}


@router.get("/{circuit_id}")
def get_circuit(circuit_id: str, user: dict = Depends(get_current_user)):
    with db_session() as conn:
        row = conn.execute(
            "SELECT * FROM circuits WHERE id = ? AND user_id = ?",
            (circuit_id, user["id"]),
        ).fetchone()
    if not row:
        raise HTTPException(status_code=404, detail="Circuit not found.")
    return {"circuit": _serialize_circuit_row(dict(row))}


@router.patch("/{circuit_id}")
def update_circuit(circuit_id: str, payload: UpdateCircuitRequest, user: dict = Depends(get_current_user)):
    with db_session() as conn:
        existing = row_to_dict(
            conn.execute("SELECT * FROM circuits WHERE id = ? AND user_id = ?", (circuit_id, user["id"])).fetchone()
        )
        if not existing:
            raise HTTPException(status_code=404, detail="Circuit not found.")

        updates = {"updated_at": utc_now_iso()}
        if payload.name is not None:
            updates["name"] = payload.name.strip()
        if payload.description is not None:
            updates["description"] = payload.description.strip()
        if payload.is_favorite is not None:
            updates["is_favorite"] = 1 if payload.is_favorite else 0
        if payload.circuit is not None:
            val = validate_circuit(payload.circuit)
            if not val.valid:
                raise HTTPException(status_code=422, detail=val.errors)
            updates["num_qubits"] = payload.circuit.num_qubits
            updates["num_clbits"] = payload.circuit.num_clbits
            updates["circuit_json"] = json.dumps(payload.circuit.model_dump())
            updates["qiskit_code"] = generate_qiskit_python_code(payload.circuit)

        set_clause = ", ".join(f"{k} = ?" for k in updates.keys())
        conn.execute(f"UPDATE circuits SET {set_clause} WHERE id = ? AND user_id = ?", list(updates.values()) + [circuit_id, user["id"]])
        updated = row_to_dict(conn.execute("SELECT * FROM circuits WHERE id = ?", (circuit_id,)).fetchone())

    return {"circuit": _serialize_circuit_row(updated)}


@router.delete("/{circuit_id}")
def delete_circuit(circuit_id: str, user: dict = Depends(get_current_user)):
    with db_session() as conn:
        cur = conn.execute("DELETE FROM circuits WHERE id = ? AND user_id = ?", (circuit_id, user["id"]))
        if cur.rowcount == 0:
            raise HTTPException(status_code=404, detail="Circuit not found.")
    return {"message": "Circuit deleted."}
