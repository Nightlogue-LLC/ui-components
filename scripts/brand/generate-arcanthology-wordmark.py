"""Offline provenance tool for the Arcanthology wordmark (UICOMP-22). Not part of any build.

Sets the approved name in Boska Medium (500) and the existing "Puzzle Collection" subline in
Red Hat Display Regular (400), shaped with HarfBuzz using each font's own kerning, and writes the
result as plain vector outlines. No font file, glyph table or per-glyph symbol is emitted: every
line becomes one combined path, so the output is artwork, not a usable font.

Licensing: the ITF Free Font License 2.0 allows logos, wordmarks and vector files made through
normal use of Boska and does not treat them as Derivative Works. The Boska binary itself must not
be committed to this public repository; pass the path to your licensed private copy.

Requires (scratch environment only, never a package dependency): fonttools, brotli, uharfbuzz.

    python3 -I scripts/brand/generate-arcanthology-wordmark.py \
        --boska /path/to/private/Boska-Medium.woff2 \
        --red-hat src/themes/moonlit-oxblood/fonts/RedHatDisplay-Regular.woff2
"""

import argparse
import hashlib
import io
import json
from pathlib import Path

import uharfbuzz as hb
from fontTools.pens.boundsPen import BoundsPen
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
from fontTools.ttLib import TTFont

NAME = "Arcanthology"
SUBLINE = "PUZZLE COLLECTION"
# Subline is a supporting label: tracked caps, about 60% of the name's width, as in the
# previous approved lockup. The name itself is never tracked, squeezed or stretched.
SUBLINE_TRACKING_EM = 0.32
SUBLINE_WIDTH_RATIO = 0.6
GAP_RATIO = 0.42  # gap between name baseline/descenders and subline, in name cap heights
PAD = 4.0

ROOT = Path(__file__).resolve().parents[2]
OUT_TS = ROOT / "src/projects/grim-glimmer/wordmark-paths.ts"
OUT_ASSETS = ROOT / "src/projects/grim-glimmer/assets"
INK = {"light": "#170f12", "dark": "#efe8e2"}  # moonlit-oxblood --nl-color-text per mode


def load(path):
    """Decode in memory only (WOFF2 -> sfnt bytes for HarfBuzz); nothing is written to disk."""
    font = TTFont(path)
    font.flavor = None
    buf = io.BytesIO()
    font.save(buf)
    return font, buf.getvalue()


def shape(font, data, text, tracking_units=0.0):
    face = hb.Face(data)
    hbfont = hb.Font(face)
    buf = hb.Buffer()
    buf.add_str(text)
    buf.guess_segment_properties()
    hb.shape(hbfont, buf, {"kern": True, "liga": True})
    order = font.getGlyphOrder()
    x = 0.0
    placed = []
    for info, pos in zip(buf.glyph_infos, buf.glyph_positions):
        placed.append((order[info.codepoint], x + pos.x_offset, pos.y_offset))
        x += pos.x_advance + tracking_units
    return placed, x - tracking_units


def outline(font, placed, scale, dx, baseline):
    glyphs = font.getGlyphSet()
    pen = SVGPathPen(glyphs, ntos=lambda v: f"{v:.2f}".rstrip("0").rstrip("."))
    bounds = BoundsPen(glyphs)
    for name, gx, gy in placed:
        # font units are y-up; SVG is y-down
        t = (scale, 0, 0, -scale, dx + gx * scale, baseline - gy * scale)
        glyphs[name].draw(TransformPen(pen, t))
        glyphs[name].draw(TransformPen(bounds, t))
    return pen.getCommands(), bounds.bounds


def sha(path):
    return hashlib.sha256(Path(path).read_bytes()).hexdigest()


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--boska", required=True)
    ap.add_argument("--red-hat", required=True)
    args = ap.parse_args()

    boska, boska_data = load(args.boska)
    rhd, rhd_data = load(args.red_hat)
    assert boska["OS/2"].usWeightClass == 500, "expected Boska Medium (500)"
    assert rhd["OS/2"].usWeightClass == 400, "expected Red Hat Display Regular (400)"

    upm_b = boska["head"].unitsPerEm
    upm_r = rhd["head"].unitsPerEm
    name_size = 100.0
    s_name = name_size / upm_b
    cap_b = boska["OS/2"].sCapHeight * s_name

    placed, adv = shape(boska, boska_data, NAME)
    name_path, nb = outline(boska, placed, s_name, 0, 0)
    name_w = nb[2] - nb[0]

    # size the subline so its tracked width is a fixed fraction of the name width
    trial, trial_adv = shape(rhd, rhd_data, SUBLINE, SUBLINE_TRACKING_EM * upm_r)
    sub_scale = (name_w * SUBLINE_WIDTH_RATIO) / trial_adv
    sub_size = sub_scale * upm_r
    sub_w = trial_adv * sub_scale
    sub_baseline = nb[3] + GAP_RATIO * cap_b + rhd["OS/2"].sCapHeight * sub_scale
    sub_dx = nb[0] + (name_w - sub_w) / 2
    sub_path, sb = outline(rhd, trial, sub_scale, sub_dx, sub_baseline)

    def box(*bs):
        x0 = min(b[0] for b in bs) - PAD
        y0 = min(b[1] for b in bs) - PAD
        x1 = max(b[2] for b in bs) + PAD
        y1 = max(b[3] for b in bs) + PAD
        return [round(x0, 2), round(y0, 2), round(x1 - x0, 2), round(y1 - y0, 2)]

    name_box = box(nb)
    lockup_box = box(nb, sb)

    meta = {
        "boskaSha256": sha(args.boska),
        "redHatDisplaySha256": sha(args.red_hat),
        "nameSize": name_size,
        "sublineSize": round(sub_size, 3),
        "sublineTrackingEm": SUBLINE_TRACKING_EM,
    }

    ts = f"""// GENERATED by scripts/brand/generate-arcanthology-wordmark.py. Do not edit by hand.
// Arcanthology wordmark outlines: name in Boska Medium (500), subline in Red Hat Display
// Regular (400), shaped with each font's own kerning. Vector artwork only; no font data.
// Source font SHA-256 — Boska-Medium.woff2: {meta['boskaSha256']}
//                       RedHatDisplay-Regular.woff2:       {meta['redHatDisplaySha256']}

/** Product display name. One word, title case. */
export const ARCANTHOLOGY_NAME = '{NAME}';
/** Existing supporting line of the lockup (unchanged copy). */
export const ARCANTHOLOGY_SUBLINE = 'Puzzle Collection';

export const wordmarkNamePath = '{name_path}';
export const wordmarkSublinePath = '{sub_path}';
/** viewBox [x, y, width, height] for the name alone. */
export const wordmarkNameViewBox = {json.dumps(name_box)} as const;
/** viewBox [x, y, width, height] for the name plus subline lockup. */
export const wordmarkLockupViewBox = {json.dumps(lockup_box)} as const;
"""
    OUT_TS.write_text(ts)

    def svg(vb, paths, mode, title):
        d = "".join(f'<path d="{p}"/>' for p in paths)
        return (
            f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{" ".join(map(str, vb))}" '
            f'role="img" aria-labelledby="t"><title id="t">{title}</title>'
            f'<g fill="{INK[mode]}">{d}</g></svg>\n'
        )

    for mode in ("light", "dark"):
        (OUT_ASSETS / f"arcanthology-wordmark-{mode}.svg").write_text(
            svg(name_box, [name_path], mode, NAME)
        )
        (OUT_ASSETS / f"arcanthology-lockup-{mode}.svg").write_text(
            svg(lockup_box, [name_path, sub_path], mode, f"{NAME} — Puzzle Collection")
        )
    print(json.dumps({**meta, "nameViewBox": name_box, "lockupViewBox": lockup_box}, indent=2))


if __name__ == "__main__":
    main()
