#!/usr/bin/env python3
"""
Pedagogical, Anti-Wall-of-Text (v2 Visual Keynote), ADK 2.0 API, English-Language,
Zero-Leak Manifest, and OpenXML PPTX Picture/Geometry Validator.
"""

import json
import os
import re
import sys
from pathlib import Path

from pptx import Presentation
from pptx.enum.shapes import MSO_SHAPE_TYPE

SCRIPT_DIR = Path(__file__).resolve().parent
if str(SCRIPT_DIR) not in sys.path:
    sys.path.insert(0, str(SCRIPT_DIR))

from set_instructor_pin import derive_deck_key  # noqa: E402

REPO_ROOT = SCRIPT_DIR.parent
SPECS_DIR = REPO_ROOT / "slides" / "specs"
ASSETS_DIR = REPO_ROOT / "slides" / "assets"
INSTRUCTOR_CONFIG_PATH = REPO_ROOT / "doc" / "src" / "data" / "instructorConfig.json"
MANIFEST_PATH = REPO_ROOT / "doc" / "src" / "data" / "slidesManifest.js"
LEGACY_REGISTRY_PATH = REPO_ROOT / "doc" / "src" / "data" / "slidesRegistry.js"
DECKS_DIR = REPO_ROOT / "doc" / "static" / "decks"
DECKS_IMG_DIR = DECKS_DIR / "img"
DEFAULT_DEV_PIN = "adk-trainer-2026"

VALID_ARCHETYPES = {
    "cover",
    "visual_story",
    "problem_hook",
    "architecture_flow",
    "bento_pillars",
    "code_spotlight",
    "ask_the_class",
    "gotchas_comparison",
    "lab_briefing",
    "debrief",
}

MAX_ITEM_WORDS = 16
MAX_SLIDE_PROSE_WORDS = 72
MIN_SPEAKER_NOTES_WORDS = 28
MIN_VISUAL_SLIDES_PER_MODULE = 4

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


def wc(text: str) -> int:
    return len((text or "").strip().split())


def check_slide_word_budgets(slug: str, sid: str, sl: dict) -> list[str]:
    errs: list[str] = []
    arch = sl.get("archetype")
    items_to_check: list[tuple[str, str]] = []

    if sl.get("subtitle"):
        items_to_check.append(("subtitle", sl["subtitle"]))

    if arch == "cover":
        for i, obj in enumerate(sl.get("objectives") or [], 1):
            items_to_check.append((f"objectives[{i}]", obj))
    elif arch == "visual_story":
        for i, pt in enumerate(sl.get("points") or [], 1):
            items_to_check.append((f"points[{i}].text", pt.get("text", "")))
    elif arch == "problem_hook":
        for i, p in enumerate((sl.get("before") or {}).get("points") or [], 1):
            items_to_check.append((f"before.points[{i}]", p))
        for i, p in enumerate((sl.get("after") or {}).get("points") or [], 1):
            items_to_check.append((f"after.points[{i}]", p))
        if sl.get("takeawayBanner"):
            items_to_check.append(("takeawayBanner", sl["takeawayBanner"]))
    elif arch == "architecture_flow":
        for i, n in enumerate(sl.get("nodes") or [], 1):
            items_to_check.append((f"nodes[{i}].subtitle", n.get("subtitle", "")))
        for i, h in enumerate(sl.get("highlights") or [], 1):
            items_to_check.append((f"highlights[{i}].body", h.get("body", "")))
    elif arch == "bento_pillars":
        for i, c in enumerate(sl.get("cards") or [], 1):
            if c.get("description"):
                items_to_check.append((f"cards[{i}].description", c["description"]))
            for j, b in enumerate(c.get("bullets") or [], 1):
                items_to_check.append((f"cards[{i}].bullets[{j}]", b))
    elif arch == "code_spotlight":
        for i, s in enumerate(sl.get("spotlightSteps") or [], 1):
            items_to_check.append((f"spotlightSteps[{i}].caption", s.get("caption", "")))
        for i, c in enumerate(sl.get("callouts") or [], 1):
            items_to_check.append((f"callouts[{i}].body", c.get("body", "")))
    elif arch == "ask_the_class":
        for i, o in enumerate(sl.get("options") or [], 1):
            items_to_check.append((f"options[{i}]", o))
    elif arch == "gotchas_comparison":
        for i, d in enumerate(sl.get("donts") or [], 1):
            items_to_check.append((f"donts[{i}].detail", d.get("detail", "")))
        for i, d in enumerate(sl.get("dos") or [], 1):
            items_to_check.append((f"dos[{i}].detail", d.get("detail", "")))
    elif arch == "lab_briefing":
        items_to_check.append(("goal", sl.get("goal", "")))
        for i, st in enumerate(sl.get("steps") or [], 1):
            items_to_check.append((f"steps[{i}].detail", st.get("detail", "")))
    elif arch == "debrief":
        for i, tk in enumerate(sl.get("takeaways") or [], 1):
            items_to_check.append((f"takeaways[{i}].body", tk.get("body", "")))

    total_words = wc(sl.get("title", ""))
    for field_name, txt in items_to_check:
        count = wc(txt)
        total_words += count
        if count > MAX_ITEM_WORDS:
            errs.append(
                f"{slug} [{sid}] {field_name}: {count} words exceeds {MAX_ITEM_WORDS}-word Keynote cap ('{txt}')"
            )

    if arch == "ask_the_class":
        q_words = wc(sl.get("question", ""))
        total_words += q_words
        if q_words > 28:
            errs.append(f"{slug} [{sid}] question: {q_words} words exceeds 28-word cap")

    if total_words > MAX_SLIDE_PROSE_WORDS:
        errs.append(
            f"{slug} [{sid}]: {total_words} total visible words exceeds {MAX_SLIDE_PROSE_WORDS}-word Keynote cap"
        )

    return errs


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
    num_visual_slides = 0

    for idx, sl in enumerate(slides, start=1):
        sid = sl.get("id", f"slide-{idx}")
        arch = sl.get("archetype")
        if arch not in VALID_ARCHETYPES:
            errors.append(f"{slug} [{sid}]: invalid archetype '{arch}'")

        notes = (sl.get("speakerNotes") or "").strip()
        if wc(notes) < MIN_SPEAKER_NOTES_WORDS:
            errors.append(
                f"{slug} [{sid}]: speakerNotes too short ({wc(notes)} words; minimum {MIN_SPEAKER_NOTES_WORDS} to preserve deep teaching context)"
            )

        errors.extend(check_slide_word_budgets(slug, sid, sl))

        if sl.get("image"):
            num_visual_slides += 1
            src_img = ASSETS_DIR / slug / sl["image"]
            if not src_img.exists():
                errors.append(f"{slug} [{sid}]: missing source image {src_img.relative_to(REPO_ROOT)}")
            stem = Path(sl["image"]).stem
            web_img = DECKS_IMG_DIR / f"adk-{deck_key}-{slug}-{stem}.jpg"
            if not web_img.exists():
                errors.append(f"{slug} [{sid}]: missing compiled Web image {web_img.relative_to(REPO_ROOT)}")

        if arch == "code_spotlight":
            code_lines = (sl.get("code") or "").splitlines()
            if not (3 <= len(code_lines) <= 20):
                errors.append(f"{slug} [{sid}]: code_spotlight must have 3-20 lines (found {len(code_lines)})")
            for l_no, line_str in enumerate(code_lines, start=1):
                if len(line_str) > 76:
                    errors.append(f"{slug} [{sid}]: code line {l_no} exceeds 76 chars ({len(line_str)} chars)")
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
                errors.append(f"{slug} [{sid}]: ask_the_class correctIndex '{c_idx}' out of bounds")

    if num_visual_slides < MIN_VISUAL_SLIDES_PER_MODULE:
        errors.append(
            f"{slug}: only {num_visual_slides} visual slide(s) with Nano Banana artwork (minimum {MIN_VISUAL_SLIDES_PER_MODULE} required)"
        )

    json_deck_path = DECKS_DIR / f"adk-{deck_key}-{slug}.json"
    if not json_deck_path.exists():
        errors.append(f"{slug}: missing compiled JSON deck {json_deck_path.relative_to(REPO_ROOT)}")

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
        errors.append(f"{slug}: PPTX has {len(prs.slides)} slides vs expected {expected_pptx_slides}")

    pptx_pictures = 0
    for s_idx, p_slide in enumerate(prs.slides, start=1):
        notes_txt = p_slide.notes_slide.notes_text_frame.text.strip()
        if not notes_txt:
            errors.append(f"{slug}: PPTX slide {s_idx} has empty Speaker Notes")
        for shp in p_slide.shapes:
            if shp.shape_type == MSO_SHAPE_TYPE.PICTURE:
                pptx_pictures += 1
            right = shp.left.inches + shp.width.inches
            bottom = shp.top.inches + shp.height.inches
            if shp.left.inches < -0.05 or shp.top.inches < -0.05 or right > w_in + 0.08 or bottom > h_in + 0.08:
                errors.append(
                    f"{slug}: PPTX slide {s_idx} shape '{shp.name}' out of bounds "
                    f"(left={shp.left.inches:.2f}, top={shp.top.inches:.2f}, right={right:.2f}, bottom={bottom:.2f})"
                )

    if pptx_pictures < MIN_VISUAL_SLIDES_PER_MODULE:
        errors.append(
            f"{slug}: PPTX contains only {pptx_pictures} embedded Picture shape(s) (expected >= {MIN_VISUAL_SLIDES_PER_MODULE})"
        )

    return errors


def main() -> None:
    all_errors: list[str] = []

    if not INSTRUCTOR_CONFIG_PATH.exists():
        print("ERROR: Missing doc/src/data/instructorConfig.json", file=sys.stderr)
        sys.exit(1)

    cfg = json.loads(INSTRUCTOR_CONFIG_PATH.read_text(encoding="utf-8"))
    if "deckKey" in cfg:
        all_errors.append("instructorConfig.json must NOT contain 'deckKey'")
    if cfg.get("iterations") != 10000 or cfg.get("version") != 2:
        all_errors.append("instructorConfig.json must use version=2 and iterations=10000")

    if LEGACY_REGISTRY_PATH.exists():
        all_errors.append("Legacy doc/src/data/slidesRegistry.js must be removed")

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
        f"PASS: Validated {len(spec_files)} Visual Keynote deck(s) "
        f"(<= {MAX_ITEM_WORDS}w/item, <= {MAX_SLIDE_PROSE_WORDS}w/slide, >= {MIN_VISUAL_SLIDES_PER_MODULE} Nano Banana visuals, PPTX geometry & notes)."
    )


if __name__ == "__main__":
    main()
