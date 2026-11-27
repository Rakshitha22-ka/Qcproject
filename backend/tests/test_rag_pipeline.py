from __future__ import annotations

from pathlib import Path
from typing import List, Tuple

import httpx
import pytest
from fastapi.testclient import TestClient

from app.core.config import BASE_DIR, settings
from app.rag.ingestion import chunk_document, discover_and_ingest, load_document
from app.rag.retriever import rag_index


def test_multiformat_ingestion_dedup_and_math_preservation(tmp_path: Path):
    kb = tmp_path / "kb"
    kb.mkdir()

    # Markdown with math block and code block that must not be split mid-block
    md_text = (
        "# Sample Quantum Notes\n\n"
        "<!-- topic: basics | url: /learning/sample -->\n\n"
        "## Superposition Math\n\n"
        "A qubit state in computational basis:\n\n"
        "$$\n|\\psi\\rangle = \\alpha|0\\rangle + \\beta|1\\rangle\n$$\n\n"
        "```python\nqc.h(0)\nqc.measure_all()\n```\n"
    )
    (kb / "notes.md").write_text(md_text, encoding="utf-8")

    # Plain text file
    (kb / "gates.txt").write_text(
        "# Gate Reference\n\n## Pauli-X\n\nThe X gate flips |0> to |1> and |1> to |0>.",
        encoding="utf-8",
    )

    # Duplicate content in HTML should deduplicate identical chunks if hash matches,
    # while distinct HTML content extracts cleanly without <script>/<style> noise.
    html_text = (
        "<html><head><title>Entanglement Intro</title><style>.x{color:red}</style></head>"
        "<body><script>alert(1)</script><h2>Bell Pair</h2>"
        "<p>CNOT turns a superposition control qubit into an entangled Bell state.</p></body></html>"
    )
    (kb / "bell.html").write_text(html_text, encoding="utf-8")

    docs = discover_and_ingest(kb)
    assert len(docs) == 3

    md_doc = load_document(kb / "notes.md", root_dir=tmp_path)
    assert md_doc is not None
    assert md_doc.topic == "basics"
    md_chunks = chunk_document(md_doc)
    assert len(md_chunks) >= 1
    assert "$$" in md_chunks[0].content
    assert "```python" in md_chunks[0].content

    html_doc = load_document(kb / "bell.html", root_dir=tmp_path)
    assert html_doc is not None
    assert "alert(1)" not in str(html_doc.pages[0]["text"])
    assert "Bell Pair" in str(html_doc.pages[0]["text"])

    # Exact duplicate file gets deduplicated chunk hashes
    (kb / "notes_copy.md").write_text(md_text, encoding="utf-8")
    docs_with_dup = discover_and_ingest(kb)
    dup_entry = [d for d in docs_with_dup if d["document"].slug == "notes_copy"][0]
    assert dup_entry["chunks"] == []


def test_rag_benchmark_recall_and_mrr(client: TestClient):
    # Ensure index is built and loaded in FAISS
    summary = rag_index.index_knowledge_base(force=False)
    assert summary["documents"] >= 12
    assert summary["chunks"] >= 25
    assert summary["embedding_dim"] == 384

    # 12 domain queries paired 1-to-1 with the 12 knowledge_base markdown sources
    benchmark: List[Tuple[str, str]] = [
        ("What is a qubit compared to a classical bit?", "01_foundations_and_qubits"),
        ("How do Dirac ket notation and probability amplitudes represent a qubit?", "02_dirac_notation_and_amplitudes"),
        ("How do superposition and Born rule measurement collapse work?", "03_superposition_and_measurement"),
        ("How do Bloch sphere angles theta, phi, and reduced state purity represent qubits?", "04_bloch_sphere_and_reduced_states"),
        ("What is the difference between Hadamard H, Pauli X, and Pauli Z rotation gates?", "05_single_qubit_gates_and_rotations"),
        ("How do CNOT, CZ, SWAP, and Toffoli multi-qubit gates act on circuits?", "06_multi_qubit_gates_and_circuits"),
        ("How do Bell states and GHZ states create quantum entanglement and correlations?", "07_entanglement_bell_and_ghz_states"),
        ("How does quantum teleportation protocol transfer an unknown qubit using no-cloning theorem?", "08_quantum_teleportation"),
        ("How does Deutsch-Jozsa algorithm use quantum interference and phase kickback oracles?", "09_quantum_interference_and_oracles"),
        ("How do Grover search amplitude amplification and Quantum Fourier Transform QFT work?", "10_grover_and_qft_algorithms"),
        ("How does Qiskit reverse bitstring ordering and run Aer simulator shots?", "11_qiskit_programming_guide"),
        ("What are quantum hardware platforms, NISQ noise, decoherence, and cryptography applications?", "12_quantum_applications_and_hardware"),
    ]

    hits_at_1 = 0
    hits_at_3 = 0
    hits_at_5 = 0
    reciprocal_ranks: List[float] = []

    for query, expected_slug in benchmark:
        results = rag_index.retrieve(query, top_k=5)
        assert len(results) >= 1, f"No results retrieved for: {query}"
        slugs = [r.source_slug for r in results]
        if slugs[0] == expected_slug:
            hits_at_1 += 1
        if expected_slug in slugs[:3]:
            hits_at_3 += 1
        if expected_slug in slugs[:5]:
            hits_at_5 += 1
        rr = 1.0 / (slugs.index(expected_slug) + 1) if expected_slug in slugs else 0.0
        reciprocal_ranks.append(rr)

    n = len(benchmark)
    recall_at_3 = hits_at_3 / n
    recall_at_5 = hits_at_5 / n
    mrr = sum(reciprocal_ranks) / n

    assert recall_at_3 >= 0.85, f"Recall@3 too low: {recall_at_3}"
    assert recall_at_5 >= 0.90, f"Recall@5 too low: {recall_at_5}"
    assert mrr >= 0.80, f"MRR too low: {mrr}"


def test_out_of_domain_rejection_and_api_behavior(client: TestClient):
    for bad_q in [
        "What is photosynthesis in green plants?",
        "Give me a recipe for baking chocolate chip cookies",
    ]:
        chunks = rag_index.retrieve(bad_q, top_k=5)
        assert chunks == [], f"Unexpected retrieval for out-of-domain query: {bad_q} -> {chunks}"

        res = client.post("/api/v1/tutor/chat", json={"message": bad_q, "mode": "simply"})
        assert res.status_code == 200
        body = res.json()
        assert body["generation_mode"] == "out_of_scope"
        assert body["citations"] == []
        assert "knowledge base" in body["content"].lower()


def _ollama_is_reachable() -> bool:
    try:
        r = httpx.get(f"{settings.ollama_base_url}/api/tags", timeout=2.5)
        return r.status_code == 200
    except Exception:
        return False


def test_tutor_distinct_answers_and_live_llm_modes(client: TestClient):
    r1 = client.post(
        "/api/v1/tutor/chat",
        json={"message": "What is a qubit and superposition?", "mode": "simply"},
    )
    r2 = client.post(
        "/api/v1/tutor/chat",
        json={"message": "How does Grover search oracle and diffusion work?", "mode": "step_by_step"},
    )
    assert r1.status_code == 200 and r2.status_code == 200
    b1, b2 = r1.json(), r2.json()

    # Answers to unrelated quantum topics must be genuinely distinct
    assert b1["content"] != b2["content"]
    assert len(b1["citations"]) >= 1
    assert len(b2["citations"]) >= 1

    # Mode-aware check matching Gemini default (retrieval_only when no API key is present in test env)
    if settings.llm_provider in ("gemini", "auto") and settings.is_gemini_configured:
        assert b1["generation_mode"] == "gemini_rag"
        assert b2["generation_mode"] == "gemini_rag"
    elif _ollama_is_reachable() and settings.llm_provider in ("auto", "ollama"):
        assert b1["generation_mode"] == "ollama_rag"
        assert b2["generation_mode"] == "ollama_rag"
    else:
        assert b1["generation_mode"] == "retrieval_only"
        assert b2["generation_mode"] == "retrieval_only"
