"""Append verified Build -> Test -> Repair traces into SFT JSONL datasets for LoRA fine-tuning."""

from __future__ import annotations

import hashlib
import json
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

from .nvidia_client import DOMAIN_TUNED_SYSTEM_PROMPT

ROOT_DIR = Path(__file__).resolve().parent.parent.parent
FINETUNE_DATA_DIR = ROOT_DIR / "finetune" / "data"
VERIFIED_TRACES_FILE = FINETUNE_DATA_DIR / "verified_loop_traces.jsonl"
TRAIN_DATASET_FILE = FINETUNE_DATA_DIR / "embedded_slm_train.jsonl"


def _count_jsonl_lines(path: Path) -> int:
    if not path.exists():
        return 0
    with path.open("r", encoding="utf-8") as f:
        return sum(1 for line in f if line.strip())


def record_verified_trace(
    prompt: str,
    rag_chunks: list[str],
    blueprint: dict[str, Any],
    audit: dict[str, Any],
    loop_rounds: int,
    model_used: str,
) -> dict[str, Any]:
    """Persist a verified compile-ready hardware+firmware trace as a ChatML SFT example."""
    FINETUNE_DATA_DIR.mkdir(parents=True, exist_ok=True)

    user_msg = (
        f"HARDWARE REQUEST:\n{prompt}\n\n"
        f"VERIFIED DATASHEET & PINOUT RAG CONTEXT:\n" + "\n".join(rag_chunks) + "\n\n"
        "Return strict JSON matching the AiEco-SLM build schema."
    )
    assistant_payload = {
        "title": blueprint.get("title", "Custom Device"),
        "subtitle": blueprint.get("subtitle", ""),
        "mcu": blueprint.get("mcu", ""),
        "board_env": blueprint.get("board_env", "esp32-c3-devkitm-1"),
        "bom": blueprint.get("bom", []),
        "pins": blueprint.get("pins", {}),
        "nets": blueprint.get("nets", []),
        "platformio_ini": blueprint.get("platformio_ini", ""),
        "firmware_code": blueprint.get("firmware_code", ""),
        "telemetry": blueprint.get("telemetry", []),
    }

    trace_id = hashlib.sha256(
        (prompt + "|" + str(blueprint.get("firmware_code", ""))).encode("utf-8")
    ).hexdigest()[:12]

    record = {
        "trace_id": trace_id,
        "timestamp": datetime.now(timezone.utc).isoformat(),
        "model": model_used,
        "loop_rounds": loop_rounds,
        "score": audit.get("score", 0),
        "messages": [
            {"role": "system", "content": DOMAIN_TUNED_SYSTEM_PROMPT},
            {"role": "user", "content": user_msg},
            {"role": "assistant", "content": json.dumps(assistant_payload, indent=2)},
        ],
    }

    existing_ids: set[str] = set()
    if VERIFIED_TRACES_FILE.exists():
        with VERIFIED_TRACES_FILE.open("r", encoding="utf-8") as f:
            for line in f:
                if line.strip():
                    try:
                        existing_ids.add(json.loads(line).get("trace_id", ""))
                    except json.JSONDecodeError:
                        continue

    appended = False
    if trace_id not in existing_ids:
        with VERIFIED_TRACES_FILE.open("a", encoding="utf-8") as f:
            f.write(json.dumps(record, ensure_ascii=False) + "\n")
        appended = True

    return {
        "saved": appended,
        "trace_id": trace_id,
        "file": str(VERIFIED_TRACES_FILE),
        "verified_trace_count": _count_jsonl_lines(VERIFIED_TRACES_FILE),
    }


def get_finetune_stats() -> dict[str, Any]:
    return {
        "verified_traces_file": str(VERIFIED_TRACES_FILE),
        "verified_trace_count": _count_jsonl_lines(VERIFIED_TRACES_FILE),
        "base_train_count": _count_jsonl_lines(TRAIN_DATASET_FILE),
        "ready_for_lora": (_count_jsonl_lines(VERIFIED_TRACES_FILE) + _count_jsonl_lines(TRAIN_DATASET_FILE)) > 0,
    }
