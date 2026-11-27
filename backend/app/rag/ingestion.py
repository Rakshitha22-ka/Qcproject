from __future__ import annotations

import hashlib
import re
from dataclasses import dataclass
from pathlib import Path
from typing import Dict, List, Optional


@dataclass
class IngestedDocument:
    slug: str
    title: str
    topic: str
    source_path: str
    source_url: str
    attribution: str
    content_hash: str
    pages: List[Dict[str, object]]  # [{"page_number": int|None, "text": str}]


@dataclass
class TextChunk:
    chunk_index: int
    heading: str
    content: str
    page_number: Optional[int]
    token_estimate: int
    content_hash: str


def _estimate_tokens(text: str) -> int:
    # Standard ~4 chars / ~0.75 words token approximation
    words = len(text.split())
    return max(1, int(round(words * 1.32)))


def _sha256(text: str) -> str:
    return hashlib.sha256(text.encode("utf-8", errors="ignore")).hexdigest()


def _extract_markdown_meta(text: str, path: Path) -> Dict[str, str]:
    title_match = re.search(r"^#\s+(.+)$", text, flags=re.MULTILINE)
    title = title_match.group(1).strip() if title_match else path.stem.replace("_", " ").title()
    topic = ""
    source_url = ""
    meta_match = re.search(r"<!--\s*(.*?)\s*-->", text)
    if meta_match:
        for part in meta_match.group(1).split("|"):
            if ":" in part:
                k, v = part.split(":", 1)
                k = k.strip().lower()
                v = v.strip()
                if k == "topic":
                    topic = v
                elif k == "url":
                    source_url = v
    return {"title": title, "topic": topic, "source_url": source_url}


def load_document(path: Path, root_dir: Optional[Path] = None) -> Optional[IngestedDocument]:
    """Load .md, .txt, .html, or .pdf educational source into normalized text."""
    ext = path.suffix.lower()
    rel_path = str(path.relative_to(root_dir)).replace("\\", "/") if root_dir and path.is_relative_to(root_dir) else path.name
    slug = path.stem

    if ext in (".md", ".markdown", ".txt"):
        raw = path.read_text(encoding="utf-8", errors="ignore")
        meta = _extract_markdown_meta(raw, path)
        cleaned = re.sub(r"<!--.*?-->", "", raw, flags=re.DOTALL).strip()
        if not cleaned:
            return None
        return IngestedDocument(
            slug=slug,
            title=meta["title"],
            topic=meta["topic"] or "general",
            source_path=rel_path,
            source_url=meta["source_url"] or f"/learning",
            attribution="QCTutor Educational Knowledge Base",
            content_hash=_sha256(cleaned),
            pages=[{"page_number": None, "text": cleaned}],
        )

    if ext in (".html", ".htm"):
        from bs4 import BeautifulSoup

        html_raw = path.read_text(encoding="utf-8", errors="ignore")
        soup = BeautifulSoup(html_raw, "html.parser")
        for tag in soup(["script", "style", "nav", "footer"]):
            tag.decompose()
        title = soup.title.string.strip() if soup.title and soup.title.string else path.stem.replace("_", " ").title()
        text = soup.get_text("\n")
        text = re.sub(r"\n{3,}", "\n\n", text).strip()
        if not text:
            return None
        return IngestedDocument(
            slug=slug,
            title=title,
            topic="general",
            source_path=rel_path,
            source_url="/learning",
            attribution="QCTutor HTML Educational Source",
            content_hash=_sha256(text),
            pages=[{"page_number": None, "text": text}],
        )

    if ext == ".pdf":
        from pypdf import PdfReader

        reader = PdfReader(str(path))
        pages: List[Dict[str, object]] = []
        full_parts: List[str] = []
        for idx, page in enumerate(reader.pages, start=1):
            p_text = (page.extract_text() or "").strip()
            p_text = re.sub(r"\n{3,}", "\n\n", p_text)
            if p_text:
                pages.append({"page_number": idx, "text": p_text})
                full_parts.append(p_text)
        if not pages:
            return None
        return IngestedDocument(
            slug=slug,
            title=path.stem.replace("_", " ").title(),
            topic="general",
            source_path=rel_path,
            source_url="/learning",
            attribution="QCTutor PDF Educational Source",
            content_hash=_sha256("\n".join(full_parts)),
            pages=pages,
        )

    return None


def _split_blocks_preserving_math(text: str) -> List[str]:
    """Split text into paragraphs while keeping fenced code blocks and $$...$$ math blocks intact."""
    blocks: List[str] = []
    current: List[str] = []
    in_code = False
    in_math = False

    for line in text.splitlines():
        stripped = line.strip()
        if stripped.startswith("```"):
            in_code = not in_code
            current.append(line)
            continue
        if stripped == "$$" or (stripped.startswith("$$") and not stripped.endswith("$$")):
            in_math = not in_math
            current.append(line)
            continue

        if not in_code and not in_math and stripped == "":
            joined = "\n".join(current).strip()
            if joined:
                blocks.append(joined)
            current = []
        else:
            current.append(line)

    joined = "\n".join(current).strip()
    if joined:
        blocks.append(joined)
    return blocks


def chunk_document(
    doc: IngestedDocument,
    target_tokens: int = 450,
    max_tokens: int = 650,
    overlap_tokens: int = 60,
) -> List[TextChunk]:
    """Chunk an ingested document into heading-aware, overlap-preserved chunks (~350-650 tokens)."""
    chunks: List[TextChunk] = []
    chunk_idx = 0

    for page in doc.pages:
        page_num = page["page_number"]
        raw_text = str(page["text"])
        lines = raw_text.splitlines()

        current_heading = doc.title
        section_lines: List[str] = []
        sections: List[Dict[str, str]] = []

        for line in lines:
            if line.startswith("# "):
                continue
            if line.startswith("## ") or line.startswith("### "):
                body = "\n".join(section_lines).strip()
                if body:
                    sections.append({"heading": current_heading, "body": body})
                current_heading = line.lstrip("#").strip()
                section_lines = []
            else:
                section_lines.append(line)

        body = "\n".join(section_lines).strip()
        if body:
            sections.append({"heading": current_heading, "body": body})

        for sec in sections:
            blocks = _split_blocks_preserving_math(sec["body"])
            if not blocks:
                continue

            cur_blocks: List[str] = []
            cur_tokens = 0

            for blk in blocks:
                blk_tok = _estimate_tokens(blk)
                if cur_blocks and (cur_tokens + blk_tok > max_tokens or (cur_tokens >= target_tokens and cur_tokens + blk_tok > target_tokens + 80)):
                    content = "\n\n".join(cur_blocks).strip()
                    chunks.append(
                        TextChunk(
                            chunk_index=chunk_idx,
                            heading=sec["heading"],
                            content=content,
                            page_number=page_num if isinstance(page_num, int) else None,
                            token_estimate=_estimate_tokens(content),
                            content_hash=_sha256(f"{sec['heading']}::{content}"),
                        )
                    )
                    chunk_idx += 1

                    # Carry overlap tail from previous blocks cleanly
                    overlap_blocks: List[str] = []
                    ov_tok = 0
                    for prev_b in reversed(cur_blocks):
                        pt = _estimate_tokens(prev_b)
                        if ov_tok + pt <= overlap_tokens or not overlap_blocks:
                            overlap_blocks.insert(0, prev_b)
                            ov_tok += pt
                        if ov_tok >= overlap_tokens:
                            break
                    cur_blocks = overlap_blocks + [blk]
                    cur_tokens = sum(_estimate_tokens(b) for b in cur_blocks)
                else:
                    cur_blocks.append(blk)
                    cur_tokens += blk_tok

            if cur_blocks:
                content = "\n\n".join(cur_blocks).strip()
                chunks.append(
                    TextChunk(
                        chunk_index=chunk_idx,
                        heading=sec["heading"],
                        content=content,
                        page_number=page_num if isinstance(page_num, int) else None,
                        token_estimate=_estimate_tokens(content),
                        content_hash=_sha256(f"{sec['heading']}::{content}"),
                    )
                )
                chunk_idx += 1

    return chunks


def discover_and_ingest(kb_dir: Path) -> List[Dict[str, object]]:
    """Discover all supported educational files in kb_dir and return docs + deduplicated chunks."""
    if not kb_dir.exists():
        return []

    supported = {".md", ".markdown", ".txt", ".html", ".htm", ".pdf"}
    files = sorted(p for p in kb_dir.iterdir() if p.is_file() and p.suffix.lower() in supported)

    ingested: List[Dict[str, object]] = []
    seen_chunk_hashes = set()

    for path in files:
        doc = load_document(path, root_dir=kb_dir.parent)
        if not doc:
            continue
        raw_chunks = chunk_document(doc)
        deduped_chunks: List[TextChunk] = []
        for ch in raw_chunks:
            if ch.content_hash in seen_chunk_hashes:
                continue
            seen_chunk_hashes.add(ch.content_hash)
            deduped_chunks.append(ch)
        ingested.append({"document": doc, "chunks": deduped_chunks})

    return ingested
