"""Real CAD & EDA file exporters: parametric ASCII STL, SPICE netlist, KiCad netlist."""

from __future__ import annotations

import re
from typing import Any

from .rag_store import get_component


def _safe_id(value: str) -> str:
    cleaned = re.sub(r"[^A-Za-z0-9_]+", "_", value.strip())
    return cleaned.strip("_") or "NET"


def _add_box_triangles(
    triangles: list[
        tuple[tuple[float, float, float], tuple[float, float, float], tuple[float, float, float]]
    ],
    x0: float,
    y0: float,
    z0: float,
    x1: float,
    y1: float,
    z1: float,
) -> None:
    """Append 12 triangles for an axis-aligned rectangular solid."""
    triangles.append(((x0, y0, z0), (x1, y1, z0), (x1, y0, z0)))
    triangles.append(((x0, y0, z0), (x0, y1, z0), (x1, y1, z0)))
    triangles.append(((x0, y0, z1), (x1, y0, z1), (x1, y1, z1)))
    triangles.append(((x0, y0, z1), (x1, y1, z1), (x0, y1, z1)))
    triangles.append(((x0, y0, z0), (x1, y0, z0), (x1, y0, z1)))
    triangles.append(((x0, y0, z0), (x1, y0, z1), (x0, y0, z1)))
    triangles.append(((x0, y1, z0), (x1, y1, z1), (x1, y1, z0)))
    triangles.append(((x0, y1, z0), (x0, y1, z1), (x1, y1, z1)))
    triangles.append(((x0, y0, z0), (x0, y0, z1), (x0, y1, z1)))
    triangles.append(((x0, y0, z0), (x0, y1, z1), (x0, y1, z0)))
    triangles.append(((x1, y0, z0), (x1, y1, z1), (x1, y0, z1)))
    triangles.append(((x1, y0, z0), (x1, y1, z0), (x1, y1, z1)))


def _face_normal(
    a: tuple[float, float, float],
    b: tuple[float, float, float],
    c: tuple[float, float, float],
) -> tuple[float, float, float]:
    ux, uy, uz = b[0] - a[0], b[1] - a[1], b[2] - a[2]
    vx, vy, vz = c[0] - a[0], c[1] - a[1], c[2] - a[2]
    nx = uy * vz - uz * vy
    ny = uz * vx - ux * vz
    nz = ux * vy - uy * vx
    mag = (nx * nx + ny * ny + nz * nz) ** 0.5
    if mag < 1e-9:
        return (0.0, 0.0, 1.0)
    return (nx / mag, ny / mag, nz / mag)


def generate_enclosure_stl(
    *,
    title: str = "AiEco_Enclosure",
    length_mm: float = 95.0,
    width_mm: float = 65.0,
    height_mm: float = 30.0,
    wall_mm: float = 2.4,
) -> str:
    """Build a printable parametric open-top tray enclosure in ASCII STL format."""
    L = max(30.0, min(300.0, float(length_mm)))
    W = max(25.0, min(300.0, float(width_mm)))
    H = max(12.0, min(200.0, float(height_mm)))
    t = max(1.2, min(8.0, float(wall_mm)))
    t = min(t, L * 0.25, W * 0.25, H * 0.35)

    triangles: list[
        tuple[tuple[float, float, float], tuple[float, float, float], tuple[float, float, float]]
    ] = []

    _add_box_triangles(triangles, 0.0, 0.0, 0.0, L, W, t)
    _add_box_triangles(triangles, 0.0, 0.0, t, L, t, H)
    _add_box_triangles(triangles, 0.0, W - t, t, L, W, H)
    _add_box_triangles(triangles, 0.0, t, t, t, W - t, H)
    _add_box_triangles(triangles, L - t, t, t, L, W - t, H)

    solid_name = _safe_id(title)[:40]
    lines = [f"solid {solid_name}"]
    for a, b, c in triangles:
        nx, ny, nz = _face_normal(a, b, c)
        lines.append(f"  facet normal {nx:.6f} {ny:.6f} {nz:.6f}")
        lines.append("    outer loop")
        lines.append(f"      vertex {a[0]:.4f} {a[1]:.4f} {a[2]:.4f}")
        lines.append(f"      vertex {b[0]:.4f} {b[1]:.4f} {b[2]:.4f}")
        lines.append(f"      vertex {c[0]:.4f} {c[1]:.4f} {c[2]:.4f}")
        lines.append("    endloop")
        lines.append("  endfacet")
    lines.append(f"endsolid {solid_name}")
    return "\n".join(lines) + "\n"


def generate_spice_netlist(blueprint: dict[str, Any], supply_voltage_v: float = 5.0) -> str:
    """Export an ngspice / LTspice-compatible DC rail load verification netlist (.cir)."""
    title = str(blueprint.get("title") or "AiEco Circuit")
    bom = blueprint.get("bom") or []
    lines = [
        f"* AiEco SPICE Netlist — {title}",
        f"* Generated from verified BOM for supply verification V_SUPPLY={supply_voltage_v:.2f}V",
        f"V_SUPPLY VCC 0 DC {supply_voltage_v:.3f}",
        "R_ESR VCC VCC_RAIL 0.08",
        "E_LDO VCC_3V3 0 VALUE = { min(V(VCC_RAIL), 3.3) }",
        "C_BULK VCC_3V3 0 10u",
    ]
    for idx, item in enumerate(bom, start=1):
        ref_raw = str(item.get("ref") or f"U{idx}")
        part = str(item.get("part_number") or item.get("name") or f"PART_{idx}")
        slug = str(item.get("slug") or "")
        qty = max(1, int(item.get("qty") or 1))
        spec = get_component(slug) if slug else None
        cur_ma = float(spec.get("current_typ_ma", 12.0)) if spec else 12.0
        cur_ma = max(0.5, cur_ma * qty)
        v_op = float(spec.get("supply_v", 3.3)) if spec else 3.3
        v_nom = 3.3 if v_op <= 3.6 else min(supply_voltage_v, v_op)
        r_eq = max(1.0, (v_nom * 1000.0) / cur_ma)
        rail = "VCC_3V3" if v_op <= 3.6 and supply_voltage_v > 3.6 else "VCC_RAIL"
        ref = _safe_id(f"R_{ref_raw}_{part[:10]}")
        lines.append(f"* {ref_raw}: {part} (x{qty}) ~ {cur_ma:.1f}mA @ {v_nom:.2f}V")
        lines.append(f"{ref} {rail} 0 {r_eq:.2f}")

    lines.extend([".op", ".tran 1m 20m", ".end"])
    return "\n".join(lines) + "\n"


def _parse_net_node(raw_node: str, default_idx: int) -> tuple[str, str]:
    cleaned = raw_node.strip()
    if "." in cleaned:
        ref_part, pin_part = cleaned.split(".", 1)
        return _safe_id(ref_part), _safe_id(pin_part)
    if ":" in cleaned:
        ref_part, pin_part = cleaned.split(":", 1)
        return _safe_id(ref_part), _safe_id(pin_part)
    return f"U{default_idx}", _safe_id(cleaned)


def generate_kicad_netlist(blueprint: dict[str, Any]) -> str:
    """Export a valid KiCad S-expression netlist (.net) derived from BOM & nets."""
    title = str(blueprint.get("title") or "AiEco Schematic").replace('"', "'")
    bom = blueprint.get("bom") or []
    nets = blueprint.get("nets") or []

    comp_blocks: list[str] = []
    for idx, item in enumerate(bom, start=1):
        ref = str(item.get("ref") or f"U{idx}").replace('"', "'")
        part = str(item.get("part_number") or item.get("name") or f"Part{idx}").replace('"', "'")
        pkg = str(item.get("package") or "Module").replace('"', "'")
        comp_blocks.append(
            f'    (comp (ref "{ref}")\n'
            f'      (value "{part}")\n'
            f'      (footprint "AiEco:{_safe_id(pkg)}")\n'
            f'      (datasheet "~"))'
        )

    net_blocks: list[str] = []
    for code, net in enumerate(nets, start=1):
        net_name = str(net.get("name") or f"NET_{code}").replace('"', "'")
        raw_nodes = net.get("nodes") or []
        node_lines = []
        for n_idx, rn in enumerate(raw_nodes, start=1):
            ref, pin = _parse_net_node(str(rn), n_idx)
            node_lines.append(f'      (node (ref "{ref}") (pin "{pin}"))')
        if node_lines:
            net_blocks.append(
                f'    (net (code "{code}") (name "/{net_name}")\n'
                + "\n".join(node_lines)
                + ")"
            )

    return (
        '(export (version "E")\n'
        "  (design\n"
        f'    (source "{title}")\n'
        '    (tool "AiEco EDA Netlist Exporter 1.0"))\n'
        "  (components\n"
        + "\n".join(comp_blocks)
        + "\n  )\n"
        "  (nets\n"
        + "\n".join(net_blocks)
        + "\n  )\n)\n"
    )
