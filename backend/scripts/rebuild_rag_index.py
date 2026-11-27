from __future__ import annotations

import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from app.db.database import init_db
from app.rag.retriever import rag_index


def main() -> None:
    init_db()
    summary = rag_index.index_knowledge_base(force=True)
    print("QCTutor FAISS RAG Index Summary:")
    print(f"  Documents indexed : {summary.get('documents')}")
    print(f"  Chunks stored     : {summary.get('chunks')}")
    print(f"  Embedding model   : {summary.get('embedding_model')}")
    print(f"  Vector dimensions : {summary.get('embedding_dim')}")
    print(f"  Rebuilt           : {summary.get('rebuilt')}")


if __name__ == "__main__":
    main()
