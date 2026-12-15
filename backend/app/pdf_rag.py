"""PDF datasheet ingestion, page-level chunking, and hybrid (NVIDIA NIM + lexical) retrieval."""

from __future__ import annotations

import hashlib
import io
import math
import os
import re
from collections import Counter
from typing import Any

import httpx
from pypdf import PdfReader

from app.database import get_all_datasheet_chunks, save_datasheet_document

NVIDIA_EMBED_MODEL = os.getenv("NVIDIA_EMBED_MODEL", "nvidia/llama-3.2-nv-embedqa-1b-v2")
NVIDIA_BASE_URL = os.getenv("NVIDIA_BASE_URL", "https://integrate.api.nvidia.com/v1")

_TOKEN_RE = re.compile(r"[a-z0-9_.-]{2,}", re.IGNORECASE)


def _tokenize(text: str) -> list[str]:
    return [t.lower() for t in _TOKEN_RE.findall(text)]


def _infer_section_title(page_text: str, page_num: int) -> str:
    for line in page_text.splitlines():
        clean = " ".join(line.split()).strip()
        if 4 <= len(clean) <= 85 and not clean.replace(".", "").isdigit():
            return clean
    return f"Page {page_num}"


def _chunk_words(text: str, chunk_words: int = 180, overlap_words: int = 35) -> list[str]:
    words = text.split()
    if not words:
        return []
    chunks: list[str] = []
    step = max(40, chunk_words - overlap_words)
    for start in range(0, len(words), step):
        slice_words = words[start : start + chunk_words]
        if slice_words:
            chunks.append(" ".join(slice_words))
        if start + chunk_words >= len(words):
            break
    return chunks


async def _embed_texts_nvidia(
    texts: list[str],
    api_key: str | None,
    input_type: str = "passage",
) -> list[list[float]] | None:
    resolved_key = (api_key or os.getenv("NVIDIA_API_KEY") or "").strip()
    if not resolved_key or not texts:
        return None
    headers = {
        "Authorization": f"Bearer {resolved_key}",
        "Content-Type": "application/json",
    }
    payload = {
        "input": texts[:32],
        "model": NVIDIA_EMBED_MODEL,
        "input_type": input_type,
        "encoding_format": "float",
        "truncate": "END",
    }
    try:
        async with httpx.AsyncClient(timeout=20.0) as client:
            resp = await client.post(
                f"{NVIDIA_BASE_URL.rstrip('/')}/embeddings",
                headers=headers,
                json=payload,
            )
            if resp.status_code != 200:
                return None
            data = resp.json().get("data") or []
            vectors = [item.get("embedding") for item in data]
            if len(vectors) == len(texts[:32]) and all(isinstance(v, list) for v in vectors):
                return vectors
    except Exception:
        return None
    return None


def _cosine(a: list[float], b: list[float]) -> float:
    if not a or not b or len(a) != len(b):
        return 0.0
    dot = sum(x * y for x, y in zip(a, b))
    na = math.sqrt(sum(x * x for x in a))
    nb = math.sqrt(sum(y * y for y in b))
    if na == 0.0 or nb == 0.0:
        return 0.0
    return dot / (na * nb)


async def ingest_datasheet_pdf(
    *,
    part_number: str,
    filename: str,
    pdf_bytes: bytes,
    api_key: str | None = None,
) -> dict[str, Any]:
    """Extract PDF pages into searchable chunks, embed with NVIDIA if keyed, and store in DB."""
    if not pdf_bytes:
        raise ValueError("Uploaded PDF file is empty.")

    reader = PdfReader(io.BytesIO(pdf_bytes))
    page_count = len(reader.pages)
    if page_count == 0:
        raise ValueError("Uploaded PDF has 0 readable pages.")

    raw_chunks: list[dict[str, Any]] = []
    for page_idx, page in enumerate(reader.pages, start=1):
        try:
            text = page.extract_text() or ""
        except Exception:
            text = ""
        normalized = " ".join(text.split())
        if len(normalized) < 15:
            continue
        section = _infer_section_title(text, page_idx)
        for part in _chunk_words(normalized):
            raw_chunks.append(
                {
                    "page_number": page_idx,
                    "section_title": section,
                    "content": part,
                    "embedding": None,
                }
            )

    if not raw_chunks:
        raise ValueError(
            "No extractable text found in PDF (scanned image-only PDFs require OCR before indexing)."
        )

    # Best-effort dense embedding for first 32 chunks if NVIDIA API key is present
    embeddings = await _embed_texts_nvidia(
        [f"{part_number} | {c['section_title']}: {c['content']}" for c in raw_chunks[:32]],
        api_key=api_key,
        input_type="passage",
    )
    if embeddings:
        for idx, vec in enumerate(embeddings):
            raw_chunks[idx]["embedding"] = vec

    sha256 = hashlib.sha256(pdf_bytes).hexdigest()
    doc_meta = save_datasheet_document(
        part_number=part_number,
        filename=filename,
        page_count=page_count,
        sha256=sha256,
        chunks=raw_chunks,
    )
    doc_meta["embeddings_generated"] = bool(embeddings)
    return doc_meta


async def retrieve_datasheet_passages(
    *,
    query: str,
    api_key: str | None = None,
    top_k: int = 5,
) -> list[dict[str, Any]]:
    """Hybrid search across persisted PDF datasheet chunks (dense vector + lexical overlap)."""
    chunks = get_all_datasheet_chunks()
    if not chunks:
        return []

    query_tokens = Counter(_tokenize(query))
    has_vectors = any(isinstance(c.get("embedding"), list) for c in chunks)
    query_vec: list[float] | None = None
    if has_vectors:
        q_res = await _embed_texts_nvidia([query], api_key=api_key, input_type="query")
        if q_res:
            query_vec = q_res[0]

    scored: list[tuple[float, dict[str, Any]]] = []
    for ch in chunks:
        doc_text = f"{ch['part_number']} {ch['section_title']} {ch['content']}"
        doc_tokens = Counter(_tokenize(doc_text))
        overlap = sum(min(query_tokens[t], doc_tokens[t]) for t in query_tokens)
        lexical = overlap / max(1.0, math.sqrt(len(query_tokens) * max(1, len(doc_tokens))))
        part_boost = 0.35 if ch["part_number"].lower() in query.lower() else 0.0
        dense = (
            max(0.0, _cosine(query_vec, ch["embedding"]))
            if (query_vec is not None and isinstance(ch.get("embedding"), list))
            else 0.0
        )
        score = (0.55 * dense + 0.45 * lexical + part_boost) if dense > 0 else (lexical + part_boost)
        if score > 0:
            scored.append((score, ch))

    scored.sort(key=lambda item: item[0], reverse=True)
    results: list[dict[str, Any]] = []
    for score, ch in scored[:top_k]:
        results.append(
            {
                "part_number": ch["part_number"],
                "page_number": ch["page_number"],
                "section_title": ch["section_title"],
                "score": round(float(score), 4),
                "citation": f"[PDF {ch['part_number']} p.{ch['page_number']} — {ch['section_title']}] {ch['content'][:280]}",
            }
        )
    return results
