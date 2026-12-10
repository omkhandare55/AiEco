"""Backend tests for RAG retrieval, deterministic physics verification, and FastAPI endpoints."""

from fastapi.testclient import TestClient

from app.main import app
from app.physics_verifier import run_physics_analyses, verify_firmware_static
from app.rag_store import retrieve_relevant_components

client = TestClient(app)


def test_health_and_catalog() -> None:
    res = client.get("/api/health")
    assert res.status_code == 200
    data = res.json()
    assert data["status"] == "ok"
    assert data["components_indexed"] >= 10
    assert data["templates_available"] >= 19

    comp = client.get("/api/components/scd41-co2-sensor")
    assert comp.status_code == 200
    assert comp.json()["i2c_address"] == "0x62"


def test_rag_retrieval_finds_co2_parts() -> None:
    hits = retrieve_relevant_components("ESP32-C3 CO2 monitor with SCD41, SHT40, and SSD1306 OLED", top_k=5)
    slugs = {c.slug for c in hits}
    assert "scd41-co2-sensor" in slugs
    assert "esp32-c3-supermini" in slugs


def test_physics_verifier_runs_all_five_checks() -> None:
    analyses = run_physics_analyses([
        {"slug": "esp32-c3-supermini", "part_number": "ESP32-C3FH4"},
        {"slug": "scd41-co2-sensor", "part_number": "SCD41-D-R2"},
        {"slug": "ap2112k-3v3-ldo", "part_number": "AP2112K-3.3TRG1"},
    ])
    assert len(analyses) == 5
    assert [a["id"] for a in analyses] == ["heat", "current", "supply", "tolerance", "warnings"]


def test_firmware_verifier_catches_missing_setup_and_brace() -> None:
    broken = "void setup() { Serial.println(1);"
    audit = verify_firmware_static(broken, target_board="esp32-c3-devkitm-1")
    assert not audit["compile_ready"]
    rules = {e["rule"] for e in audit["errors"]}
    assert "BRACE_MISMATCH" in rules
    assert "MISSING_ENTRY" in rules
    assert "MISSING_SERIAL_BEGIN" in rules


def test_generate_endpoint_grounded_fallback_without_key() -> None:
    res = client.post(
        "/api/generate",
        json={"prompt": "Build an ESP32-C3 CO2 monitor with SCD41 and OLED", "model": "meta/llama-3.1-8b-instruct"},
    )
    assert res.status_code == 200
    body = res.json()
    assert "SensirionI2CScd4x" in body["blueprint"]["firmware_code"]
    assert body["firmware_audit"]["compile_ready"] is True
    assert len(body["analyses"]) == 5


def test_build_test_repair_loop_heals_broken_firmware_and_logs_finetune() -> None:
    broken_sketch = "void setup() { Wire.begin(); Serial.println(\"boot\");"
    res = client.post(
        "/api/loop",
        json={
            "prompt": "Build an ESP32-C3 CO2 monitor with SCD41",
            "initial_code": broken_sketch,
            "max_rounds": 3,
            "save_for_finetune": True,
        },
    )
    assert res.status_code == 200
    data = res.json()
    assert len(data["loop_history"]) >= 2
    assert data["loop_history"][0]["compile_ready"] is False
    assert data["firmware_audit"]["compile_ready"] is True
    assert data["firmware_audit"]["score"] >= 90
    assert data["finetune_stats"]["verified_trace_count"] >= 1
