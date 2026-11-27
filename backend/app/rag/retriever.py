from __future__ import annotations

import json
import re
import uuid
from dataclasses import dataclass
from pathlib import Path
from typing import Any, Dict, List, Optional

import numpy as np
from sklearn.decomposition import TruncatedSVD
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics.pairwise import cosine_similarity

from app.core.config import BASE_DIR
from app.db.database import db_session, parse_json_col, utc_now_iso

KNOWLEDGE_BASE_DIR = BASE_DIR.parent / "knowledge_base"


@dataclass
class RetrievedChunk:
    chunk_id: str
    source_slug: str
    source_title: str
    source_path: str
    attribution: str
    heading: str
    content: str
    similarity: float


def _split_markdown_into_chunks(text: str, max_chars: int = 900) -> List[Dict[str, str]]:
    """Split markdown into clean, heading-aware educational chunks."""
    lines = text.splitlines()
    doc_title = ""
    current_heading = "Overview"
    buffer: List[str] = []
    sections: List[Dict[str, str]] = []

    for line in lines:
        if line.startswith("# ") and not doc_title:
            doc_title = line[2:].strip()
            current_heading = doc_title
            continue
        if line.startswith("## "):
            body = "\n".join(buffer).strip()
            if body:
                sections.append({"heading": current_heading, "content": body})
            current_heading = line[3:].strip()
            buffer = []
        else:
            buffer.append(line)

    body = "\n".join(buffer).strip()
    if body:
        sections.append({"heading": current_heading, "content": body})

    # Further split oversized sections cleanly at paragraph boundaries
    final_chunks: List[Dict[str, str]] = []
    for sec in sections:
        text_sec = sec["content"]
        if len(text_sec) <= max_chars:
            final_chunks.append(sec)
        else:
            paragraphs = [p.strip() for p in re.split(r"\n\s*\n", text_sec) if p.strip()]
            current = ""
            for p in paragraphs:
                if current and len(current) + len(p) + 2 > max_chars:
                    final_chunks.append({"heading": sec["heading"], "content": current})
                    current = p
                else:
                    current = f"{current}\n\n{p}".strip() if current else p
            if current:
                final_chunks.append({"heading": sec["heading"], "content": current})

    return final_chunks


class QuantumRAGIndex:
    """In-memory + SQLite-persisted TF-IDF & SVD dense vector retrieval engine."""

    def __init__(self) -> None:
        self._vectorizer: Optional[TfidfVectorizer] = None
        self._svd: Optional[TruncatedSVD] = None
        self._tfidf_matrix: Any = None
        self._dense_matrix: Optional[np.ndarray] = None
        self._chunks: List[Dict[str, Any]] = []

    def index_knowledge_base(self, kb_dir: Optional[Path] = None, force: bool = False) -> int:
        target_dir = kb_dir or KNOWLEDGE_BASE_DIR
        if not target_dir.exists():
            return 0

        with db_session() as conn:
            existing_count = conn.execute("SELECT COUNT(*) FROM tutor_chunks").fetchone()[0]
            if existing_count > 0 and not force:
                self.load_from_db()
                return existing_count

            md_files = sorted(target_dir.glob("*.md"))
            if not md_files:
                return 0

            conn.execute("DELETE FROM tutor_chunks")
            conn.execute("DELETE FROM tutor_sources")

            now = utc_now_iso()
            raw_chunks: List[Dict[str, Any]] = []
            for path in md_files:
                text = path.read_text(encoding="utf-8")
                title_match = re.search(r"^#\s+(.+)$", text, flags=re.MULTILINE)
                title = title_match.group(1).strip() if title_match else path.stem.replace("_", " ").title()
                source_id = str(uuid.uuid4())
                slug = path.stem
                rel_path = f"knowledge_base/{path.name}"

                conn.execute(
                    """
                    INSERT INTO tutor_sources (id, slug, title, source_path, attribution, created_at)
                    VALUES (?, ?, ?, ?, ?, ?)
                    """,
                    (source_id, slug, title, rel_path, "QCTutor Educational Knowledge Base (Original Technical Reference)", now),
                )

                chunks = _split_markdown_into_chunks(text)
                for idx, ch in enumerate(chunks):
                    chunk_id = str(uuid.uuid4())
                    raw_chunks.append(
                        {
                            "chunk_id": chunk_id,
                            "source_id": source_id,
                            "source_slug": slug,
                            "source_title": title,
                            "source_path": rel_path,
                            "attribution": "QCTutor Educational Knowledge Base",
                            "chunk_index": idx,
                            "heading": ch["heading"],
                            "content": ch["content"],
                        }
                    )

            corpus = [f"{c['source_title']} {c['heading']} {c['content']}" for c in raw_chunks]
            vectorizer = TfidfVectorizer(stop_words="english", ngram_range=(1, 2), sublinear_tf=True)
            tfidf_mat = vectorizer.fit_transform(corpus)

            n_components = min(32, max(2, tfidf_mat.shape[0] - 1), tfidf_mat.shape[1] - 1)
            if n_components >= 2 and tfidf_mat.shape[0] >= 3:
                svd = TruncatedSVD(n_components=n_components, random_state=42)
                dense = svd.fit_transform(tfidf_mat)
            else:
                svd = None
                dense = tfidf_mat.toarray()

            for i, ch in enumerate(raw_chunks):
                vec_list = [round(float(v), 6) for v in dense[i]]
                conn.execute(
                    """
                    INSERT INTO tutor_chunks (id, source_id, chunk_index, heading, content, embedding_json, created_at)
                    VALUES (?, ?, ?, ?, ?, ?, ?)
                    """,
                    (
                        ch["chunk_id"],
                        ch["source_id"],
                        ch["chunk_index"],
                        ch["heading"],
                        ch["content"],
                        json.dumps(vec_list),
                        now,
                    ),
                )

            self._vectorizer = vectorizer
            self._svd = svd
            self._tfidf_matrix = tfidf_mat
            self._dense_matrix = np.asarray(dense, dtype=float)
            self._chunks = raw_chunks
            return len(raw_chunks)

    def load_from_db(self) -> int:
        with db_session() as conn:
            rows = conn.execute(
                """
                SELECT tc.id AS chunk_id, tc.source_id, tc.chunk_index, tc.heading, tc.content, tc.embedding_json,
                       ts.slug AS source_slug, ts.title AS source_title, ts.source_path, ts.attribution
                FROM tutor_chunks tc
                JOIN tutor_sources ts ON tc.source_id = ts.id
                ORDER BY ts.slug, tc.chunk_index
                """
            ).fetchall()

        if not rows:
            return 0

        chunks = [dict(r) for r in rows]
        corpus = [f"{c['source_title']} {c['heading']} {c['content']}" for c in chunks]
        vectorizer = TfidfVectorizer(stop_words="english", ngram_range=(1, 2), sublinear_tf=True)
        tfidf_mat = vectorizer.fit_transform(corpus)

        n_components = min(32, max(2, tfidf_mat.shape[0] - 1), tfidf_mat.shape[1] - 1)
        if n_components >= 2 and tfidf_mat.shape[0] >= 3:
            svd = TruncatedSVD(n_components=n_components, random_state=42)
            dense = svd.fit_transform(tfidf_mat)
        else:
            svd = None
            dense = tfidf_mat.toarray()

        stored_embeddings = [parse_json_col(c.get("embedding_json"), None) for c in chunks]
        if all(isinstance(e, list) and len(e) == dense.shape[1] for e in stored_embeddings):
            dense_matrix = np.asarray(stored_embeddings, dtype=float)
        else:
            dense_matrix = np.asarray(dense, dtype=float)

        self._vectorizer = vectorizer
        self._svd = svd
        self._tfidf_matrix = tfidf_mat
        self._dense_matrix = dense_matrix
        self._chunks = chunks
        return len(chunks)

    def retrieve(self, query: str, top_k: int = 4) -> List[RetrievedChunk]:
        if not self._chunks or self._vectorizer is None or self._tfidf_matrix is None:
            loaded = self.load_from_db()
            if loaded == 0:
                self.index_knowledge_base(force=True)

        if not self._chunks or self._vectorizer is None:
            return []

        q_vec = self._vectorizer.transform([query])
        tfidf_sims = cosine_similarity(q_vec, self._tfidf_matrix).flatten()

        if self._svd is not None and self._dense_matrix is not None:
            q_dense = self._svd.transform(q_vec)
            dense_sims = cosine_similarity(q_dense, self._dense_matrix).flatten()
            # Weighted blend: exact lexical TF-IDF + latent semantic SVD
            combined = 0.68 * tfidf_sims + 0.32 * np.clip(dense_sims, 0.0, 1.0)
        else:
            combined = tfidf_sims

        # Heading & keyword boost
        q_tokens = set(re.findall(r"[a-z0-9]+", query.lower()))
        scores = combined.copy()
        for idx, ch in enumerate(self._chunks):
            heading_tokens = set(re.findall(r"[a-z0-9]+", f"{ch['source_title']} {ch['heading']}".lower()))
            overlap = len(q_tokens & heading_tokens)
            if overlap > 0:
                scores[idx] += min(0.18, 0.06 * overlap)

        top_indices = np.argsort(scores)[::-1][:top_k]
        results: List[RetrievedChunk] = []
        for idx in top_indices:
            ch = self._chunks[int(idx)]
            sim = float(max(0.0, min(1.0, scores[int(idx)])))
            results.append(
                RetrievedChunk(
                    chunk_id=ch["chunk_id"],
                    source_slug=ch["source_slug"],
                    source_title=ch["source_title"],
                    source_path=ch["source_path"],
                    attribution=ch["attribution"],
                    heading=ch["heading"],
                    content=ch["content"],
                    similarity=round(sim, 4),
                )
            )
        return results

    @property
    def chunk_count(self) -> int:
        return len(self._chunks)


rag_index = QuantumRAGIndex()
