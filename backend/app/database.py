"""SQLAlchemy persistence layer for AiEco (SQLite locally, PostgreSQL in production)."""

from __future__ import annotations

import json
import os
import uuid
from datetime import datetime, timezone
from pathlib import Path
from typing import Any
from urllib.parse import parse_qsl, urlencode, urlparse, urlunparse

from sqlalchemy import (
    Boolean,
    DateTime,
    Float,
    ForeignKey,
    Integer,
    String,
    Text,
    create_engine,
    func,
    select,
)
from sqlalchemy.engine import Engine
from sqlalchemy.orm import DeclarativeBase, Mapped, Session, mapped_column, sessionmaker

_BACKEND_DIR = Path(__file__).resolve().parent.parent


def _normalize_db_url(raw_url: str | None) -> str:
    if not raw_url or not raw_url.strip():
        default_sqlite = (_BACKEND_DIR / "aieco.db").as_posix()
        return f"sqlite:///{default_sqlite}"
    url = raw_url.strip()
    if url.startswith("postgres://"):
        url = "postgresql+psycopg://" + url[len("postgres://") :]
    elif url.startswith("postgresql://") and "+psycopg" not in url:
        url = "postgresql+psycopg://" + url[len("postgresql://") :]

    # Strip channel_binding on PgBouncer (-pooler) hosts to avoid pooler SCRAM negotiation errors
    if "-pooler." in url and "channel_binding=" in url:
        parsed = urlparse(url)
        filtered_qs = [
            (k, v) for k, v in parse_qsl(parsed.query, keep_blank_values=True) if k.lower() != "channel_binding"
        ]
        url = urlunparse(parsed._replace(query=urlencode(filtered_qs)))
    return url


def _utc_now() -> datetime:
    return datetime.now(timezone.utc)


class Base(DeclarativeBase):
    pass


class ProjectRecord(Base):
    __tablename__ = "projects"

    id: Mapped[str] = mapped_column(String(64), primary_key=True)
    title: Mapped[str] = mapped_column(String(255), nullable=False)
    prompt: Mapped[str] = mapped_column(Text, nullable=False)
    board: Mapped[str] = mapped_column(String(128), nullable=False, default="ESP32-C3-DevKitM-1")
    model_used: Mapped[str | None] = mapped_column(String(160), nullable=True)
    supply_voltage_v: Mapped[float] = mapped_column(Float, nullable=False, default=5.0)
    blueprint_json: Mapped[str] = mapped_column(Text, nullable=False)
    analyses_json: Mapped[str] = mapped_column(Text, nullable=False, default="[]")
    firmware_audit_json: Mapped[str] = mapped_column(Text, nullable=False, default="{}")
    rag_context_json: Mapped[str] = mapped_column(Text, nullable=False, default="[]")
    loop_history_json: Mapped[str] = mapped_column(Text, nullable=False, default="[]")
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_utc_now)
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=_utc_now, onupdate=_utc_now
    )


class DatasheetDocumentRecord(Base):
    __tablename__ = "datasheet_documents"

    id: Mapped[str] = mapped_column(String(64), primary_key=True)
    part_number: Mapped[str] = mapped_column(String(128), index=True, nullable=False)
    filename: Mapped[str] = mapped_column(String(255), nullable=False)
    page_count: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    chunk_count: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    sha256: Mapped[str] = mapped_column(String(64), index=True, nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_utc_now)


class DatasheetChunkRecord(Base):
    __tablename__ = "datasheet_chunks"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    document_id: Mapped[str] = mapped_column(
        String(64),
        ForeignKey("datasheet_documents.id", ondelete="CASCADE"),
        index=True,
        nullable=False,
    )
    part_number: Mapped[str] = mapped_column(String(128), index=True, nullable=False)
    page_number: Mapped[int] = mapped_column(Integer, nullable=False, default=1)
    section_title: Mapped[str] = mapped_column(String(255), nullable=False, default="Excerpt")
    content: Mapped[str] = mapped_column(Text, nullable=False)
    embedding_json: Mapped[str | None] = mapped_column(Text, nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_utc_now)


class VerifiedTraceRecord(Base):
    __tablename__ = "verified_traces"

    id: Mapped[str] = mapped_column(String(64), primary_key=True)
    prompt: Mapped[str] = mapped_column(Text, nullable=False)
    board: Mapped[str] = mapped_column(String(128), nullable=False)
    score: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    compile_ready: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)
    compiler_verified: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)
    model_used: Mapped[str] = mapped_column(String(160), nullable=False, default="unknown")
    payload_json: Mapped[str] = mapped_column(Text, nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_utc_now)


_engine: Engine | None = None
_SessionLocal: sessionmaker[Session] | None = None
_active_db_url: str = _normalize_db_url(os.getenv("DATABASE_URL"))


def configure_database(database_url: str | None = None) -> Engine:
    """Configure or reconfigure the active SQLAlchemy engine and initialize tables."""
    global _engine, _SessionLocal, _active_db_url
    url = _normalize_db_url(database_url or os.getenv("DATABASE_URL"))
    if url.startswith("sqlite:"):
        connect_args: dict[str, Any] = {"check_same_thread": False}
    else:
        connect_args = {"connect_timeout": 15}
        if "-pooler." in url:
            # Neon PgBouncer transaction pool: disable server-side prepared statements
            connect_args["prepare_threshold"] = None
    _engine = create_engine(url, connect_args=connect_args, pool_pre_ping=True, future=True)
    _SessionLocal = sessionmaker(bind=_engine, autoflush=False, autocommit=False, expire_on_commit=False)
    _active_db_url = url
    Base.metadata.create_all(bind=_engine)
    return _engine


def get_engine() -> Engine:
    if _engine is None:
        return configure_database()
    return _engine


def init_db() -> None:
    configure_database()


def get_session() -> Session:
    if _SessionLocal is None:
        configure_database()
    assert _SessionLocal is not None
    return _SessionLocal()


def _mask_url(url: str) -> str:
    if url.startswith("sqlite:///"):
        name = Path(url.replace("sqlite:///", "")).name
        return f"sqlite:///{name}"
    if "@" in url and "://" in url:
        prefix, rest = url.split("://", 1)
        _, host_part = rest.split("@", 1)
        return f"{prefix}://***@{host_part}"
    return url


def get_db_info() -> dict[str, Any]:
    engine = get_engine()
    with get_session() as db:
        projects = db.scalar(select(func.count()).select_from(ProjectRecord)) or 0
        docs = db.scalar(select(func.count()).select_from(DatasheetDocumentRecord)) or 0
        chunks = db.scalar(select(func.count()).select_from(DatasheetChunkRecord)) or 0
        traces = db.scalar(select(func.count()).select_from(VerifiedTraceRecord)) or 0
    return {
        "dialect": engine.dialect.name,
        "database_url": _mask_url(_active_db_url),
        "project_count": int(projects),
        "datasheet_count": int(docs),
        "chunk_count": int(chunks),
        "verified_trace_count": int(traces),
    }


def _project_to_summary(row: ProjectRecord) -> dict[str, Any]:
    return {
        "id": row.id,
        "title": row.title,
        "prompt": row.prompt,
        "board": row.board,
        "model_used": row.model_used,
        "supply_voltage_v": row.supply_voltage_v,
        "created_at": row.created_at.isoformat() if row.created_at else None,
        "updated_at": row.updated_at.isoformat() if row.updated_at else None,
    }


def _project_to_full(row: ProjectRecord) -> dict[str, Any]:
    return {
        **_project_to_summary(row),
        "blueprint": json.loads(row.blueprint_json),
        "analyses": json.loads(row.analyses_json),
        "firmware_audit": json.loads(row.firmware_audit_json),
        "rag_context": json.loads(row.rag_context_json),
        "loop_history": json.loads(row.loop_history_json),
    }


def save_project(
    *,
    title: str,
    prompt: str,
    blueprint: dict[str, Any],
    analyses: list[dict[str, Any]],
    firmware_audit: dict[str, Any],
    rag_context: list[str],
    loop_history: list[dict[str, Any]] | None = None,
    model_used: str | None = None,
    supply_voltage_v: float = 5.0,
    project_id: str | None = None,
) -> dict[str, Any]:
    target_board = str(
        blueprint.get("board_env") or blueprint.get("mcu") or "esp32-c3-devkitm-1"
    )
    with get_session() as db:
        row: ProjectRecord | None = None
        if project_id:
            row = db.get(ProjectRecord, project_id)
        if row is None:
            row = ProjectRecord(
                id=project_id or f"prj_{uuid.uuid4().hex[:12]}",
                title=title.strip() or blueprint.get("title") or "Untitled AiEco Build",
                prompt=prompt,
                board=target_board,
                model_used=model_used,
                supply_voltage_v=supply_voltage_v,
                blueprint_json=json.dumps(blueprint),
                analyses_json=json.dumps(analyses),
                firmware_audit_json=json.dumps(firmware_audit),
                rag_context_json=json.dumps(rag_context),
                loop_history_json=json.dumps(loop_history or []),
            )
            db.add(row)
        else:
            row.title = title.strip() or blueprint.get("title") or row.title
            row.prompt = prompt
            row.board = target_board
            row.model_used = model_used
            row.supply_voltage_v = supply_voltage_v
            row.blueprint_json = json.dumps(blueprint)
            row.analyses_json = json.dumps(analyses)
            row.firmware_audit_json = json.dumps(firmware_audit)
            row.rag_context_json = json.dumps(rag_context)
            row.loop_history_json = json.dumps(loop_history or [])
            row.updated_at = _utc_now()
        db.commit()
        db.refresh(row)
        return _project_to_full(row)


def list_projects(limit: int = 50) -> list[dict[str, Any]]:
    with get_session() as db:
        rows = db.scalars(
            select(ProjectRecord).order_by(ProjectRecord.updated_at.desc()).limit(limit)
        ).all()
        return [_project_to_summary(r) for r in rows]


def get_project(project_id: str) -> dict[str, Any] | None:
    with get_session() as db:
        row = db.get(ProjectRecord, project_id)
        return _project_to_full(row) if row else None


def delete_project(project_id: str) -> bool:
    with get_session() as db:
        row = db.get(ProjectRecord, project_id)
        if row is None:
            return False
        db.delete(row)
        db.commit()
        return True


def save_datasheet_document(
    *,
    part_number: str,
    filename: str,
    page_count: int,
    sha256: str,
    chunks: list[dict[str, Any]],
) -> dict[str, Any]:
    doc_id = f"doc_{uuid.uuid4().hex[:12]}"
    with get_session() as db:
        doc = DatasheetDocumentRecord(
            id=doc_id,
            part_number=part_number.strip(),
            filename=filename,
            page_count=page_count,
            chunk_count=len(chunks),
            sha256=sha256,
        )
        db.add(doc)
        for ch in chunks:
            db.add(
                DatasheetChunkRecord(
                    document_id=doc_id,
                    part_number=part_number.strip(),
                    page_number=int(ch.get("page_number", 1)),
                    section_title=str(ch.get("section_title", "Datasheet Excerpt"))[:255],
                    content=str(ch["content"]),
                    embedding_json=(
                        json.dumps(ch["embedding"]) if ch.get("embedding") is not None else None
                    ),
                )
            )
        db.commit()
        return {
            "id": doc.id,
            "part_number": doc.part_number,
            "filename": doc.filename,
            "page_count": doc.page_count,
            "chunk_count": doc.chunk_count,
            "sha256": doc.sha256,
            "created_at": doc.created_at.isoformat() if doc.created_at else None,
        }


def list_datasheet_documents() -> list[dict[str, Any]]:
    with get_session() as db:
        rows = db.scalars(
            select(DatasheetDocumentRecord).order_by(DatasheetDocumentRecord.created_at.desc())
        ).all()
        return [
            {
                "id": r.id,
                "part_number": r.part_number,
                "filename": r.filename,
                "page_count": r.page_count,
                "chunk_count": r.chunk_count,
                "sha256": r.sha256,
                "created_at": r.created_at.isoformat() if r.created_at else None,
            }
            for r in rows
        ]


def delete_datasheet_document(doc_id: str) -> bool:
    with get_session() as db:
        row = db.get(DatasheetDocumentRecord, doc_id)
        if row is None:
            return False
        db.delete(row)
        db.commit()
        return True


def get_all_datasheet_chunks() -> list[dict[str, Any]]:
    with get_session() as db:
        rows = db.scalars(select(DatasheetChunkRecord)).all()
        return [
            {
                "id": r.id,
                "document_id": r.document_id,
                "part_number": r.part_number,
                "page_number": r.page_number,
                "section_title": r.section_title,
                "content": r.content,
                "embedding": json.loads(r.embedding_json) if r.embedding_json else None,
            }
            for r in rows
        ]


def save_verified_trace_db(
    *,
    trace_id: str,
    prompt: str,
    board: str,
    score: int,
    compile_ready: bool,
    compiler_verified: bool,
    model_used: str,
    payload: dict[str, Any],
) -> None:
    with get_session() as db:
        row = VerifiedTraceRecord(
            id=trace_id,
            prompt=prompt,
            board=board,
            score=score,
            compile_ready=compile_ready,
            compiler_verified=compiler_verified,
            model_used=model_used,
            payload_json=json.dumps(payload),
        )
        db.merge(row)
        db.commit()
