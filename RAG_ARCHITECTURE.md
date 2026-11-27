# QCTutor RAG Architecture

QCTutor implements an end-to-end local-first Retrieval-Augmented Generation (RAG) architecture designed for beginner clarity, verifiable citations, and multi-provider flexibility.

---

## 1. Pipeline Overview

```
knowledge_base/*.md|.txt|.html|.pdf
        │
        ▼  backend/app/rag/ingestion.py
  • Format Extraction (Markdown metadata, BeautifulSoup HTML cleanup, pypdf page text)
  • Structure-Preserving Chunking (~450 target / 650 max tokens, ~60-token overlap)
  • Preserves fenced code blocks (```...```) and LaTeX math ($$...$$)
  • SHA-256 content-hash deduplication
        │
        ▼  backend/app/rag/retriever.py (QuantumRAGIndex)
  • Dense Neural Embeddings: FastEmbed BAAI/bge-small-en-v1.5 (384-dim, L2-normalized)
  • Persistent Vector Store: FAISS IndexFlatIP (backend/data/qctutor_rag.faiss)
  • Metadata & Embedding Backup: SQLite tutor_sources + tutor_chunks + rag_index_meta
  • Hybrid Gate-Aware Lexical Index: TfidfVectorizer(token_pattern=r"(?u)\b[a-zA-Z0-9]+\b")
        │
        ▼  Query-Time Retrieval & Gating
  • FAISS top candidates + TF-IDF cosine + heading token overlap boost
  • Blended score = 0.62 * semantic + 0.28 * lexical + min(0.16, 0.055 * overlap)
  • Out-of-Domain Relevance Gate: sem_sim >= 0.58 and blended >= 0.46
        │
        ├──► Empty after gate ──► generation_mode = "out_of_scope", citations = []
        │
        ▼  backend/app/services/tutor_service.py
  • LLM Priority Cascade (LLM_PROVIDER=auto):
      1. Google Gemini API (GEMINI_API_KEY set) ──► generation_mode = "gemini_rag"
      2. Local Ollama (/api/chat, llama3.2:1b)  ──► generation_mode = "ollama_rag"
      3. Transparent Fallback                   ──► generation_mode = "retrieval_only"
  • Post-processing:
      - _validate_inline_citations(): strips out-of-range [n] markers
      - _extract_validated_circuit(): validates JSON circuit suggestions via QCTutor validator
```

---

## 2. Core Modules

- **`backend/app/rag/ingestion.py`**
  - `load_document(path, root_dir)`: Parses Markdown/TXT metadata (`<!-- topic: ... | url: ... -->`), strips HTML `<script>`/`<style>`/`<nav>`/`<footer>` via `BeautifulSoup`, and extracts page-numbered text from PDFs via `pypdf.PdfReader`.
  - `chunk_document(doc, target_tokens=450, max_tokens=650, overlap_tokens=60)`: Splits by `##`/`###` headings and preserves complete math/code blocks.
  - `discover_and_ingest(kb_dir)`: Walks `knowledge_base/` and removes cross-document duplicates via SHA-256 `content_hash`.

- **`backend/app/rag/retriever.py`**
  - `QuantumRAGIndex`: Persists `faiss.IndexFlatIP` to `settings.faiss_index_path` and stores serialized vectors and chunk metadata in SQLite (`tutor_sources`, `tutor_chunks`, `rag_index_meta`), automatically reconstructing the FAISS binary if deleted while embeddings remain in DB.
  - Preserves single-letter quantum gates (`X`, `Y`, `Z`, `H`, `S`, `T`, `P`, `I`) inside `TfidfVectorizer`.

- **`backend/app/services/tutor_service.py`**
  - Supports 6 beginner-oriented UI modes (`simply`, `step_by_step`, `example`, `mathematics`, `circuit`, `practice_question`) plus backward-compatible modes (`beginner`, `intermediate`, `advanced`, `mathematical`, `examples`).
  - `explain_circuit_with_rag()` feeds verified Qiskit simulation probabilities, reduced single-qubit Bloch vectors, partial-trace entanglement flags, and circuit code into the RAG synthesizer so the tutor never guesses hardware or state outcomes.

- **`backend/app/main.py` (`/api/v1/health`)**
  - Exposes live diagnostics: `llm_configured`, `llm_provider`, `llm_model`, `embedding_model`, `vector_store`, `rag_chunks_indexed`, and `rag_embedding_dim`.
