"""NVIDIA NIM OpenAI-compatible SLM, Chat Copilot, & Domain-Tuned Firmware Client."""

from __future__ import annotations

import json
import os
import re
import time
from typing import Any

import httpx

NVIDIA_DEFAULT_BASE_URL = "https://integrate.api.nvidia.com/v1"
DEFAULT_ACTIVE_MODEL = "meta/llama-3.3-70b-instruct"

CURATED_NVIDIA_MODELS: list[dict[str, str]] = [
    {
        "id": "meta/llama-3.3-70b-instruct",
        "label": "Llama 3.3 70B Instruct (Recommended Live)",
        "tier": "NIM • General + Hardware",
        "best_for": "Reliable schematic JSON, datasheet Q&A & firmware synthesis",
    },
    {
        "id": "qwen/qwen3-coder-480b-a35b-instruct",
        "label": "Qwen 3 Coder 480B A35B (Firmware Coder)",
        "tier": "MoE Coder",
        "best_for": "Complex PlatformIO C++/HAL, RTOS & register-level drivers",
    },
    {
        "id": "deepseek-ai/deepseek-r1",
        "label": "DeepSeek R1 (Circuit Reasoning)",
        "tier": "Reasoning",
        "best_for": "Step-by-step circuit analysis, power budgets & debugging",
    },
    {
        "id": "nvidia/llama-3.1-nemotron-70b-instruct",
        "label": "NVIDIA Nemotron 70B Instruct",
        "tier": "NVIDIA Tuned",
        "best_for": "Structured technical specs & datasheet verification",
    },
    {
        "id": "meta/llama-3.2-3b-instruct",
        "label": "Llama 3.2 3B Instruct (Edge SLM)",
        "tier": "SLM • Compact",
        "best_for": "Compact 3B baseline & edge inference comparisons",
    },
]

# Embedded Firmware Fine-Tuning System Instruction + Few-Shot Domain Alignment
DOMAIN_TUNED_SYSTEM_PROMPT = """You are AiEco-SLM, an electronics engineering and embedded firmware copilot.
You MUST ground every pin assignment, I2C address, voltage rail, and PlatformIO library strictly against the VERIFIED DATASHEET CHUNKS provided in context.

STRICT HARDWARE & FIRMWARE RULES:
1. Never invent pin names, datasheet specs, or non-existent libraries. Use ONLY headers and lib_deps from the verified chunks or standard Arduino/PlatformIO core (Arduino.h, Wire.h, SPI.h).
2. Always call Wire.begin(PIN_SDA, PIN_SCL) explicitly on ESP32/ESP32-C3/ESP32-S3, or Wire.setSDA(pin); Wire.setSCL(pin); Wire.begin(); on RP2040.
3. For Sensirion SCD41, ALWAYS call stopPeriodicMeasurement(); delay(500); before startPeriodicMeasurement(), and check getDataReadyFlag().
4. For 3.3V sensors (SHT40, BME280, MPU-6050, ICM-42688-P, INA228, SCD41 on 3.3V MCU), ensure 4.7 kOhm I2C pull-ups go to 3.3V, and warn whenever connecting 5V outputs (like HC-SR04 ECHO or 5V I2C Arduino Uno) to 3.3V GPIOs.
5. Output STRICT valid JSON matching the exact schema requested when generating builds.
"""

CHAT_SYSTEM_PROMPT = """You are AiEco Copilot, a real electronics, circuit-analysis, datasheet, and embedded-firmware engineering assistant.
Rules:
1. Base pin numbers, I2C addresses, voltage limits, currents, and libraries strictly on the VERIFIED DATASHEET CONTEXT and ACTIVE CIRCUIT WORKSPACE provided below, plus standard electrical engineering physics (Ohm's law, Kirchhoff's laws, thermal R_thetaJA calculations, RC time constants, logic-level limits).
2. Cite verified datasheet chunks inline where relevant (e.g. [ADS1115], [PDF ...]).
3. If an exact specification is not present in the context and you cannot compute it reliably from first principles, state explicitly what datasheet parameter the student must check before wiring hardware. Never fabricate ratings or claim physical/SPICE verification that has not been run.
4. Keep explanations practical, concise, and mathematically explicit so electrical engineering students can verify every number on their bench."""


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


def _is_chat_candidate_id(model_id: str) -> bool:
    low = model_id.lower()
    excluded = ("embed", "rerank", "reward", "guard", "vision", "parse", "ocr", "flux", "sdxl", "audio", "whisper", "neva", "paligemma")
    return not any(tok in low for tok in excluded)


async def _fetch_live_chat_ids(client: httpx.AsyncClient, base_url: str, key: str) -> list[str]:
    try:
        resp = await client.get(
            f"{base_url}/models",
            headers={"Authorization": f"Bearer {key}"},
            timeout=10.0,
        )
        if resp.status_code != 200:
            return []
        payload = resp.json()
        return [
            m["id"]
            for m in payload.get("data", [])
            if isinstance(m, dict) and isinstance(m.get("id"), str) and _is_chat_candidate_id(m["id"])
        ]
    except Exception:
        return []


def _pick_live_fallback_model(live_ids: list[str], failed_model: str) -> str | None:
    preferred = [
        "meta/llama-3.3-70b-instruct",
        "qwen/qwen3-coder-480b-a35b-instruct",
        "nvidia/llama-3.1-nemotron-70b-instruct",
        "deepseek-ai/deepseek-r1",
        "meta/llama-3.1-70b-instruct",
        "mistralai/mistral-large-2-instruct",
    ]
    for cand in preferred:
        if cand != failed_model and cand in live_ids:
            return cand
    for mid in live_ids:
        if mid != failed_model and ("instruct" in mid.lower() or "coder" in mid.lower() or "llama" in mid.lower() or "qwen" in mid.lower()):
            return mid
    return next((mid for mid in live_ids if mid != failed_model), None)


async def _post_chat_with_live_fallback(
    *,
    base_url: str,
    key: str,
    model: str,
    messages: list[dict[str, str]],
    temperature: float,
    max_tokens: int,
    top_p: float = 0.9,
    timeout: float = 45.0,
) -> tuple[httpx.Response, str]:
    """Call /chat/completions; if model slug is deprecated (404/410), auto-resolve an active NIM model once."""
    active_model = model.strip() or DEFAULT_ACTIVE_MODEL
    headers = {"Authorization": f"Bearer {key}", "Content-Type": "application/json"}
    async with httpx.AsyncClient(timeout=timeout) as client:
        resp = await client.post(
            f"{base_url}/chat/completions",
            headers=headers,
            json={
                "model": active_model,
                "messages": messages,
                "temperature": temperature,
                "top_p": top_p,
                "max_tokens": max_tokens,
            },
        )
        if resp.status_code in (400, 404, 410):
            live_ids = await _fetch_live_chat_ids(client, base_url, key)
            fallback_model = _pick_live_fallback_model(live_ids, active_model)
            if fallback_model:
                active_model = fallback_model
                resp = await client.post(
                    f"{base_url}/chat/completions",
                    headers=headers,
                    json={
                        "model": active_model,
                        "messages": messages,
                        "temperature": temperature,
                        "top_p": top_p,
                        "max_tokens": max_tokens,
                    },
                )
        return resp, active_model


async def fetch_nvidia_models(api_key: str | None = None) -> dict[str, Any]:
    """Query live /v1/models on NVIDIA NIM if key is available, plus curated active presets."""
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
                    live_ids = [
                        m["id"]
                        for m in payload.get("data", [])
                        if isinstance(m, dict) and isinstance(m.get("id"), str) and _is_chat_candidate_id(m["id"])
                    ]
                    live_connected = True
                else:
                    error_note = f"NVIDIA API returned HTTP {resp.status_code}: {resp.text[:160]}"
        except Exception as exc:
            error_note = str(exc)

    merged_models = list(CURATED_NVIDIA_MODELS)
    if live_ids:
        curated_ids = {m["id"] for m in merged_models}
        live_set = set(live_ids)
        merged_models = [
            {
                **m,
                "tier": f"{m['tier']} • Verified Live" if m["id"] in live_set else f"{m['tier']} • Unlisted",
            }
            for m in merged_models
        ]
        # Append up to 12 additional live NIM instruct/coder models directly from NVIDIA catalog
        extras = [
            mid
            for mid in live_ids
            if mid not in curated_ids
            and any(k in mid.lower() for k in ("llama", "qwen", "nemotron", "mistral", "deepseek", "phi"))
        ][:12]
        for eid in extras:
            merged_models.append(
                {
                    "id": eid,
                    "label": eid,
                    "tier": "NIM Live Catalog",
                    "best_for": "Live model discovered directly from integrate.api.nvidia.com/v1/models",
                }
            )

    return {
        "base_url": base_url,
        "has_api_key": bool(key),
        "live_connected": live_connected,
        "curated_models": merged_models,
        "live_model_count": len(live_ids),
        "live_sample_ids": live_ids[:40],
        "error": error_note,
    }


async def test_nvidia_chat_model(model: str = DEFAULT_ACTIVE_MODEL, api_key: str | None = None) -> dict[str, Any]:
    """Send a minimal real /chat/completions ping to verify inference credits & model availability."""
    key = resolve_api_key(api_key)
    base_url = os.getenv("NVIDIA_BASE_URL", NVIDIA_DEFAULT_BASE_URL).rstrip("/")
    if not key:
        return {
            "ok": False,
            "requested_model": model,
            "active_model": model,
            "http_status": None,
            "latency_ms": 0,
            "error": "No NVIDIA_API_KEY configured in backend/.env or browser session.",
        }

    t0 = time.perf_counter()
    try:
        resp, active_model = await _post_chat_with_live_fallback(
            base_url=base_url,
            key=key,
            model=model,
            messages=[{"role": "user", "content": "Reply with exactly: OK"}],
            temperature=0.0,
            max_tokens=10,
            timeout=25.0,
        )
        latency_ms = round((time.perf_counter() - t0) * 1000)
        if resp.status_code != 200:
            return {
                "ok": False,
                "requested_model": model,
                "active_model": active_model,
                "http_status": resp.status_code,
                "latency_ms": latency_ms,
                "error": f"NVIDIA HTTP {resp.status_code}: {resp.text[:240]}",
            }
        data = resp.json()
        sample = ((data.get("choices") or [{}])[0].get("message") or {}).get("content", "").strip()
        return {
            "ok": True,
            "requested_model": model,
            "active_model": active_model,
            "http_status": 200,
            "latency_ms": latency_ms,
            "sample_reply": sample[:80],
            "usage": data.get("usage"),
        }
    except Exception as exc:
        return {
            "ok": False,
            "requested_model": model,
            "active_model": model,
            "http_status": None,
            "latency_ms": round((time.perf_counter() - t0) * 1000),
            "error": str(exc),
        }


async def chat_with_nvidia_slm(
    *,
    messages: list[dict[str, str]],
    model: str = DEFAULT_ACTIVE_MODEL,
    rag_chunks: list[str] | None = None,
    active_blueprint: dict[str, Any] | None = None,
    api_key: str | None = None,
) -> dict[str, Any]:
    """Live multi-turn electronics & datasheet-grounded AI chat strictly using NVIDIA NIM."""
    key = resolve_api_key(api_key)
    base_url = os.getenv("NVIDIA_BASE_URL", NVIDIA_DEFAULT_BASE_URL).rstrip("/")

    if not key:
        return {
            "ok": False,
            "live_inference": False,
            "model": model,
            "http_status": 401,
            "reply": None,
            "error": "No NVIDIA_API_KEY configured. Open the API Key drawer (or backend/.env) to connect the real AI model.",
            "rag_context": rag_chunks or [],
        }

    context_blocks: list[str] = [CHAT_SYSTEM_PROMPT]
    if rag_chunks:
        context_blocks.append("VERIFIED COMPONENT & PDF DATASHEET CONTEXT:\n" + "\n\n".join(rag_chunks))
    if active_blueprint:
        bp_summary = {
            "title": active_blueprint.get("title"),
            "mcu": active_blueprint.get("mcu"),
            "board_env": active_blueprint.get("board_env"),
            "pins": active_blueprint.get("pins"),
            "bom": active_blueprint.get("bom"),
            "nets": active_blueprint.get("nets"),
            "firmware_excerpt": str(active_blueprint.get("firmware_code") or "")[:1800],
        }
        context_blocks.append("ACTIVE WORKBENCH DESIGN:\n" + json.dumps(bp_summary, indent=2))

    api_messages: list[dict[str, str]] = [{"role": "system", "content": "\n\n".join(context_blocks)}]
    for m in messages[-12:]:
        role = m.get("role", "user")
        if role not in ("user", "assistant"):
            continue
        content = str(m.get("content", "")).strip()
        if content:
            api_messages.append({"role": role, "content": content[:4000]})

    try:
        resp, active_model = await _post_chat_with_live_fallback(
            base_url=base_url,
            key=key,
            model=model,
            messages=api_messages,
            temperature=0.25,
            max_tokens=1400,
            timeout=45.0,
        )
        if resp.status_code != 200:
            return {
                "ok": False,
                "live_inference": False,
                "model": active_model,
                "http_status": resp.status_code,
                "reply": None,
                "error": f"NVIDIA NIM returned HTTP {resp.status_code}: {resp.text[:280]}",
                "rag_context": rag_chunks or [],
            }

        payload = resp.json()
        reply_text = ((payload.get("choices") or [{}])[0].get("message") or {}).get("content", "").strip()
        if not reply_text:
            return {
                "ok": False,
                "live_inference": False,
                "model": active_model,
                "http_status": 502,
                "reply": None,
                "error": "NVIDIA NIM returned an empty response body.",
                "rag_context": rag_chunks or [],
            }

        return {
            "ok": True,
            "live_inference": True,
            "model": active_model,
            "http_status": 200,
            "reply": reply_text,
            "usage": payload.get("usage"),
            "rag_context": rag_chunks or [],
        }
    except Exception as exc:
        return {
            "ok": False,
            "live_inference": False,
            "model": model,
            "http_status": None,
            "reply": None,
            "error": str(exc),
            "rag_context": rag_chunks or [],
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
        blueprint = dict(fallback_blueprint)
        blueprint["prompt"] = prompt
        return blueprint, {
            "provider": "grounded-preset-no-key",
            "model": model,
            "live_inference": False,
            "reason": "Set NVIDIA_API_KEY in backend/.env or the API Key drawer to synthesize with live NVIDIA NIM.",
            "rag_chunks_used": len(rag_chunks),
        }

    user_message = f"""HARDWARE REQUEST:
{prompt}

VERIFIED DATASHEET & PINOUT RAG CONTEXT:
{chr(10).join(rag_chunks)}

OUTPUT SCHEMA (return single valid JSON object only):
{{
  "title": "Short hardware device title",
  "subtitle": "Key IC + Sensor + Interface summary",
  "mcu": "Primary MCU part number",
  "board_env": "platformio board id (e.g. esp32-c3-devkitm-1, pico, uno, genericSTM32F405RG)",
  "bom": [
    {{"ref": "U1", "part_number": "...", "name": "...", "qty": 1, "package": "..."}}
  ],
  "pins": {{"SDA": "...", "SCL": "...", "STATUS_LED": "..."}},
  "nets": [
    {{"name": "3V3", "voltage": "3.3V", "nodes": ["U1.3V3", "U2.VDD"]}}
  ],
  "platformio_ini": "complete platformio.ini text",
  "firmware_code": "complete compilable main.cpp C++ firmware using exact pins and RAG libraries",
  "telemetry": ["sample expected serial frame"]
}}"""

    try:
        resp, active_model = await _post_chat_with_live_fallback(
            base_url=base_url,
            key=key,
            model=model,
            messages=[
                {"role": "system", "content": DOMAIN_TUNED_SYSTEM_PROMPT},
                {"role": "user", "content": user_message},
            ],
            temperature=0.2,
            max_tokens=2200,
            timeout=45.0,
        )

        if resp.status_code != 200:
            blueprint = dict(fallback_blueprint)
            blueprint["prompt"] = prompt
            return blueprint, {
                "provider": "grounded-fallback-after-http-error",
                "model": active_model,
                "live_inference": False,
                "http_status": resp.status_code,
                "reason": f"NVIDIA HTTP {resp.status_code}: {resp.text[:240]}",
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
                "model": active_model,
                "live_inference": False,
                "reason": "SLM response could not be parsed cleanly into schema JSON; preserved grounded template.",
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
            "model": active_model,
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
    model: str = DEFAULT_ACTIVE_MODEL,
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
        resp, active_model = await _post_chat_with_live_fallback(
            base_url=base_url,
            key=key,
            model=model,
            messages=[
                {"role": "system", "content": DOMAIN_TUNED_SYSTEM_PROMPT},
                {"role": "user", "content": repair_prompt},
            ],
            temperature=0.1,
            max_tokens=1800,
            timeout=40.0,
        )
        if resp.status_code != 200:
            return {"fixed": False, "code": code, "message": f"NVIDIA HTTP {resp.status_code}: {resp.text[:200]}"}

        content = resp.json()["choices"][0]["message"]["content"]
        match = re.search(r"```(?:cpp|c\+\+|c)?\s*([\s\S]*?)```", content)
        repaired = match.group(1).strip() if match else content.strip()
        return {"fixed": True, "code": repaired, "message": f"Patched cleanly with {active_model}."}
    except Exception as exc:
        return {"fixed": False, "code": code, "message": str(exc)}
