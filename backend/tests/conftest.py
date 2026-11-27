from __future__ import annotations

import os
import sys
import tempfile
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

import pytest
from fastapi.testclient import TestClient

# Point tests to an isolated temporary SQLite DB and FAISS index before importing app modules
_tmp_dir = tempfile.mkdtemp(prefix="qctutor_test_")
os.environ["LOCAL_DB_PATH"] = str(Path(_tmp_dir) / "test_qctutor.db")
os.environ["FAISS_INDEX_PATH"] = str(Path(_tmp_dir) / "test_qctutor.faiss")
os.environ["GEMINI_API_KEY"] = ""
os.environ.setdefault("OMP_NUM_THREADS", "4")
os.environ.setdefault("KMP_DUPLICATE_LIB_OK", "TRUE")

from app.db.database import init_db
from app.db.seed_data import seed_all
from app.main import app


@pytest.fixture(scope="session")
def client() -> TestClient:
    init_db()
    seed_all()
    with TestClient(app) as tc:
        yield tc
