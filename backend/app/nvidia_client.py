"""NVIDIA NIM OpenAI-compatible SLM & Domain-Tuned Firmware Client."""

from __future__ import annotations

import json
import os
import re
from typing import Any

import httpx

NVIDIA_DEFAULT_BASE_URL = "https://integrate.api.nvidia.com/v1"

CURATED_NVIDIA_MODELS: list[dict[str, str]] = [
    {
        "id": "meta/llama-3.1-8b-instruct",
        "label": "Llama 3.1 8B Instruct (Fast SLM)",
        "tier": "SLM • Fast",
        "best_for": "Fast schematic JSON synthesis, BOM extraction & interactive iteration",
    },
    {
        "id": "qwen/qwen2.5-coder-32b-instruct",
        "label": "Qwen 2.5 Coder 32B Instruct (Firmware Specialist)",
        "tier": "Coder • High Precision",
        "best_for": "Multi-peripheral PlatformIO C++/HAL firmware & register-level drivers",
    },
    {
        "id": "meta/llama-3.2-3b-instruct",
        "label": "Llama 3.2 3B Instruct (Edge SLM)",
        "tier": "SLM • Ultra-Light",
        "best_for": "Low-latency local-equivalent SLM baselines & LoRA parity testing",
    },
    {
        "id": "microsoft/phi-4-mini-instruct",
        "label": "Phi-4 Mini Instruct (Reasoning SLM)",
        "tier": "SLM • Compact",
        "best_for": "Structured pin constraints & ERC math reasoning",
    },
    {
        "id": "qwen/qwen3-coder-480b-a35b-instruct",
        "label": "Qwen 3 Coder 480B A35B (Complex Synthesis)",
        "tier": "MoE Coder",
        "best_for": "Complex multi-bus RTOS / DMA firmware generation",
    },
    {
        "id": "meta/llama-3.3-70b-instruct",
        "label": "Llama 3.3 70B Instruct",
        "tier": "Reference LLM",
        "best_for": "Complex system architecture & cross-verification",
    },
]

# Embedded Firmware Fine-Tuning System Instruction + Few-Shot Domain Alignment
DOMAIN_TUNED_SYSTEM_PROMPT = """You are AiEco-SLM, a domain-tuned embedded systems & hardware engineering copilot.
You MUST ground every pin assignment, I2C address, voltage rail, and PlatformIO library strictly against the VERIFIED DATASHEET CHUNKS provided in context.

STRICT HARDWARE & FIRMWARE RULES:
1. Never invent pin names or non-existent libraries. Use ONLY headers and lib_deps from the verified chunks or standard Arduino/PlatformIO core (Arduino.h, Wire.h, SPI.h).
2. Always call Wire.begin(PIN_SDA, PIN_SCL) explicitly on ESP32/ESP32-C3/ESP32-S3, or Wire.setSDA(pin); Wire.setSCL(pin); Wire.begin(); on RP2040.
3. For Sensirion SCD41, ALWAYS call stopPeriodicMeasurement(); delay(500); before startPeriodicMeasurement(), and check getDataReadyFlag().
4. For 3.3V sensors (SHT40, ICM-42688-P, INA228, SCD41 on 3.3V MCU), ensure 4.7 kOhm I2C pull-ups go to 3.3V.
5. Output STRICT valid JSON matching the exact schema requested with no markdown wrapper unless code blocks inside JSON strings are escaped cleanly.

FEW-SHOT DOMAIN PATTERN (CO2 Node Example):
Prompt: "ESP32-C3 CO2 sensor with SCD41 and SSD1306 OLED"
Expected Key Structure:
- title: concise device name
- board_env: "esp32-c3-devkitm-1"
- pins: {"SDA": "GPIO6", "SCL": "GPIO7", "LED_STATUS": "GPIO8"}
- firmware_code: valid C++ with #include <Arduino.h>, Wire.begin(PIN_I2C_SDA, PIN_I2C_SCL), scd4x.stopPeriodicMeasurement(), OLED display.display()
"""


def resolve_api_key(override_key: str | None = None) -> str:
    candidate = (override_key or os.getenv("NVIDIA_API_KEY") or "").strip()
    if candidate in {"", "nvapi-your-key-here", "YOUR_KEY_HERE"}:
        return ""
    return candidate


def _extract_json_block(raw_text: str) -> dict[str, Any] | None:
    """Robustly parse raw JSON or markdown-fenced JSON from SLM completions."""
    cleaned = raw_text.strip()
    if cleaned.startswith("```"):
        cleaned = re.sub(r"^```(?:json)?\s*", "", cleaned, flags=re.IGNORECASE)
        cleaned = re.sub(r"\s*```$", "", cleaned)
    try:
        data = json.loads(cleaned)
        return data if isinstance(data, dict) else None
    except json.JSONDecodeError:
        match = re.search(r"\{[\s\S]*\}", cleaned)
        if match:
            try:
                data = json.loads(match.group(0))
                return data if isinstance(data, dict) else None
            except json.JSONDecodeError:
                return None
    return None


async def fetch_nvidia_models(api_key: str | None = None) -> dict[str, Any]:
    """Query live /v1/models on NVIDIA NIM if key is available, plus curated SLM presets."""
    key = resolve_api_key(api_key)
    base_url = os.getenv("NVIDIA_BASE_URL", NVIDIA_DEFAULT_BASE_URL).rstrip("/")
    live_ids: list[str] = []
    live_connected = False
    error_note: str | None = None

    if key:
        try:
            async with httpx.AsyncClient(timeout=10.0) as client:
                resp = await client.get(
                    f"{base_url}/models",
                    headers={"Authorization": f"Bearer {key}"},
                )
                if resp.status_code == 200:
                    payload = resp.json()
                    live_ids = [m["id"] for m in payload.get("data", []) if isinstance(m, dict) and "id" in m]
                    live_connected = True
                else:
                    error_note = f"NVIDIA API returned HTTP {resp.status_code}"
        except Exception as exc:
            error_note = str(exc)

    return {
        "base_url": base_url,
        "has_api_key": bool(key),
        "live_connected": live_connected,
        "curated_models": CURATED_NVIDIA_MODELS,
        "live_model_count": len(live_ids),
        "live_sample_ids": live_ids[:30],
        "error": error_note,
    }


async def generate_with_nvidia_slm(
    prompt: str,
    model: str,
    rag_chunks: list[str],
    fallback_blueprint: dict[str, Any],
    api_key: str | None = None,
) -> tuple[dict[str, Any], dict[str, Any]]:
    """Invoke NVIDIA NIM OpenAI-compatible SLM with datasheet RAG context and schema synthesis."""
    key = resolve_api_key(api_key)
    base_url = os.getenv("NVIDIA_BASE_URL", NVIDIA_DEFAULT_BASE_URL).rstrip("/")

    if not key:
        # Clean deterministic grounded synthesis mode when no key is set yet
        blueprint = dict(fallback_blueprint)
        blueprint["prompt"] = prompt
        meta = {
            "provider": "grounded-local-blueprint",
            "model": model,
            "live_inference": False,
            "reason": "Set NVIDIA_API_KEY in backend/.env or Studio Key Drawer for live NVIDIA NIM generation.",
            "rag_chunks_used": len(rag_chunks),
        }
        return blueprint, meta

    user_message = f"""HARDWARE REQUEST:
{prompt}

VERIFIED DATASHEET & PINOUT RAG CONTEXT:
{chr(10).join(rag_chunks)}

OUTPUT SCHEMA (return single valid JSON object only):
{{
  "title": "Short hardware device title",
  "subtitle": "Key IC + Sensor + Interface summary",
  "mcu": "Primary MCU part number",
  "board_env": "platformio board id (e.g. esp32-c3-devkitm-1, pico, genericSTM32F405RG)",
  "bom": [
    {{"ref": "U1", "part_number": "...", "name": "...", "qty": 1, "package": "..."}}
  ],
  "pins": {{"SDA": "...", "SCL": "...", "STATUS_LED": "..."}},
  "nets": [
    {{"name": "3V3", "voltage": "3.3V", "nodes": ["U1.3V3", "U2.VDD"]}}
  ],
  "platformio_ini": "complete platformio.ini text",
  "firmware_code": "complete compilable main.cpp C++ firmware using exact pins and RAG libraries",
  "telemetry": ["line 1 simulated serial output", "line 2"]
}}"""

    try:
        async with httpx.AsyncClient(timeout=45.0) as client:
            resp = await client.post(
                f"{base_url}/chat/completions",
                headers={
                    "Authorization": f"Bearer {key}",
                    "Content-Type": "application/json",
                },
                json={
                    "model": model,
                    "messages": [
                        {"role": "system", "content": DOMAIN_TUNED_SYSTEM_PROMPT},
                        {"role": "user", "content": user_message},
                    ],
                    "temperature": 0.2,
                    "top_p": 0.9,
                    "max_tokens": 2200,
                },
            )

        if resp.status_code != 200:
            blueprint = dict(fallback_blueprint)
            blueprint["prompt"] = prompt
            return blueprint, {
                "provider": "grounded-fallback-after-http-error",
                "model": model,
                "live_inference": False,
                "http_status": resp.status_code,
                "reason": resp.text[:280],
                "rag_chunks_used": len(rag_chunks),
            }

        completion = resp.json()
        content = completion["choices"][0]["message"]["content"]
        parsed = _extract_json_block(content)

        if not parsed:
            blueprint = dict(fallback_blueprint)
            blueprint["prompt"] = prompt
            return blueprint, {
                "provider": "grounded-fallback-json-repair",
                "model": model,
                "live_inference": True,
                "reason": "SLM response could not be parsed cleanly; preserved grounded template.",
                "raw_preview": content[:220],
                "rag_chunks_used": len(rag_chunks),
            }

        merged = dict(fallback_blueprint)
        merged["prompt"] = prompt
        for field in ("title", "subtitle", "mcu", "board_env", "bom", "pins", "nets", "platformio_ini", "firmware_code", "telemetry"):
            val = parsed.get(field)
            if val:
                merged[field] = val

        usage = completion.get("usage", {})
        return merged, {
            "provider": "nvidia-nim-live",
            "model": model,
            "live_inference": True,
            "usage": usage,
            "rag_chunks_used": len(rag_chunks),
        }
    except Exception as exc:
        blueprint = dict(fallback_blueprint)
        blueprint["prompt"] = prompt
        return blueprint, {
            "provider": "grounded-fallback-exception",
            "model": model,
            "live_inference": False,
            "reason": str(exc),
            "rag_chunks_used": len(rag_chunks),
        }


async def autofix_firmware_with_nvidia(
    code: str,
    target_board: str,
    diagnostics: dict[str, Any],
    rag_chunks: list[str],
    model: str = "qwen/qwen2.5-coder-32b-instruct",
    api_key: str | None = None,
) -> dict[str, Any]:
    """Repair firmware issues reported by the deterministic static pin & compiler verifier."""
    key = resolve_api_key(api_key)
    base_url = os.getenv("NVIDIA_BASE_URL", NVIDIA_DEFAULT_BASE_URL).rstrip("/")

    if not key:
        return {
            "fixed": False,
            "code": code,
            "message": "Provide NVIDIA_API_KEY in Studio Key Drawer or .env to run SLM auto-fix.",
        }

    issues_text = json.dumps(diagnostics, indent=2)
    repair_prompt = f"""Fix all errors and warnings in this {target_board} firmware without inventing unknown libraries.
Keep hardware pins consistent with VERIFIED DATASHEETS.

VERIFIED DATASHEETS:
{chr(10).join(rag_chunks)}

STATIC VERIFIER DIAGNOSTICS:
{issues_text}

CURRENT FIRMWARE CODE:
```cpp
{code}
```

Return ONLY the complete corrected C++ source code inside ```cpp ... ```."""

    try:
        async with httpx.AsyncClient(timeout=40.0) as client:
            resp = await client.post(
                f"{base_url}/chat/completions",
                headers={"Authorization": f"Bearer {key}", "Content-Type": "application/json"},
                json={
                    "model": model,
                    "messages": [
                        {"role": "system", "content": DOMAIN_TUNED_SYSTEM_PROMPT},
                        {"role": "user", "content": repair_prompt},
                    ],
                    "temperature": 0.1,
                    "max_tokens": 1800,
                },
            )
        if resp.status_code != 200:
            return {"fixed": False, "code": code, "message": f"NVIDIA HTTP {resp.status_code}: {resp.text[:200]}"}

        content = resp.json()["choices"][0]["message"]["content"]
        match = re.search(r"```(?:cpp|c\+\+|c)?\s*([\s\S]*?)```", content)
        repaired = match.group(1).strip() if match else content.strip()
        return {"fixed": True, "code": repaired, "message": f"Patched cleanly with {model}."}
    except Exception as exc:
        return {"fixed": False, "code": code, "message": str(exc)}
