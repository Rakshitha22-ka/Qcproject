from __future__ import annotations

import json
import types as pytypes
from typing import Any, List

import pytest
from fastapi.testclient import TestClient

from app.core.config import settings
from app.services import tutor_service


@pytest.fixture(autouse=True)
def _reset_gemini_state():
    tutor_service.reset_gemini_caches()
    yield
    tutor_service.reset_gemini_caches()


def _parse_sse_frames(raw_text: str) -> List[dict[str, Any]]:
    frames = []
    for block in raw_text.strip().split("\n\n"):
        for line in block.splitlines():
            if line.startswith("data:"):
                frames.append(json.loads(line[5:].strip()))
    return frames


def test_default_provider_is_gemini_and_rejects_placeholders(client: TestClient, monkeypatch):
    # Without an external key in test env, default provider must be gemini and health must report retrieval_only cleanly
    assert settings.llm_provider == "gemini"
    h = client.get("/api/v1/health").json()
    assert h["llm_configured"] is False
    assert h["llm_provider"] == "retrieval_only"
    assert "GEMINI_API_KEY" in (h.get("llm_status_detail") or "")

    # Placeholder keys must never count as configured
    monkeypatch.setattr(settings, "gemini_api_key", "your_gemini_api_key_here")
    assert settings.is_gemini_configured is False


def test_gemini_streaming_rag_and_citations(client: TestClient, monkeypatch):
    captured_prompts: List[str] = []

    class FakeChunk:
        def __init__(self, text: str) -> None:
            self.text = text

    class FakeModels:
        def generate_content_stream(self, *, model: str, contents: str, config: Any):
            captured_prompts.append(contents)
            assert model == "gemini-3.6-flash"
            yield FakeChunk("A **qubit** ")
            yield FakeChunk("can exist in a superposition of $|0\\rangle$ and $|1\\rangle$ [1]. ")
            yield FakeChunk("Fake ref [99] is stripped cleanly [2].")

        def generate_content(self, *, model: str, contents: str, config: Any):
            return FakeChunk("Synthesized Gemini non-stream answer about superposition [1].")

    class FakeClient:
        models = FakeModels()

    monkeypatch.setattr(settings, "llm_provider", "gemini")
    monkeypatch.setattr(settings, "gemini_api_key", "AIzaSyFakeTestKeyNotReal12345")
    monkeypatch.setattr(settings, "gemini_model", "gemini-3.6-flash")
    monkeypatch.setattr(
        settings,
        "gemini_fallback_models_raw",
        "gemini-3.6-flash,gemini-3.5-flash-lite,gemini-3.1-flash-lite",
    )
    monkeypatch.setattr(tutor_service, "_create_gemini_client", lambda timeout_sec=None: FakeClient())

    with client.stream(
        "POST",
        "/api/v1/tutor/chat/stream",
        json={"message": "What is a qubit?", "mode": "simply"},
    ) as resp:
        assert resp.status_code == 200
        raw = "".join(resp.iter_text())

    events = _parse_sse_frames(raw)
    assert events[0]["type"] == "meta"
    assert events[0]["generation_mode"] == "gemini_rag"
    assert events[0]["llm_provider"] == "gemini:gemini-3.6-flash"
    assert len(events[0]["citations"]) >= 1

    deltas = [e["text"] for e in events if e["type"] == "delta"]
    assert len(deltas) >= 3

    done = events[-1]
    assert done["type"] == "done"
    assert "[1]" in done["content"]
    assert "[99]" not in done["content"]  # invalid citation stripped
    assert "Retrieved Educational Reference Context" in captured_prompts[0]


def test_gemini_model_fallback_and_rate_limit_retry(client: TestClient, monkeypatch):
    calls: List[tuple[str, int]] = []

    class FakeResp:
        def __init__(self, text: str) -> None:
            self.text = text

    class FakeModels:
        def __init__(self) -> None:
            self.attempts_on_second = 0

        def generate_content(self, *, model: str, contents: str, config: Any):
            if model == "gemini-3.6-flash":
                calls.append((model, 404))
                raise RuntimeError("404 NOT_FOUND: model not supported")
            self.attempts_on_second += 1
            if self.attempts_on_second == 1:
                calls.append((model, 429))
                raise RuntimeError("429 RESOURCE_EXHAUSTED: rate limit")
            calls.append((model, 200))
            return FakeResp("Recovered via fallback Flash model after retry [1].")

    fake_client = pytypes.SimpleNamespace(models=FakeModels())
    monkeypatch.setattr(settings, "llm_provider", "gemini")
    monkeypatch.setattr(settings, "gemini_api_key", "AIzaSyFakeTestKeyNotReal12345")
    monkeypatch.setattr(settings, "gemini_model", "gemini-3.6-flash")
    monkeypatch.setattr(
        settings,
        "gemini_fallback_models_raw",
        "gemini-3.6-flash,gemini-3.5-flash-lite,gemini-3.1-flash-lite",
    )
    monkeypatch.setattr(tutor_service, "_create_gemini_client", lambda timeout_sec=None: fake_client)
    monkeypatch.setattr(tutor_service.time, "sleep", lambda _s: None)

    resp = client.post(
        "/api/v1/tutor/chat",
        json={"message": "Explain Bell state entanglement", "mode": "simply"},
    )
    assert resp.status_code == 200
    body = resp.json()
    assert body["generation_mode"] == "gemini_rag"
    assert body["llm_provider"] == "gemini:gemini-3.5-flash-lite"
    assert ("gemini-3.6-flash", 404) in calls
    assert ("gemini-3.5-flash-lite", 429) in calls
    assert ("gemini-3.5-flash-lite", 200) in calls


def test_gemini_invalid_key_error_never_leaks_key(client: TestClient, monkeypatch):
    secret = "AIzaSySuperSecretKeyValue987654321"

    class BrokenModels:
        def generate_content_stream(self, **kwargs):
            raise RuntimeError(f"401 API_KEY_INVALID for key={secret}")

    fake_client = pytypes.SimpleNamespace(models=BrokenModels())
    monkeypatch.setattr(settings, "llm_provider", "gemini")
    monkeypatch.setattr(settings, "gemini_api_key", secret)
    monkeypatch.setattr(tutor_service, "_create_gemini_client", lambda timeout_sec=None: fake_client)

    with client.stream(
        "POST",
        "/api/v1/tutor/chat/stream",
        json={"message": "What is a Hadamard gate?", "mode": "simply"},
    ) as resp:
        assert resp.status_code == 200
        raw = "".join(resp.iter_text())

    assert secret not in raw
    events = _parse_sse_frames(raw)
    done = events[-1]
    assert done["generation_mode"] == "retrieval_only"
    assert "rejected" in (done.get("llm_error") or "").lower()
    assert len(done["citations"]) >= 1


def test_gemini_legacy_env_404_and_503_failover_and_health_probe(client: TestClient, monkeypatch):
    calls: List[tuple[str, str]] = []

    class FakeChunk:
        def __init__(self, text: str) -> None:
            self.text = text

    class FakeModels:
        def generate_content(self, *, model: str, contents: str, config: Any):
            calls.append(("generate_content", model))
            if model.startswith("gemini-2."):
                raise RuntimeError("404 NOT_FOUND: model no longer available to new users")
            if model == "gemini-3.5-flash-lite":
                raise RuntimeError("503 UNAVAILABLE: This model is currently experiencing high demand.")
            if model == "gemini-3.1-flash-lite":
                return FakeChunk("ok")
            raise RuntimeError(f"404 NOT_FOUND: unexpected model {model}")

        def generate_content_stream(self, *, model: str, contents: str, config: Any):
            calls.append(("generate_content_stream", model))
            if model != "gemini-3.1-flash-lite":
                raise RuntimeError(f"Expected preferred working model, got {model}")
            yield FakeChunk("A **qubit** can be in a superposition [1]. ")
            yield FakeChunk("When measured, it collapses to $|0\\rangle$ or $|1\\rangle$ [1].")

    fake_client = pytypes.SimpleNamespace(models=FakeModels())
    monkeypatch.setattr(settings, "llm_provider", "gemini")
    monkeypatch.setattr(settings, "gemini_api_key", "AIzaSyFakeTestKeyNotReal12345")
    monkeypatch.setattr(settings, "gemini_model", "gemini-2.5-flash")
    monkeypatch.setattr(
        settings,
        "gemini_fallback_models_raw",
        "gemini-2.5-flash,gemini-2.0-flash,gemini-2.5-flash-lite",
    )
    monkeypatch.setattr(tutor_service, "_create_gemini_client", lambda timeout_sec=None: fake_client)
    monkeypatch.setattr(tutor_service.time, "sleep", lambda _s: None)

    health = client.get("/api/v1/health").json()
    assert health["llm_configured"] is True
    assert health["llm_provider"] == "gemini"
    assert health["llm_model"] == "gemini-3.1-flash-lite"

    with client.stream(
        "POST",
        "/api/v1/tutor/chat/stream",
        json={"message": "What is a qubit?", "mode": "simply"},
    ) as resp:
        assert resp.status_code == 200
        raw = "".join(resp.iter_text())

    events = _parse_sse_frames(raw)
    assert events[-1]["generation_mode"] == "gemini_rag"
    assert events[-1]["llm_provider"] == "gemini:gemini-3.1-flash-lite"
    assert ("generate_content_stream", "gemini-3.1-flash-lite") in calls
    assert ("generate_content_stream", "gemini-2.5-flash") not in calls


def test_gemini_streaming_keeps_client_alive_until_exhausted(client: TestClient, monkeypatch):
    state = {"closed": False}

    class FakeChunk:
        def __init__(self, text: str) -> None:
            self.text = text

    class StatefulModels:
        def generate_content_stream(self, *, model: str, contents: str, config: Any):
            def _gen():
                yield FakeChunk("Chunk one explains a qubit [1]. ")
                if state["closed"]:
                    raise OSError("[WinError 10038] An operation was attempted on something that is not a socket")
                yield FakeChunk("Chunk two covers superposition [1]. ")
                if state["closed"]:
                    raise OSError("[WinError 10038] An operation was attempted on something that is not a socket")
                yield FakeChunk("Chunk three completes cleanly [1].")

            return _gen()

    class StatefulClient:
        def __init__(self) -> None:
            self.models = StatefulModels()

        def close(self) -> None:
            state["closed"] = True

        def __del__(self) -> None:
            self.close()

    monkeypatch.setattr(settings, "llm_provider", "gemini")
    monkeypatch.setattr(settings, "gemini_api_key", "AIzaSyFakeTestKeyNotReal12345")
    monkeypatch.setattr(settings, "gemini_model", "gemini-3.5-flash-lite")
    monkeypatch.setattr(settings, "gemini_fallback_models_raw", "gemini-3.5-flash-lite")
    monkeypatch.setattr(tutor_service, "_create_gemini_client", lambda timeout_sec=None: StatefulClient())

    with client.stream(
        "POST",
        "/api/v1/tutor/chat/stream",
        json={"message": "What is a qubit?", "mode": "simply"},
    ) as resp:
        assert resp.status_code == 200
        raw = "".join(resp.iter_text())

    events = _parse_sse_frames(raw)
    done = events[-1]
    assert done["generation_mode"] == "gemini_rag"
    assert "Chunk one explains a qubit" in done["content"]
    assert "Chunk two covers superposition" in done["content"]
    assert "Chunk three completes cleanly" in done["content"]
    assert state["closed"] is True
