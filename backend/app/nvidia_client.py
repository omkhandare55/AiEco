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


_VERIFIED_WORKING_MODEL: str | None = None


def _extract_message_text(payload: dict[str, Any]) -> str:
    """Safely extract text from OpenAI-compatible NIM payload even when content is JSON null."""
    msg = (payload.get("choices") or [{}])[0].get("message") or {}
    content = msg.get("content")
    if isinstance(content, str) and content.strip():
        return content.strip()
    reasoning = msg.get("reasoning_content")
    if isinstance(reasoning, str) and reasoning.strip():
        return reasoning.strip()
    return ""


def _extract_json_block(raw_text: str | None) -> dict[str, Any] | None:
    """Robustly parse raw JSON or markdown-fenced JSON from SLM completions."""
    if not raw_text or not isinstance(raw_text, str):
        return None
    cleaned = re.sub(r"<think>[\s\S]*?</think>", "", raw_text, flags=re.IGNORECASE).strip()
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
    excluded = (
        "embed",
        "rerank",
        "reward",
        "guard",
        "vision",
        "parse",
        "ocr",
        "flux",
        "sdxl",
        "audio",
        "whisper",
        "neva",
        "paligemma",
        "starcoder",
        "codellama",
        "deplot",
        "kosmos",
    )
    return not any(tok in low for tok in excluded)


def _score_live_chat_model(model_id: str) -> tuple[int, str]:
    low = model_id.lower()
    score = 0
    if "instruct" in low or "chat" in low or "-it" in low or "a3b" in low:
        score += 42
    if "qwen" in low:
        score += 36
    if "llama-3.3" in low or "llama-4" in low or "llama-3.1" in low or "llama-3.2" in low:
        score += 34
    elif "llama" in low:
        score += 24
    if "mistral-large" in low or "mistral" in low:
        score += 30
    if "nemotron" in low:
        score += 28
    if "gemma" in low or "phi" in low:
        score += 22
    if "deepseek" in low:
        score += 20
    # Reasoning/omni models consume extra internal thinking tokens before content; keep selectable but rank fast models first
    if "reasoning" in low or "omni" in low:
        score -= 18
    return (-score, low)


def _rank_live_chat_candidates(live_ids: list[str], failed_model: str = "") -> list[str]:
    candidates = [mid for mid in live_ids if mid != failed_model and _is_chat_candidate_id(mid)]
    candidates.sort(key=_score_live_chat_model)
    return candidates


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
    """Call /chat/completions; if requested slug is deprecated/404, iterate ranked live NIM models."""
    global _VERIFIED_WORKING_MODEL
    requested = model.strip() or _VERIFIED_WORKING_MODEL or DEFAULT_ACTIVE_MODEL
    headers = {"Authorization": f"Bearer {key}", "Content-Type": "application/json"}

    async with httpx.AsyncClient(timeout=timeout) as client:
        resp = await client.post(
            f"{base_url}/chat/completions",
            headers=headers,
            json={
                "model": requested,
                "messages": messages,
                "temperature": temperature,
                "top_p": top_p,
                "max_tokens": max_tokens,
            },
        )
        if resp.status_code == 200:
            _VERIFIED_WORKING_MODEL = requested
            return resp, requested

        if resp.status_code in (400, 404, 410, 422):
            live_ids = await _fetch_live_chat_ids(client, base_url, key)
            ranked = _rank_live_chat_candidates(live_ids, failed_model=requested)
            if _VERIFIED_WORKING_MODEL and _VERIFIED_WORKING_MODEL != requested:
                ranked = [_VERIFIED_WORKING_MODEL] + [m for m in ranked if m != _VERIFIED_WORKING_MODEL]

            for candidate in ranked[:5]:
                trial = await client.post(
                    f"{base_url}/chat/completions",
                    headers=headers,
                    json={
                        "model": candidate,
                        "messages": messages,
                        "temperature": temperature,
                        "top_p": top_p,
                        "max_tokens": max_tokens,
                    },
                )
                if trial.status_code == 200:
                    _VERIFIED_WORKING_MODEL = candidate
                    return trial, candidate
                resp = trial
                requested = candidate
        return resp, requested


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

    recommended_model = _VERIFIED_WORKING_MODEL or DEFAULT_ACTIVE_MODEL
    merged_models = list(CURATED_NVIDIA_MODELS)
    if live_ids:
        ranked_live = _rank_live_chat_candidates(live_ids)
        curated_map = {m["id"]: m for m in CURATED_NVIDIA_MODELS}
        live_set = set(live_ids)
        # Keep only curated entries that actually exist on live NIM, then add ranked live catalog endpoints
        merged_models = [
            {**m, "tier": f"{m['tier']} • Live"}
            for m in CURATED_NVIDIA_MODELS
            if m["id"] in live_set
        ]
        seen = {m["id"] for m in merged_models}
        for eid in ranked_live[:25]:
            if eid in seen:
                continue
            seen.add(eid)
            merged_models.append(
                curated_map.get(
                    eid,
                    {
                        "id": eid,
                        "label": eid,
                        "tier": "NIM Live Catalog",
                        "best_for": "Active model discovered from integrate.api.nvidia.com/v1/models",
                    },
                )
            )
        if _VERIFIED_WORKING_MODEL and _VERIFIED_WORKING_MODEL in live_set:
            recommended_model = _VERIFIED_WORKING_MODEL
        elif merged_models:
            recommended_model = merged_models[0]["id"]

    return {
        "base_url": base_url,
        "has_api_key": bool(key),
        "live_connected": live_connected,
        "recommended_model": recommended_model,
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
            max_tokens=256,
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
        sample = _extract_message_text(data)
        if not sample:
            return {
                "ok": False,
                "requested_model": model,
                "active_model": active_model,
                "http_status": 502,
                "latency_ms": latency_ms,
                "error": "Model returned empty content (try selecting a non-reasoning instruct model).",
            }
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
        raw_reply = _extract_message_text(payload)
        reply_text = re.sub(r"<think>[\s\S]*?</think>", "", raw_reply, flags=re.IGNORECASE).strip() or raw_reply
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
    {{"ref": "U1", "slug": "matching catalog slug if known", "part_number": "...", "name": "...", "qty": 1, "package": "..."}}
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
            max_tokens=4096,
            timeout=50.0,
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
        content = _extract_message_text(completion)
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
            max_tokens=3200,
            timeout=45.0,
        )
        if resp.status_code != 200:
            return {"fixed": False, "code": code, "message": f"NVIDIA HTTP {resp.status_code}: {resp.text[:200]}"}

        content = _extract_message_text(resp.json())
        match = re.search(r"```(?:cpp|c\+\+|c)?\s*([\s\S]*?)```", content)
        repaired = match.group(1).strip() if match else content.strip()
        return {"fixed": True, "code": repaired, "message": f"Patched cleanly with {active_model}."}
    except Exception as exc:
        return {"fixed": False, "code": code, "message": str(exc)}
