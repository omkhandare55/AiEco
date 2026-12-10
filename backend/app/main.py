"""FastAPI Application for AiEco — Open-Source SLM Hardware & Firmware Workbench."""

from __future__ import annotations

import os
from typing import Any

from dotenv import load_dotenv
from fastapi import FastAPI, Header, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

from .finetune_logger import get_finetune_stats, record_verified_trace
from .nvidia_client import (
    autofix_firmware_with_nvidia,
    fetch_nvidia_models,
    generate_with_nvidia_slm,
    resolve_api_key,
)
from .physics_verifier import (
    deterministic_quick_repair,
    run_physics_analyses,
    verify_firmware_static,
)
from .presets import get_template_blueprint, get_template_gallery
from .rag_store import COMPONENT_CATEGORIES, get_component, list_components, retrieve_relevant_components

load_dotenv()

app = FastAPI(
    title="AiEco SLM API",
    description="Open-source NVIDIA NIM SLM + Datasheet RAG + Deterministic Hardware Verification Backend",
    version="1.0.0",
)

cors_origins = [
    origin.strip()
    for origin in os.getenv(
        "CORS_ORIGINS",
        "http://localhost:5173,http://127.0.0.1:5173,http://localhost:4173",
    ).split(",")
    if origin.strip()
]

app.add_middleware(
    CORSMiddleware,
    allow_origins=cors_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


class GenerateBuildRequest(BaseModel):
    prompt: str = Field(..., min_length=4, max_length=800)
    model: str = Field(default="meta/llama-3.1-8b-instruct")
    template_hint: str | None = None
    supply_voltage_v: float = Field(default=5.0, ge=1.8, le=48.0)


class VerifyFirmwareRequest(BaseModel):
    code: str
    target_board: str = "esp32-c3-devkitm-1"
    expected_pins: dict[str, str] | None = None
    bom: list[dict[str, Any]] | None = None
    auto_fix: bool = False
    model: str = "qwen/qwen2.5-coder-32b-instruct"
    prompt_context: str = "embedded device firmware"


class LoopRequest(BaseModel):
    prompt: str = Field(..., min_length=4, max_length=800)
    model: str = Field(default="meta/llama-3.1-8b-instruct")
    repair_model: str = Field(default="qwen/qwen2.5-coder-32b-instruct")
    max_rounds: int = Field(default=3, ge=1, le=5)
    template_hint: str | None = None
    supply_voltage_v: float = Field(default=5.0, ge=1.8, le=48.0)
    initial_code: str | None = None
    save_for_finetune: bool = True


@app.get("/api/health")
def health() -> dict[str, Any]:
    return {
        "status": "ok",
        "service": "aieco-slm-backend",
        "nvidia_key_configured": bool(resolve_api_key()),
        "components_indexed": len(list_components()),
        "templates_available": len(get_template_gallery()),
    }


@app.get("/api/models")
async def models(x_nvidia_api_key: str | None = Header(default=None)) -> dict[str, Any]:
    return await fetch_nvidia_models(api_key=x_nvidia_api_key)


@app.get("/api/templates")
def templates() -> dict[str, Any]:
    return {"templates": get_template_gallery()}


@app.get("/api/templates/{template_id}")
def template_detail(template_id: str) -> dict[str, Any]:
    blueprint = get_template_blueprint(template_id)
    analyses = run_physics_analyses(blueprint["bom"])
    firmware_audit = verify_firmware_static(
        code=blueprint["firmware_code"],
        target_board=blueprint["board_env"],
        expected_pins=blueprint["pins"],
        bom=blueprint["bom"],
    )
    rag_chunks = [c.to_rag_chunk() for c in retrieve_relevant_components(blueprint["prompt"], top_k=5)]
    return {
        "blueprint": blueprint,
        "analyses": analyses,
        "firmware_audit": firmware_audit,
        "rag_context": rag_chunks,
    }


@app.get("/api/components/categories")
def component_categories() -> dict[str, Any]:
    return {"categories": COMPONENT_CATEGORIES}


@app.get("/api/components")
def components_index(category: str | None = None, q: str | None = None) -> dict[str, Any]:
    items = list_components(category=category, query=q)
    return {"count": len(items), "components": items}


@app.get("/api/components/{slug}")
def component_detail(slug: str) -> dict[str, Any]:
    item = get_component(slug)
    if not item:
        raise HTTPException(status_code=404, detail=f"Component '{slug}' not found")
    return item


@app.post("/api/generate")
async def generate_build(
    req: GenerateBuildRequest,
    x_nvidia_api_key: str | None = Header(default=None),
) -> dict[str, Any]:
    # Retrieve relevant electronics datasheets for grounding
    matched_records = retrieve_relevant_components(req.prompt, top_k=5)
    rag_chunks = [r.to_rag_chunk() for r in matched_records]

    # Pick closest structured base template by keyword match or hint
    lower_p = req.prompt.lower()
    inferred_id = req.template_hint or "co2-monitor"
    if not req.template_hint:
        if any(w in lower_p for w in ["bench supply", "tps55289", "ina228", "buck-boost", "power supply"]):
            inferred_id = "bench-supply"
        elif any(w in lower_p for w in ["foc", "drv8316", "servo", "motor", "robot", "as5048", "stm32g4"]):
            inferred_id = "robot-joint-servo"
        elif any(w in lower_p for w in ["drone", "quad", "fpv", "flight", "stm32f405", "icm"]):
            inferred_id = "fpv-quad"

    fallback_bp = get_template_blueprint(inferred_id)
    blueprint, slm_meta = await generate_with_nvidia_slm(
        prompt=req.prompt,
        model=req.model,
        rag_chunks=rag_chunks,
        fallback_blueprint=fallback_bp,
        api_key=x_nvidia_api_key,
    )

    analyses = run_physics_analyses(
        bom=blueprint.get("bom", []),
        supply_voltage_v=req.supply_voltage_v,
    )
    firmware_audit = verify_firmware_static(
        code=blueprint.get("firmware_code", ""),
        target_board=blueprint.get("board_env", "esp32-c3-devkitm-1"),
        expected_pins=blueprint.get("pins"),
        bom=blueprint.get("bom"),
    )

    return {
        "blueprint": blueprint,
        "analyses": analyses,
        "firmware_audit": firmware_audit,
        "rag_context": rag_chunks,
        "matched_components": [r.slug for r in matched_records],
        "slm_meta": slm_meta,
    }


@app.post("/api/firmware/verify")
async def verify_firmware(
    req: VerifyFirmwareRequest,
    x_nvidia_api_key: str | None = Header(default=None),
) -> dict[str, Any]:
    current_code = req.code
    rounds: list[dict[str, Any]] = []
    audit = verify_firmware_static(
        code=current_code,
        target_board=req.target_board,
        expected_pins=req.expected_pins,
        bom=req.bom,
    )
    rounds.append({"round": 1, "audit": audit})

    if req.auto_fix and (audit["errors"] or audit["warnings"]):
        rag_chunks = [c.to_rag_chunk() for c in retrieve_relevant_components(req.prompt_context, top_k=4)]
        fix_res = await autofix_firmware_with_nvidia(
            code=current_code,
            target_board=req.target_board,
            diagnostics=audit,
            rag_chunks=rag_chunks,
            model=req.model,
            api_key=x_nvidia_api_key,
        )
        if fix_res["fixed"]:
            current_code = fix_res["code"]
            audit = verify_firmware_static(
                code=current_code,
                target_board=req.target_board,
                expected_pins=req.expected_pins,
                bom=req.bom,
            )
            rounds.append({"round": 2, "audit": audit, "message": fix_res["message"]})

    return {
        "code": current_code,
        "audit": audit,
        "rounds": rounds,
    }


@app.get("/api/finetune/stats")
def finetune_stats() -> dict[str, Any]:
    return get_finetune_stats()


@app.post("/api/loop")
async def build_test_repair_loop(
    req: LoopRequest,
    x_nvidia_api_key: str | None = Header(default=None),
) -> dict[str, Any]:
    """Autonomous multi-round Build -> Test (Physics + Static Audit) -> Repair -> Fine-Tune export loop."""
    matched_records = retrieve_relevant_components(req.prompt, top_k=5)
    rag_chunks = [r.to_rag_chunk() for r in matched_records]

    lower_p = req.prompt.lower()
    inferred_id = req.template_hint or "co2-monitor"
    if not req.template_hint:
        if any(w in lower_p for w in ["bench supply", "tps55289", "ina228", "buck-boost", "power supply"]):
            inferred_id = "bench-supply"
        elif any(w in lower_p for w in ["foc", "drv8316", "servo", "motor", "robot", "as5048", "stm32g4"]):
            inferred_id = "robot-joint-servo"
        elif any(w in lower_p for w in ["drone", "quad", "fpv", "flight", "stm32f405", "icm"]):
            inferred_id = "fpv-quad"

    fallback_bp = get_template_blueprint(inferred_id)
    blueprint, slm_meta = await generate_with_nvidia_slm(
        prompt=req.prompt,
        model=req.model,
        rag_chunks=rag_chunks,
        fallback_blueprint=fallback_bp,
        api_key=x_nvidia_api_key,
    )

    if req.initial_code is not None and req.initial_code.strip():
        blueprint["firmware_code"] = req.initial_code

    analyses = run_physics_analyses(
        bom=blueprint.get("bom", []),
        supply_voltage_v=req.supply_voltage_v,
    )

    current_code = blueprint.get("firmware_code", "")
    target_board = blueprint.get("board_env", "esp32-c3-devkitm-1")
    expected_pins = blueprint.get("pins")
    bom = blueprint.get("bom")

    loop_history: list[dict[str, Any]] = []
    final_audit = verify_firmware_static(
        code=current_code,
        target_board=target_board,
        expected_pins=expected_pins,
        bom=bom,
    )

    loop_history.append({
        "round": 1,
        "stage": "BUILD + TEST",
        "score": final_audit["score"],
        "compile_ready": final_audit["compile_ready"],
        "errors": final_audit["errors"],
        "warnings": final_audit["warnings"],
        "action": f"Initial synthesis ({slm_meta.get('provider')}) audited against schematic pins & datasheets.",
    })

    for repair_idx in range(1, req.max_rounds):
        if final_audit["compile_ready"] and not final_audit["warnings"]:
            break

        repair_actions: list[str] = []
        used_key = resolve_api_key(x_nvidia_api_key)
        if used_key:
            fix_res = await autofix_firmware_with_nvidia(
                code=current_code,
                target_board=target_board,
                diagnostics=final_audit,
                rag_chunks=rag_chunks,
                model=req.repair_model,
                api_key=used_key,
            )
            if fix_res["fixed"]:
                current_code = fix_res["code"]
                repair_actions.append(fix_res["message"])

        # Deterministic pass catches remaining structural / pin-binding issues or handles offline runs
        repaired_code, det_actions = deterministic_quick_repair(
            code=current_code,
            target_board=target_board,
            expected_pins=expected_pins,
        )
        current_code = repaired_code
        repair_actions.extend(det_actions)

        final_audit = verify_firmware_static(
            code=current_code,
            target_board=target_board,
            expected_pins=expected_pins,
            bom=bom,
        )
        loop_history.append({
            "round": repair_idx + 1,
            "stage": "REPAIR + RE-TEST",
            "score": final_audit["score"],
            "compile_ready": final_audit["compile_ready"],
            "errors": final_audit["errors"],
            "warnings": final_audit["warnings"],
            "action": "; ".join(repair_actions) if repair_actions else "No changes needed.",
        })

    blueprint["firmware_code"] = current_code

    finetune_record = None
    if req.save_for_finetune and final_audit["compile_ready"]:
        finetune_record = record_verified_trace(
            prompt=req.prompt,
            rag_chunks=rag_chunks,
            blueprint=blueprint,
            audit=final_audit,
            loop_rounds=len(loop_history),
            model_used=req.model,
        )

    return {
        "blueprint": blueprint,
        "analyses": analyses,
        "firmware_audit": final_audit,
        "rag_context": rag_chunks,
        "slm_meta": slm_meta,
        "loop_history": loop_history,
        "finetune_record": finetune_record,
        "finetune_stats": get_finetune_stats(),
    }
