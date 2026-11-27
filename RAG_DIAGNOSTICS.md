# QCTutor RAG Pipeline — Root-Cause Diagnostics Report

This document records the concrete defects found in QCTutor's original Retrieval-Augmented Generation (RAG) system and how each defect was resolved and verified.

---

## 1. Root Causes Diagnosed in the Original System

1. **Identical Boilerplate Responses on Unrelated Queries (`tutor_service.py`)**
   - Because `GEMINI_API_KEY` was unset in the local environment and local Ollama (`llama3.2:1b` at `http://127.0.0.1:11434`) was not integrated, every query fell into `_build_retrieval_only_answer()`, prepending the static header `**Retrieval-Only Mode (GEMINI_API_KEY not configured)**` with raw Markdown dumps rather than conversational, level-adapted teaching.

2. **Missing Out-of-Domain Similarity Threshold (`retriever.py`)**
   - The original retriever returned `top_k` results unconditionally regardless of cosine score. Unrelated queries such as `"What is photosynthesis?"` scored `0.0` cosine similarity yet still attached 4 unrelated quantum computing chunks and citations.

3. **Loss of Single-Letter Gate Tokens in Lexical Scoring**
   - `TfidfVectorizer` default `token_pattern` strips single-character tokens (`(?u)\b\w\w+\b`), causing gate-comparison questions such as `"What is the difference between X and Z gates?"` or `"What does H do?"` to lose `X`, `Y`, `Z`, `H`, `S`, `T`, `P`, and `I` during lexical scoring.

4. **Non-Neural LSA Embeddings Without Persistent Vector Store**
   - The original corpus consisted of 5 broad Markdown files (20 chunks) embedded with stateless in-memory TF-IDF + `TruncatedSVD` instead of semantic neural embeddings stored in a persistent vector index.

5. **Ollama CPU Prompt Prefill Timeout During Initial Testing**
   - After integrating Ollama `llama3.2:1b`, sending 5 full-length chunks (~2,500 tokens) with unbounded output length exceeded the initial `45s` timeout during cold/concurrent runs, falling back silently to `retrieval_only`.

---

## 2. Implemented Fixes & Observed Verification

| Defect | Implemented Fix | Observed Result |
| --- | --- | --- |
| Static fallback responses | Added configurable LLM cascade in `backend/app/services/tutor_service.py`: Gemini (`google-genai`) -> Local Ollama (`llama3.2:1b`) -> honest `Retrieval-Only Mode` | Live `POST /api/v1/tutor/chat` returns 4 distinct `ollama_rag` answers for 4 unrelated quantum questions |
| No out-of-domain guard | Enforced `min_semantic=0.58` and `min_blended=0.46` thresholds in `QuantumRAGIndex.retrieve()` + dedicated `out_of_scope` branch | `"What is photosynthesis?"` returns `generation_mode="out_of_scope"`, `citations=[]` in `0.37s` |
| Dropped single-letter gates | Configured `token_pattern=r"(?u)\b[a-zA-Z0-9]+\b"` in `QuantumRAGIndex._build_lexical_index()` + heading token boost | `"What is the difference between X and Z gates?"` retrieves `05_single_qubit_gates_and_rotations::Difference Between Pauli-X and Pauli-Z Gates` at Rank 1 |
| Coarse non-neural index | Created 12 topic-focused KB files (`knowledge_base/*.md`), `fastembed` (`BAAI/bge-small-en-v1.5`, 384-dim), and persistent `faiss.IndexFlatIP` (`backend/data/qctutor_rag.faiss`) | 12 documents, 30 chunks indexed; 12-query benchmark achieved `Hits@1 = 12/12 (1.000)`, `Recall@3 = 1.000`, `MRR = 1.0000` |
| Ollama 45s CPU timeout | Bounded `num_predict=420`, `num_ctx=3072`, top-4 chunk excerpts (`<=1100` chars) in prompts, and set `ollama_timeout=90.0` | All 4 live quantum queries completed in `36.26s–39.99s` with `mode=ollama_rag`; 18/18 pytest tests passed |
