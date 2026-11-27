from __future__ import annotations

import json
import re
from typing import Any, Dict, List, Optional, Tuple

from app.core.config import settings
from app.quantum.simulator import simulate_circuit
from app.quantum.validator import validate_circuit
from app.rag.retriever import RetrievedChunk, rag_index
from app.schemas.quantum import CircuitDefinition, SimulationRequest, SimulationResponse

MODE_INSTRUCTIONS: Dict[str, str] = {
    "beginner": "Explain intuitively using plain analogies, minimal jargon, and clear conceptual steps.",
    "intermediate": "Balance conceptual intuition with Dirac notation, gate operations, and Qiskit circuit behavior.",
    "advanced": "Provide rigorous technical quantum information depth, including operator algebra, subspaces, and algorithmic complexity.",
    "mathematical": "Emphasize exact matrix representations, Dirac ket transformations, unitary proofs, and reduced density matrix math.",
    "examples": "Teach through concrete step-by-step worked qubit examples (such as |0⟩, |+⟩, or Bell pairs) and runnable circuit structures.",
}


def _extract_validated_circuit(text: str) -> Optional[Dict[str, Any]]:
    """Extract and validate an optional QCTutor circuit JSON block from LLM output."""
    match = re.search(r"```json\s*(\{[\s\S]*?\})\s*```", text)
    if not match:
        return None
    try:
        parsed = json.loads(match.group(1))
        circuit = CircuitDefinition(**parsed)
        val = validate_circuit(circuit)
        if val.valid:
            return circuit.model_dump()
    except Exception:
        return None
    return None


def _format_citations(chunks: List[RetrievedChunk]) -> List[Dict[str, Any]]:
    return [
        {
            "chunk_id": c.chunk_id,
            "source_slug": c.source_slug,
            "source_title": c.source_title,
            "source_path": c.source_path,
            "heading": c.heading,
            "similarity": c.similarity,
            "excerpt": c.content[:240] + ("..." if len(c.content) > 240 else ""),
        }
        for c in chunks
    ]


def _build_retrieval_only_answer(
    question: str,
    mode: str,
    chunks: List[RetrievedChunk],
) -> str:
    """Honest, transparent retrieval-only response when GEMINI_API_KEY is not configured."""
    lines = [
        "**Retrieval-Only Mode (`GEMINI_API_KEY` not configured)**",
        "",
        "Full conversational LLM synthesis requires setting `GEMINI_API_KEY` in `backend/.env`. "
        "Below are the most relevant verified excerpts retrieved from the QCTutor Quantum Knowledge Base via cosine vector similarity search:",
        "",
    ]
    if not chunks:
        lines.append("No matching knowledge base excerpts were indexed yet.")
    else:
        for idx, c in enumerate(chunks, start=1):
            lines.append(f"### {idx}. {c.heading} — *{c.source_title}* (similarity: `{c.similarity:.2f}`)")
            lines.append("")
            lines.append(c.content)
            lines.append("")
    lines.append("---")
    lines.append(
        f"*Requested explanation style: `{mode}` | Question: \"{question}\". Add `GEMINI_API_KEY` to `backend/.env` and restart the FastAPI backend to enable full Gemini-powered RAG synthesis.*"
    )
    return "\n".join(lines)


def _call_gemini(prompt: str) -> Optional[str]:
    if not settings.is_llm_configured:
        return None
    try:
        from google import genai

        client = genai.Client(api_key=settings.gemini_api_key)
        response = client.models.generate_content(
            model=settings.gemini_model,
            contents=prompt,
        )
        text = getattr(response, "text", None)
        return text.strip() if text else None
    except Exception:
        return None


def generate_tutor_reply(
    question: str,
    mode: str = "beginner",
    history: Optional[List[Dict[str, str]]] = None,
) -> Dict[str, Any]:
    """Run genuine RAG retrieval + Gemini generation (or transparent retrieval-only fallback)."""
    mode_key = mode if mode in MODE_INSTRUCTIONS else "beginner"
    chunks = rag_index.retrieve(question, top_k=4)
    citations = _format_citations(chunks)

    context_block = "\n\n".join(
        f"[Source: {c.source_title} | Section: {c.heading} | Path: {c.source_path}]\n{c.content}"
        for c in chunks
    )

    history_block = ""
    if history:
        recent = history[-6:]
        history_block = "\n".join(f"{m['role'].upper()}: {m['content'][:500]}" for m in recent)

    prompt = f"""You are QCTutor, an accurate and encouraging Quantum Computing Educational AI Tutor.
Style directive ({mode_key}): {MODE_INSTRUCTIONS[mode_key]}

Use ONLY scientifically accurate quantum computing facts grounded in the retrieved reference context below whenever applicable.
Cite source section names naturally in your answer. Use clean Markdown and KaTeX ($...$ or $$...$$) for mathematical notation.
If providing an example circuit that students can open in Quantum Circuit Studio, optionally include at most ONE valid JSON block with keys:
{{"num_qubits": int, "num_clbits": int, "name": str, "operations": [{{"id": str, "gate": "H|X|Y|Z|S|SDG|T|TDG|SX|RX|RY|RZ|P|CX|CY|CZ|SWAP|CH|CCX|MEASURE|BARRIER|RESET", "column": int, "targets": [int], "controls": [int]}}]}}
Never invent fake simulation counts.

Retrieved Knowledge Base Context:
{context_block}

Recent Conversation:
{history_block}

Student Question:
{question}
"""

    llm_text = _call_gemini(prompt)
    if llm_text:
        suggested_circuit = _extract_validated_circuit(llm_text)
        return {
            "content": llm_text,
            "citations": citations,
            "suggested_circuit": suggested_circuit,
            "generation_mode": "gemini_rag",
        }

    # Honest retrieval-only mode (if key absent or LLM API failed/offline)
    fallback_note = ""
    if settings.is_llm_configured:
        fallback_note = (
            "**Note:** `GEMINI_API_KEY` is configured, but the Gemini API request could not be completed right now. "
            "Falling back transparently to Retrieval-Only Mode.\n\n"
        )
    content = fallback_note + _build_retrieval_only_answer(question, mode_key, chunks)
    return {
        "content": content,
        "citations": citations,
        "suggested_circuit": None,
        "generation_mode": "retrieval_only",
    }


def explain_circuit_with_rag(
    circuit: CircuitDefinition,
    simulation: Optional[SimulationResponse] = None,
    mode: str = "beginner",
) -> Dict[str, Any]:
    """Explain an actual quantum circuit grounded in real Qiskit simulation results."""
    sim = simulation or simulate_circuit(SimulationRequest(circuit=circuit, shots=1024, seed=42))
    if not sim.valid:
        return {
            "content": "Cannot explain an invalid circuit:\n- " + "\n- ".join(sim.errors),
            "citations": [],
            "generation_mode": "validation_error",
            "simulation": sim.model_dump(),
        }

    gate_names = sorted({op.gate.value for op in circuit.operations})
    query = " ".join(gate_names) + " quantum circuit entanglement statevector measurement"
    chunks = rag_index.retrieve(query, top_k=4)
    citations = _format_citations(chunks)

    entangled_qubits = [b.qubit for b in sim.bloch_vectors if b.is_entangled]
    top_probs = sorted(sim.theoretical_probabilities.items(), key=lambda kv: -kv[1])[:6]
    probs_str = ", ".join(f"|{k}⟩: {v * 100:.1f}%" for k, v in top_probs if v > 1e-6)
    bloch_summary = "\n".join(
        f"- q{b.qubit}: Bloch=({b.x:.3f}, {b.y:.3f}, {b.z:.3f}), purity={b.purity:.3f}, entangled={b.is_entangled} ({b.state_label})"
        for b in sim.bloch_vectors
    )

    telemetry = (
        f"Qubits: {circuit.num_qubits}, Depth: {sim.stats.depth if sim.stats else 0}, "
        f"Gates: {sim.stats.gate_counts if sim.stats else {}}\n"
        f"True Entanglement Detected (via reduced density matrix purity < 0.995): "
        f"{'Yes on qubits ' + str(entangled_qubits) if entangled_qubits else 'No (separable product state)'}\n"
        f"Theoretical Outcome Probabilities: {probs_str}\n"
        f"Bloch Reduced States:\n{bloch_summary}\n"
        f"Qiskit Code:\n```python\n{sim.qiskit_code}\n```"
    )

    mode_key = mode if mode in MODE_INSTRUCTIONS else "beginner"
    context_block = "\n\n".join(f"[{c.source_title} - {c.heading}]\n{c.content}" for c in chunks)

    prompt = f"""You are QCTutor explaining a user's quantum circuit grounded strictly in REAL Qiskit simulation data.
Style ({mode_key}): {MODE_INSTRUCTIONS[mode_key]}

Explain:
1. Step-by-step gate behavior on the qubits.
2. How the statevector / Bloch vectors evolve.
3. Why the observed theoretical probabilities occur.
4. Entanglement analysis (IMPORTANT: ONLY claim entanglement if 'True Entanglement Detected' is Yes; never claim entanglement solely because a CNOT gate exists!).
5. Quantum computing concepts demonstrated.

Real Qiskit Telemetry:
{telemetry}

Retrieved Knowledge Base Context:
{context_block}
"""

    llm_text = _call_gemini(prompt)
    if llm_text:
        return {
            "content": llm_text,
            "citations": citations,
            "generation_mode": "gemini_rag",
            "telemetry_summary": {
                "has_entanglement": bool(entangled_qubits),
                "entangled_qubits": entangled_qubits,
                "top_probabilities": dict(top_probs),
            },
        }

    # Structured Retrieval-Grounded Analysis (explicitly labeled when Gemini key is absent)
    entanglement_msg = (
        f"**Yes** — reduced density matrix partial trace reveals purity $< 1$ on qubit(s) `{entangled_qubits}`, confirming genuine quantum entanglement."
        if entangled_qubits
        else "**No** — every single-qubit reduced density matrix has purity $\\approx 1.0$, confirming the output is a separable product state (even if multi-qubit gates appear)."
    )

    retrieval_excerpts = "\n\n".join(
        f"- **{c.heading}** (*{c.source_title}*, similarity `{c.similarity:.2f}`): {c.content[:280]}..."
        for c in chunks
    )

    content = "\n".join(
        [
            "**Qiskit Telemetry + Retrieval-Grounded Analysis (`GEMINI_API_KEY` not configured for narrative synthesis)**",
            "",
            f"- **Circuit Size:** {circuit.num_qubits} qubit(s), depth `{sim.stats.depth if sim.stats else 0}`, gate counts `{sim.stats.gate_counts if sim.stats else {}}`",
            f"- **Theoretical State Outcomes:** {probs_str or 'N/A'}",
            f"- **Entanglement Check (Partial Trace):** {entanglement_msg}",
            "",
            "**Reduced Qubit Bloch States:**",
            bloch_summary,
            "",
            "**Relevant Knowledge Base References:**",
            retrieval_excerpts,
            "",
            "*Add `GEMINI_API_KEY` in `backend/.env` to enable full conversational Gemini explanations on top of this telemetry.*",
        ]
    )

    return {
        "content": content,
        "citations": citations,
        "generation_mode": "retrieval_only",
        "telemetry_summary": {
            "has_entanglement": bool(entangled_qubits),
            "entangled_qubits": entangled_qubits,
            "top_probabilities": dict(top_probs),
        },
    }
