from __future__ import annotations

import hashlib
import json
import os
import re
import uuid
from dataclasses import dataclass
from pathlib import Path
from typing import Any, Dict, List, Optional

os.environ.setdefault("OMP_NUM_THREADS", "4")
os.environ.setdefault("KMP_DUPLICATE_LIB_OK", "TRUE")

import numpy as np
import faiss
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics.pairwise import cosine_similarity

from app.core.config import BASE_DIR, settings
from app.db.database import db_session, utc_now_iso
from app.rag.ingestion import discover_and_ingest

KNOWLEDGE_BASE_DIR = BASE_DIR.parent / "knowledge_base"


@dataclass
class RetrievedChunk:
    chunk_id: str
    source_slug: str
    source_title: str
    source_path: str
    source_url: str
    topic: str
    attribution: str
    heading: str
    content: str
    page_number: Optional[int]
    similarity: float
    semantic_score: float
    lexical_score: float


def _normalize_rows(arr: np.ndarray) -> np.ndarray:
    arr = np.asarray(arr, dtype=np.float32)
    if arr.ndim == 1:
        arr = arr.reshape(1, -1)
    norms = np.linalg.norm(arr, axis=1, keepdims=True)
    norms = np.where(norms == 0.0, 1.0, norms)
    return arr / norms


class QuantumRAGIndex:
    """
    Persistent FAISS + FastEmbed neural dense vector retriever paired with
    gate-aware hybrid TF-IDF lexical scoring (preserves single-letter gates X, Y, Z, H, S, T).
    """

    def __init__(self) -> None:
        self._embedder: Any = None
        self._faiss_index: Optional[faiss.Index] = None
        self._vectorizer: Optional[TfidfVectorizer] = None
        self._tfidf_matrix: Any = None
        self._chunks: List[Dict[str, Any]] = []
        self._embedding_dim: int = 0

    def _get_embedder(self):
        if self._embedder is None:
            from fastembed import TextEmbedding

            settings.fastembed_cache_path.mkdir(parents=True, exist_ok=True)
            self._embedder = TextEmbedding(
                model_name=settings.embedding_model,
                cache_dir=str(settings.fastembed_cache_path),
                threads=min(4, os.cpu_count() or 1),
            )
        return self._embedder

    def _embed_texts(self, texts: List[str]) -> np.ndarray:
        embedder = self._get_embedder()
        vecs = list(embedder.embed(texts, batch_size=4))
        return _normalize_rows(np.asarray(vecs, dtype=np.float32))

    def _build_lexical_index(self, chunks: List[Dict[str, Any]]) -> None:
        if not chunks:
            self._vectorizer = None
            self._tfidf_matrix = None
            return
        corpus = [f"{c['source_title']} {c['heading']} {c['content']}" for c in chunks]
        # Preserves single-letter quantum gates like X, Y, Z, H, S, T, P, I
        vec = TfidfVectorizer(
            stop_words="english",
            ngram_range=(1, 2),
            sublinear_tf=True,
            token_pattern=r"(?u)\b[a-zA-Z0-9]+\b",
        )
        self._tfidf_matrix = vec.fit_transform(corpus)
        self._vectorizer = vec

    def index_knowledge_base(self, kb_dir: Optional[Path] = None, force: bool = False) -> Dict[str, Any]:
        target_dir = kb_dir or KNOWLEDGE_BASE_DIR
        ingested = discover_and_ingest(target_dir)
        if not ingested:
            return {"documents": 0, "chunks": 0, "rebuilt": False, "embedding_model": settings.embedding_model}

        corpus_sig = hashlib.sha256(
            "|".join(
                f"{item['document'].slug}:{item['document'].content_hash}"  # type: ignore[attr-defined]
                for item in ingested
            ).encode("utf-8")
        ).hexdigest()

        with db_session() as conn:
            meta_rows = {
                r["key"]: r["value"]
                for r in conn.execute("SELECT key, value FROM rag_index_meta").fetchall()
            }
            existing_count = conn.execute("SELECT COUNT(*) FROM tutor_chunks").fetchone()[0]

            if (
                not force
                and existing_count > 0
                and meta_rows.get("corpus_hash") == corpus_sig
                and meta_rows.get("embedding_model") == settings.embedding_model
                and settings.faiss_index_path.exists()
            ):
                loaded = self.load_from_db()
                if loaded > 0:
                    return {
                        "documents": len(ingested),
                        "chunks": loaded,
                        "rebuilt": False,
                        "embedding_model": settings.embedding_model,
                        "embedding_dim": self._embedding_dim,
                    }

            now = utc_now_iso()
            conn.execute("DELETE FROM tutor_chunks")
            conn.execute("DELETE FROM tutor_sources")

            raw_chunks: List[Dict[str, Any]] = []
            for item in ingested:
                doc = item["document"]
                doc_chunks = item["chunks"]
                source_id = str(uuid.uuid4())
                conn.execute(
                    """
                    INSERT INTO tutor_sources (id, slug, title, source_path, attribution, topic, source_url, content_hash, created_at)
                    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
                    """,
                    (
                        source_id,
                        doc.slug,
                        doc.title,
                        doc.source_path,
                        doc.attribution,
                        doc.topic,
                        doc.source_url,
                        doc.content_hash,
                        now,
                    ),
                )
                for ch in doc_chunks:
                    chunk_id = str(uuid.uuid4())
                    raw_chunks.append(
                        {
                            "chunk_id": chunk_id,
                            "source_id": source_id,
                            "source_slug": doc.slug,
                            "source_title": doc.title,
                            "source_path": doc.source_path,
                            "source_url": doc.source_url,
                            "topic": doc.topic,
                            "attribution": doc.attribution,
                            "chunk_index": ch.chunk_index,
                            "heading": ch.heading,
                            "content": ch.content,
                            "page_number": ch.page_number,
                            "content_hash": ch.content_hash,
                        }
                    )

            embed_inputs = [
                f"{c['source_title']} — {c['heading']}\n{c['content']}" for c in raw_chunks
            ]
            vectors = self._embed_texts(embed_inputs)
            dim = int(vectors.shape[1])

            index = faiss.IndexFlatIP(dim)
            index.add(vectors)
            settings.faiss_index_path.parent.mkdir(parents=True, exist_ok=True)
            faiss.write_index(index, str(settings.faiss_index_path))

            for idx, ch in enumerate(raw_chunks):
                vec_list = [round(float(v), 6) for v in vectors[idx]]
                conn.execute(
                    """
                    INSERT INTO tutor_chunks (
                        id, source_id, chunk_index, heading, content, embedding_json,
                        topic, source_url, page_number, content_hash, embedding_model, embedding_dim, created_at
                    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                    """,
                    (
                        ch["chunk_id"],
                        ch["source_id"],
                        ch["chunk_index"],
                        ch["heading"],
                        ch["content"],
                        json.dumps(vec_list),
                        ch["topic"],
                        ch["source_url"],
                        ch["page_number"],
                        ch["content_hash"],
                        settings.embedding_model,
                        dim,
                        now,
                    ),
                )

            for k, v in {
                "corpus_hash": corpus_sig,
                "embedding_model": settings.embedding_model,
                "embedding_dim": str(dim),
                "chunk_count": str(len(raw_chunks)),
                "document_count": str(len(ingested)),
                "updated_at": now,
            }.items():
                conn.execute(
                    "INSERT INTO rag_index_meta (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value",
                    (k, v),
                )

            self._faiss_index = index
            self._embedding_dim = dim
            self._chunks = raw_chunks
            self._build_lexical_index(raw_chunks)

            return {
                "documents": len(ingested),
                "chunks": len(raw_chunks),
                "rebuilt": True,
                "embedding_model": settings.embedding_model,
                "embedding_dim": dim,
            }

    def load_from_db(self) -> int:
        with db_session() as conn:
            rows = conn.execute(
                """
                SELECT tc.id AS chunk_id, tc.source_id, tc.chunk_index, tc.heading, tc.content,
                       tc.embedding_json, tc.topic, tc.source_url, tc.page_number, tc.embedding_model, tc.embedding_dim,
                       ts.slug AS source_slug, ts.title AS source_title, ts.source_path, ts.attribution
                FROM tutor_chunks tc
                JOIN tutor_sources ts ON tc.source_id = ts.id
                ORDER BY ts.slug, tc.chunk_index
                """
            ).fetchall()

        if not rows:
            return 0

        chunks = [dict(r) for r in rows]
        if any(c.get("embedding_model") != settings.embedding_model for c in chunks):
            return 0

        if settings.faiss_index_path.exists():
            index = faiss.read_index(str(settings.faiss_index_path))
            if index.ntotal == len(chunks):
                self._faiss_index = index
                self._embedding_dim = int(index.d)
                self._chunks = chunks
                self._build_lexical_index(chunks)
                return len(chunks)

        # Reconstruct FAISS file from persisted DB embeddings if file was missing
        parsed_vecs = []
        for c in chunks:
            raw = c.get("embedding_json")
            if not raw:
                return 0
            parsed_vecs.append(json.loads(raw))
        mat = _normalize_rows(np.asarray(parsed_vecs, dtype=np.float32))
        index = faiss.IndexFlatIP(int(mat.shape[1]))
        index.add(mat)
        settings.faiss_index_path.parent.mkdir(parents=True, exist_ok=True)
        faiss.write_index(index, str(settings.faiss_index_path))

        self._faiss_index = index
        self._embedding_dim = int(mat.shape[1])
        self._chunks = chunks
        self._build_lexical_index(chunks)
        return len(chunks)

    def retrieve(
        self,
        query: str,
        top_k: int = 5,
        min_semantic: float = 0.58,
        min_blended: float = 0.46,
    ) -> List[RetrievedChunk]:
        cleaned_query = (query or "").strip()
        if not cleaned_query:
            return []

        if not self._chunks or self._faiss_index is None:
            loaded = self.load_from_db()
            if loaded == 0:
                self.index_knowledge_base(force=True)

        if not self._chunks or self._faiss_index is None:
            return []

        q_emb = self._embed_texts([cleaned_query])
        cand_k = min(len(self._chunks), max(top_k * 3, 10))
        sem_scores_arr, cand_indices_arr = self._faiss_index.search(q_emb, cand_k)

        lex_sims = np.zeros(len(self._chunks), dtype=float)
        if self._vectorizer is not None and self._tfidf_matrix is not None:
            q_tfidf = self._vectorizer.transform([cleaned_query])
            lex_sims = cosine_similarity(q_tfidf, self._tfidf_matrix).flatten()

        q_tokens = set(re.findall(r"[a-z0-9]+", cleaned_query.lower()))
        scored_candidates: List[RetrievedChunk] = []
        seen_headings = set()

        for rank_i in range(cand_indices_arr.shape[1]):
            idx = int(cand_indices_arr[0, rank_i])
            if idx < 0 or idx >= len(self._chunks):
                continue
            ch = self._chunks[idx]
            sem_sim = float(max(0.0, min(1.0, sem_scores_arr[0, rank_i])))
            lex_sim = float(max(0.0, min(1.0, lex_sims[idx])))

            heading_tokens = set(re.findall(r"[a-z0-9]+", f"{ch['source_title']} {ch['heading']}".lower()))
            overlap = len(q_tokens & heading_tokens)
            heading_boost = min(0.16, 0.055 * overlap) if overlap > 0 else 0.0

            blended = 0.62 * sem_sim + 0.28 * lex_sim + heading_boost
            blended = float(min(1.0, max(0.0, blended)))

            # Relevance gate prevents unrelated out-of-domain chunks from masquerading as citations
            if sem_sim < min_semantic or blended < min_blended:
                continue

            dedup_key = f"{ch['source_slug']}::{ch['heading']}::{ch['content'][:80]}"
            if dedup_key in seen_headings:
                continue
            seen_headings.add(dedup_key)

            scored_candidates.append(
                RetrievedChunk(
                    chunk_id=ch["chunk_id"],
                    source_slug=ch["source_slug"],
                    source_title=ch["source_title"],
                    source_path=ch["source_path"],
                    source_url=ch.get("source_url") or "/learning",
                    topic=ch.get("topic") or "general",
                    attribution=ch["attribution"],
                    heading=ch["heading"],
                    content=ch["content"],
                    page_number=ch.get("page_number"),
                    similarity=round(blended, 4),
                    semantic_score=round(sem_sim, 4),
                    lexical_score=round(lex_sim, 4),
                )
            )

        scored_candidates.sort(key=lambda c: c.similarity, reverse=True)
        return scored_candidates[:top_k]

    @property
    def chunk_count(self) -> int:
        return len(self._chunks)

    @property
    def embedding_dim(self) -> int:
        return self._embedding_dim


rag_index = QuantumRAGIndex()
