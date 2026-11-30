#!/usr/bin/env python3
"""
Pedagogical, ADK 2.0 API, English-Language, Zero-Leak Manifest, and OpenXML PPTX Geometry Validator
for Classroom Slide Decks (slides/specs/*.json & doc/static/decks/adk-<deckKey>-*.{json,pptx}).
"""

import json
import os
import re
import sys
from pathlib import Path

from pptx import Presentation

SCRIPT_DIR = Path(__file__).resolve().parent
if str(SCRIPT_DIR) not in sys.path:
    sys.path.insert(0, str(SCRIPT_DIR))

from set_instructor_pin import derive_deck_key  # noqa: E402

REPO_ROOT = SCRIPT_DIR.parent
SPECS_DIR = REPO_ROOT / "slides" / "specs"
INSTRUCTOR_CONFIG_PATH = REPO_ROOT / "doc" / "src" / "data" / "instructorConfig.json"
MANIFEST_PATH = REPO_ROOT / "doc" / "src" / "data" / "slidesManifest.js"
LEGACY_REGISTRY_PATH = REPO_ROOT / "doc" / "src" / "data" / "slidesRegistry.js"
DECKS_DIR = REPO_ROOT / "doc" / "static" / "decks"
DEFAULT_DEV_PIN = "adk-trainer-2026"

VALID_ARCHETYPES = {
    "cover",
    "problem_hook",
    "architecture_flow",
    "bento_pillars",
    "code_spotlight",
    "ask_the_class",
    "gotchas_comparison",
    "lab_briefing",
    "debrief",
}

FORBIDDEN_PATTERNS = [
    (re.compile(r"gemini-3\.5-flash"), "Deprecated model gemini-3.5-flash (use gemini-3.8-flash)"),
    (re.compile(r"gemini-2\.0-flash"), "Deprecated model gemini-2.0-flash (use gemini-3.8-flash)"),
    (re.compile(r"gemini-(1\.5|2\.5)-"), "Deprecated legacy Gemini 1.5/2.5 model reference"),
    (re.compile(r"\.candidates\["), "Deprecated LlmResponse.candidates accessor (use .content)"),
]

ITALIAN_STOPWORDS = re.compile(
    r"\b(perché|quindi|oppure|lezione|studenti|relatore|domanda|risposta|questo|questa|dopo|prima)\b",
    re.IGNORECASE,
)


def validate_spec_and_pptx(spec_path: Path, deck_key: str) -> list[str]:
    errors: list[str] = []
    data = json.loads(spec_path.read_text(encoding="utf-8"))
    slug = data.get("moduleSlug", "")

    if slug != spec_path.stem:
        errors.append(f"{spec_path.name}: moduleSlug '{slug}' does not match filename stem '{spec_path.stem}'")

    slides = data.get("slides", [])
    if not (8 <= len(slides) <= 12):
        errors.append(f"{slug}: expected 8-12 slides, found {len(slides)}")

    if slides and slides[0].get("archetype") != "cover":
        errors.append(f"{slug}: first slide must have archetype 'cover'")

    archetypes_seen = {s.get("archetype") for s in slides}
    for req in ("lab_briefing", "debrief"):
        if req not in archetypes_seen:
            errors.append(f"{slug}: missing required '{req}' slide in classroom arc")

    raw_str = json.dumps(data, ensure_ascii=False)
    for pat, msg in FORBIDDEN_PATTERNS:
        if pat.search(raw_str):
            errors.append(f"{slug}: {msg}")

    m_it = ITALIAN_STOPWORDS.search(raw_str)
    if m_it:
        errors.append(f"{slug}: non-English word '{m_it.group(0)}' detected (Strict English Mandate)")

    num_ask_the_class = 0
    for idx, sl in enumerate(slides, start=1):
        sid = sl.get("id", f"slide-{idx}")
        arch = sl.get("archetype")
        if arch not in VALID_ARCHETYPES:
            errors.append(f"{slug} [{sid}]: invalid archetype '{arch}'")
        notes = (sl.get("speakerNotes") or "").strip()
        if len(notes.split()) < 18:
            errors.append(f"{slug} [{sid}]: speakerNotes too short ({len(notes.split())} words; minimum 18)")

        if arch == "code_spotlight":
            code_lines = (sl.get("code") or "").splitlines()
            if not (3 <= len(code_lines) <= 20):
                errors.append(f"{slug} [{sid}]: code_spotlight must have 3-20 lines (found {len(code_lines)})")
            for l_no, line_str in enumerate(code_lines, start=1):
                if len(line_str) > 76:
                    errors.append(
                        f"{slug} [{sid}]: code line {l_no} exceeds 76 chars ({len(line_str)} chars)"
                    )
            for s_idx, step in enumerate(sl.get("spotlightSteps") or [], start=1):
                rng = step.get("lines") or []
                if len(rng) != 2 or not all(isinstance(v, int) for v in rng):
                    errors.append(f"{slug} [{sid}]: spotlightSteps[{s_idx}] must specify [start, end] integers")
                else:
                    start, end = rng[0], rng[1]
                    if not (1 <= start <= end <= len(code_lines)):
                        errors.append(
                            f"{slug} [{sid}]: spotlightSteps[{s_idx}] lines [{start}, {end}] out of bounds 1..{len(code_lines)}"
                        )

        if arch == "ask_the_class":
            num_ask_the_class += 1
            opts = sl.get("options") or []
            c_idx = sl.get("correctIndex")
            if not (2 <= len(opts) <= 4):
                errors.append(f"{slug} [{sid}]: ask_the_class must have 2-4 options (found {len(opts)})")
            if not isinstance(c_idx, int) or not (0 <= c_idx < len(opts)):
                errors.append(
                    f"{slug} [{sid}]: ask_the_class correctIndex '{c_idx}' out of bounds 0..{len(opts) - 1}"
                )

    # Validate compiled static JSON deck
    json_deck_path = DECKS_DIR / f"adk-{deck_key}-{slug}.json"
    if not json_deck_path.exists():
        errors.append(f"{slug}: missing compiled JSON deck {json_deck_path.relative_to(REPO_ROOT)}")

    # Validate compiled OpenXML .pptx
    pptx_path = DECKS_DIR / f"adk-{deck_key}-{slug}.pptx"
    if not pptx_path.exists():
        errors.append(f"{slug}: missing compiled PPTX {pptx_path.relative_to(REPO_ROOT)}")
        return errors

    prs = Presentation(str(pptx_path))
    w_in = prs.slide_width.inches
    h_in = prs.slide_height.inches
    if abs(w_in - 13.333) > 0.05 or abs(h_in - 7.5) > 0.05:
        errors.append(f"{slug}: PPTX dimensions {w_in:.2f}x{h_in:.2f}\" != 13.33x7.50\"")

    expected_pptx_slides = len(slides) + num_ask_the_class
    if len(prs.slides) != expected_pptx_slides:
        errors.append(
            f"{slug}: PPTX has {len(prs.slides)} slides vs expected {expected_pptx_slides} "
            f"({len(slides)} base + {num_ask_the_class} ask_the_class debrief)"
        )

    for s_idx, p_slide in enumerate(prs.slides, start=1):
        notes_txt = p_slide.notes_slide.notes_text_frame.text.strip()
        if not notes_txt:
            errors.append(f"{slug}: PPTX slide {s_idx} has empty Speaker Notes")
        for shp in p_slide.shapes:
            right = shp.left.inches + shp.width.inches
            bottom = shp.top.inches + shp.height.inches
            if shp.left.inches < -0.05 or shp.top.inches < -0.05 or right > w_in + 0.08 or bottom > h_in + 0.08:
                errors.append(
                    f"{slug}: PPTX slide {s_idx} shape '{shp.name}' out of bounds "
                    f"(left={shp.left.inches:.2f}, top={shp.top.inches:.2f}, right={right:.2f}, bottom={bottom:.2f})"
                )

    return errors


def main() -> None:
    all_errors: list[str] = []

    if not INSTRUCTOR_CONFIG_PATH.exists():
        print("ERROR: Missing doc/src/data/instructorConfig.json", file=sys.stderr)
        sys.exit(1)

    cfg = json.loads(INSTRUCTOR_CONFIG_PATH.read_text(encoding="utf-8"))
    if "deckKey" in cfg:
        all_errors.append("instructorConfig.json must NOT contain 'deckKey' (memory-derived only)")
    if cfg.get("iterations") != 10000 or cfg.get("version") != 2:
        all_errors.append("instructorConfig.json must use version=2 and iterations=10000")

    if LEGACY_REGISTRY_PATH.exists():
        all_errors.append("Legacy doc/src/data/slidesRegistry.js must be removed (replaced by slidesManifest.js)")

    deck_key = derive_deck_key(os.environ.get("ADK_INSTRUCTOR_PIN", DEFAULT_DEV_PIN))

    if not MANIFEST_PATH.exists():
        all_errors.append("Missing doc/src/data/slidesManifest.js")
    else:
        manifest_txt = MANIFEST_PATH.read_text(encoding="utf-8")
        for forbidden_leak in ("speakerNotes", "correctIndex", deck_key):
            if forbidden_leak in manifest_txt:
                all_errors.append(f"slidesManifest.js leaked sensitive token '{forbidden_leak}'")

    spec_files = sorted(SPECS_DIR.glob("*.json"))
    if not spec_files:
        print("ERROR: No slide specs found in slides/specs/", file=sys.stderr)
        sys.exit(1)

    for sf in spec_files:
        all_errors.extend(validate_spec_and_pptx(sf, deck_key))

    if all_errors:
        print(f"FAILED: {len(all_errors)} slide validation error(s):", file=sys.stderr)
        for err in all_errors:
            print(f"  - {err}", file=sys.stderr)
        sys.exit(1)

    print(
        f"PASS: Validated {len(spec_files)} module slide deck(s) "
        "(zero-leak manifest + code line bounds + ADK 2.0 + OpenXML PPTX geometry & notes)."
    )


if __name__ == "__main__":
    main()
