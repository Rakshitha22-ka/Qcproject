from __future__ import annotations

import json
import uuid
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException

from app.core.security import get_current_user_optional, simulation_rate_limiter
from app.db.database import db_session, utc_now_iso
from app.quantum.codegen import generate_openqasm_code, generate_qiskit_python_code
from app.quantum.examples import EXAMPLE_CIRCUITS
from app.quantum.simulator import compute_step_trace, simulate_circuit
from app.quantum.validator import validate_circuit
from app.schemas.quantum import (
    CircuitDefinition,
    SimulationRequest,
    SimulationResponse,
    StepTraceResponse,
    ValidationResponse,
)
from app.services.personalization import recalculate_user_mastery_and_recommendations

router = APIRouter(prefix="/quantum", tags=["Quantum Engine"])


@router.post("/validate", response_model=ValidationResponse)
def validate_endpoint(circuit: CircuitDefinition):
    return validate_circuit(circuit)


@router.post("/simulate", response_model=SimulationResponse, dependencies=[Depends(simulation_rate_limiter)])
def simulate_endpoint(
    payload: SimulationRequest,
    user: Optional[dict] = Depends(get_current_user_optional),
):
    result = simulate_circuit(payload)
    if not result.valid:
        return result

    if user and payload.save_run:
        with db_session() as conn:
            conn.execute(
                """
                INSERT INTO simulation_runs (
                    id, user_id, circuit_id, num_qubits, shots, circuit_depth,
                    gate_count, execution_time_ms, circuit_json, results_summary_json, created_at
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                """,
                (
                    str(uuid.uuid4()),
                    user["id"],
                    payload.circuit_id,
                    payload.circuit.num_qubits,
                    payload.shots,
                    result.stats.depth if result.stats else 0,
                    result.stats.total_gates if result.stats else 0,
                    result.stats.execution_time_ms if result.stats else 0.0,
                    json.dumps(payload.circuit.model_dump()),
                    json.dumps(
                        {
                            "counts": result.counts,
                            "theoretical_probabilities": result.theoretical_probabilities,
                            "has_entanglement": result.stats.has_entanglement if result.stats else False,
                        }
                    ),
                    utc_now_iso(),
                ),
            )
        recalculate_user_mastery_and_recommendations(user["id"])

    return result


@router.post("/statevector", dependencies=[Depends(simulation_rate_limiter)])
def statevector_endpoint(circuit: CircuitDefinition):
    res = simulate_circuit(
        SimulationRequest(circuit=circuit, shots=64, include_statevector=True, include_bloch=False, include_qsphere=False)
    )
    if not res.valid:
        raise HTTPException(status_code=422, detail=res.errors)
    return {
        "valid": True,
        "statevector": res.statevector,
        "statevector_note": res.statevector_note,
        "theoretical_probabilities": res.theoretical_probabilities,
    }


@router.post("/bloch", dependencies=[Depends(simulation_rate_limiter)])
def bloch_endpoint(circuit: CircuitDefinition):
    res = simulate_circuit(
        SimulationRequest(circuit=circuit, shots=64, include_statevector=False, include_bloch=True, include_qsphere=False)
    )
    if not res.valid:
        raise HTTPException(status_code=422, detail=res.errors)
    return {
        "valid": True,
        "bloch_vectors": res.bloch_vectors,
        "has_entanglement": res.stats.has_entanglement if res.stats else False,
    }


@router.post("/stats")
def stats_endpoint(circuit: CircuitDefinition):
    res = simulate_circuit(
        SimulationRequest(circuit=circuit, shots=1024, include_statevector=False, include_bloch=True, include_qsphere=False)
    )
    if not res.valid:
        raise HTTPException(status_code=422, detail=res.errors)
    return {"valid": True, "stats": res.stats}


@router.post("/codegen")
def codegen_endpoint(circuit: CircuitDefinition):
    val = validate_circuit(circuit)
    if not val.valid:
        raise HTTPException(status_code=422, detail=val.errors)
    return {
        "valid": True,
        "qiskit_code": generate_qiskit_python_code(circuit),
        "openqasm_code": generate_openqasm_code(circuit),
    }


@router.post("/step-trace", response_model=StepTraceResponse, dependencies=[Depends(simulation_rate_limiter)])
def step_trace_endpoint(circuit: CircuitDefinition):
    return compute_step_trace(circuit)


@router.get("/examples")
def list_examples():
    return {"examples": EXAMPLE_CIRCUITS}
