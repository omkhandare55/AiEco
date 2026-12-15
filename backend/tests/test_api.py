"""Backend tests for RAG retrieval, SQLite persistence, CAD exports, and FastAPI endpoints."""

from __future__ import annotations

from pathlib import Path
from typing import Any

from fastapi.testclient import TestClient

from app.compiler import _parse_gcc_output, _sanitize_platformio_ini, compile_with_platformio
from app.database import _normalize_db_url, configure_database
from app.exporters import generate_enclosure_stl, generate_kicad_netlist, generate_spice_netlist
from app.main import app
from app.physics_verifier import enrich_bom_with_catalog, run_physics_analyses, verify_firmware_static
from app.presets import get_template_blueprint, get_template_gallery
from app.rag_store import list_components, retrieve_relevant_components

client = TestClient(app)


def test_health_and_catalog() -> None:
    res = client.get("/api/health")
    assert res.status_code == 200
    data = res.json()
    assert data["status"] == "ok"
    assert data["components_indexed"] >= 10
    assert data["templates_available"] >= 19
    assert "db" in data
    assert "compiler" in data

    preflight = client.options(
        "/api/models",
        headers={
            "Origin": "https://ai-eco-xi.vercel.app",
            "Access-Control-Request-Method": "GET",
            "Access-Control-Request-Headers": "content-type,x-nvidia-api-key",
        },
    )
    assert preflight.status_code == 200
    assert preflight.headers.get("access-control-allow-origin") == "https://ai-eco-xi.vercel.app"

    comp = client.get("/api/components/scd41-co2-sensor")
    assert comp.status_code == 200
    assert comp.json()["i2c_address"] == "0x62"

    # Verify newly added real EE student-lab components & 5V logic warning detection
    assert client.get("/api/components").json()["count"] >= 26
    ads = client.get("/api/components/ads1115-adc")
    assert ads.status_code == 200 and ads.json()["i2c_address"] == "0x48"
    bme = client.get("/api/components/bme280-env-sensor")
    assert bme.status_code == 200 and "bosch-sensortec.com" in bme.json()["datasheet_url"]
    ne = client.get("/api/components/ne555-timer")
    assert ne.status_code == 200 and "ne555.pdf" in ne.json()["datasheet_url"]

    hcsr_analyses = run_physics_analyses(
        [{"slug": "esp32-c3-supermini", "part_number": "ESP32-C3FH4"}, {"slug": "hc-sr04-ultrasonic", "part_number": "HC-SR04"}],
        logic_voltage_v=3.3,
    )
    supply_card = next(c for c in hcsr_analyses if c["id"] == "supply")
    assert supply_card["status"] == "WARN"

    sonic_tpl = client.get("/api/templates/ultrasonic-ranger")
    assert sonic_tpl.status_code == 200
    assert sonic_tpl.json()["firmware_audit"]["compile_ready"] is True
    bme_tpl = client.get("/api/templates/bme280-weather")
    assert bme_tpl.status_code == 200
    assert next(c for c in bme_tpl.json()["analyses"] if c["id"] == "supply")["status"] == "PASS"


def test_chat_refuses_cleanly_without_key(monkeypatch: Any) -> None:
    from app.nvidia_client import (
        _extract_json_block,
        _extract_message_text,
        _is_chat_candidate_id,
        _rank_live_chat_candidates,
    )

    assert _extract_message_text({"choices": [{"message": {"content": None, "reasoning_content": '{"title": "Node"}'}}]}) == '{"title": "Node"}'
    assert _extract_json_block(None) is None
    assert _is_chat_candidate_id("bigcode/starcoder2-15b") is False
    assert _is_chat_candidate_id("mistralai/mistral-large-4-1t-a52b") is True
    ranked = _rank_live_chat_candidates(
        ["bigcode/starcoder2-15b", "mistralai/mistral-large-4-1t-a52b", "nvidia/nemotron-3-nano-omni-30b-a3b-reasoning"]
    )
    assert "bigcode/starcoder2-15b" not in ranked
    assert len(ranked) == 2

    monkeypatch.setenv("NVIDIA_API_KEY", "")
    res = client.post(
        "/api/chat",
        json={"messages": [{"role": "user", "content": "What I2C address does ADS1115 use?"}], "use_rag": True},
    )
    assert res.status_code == 200
    body = res.json()
    assert body["ok"] is False
    assert body["live_inference"] is False
    assert body["reply"] is None
    assert len(body["rag_context"]) >= 1

    probe = client.post("/api/models/test", json={"model": "meta/llama-3.3-70b-instruct"})
    assert probe.status_code == 200
    assert probe.json()["ok"] is False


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


def test_generate_endpoint_grounded_fallback_without_key(monkeypatch: Any) -> None:
    monkeypatch.setenv("NVIDIA_API_KEY", "")
    res = client.post(
        "/api/generate",
        json={"prompt": "Build an ESP32-C3 CO2 monitor with SCD41 and OLED", "model": "meta/llama-3.3-70b-instruct"},
    )
    assert res.status_code == 200
    body = res.json()
    assert "SensirionI2CScd4x" in body["blueprint"]["firmware_code"]
    assert body["firmware_audit"]["compile_ready"] is True
    assert len(body["analyses"]) == 5


def test_build_test_repair_loop_heals_broken_firmware_and_logs_finetune(monkeypatch: Any) -> None:
    monkeypatch.setenv("NVIDIA_API_KEY", "")
    broken_sketch = 'void setup() { Wire.begin(); Serial.println("boot");'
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


def test_projects_crud_persistence(tmp_path: Path) -> None:
    pooled = _normalize_db_url(
        "postgresql://user:pass@ep-demo-pooler.ap-southeast-1.aws.neon.tech/neondb?sslmode=require&channel_binding=require"
    )
    assert pooled.startswith("postgresql+psycopg://")
    assert "sslmode=require" in pooled
    assert "channel_binding" not in pooled

    test_db = f"sqlite:///{(tmp_path / 'test_projects.db').as_posix()}"
    configure_database(test_db)

    bp_res = client.post(
        "/api/generate",
        json={"prompt": "Build an ESP32-C3 CO2 monitor with SCD41", "model": "meta/llama-3.1-8b-instruct"},
    ).json()

    save_res = client.post(
        "/api/projects",
        json={
            "title": "CO2 Node v1",
            "prompt": "Build an ESP32-C3 CO2 monitor with SCD41",
            "blueprint": bp_res["blueprint"],
            "analyses": bp_res["analyses"],
            "firmware_audit": bp_res["firmware_audit"],
            "rag_context": bp_res["rag_context"],
        },
    )
    assert save_res.status_code == 200
    pid = save_res.json()["project"]["id"]

    list_res = client.get("/api/projects")
    assert list_res.status_code == 200
    assert any(p["id"] == pid for p in list_res.json()["projects"])

    get_res = client.get(f"/api/projects/{pid}")
    assert get_res.status_code == 200
    assert get_res.json()["project"]["title"] == "CO2 Node v1"

    del_res = client.delete(f"/api/projects/{pid}")
    assert del_res.status_code == 200
    assert client.get(f"/api/projects/{pid}").status_code == 404


def test_exporters_produce_valid_stl_spice_and_kicad() -> None:
    stl = generate_enclosure_stl(title="CO2 Case", length_mm=80, width_mm=60, height_mm=28, wall_mm=2.0)
    assert stl.startswith("solid CO2_Case")
    assert "endsolid CO2_Case" in stl
    assert stl.count("facet normal") == 60  # 5 box sections * 12 triangles

    bp = client.get("/api/templates/co2-monitor").json()["blueprint"]
    cir = generate_spice_netlist(bp, supply_voltage_v=5.0)
    assert "V_SUPPLY VCC 0 DC 5.000" in cir
    assert ".end" in cir

    net = generate_kicad_netlist(bp)
    assert '(export (version "E")' in net
    assert "(components" in net
    assert "(nets" in net


def test_compiler_endpoint_and_sanitization(monkeypatch: Any) -> None:
    safe_ini = _sanitize_platformio_ini(
        "[env:esp32c3]\nextra_scripts = evil.py\nboard = esp32-c3-devkitm-1\n",
        "ESP32-C3-DevKitM-1",
    )
    assert "extra_scripts" not in safe_ini
    assert "board = esp32-c3-devkitm-1" in safe_ini

    errs, warns = _parse_gcc_output(
        "src/main.cpp:14:3: error: 'Wire1' was not declared in this scope\n"
        "src/main.cpp:20:5: warning: unused variable 'x'\n"
    )
    assert len(errs) == 1 and errs[0]["line"] == 14
    assert len(warns) == 1 and warns[0]["line"] == 20

    # Mock shutil.which so unit tests verify the API contract without downloading 650MB+ PlatformIO toolchains
    monkeypatch.setattr("app.compiler.shutil.which", lambda _: None)
    res = client.post(
        "/api/firmware/compile",
        json={"code": "void setup() { Serial.begin(115200); } void loop() {}", "target_board": "ESP32-C3-DevKitM-1"},
    )
    assert res.status_code == 200
    body = res.json()
    assert "static_audit" in body
    assert body["compiler"]["available"] is False
    direct = compile_with_platformio(
        target_board="ESP32-C3-DevKitM-1",
        firmware_code="void setup() {} void loop() {}",
    )
    assert direct["available"] is False


def test_firmware_silicon_pin_conflict_rules() -> None:
    esp_res = client.post(
        "/api/firmware/verify",
        json={
            "code": "#include <Arduino.h>\n#define PIN_SIG 14\n#define PIN_BTN 9\n#define PIN_USB_CLASH 18\nvoid setup() { Serial.begin(115200); } void loop() {}",
            "target_board": "ESP32-C3-DevKitM-1",
            "expected_pins": {"SPI_DATA": "GPIO14", "USER_BTN": "GPIO9", "SENSOR_SIG": "GPIO18"},
        },
    )
    assert esp_res.status_code == 200
    esp_data = esp_res.json()["audit"]
    err_rules = {e["rule"] for e in esp_data["errors"]}
    warn_rules = {w["rule"] for w in esp_data["warnings"]}
    assert "ESP32C3_FLASH_PIN_HAZARD" in err_rules
    assert "ESP32C3_STRAP_GPIO9" in warn_rules
    assert "ESP32C3_USB_PIN_CONFLICT" in warn_rules
    assert esp_data["compile_ready"] is False

    uno_res = client.post(
        "/api/firmware/verify",
        json={
            "code": "#include <Arduino.h>\nconst int TRIG_PIN = 1;\nvoid setup() { Serial.begin(9600); pinMode(TRIG_PIN, OUTPUT); } void loop() {}",
            "target_board": "uno",
            "expected_pins": {"TRIG": "D1"},
        },
    )
    assert uno_res.status_code == 200
    uno_warn_rules = {w["rule"] for w in uno_res.json()["audit"]["warnings"]}
    assert "UNO_UART_PIN_CONFLICT" in uno_warn_rules


def test_real_datasheets_templates_and_tolerance_headroom() -> None:
    all_comps = list_components()
    assert len(all_comps) >= 28
    for comp in all_comps:
        url = str(comp.get("datasheet_url", ""))
        assert url.startswith("https://"), f"Missing verified datasheet_url on {comp['slug']}"

    gallery = get_template_gallery()
    assert len(gallery) >= 23
    for item in gallery:
        bp = get_template_blueprint(item["id"])
        assert bp["id"] == item["id"]
        if item["id"] != "co2-monitor":
            assert "SensirionI2CScd4x" not in bp["firmware_code"], f"Template clone leak in {item['id']}"
        audit = verify_firmware_static(
            code=bp["firmware_code"],
            target_board=bp["board_env"],
            expected_pins=bp["pins"],
            bom=bp["bom"],
        )
        assert audit["compile_ready"] is True, f"Template {item['id']} failed static audit: {audit['errors']}"

    ams_low_vin = run_physics_analyses(
        [{"slug": "ams1117-3v3-ldo", "part_number": "AMS1117-3.3"}],
        supply_voltage_v=3.7,
    )
    tol_ams = next(c for c in ams_low_vin if c["id"] == "tolerance")
    assert tol_ams["status"] == "WARN" and "1.20V" in tol_ams["metric"]

    ap_low_vin = run_physics_analyses(
        [{"slug": "ap2112k-3v3-ldo", "part_number": "AP2112K-3.3TRG1"}],
        supply_voltage_v=3.7,
    )
    tol_ap = next(c for c in ap_low_vin if c["id"] == "tolerance")
    assert tol_ap["status"] == "PASS"

    enriched = enrich_bom_with_catalog([{"ref": "U1", "part_number": "BME280", "name": "Weather"}])
    assert enriched[0]["slug"] == "bme280-env-sensor"


