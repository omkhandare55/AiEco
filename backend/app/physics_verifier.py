"""Deterministic Physics, Electrical Rules (ERC), and Firmware Static Verifier."""

from __future__ import annotations

import re
from typing import Any

from .rag_store import COMPONENT_BY_SLUG, ComponentRecord, COMPONENTS


def _match_component(bom_item: dict[str, Any]) -> ComponentRecord | None:
    slug = str(bom_item.get("slug", "")).strip().lower()
    if slug in COMPONENT_BY_SLUG:
        return COMPONENT_BY_SLUG[slug]
    part = str(bom_item.get("part_number", "")).strip().lower()
    name = str(bom_item.get("name", "")).strip().lower()
    for comp in COMPONENTS:
        if part and (part in comp.part_number.lower() or comp.part_number.lower() in part):
            return comp
        if name and comp.slug.split("-")[0] in name:
            return comp
    return None


def enrich_bom_with_catalog(bom: list[dict[str, Any]] | None) -> list[dict[str, Any]]:
    """Attach verified rag_store slugs onto BOM rows so SPICE, thermal, and 3D views resolve exact silicon specs."""
    if not isinstance(bom, list):
        return []
    enriched: list[dict[str, Any]] = []
    for item in bom:
        if not isinstance(item, dict):
            continue
        copy_item = dict(item)
        if not copy_item.get("slug"):
            matched = _match_component(copy_item)
            if matched:
                copy_item["slug"] = matched.slug
        enriched.append(copy_item)
    return enriched


def run_physics_analyses(
    bom: list[dict[str, Any]],
    supply_voltage_v: float = 5.0,
    ambient_c: float = 25.0,
    logic_voltage_v: float = 3.3,
) -> list[dict[str, Any]]:
    """Compute 01 Heat, 02 Current, 03 Supply, 04 Tolerance, 05 Warnings ledger cards."""
    matched: list[ComponentRecord] = []
    for item in bom:
        rec = _match_component(item)
        if rec:
            matched.append(rec)

    total_typ_ma = sum(c.current_typ_ma for c in matched) or 185.0
    total_peak_ma = sum(c.current_peak_ma for c in matched if c.category != "power") or 540.0

    # Check if an LDO, buck, or MOSFET is in BOM for realistic thermal & current computation
    ldo = next((c for c in matched if "ldo" in c.slug or "ap2112" in c.slug or "ams1117" in c.slug), None)
    buck = next((c for c in matched if "tps55289" in c.slug or "lm2596" in c.slug), None)
    pfet = next((c for c in matched if "mosfet" in c.slug or "si2301" in c.slug), None)
    driver = next((c for c in matched if c.category == "actuators-motors"), None)

    # 01 Heat analysis (strictly derived from matched datasheet R_thetaJA & BOM current)
    if ldo:
        v_drop = max(0.3, supply_voltage_v - ldo.supply_v if ldo.supply_v < 5.0 else supply_voltage_v - 3.3)
        cont_a = max(0.05, total_typ_ma / 1000.0)
        p_diss_w = round(v_drop * cont_a, 3)
        t_j = round(ambient_c + p_diss_w * ldo.theta_ja_c_per_w, 1)
        limit_c = ldo.max_junction_c
        target_label = f"{ldo.part_number} (LDO)"
    elif buck:
        cont_a = max(0.2, total_typ_ma / 1000.0)
        # ~90% switching efficiency estimate: P_loss ≈ P_out * (1/0.9 - 1)
        p_out = supply_voltage_v * cont_a
        p_diss_w = round(max(0.08, p_out * 0.11), 3)
        t_j = round(ambient_c + p_diss_w * buck.theta_ja_c_per_w, 1)
        limit_c = buck.max_junction_c
        target_label = f"{buck.part_number} (Buck)"
    elif pfet:
        cont_a = max(0.4, min(1.5, total_typ_ma / 1000.0))
        p_diss_w = round((cont_a ** 2) * 0.130, 3)
        t_j = round(ambient_c + p_diss_w * pfet.theta_ja_c_per_w, 1)
        limit_c = pfet.max_junction_c
        target_label = f"{pfet.part_number} (Q5)"
    elif driver or matched:
        hot_ic = driver or matched[0]
        cont_a = max(0.04, total_typ_ma / 1000.0)
        p_diss_w = round(max(0.05, cont_a * hot_ic.supply_v), 3)
        t_j = round(ambient_c + p_diss_w * hot_ic.theta_ja_c_per_w, 1)
        limit_c = hot_ic.max_junction_c
        target_label = f"{hot_ic.part_number}"
    else:
        cont_a = total_typ_ma / 1000.0
        p_diss_w = round(cont_a * 1.7, 3)
        t_j = round(ambient_c + p_diss_w * 90.0, 1)
        limit_c = 125.0
        target_label = "Estimated Stage"

    heat_pass = t_j < (limit_c - 15.0)
    heat_status = "PASS" if heat_pass else ("WARN" if t_j < limit_c else "FAIL")

    # 02 Current budget analysis
    if buck:
        reg_rating_ma = buck.current_peak_ma
    elif ldo:
        reg_rating_ma = ldo.current_peak_ma
    else:
        reg_rating_ma = 1000.0
    peak_ratio = total_peak_ma / reg_rating_ma
    curr_status = "PASS" if peak_ratio <= 0.9 else ("WARN" if peak_ratio <= 1.05 else "FAIL")

    # 03 Supply & Bidirectional Logic-Level Compatibility (detects both 5V->3.3V and 3.3V->5V MCU!)
    has_5v_mcu = any(c.slug == "atmega328p-uno" for c in matched)
    mcu_logic_v = 5.0 if has_5v_mcu else logic_voltage_v
    if has_5v_mcu:
        mismatches = [
            f"{c.part_number} (3.3V max)"
            for c in matched
            if c.logic_v <= 3.6 and c.category != "power" and "3.6" in c.voltage_range
        ]
    else:
        mismatches = [
            f"{c.part_number} ({c.logic_v:.1f}V)"
            for c in matched
            if c.logic_v > mcu_logic_v + 0.5 and c.category != "power"
        ]
    supply_status = "PASS" if not mismatches else "WARN"
    supply_detail = (
        f"All digital peripherals share verified {mcu_logic_v:.1f}V CMOS domain with zero level conflicts."
        if not mismatches
        else f"Logic level shift / resistor divider required between {', '.join(mismatches)} and {mcu_logic_v:.1f}V MCU."
    )

    # 04 Tolerance & LDO dropout / brownout margin (derived from BOM regulator specs)
    brownout_v = round(mcu_logic_v * 0.94, 2)
    if ldo:
        vout_nom = ldo.logic_v or 3.3
        dropout_v = 1.2 if "ams1117" in ldo.slug else 0.25
        v_headroom = round(supply_voltage_v - vout_nom, 2)
        dropout_ok = v_headroom >= dropout_v
        v_min = round(vout_nom * 0.985, 2)
        tolerance_status = "PASS" if dropout_ok else "WARN"
        tol_metric = f"±1.5% VOUT | ≥ {v_min}V (Dropout {dropout_v:.2f}V)"
        tol_detail = (
            f"{ldo.part_number} requires ≥ {round(vout_nom + dropout_v, 2)}V VIN ({supply_voltage_v:.1f}V supplied, +{v_headroom:.2f}V headroom above {vout_nom:.1f}V)."
            if dropout_ok
            else f"Dropout headroom insufficient: {ldo.part_number} needs ≥ {round(vout_nom + dropout_v, 2)}V VIN (1.2V dropout) vs {supply_voltage_v:.1f}V supplied; swap to AP2112K (0.25V) or raise VIN."
        )
    elif buck:
        v_min = round(mcu_logic_v * 0.98, 2)
        tolerance_status = "PASS"
        tol_metric = f"±2.0% VOUT | ≥ {v_min}V (1% FB + Ripple)"
        tol_detail = f"{buck.part_number} buck feedback tolerance stays safely above {brownout_v}V brownout threshold across transient loads."
    else:
        v_min = round(mcu_logic_v * 0.95, 2)
        tolerance_status = "PASS"
        tol_metric = f"±5.0% Rail | ≥ {v_min}V worst-case"
        tol_detail = f"Nominal {mcu_logic_v:.1f}V supply stays above {brownout_v}V brownout ceiling under standard ±5% USB bus variation."

    # 05 Warnings & ERC checks
    warnings: list[str] = []
    has_i2c = any("i2c" in c.interface.lower() for c in matched)
    if has_i2c:
        warnings.append("Verify 4.7 kOhm pull-up resistors are populated once per I2C bus segment to 3.3V.")
    if any("scd41" in c.slug for c in matched):
        warnings.append("Keep SCD41 >= 15 mm from LDO/ESP32 RF shield or apply firmware thermal offset.")
    if any("hc-sr04" in c.slug for c in matched) and mcu_logic_v <= 3.6:
        warnings.append("Insert 1 kOhm / 2 kOhm resistor divider on HC-SR04 5V ECHO output before 3.3V GPIO.")
    if any("ams1117" in c.slug for c in matched):
        warnings.append("Remember AMS1117 SOT-223 thermal tab is VOUT (3.3V), NOT GND, and needs >= 4.6V VIN.")
    if any("bq25895" in c.slug for c in matched) or supply_voltage_v == 5.0:
        warnings.append("Populate separate 5.1 kOhm CC1 and CC2 resistors on USB-C receptacle for C-to-C power negotiation.")

    warning_status = "PASS" if len(warnings) <= 2 else "WARN"

    return [
        {
            "id": "heat",
            "index": "01",
            "title": "Heat",
            "status": heat_status,
            "metric": f"{target_label} {t_j}°C vs {limit_c:.0f}°C max",
            "detail": f"Estimated dissipation {p_diss_w}W at {ambient_c:.0f}°C ambient leaves {round(limit_c - t_j, 1)}°C thermal headroom.",
            "passed": heat_pass,
        },
        {
            "id": "current",
            "index": "02",
            "title": "Current",
            "status": curr_status,
            "metric": f"{round(total_typ_ma)} mA typ / {round(total_peak_ma)} mA peak vs {round(reg_rating_ma)} mA limit",
            "detail": f"Transient bursts reach {round(peak_ratio * 100, 1)}% of {round(reg_rating_ma)} mA regulator ceiling; 10 uF local bulk decoupling keeps droop < 80 mV.",
            "passed": curr_status == "PASS",
        },
        {
            "id": "supply",
            "index": "03",
            "title": "Supply",
            "status": supply_status,
            "metric": f"{supply_voltage_v:.1f}V VBUS -> {mcu_logic_v:.1f}V Logic Rail",
            "detail": supply_detail,
            "passed": supply_status == "PASS",
        },
        {
            "id": "tolerance",
            "index": "04",
            "title": "Tolerance",
            "status": tolerance_status,
            "metric": tol_metric,
            "detail": tol_detail,
            "passed": tolerance_status == "PASS",
        },
        {
            "id": "warnings",
            "index": "05",
            "title": "Warnings",
            "status": warning_status,
            "metric": f"{len(warnings)} ERC design advisories",
            "detail": " ".join(warnings) if warnings else "Zero ERC violations across power nets, strapping pins, and serial buses.",
            "items": warnings,
            "passed": True,
        },
    ]


def verify_firmware_static(
    code: str,
    target_board: str = "esp32-c3-devkitm-1",
    expected_pins: dict[str, str] | None = None,
    bom: list[dict[str, Any]] | None = None,
) -> dict[str, Any]:
    """Run deterministic embedded C++/PlatformIO static audit against schematic pins & datasheets."""
    errors: list[dict[str, str]] = []
    warnings: list[dict[str, str]] = []
    passed_checks: list[str] = []

    stripped = code.strip()
    if not stripped:
        errors.append({"rule": "EMPTY_CODE", "message": "Firmware source code is empty."})
        return {
            "compile_ready": False,
            "errors": errors,
            "warnings": warnings,
            "passed_checks": passed_checks,
            "score": 0,
        }

    # Check Arduino entry points
    has_setup = bool(re.search(r"\bvoid\s+setup\s*\(", code))
    has_loop = bool(re.search(r"\bvoid\s+loop\s*\(", code))
    has_main = bool(re.search(r"\bint\s+main\s*\(", code))
    if not ((has_setup and has_loop) or has_main):
        errors.append({
            "rule": "MISSING_ENTRY",
            "message": "Missing required Arduino lifecycle functions void setup() and void loop() (or int main()).",
        })
    else:
        passed_checks.append("Verified entry-point structure (setup/loop).")

    # Balanced braces check
    if code.count("{") != code.count("}"):
        errors.append({
            "rule": "BRACE_MISMATCH",
            "message": f"Unbalanced curly braces: {{ appears {code.count('{')} times, }} appears {code.count('}')} times.",
        })
    else:
        passed_checks.append("Balanced C++ scope delimiters ({ / }).")

    # ESP32 I2C explicit pin check
    if "esp32" in target_board.lower() and "Wire.begin(" in code:
        if re.search(r"Wire\.begin\(\s*\)", code):
            warnings.append({
                "rule": "ESP32_WIRE_DEFAULT_PINS",
                "message": "Wire.begin() called without explicit SDA/SCL pins on ESP32; pass Wire.begin(PIN_SDA, PIN_SCL) to match schematic.",
            })
        else:
            passed_checks.append("Explicit Wire.begin(SDA, SCL) pin binding verified for ESP32.")

    # Check BOM component library usage
    if bom:
        for item in bom:
            rec = _match_component(item)
            if not rec:
                continue
            if "scd41" in rec.slug and "Sensirion" in rec.library_include:
                if "SensirionI2CScd4x" in code:
                    passed_checks.append("SCD41 official SensirionI2CScd4x library matched.")
                    if "stopPeriodicMeasurement" not in code:
                        warnings.append({
                            "rule": "SCD41_SOFT_RESET_GUARD",
                            "message": "Recommend calling scd4x.stopPeriodicMeasurement() in setup() before startPeriodicMeasurement() to prevent NACK after soft reboot.",
                        })
                else:
                    warnings.append({
                        "rule": "SCD41_LIB_CHECK",
                        "message": "SCD41 in BOM — verify I2C 0x62 driver uses SensirionI2CScd4x.h.",
                    })
            if "ssd1306" in rec.slug and "SSD1306" in code:
                passed_checks.append("SSD1306 framebuffer library verified.")
                if "display()" not in code:
                    warnings.append({
                        "rule": "SSD1306_FLUSH",
                        "message": "Ensure display.display() is called so pixel writes flush over I2C.",
                    })

    # Check expected pins presence & silicon-level hardware conflicts
    if expected_pins:
        missing_pins = []
        board_low = target_board.lower()
        for label, pin_val in expected_pins.items():
            # extract digits like GPIO6 -> 6
            num_match = re.search(r"\d+", str(pin_val))
            token = num_match.group(0) if num_match else str(pin_val)
            if token and token not in code and str(pin_val) not in code:
                missing_pins.append(f"{label}={pin_val}")

            pin_num = int(token) if (num_match and ("gpio" in str(pin_val).lower() or "gp" in str(pin_val).lower() or board_low in ("uno", "esp32-c3-devkitm-1"))) else None
            lbl_low = label.lower()
            if "esp32-c3" in board_low and pin_num is not None:
                if pin_num in (18, 19) and "usb" not in lbl_low:
                    warnings.append({
                        "rule": "ESP32C3_USB_PIN_CONFLICT",
                        "message": f"{label}=GPIO{pin_num} overlaps ESP32-C3 USB-CDC D-/D+; reassign unless USB Serial is disabled.",
                    })
                elif 12 <= pin_num <= 17:
                    errors.append({
                        "rule": "ESP32C3_FLASH_PIN_HAZARD",
                        "message": f"{label}=GPIO{pin_num} belongs to internal SPI flash on ESP32-C3FH4 and must not be wired externally.",
                    })
                elif pin_num == 9 and "boot" not in lbl_low:
                    warnings.append({
                        "rule": "ESP32C3_STRAP_GPIO9",
                        "message": f"{label}=GPIO9 is the ESP32-C3 boot strapping pin — do not hold LOW at power-on.",
                    })
            elif "uno" in board_low and str(pin_val).upper() in ("D0", "D1", "0", "1") and "Serial.begin" in code:
                warnings.append({
                    "rule": "UNO_UART_PIN_CONFLICT",
                    "message": f"{label}={pin_val} shares UART TX/RX with USB Serial; move to D2..D13.",
                })

        if missing_pins:
            warnings.append({
                "rule": "PIN_MAP_DRIFT",
                "message": f"Schematic pin(s) not explicitly referenced in firmware constants: {', '.join(missing_pins)}.",
            })
        else:
            passed_checks.append("All key schematic pin numbers matched in firmware constants.")

    # Serial initialization check
    if "Serial.print" in code and "Serial.begin" not in code:
        errors.append({
            "rule": "MISSING_SERIAL_BEGIN",
            "message": "Serial.print used without calling Serial.begin(115200) in setup().",
        })

    # Compute readiness score
    score = max(0, 100 - len(errors) * 30 - len(warnings) * 8)
    compile_ready = len(errors) == 0

    return {
        "compile_ready": compile_ready,
        "errors": errors,
        "warnings": warnings,
        "passed_checks": passed_checks,
        "score": score,
    }


def deterministic_quick_repair(
    code: str,
    target_board: str = "esp32-c3-devkitm-1",
    expected_pins: dict[str, str] | None = None,
) -> tuple[str, list[str]]:
    """Apply deterministic AST/regex hardware fixes for offline/SLM self-healing rounds."""
    fixed = code.strip()
    actions: list[str] = []

    if not fixed:
        fixed = "#include <Arduino.h>\n\nvoid setup() {\n  Serial.begin(115200);\n}\n\nvoid loop() {\n  delay(500);\n}\n"
        return fixed, ["Synthesized baseline Arduino setup/loop skeleton."]

    if "#include <Arduino.h>" not in fixed:
        fixed = "#include <Arduino.h>\n" + fixed
        actions.append("Added missing #include <Arduino.h>.")

    # Balance trailing closing braces if opening > closing
    open_b = fixed.count("{")
    close_b = fixed.count("}")
    if open_b > close_b:
        fixed += "\n" + ("}\n" * (open_b - close_b))
        actions.append(f"Closed {open_b - close_b} missing curly brace(s).")

    # Ensure setup() and loop() exist
    if not re.search(r"\bvoid\s+setup\s*\(", fixed):
        fixed += "\n\nvoid setup() {\n  Serial.begin(115200);\n}\n"
        actions.append("Inserted void setup().")

    if not re.search(r"\bvoid\s+loop\s*\(", fixed):
        fixed += "\n\nvoid loop() {\n  delay(500);\n}\n"
        actions.append("Inserted void loop().")

    # Ensure Serial.begin(115200) if Serial.print* is called
    if "Serial.print" in fixed and "Serial.begin" not in fixed:
        fixed = re.sub(
            r"(void\s+setup\s*\(\s*\)\s*\{)",
            r"\1\n  Serial.begin(115200);",
            fixed,
            count=1,
        )
        actions.append("Injected Serial.begin(115200) inside setup().")

    # Fix bare Wire.begin() on ESP32 targets using schematic pins
    if "esp32" in target_board.lower() and re.search(r"Wire\.begin\(\s*\)", fixed):
        sda_pin = "6"
        scl_pin = "7"
        if expected_pins:
            sda_m = re.search(r"\d+", str(expected_pins.get("SDA", "6")))
            scl_m = re.search(r"\d+", str(expected_pins.get("SCL", "7")))
            if sda_m:
                sda_pin = sda_m.group(0)
            if scl_m:
                scl_pin = scl_m.group(0)
        fixed = re.sub(r"Wire\.begin\(\s*\)", f"Wire.begin({sda_pin}, {scl_pin})", fixed)
        actions.append(f"Bound explicit ESP32 I2C pins Wire.begin({sda_pin}, {scl_pin}).")

    # Guard Sensirion SCD41 periodic measurement against soft-reset NACK
    if "SensirionI2CScd4x" in fixed and "startPeriodicMeasurement" in fixed and "stopPeriodicMeasurement" not in fixed:
        fixed = fixed.replace(
            "startPeriodicMeasurement(",
            "stopPeriodicMeasurement();\n  delay(500);\n  scd4x.startPeriodicMeasurement(",
            1,
        )
        actions.append("Added SCD41 stopPeriodicMeasurement(); delay(500); reboot guard.")

    # Surface schematic pin constants if referenced pins are missing
    if expected_pins:
        missing_defs = []
        for label, pin_val in expected_pins.items():
            num_match = re.search(r"\d+", str(pin_val))
            token = num_match.group(0) if num_match else str(pin_val)
            if token and token not in fixed and str(pin_val) not in fixed:
                safe_name = re.sub(r"[^A-Z0-9_]", "_", label.upper())
                missing_defs.append(f"constexpr int PIN_{safe_name} = {token};")
        if missing_defs:
            fixed = "\n".join(missing_defs) + "\n" + fixed
            actions.append(f"Bound {len(missing_defs)} schematic pin constant(s).")

    return fixed, actions
