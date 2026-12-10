"""Generate ChatML/ShareGPT SFT JSONL datasets from verified component datasheets & device blueprints."""

from __future__ import annotations

import json
import sys
from pathlib import Path

ROOT_DIR = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT_DIR / "backend"))

from app.nvidia_client import DOMAIN_TUNED_SYSTEM_PROMPT  # noqa: E402
from app.presets import DEVICE_TEMPLATES, EXTRA_TEMPLATE_METADATA, get_template_blueprint  # noqa: E402
from app.rag_store import COMPONENTS, retrieve_relevant_components  # noqa: E402


def _make_record(user_text: str, assistant_text: str) -> dict:
    return {
        "messages": [
            {"role": "system", "content": DOMAIN_TUNED_SYSTEM_PROMPT},
            {"role": "user", "content": user_text},
            {"role": "assistant", "content": assistant_text},
        ]
    }


def build_samples() -> list[dict]:
    samples: list[dict] = []

    # 1. Full hardware blueprint -> grounded JSON + firmware examples across all 20 templates
    all_ids = [t["id"] for t in DEVICE_TEMPLATES] + [e["id"] for e in EXTRA_TEMPLATE_METADATA]
    for tid in all_ids:
        bp = get_template_blueprint(tid)
        rag_hits = retrieve_relevant_components(bp["prompt"], top_k=5)
        chunks = "\n".join(c.to_rag_chunk() for c in rag_hits)
        user_msg = (
            f"HARDWARE REQUEST:\n{bp['prompt']}\n\n"
            f"VERIFIED DATASHEET & PINOUT RAG CONTEXT:\n{chunks}\n\n"
            "Return strict JSON matching the AiEco-SLM build schema."
        )
        assistant_payload = {
            "title": bp["title"],
            "subtitle": bp["subtitle"],
            "mcu": bp["mcu"],
            "board_env": bp["board_env"],
            "bom": bp["bom"],
            "pins": bp["pins"],
            "nets": bp["nets"],
            "platformio_ini": bp["platformio_ini"],
            "firmware_code": bp["firmware_code"],
            "telemetry": bp["telemetry"],
        }
        samples.append(_make_record(user_msg, json.dumps(assistant_payload, indent=2)))

    # 2. Component wiring & firmware code-fix samples for each indexed IC/sensor
    for comp in COMPONENTS:
        chunk = comp.to_rag_chunk()
        for board_name, snippet in comp.code_snippets.items():
            if not snippet.strip() or snippet.strip().startswith("// Use"):
                continue
            wiring_lines = "\n".join(
                f"- {w['signal']}: {w['target']}" for w in comp.wiring.get(board_name, [])
            )
            user_msg = (
                f"Generate verified initialization firmware and wiring for {comp.name} ({comp.part_number}) "
                f"targeting {board_name}.\n\nVERIFIED DATASHEET CHUNK:\n{chunk}"
            )
            assistant_msg = (
                f"### Verified Wiring ({board_name})\n{wiring_lines}\n\n"
                f"### PlatformIO Library\n`{comp.library_name}`\n\n"
                f"### Firmware\n```cpp\n{snippet}\n```"
            )
            samples.append(_make_record(user_msg, assistant_msg))

        # 3. Electrical mistake / DRC prevention pairs
        for mistake in comp.common_mistakes:
            user_msg = (
                f"Review hardware risk for {comp.part_number}: {mistake['title']}.\n"
                f"CONTEXT:\n{chunk}"
            )
            dos = "; ".join(comp.rules_do)
            assistant_msg = (
                f"Diagnostic Finding: {mistake['detail']}\n"
                f"Verified Mitigation Rules: {dos}"
            )
            samples.append(_make_record(user_msg, assistant_msg))

    return samples


def main() -> None:
    out_dir = Path(__file__).resolve().parent / "data"
    out_dir.mkdir(parents=True, exist_ok=True)
    samples = build_samples()

    # Merge any verified Build -> Test -> Repair traces captured interactively
    verified_file = out_dir / "verified_loop_traces.jsonl"
    if verified_file.exists():
        with verified_file.open("r", encoding="utf-8") as vf:
            for line in vf:
                if line.strip():
                    try:
                        rec = json.loads(line)
                        if "messages" in rec:
                            samples.append({"messages": rec["messages"]})
                    except json.JSONDecodeError:
                        continue

    split_idx = max(1, int(len(samples) * 0.85))
    train_rows = samples[:split_idx]
    eval_rows = samples[split_idx:] or samples[-2:]

    train_path = out_dir / "embedded_slm_train.jsonl"
    eval_path = out_dir / "embedded_slm_eval.jsonl"

    with train_path.open("w", encoding="utf-8") as f:
        for row in train_rows:
            f.write(json.dumps(row, ensure_ascii=False) + "\n")

    with eval_path.open("w", encoding="utf-8") as f:
        for row in eval_rows:
            f.write(json.dumps(row, ensure_ascii=False) + "\n")

    print(f"Generated {len(train_rows)} train rows -> {train_path}")
    print(f"Generated {len(eval_rows)} eval rows  -> {eval_path}")


if __name__ == "__main__":
    main()
