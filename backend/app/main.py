"""FastAPI Application for AiEco — Open-Source SLM Hardware & Firmware Workbench."""

from __future__ import annotations

import json
import os
import re
from typing import Any

from dotenv import load_dotenv
from fastapi import FastAPI, File, Form, Header, HTTPException, Response, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

from .compiler import compile_with_platformio, get_compiler_status
from .database import (
    delete_datasheet_document,
    delete_project,
    get_db_info,
    get_project,
    init_db,
    list_datasheet_documents,
    list_projects,
    save_project,
    save_verified_trace_db,
)
from .exporters import (
    generate_enclosure_stl,
    generate_kicad_netlist,
    generate_spice_netlist,
)
from .finetune_logger import get_finetune_stats, record_verified_trace
from .nvidia_client import (
    DEFAULT_ACTIVE_MODEL,
    autofix_firmware_with_nvidia,
    chat_with_nvidia_slm,
    fetch_nvidia_models,
    generate_with_nvidia_slm,
    resolve_api_key,
    test_nvidia_chat_model,
)
from .pdf_rag import ingest_datasheet_pdf, retrieve_datasheet_passages
from .physics_verifier import (
    deterministic_quick_repair,
    enrich_bom_with_catalog,
    run_physics_analyses,
    verify_firmware_static,
)
from .presets import get_template_blueprint, get_template_gallery
from .rag_store import COMPONENT_CATEGORIES, get_component, list_components, retrieve_relevant_components

load_dotenv()
init_db()

app = FastAPI(
    title="AiEco SLM API",
    description="Open-source NVIDIA NIM SLM + Datasheet RAG + Real Compiler & DB Hardware Workbench",
    version="1.1.0",
)

cors_origins = [
    origin.strip().rstrip("/")
    for origin in os.getenv(
        "CORS_ORIGINS",
        "https://ai-eco-xi.vercel.app,http://localhost:5173,http://127.0.0.1:5173,http://localhost:4173",
    ).split(",")
    if origin.strip()
]

app.add_middleware(
    CORSMiddleware,
    allow_origins=cors_origins,
    allow_origin_regex=os.getenv(
        "CORS_ORIGIN_REGEX",
        r"^https://ai-eco(?:-[a-z0-9-]+)?\.vercel\.app$",
    ),
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


class GenerateBuildRequest(BaseModel):
    prompt: str = Field(..., min_length=4, max_length=800)
    model: str = Field(default=DEFAULT_ACTIVE_MODEL)
    template_hint: str | None = None
    supply_voltage_v: float = Field(default=5.0, ge=1.8, le=48.0)


class VerifyFirmwareRequest(BaseModel):
    code: str
    target_board: str = "esp32-c3-devkitm-1"
    expected_pins: dict[str, str] | None = None
    bom: list[dict[str, Any]] | None = None
    auto_fix: bool = False
    model: str = DEFAULT_ACTIVE_MODEL
    prompt_context: str = "embedded device firmware"


class CompileFirmwareRequest(BaseModel):
    code: str
    target_board: str = "ESP32-C3-DevKitM-1"
    platformio_ini: str | None = None
    expected_pins: dict[str, str] | None = None
    bom: list[dict[str, Any]] | None = None


class LoopRequest(BaseModel):
    prompt: str = Field(..., min_length=4, max_length=800)
    model: str = Field(default=DEFAULT_ACTIVE_MODEL)
    repair_model: str = Field(default=DEFAULT_ACTIVE_MODEL)
    max_rounds: int = Field(default=3, ge=1, le=5)
    template_hint: str | None = None
    supply_voltage_v: float = Field(default=5.0, ge=1.8, le=48.0)
    initial_code: str | None = None
    save_for_finetune: bool = True
    use_real_compiler: bool = False


class ChatRequest(BaseModel):
    messages: list[dict[str, str]] = Field(..., min_length=1)
    model: str = Field(default=DEFAULT_ACTIVE_MODEL)
    blueprint: dict[str, Any] | None = None
    use_rag: bool = True


class ModelTestRequest(BaseModel):
    model: str = Field(default=DEFAULT_ACTIVE_MODEL)


class SaveProjectRequest(BaseModel):
    project_id: str | None = None
    title: str = Field(..., min_length=1, max_length=255)
    prompt: str = Field(..., min_length=1)
    blueprint: dict[str, Any]
    analyses: list[dict[str, Any]] = Field(default_factory=list)
    firmware_audit: dict[str, Any] = Field(default_factory=dict)
    rag_context: list[str] = Field(default_factory=list)
    loop_history: list[dict[str, Any]] = Field(default_factory=list)
    model_used: str | None = None
    supply_voltage_v: float = Field(default=5.0, ge=1.8, le=48.0)


class ExportStlRequest(BaseModel):
    title: str = "AiEco_Enclosure"
    width_mm: float = Field(default=95.0, ge=30.0, le=300.0)
    depth_mm: float = Field(default=65.0, ge=25.0, le=300.0)
    height_mm: float = Field(default=30.0, ge=12.0, le=200.0)
    wall_mm: float = Field(default=2.4, ge=1.2, le=8.0)


class ExportBlueprintRequest(BaseModel):
    blueprint: dict[str, Any]
    supply_voltage_v: float = Field(default=5.0, ge=1.8, le=48.0)


def _infer_template_id(prompt: str, hint: str | None) -> str:
    if hint:
        return hint
    lower_p = prompt.lower()
    if any(w in lower_p for w in ["ws2812", "neopixel", "led strip", "wled"]):
        return "wifi-led-strip"
    if any(w in lower_p for w in ["w5500", "ethernet", "din-rail", "gateway"]):
        return "din-rail-gateway"
    if any(w in lower_p for w in ["macro pad", "macropad", "keyboard"]):
        return "macro-pad"
    if any(w in lower_p for w in ["ili9341", "handheld", "game console", "tft"]):
        return "game-console"
    if any(w in lower_p for w in ["bms", "16s", "lifepo4"]):
        return "16s-bms"
    if any(w in lower_p for w in ["tja1051", "can fd", "can-fd", "obd"]):
        return "can-fleet-logger"
    if any(w in lower_p for w in ["ecg", "heart"]):
        return "ecg-patch"
    if any(w in lower_p for w in ["lora", "soil"]):
        return "lora-soil-probe"
    if any(w in lower_p for w in ["hc-sr04", "ultrasonic", "sonar", "distance"]):
        return "ultrasonic-ranger"
    if any(w in lower_p for w in ["bme280", "bmp280", "weather", "barometer"]):
        return "bme280-weather"
    if any(w in lower_p for w in ["ads1115", "adc", "voltage logger", "analog"]):
        return "ads1115-logger"
    if any(w in lower_p for w in ["bench supply", "tps55289", "ina228", "buck-boost", "power supply"]):
        return "bench-supply"
    if any(w in lower_p for w in ["foc", "drv8316", "servo", "motor", "robot", "as5048", "stm32g4"]):
        return "robot-joint-servo"
    if any(w in lower_p for w in ["drone", "quad", "fpv", "flight", "stm32f405", "icm"]):
        return "fpv-quad"
    return "co2-monitor"


async def _gather_hybrid_rag(prompt: str, api_key: str | None) -> tuple[list[str], list[str]]:
    matched_records = retrieve_relevant_components(prompt, top_k=5)
    curated_chunks = [r.to_rag_chunk() for r in matched_records]
    pdf_hits = await retrieve_datasheet_passages(query=prompt, api_key=api_key, top_k=3)
    pdf_chunks = [h["citation"] for h in pdf_hits]
    return pdf_chunks + curated_chunks, [r.slug for r in matched_records]


@app.get("/api/health")
def health() -> dict[str, Any]:
    return {
        "status": "ok",
        "service": "aieco-slm-backend",
        "nvidia_key_configured": bool(resolve_api_key()),
        "components_indexed": len(list_components()),
        "templates_available": len(get_template_gallery()),
        "db": get_db_info(),
        "compiler": get_compiler_status(),
    }


@app.get("/api/models")
async def models(x_nvidia_api_key: str | None = Header(default=None)) -> dict[str, Any]:
    return await fetch_nvidia_models(api_key=x_nvidia_api_key)


@app.post("/api/models/test")
async def models_test(
    req: ModelTestRequest,
    x_nvidia_api_key: str | None = Header(default=None),
) -> dict[str, Any]:
    return await test_nvidia_chat_model(model=req.model, api_key=x_nvidia_api_key)


@app.post("/api/chat")
async def engineering_chat(
    req: ChatRequest,
    x_nvidia_api_key: str | None = Header(default=None),
) -> dict[str, Any]:
    latest_user = next(
        (m.get("content", "") for m in reversed(req.messages) if m.get("role") == "user"),
        "",
    )
    rag_query = f"{latest_user} {req.blueprint.get('title', '') if req.blueprint else ''}".strip()
    rag_chunks: list[str] = []
    if req.use_rag and rag_query:
        rag_chunks, _ = await _gather_hybrid_rag(rag_query, x_nvidia_api_key)
    return await chat_with_nvidia_slm(
        messages=req.messages,
        model=req.model,
        rag_chunks=rag_chunks,
        active_blueprint=req.blueprint,
        api_key=x_nvidia_api_key,
    )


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


@app.get("/api/datasheets")
def datasheets_index() -> dict[str, Any]:
    docs = list_datasheet_documents()
    return {"count": len(docs), "datasheets": docs}


@app.post("/api/components/ingest")
async def ingest_datasheet(
    part_number: str = Form(..., min_length=2, max_length=128),
    file: UploadFile = File(...),
    x_nvidia_api_key: str | None = Header(default=None),
) -> dict[str, Any]:
    filename = file.filename or "datasheet.pdf"
    if not filename.lower().endswith(".pdf"):
        raise HTTPException(status_code=400, detail="Only .pdf datasheet files are supported.")
    raw_bytes = await file.read()
    if len(raw_bytes) > 15 * 1024 * 1024:
        raise HTTPException(status_code=413, detail="PDF exceeds 15 MB upload limit.")
    try:
        doc_meta = await ingest_datasheet_pdf(
            part_number=part_number,
            filename=filename,
            pdf_bytes=raw_bytes,
            api_key=x_nvidia_api_key,
        )
    except ValueError as exc:
        raise HTTPException(status_code=422, detail=str(exc)) from exc
    return {"status": "indexed", "datasheet": doc_meta}


@app.delete("/api/datasheets/{doc_id}")
def remove_datasheet(doc_id: str) -> dict[str, Any]:
    if not delete_datasheet_document(doc_id):
        raise HTTPException(status_code=404, detail=f"Datasheet '{doc_id}' not found")
    return {"deleted": True, "id": doc_id}


@app.get("/api/datasheets/search")
async def search_datasheets(
    q: str,
    top_k: int = 5,
    x_nvidia_api_key: str | None = Header(default=None),
) -> dict[str, Any]:
    hits = await retrieve_datasheet_passages(query=q, api_key=x_nvidia_api_key, top_k=max(1, min(20, top_k)))
    return {"query": q, "count": len(hits), "matches": hits}


@app.get("/api/projects")
def get_projects_list(limit: int = 50) -> dict[str, Any]:
    rows = list_projects(limit=max(1, min(100, limit)))
    return {"count": len(rows), "projects": rows}


@app.post("/api/projects")
def create_or_update_project(req: SaveProjectRequest) -> dict[str, Any]:
    saved = save_project(
        project_id=req.project_id,
        title=req.title,
        prompt=req.prompt,
        blueprint=req.blueprint,
        analyses=req.analyses,
        firmware_audit=req.firmware_audit,
        rag_context=req.rag_context,
        loop_history=req.loop_history,
        model_used=req.model_used,
        supply_voltage_v=req.supply_voltage_v,
    )
    return {"status": "saved", "project": saved}


@app.get("/api/projects/{project_id}")
def load_saved_project(project_id: str) -> dict[str, Any]:
    project = get_project(project_id)
    if not project:
        raise HTTPException(status_code=404, detail=f"Project '{project_id}' not found")
    return {"project": project}


@app.delete("/api/projects/{project_id}")
def remove_saved_project(project_id: str) -> dict[str, Any]:
    if not delete_project(project_id):
        raise HTTPException(status_code=404, detail=f"Project '{project_id}' not found")
    return {"deleted": True, "id": project_id}


@app.post("/api/generate")
async def generate_build(
    req: GenerateBuildRequest,
    x_nvidia_api_key: str | None = Header(default=None),
) -> dict[str, Any]:
    rag_chunks, matched_slugs = await _gather_hybrid_rag(req.prompt, x_nvidia_api_key)
    inferred_id = _infer_template_id(req.prompt, req.template_hint)
    fallback_bp = get_template_blueprint(inferred_id)
    blueprint, slm_meta = await generate_with_nvidia_slm(
        prompt=req.prompt,
        model=req.model,
        rag_chunks=rag_chunks,
        fallback_blueprint=fallback_bp,
        api_key=x_nvidia_api_key,
    )
    blueprint["bom"] = enrich_bom_with_catalog(blueprint.get("bom"))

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
        "matched_components": matched_slugs,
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
        rag_chunks, _ = await _gather_hybrid_rag(req.prompt_context, x_nvidia_api_key)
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


@app.post("/api/firmware/compile")
def compile_firmware(req: CompileFirmwareRequest) -> dict[str, Any]:
    static_audit = verify_firmware_static(
        code=req.code,
        target_board=req.target_board,
        expected_pins=req.expected_pins,
        bom=req.bom,
    )
    compiler_res = compile_with_platformio(
        target_board=req.target_board,
        firmware_code=req.code,
        platformio_ini=req.platformio_ini,
    )
    return {
        "static_audit": static_audit,
        "compiler": compiler_res,
    }


@app.post("/api/export/enclosure.stl")
def export_enclosure_stl(req: ExportStlRequest) -> Response:
    stl_text = generate_enclosure_stl(
        title=req.title,
        length_mm=req.width_mm,
        width_mm=req.depth_mm,
        height_mm=req.height_mm,
        wall_mm=req.wall_mm,
    )
    slug = re.sub(r"[^a-zA-Z0-9_-]+", "-", req.title).strip("-") or "aieco-enclosure"
    return Response(
        content=stl_text,
        media_type="model/stl",
        headers={"Content-Disposition": f'attachment; filename="{slug}.stl"'},
    )


@app.post("/api/export/schematic.cir")
def export_schematic_spice(req: ExportBlueprintRequest) -> Response:
    cir_text = generate_spice_netlist(req.blueprint, supply_voltage_v=req.supply_voltage_v)
    return Response(
        content=cir_text,
        media_type="text/plain",
        headers={"Content-Disposition": 'attachment; filename="aieco-circuit.cir"'},
    )


@app.post("/api/export/schematic.net")
def export_schematic_kicad(req: ExportBlueprintRequest) -> Response:
    net_text = generate_kicad_netlist(req.blueprint)
    return Response(
        content=net_text,
        media_type="text/plain",
        headers={"Content-Disposition": 'attachment; filename="aieco-kicad.net"'},
    )


@app.get("/api/finetune/stats")
def finetune_stats() -> dict[str, Any]:
    return get_finetune_stats()


@app.post("/api/loop")
async def build_test_repair_loop(
    req: LoopRequest,
    x_nvidia_api_key: str | None = Header(default=None),
) -> dict[str, Any]:
    """Autonomous multi-round Build -> Test (Physics + Audit/Compiler) -> Repair -> SFT export loop."""
    rag_chunks, _ = await _gather_hybrid_rag(req.prompt, x_nvidia_api_key)
    inferred_id = _infer_template_id(req.prompt, req.template_hint)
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
    blueprint["bom"] = enrich_bom_with_catalog(blueprint.get("bom"))

    analyses = run_physics_analyses(
        bom=blueprint.get("bom", []),
        supply_voltage_v=req.supply_voltage_v,
    )

    current_code = blueprint.get("firmware_code", "")
    target_board = blueprint.get("board_env", "esp32-c3-devkitm-1")
    expected_pins = blueprint.get("pins")
    bom = blueprint.get("bom")
    pio_ini = blueprint.get("platformio_ini")

    def _run_round_audit(code_text: str) -> tuple[dict[str, Any], dict[str, Any] | None]:
        audit = verify_firmware_static(
            code=code_text,
            target_board=target_board,
            expected_pins=expected_pins,
            bom=bom,
        )
        comp_res = None
        if req.use_real_compiler:
            comp_res = compile_with_platformio(
                target_board=target_board,
                firmware_code=code_text,
                platformio_ini=pio_ini,
            )
            if comp_res["available"] and not comp_res["success"]:
                audit["compile_ready"] = False
                for cerr in comp_res["errors"]:
                    audit["errors"].append({"rule": "PIO_GCC", "message": cerr["message"]})
                audit["score"] = max(0, audit["score"] - 25)
        return audit, comp_res

    loop_history: list[dict[str, Any]] = []
    final_audit, last_compiler = _run_round_audit(current_code)

    loop_history.append({
        "round": 1,
        "stage": "BUILD + TEST",
        "score": final_audit["score"],
        "compile_ready": final_audit["compile_ready"],
        "errors": final_audit["errors"],
        "warnings": final_audit["warnings"],
        "action": (
            f"Initial synthesis ({slm_meta.get('provider')}) audited"
            + (" + PlatformIO GCC check." if (last_compiler and last_compiler["available"]) else " against schematic pins & datasheets.")
        ),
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

        repaired_code, det_actions = deterministic_quick_repair(
            code=current_code,
            target_board=target_board,
            expected_pins=expected_pins,
        )
        current_code = repaired_code
        repair_actions.extend(det_actions)

        final_audit, last_compiler = _run_round_audit(current_code)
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
        save_verified_trace_db(
            trace_id=finetune_record["trace_id"],
            prompt=req.prompt,
            board=target_board,
            score=int(final_audit.get("score", 0)),
            compile_ready=bool(final_audit.get("compile_ready", False)),
            compiler_verified=bool(last_compiler and last_compiler.get("available") and last_compiler.get("success")),
            model_used=req.model,
            payload={"blueprint_title": blueprint.get("title"), "loop_rounds": len(loop_history)},
        )

    return {
        "blueprint": blueprint,
        "analyses": analyses,
        "firmware_audit": final_audit,
        "rag_context": rag_chunks,
        "slm_meta": slm_meta,
        "loop_history": loop_history,
        "compiler": last_compiler,
        "finetune_record": finetune_record,
        "finetune_stats": get_finetune_stats(),
    }
