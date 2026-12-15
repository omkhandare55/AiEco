"""Real PlatformIO firmware compiler runner with safety sanitization."""

from __future__ import annotations

import base64
import re
import shutil
import subprocess
import tempfile
from pathlib import Path
from typing import Any

# Disallow directives in LLM-generated platformio.ini that can run arbitrary host scripts
_UNSAFE_INI_DIRECTIVES = re.compile(
    r"^\s*(extra_scripts|upload_command|custom_|debug_server|monitor_filters)\s*=",
    re.IGNORECASE | re.MULTILINE,
)
_GCC_DIAG_RE = re.compile(
    r"main\.cpp:(\d+)(?::\d+)?:\s*(fatal error|error|warning):\s*(.+)$",
    re.IGNORECASE,
)

_BOARD_DEFAULT_INI: dict[str, str] = {
    "ESP32-C3-DevKitM-1": (
        "[env:esp32c3]\n"
        "platform = espressif32\n"
        "board = esp32-c3-devkitm-1\n"
        "framework = arduino\n"
        "monitor_speed = 115200\n"
    ),
    "ESP32-S3-DevKitC-1": (
        "[env:esp32s3]\n"
        "platform = espressif32\n"
        "board = esp32-s3-devkitc-1\n"
        "framework = arduino\n"
        "monitor_speed = 115200\n"
    ),
    "Arduino-Uno-R3": (
        "[env:uno]\n"
        "platform = atmelavr\n"
        "board = uno\n"
        "framework = arduino\n"
        "monitor_speed = 115200\n"
    ),
    "Raspberry-Pi-Pico": (
        "[env:pico]\n"
        "platform = raspberrypi\n"
        "board = pico\n"
        "framework = arduino\n"
        "monitor_speed = 115200\n"
    ),
}


def get_compiler_status() -> dict[str, Any]:
    pio_path = shutil.which("pio") or shutil.which("platformio")
    if not pio_path:
        return {"available": False, "path": None, "version": None}
    try:
        proc = subprocess.run(
            [pio_path, "--version"],
            capture_output=True,
            text=True,
            timeout=10,
        )
        version = proc.stdout.strip() or proc.stderr.strip()
        return {"available": True, "path": pio_path, "version": version}
    except Exception as exc:
        return {"available": False, "path": pio_path, "version": f"probe error: {exc}"}


def _sanitize_platformio_ini(raw_ini: str | None, target_board: str) -> str:
    candidate = (raw_ini or "").strip()
    if not candidate or "[env:" not in candidate:
        return _BOARD_DEFAULT_INI.get(target_board, _BOARD_DEFAULT_INI["ESP32-C3-DevKitM-1"])
    cleaned_lines: list[str] = []
    for line in candidate.splitlines():
        if _UNSAFE_INI_DIRECTIVES.match(line):
            continue
        cleaned_lines.append(line)
    return "\n".join(cleaned_lines) + "\n"


def _parse_gcc_output(output_text: str) -> tuple[list[dict[str, Any]], list[dict[str, Any]]]:
    errors: list[dict[str, Any]] = []
    warnings: list[dict[str, Any]] = []
    seen: set[tuple[int | None, str, str]] = set()
    for line in output_text.splitlines():
        m = _GCC_DIAG_RE.search(line)
        if not m:
            continue
        line_no = int(m.group(1))
        kind = m.group(2).lower()
        msg = m.group(3).strip()
        key = (line_no, kind, msg)
        if key in seen:
            continue
        seen.add(key)
        diag = {"line": line_no, "severity": "warning" if kind == "warning" else "error", "message": msg}
        if kind == "warning":
            warnings.append(diag)
        else:
            errors.append(diag)
    return errors, warnings


def compile_with_platformio(
    *,
    target_board: str,
    firmware_code: str,
    platformio_ini: str | None = None,
    timeout_s: int = 120,
) -> dict[str, Any]:
    """Compile firmware inside an isolated temporary directory using PlatformIO CLI."""
    status = get_compiler_status()
    if not status["available"] or not status["path"]:
        return {
            "available": False,
            "compiler": "none (static audit fallback)",
            "success": False,
            "errors": [],
            "warnings": [
                {
                    "line": None,
                    "severity": "warning",
                    "message": "PlatformIO CLI (`pio`) is not installed on this server; real binary build skipped.",
                }
            ],
            "raw_log": "PlatformIO CLI (`pio`) not found on PATH.",
            "bin_base64": None,
            "binary_bytes": 0,
        }

    pio_bin = str(status["path"])
    safe_ini = _sanitize_platformio_ini(platformio_ini, target_board)

    with tempfile.TemporaryDirectory(prefix="aieco_pio_") as tmp_dir:
        proj = Path(tmp_dir)
        (proj / "platformio.ini").write_text(safe_ini, encoding="utf-8")
        src_dir = proj / "src"
        src_dir.mkdir(parents=True, exist_ok=True)
        (src_dir / "main.cpp").write_text(firmware_code, encoding="utf-8")

        try:
            proc = subprocess.run(
                [pio_bin, "run", "-d", str(proj)],
                capture_output=True,
                text=True,
                timeout=timeout_s,
            )
        except subprocess.TimeoutExpired:
            return {
                "available": True,
                "compiler": status["version"] or "pio",
                "success": False,
                "errors": [
                    {
                        "line": None,
                        "severity": "error",
                        "message": f"PlatformIO build timed out after {timeout_s}s.",
                    }
                ],
                "warnings": [],
                "raw_log": f"Timed out after {timeout_s}s.",
                "bin_base64": None,
                "binary_bytes": 0,
            }

        combined = "\n".join(part for part in (proc.stdout, proc.stderr) if part).strip()
        errors, warnings = _parse_gcc_output(combined)
        if proc.returncode != 0 and not errors:
            errors.append(
                {
                    "line": None,
                    "severity": "error",
                    "message": f"PlatformIO exited with code {proc.returncode}. Inspect raw compiler log.",
                }
            )

        bin_b64: str | None = None
        bin_bytes = 0
        if proc.returncode == 0:
            bins = list((proj / ".pio" / "build").glob("*/firmware.bin"))
            if bins:
                raw_bin = bins[0].read_bytes()
                bin_bytes = len(raw_bin)
                if bin_bytes <= 8 * 1024 * 1024:
                    bin_b64 = base64.b64encode(raw_bin).decode("ascii")

        return {
            "available": True,
            "compiler": status["version"] or "pio",
            "success": proc.returncode == 0,
            "errors": errors,
            "warnings": warnings,
            "raw_log": combined[-12000:],
            "bin_base64": bin_b64,
            "binary_bytes": bin_bytes,
        }
