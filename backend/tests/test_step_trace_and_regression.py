from __future__ import annotations

import sqlite3
from pathlib import Path

from fastapi.testclient import TestClient

from app.core.config import BASE_DIR


def test_step_trace_single_qubit_and_bell_entanglement(client: TestClient):
    bell_circuit = {
        "num_qubits": 2,
        "num_clbits": 2,
        "operations": [
            {"id": "h0", "gate": "H", "column": 0, "targets": [0], "controls": []},
            {"id": "cx01", "gate": "CX", "column": 1, "targets": [1], "controls": [0]},
        ],
    }
    res = client.post("/api/v1/quantum/step-trace", json=bell_circuit)
    assert res.status_code == 200
    body = res.json()
    assert body["valid"] is True
    assert len(body["steps"]) == 3  # Init |00>, Col 0 (H), Col 1 (CX)

    s0, s1, s2 = body["steps"]
    assert s0["column"] is None
    assert s0["theoretical_probabilities"]["00"] == 1.0
    assert s0["is_pure_state"] is True
    assert s0["has_entanglement"] is False

    # After H on q[0], q[0] is on +X equator (Qiskit MSB order -> |01> + |00>)
    assert s1["column"] == 0
    assert s1["is_pure_state"] is True
    assert s1["has_entanglement"] is False
    assert abs(s1["bloch_vectors"][0]["x"] - 1.0) < 1e-4

    # After CNOT, maximally entangled Bell state
    assert s2["column"] == 1
    assert s2["has_entanglement"] is True
    assert abs(s2["theoretical_probabilities"]["00"] - 0.5) < 1e-4
    assert abs(s2["theoretical_probabilities"]["11"] - 0.5) < 1e-4
    assert abs(s2["bloch_vectors"][0]["purity"] - 0.5) < 1e-4


def test_step_trace_mid_circuit_measurement_switches_to_mixed_regime(client: TestClient):
    teleport_style = {
        "num_qubits": 2,
        "num_clbits": 2,
        "operations": [
            {"id": "h0", "gate": "H", "column": 0, "targets": [0], "controls": []},
            {"id": "cx01", "gate": "CX", "column": 1, "targets": [1], "controls": [0]},
            {"id": "m0", "gate": "MEASURE", "column": 2, "targets": [0], "controls": [], "classical_bit": 0},
        ],
    }
    res = client.post("/api/v1/quantum/step-trace", json=teleport_style)
    assert res.status_code == 200
    body = res.json()
    assert body["valid"] is True
    assert len(body["steps"]) == 4

    last_step = body["steps"][-1]
    assert last_step["column"] == 2
    assert last_step["is_pure_state"] is False
    assert "measurement" in last_step["state_note"].lower() or "mixed" in last_step["state_note"].lower()


def test_simulate_beginner_explanation_and_health_metadata(client: TestClient):
    h_circuit = {
        "num_qubits": 1,
        "num_clbits": 1,
        "operations": [
            {"id": "h0", "gate": "H", "column": 0, "targets": [0], "controls": []},
        ],
    }
    sim = client.post("/api/v1/quantum/simulate", json={"circuit": h_circuit, "shots": 512, "seed": 7})
    assert sim.status_code == 200
    sim_body = sim.json()
    assert sim_body["valid"] is True
    assert "beginner_explanation" in sim_body
    assert len(sim_body["beginner_explanation"]) > 20

    health = client.get("/api/v1/health").json()
    assert health["status"] == "ok"
    assert health["embedding_model"] == "BAAI/bge-small-en-v1.5"
    assert "vector_store" in health
    assert health["rag_chunks_indexed"] >= 25
    assert "llm_provider" in health


def test_production_sqlite_user_data_preserved():
    prod_db = BASE_DIR / "data" / "qctutor.db"
    if not prod_db.exists():
        return
    conn = sqlite3.connect(str(prod_db))
    try:
        lessons_cnt = conn.execute("SELECT COUNT(*) FROM lessons").fetchone()[0]
        quiz_q_cnt = conn.execute("SELECT COUNT(*) FROM quiz_questions").fetchone()[0]
        challenges_cnt = conn.execute("SELECT COUNT(*) FROM challenges").fetchone()[0]
        profiles_cnt = conn.execute("SELECT COUNT(*) FROM profiles").fetchone()[0]
        assert lessons_cnt == 18
        assert quiz_q_cnt == 30
        assert challenges_cnt == 8
        assert profiles_cnt >= 1
    finally:
        conn.close()
