#!/usr/bin/env python3
"""
Dual-Engine Classroom Slide Compiler v3 (Piero Angela Storytelling & Ligne Claire Storyboard Edition).
Compiles slides/specs/<moduleSlug>.json + slides/assets/<moduleSlug>/* into:
  1. doc/src/data/slidesManifest.js (lightweight public-safe metadata ONLY)
  2. doc/static/decks/img/adk-<deckKey>-<moduleSlug>-<stem>.jpg (retina Ligne Claire plates)
  3. doc/static/decks/adk-<deckKey>-<moduleSlug>.json (dynamic Web Presenter payload)
  4. doc/static/decks/adk-<deckKey>-<moduleSlug>.pptx (native 16:9 OpenXML PowerPoint / Google Slides
     with embedded Ligne Claire storyboards, vector Blueprint Callout Pills, inline **bold**/`code`,
     narrativeLead story threads, and Speaker Notes)
"""
from __future__ import annotations

import argparse
import concurrent.futures
import io
import json
import math
import os
import re
import sys
from pathlib import Path
from typing import TYPE_CHECKING, Any, Dict, List, Optional, Tuple

if TYPE_CHECKING:
    from pptx.dml.color import RGBColor

SCRIPT_DIR = Path(__file__).resolve().parent
if str(SCRIPT_DIR) not in sys.path:
    sys.path.insert(0, str(SCRIPT_DIR))

from set_instructor_pin import derive_deck_key  # noqa: E402

REPO_ROOT = SCRIPT_DIR.parent
SPECS_DIR = REPO_ROOT / "slides" / "specs"
ASSETS_DIR = REPO_ROOT / "slides" / "assets"
INSTRUCTOR_FAQ_SRC = REPO_ROOT / "slides" / "instructor-faq.json"
MANIFEST_OUT_PATH = REPO_ROOT / "doc" / "src" / "data" / "slidesManifest.js"
LEGACY_REGISTRY_PATH = REPO_ROOT / "doc" / "src" / "data" / "slidesRegistry.js"
DECKS_OUT_DIR = REPO_ROOT / "doc" / "static" / "decks"
DECKS_IMG_OUT_DIR = DECKS_OUT_DIR / "img"
DEFAULT_DEV_PIN = "adk-trainer-2026"

SLIDE_W = 13.333
SLIDE_H = 7.5

VALID_MODULE_NUMBERS = {f"{i:02d}" for i in range(1, 51)}
FAQ_FORBIDDEN_PATTERNS = [
    (re.compile(r"gemini-(?:1\.[0-9]|2\.[0-9]|3\.[0-5])\b"), "Deprecated pre-3.6 Gemini model reference"),
    (re.compile(r"\bGemini\s+(?:1\.[0-9]|2\.[0-9]|3\.[0-5])\b"), "Deprecated pre-3.6 Gemini prose reference"),
    (re.compile(r"\.candidates\b"), "Deprecated LlmResponse.candidates accessor (use .content)"),
    (re.compile(r"\bAIza[0-9A-Za-z_-]{35}\b"), "Potential hardcoded Google API key"),
]
FAQ_ITALIAN_STOPWORDS = re.compile(
    r"\b(perché|quindi|oppure|lezione|studenti|relatore|domanda|risposta|questo|questa|dopo|prima)\b",
    re.IGNORECASE,
)

# Lazily populated by _ensure_media_deps() so `--faq-only` skips PIL & python-pptx (<50ms)
_MEDIA_DEPS_READY = False
Image: Any = None
ImageOps: Any = None
Presentation: Any = None
RGBColor: Any = None
MSO_SHAPE: Any = None
MSO_ANCHOR: Any = None
MSO_AUTO_SIZE: Any = None
PP_ALIGN: Any = None
Inches: Any = None
Pt: Any = None

C_DARK_HERO: Any = None
C_DARK_CARD: Any = None
C_DARK_BORDER: Any = None
C_CANVAS: Any = None
C_WHITE: Any = None
C_BLUE: Any = None
C_BLUE_SOFT: Any = None
C_BLUE_BORDER: Any = None
C_INDIGO: Any = None
C_CYAN: Any = None
C_CYAN_LIGHT: Any = None
C_EMERALD: Any = None
C_EMERALD_SOFT: Any = None
C_EMERALD_BDR: Any = None
C_EMERALD_NEON: Any = None
C_AMBER: Any = None
C_AMBER_SOFT: Any = None
C_AMBER_BDR: Any = None
C_AMBER_NEON: Any = None
C_CRIMSON: Any = None
C_CRIMSON_SOFT: Any = None
C_CRIMSON_BDR: Any = None
C_CRIMSON_NEON: Any = None
C_TEXT_DARK: Any = None
C_TEXT_BODY: Any = None
C_TEXT_MUTED: Any = None
C_BORDER: Any = None
C_IDE_BG: Any = None
C_IDE_HDR: Any = None
C_CODE_KW: Any = None
C_CODE_STR: Any = None
C_CODE_CMT: Any = None
C_CODE_TXT: Any = None


def _ensure_media_deps() -> None:
    global _MEDIA_DEPS_READY, Image, ImageOps, Presentation, RGBColor
    global MSO_SHAPE, MSO_ANCHOR, MSO_AUTO_SIZE, PP_ALIGN, Inches, Pt
    global C_DARK_HERO, C_DARK_CARD, C_DARK_BORDER, C_CANVAS, C_WHITE
    global C_BLUE, C_BLUE_SOFT, C_BLUE_BORDER, C_INDIGO, C_CYAN, C_CYAN_LIGHT
    global C_EMERALD, C_EMERALD_SOFT, C_EMERALD_BDR, C_EMERALD_NEON
    global C_AMBER, C_AMBER_SOFT, C_AMBER_BDR, C_AMBER_NEON
    global C_CRIMSON, C_CRIMSON_SOFT, C_CRIMSON_BDR, C_CRIMSON_NEON
    global C_TEXT_DARK, C_TEXT_BODY, C_TEXT_MUTED, C_BORDER
    global C_IDE_BG, C_IDE_HDR, C_CODE_KW, C_CODE_STR, C_CODE_CMT, C_CODE_TXT

    if _MEDIA_DEPS_READY:
        return

    from PIL import Image as _Image, ImageOps as _ImageOps
    from pptx import Presentation as _Presentation
    from pptx.dml.color import RGBColor as _RGBColor
    from pptx.enum.shapes import MSO_SHAPE as _MSO_SHAPE
    from pptx.enum.text import (
        MSO_ANCHOR as _MSO_ANCHOR,
        MSO_AUTO_SIZE as _MSO_AUTO_SIZE,
        PP_ALIGN as _PP_ALIGN,
    )
    from pptx.util import Inches as _Inches, Pt as _Pt

    Image, ImageOps = _Image, _ImageOps
    Presentation, RGBColor = _Presentation, _RGBColor
    MSO_SHAPE, MSO_ANCHOR, MSO_AUTO_SIZE, PP_ALIGN = (
        _MSO_SHAPE,
        _MSO_ANCHOR,
        _MSO_AUTO_SIZE,
        _PP_ALIGN,
    )
    Inches, Pt = _Inches, _Pt

    C_DARK_HERO = RGBColor(11, 17, 32)
    C_DARK_CARD = RGBColor(23, 33, 56)
    C_DARK_BORDER = RGBColor(51, 65, 85)
    C_CANVAS = RGBColor(248, 250, 252)
    C_WHITE = RGBColor(255, 255, 255)
    C_BLUE = RGBColor(26, 115, 232)
    C_BLUE_SOFT = RGBColor(232, 240, 254)
    C_BLUE_BORDER = RGBColor(186, 212, 252)
    C_INDIGO = RGBColor(66, 133, 244)
    C_CYAN = RGBColor(6, 182, 212)
    C_CYAN_LIGHT = RGBColor(103, 232, 249)
    C_EMERALD = RGBColor(4, 120, 87)
    C_EMERALD_SOFT = RGBColor(236, 253, 245)
    C_EMERALD_BDR = RGBColor(167, 243, 208)
    C_EMERALD_NEON = RGBColor(52, 211, 153)
    C_AMBER = RGBColor(180, 83, 9)
    C_AMBER_SOFT = RGBColor(255, 251, 235)
    C_AMBER_BDR = RGBColor(253, 230, 138)
    C_AMBER_NEON = RGBColor(251, 191, 36)
    C_CRIMSON = RGBColor(220, 38, 38)
    C_CRIMSON_SOFT = RGBColor(254, 242, 242)
    C_CRIMSON_BDR = RGBColor(254, 202, 202)
    C_CRIMSON_NEON = RGBColor(248, 113, 113)
    C_TEXT_DARK = RGBColor(15, 23, 42)
    C_TEXT_BODY = RGBColor(51, 65, 85)
    C_TEXT_MUTED = RGBColor(100, 116, 139)
    C_BORDER = RGBColor(203, 213, 225)
    C_IDE_BG = RGBColor(15, 23, 42)
    C_IDE_HDR = RGBColor(30, 41, 59)
    C_CODE_KW = RGBColor(147, 197, 253)
    C_CODE_STR = RGBColor(110, 231, 183)
    C_CODE_CMT = RGBColor(148, 163, 184)
    C_CODE_TXT = RGBColor(241, 245, 249)
    _MEDIA_DEPS_READY = True

FONT_SANS = "Arial"
FONT_MONO = "Courier New"

PY_KEYWORDS = {
    "from", "import", "def", "async", "await", "return", "class", "if",
    "else", "elif", "for", "while", "break", "continue", "pass", "yield",
    "in", "is", "lambda", "True", "False", "None", "with", "as",
    "try", "except", "raise", "and", "or", "not",
}

BASH_KEYWORDS = {
    "uv", "uvx", "adk", "google-agents-cli", "agents-cli", "gcloud", "kubectl",
    "bq", "jq", "cat", "python3", "test", "cd", "curl", "echo", "export",
    "SELECT", "FROM", "WHERE", "GROUP", "BY", "ORDER", "AS", "SUM", "AVG", "ROUND", "COUNT", "DESC",
}

TOKEN_SPLIT_RE = re.compile(
    r'([fFrRbBuU]{0,2}""".*?"""|[fFrRbBuU]{0,2}\'\'\'.*?\'\'\'|[fFrRbBuU]{0,2}"(?:\\.|[^"\\])*"|[fFrRbBuU]{0,2}\'(?:\\.|[^\'\\])*\'|--[a-z0-9_-]+|@[A-Za-z_][A-Za-z0-9_.]*|(?<![\w-])(?:google-)?agents-cli(?![\w-])|\b[A-Za-z_][A-Za-z0-9_]*\b)'
)
STR_TOKEN_RE = re.compile(r'^[fFrRbBuU]{0,2}(?:""".*"""|\'\'\'.*\'\'\'|".*"|\'.*\')$')
JSON_TOKEN_RE = re.compile(
    r'("(?:\\.|[^"\\])*"(?=\s*:)|"(?:\\.|[^"\\])*"|\b(?:true|false|null)\b|-?\d+(?:\.\d+)?)'
)
CLI_FLAG_RE = re.compile(r"^--[a-z0-9_-]+$")
MD_YAML_FENCE_RE = re.compile(r"^\s*---\s*$")
MD_YAML_KEY_RE = re.compile(r"^(\s*[A-Za-z0-9_-]+:)(\s*.*)$")
MD_STEP_RE = re.compile(r"^(\s*Step\s+\d+:)(\s*.*)$")
RICH_MD_RE = re.compile(r"(\*\*(?:`[^`]+`|[^*])+\*\*|`[^`]+`|\*[^*\s][^*]*?\*)")
MD_HEADING_RE = re.compile(r"^(\s*#{1,6}\s+)(.*)$")
MD_ALWAYS_RE = re.compile(r"^(\s*-\s+Always:)(\s*.*)$", re.IGNORECASE)
MD_ASK_RE = re.compile(r"^(\s*-\s+Ask first:)(\s*.*)$", re.IGNORECASE)
MD_NEVER_RE = re.compile(r"^(\s*-\s+Never:)(\s*.*)$", re.IGNORECASE)
MD_TASK_META_RE = re.compile(
    r"^(\s*-\s+(?:\[[ xX]\]\s+Task\s+\d+:|Acceptance:|Verify:|Files:|[A-Za-z ]+:))(\s*.*)$"
)


def split_unquoted_comment(line: str) -> Tuple[str, str]:
    in_single = False
    in_double = False
    escaped = False
    for idx, ch in enumerate(line):
        if escaped:
            escaped = False
            continue
        if ch == "\\" and (in_single or in_double):
            escaped = True
            continue
        if ch == "'" and not in_double:
            in_single = not in_single
        elif ch == '"' and not in_single:
            in_double = not in_double
        elif ch == "#" and not in_single and not in_double:
            return line[:idx], line[idx:]
    return line, ""


def tone_colors(tone: str):
    if not _MEDIA_DEPS_READY:
        _ensure_media_deps()
    mapping = {
        "blue": (C_BLUE_SOFT, C_BLUE_BORDER, C_BLUE),
        "emerald": (C_EMERALD_SOFT, C_EMERALD_BDR, C_EMERALD),
        "amber": (C_AMBER_SOFT, C_AMBER_BDR, C_AMBER),
        "crimson": (C_CRIMSON_SOFT, C_CRIMSON_BDR, C_CRIMSON),
        "neutral": (C_WHITE, C_BORDER, C_TEXT_DARK),
    }
    return mapping.get(tone or "neutral", (C_WHITE, C_BORDER, C_BLUE))


def callout_border_color(tone: str) -> RGBColor:
    if not _MEDIA_DEPS_READY:
        _ensure_media_deps()
    return {
        "emerald": C_EMERALD_NEON,
        "crimson": C_CRIMSON_NEON,
        "amber": C_AMBER_NEON,
    }.get(tone or "blue", C_CYAN_LIGHT)


class ClassroomDeckCompiler:
    def __init__(self, spec: Dict[str, Any], assets_folder: Path):
        _ensure_media_deps()
        self.spec = spec
        self.assets_folder = assets_folder
        self.prs = Presentation()
        self.prs.slide_width = Inches(SLIDE_W)
        self.prs.slide_height = Inches(SLIDE_H)
        self.blank = self.prs.slide_layouts[6]
        raw_slides = spec.get("slides", [])
        extra_debriefs = sum(1 for s in raw_slides if s.get("archetype") == "ask_the_class")
        self.total_pptx_slides = len(raw_slides) + extra_debriefs

    def _resolve_image_path(self, slide_data: Dict[str, Any]) -> Optional[Path]:
        img_name = slide_data.get("image")
        if not img_name:
            return None
        if not re.match(r"^[a-zA-Z0-9][a-zA-Z0-9._-]*\.(?:png|jpg|jpeg|webp)$", str(img_name)):
            raise ValueError(f"Unsafe slide image filename: {img_name}")
        base = self.assets_folder.resolve()
        candidate = (base / img_name).resolve()
        if not candidate.is_relative_to(base):
            raise ValueError(f"Path traversal blocked for slide image: {img_name}")
        return candidate if candidate.exists() else None

    def _populate_rich_runs(
        self,
        paragraph,
        text: str,
        size_pt: float,
        base_color: RGBColor,
        bold_default: bool = False,
        dark_bg: bool = False,
    ) -> None:
        parts = RICH_MD_RE.split(text or "")
        for part in parts:
            if not part:
                continue
            if part.startswith("**") and part.endswith("**") and len(part) > 4:
                inner = part[2:-2]
                sub_parts = re.split(r"(`[^`]+`)", inner)
                for sp in sub_parts:
                    if not sp:
                        continue
                    run = paragraph.add_run()
                    if sp.startswith("`") and sp.endswith("`") and len(sp) > 2:
                        run.text = sp[1:-1]
                        run.font.name = FONT_MONO
                        run.font.size = Pt(max(9.0, size_pt - 0.5))
                        run.font.bold = True
                        run.font.color.rgb = C_CYAN_LIGHT if dark_bg else C_BLUE
                    else:
                        run.text = sp
                        run.font.name = FONT_SANS
                        run.font.size = Pt(size_pt)
                        run.font.bold = True
                        run.font.color.rgb = C_WHITE if dark_bg else C_TEXT_DARK
            elif part.startswith("`") and part.endswith("`") and len(part) > 2:
                run = paragraph.add_run()
                run.text = part[1:-1].replace("**", "")
                run.font.name = FONT_MONO
                run.font.size = Pt(max(9.0, size_pt - 0.5))
                run.font.bold = True
                run.font.color.rgb = C_CYAN_LIGHT if dark_bg else C_BLUE
            elif part.startswith("*") and part.endswith("*") and len(part) > 2:
                run = paragraph.add_run()
                run.text = part[1:-1]
                run.font.name = FONT_SANS
                run.font.size = Pt(size_pt)
                run.font.italic = True
                run.font.color.rgb = base_color
            else:
                run = paragraph.add_run()
                run.text = part
                run.font.name = FONT_SANS
                run.font.size = Pt(size_pt)
                run.font.bold = bold_default
                run.font.color.rgb = base_color

    def _add_box(
        self,
        slide,
        left: float,
        top: float,
        width: float,
        height: float,
        fill_color: RGBColor,
        border_color: RGBColor = None,
        rounded: bool = True,
        border_pt: float = 1.0,
    ):
        shape_type = MSO_SHAPE.ROUNDED_RECTANGLE if rounded else MSO_SHAPE.RECTANGLE
        shp = slide.shapes.add_shape(
            shape_type, Inches(left), Inches(top), Inches(width), Inches(height)
        )
        if rounded and hasattr(shp, "adjustments") and len(shp.adjustments) > 0:
            shp.adjustments[0] = 0.04
        shp.fill.solid()
        shp.fill.fore_color.rgb = fill_color
        if border_color:
            shp.line.color.rgb = border_color
            shp.line.width = Pt(border_pt)
        else:
            shp.line.fill.background()
        return shp

    def _add_text(
        self,
        slide,
        left: float,
        top: float,
        width: float,
        height: float,
        text: str,
        size_pt: float = 13,
        color: Optional[RGBColor] = None,
        bold: bool = False,
        font_name: str = FONT_SANS,
        align=None,
        anchor=None,
        rich: bool = True,
        dark_bg: bool = False,
    ):
        color = color if color is not None else C_TEXT_DARK
        align = align if align is not None else PP_ALIGN.LEFT
        anchor = anchor if anchor is not None else MSO_ANCHOR.TOP
        tb = slide.shapes.add_textbox(Inches(left), Inches(top), Inches(width), Inches(height))
        tf = tb.text_frame
        tf.word_wrap = True
        tf.auto_size = MSO_AUTO_SIZE.TEXT_TO_FIT_SHAPE
        tf.vertical_anchor = anchor
        tf.margin_left = Inches(0.04)
        tf.margin_right = Inches(0.04)
        tf.margin_top = Inches(0.02)
        tf.margin_bottom = Inches(0.02)

        raw_txt = text or ""
        clean_txt = re.sub(r"(\*\*|\*|`)", "", raw_txt)
        eff_w = max(0.35, width - 0.08)
        eff_h = max(0.18, height - 0.04)
        base_factor = 0.60 if font_name == FONT_MONO else 0.54
        space_w = (size_pt * 0.28) / 72.0
        est_lines = 1
        cur_w = 0.0
        for raw_word in raw_txt.split():
            is_code_word = "`" in raw_word
            w_clean = re.sub(r"(\*\*|\*|`)", "", raw_word)
            word_w = len(w_clean) * ((size_pt * (0.61 if is_code_word else base_factor)) / 72.0)
            if cur_w > 0.0 and (cur_w + space_w + word_w) > eff_w:
                est_lines += max(1, math.ceil(word_w / eff_w))
                cur_w = word_w % eff_w if word_w > eff_w else word_w
            elif word_w > eff_w:
                extra = math.ceil(word_w / eff_w) - 1
                est_lines += extra
                cur_w = word_w % eff_w or eff_w
            else:
                cur_w = word_w if cur_w == 0.0 else (cur_w + space_w + word_w)
        est_h = est_lines * ((size_pt * 1.30) / 72.0)
        eff_pt = size_pt
        if est_h > eff_h and len(clean_txt) > 0:
            ratio = max(0.72, min(1.0, (eff_h / est_h) ** 0.65))
            eff_pt = round(max(8.0, size_pt * ratio), 1)

        p = tf.paragraphs[0]
        p.alignment = align
        if rich and RICH_MD_RE.search(raw_txt):
            self._populate_rich_runs(p, raw_txt, eff_pt, color, bold_default=bold, dark_bg=dark_bg)
        else:
            run = p.add_run()
            run.text = raw_txt
            run.font.name = font_name
            run.font.size = Pt(eff_pt)
            run.font.color.rgb = color
            run.font.bold = bold
        return tb

    def _add_bullets(
        self,
        slide,
        left: float,
        top: float,
        width: float,
        height: float,
        items: List[str],
        size_pt: float = 12.5,
        color: Optional[RGBColor] = None,
        bullet_prefix: str = "•  ",
        space_after_pt: float = 7,
    ):
        color = color if color is not None else C_TEXT_BODY
        tb = slide.shapes.add_textbox(Inches(left), Inches(top), Inches(width), Inches(height))
        tf = tb.text_frame
        tf.word_wrap = True
        tf.auto_size = MSO_AUTO_SIZE.TEXT_TO_FIT_SHAPE
        tf.margin_left = Inches(0.04)
        tf.margin_right = Inches(0.04)
        tf.margin_top = Inches(0.02)
        tf.margin_bottom = Inches(0.02)
        for idx, item in enumerate(items):
            p = tf.paragraphs[0] if idx == 0 else tf.add_paragraph()
            p.space_after = Pt(space_after_pt)
            r_pre = p.add_run()
            r_pre.text = bullet_prefix
            r_pre.font.name = FONT_SANS
            r_pre.font.size = Pt(size_pt)
            r_pre.font.bold = True
            r_pre.font.color.rgb = color
            self._populate_rich_runs(p, item, size_pt, color, bold_default=False, dark_bg=False)
        return tb

    def _overlay_callouts(
        self,
        slide,
        callouts: List[Dict[str, Any]],
        pic_l: float,
        pic_t: float,
        pic_w: float,
        pic_h: float,
    ) -> None:
        placed_rects: List[Tuple[float, float, float, float]] = []
        for co in (callouts or [])[:4]:
            label = str(co.get("label", "")).strip()
            if not label:
                continue
            tone = co.get("tone", "blue")
            bdr_col = callout_border_color(tone)
            pill_w = min(pic_w - 0.16, max(1.35, len(label) * 0.078 + 0.34))
            pill_h = 0.29
            cx = pic_l + float(co.get("x", 0.5)) * pic_w
            cy = pic_t + float(co.get("y", 0.5)) * pic_h
            pl = max(pic_l + 0.06, min(pic_l + pic_w - pill_w - 0.06, cx - pill_w / 2))
            pt_y = max(pic_t + 0.06, min(pic_t + pic_h - pill_h - 0.06, cy - pill_h / 2))

            # Deterministic 2D anti-collision nudge so callout pills never overlap
            for _ in range(8):
                collided = False
                for rl, rt, rr, rb in placed_rects:
                    if pl < rr + 0.05 and pl + pill_w > rl - 0.05 and pt_y < rb + 0.05 and pt_y + pill_h > rt - 0.05:
                        collided = True
                        if rb + 0.06 + pill_h <= pic_t + pic_h - 0.05:
                            pt_y = rb + 0.06
                        else:
                            pt_y = max(pic_t + 0.06, rt - pill_h - 0.06)
                        break
                if not collided:
                    break
            placed_rects.append((pl, pt_y, pl + pill_w, pt_y + pill_h))

            shp = self._add_box(
                slide, pl, pt_y, pill_w, pill_h, C_DARK_HERO, bdr_col, rounded=True, border_pt=1.4
            )
            if hasattr(shp, "adjustments") and len(shp.adjustments) > 0:
                shp.adjustments[0] = 0.45
            self._add_text(
                slide,
                pl + 0.06,
                pt_y + 0.01,
                pill_w - 0.12,
                pill_h - 0.02,
                f"● {label}",
                size_pt=9.0,
                color=C_WHITE,
                bold=True,
                align=PP_ALIGN.CENTER,
                anchor=MSO_ANCHOR.MIDDLE,
                rich=False,
            )

    def _add_storyboard_card(
        self,
        slide,
        slide_data: Dict[str, Any],
        left: float,
        top: float,
        width: float,
        height: float,
        dark_frame: bool = False,
    ) -> None:
        img_path = self._resolve_image_path(slide_data)
        if not img_path:
            return
        caption = slide_data.get("sceneTakeaway") or slide_data.get("imageCaption") or ""
        frame_bg = C_DARK_CARD if dark_frame else C_WHITE
        frame_bdr = C_INDIGO if dark_frame else C_BORDER
        self._add_box(slide, left, top, width, height, frame_bg, frame_bdr, rounded=True, border_pt=1.5)

        pad = 0.10
        inner_w = width - pad * 2
        # Exact 16:9 image stage so (x, y) callout coordinates match Web 1:1!
        ideal_pic_h = inner_w * 9.0 / 16.0
        min_cap_h = 0.78 if caption and not dark_frame else (0.42 if caption else 0.0)
        max_pic_h = height - pad * 2 - (min_cap_h + 0.10 if min_cap_h > 0 else 0.0)

        if ideal_pic_h <= max_pic_h:
            pic_w = inner_w
            pic_h = ideal_pic_h
            pic_l = left + pad
            pic_t = top + pad
        else:
            pic_h = max_pic_h
            pic_w = pic_h * 16.0 / 9.0
            pic_l = left + (width - pic_w) / 2.0
            pic_t = top + pad

        target_px_w = max(480, int(round(pic_w * 175)))
        target_px_h = max(270, int(round(pic_h * 175)))

        with Image.open(img_path) as im:
            rgb = im.convert("RGB")
            fitted = ImageOps.fit(rgb, (target_px_w, target_px_h), method=Image.Resampling.LANCZOS)
            bio = io.BytesIO()
            fitted.save(bio, format="JPEG", quality=82, optimize=True, progressive=True)
            bio.seek(0)

        slide.shapes.add_picture(
            bio, Inches(pic_l), Inches(pic_t), width=Inches(pic_w), height=Inches(pic_h)
        )

        self._overlay_callouts(slide, slide_data.get("imageCallouts", []), pic_l, pic_t, pic_w, pic_h)

        if caption:
            cap_top = pic_t + pic_h + 0.10
            cap_h = max(0.36, (top + height - pad) - cap_top)
            if dark_frame:
                self._add_text(
                    slide, left + 0.14, cap_top, width - 0.28, cap_h,
                    caption, size_pt=10.5, color=C_CYAN_LIGHT, bold=True,
                    align=PP_ALIGN.CENTER, anchor=MSO_ANCHOR.MIDDLE, dark_bg=True
                )
            else:
                self._add_box(slide, left + pad, cap_top, inner_w, cap_h, C_BLUE_SOFT, C_BLUE_BORDER, rounded=True)
                lbl = slide_data.get("sceneTakeawayLabel", "VISUAL KEY")
                self._add_text(
                    slide, left + pad + 0.12, cap_top + 0.06, inner_w - 0.24, 0.22,
                    lbl.upper(), size_pt=9.0, color=C_BLUE, bold=True, rich=False
                )
                self._add_text(
                    slide, left + pad + 0.12, cap_top + 0.28, inner_w - 0.24, max(0.24, cap_h - 0.34),
                    caption, size_pt=10.8, color=C_TEXT_DARK, anchor=MSO_ANCHOR.MIDDLE
                )

    def _set_bg(self, slide, color: RGBColor) -> None:
        fill = slide.background.fill
        fill.solid()
        fill.fore_color.rgb = color

    def _content_top(self, data: Dict[str, Any]) -> float:
        if data.get("narrativeLead"):
            return 1.76
        if data.get("subtitle"):
            return 1.62
        return 1.38

    def _add_chrome(self, slide, slide_data: Dict[str, Any], index_1based: int) -> None:
        self._add_box(slide, 0, 0, SLIDE_W, 0.08, C_BLUE, rounded=False)

        mod_num = self.spec.get("moduleNumber", "")
        part_num = self.spec.get("partNumber", "")
        part_title = self.spec.get("partTitle", "")
        tag_text = f"PART {part_num}: {part_title.upper()}  •  MODULE {mod_num}"
        self._add_text(
            slide, 0.65, 0.20, 8.5, 0.28, tag_text, size_pt=10, color=C_BLUE, bold=True, rich=False
        )

        pill_text = (
            slide_data.get("subtitlePill")
            or slide_data.get("archetype", "").replace("_", " ").upper()
        )
        self._add_box(slide, 9.35, 0.17, 3.33, 0.32, C_BLUE_SOFT, C_BLUE_BORDER, rounded=True)
        self._add_text(
            slide, 9.40, 0.18, 3.23, 0.30, pill_text, size_pt=9.5, color=C_BLUE,
            bold=True, align=PP_ALIGN.CENTER, anchor=MSO_ANCHOR.MIDDLE, rich=False
        )

        title_txt = slide_data.get("title", "")
        clean_title_len = len(re.sub(r"[*`]", "", title_txt))
        title_pt = 17.5 if clean_title_len > 66 else (20.0 if clean_title_len > 54 else 22.5)
        self._add_text(
            slide, 0.65, 0.52, 12.03, 0.48, title_txt,
            size_pt=title_pt, color=C_TEXT_DARK, bold=True, rich=True
        )

        lead = slide_data.get("narrativeLead")
        if lead:
            self._add_box(slide, 0.65, 1.06, 12.03, 0.58, C_BLUE_SOFT, None, rounded=True)
            self._add_box(slide, 0.65, 1.06, 0.07, 0.58, C_BLUE, None, rounded=False)
            self._add_text(
                slide, 0.80, 1.08, 11.78, 0.54, lead,
                size_pt=11.2, color=C_TEXT_BODY, anchor=MSO_ANCHOR.MIDDLE
            )
        elif slide_data.get("subtitle"):
            self._add_text(
                slide, 0.65, 1.08, 12.03, 0.38, slide_data["subtitle"],
                size_pt=13, color=C_TEXT_MUTED
            )

        self._add_box(slide, 0.65, 7.04, 12.03, 0.015, C_BORDER, rounded=False)
        self._add_text(
            slide, 0.65, 7.10, 8.5, 0.28,
            f"Google ADK 2.0: From Zero to Hero  |  {self.spec.get('title', '')}",
            size_pt=9.5, color=C_TEXT_MUTED, rich=False
        )
        self._add_text(
            slide, 10.68, 7.10, 2.0, 0.28,
            f"{index_1based} / {self.total_pptx_slides}",
            size_pt=10, color=C_BLUE, bold=True, align=PP_ALIGN.RIGHT, rich=False
        )

    def _set_notes(self, slide, notes_text: str) -> None:
        notes_slide = slide.notes_slide
        tf = notes_slide.notes_text_frame
        tf.text = re.sub(r"(\*\*|\*|`)", "", notes_text or "")

    def render_cover(self, slide, data: Dict[str, Any], index_1based: int = 1) -> None:
        self._set_bg(slide, C_DARK_HERO)
        self._add_box(slide, 0, 0, 8.8, 0.12, C_BLUE, rounded=False)
        self._add_box(slide, 8.8, 0, SLIDE_W - 8.8, 0.12, C_CYAN, rounded=False)

        kicker = (
            data.get("kicker")
            or f"Part {self.spec.get('partNumber')} • Module {self.spec.get('moduleNumber')}"
        )
        self._add_box(slide, 0.70, 0.52, 3.7, 0.40, C_DARK_CARD, C_INDIGO, rounded=True)
        self._add_text(
            slide, 0.75, 0.53, 3.6, 0.38, kicker.upper(),
            size_pt=10.5, color=C_CYAN_LIGHT, bold=True, align=PP_ALIGN.CENTER, anchor=MSO_ANCHOR.MIDDLE, rich=False
        )

        dur = self.spec.get("durationMinutes", 45)
        model_tag = data.get("modelBadge", "gemini-3.8-flash")
        self._add_box(slide, 9.25, 0.52, 3.38, 0.40, C_DARK_CARD, C_DARK_BORDER, rounded=True)
        self._add_text(
            slide, 9.30, 0.53, 3.28, 0.38, f"{dur} MIN  •  {model_tag}",
            size_pt=10, color=C_WHITE, bold=True, align=PP_ALIGN.CENTER, anchor=MSO_ANCHOR.MIDDLE, rich=False
        )

        img_path = self._resolve_image_path(data)
        objs = data.get("objectives", [])[:3]

        if img_path:
            self._add_text(
                slide, 0.70, 1.18, 5.95, 1.38, data.get("title", self.spec.get("title", "")),
                size_pt=30, color=C_WHITE, bold=True, rich=True, dark_bg=True
            )
            self._add_text(
                slide, 0.70, 2.62, 5.95, 0.96, data.get("subtitle", ""),
                size_pt=13.5, color=RGBColor(203, 213, 225), dark_bg=True
            )
            if objs:
                self._add_text(
                    slide, 0.70, 3.68, 5.5, 0.28, "THE 5-ACT CLASSROOM JOURNEY",
                    size_pt=10, color=C_CYAN_LIGHT, bold=True, rich=False
                )
                for i, obj in enumerate(objs):
                    py = 4.02 + i * 0.88
                    self._add_box(slide, 0.70, py, 5.95, 0.76, C_DARK_CARD, C_DARK_BORDER, rounded=True)
                    self._add_box(slide, 0.86, py + 0.17, 0.44, 0.42, C_BLUE, rounded=True)
                    self._add_text(
                        slide, 0.86, py + 0.17, 0.44, 0.42, f"0{i + 1}",
                        size_pt=11, color=C_WHITE, bold=True, align=PP_ALIGN.CENTER, anchor=MSO_ANCHOR.MIDDLE, rich=False
                    )
                    self._add_text(
                        slide, 1.42, py + 0.08, 5.08, 0.60, obj,
                        size_pt=11.8, color=C_CODE_TXT, anchor=MSO_ANCHOR.MIDDLE, dark_bg=True
                    )

            self._add_storyboard_card(slide, data, 6.88, 1.28, 5.75, 5.20, dark_frame=True)
        else:
            self._add_text(
                slide, 0.75, 1.45, 11.8, 1.55, data.get("title", self.spec.get("title", "")),
                size_pt=36, color=C_WHITE, bold=True, rich=False
            )

        self._add_text(
            slide, 0.70, 6.96, 9.6, 0.30,
            "Google ADK 2.0 Master Curriculum  •  Instructor Classroom Deck",
            size_pt=10, color=C_CODE_CMT, rich=False
        )
        self._add_text(
            slide, 10.58, 6.96, 2.05, 0.30,
            f"{index_1based} / {self.total_pptx_slides}",
            size_pt=10.5, color=C_CYAN_LIGHT, bold=True, align=PP_ALIGN.RIGHT, rich=False
        )

    def render_story_scene(self, slide, data: Dict[str, Any]) -> None:
        top_y = self._content_top(data)
        h = 6.92 - top_y
        self._add_storyboard_card(slide, data, 0.65, top_y, 6.02, h, dark_frame=False)

        points = data.get("points", [])[:3]
        if points:
            rx = 6.90
            rw = 5.78
            gap = 0.16
            ch = (h - gap * (len(points) - 1)) / len(points)
            default_tones = ["blue", "emerald", "neutral"]
            for idx, pt in enumerate(points):
                cy = top_y + idx * (ch + gap)
                tone = pt.get("tone") or default_tones[idx % 3]
                bg, bdr, accent = tone_colors(tone)
                self._add_box(slide, rx, cy, rw, ch, bg, bdr, rounded=True, border_pt=1.5)

                tx = rx + 0.20
                pt_title = pt.get("title", "")
                pt_clean_len = len(re.sub(r"[*`]", "", pt_title))
                if pt.get("badge"):
                    bw = min(1.85, max(1.05, len(pt["badge"]) * 0.09 + 0.26))
                    self._add_box(slide, rx + 0.20, cy + 0.14, bw, 0.28, accent, rounded=True)
                    self._add_text(
                        slide, rx + 0.20, cy + 0.14, bw, 0.28,
                        pt["badge"].upper(), size_pt=9.0, color=C_WHITE, bold=True,
                        align=PP_ALIGN.CENTER, anchor=MSO_ANCHOR.MIDDLE, rich=False
                    )
                    avail_tw = rw - bw - 0.48
                    t_sz = 11.2 if (pt_clean_len > 26 or avail_tw < 3.9) else 13.4
                    self._add_text(
                        slide, rx + 0.28 + bw, cy + 0.10, avail_tw, 0.38,
                        pt_title, size_pt=t_sz, color=C_TEXT_DARK, bold=True, anchor=MSO_ANCHOR.MIDDLE, rich=True
                    )
                    body_y = cy + 0.50
                else:
                    t_sz = 13.0 if pt_clean_len > 36 else 14.5
                    self._add_text(
                        slide, tx, cy + 0.14, rw - 0.40, 0.34,
                        pt_title, size_pt=t_sz, color=C_TEXT_DARK, bold=True, rich=True
                    )
                    body_y = cy + 0.50

                self._add_text(
                    slide, rx + 0.20, body_y, rw - 0.40, ch - (body_y - cy) - 0.10,
                    pt.get("text", ""), size_pt=11.6, color=C_TEXT_BODY
                )

    def render_problem_hook(self, slide, data: Dict[str, Any]) -> None:
        before = data.get("before", {})
        after = data.get("after", {})
        top_y = self._content_top(data)
        avail_h = 6.92 - top_y
        card_h = avail_h - 0.72 if data.get("takeawayBanner") else avail_h

        b_title = before.get("title", "Why the Old Model Breaks")
        a_title = after.get("title", "The ADK 2.0 Engineering Solution")
        self._add_box(slide, 0.65, top_y, 5.84, card_h, C_CRIMSON_SOFT, C_CRIMSON_BDR, rounded=True, border_pt=1.5)
        self._add_text(
            slide, 0.92, top_y + 0.20, 5.30, 0.38,
            b_title,
            size_pt=14.0 if len(b_title) > 36 else 16.0, color=C_CRIMSON, bold=True, rich=True
        )
        self._add_bullets(
            slide, 0.92, top_y + 0.68, 5.30, card_h - 0.82,
            before.get("points", []), size_pt=12.4, color=C_TEXT_DARK, bullet_prefix="✕  ", space_after_pt=10
        )

        self._add_box(slide, 6.84, top_y, 5.84, card_h, C_EMERALD_SOFT, C_EMERALD_BDR, rounded=True, border_pt=1.5)
        self._add_text(
            slide, 7.11, top_y + 0.20, 5.30, 0.38,
            a_title,
            size_pt=14.0 if len(a_title) > 36 else 16.0, color=C_EMERALD, bold=True, rich=True
        )
        self._add_bullets(
            slide, 7.11, top_y + 0.68, 5.30, card_h - 0.82,
            after.get("points", []), size_pt=12.4, color=C_TEXT_DARK, bullet_prefix="✓  ", space_after_pt=10
        )

        if data.get("takeawayBanner"):
            by = top_y + card_h + 0.14
            self._add_box(slide, 0.65, by, 12.03, 0.56, C_BLUE_SOFT, C_BLUE_BORDER, rounded=True)
            self._add_text(
                slide, 0.88, by + 0.04, 11.57, 0.48,
                f"💡  {data['takeawayBanner']}",
                size_pt=11.8, color=C_TEXT_DARK, anchor=MSO_ANCHOR.MIDDLE
            )

    def render_architecture_flow(self, slide, data: Dict[str, Any]) -> None:
        nodes = data.get("nodes", [])
        top_y = self._content_top(data)
        avail_h = 6.92 - top_y
        n = max(1, len(nodes))
        arrow_w = 0.32 if n <= 4 else 0.20
        total_arrows = max(0, n - 1) * arrow_w
        gap = 0.09 if n <= 4 else 0.06
        total_gaps = max(0, n - 1) * gap * 2
        box_w = (12.03 - total_arrows - total_gaps) / n
        box_h = 2.42 if data.get("highlights") else avail_h

        for i, node in enumerate(nodes):
            bg, bdr, accent = tone_colors(node.get("tone", "blue" if i % 2 == 0 else "neutral"))
            nx = 0.65 + i * (box_w + arrow_w + gap * 2)
            self._add_box(slide, nx, top_y, box_w, box_h, bg, bdr, rounded=True, border_pt=1.5)
            badge = node.get("badge") or f"STEP {i + 1}"
            badge_w = min(box_w - 0.24, 1.75)
            self._add_box(slide, nx + 0.12, top_y + 0.14, badge_w, 0.30, accent, rounded=True)
            self._add_text(
                slide, nx + 0.12, top_y + 0.14, badge_w, 0.30,
                badge.upper(), size_pt=9.5, color=C_WHITE, bold=True, align=PP_ALIGN.CENTER, anchor=MSO_ANCHOR.MIDDLE, rich=False
            )
            self._add_text(
                slide, nx + 0.12, top_y + 0.52, box_w - 0.24, 0.48,
                node.get("title", ""), size_pt=14 if n <= 4 else 12.2, color=C_TEXT_DARK, bold=True, rich=True
            )
            self._add_text(
                slide, nx + 0.12, top_y + 1.04, box_w - 0.24, box_h - 1.14,
                node.get("subtitle", ""), size_pt=11.4 if n <= 4 else 10.4, color=C_TEXT_BODY
            )

            if i < n - 1:
                ax = nx + box_w + gap
                ay = top_y + box_h / 2 - 0.16
                arr = slide.shapes.add_shape(
                    MSO_SHAPE.RIGHT_ARROW, Inches(ax), Inches(ay), Inches(arrow_w), Inches(0.32)
                )
                arr.fill.solid()
                arr.fill.fore_color.rgb = C_BLUE
                arr.line.fill.background()

        highlights = data.get("highlights", [])
        if highlights:
            hy = top_y + box_h + 0.22
            hh = max(1.5, 6.92 - hy)
            hc_count = len(highlights[:3])
            hc_gap = 0.22
            hc_w = (12.03 - hc_gap * (hc_count - 1)) / hc_count
            for j, hl in enumerate(highlights[:3]):
                hx = 0.65 + j * (hc_w + hc_gap)
                self._add_box(slide, hx, hy, hc_w, hh, C_WHITE, C_BORDER, rounded=True)
                hl_t = hl.get("title", "")
                hl_clean = len(re.sub(r"[*`]", "", hl_t))
                self._add_text(
                    slide, hx + 0.18, hy + 0.14, hc_w - 0.36, 0.40,
                    hl_t, size_pt=11.4 if hl_clean > 24 else 13.0, color=C_BLUE, bold=True, rich=True
                )
                self._add_text(
                    slide, hx + 0.18, hy + 0.56, hc_w - 0.36, hh - 0.68,
                    hl.get("body", ""), size_pt=11.4, color=C_TEXT_BODY
                )

    def render_bento_pillars(self, slide, data: Dict[str, Any]) -> None:
        cards = data.get("cards", [])[:4]
        n = max(1, len(cards))
        top_y = self._content_top(data)
        total_h = 6.92 - top_y
        img_path = self._resolve_image_path(data)

        if img_path:
            self._add_storyboard_card(slide, data, 0.65, top_y, 5.65, total_h, dark_frame=False)
            rx = 6.52
            rw = 6.16
            gap = 0.16
            ch = (total_h - gap * (n - 1)) / n
            for idx, card in enumerate(cards):
                cy = top_y + idx * (ch + gap)
                bg, bdr, accent = tone_colors(card.get("tone", "neutral"))
                self._add_box(slide, rx, cy, rw, ch, bg, bdr, rounded=True, border_pt=1.5)
                if card.get("badge"):
                    bw = min(rw - 0.40, max(1.45, len(card["badge"]) * 0.095 + 0.34))
                    self._add_box(slide, rx + 0.18, cy + 0.12, bw, 0.28, accent, rounded=True)
                    self._add_text(
                        slide, rx + 0.18, cy + 0.12, bw, 0.28,
                        card["badge"].upper(), size_pt=9.5, color=C_WHITE, bold=True,
                        align=PP_ALIGN.CENTER, anchor=MSO_ANCHOR.MIDDLE, rich=False
                    )
                title_txt = card.get("title", "")
                title_sz = 13.0 if any(len(w) > 24 for w in title_txt.split()) else 14.5
                ty = cy + (0.44 if card.get("badge") else 0.16)
                self._add_text(slide, rx + 0.18, ty, rw - 0.36, 0.34, title_txt, size_pt=title_sz, color=C_TEXT_DARK, bold=True, rich=True)
                by = ty + 0.36
                rem_h = max(0.30, ch - (by - cy) - 0.08)
                if card.get("description"):
                    desc_h = min(0.48, rem_h * 0.48) if card.get("bullets") else rem_h
                    self._add_text(slide, rx + 0.18, by, rw - 0.36, max(0.28, desc_h), card["description"], size_pt=11.4, color=C_TEXT_BODY)
                    by += desc_h
                if card.get("bullets"):
                    bul_h = max(0.28, ch - (by - cy) - 0.08)
                    self._add_bullets(slide, rx + 0.18, by, rw - 0.36, bul_h, card["bullets"], size_pt=11.2, space_after_pt=3)
            return

        gap = 0.26
        cw = (12.03 - gap * (n - 1)) / n
        for idx, card in enumerate(cards):
            cx = 0.65 + idx * (cw + gap)
            bg, bdr, accent = tone_colors(card.get("tone", "neutral"))
            self._add_box(slide, cx, top_y, cw, total_h, bg, bdr, rounded=True, border_pt=1.25)
            if card.get("badge"):
                self._add_box(slide, cx + 0.22, top_y + 0.20, min(cw - 0.44, 2.35), 0.32, accent, rounded=True)
                self._add_text(
                    slide, cx + 0.22, top_y + 0.20, min(cw - 0.44, 2.35), 0.32,
                    card["badge"].upper(), size_pt=9.5, color=C_WHITE, bold=True, align=PP_ALIGN.CENTER, anchor=MSO_ANCHOR.MIDDLE, rich=False
                )
            title_txt = card.get("title", "")
            ty = top_y + (0.64 if card.get("badge") else 0.24)
            self._add_text(slide, cx + 0.22, ty, cw - 0.44, 0.48, title_txt, size_pt=15.5, color=C_TEXT_DARK, bold=True, rich=True)
            by = ty + 0.54
            if card.get("description"):
                self._add_text(slide, cx + 0.22, by, cw - 0.44, 0.90, card["description"], size_pt=12, color=C_TEXT_BODY)
                by += 0.92
            if card.get("bullets"):
                self._add_bullets(slide, cx + 0.22, by, cw - 0.44, top_y + total_h - by - 0.16, card["bullets"], size_pt=12, space_after_pt=6)

    def render_code_spotlight(self, slide, data: Dict[str, Any]) -> None:
        top_y = self._content_top(data)
        ide_w = 7.75
        ide_h = 6.92 - top_y
        language = data.get("language", "python")

        self._add_box(slide, 0.65, top_y, ide_w, ide_h, C_IDE_BG, C_DARK_BORDER, rounded=True)
        self._add_box(slide, 0.65, top_y, ide_w, 0.38, C_IDE_HDR, rounded=False)
        fname = data.get("filename") or f"{language} snippet"
        self._add_text(
            slide, 0.85, top_y + 0.05, ide_w - 0.40, 0.28,
            f"● ● ●   {fname}", size_pt=10, color=C_CYAN_LIGHT, bold=True, font_name=FONT_MONO, rich=False
        )

        code_lines = (data.get("code") or "").splitlines()[:20]
        font_sz = 11.0 if len(code_lines) <= 15 else 9.8
        tb = slide.shapes.add_textbox(Inches(0.78), Inches(top_y + 0.44), Inches(ide_w - 0.26), Inches(ide_h - 0.50))
        tf = tb.text_frame
        tf.word_wrap = False
        tf.margin_left = Inches(0.02)
        tf.margin_top = Inches(0.02)

        for idx, line in enumerate(code_lines):
            p = tf.paragraphs[0] if idx == 0 else tf.add_paragraph()
            p.space_after = Pt(1.2)
            r_num = p.add_run()
            r_num.text = f"{idx + 1:2d}  "
            r_num.font.name = FONT_MONO
            r_num.font.size = Pt(font_sz)
            r_num.font.color.rgb = C_TEXT_MUTED

            if language == "markdown":
                m_h = MD_HEADING_RE.match(line)
                m_alw = MD_ALWAYS_RE.match(line)
                m_ask = MD_ASK_RE.match(line)
                m_nev = MD_NEVER_RE.match(line)
                m_tsk = MD_TASK_META_RE.match(line)
                if m_h:
                    run = p.add_run()
                    run.text = line
                    run.font.name = FONT_MONO
                    run.font.size = Pt(font_sz)
                    run.font.color.rgb = C_CYAN_LIGHT
                    run.font.bold = True
                elif m_alw or m_ask or m_nev or m_tsk:
                    m_sel = m_alw or m_ask or m_nev or m_tsk
                    color_sel = (
                        C_EMERALD_NEON if m_alw
                        else C_AMBER_NEON if m_ask
                        else C_CRIMSON_NEON if m_nev
                        else C_CODE_KW
                    )
                    r1 = p.add_run()
                    r1.text = m_sel.group(1)
                    r1.font.name = FONT_MONO
                    r1.font.size = Pt(font_sz)
                    r1.font.color.rgb = color_sel
                    r1.font.bold = True
                    r2 = p.add_run()
                    r2.text = m_sel.group(2)
                    r2.font.name = FONT_MONO
                    r2.font.size = Pt(font_sz)
                    r2.font.color.rgb = C_CODE_TXT
                elif MD_YAML_FENCE_RE.match(line):
                    rf = p.add_run()
                    rf.text = line
                    rf.font.name = FONT_MONO
                    rf.font.size = Pt(font_sz)
                    rf.font.color.rgb = C_CODE_CMT
                elif MD_STEP_RE.match(line) or MD_YAML_KEY_RE.match(line):
                    m_kv = MD_STEP_RE.match(line) or MD_YAML_KEY_RE.match(line)
                    is_step = bool(MD_STEP_RE.match(line))
                    rk = p.add_run()
                    rk.text = m_kv.group(1)
                    rk.font.name = FONT_MONO
                    rk.font.size = Pt(font_sz)
                    rk.font.color.rgb = C_CYAN_LIGHT if is_step else C_CODE_KW
                    rk.font.bold = True
                    for seg in re.split(r"(`[^`]+`)", m_kv.group(2)):
                        if not seg:
                            continue
                        rv = p.add_run()
                        rv.text = seg
                        rv.font.name = FONT_MONO
                        rv.font.size = Pt(font_sz)
                        rv.font.color.rgb = C_CODE_STR if seg.startswith("`") else C_CODE_TXT
                else:
                    for seg in re.split(r"(`[^`]+`)", line):
                        if not seg:
                            continue
                        r_plain = p.add_run()
                        r_plain.text = seg
                        r_plain.font.name = FONT_MONO
                        r_plain.font.size = Pt(font_sz)
                        r_plain.font.color.rgb = C_CODE_STR if seg.startswith("`") else C_CODE_TXT
                continue

            if language == "json":
                j_tokens = JSON_TOKEN_RE.split(line)
                for j_idx, j_tok in enumerate(j_tokens):
                    if not j_tok:
                        continue
                    next_rest = "".join(j_tokens[j_idx + 1 :]).lstrip()
                    run = p.add_run()
                    run.text = j_tok
                    run.font.name = FONT_MONO
                    run.font.size = Pt(font_sz)
                    if j_tok.startswith('"') and next_rest.startswith(":"):
                        run.font.color.rgb = C_CODE_KW
                        run.font.bold = True
                    elif j_tok.startswith('"'):
                        run.font.color.rgb = C_CODE_STR
                    elif j_tok in ("true", "false", "null") or re.match(r"^-?\d", j_tok):
                        run.font.color.rgb = C_CYAN_LIGHT
                        run.font.bold = True
                    else:
                        run.font.color.rgb = C_CODE_TXT
                continue

            code_part, comment_part = split_unquoted_comment(line)
            if code_part:
                kw_set = BASH_KEYWORDS if language == "bash" else PY_KEYWORDS
                tokens = TOKEN_SPLIT_RE.split(code_part)
                for t_idx, tok in enumerate(tokens):
                    if not tok:
                        continue
                    prev_tok = tokens[t_idx - 1] if t_idx > 0 else ""
                    after_dot = prev_tok.endswith(".")

                    run = p.add_run()
                    run.text = tok
                    run.font.name = FONT_MONO
                    run.font.size = Pt(font_sz)
                    if STR_TOKEN_RE.match(tok):
                        run.font.color.rgb = C_CODE_STR
                    elif (language == "bash" and CLI_FLAG_RE.match(tok)) or (language == "python" and tok.startswith("@")):
                        run.font.color.rgb = C_CYAN_LIGHT
                        run.font.bold = True
                    elif not after_dot and tok in kw_set:
                        run.font.color.rgb = C_CODE_KW
                        run.font.bold = True
                    else:
                        run.font.color.rgb = C_CODE_TXT

            if comment_part:
                r_c = p.add_run()
                r_c.text = comment_part
                r_c.font.name = FONT_MONO
                r_c.font.size = Pt(font_sz)
                r_c.font.color.rgb = C_CODE_CMT
                r_c.font.italic = True

        rx = 8.60
        rw = 4.08
        steps = data.get("spotlightSteps", [])
        callouts = data.get("callouts", [])
        items = []
        for s in steps[:3]:
            l_start, l_end = s.get("lines", [1, 1])[0], s.get("lines", [1, 1])[-1]
            line_lbl = f"Lines {l_start}–{l_end}" if l_start != l_end else f"Line {l_start}"
            items.append({"badge": line_lbl, "title": s.get("label", "Walkthrough Step"), "body": s.get("caption", ""), "tone": "blue"})
        for c in callouts[: max(0, 3 - len(items))]:
            items.append({"badge": "ENGINEERING RULE", "title": c.get("title", ""), "body": c.get("body", ""), "tone": "emerald"})

        if items:
            gap = 0.15
            ch = (ide_h - gap * (len(items) - 1)) / len(items)
            for i, it in enumerate(items):
                cy = top_y + i * (ch + gap)
                bg, bdr, accent = tone_colors(it["tone"])
                self._add_box(slide, rx, cy, rw, ch, bg, bdr, rounded=True)
                self._add_text(slide, rx + 0.16, cy + 0.10, rw - 0.32, 0.24, it["badge"].upper(), size_pt=9.5, color=accent, bold=True, rich=False)
                self._add_text(slide, rx + 0.16, cy + 0.34, rw - 0.32, 0.32, it["title"], size_pt=12.5, color=C_TEXT_DARK, bold=True, rich=True)
                self._add_text(slide, rx + 0.16, cy + 0.68, rw - 0.32, ch - 0.76, it["body"], size_pt=10.8, color=C_TEXT_BODY)

    def render_ask_the_class(self, slide, data: Dict[str, Any], reveal_answer: bool = False) -> None:
        top_y = self._content_top(data)
        avail_h = 6.92 - top_y
        question_txt = data.get("question", "")
        q_font = 13.5 if len(question_txt) > 165 else 15.0

        q_h = 1.18
        self._add_box(slide, 0.65, top_y, 12.03, q_h, C_BLUE_SOFT, C_BLUE_BORDER, rounded=True, border_pt=1.5)
        self._add_text(
            slide, 0.88, top_y + 0.10, 5.5, 0.24,
            "SOCRATIC CLASSROOM CASE", size_pt=9.5, color=C_BLUE, bold=True, rich=False
        )
        self._add_text(
            slide, 0.88, top_y + 0.36, 11.57, q_h - 0.44,
            question_txt, size_pt=q_font, color=C_TEXT_DARK, bold=True
        )

        options = data.get("options", [])[:4]
        correct_idx = int(data.get("correctIndex", 0))
        opt_y = top_y + q_h + 0.16
        bar_h = 0.68
        grid_avail = avail_h - q_h - bar_h - 0.32
        ch = (grid_avail - 0.16) / 2.0
        cw = (12.03 - 0.26) / 2.0
        letters = ["A", "B", "C", "D"]

        for idx, opt in enumerate(options):
            r, c = divmod(idx, 2)
            ox = 0.65 + c * (cw + 0.26)
            oy = opt_y + r * (ch + 0.16)
            is_correct = reveal_answer and (idx == correct_idx)

            if is_correct:
                card_bg, card_bdr, badge_bg, txt_col, bdr_w = (
                    C_EMERALD_SOFT, C_EMERALD, C_EMERALD, C_TEXT_DARK, 2.0
                )
                badge_lbl = "✓"
            elif reveal_answer:
                card_bg, card_bdr, badge_bg, txt_col, bdr_w = (
                    C_WHITE, C_BORDER, C_TEXT_MUTED, C_TEXT_MUTED, 1.0
                )
                badge_lbl = letters[idx]
            else:
                card_bg, card_bdr, badge_bg, txt_col, bdr_w = (
                    C_WHITE, C_BORDER, C_BLUE, C_TEXT_DARK, 1.2
                )
                badge_lbl = letters[idx]

            self._add_box(slide, ox, oy, cw, ch, card_bg, card_bdr, rounded=True, border_pt=bdr_w)
            self._add_box(slide, ox + 0.16, oy + (ch - 0.42) / 2.0, 0.42, 0.42, badge_bg, rounded=True)
            self._add_text(
                slide, ox + 0.16, oy + (ch - 0.42) / 2.0, 0.42, 0.42, badge_lbl,
                size_pt=13, color=C_WHITE, bold=True, align=PP_ALIGN.CENTER, anchor=MSO_ANCHOR.MIDDLE, rich=False
            )
            self._add_text(
                slide, ox + 0.72, oy + 0.10, cw - 0.88, ch - 0.20,
                opt, size_pt=12.0, color=txt_col, bold=is_correct, anchor=MSO_ANCHOR.MIDDLE
            )

        by = opt_y + 2 * ch + 0.32
        if reveal_answer:
            ans_label = data.get("answer") or f"Option {letters[correct_idx]}"
            expl = data.get("explanation", "")
            bar_text = f"**{ans_label}:** {expl}" if expl else f"**{ans_label}**"
            self._add_box(slide, 0.65, by, 12.03, bar_h, C_EMERALD_SOFT, C_EMERALD_BDR, rounded=True, border_pt=1.5)
            self._add_text(
                slide, 0.86, by + 0.04, 11.61, bar_h - 0.08,
                bar_text, size_pt=11.0, color=C_TEXT_DARK, anchor=MSO_ANCHOR.MIDDLE
            )
        else:
            hint_txt = data.get(
                "discussionHint",
                "Poll the room before advancing to the next slide for the architectural debrief.",
            )
            self._add_box(slide, 0.65, by, 12.03, bar_h - 0.06, C_AMBER_SOFT, C_AMBER_BDR, rounded=True)
            self._add_text(
                slide, 0.86, by + 0.04, 11.61, bar_h - 0.14,
                f"**Thinking Prompt:** {hint_txt}", size_pt=11.2, color=C_AMBER, anchor=MSO_ANCHOR.MIDDLE
            )

    def render_gotchas_comparison(self, slide, data: Dict[str, Any]) -> None:
        top_y = self._content_top(data)
        col_w = 5.84
        col_h = 6.92 - top_y

        self._add_box(slide, 0.65, top_y, col_w, col_h, C_CRIMSON_SOFT, C_CRIMSON_BDR, rounded=True, border_pt=1.5)
        self._add_text(slide, 0.90, top_y + 0.20, col_w - 0.50, 0.38, "REAL-WORLD TRAPS (AVOID)", size_pt=15.5, color=C_CRIMSON, bold=True, rich=False)
        donts = [f"**{d.get('title', '')}:** {d.get('detail', '')}" for d in data.get("donts", [])]
        self._add_bullets(slide, 0.90, top_y + 0.68, col_w - 0.50, col_h - 0.84, donts, size_pt=12.2, color=C_TEXT_DARK, bullet_prefix="✕  ", space_after_pt=10)

        self._add_box(slide, 6.84, top_y, col_w, col_h, C_EMERALD_SOFT, C_EMERALD_BDR, rounded=True, border_pt=1.5)
        self._add_text(slide, 7.09, top_y + 0.20, col_w - 0.50, 0.38, "PRODUCTION ENGINEERING RULES", size_pt=15.5, color=C_EMERALD, bold=True, rich=False)
        dos = [f"**{d.get('title', '')}:** {d.get('detail', '')}" for d in data.get("dos", [])]
        self._add_bullets(slide, 7.09, top_y + 0.68, col_w - 0.50, col_h - 0.84, dos, size_pt=12.2, color=C_TEXT_DARK, bullet_prefix="✓  ", space_after_pt=10)

    def render_lab_briefing(self, slide, data: Dict[str, Any]) -> None:
        top_y = self._content_top(data)
        total_h = 6.92 - top_y
        img_path = self._resolve_image_path(data)
        est = data.get("estimatedMinutes", 30)
        wpath = data.get("workspacePath", "adk-training/")
        steps = data.get("steps", [])[:4]

        if img_path:
            lw = 6.42
            mission_h = 1.12
            self._add_box(slide, 0.65, top_y, lw, mission_h, C_BLUE_SOFT, C_BLUE_BORDER, rounded=True, border_pt=1.5)
            self._add_text(
                slide, 0.84, top_y + 0.08, lw - 0.38, 0.24,
                f"HANDS-ON LAB  •  {est} MIN  •  {wpath}",
                size_pt=10, color=C_BLUE, bold=True, rich=False
            )
            self._add_text(
                slide, 0.84, top_y + 0.34, lw - 0.38, mission_h - 0.40,
                data.get("goal", ""), size_pt=11.0, color=C_TEXT_DARK, bold=True
            )

            cmd_h = 0.56 if data.get("verificationCommand") else 0.0
            grid_y = top_y + mission_h + 0.14
            grid_h = total_h - mission_h - cmd_h - (0.28 if cmd_h > 0 else 0.14)
            cw = (lw - 0.18) / 2.0
            ch = (grid_h - 0.16) / 2.0
            max_clean_det = max(
                (len(re.sub(r"(\*\*|\*|`)", "", st.get("detail", ""))) for st in steps),
                default=0,
            )
            det_pt = 9.6 if max_clean_det > 95 else 10.2
            for idx, st in enumerate(steps):
                r, c = divmod(idx, 2)
                sx = 0.65 + c * (cw + 0.18)
                sy = grid_y + r * (ch + 0.16)
                self._add_box(slide, sx, sy, cw, ch, C_WHITE, C_BORDER, rounded=True)
                self._add_box(slide, sx + 0.14, sy + 0.08, 0.80, 0.24, C_BLUE, rounded=True)
                self._add_text(
                    slide, sx + 0.14, sy + 0.08, 0.80, 0.24, f"STEP {idx + 1}",
                    size_pt=8.8, color=C_WHITE, bold=True, align=PP_ALIGN.CENTER, anchor=MSO_ANCHOR.MIDDLE, rich=False
                )
                self._add_text(slide, sx + 0.14, sy + 0.35, cw - 0.28, 0.28, st.get("title", ""), size_pt=11.6, color=C_TEXT_DARK, bold=True, rich=True)
                det_txt = st.get("detail", "")
                self._add_text(slide, sx + 0.14, sy + 0.65, cw - 0.28, ch - 0.72, det_txt, size_pt=det_pt, color=C_TEXT_BODY)

            if cmd_h > 0:
                vy = top_y + total_h - cmd_h
                cmd_str = f"$  {data['verificationCommand']}"
                cmd_pt = 8.2 if len(cmd_str) > 70 else (9.6 if len(cmd_str) > 54 else 11.0)
                self._add_box(slide, 0.65, vy, lw, cmd_h, C_IDE_BG, C_DARK_BORDER, rounded=True)
                self._add_text(
                    slide, 0.84, vy + 0.08, lw - 0.38, cmd_h - 0.16,
                    cmd_str,
                    size_pt=cmd_pt, color=C_CODE_STR, bold=True, font_name=FONT_MONO, anchor=MSO_ANCHOR.MIDDLE, rich=False
                )

            self._add_storyboard_card(slide, data, 7.28, top_y, 5.40, total_h, dark_frame=False)
            return

        mission_h = 1.08
        self._add_box(slide, 0.65, top_y, 12.03, mission_h, C_BLUE_SOFT, C_BLUE_BORDER, rounded=True, border_pt=1.5)
        self._add_text(
            slide, 0.88, top_y + 0.10, 11.57, 0.24,
            f"HANDS-ON LAB  •  {est} MIN  •  {wpath}",
            size_pt=10, color=C_BLUE, bold=True, rich=False
        )
        self._add_text(
            slide, 0.88, top_y + 0.38, 11.57, mission_h - 0.44,
            data.get("goal", ""), size_pt=12.4, color=C_TEXT_DARK, bold=True
        )
        cmd_h = 0.60 if data.get("verificationCommand") else 0.0
        row_y = top_y + mission_h + 0.18
        row_h = total_h - mission_h - cmd_h - (0.36 if cmd_h > 0 else 0.18)
        n_st = max(1, len(steps))
        gap = 0.20
        cw = (12.03 - gap * (n_st - 1)) / n_st
        for idx, st in enumerate(steps):
            sx = 0.65 + idx * (cw + gap)
            self._add_box(slide, sx, row_y, cw, row_h, C_WHITE, C_BORDER, rounded=True)
            self._add_box(slide, sx + 0.16, row_y + 0.14, 0.86, 0.28, C_BLUE, rounded=True)
            self._add_text(
                slide, sx + 0.16, row_y + 0.14, 0.86, 0.28, f"STEP {idx + 1}",
                size_pt=9.0, color=C_WHITE, bold=True, align=PP_ALIGN.CENTER, anchor=MSO_ANCHOR.MIDDLE, rich=False
            )
            self._add_text(slide, sx + 0.16, row_y + 0.50, cw - 0.32, 0.36, st.get("title", ""), size_pt=13.0, color=C_TEXT_DARK, bold=True, rich=True)
            self._add_text(slide, sx + 0.16, row_y + 0.90, cw - 0.32, row_h - 1.02, st.get("detail", ""), size_pt=11.4, color=C_TEXT_BODY)
        if cmd_h > 0:
            vy = top_y + total_h - cmd_h
            self._add_box(slide, 0.65, vy, 12.03, cmd_h, C_IDE_BG, C_DARK_BORDER, rounded=True)
            self._add_text(
                slide, 0.88, vy + 0.08, 11.57, cmd_h - 0.16,
                f"$  {data['verificationCommand']}",
                size_pt=11.5, color=C_CODE_STR, bold=True, font_name=FONT_MONO, anchor=MSO_ANCHOR.MIDDLE, rich=False
            )

    def render_debrief(self, slide, data: Dict[str, Any]) -> None:
        top_y = self._content_top(data)
        avail_h = 6.92 - top_y
        takeaways = data.get("takeaways", [])[:4]
        n = max(1, len(takeaways))
        gap = 0.24
        cw = (12.03 - gap * (n - 1)) / n
        ch = avail_h - 0.90 if data.get("nextModuleTeaser") else avail_h

        for i, tk in enumerate(takeaways):
            cx = 0.65 + i * (cw + gap)
            self._add_box(slide, cx, top_y, cw, ch, C_WHITE, C_BLUE_BORDER, rounded=True, border_pt=1.5)
            self._add_box(slide, cx + 0.22, top_y + 0.26, 0.48, 0.42, C_BLUE, rounded=True)
            self._add_text(
                slide, cx + 0.22, top_y + 0.26, 0.48, 0.42, f"0{i + 1}",
                size_pt=12, color=C_WHITE, bold=True, align=PP_ALIGN.CENTER, anchor=MSO_ANCHOR.MIDDLE, rich=False
            )
            self._add_text(slide, cx + 0.22, top_y + 0.80, cw - 0.44, 0.60, tk.get("title", ""), size_pt=14.5, color=C_TEXT_DARK, bold=True, rich=True)
            self._add_text(slide, cx + 0.22, top_y + 1.42, cw - 0.44, ch - 1.60, tk.get("body", ""), size_pt=12.4, color=C_TEXT_BODY)

        if data.get("nextModuleTeaser"):
            ny = top_y + ch + 0.18
            self._add_box(slide, 0.65, ny, 12.03, 0.70, C_DARK_HERO, C_INDIGO, rounded=True)
            self._add_text(
                slide, 0.90, ny + 0.10, 11.53, 0.50,
                f"UP NEXT  →  {data['nextModuleTeaser']}",
                size_pt=13, color=C_CYAN_LIGHT, bold=True, anchor=MSO_ANCHOR.MIDDLE, rich=True, dark_bg=True
            )

    def build(self, output_path: Path) -> None:
        pptx_idx = 0
        for slide_data in self.spec.get("slides", []):
            pptx_idx += 1
            slide = self.prs.slides.add_slide(self.blank)
            archetype = slide_data.get("archetype", "bento_pillars")

            if archetype == "cover":
                self.render_cover(slide, slide_data, pptx_idx)
            elif archetype == "ask_the_class":
                self._set_bg(slide, C_CANVAS)
                self._add_chrome(slide, slide_data, pptx_idx)
                self.render_ask_the_class(slide, slide_data, reveal_answer=False)
            else:
                self._set_bg(slide, C_CANVAS)
                self._add_chrome(slide, slide_data, pptx_idx)
                dispatch = {
                    "story_scene": self.render_story_scene,
                    "visual_story": self.render_story_scene,
                    "problem_hook": self.render_problem_hook,
                    "architecture_flow": self.render_architecture_flow,
                    "bento_pillars": self.render_bento_pillars,
                    "code_spotlight": self.render_code_spotlight,
                    "gotchas_comparison": self.render_gotchas_comparison,
                    "lab_briefing": self.render_lab_briefing,
                    "debrief": self.render_debrief,
                }
                renderer = dispatch.get(archetype, self.render_bento_pillars)
                renderer(slide, slide_data)

            base_notes = slide_data.get("speakerNotes", "")
            if archetype == "ask_the_class" and slide_data.get("answer"):
                q_notes = (
                    f"[STEP 1/2 — CLASSROOM POLL]\n{base_notes}\n\n"
                    f"Advance to the next slide when ready to reveal: {slide_data['answer']}"
                )
                self._set_notes(slide, q_notes)

                pptx_idx += 1
                ans_slide = self.prs.slides.add_slide(self.blank)
                ans_meta = dict(slide_data)
                ans_meta["title"] = f"{slide_data.get('title', 'Ask the Class')} — Answer & Debrief"
                ans_meta["subtitlePill"] = "Answer & Debrief"
                self._set_bg(ans_slide, C_CANVAS)
                self._add_chrome(ans_slide, ans_meta, pptx_idx)
                self.render_ask_the_class(ans_slide, slide_data, reveal_answer=True)
                ans_notes = (
                    f"[STEP 2/2 — ANSWER REVEALED: {slide_data['answer']}]\n"
                    f"{slide_data.get('explanation', '')}\n\n{base_notes}"
                )
                self._set_notes(ans_slide, ans_notes)
            else:
                self._set_notes(slide, base_notes)

        output_path.parent.mkdir(parents=True, exist_ok=True)
        self.prs.save(str(output_path))


def resolve_deck_key() -> str:
    pin = os.environ.get("ADK_INSTRUCTOR_PIN", DEFAULT_DEV_PIN)
    return derive_deck_key(pin)


SAFE_SLUG_RE = re.compile(r"^[a-z0-9][a-z0-9_-]*$")
SAFE_IMG_RE = re.compile(r"^[a-zA-Z0-9][a-zA-Z0-9._-]*\.(?:png|jpg|jpeg|webp)$")


def export_web_image(src_path: Path, dst_path: Path) -> str:
    _ensure_media_deps()
    dst_path.parent.mkdir(parents=True, exist_ok=True)
    with Image.open(src_path) as im:
        corner = im.crop((0, 0, 5, 5)).convert("RGB")
        r, g, b = corner.getpixel((4, 4))
        bg_hex = f"#{r:02x}{g:02x}{b:02x}"
        if (
            dst_path.exists()
            and dst_path.stat().st_mtime >= src_path.stat().st_mtime
            and dst_path.stat().st_size <= 220 * 1024
        ):
            return bg_hex
        rgb = im.convert("RGB")
        if rgb.width > 1376:
            new_h = int(round(rgb.height * (1376 / rgb.width)))
            rgb = rgb.resize((1376, new_h), Image.Resampling.LANCZOS)
        rgb.save(dst_path, format="WEBP", quality=84, method=6)
        for q in (76, 68, 60, 52, 44):
            if dst_path.stat().st_size <= 220 * 1024:
                break
            rgb.save(dst_path, format="WEBP", quality=q, method=6)
        return bg_hex


def _compile_single_bundle(args_tuple: Tuple[str, Dict[str, Any], str]) -> str:
    slug, spec, expected_prefix = args_tuple
    if not SAFE_SLUG_RE.match(slug):
        raise ValueError(f"Unsafe moduleSlug: {slug}")
    json_out = DECKS_OUT_DIR / f"{expected_prefix}{slug}.json"
    pptx_out = DECKS_OUT_DIR / f"{expected_prefix}{slug}.pptx"
    assets_folder = (ASSETS_DIR / slug).resolve()
    if not assets_folder.is_relative_to(ASSETS_DIR.resolve()):
        raise ValueError(f"Path traversal blocked for module assets: {slug}")

    web_slides = []
    for sl in spec.get("slides", []):
        sl_copy = dict(sl)
        img_name = sl_copy.get("image")
        if img_name:
            if not SAFE_IMG_RE.match(str(img_name)):
                raise ValueError(f"Unsafe slide image filename in {slug}: {img_name}")
            src_img = (assets_folder / img_name).resolve()
            if not src_img.is_relative_to(assets_folder):
                raise ValueError(f"Path traversal blocked for slide image in {slug}: {img_name}")
            if not src_img.exists():
                raise FileNotFoundError(f"Missing slide image asset: {src_img}")
            stem = Path(img_name).stem
            web_img_name = f"{stem}.webp"
            dst_img = DECKS_IMG_OUT_DIR / f"{expected_prefix}{slug}-{web_img_name}"
            bg_hex = export_web_image(src_img, dst_img)
            sl_copy["imageAsset"] = web_img_name
            sl_copy["imageBg"] = bg_hex
        web_slides.append(sl_copy)

    web_spec = {**spec, "slides": web_slides}
    json_out.write_text(
        json.dumps(web_spec, separators=(",", ":"), ensure_ascii=False) + "\n", encoding="utf-8"
    )
    compiler = ClassroomDeckCompiler(spec, assets_folder)
    compiler.build(pptx_out)
    return (
        f"  ✓ Compiled {pptx_out.relative_to(REPO_ROOT)} "
        f"({compiler.total_pptx_slides} PPTX slides) + Ligne Claire storyboards & callouts"
    )


def _validate_faq_payload(faq_data: Any) -> None:
    if not isinstance(faq_data, dict):
        raise ValueError("instructor-faq.json root must be a JSON object")

    raw_str = json.dumps(faq_data, ensure_ascii=False)
    if DEFAULT_DEV_PIN in raw_str:
        raise ValueError("instructor-faq.json must NOT contain DEFAULT_DEV_PIN")
    for pat, msg in FAQ_FORBIDDEN_PATTERNS:
        if pat.search(raw_str):
            raise ValueError(f"instructor-faq.json: {msg}")
    m_it = FAQ_ITALIAN_STOPWORDS.search(raw_str)
    if m_it:
        raise ValueError(
            f"instructor-faq.json: non-English word '{m_it.group(0)}' detected (Strict English Mandate)"
        )

    faqs = faq_data.get("faqs")
    if not isinstance(faqs, list) or len(faqs) < 20:
        raise ValueError("instructor-faq.json: 'faqs' must be a list with >= 20 items")

    seen_ids = set()
    for idx, item in enumerate(faqs, start=1):
        if not isinstance(item, dict):
            raise ValueError(f"instructor-faq.json faqs[{idx}]: must be an object")
        fid = item.get("id")
        if not isinstance(fid, str) or not fid.strip() or fid in seen_ids:
            raise ValueError(f"instructor-faq.json faqs[{idx}]: invalid or duplicate 'id' ({fid!r})")
        seen_ids.add(fid)

        part = item.get("part")
        if not isinstance(part, int) or isinstance(part, bool) or not (1 <= part <= 8):
            raise ValueError(f"instructor-faq.json [{fid}]: 'part' must be an int in 1..8 (got {part!r})")

        mods = item.get("modules")
        if (
            not isinstance(mods, list)
            or not mods
            or not all(isinstance(m, str) and m in VALID_MODULE_NUMBERS for m in mods)
        ):
            raise ValueError(
                f"instructor-faq.json [{fid}]: 'modules' must be a non-empty list of '01'..'50' strings"
            )

        for str_key in ("question", "shortAnswer"):
            val = item.get(str_key)
            if not isinstance(val, str) or not val.strip():
                raise ValueError(f"instructor-faq.json [{fid}]: missing non-empty '{str_key}'")

        bullets = item.get("spokenBullets")
        if (
            not isinstance(bullets, list)
            or not (2 <= len(bullets) <= 4)
            or not all(isinstance(b, str) and b.strip() for b in bullets)
        ):
            raise ValueError(
                f"instructor-faq.json [{fid}]: 'spokenBullets' must contain 2-4 non-empty strings"
            )


def compile_instructor_faq(deck_key: str, faq_src: Optional[Path] = None) -> Optional[Path]:
    src = faq_src if faq_src is not None else INSTRUCTOR_FAQ_SRC
    if not src.exists():
        return None

    faq_data = json.loads(src.read_text(encoding="utf-8"))
    _validate_faq_payload(faq_data)

    DECKS_OUT_DIR.mkdir(parents=True, exist_ok=True)
    out_name = f"adk-{deck_key}-instructor-faq.json"
    out_path = DECKS_OUT_DIR / out_name

    for existing_faq in list(DECKS_OUT_DIR.glob("adk-*-instructor-faq.json")):
        if existing_faq.name != out_name:
            existing_faq.unlink()

    out_path.write_text(
        json.dumps(faq_data, separators=(",", ":"), ensure_ascii=False) + "\n",
        encoding="utf-8",
    )
    return out_path


def compile_all(target_module: str = None, purge_stale: bool = False) -> None:
    deck_key = resolve_deck_key()
    SPECS_DIR.mkdir(parents=True, exist_ok=True)
    DECKS_OUT_DIR.mkdir(parents=True, exist_ok=True)
    DECKS_IMG_OUT_DIR.mkdir(parents=True, exist_ok=True)

    if LEGACY_REGISTRY_PATH.exists():
        LEGACY_REGISTRY_PATH.unlink()

    spec_files = sorted(SPECS_DIR.glob("*.json"))
    if not spec_files:
        if target_module:
            print(f"ERROR: Module '{target_module}' not found.", file=sys.stderr)
            sys.exit(1)
        MANIFEST_OUT_PATH.parent.mkdir(parents=True, exist_ok=True)
        MANIFEST_OUT_PATH.write_text("export const SLIDES_MANIFEST = {};\n", encoding="utf-8")
        return

    specs_by_slug: Dict[str, Dict[str, Any]] = {}
    for sf in spec_files:
        spec = json.loads(sf.read_text(encoding="utf-8"))
        slug = spec["moduleSlug"]
        if not SAFE_SLUG_RE.match(slug):
            raise ValueError(f"Unsafe moduleSlug '{slug}' in {sf}")
        specs_by_slug[slug] = spec

    if target_module is not None and target_module not in specs_by_slug:
        print(
            f"ERROR: Unknown --module '{target_module}'. Available: {', '.join(sorted(specs_by_slug))}",
            file=sys.stderr,
        )
        sys.exit(1)

    expected_prefix = f"adk-{deck_key}-"
    expected_imgs = set()
    for slug, spec in specs_by_slug.items():
        for sl in spec.get("slides", []):
            if sl.get("image"):
                stem = Path(sl["image"]).stem
                expected_imgs.add(f"{expected_prefix}{slug}-{stem}.webp")

    if purge_stale:
        valid_managed = {
            f"{expected_prefix}{slug}.{ext}"
            for slug in specs_by_slug
            for ext in ("json", "pptx")
        }
        if INSTRUCTOR_FAQ_SRC.exists():
            valid_managed.add(f"{expected_prefix}instructor-faq.json")
        for existing in list(DECKS_OUT_DIR.glob("adk-*.*")):
            if existing.suffix in (".pptx", ".json") and existing.name not in valid_managed:
                existing.unlink()
        for existing_img in list(DECKS_IMG_OUT_DIR.glob("adk-*.*")):
            if existing_img.name not in expected_imgs:
                existing_img.unlink()

    manifest: Dict[str, Any] = {}
    tasks: List[Tuple[str, Dict[str, Any], str]] = []
    for slug, spec in specs_by_slug.items():
        if target_module is None or target_module == slug:
            tasks.append((slug, spec, expected_prefix))
        manifest[slug] = {
            "moduleSlug": slug,
            "moduleNumber": spec.get("moduleNumber", ""),
            "partNumber": spec.get("partNumber", 0),
            "partTitle": spec.get("partTitle", ""),
            "title": spec.get("title", ""),
            "durationMinutes": spec.get("durationMinutes", 45),
            "slideCount": len(spec.get("slides", [])),
        }

    built_count = len(tasks)
    if built_count == 1:
        print(_compile_single_bundle(tasks[0]))
    elif built_count > 1:
        max_workers = min(8, os.cpu_count() or 4)
        with concurrent.futures.ProcessPoolExecutor(max_workers=max_workers) as pool:
            for msg in pool.map(_compile_single_bundle, tasks):
                print(msg)

    js_content = (
        "// AUTO-GENERATED BY scripts/build_slides.py — DO NOT EDIT MANUALLY\n"
        f"export const SLIDES_MANIFEST = {json.dumps(manifest, indent=2, ensure_ascii=False)};\n"
    )
    MANIFEST_OUT_PATH.parent.mkdir(parents=True, exist_ok=True)
    MANIFEST_OUT_PATH.write_text(js_content, encoding="utf-8")
    print(
        f"✓ Updated {MANIFEST_OUT_PATH.relative_to(REPO_ROOT)} "
        f"({len(manifest)} module(s) indexed, {built_count} v3 Storyboard bundle(s) built)"
    )
    faq_out = compile_instructor_faq(deck_key)
    if faq_out is not None:
        print(f"✓ Compiled {faq_out.relative_to(REPO_ROOT)}")


def main() -> None:
    parser = argparse.ArgumentParser(description="Compile ADK Classroom Slides v3 (Storytelling Edition).")
    mode_group = parser.add_mutually_exclusive_group(required=True)
    mode_group.add_argument(
        "--all",
        action="store_true",
        help="Compile all specs in slides/specs/ and purge stale assets",
    )
    mode_group.add_argument(
        "--module",
        help="Compile a single moduleSlug while refreshing manifest",
    )
    mode_group.add_argument(
        "--faq-only",
        action="store_true",
        help="Compile ONLY slides/instructor-faq.json into doc/static/decks/ without touching .pptx or manifest",
    )
    args = parser.parse_args()

    if args.faq_only:
        deck_key = resolve_deck_key()
        faq_out = compile_instructor_faq(deck_key)
        if faq_out is None:
            print("ERROR: slides/instructor-faq.json not found.", file=sys.stderr)
            sys.exit(1)
        print(f"✓ Compiled {faq_out.relative_to(REPO_ROOT)}")
        return

    compile_all(target_module=args.module, purge_stale=bool(args.all))


if __name__ == "__main__":
    main()
