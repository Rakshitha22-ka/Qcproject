from __future__ import annotations

import uuid

from fastapi.testclient import TestClient


def test_health_and_catalog(client: TestClient):
    h = client.get("/api/v1/health")
    assert h.status_code == 200
    body = h.json()
    assert body["status"] == "ok"
    assert "qiskit_version" in body
    assert body["rag_chunks_indexed"] > 0

    lessons = client.get("/api/v1/learning/lessons").json()["lessons"]
    assert len(lessons) == 18

    quizzes = client.get("/api/v1/quizzes").json()["quizzes"]
    assert len(quizzes) == 6

    challenges = client.get("/api/v1/challenges").json()["challenges"]
    assert len(challenges) == 8


def test_auth_circuits_quizzes_challenges_rag_and_personalization(client: TestClient):
    email = f"student_{uuid.uuid4().hex[:8]}@qctutor.edu"
    reg = client.post(
        "/api/v1/auth/register",
        json={
            "email": email,
            "password": "QuantumPassword123!",
            "full_name": "Ada Quantum",
            "skill_level": "beginner",
            "learning_goal": "Master Bell states and Grover",
        },
    )
    assert reg.status_code == 201
    token = reg.json()["access_token"]
    headers = {"Authorization": f"Bearer {token}"}

    # Unauthenticated access to private routes must fail
    assert client.get("/api/v1/circuits").status_code == 401
    assert client.get("/api/v1/progress/dashboard").status_code == 401

    # Fresh user dashboard starts at 0 activity (no fake progress!)
    dash0 = client.get("/api/v1/progress/dashboard", headers=headers).json()
    assert dash0["stats"]["completed_lessons"] == 0
    assert dash0["stats"]["total_simulations"] == 0
    assert dash0["stats"]["saved_circuits"] == 0

    # Save & load circuit
    bell_circuit = {
        "num_qubits": 2,
        "num_clbits": 2,
        "name": "My Bell Circuit",
        "operations": [
            {"id": "op1", "gate": "H", "column": 0, "targets": [0], "controls": []},
            {"id": "op2", "gate": "CX", "column": 1, "targets": [1], "controls": [0]},
        ],
    }
    saved = client.post(
        "/api/v1/circuits",
        json={"name": "Bell Lab", "description": "Entangled pair", "circuit": bell_circuit},
        headers=headers,
    )
    assert saved.status_code == 201
    cid = saved.json()["circuit"]["id"]

    listed = client.get("/api/v1/circuits", headers=headers).json()["circuits"]
    assert len(listed) == 1
    assert listed[0]["id"] == cid

    # Run saved simulation
    sim = client.post(
        "/api/v1/quantum/simulate",
        json={"circuit": bell_circuit, "shots": 1024, "seed": 42, "save_run": True, "circuit_id": cid},
        headers=headers,
    )
    assert sim.status_code == 200
    assert sim.json()["stats"]["has_entanglement"] is True

    # Complete a lesson
    comp = client.post(
        "/api/v1/learning/lessons/intro-to-quantum-computing/complete",
        json={"completed": True},
        headers=headers,
    )
    assert comp.status_code == 200
    assert comp.json()["completed"] is True

    # Submit a quiz intentionally with low score to verify recommendation engine reacts genuinely
    qs = client.get("/api/v1/quizzes/entanglement-protocols").json()["questions"]
    wrong_answers = [{"question_id": q["id"], "selected_option_index": 0} for q in qs]
    q_sub = client.post(
        "/api/v1/quizzes/entanglement-protocols/submit",
        json={"difficulty": "all", "answers": wrong_answers},
        headers=headers,
    )
    assert q_sub.status_code == 200
    assert "percentage" in q_sub.json()

    # Submit Challenge 1 using mathematically equivalent RY(pi) instead of X!
    equiv_x_circuit = {
        "num_qubits": 1,
        "num_clbits": 1,
        "operations": [
            {"id": "ry1", "gate": "RY", "column": 0, "targets": [0], "controls": [], "params": {"expression": "pi", "unit": "rad"}}
        ],
    }
    ch_res = client.post("/api/v1/challenges/flip-zero-to-one/submit", json=equiv_x_circuit, headers=headers)
    assert ch_res.status_code == 200
    assert ch_res.json()["passed"] is True
    assert ch_res.json()["fidelity"] >= 0.99

    # Submit Challenge 4 (Bell state)
    ch_bell = client.post("/api/v1/challenges/create-bell-state/submit", json=bell_circuit, headers=headers)
    assert ch_bell.status_code == 200
    assert ch_bell.json()["passed"] is True

    # Check RAG & Explain Circuit in transparent retrieval-only mode (no GEMINI_API_KEY in test env)
    rag_res = client.post("/api/v1/tutor/retrieve", json={"query": "How does a Bell state create entanglement?"})
    assert rag_res.status_code == 200
    assert len(rag_res.json()["results"]) >= 2

    chat_res = client.post(
        "/api/v1/tutor/chat",
        json={"message": "Explain quantum superposition", "mode": "beginner"},
        headers=headers,
    )
    assert chat_res.status_code == 200
    assert chat_res.json()["generation_mode"] in ("retrieval_only", "ollama_rag", "gemini_rag")
    assert len(chat_res.json()["citations"]) >= 1

    explain_res = client.post(
        "/api/v1/tutor/explain-circuit",
        json={"circuit": bell_circuit, "mode": "beginner"},
    )
    assert explain_res.status_code == 200
    assert explain_res.json()["telemetry_summary"]["has_entanglement"] is True

    # Verify updated dashboard reflects real activity
    dash1 = client.get("/api/v1/progress/dashboard", headers=headers).json()
    assert dash1["stats"]["completed_lessons"] == 1
    assert dash1["stats"]["completed_challenges"] == 2
    assert dash1["stats"]["saved_circuits"] == 1
    assert dash1["stats"]["total_simulations"] == 1
    assert len(dash1["recommendations"]) >= 1

    # Logout revokes token
    lo = client.post("/api/v1/auth/logout", headers=headers)
    assert lo.status_code == 200
    assert client.get("/api/v1/auth/me", headers=headers).status_code == 401
