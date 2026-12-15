#!/usr/bin/env python3
"""
v3 Piero Angela Storytelling & Ligne Claire Storyboard Validator.
Verifies:
  - 5-Act narrative flow (narrativeLead on every content slide, substantive explanations >= 10 words, <= 48 words/item)
  - >= 5 Ligne Claire storyboard plates per module and >= 3 slides with coordinate-pinned imageCallouts
  - ADK 2.0 API accuracy, 100% English language compliance, zero manifest leakage, and OpenXML PPTX geometry.
"""

import ast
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
INSTRUCTOR_FAQ_PATH = REPO_ROOT / "slides" / "instructor-faq.json"
INSTRUCTOR_CONFIG_PATH = REPO_ROOT / "doc" / "src" / "data" / "instructorConfig.json"
MANIFEST_PATH = REPO_ROOT / "doc" / "src" / "data" / "slidesManifest.js"
LEGACY_REGISTRY_PATH = REPO_ROOT / "doc" / "src" / "data" / "slidesRegistry.js"
DECKS_DIR = REPO_ROOT / "doc" / "static" / "decks"
DECKS_IMG_DIR = DECKS_DIR / "img"
DEFAULT_DEV_PIN = "adk-trainer-2026"

VALID_ARCHETYPES = {
    "cover",
    "story_scene",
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

MAX_ITEM_WORDS = 48
MAX_SLIDE_PROSE_WORDS = 165
MIN_NARRATIVE_LEAD_WORDS = 12
MAX_NARRATIVE_LEAD_WORDS = 42
MIN_SPEAKER_NOTES_WORDS = 40
MIN_VISUAL_SLIDES_PER_MODULE = 5
MIN_ANNOTATED_CALLOUT_SLIDES = 3

VALID_MODULE_NUMBERS = {f"{i:02d}" for i in range(1, 51)}
SAFE_SLUG_RE = re.compile(r"^[a-z0-9][a-z0-9_-]*$")
SAFE_IMG_RE = re.compile(r"^[a-zA-Z0-9][a-zA-Z0-9._-]*\.(?:png|jpg|jpeg|webp)$")
ITALIC_LEAK_RE = re.compile(r"(?<!\*)\*[A-Za-z0-9][^*\n]{1,40}[A-Za-z0-9]\*(?!\*)")

FORBIDDEN_PATTERNS = [
    (re.compile(r"gemini-(?:1\.[0-9]|2\.[0-9]|3\.[0-5])\b"), "Deprecated pre-3.6 Gemini model reference (use gemini-3.8-flash / gemini-3.8-pro / gemini-3.8-live)"),
    (re.compile(r"\bGemini\s+(?:1\.[0-9]|2\.[0-9]|3\.[0-5])\b"), "Deprecated pre-3.6 Gemini prose reference"),
    (re.compile(r"\.candidates\b"), "Deprecated LlmResponse.candidates accessor (use .content)"),
    (re.compile(r"\bAIza[0-9A-Za-z_-]{35}\b"), "Potential hardcoded Google API key"),
]

ITALIAN_STOPWORDS = re.compile(
    r"\b(perché|quindi|oppure|lezione|studenti|relatore|domanda|risposta|questo|questa|dopo|prima)\b",
    re.IGNORECASE,
)


def wc(text: str) -> int:
    clean = re.sub(r"[*`]", "", text or "")
    return len(clean.strip().split())


def check_narrative_and_density(slug: str, sid: str, sl: dict) -> list[str]:
    errs: list[str] = []
    arch = sl.get("archetype")
    items: list[tuple[str, str, int]] = []  # (field, text, min_words)

    if arch != "cover":
        lead = sl.get("narrativeLead", "")
        lw = wc(lead)
        if not (MIN_NARRATIVE_LEAD_WORDS <= lw <= MAX_NARRATIVE_LEAD_WORDS):
            errs.append(
                f"{slug} [{sid}] narrativeLead: expected {MIN_NARRATIVE_LEAD_WORDS}-{MAX_NARRATIVE_LEAD_WORDS} words to connect the story, found {lw}"
            )

    if arch == "cover":
        for i, obj in enumerate(sl.get("objectives") or [], 1):
            items.append((f"objectives[{i}]", obj, 7))
    elif arch in ("story_scene", "visual_story"):
        for i, pt in enumerate(sl.get("points") or [], 1):
            items.append((f"points[{i}].text", pt.get("text", ""), 14))
        if sl.get("sceneTakeaway"):
            items.append(("sceneTakeaway", sl["sceneTakeaway"], 8))
    elif arch == "problem_hook":
        for i, p in enumerate((sl.get("before") or {}).get("points") or [], 1):
            items.append((f"before.points[{i}]", p, 10))
        for i, p in enumerate((sl.get("after") or {}).get("points") or [], 1):
            items.append((f"after.points[{i}]", p, 10))
        if sl.get("takeawayBanner"):
            items.append(("takeawayBanner", sl["takeawayBanner"], 8))
    elif arch == "architecture_flow":
        for i, n in enumerate(sl.get("nodes") or [], 1):
            items.append((f"nodes[{i}].subtitle", n.get("subtitle", ""), 5))
        for i, h in enumerate(sl.get("highlights") or [], 1):
            items.append((f"highlights[{i}].body", h.get("body", ""), 10))
    elif arch == "bento_pillars":
        for i, c in enumerate(sl.get("cards") or [], 1):
            if c.get("description"):
                items.append((f"cards[{i}].description", c["description"], 10))
            for j, b in enumerate(c.get("bullets") or [], 1):
                items.append((f"cards[{i}].bullets[{j}]", b, 5))
    elif arch == "code_spotlight":
        for i, s in enumerate(sl.get("spotlightSteps") or [], 1):
            items.append((f"spotlightSteps[{i}].caption", s.get("caption", ""), 10))
        for i, c in enumerate(sl.get("callouts") or [], 1):
            items.append((f"callouts[{i}].body", c.get("body", ""), 10))
    elif arch == "ask_the_class":
        for i, o in enumerate(sl.get("options") or [], 1):
            items.append((f"options[{i}]", o, 6))
    elif arch == "gotchas_comparison":
        for i, d in enumerate(sl.get("donts") or [], 1):
            items.append((f"donts[{i}].detail", d.get("detail", ""), 10))
        for i, d in enumerate(sl.get("dos") or [], 1):
            items.append((f"dos[{i}].detail", d.get("detail", ""), 10))
    elif arch == "lab_briefing":
        items.append(("goal", sl.get("goal", ""), 10))
        for i, st in enumerate(sl.get("steps") or [], 1):
            items.append((f"steps[{i}].detail", st.get("detail", ""), 7))
    elif arch == "debrief":
        for i, tk in enumerate(sl.get("takeaways") or [], 1):
            items.append((f"takeaways[{i}].body", tk.get("body", ""), 12))

    total_words = wc(sl.get("title", "")) + wc(sl.get("narrativeLead", ""))
    for field_name, txt, min_w in items:
        count = wc(txt)
        total_words += count
        if count < min_w:
            errs.append(
                f"{slug} [{sid}] {field_name}: too shallow/telegraphic ({count} words < {min_w}; explain the 'why')"
            )
        if count > MAX_ITEM_WORDS:
            errs.append(
                f"{slug} [{sid}] {field_name}: {count} words exceeds {MAX_ITEM_WORDS}-word readability cap"
            )

    if arch == "ask_the_class":
        q_words = wc(sl.get("question", ""))
        total_words += q_words
        if not (14 <= q_words <= 45):
            errs.append(f"{slug} [{sid}] question: expected 14-45 words, found {q_words}")

    if total_words > MAX_SLIDE_PROSE_WORDS:
        errs.append(
            f"{slug} [{sid}]: {total_words} total words exceeds {MAX_SLIDE_PROSE_WORDS}-word slide cap"
        )

    return errs


def validate_spec_and_pptx(spec_path: Path, deck_key: str) -> list[str]:
    errors: list[str] = []
    data = json.loads(spec_path.read_text(encoding="utf-8"))
    slug = data.get("moduleSlug", "")

    if slug != spec_path.stem or not SAFE_SLUG_RE.match(slug):
        errors.append(f"{spec_path.name}: invalid or mismatched moduleSlug '{slug}'")

    slides = data.get("slides", [])
    if not (10 <= len(slides) <= 13):
        errors.append(f"{slug}: expected 10-13 slides for 5-Act story arc, found {len(slides)}")

    if slides and slides[0].get("archetype") != "cover":
        errors.append(f"{slug}: first slide must have archetype 'cover'")

    archetypes_seen = {s.get("archetype") for s in slides}
    for req in ("lab_briefing", "debrief"):
        if req not in archetypes_seen:
            errors.append(f"{slug}: missing required '{req}' slide")
    if not ({"story_scene", "visual_story"} & archetypes_seen):
        errors.append(f"{slug}: missing narrative 'story_scene' slide")

    raw_str = json.dumps(data, ensure_ascii=False)
    for pat, msg in FORBIDDEN_PATTERNS:
        if pat.search(raw_str):
            errors.append(f"{slug}: {msg}")

    m_it = ITALIAN_STOPWORDS.search(raw_str)
    if m_it:
        errors.append(f"{slug}: non-English word '{m_it.group(0)}' detected (Strict English Mandate)")

    num_ask_the_class = 0
    num_visual_slides = 0
    num_callout_slides = 0

    for idx, sl in enumerate(slides, start=1):
        sid = sl.get("id", f"slide-{idx}")
        arch = sl.get("archetype")
        if arch not in VALID_ARCHETYPES:
            errors.append(f"{slug} [{sid}]: invalid archetype '{arch}'")

        notes = (sl.get("speakerNotes") or "").strip()
        if wc(notes) < MIN_SPEAKER_NOTES_WORDS:
            errors.append(
                f"{slug} [{sid}]: speakerNotes too short ({wc(notes)} words; minimum {MIN_SPEAKER_NOTES_WORDS})"
            )

        errors.extend(check_narrative_and_density(slug, sid, sl))

        if sl.get("image"):
            num_visual_slides += 1
            if sl.get("imageLayout") == "top_banner":
                errors.append(f"{slug} [{sid}]: imageLayout 'top_banner' is deprecated (use 'left' to preserve 16:9 callout stage)")
            img_val = str(sl["image"])
            if not SAFE_IMG_RE.match(img_val):
                errors.append(f"{slug} [{sid}]: unsafe image filename '{img_val}'")
            assets_base = (ASSETS_DIR / slug).resolve()
            src_img = (assets_base / img_val).resolve()
            if not src_img.is_relative_to(assets_base):
                errors.append(f"{slug} [{sid}]: image path traversal blocked for '{img_val}'")
            elif not src_img.exists():
                errors.append(f"{slug} [{sid}]: missing source image {src_img.relative_to(REPO_ROOT)}")
            stem = Path(sl["image"]).stem
            web_img = DECKS_IMG_DIR / f"adk-{deck_key}-{slug}-{stem}.webp"
            if not web_img.exists():
                errors.append(f"{slug} [{sid}]: missing compiled Web image {web_img.relative_to(REPO_ROOT)}")

            callouts = sl.get("imageCallouts") or []
            if callouts:
                num_callout_slides += 1
                if len(callouts) > 4:
                    errors.append(f"{slug} [{sid}]: max 4 imageCallouts per storyboard (found {len(callouts)})")
                for c_i, co in enumerate(callouts, 1):
                    lbl = str(co.get("label", ""))
                    if not (3 <= len(lbl) <= 38):
                        errors.append(
                            f"{slug} [{sid}] imageCallouts[{c_i}]: label '{lbl}' must be 3-38 chars"
                        )
                    cx, cy = float(co.get("x", -1)), float(co.get("y", -1))
                    if not (0.08 <= cx <= 0.92 and 0.08 <= cy <= 0.92):
                        errors.append(
                            f"{slug} [{sid}] imageCallouts[{c_i}]: coordinates ({cx}, {cy}) must stay within 0.08..0.92"
                        )

        if arch == "code_spotlight":
            code_raw = sl.get("code") or ""
            lang = sl.get("language") or "python"
            if lang == "python":
                try:
                    ast.parse(code_raw)
                    compile(code_raw, sl.get("filename") or f"{sid}.py", "exec")
                except SyntaxError as exc:
                    errors.append(f"{slug} [{sid}]: Python syntax/scope error in code_spotlight line {exc.lineno}: {exc.msg}")
            elif lang == "json":
                try:
                    json.loads(code_raw)
                except Exception as exc:
                    errors.append(f"{slug} [{sid}]: JSON syntax error in code_spotlight: {exc}")
            code_lines = code_raw.splitlines()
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
                            f"{slug} [{sid}]: spotlightSteps[{s_idx}] lines [{start}, {end}] out of bounds"
                        )

        if arch == "ask_the_class":
            num_ask_the_class += 1
            opts = sl.get("options") or []
            c_idx = sl.get("correctIndex")
            if not (2 <= len(opts) <= 4):
                errors.append(f"{slug} [{sid}]: ask_the_class must have 2-4 options")
            if not isinstance(c_idx, int) or not (0 <= c_idx < len(opts)):
                errors.append(f"{slug} [{sid}]: ask_the_class correctIndex '{c_idx}' out of bounds")
            else:
                ans_txt = str(sl.get("answer") or "")
                m_opt = re.search(r"\bOption\s+([ABCD])\b", ans_txt)
                expected_let = ["A", "B", "C", "D"][c_idx]
                if m_opt and m_opt.group(1) != expected_let:
                    errors.append(
                        f"{slug} [{sid}]: ask_the_class answer mentions Option {m_opt.group(1)} "
                        f"but correctIndex={c_idx} (Option {expected_let})"
                    )

    if num_visual_slides < MIN_VISUAL_SLIDES_PER_MODULE:
        errors.append(
            f"{slug}: only {num_visual_slides} Ligne Claire storyboard slide(s) (minimum {MIN_VISUAL_SLIDES_PER_MODULE} required)"
        )
    if num_callout_slides < MIN_ANNOTATED_CALLOUT_SLIDES:
        errors.append(
            f"{slug}: only {num_callout_slides} slide(s) with annotated imageCallouts (minimum {MIN_ANNOTATED_CALLOUT_SLIDES} required)"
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
        callout_boxes: list[tuple[str, float, float, float, float]] = []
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
            if shp.has_text_frame:
                tf = shp.text_frame
                txt = tf.text or ""
                if txt.startswith("● ") and not txt.startswith("● ● ●"):
                    callout_boxes.append((txt, shp.left.inches, shp.top.inches, right, bottom))
                elif tf.word_wrap and ("**" in txt or "`" in txt or ITALIC_LEAK_RE.search(txt)):
                    errors.append(
                        f"{slug}: PPTX slide {s_idx} shape '{shp.name}' leaked raw Markdown token in '{txt[:48]}...'"
                    )

        for i in range(len(callout_boxes)):
            t1, l1, top1, r1, b1 = callout_boxes[i]
            for j in range(i + 1, len(callout_boxes)):
                t2, l2, top2, r2, b2 = callout_boxes[j]
                if l1 < r2 - 0.02 and r1 > l2 + 0.02 and top1 < b2 - 0.02 and b1 > top2 + 0.02:
                    errors.append(
                        f"{slug}: PPTX slide {s_idx} callout collision between '{t1}' and '{t2}'"
                    )

    if pptx_pictures < MIN_VISUAL_SLIDES_PER_MODULE:
        errors.append(
            f"{slug}: PPTX contains only {pptx_pictures} embedded Picture shape(s) (expected >= {MIN_VISUAL_SLIDES_PER_MODULE})"
        )

    return errors


def validate_instructor_faq(faq_path: Path, deck_key: str) -> list[str]:
    errors: list[str] = []
    try:
        faq_data = json.loads(faq_path.read_text(encoding="utf-8"))
    except Exception as exc:
        return [f"instructor-faq.json: invalid JSON ({exc})"]

    if not isinstance(faq_data, dict):
        return ["instructor-faq.json: top-level JSON root must be an object"]

    raw_str = json.dumps(faq_data, ensure_ascii=False)
    if DEFAULT_DEV_PIN in raw_str:
        errors.append("instructor-faq.json: must NOT contain DEFAULT_DEV_PIN")
    for pat, msg in FORBIDDEN_PATTERNS:
        if pat.search(raw_str):
            errors.append(f"instructor-faq.json: {msg}")

    m_it = ITALIAN_STOPWORDS.search(raw_str)
    if m_it:
        errors.append(
            f"instructor-faq.json: non-English word '{m_it.group(0)}' detected (Strict English Mandate)"
        )

    faqs = faq_data.get("faqs")
    if not isinstance(faqs, list) or len(faqs) < 20:
        errors.append(
            f"instructor-faq.json: expected 'faqs' list with >= 20 items, found {len(faqs) if isinstance(faqs, list) else 'non-list'}"
        )
    else:
        seen_ids: set[str] = set()
        for idx, item in enumerate(faqs, start=1):
            if not isinstance(item, dict):
                errors.append(f"instructor-faq.json faqs[{idx}]: entry must be an object")
                continue
            fid = item.get("id")
            if not isinstance(fid, str) or not fid.strip():
                errors.append(f"instructor-faq.json faqs[{idx}]: missing non-empty string 'id'")
            elif fid in seen_ids:
                errors.append(f"instructor-faq.json faqs[{idx}]: duplicate id '{fid}'")
            else:
                seen_ids.add(fid)

            part = item.get("part")
            if not isinstance(part, int) or isinstance(part, bool) or not (1 <= part <= 8):
                errors.append(
                    f"instructor-faq.json [{fid or idx}]: 'part' must be an integer in 1..8 (found '{part}')"
                )

            mods = item.get("modules")
            if (
                not isinstance(mods, list)
                or len(mods) == 0
                or not all(isinstance(m, str) and m in VALID_MODULE_NUMBERS for m in mods)
            ):
                errors.append(
                    f"instructor-faq.json [{fid or idx}]: 'modules' must be a non-empty list of '01'..'50' strings"
                )

            for str_field in ("question", "shortAnswer"):
                val = item.get(str_field)
                if not isinstance(val, str) or not val.strip():
                    errors.append(
                        f"instructor-faq.json [{fid or idx}]: missing non-empty '{str_field}'"
                    )

            bullets = item.get("spokenBullets")
            if (
                not isinstance(bullets, list)
                or not (2 <= len(bullets) <= 4)
                or not all(isinstance(b, str) and b.strip() for b in bullets)
            ):
                errors.append(
                    f"instructor-faq.json [{fid or idx}]: 'spokenBullets' must contain 2-4 non-empty strings"
                )

    compiled_faq = DECKS_DIR / f"adk-{deck_key}-instructor-faq.json"
    if not compiled_faq.exists():
        errors.append(
            f"instructor-faq.json: missing compiled {compiled_faq.relative_to(REPO_ROOT)}"
        )
    else:
        try:
            compiled_data = json.loads(compiled_faq.read_text(encoding="utf-8"))
            if not isinstance(compiled_data, dict) or not isinstance(compiled_data.get("faqs"), list):
                errors.append(
                    f"{compiled_faq.relative_to(REPO_ROOT)}: invalid compiled FAQ JSON structure"
                )
        except Exception as exc:
            errors.append(f"{compiled_faq.relative_to(REPO_ROOT)}: invalid JSON ({exc})")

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

    strict_pin = "--strict-pin" in sys.argv
    raw_pin = os.environ.get("ADK_INSTRUCTOR_PIN", DEFAULT_DEV_PIN)
    if strict_pin and raw_pin == DEFAULT_DEV_PIN:
        all_errors.append("--strict-pin enabled: ADK_INSTRUCTOR_PIN must be rotated away from DEFAULT_DEV_PIN")
    deck_key = derive_deck_key(raw_pin)

    if not MANIFEST_PATH.exists():
        all_errors.append("Missing doc/src/data/slidesManifest.js")
    else:
        manifest_txt = MANIFEST_PATH.read_text(encoding="utf-8")
        for forbidden_leak in ("speakerNotes", "correctIndex", "spokenBullets", "deckKey", deck_key):
            if forbidden_leak in manifest_txt:
                all_errors.append(f"slidesManifest.js leaked sensitive token '{forbidden_leak}'")

    if not INSTRUCTOR_FAQ_PATH.exists():
        all_errors.append("Missing slides/instructor-faq.json")
    else:
        all_errors.extend(validate_instructor_faq(INSTRUCTOR_FAQ_PATH, deck_key))

    build_js_dir = REPO_ROOT / "doc" / "build" / "assets" / "js"
    if build_js_dir.exists():
        for js_file in sorted(build_js_dir.glob("*.js")):
            js_txt = js_file.read_text(encoding="utf-8", errors="ignore")
            for secret_tok in (deck_key, DEFAULT_DEV_PIN, "faq-p1-"):
                if secret_tok in js_txt:
                    all_errors.append(
                        f"{js_file.relative_to(REPO_ROOT)}: leaked restricted token '{secret_tok}' into client JS bundle"
                    )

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
        f"PASS: Validated {len(spec_files)} Piero Angela Storytelling & Ligne Claire deck(s) "
        f"(>= {MIN_VISUAL_SLIDES_PER_MODULE} Ligne Claire scenes, >= {MIN_ANNOTATED_CALLOUT_SLIDES} callout-annotated plates, rich narrative flow, PPTX geometry & notes)."
    )


if __name__ == "__main__":
    main()
