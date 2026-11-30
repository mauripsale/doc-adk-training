#!/usr/bin/env python3
"""
Dual-Engine Classroom Slide Compiler for Google ADK: From Zero to Hero.
Compiles slides/specs/<moduleSlug>.json into:
  1. doc/src/data/slidesManifest.js (lightweight public-safe metadata ONLY; zero slides/notes/answers/keys)
  2. doc/static/decks/adk-<deckKey>-<moduleSlug>.json (dynamic Web Presenter payload, capability-gated)
  3. doc/static/decks/adk-<deckKey>-<moduleSlug>.pptx (native 16:9 OpenXML PowerPoint / Google Slides)
"""

import argparse
import json
import os
import re
import sys
from pathlib import Path
from typing import Any, Dict, List, Tuple

from pptx import Presentation
from pptx.dml.color import RGBColor
from pptx.enum.shapes import MSO_SHAPE
from pptx.enum.text import MSO_ANCHOR, PP_ALIGN
from pptx.util import Inches, Pt

SCRIPT_DIR = Path(__file__).resolve().parent
if str(SCRIPT_DIR) not in sys.path:
    sys.path.insert(0, str(SCRIPT_DIR))

from set_instructor_pin import derive_deck_key  # noqa: E402

REPO_ROOT = SCRIPT_DIR.parent
SPECS_DIR = REPO_ROOT / "slides" / "specs"
MANIFEST_OUT_PATH = REPO_ROOT / "doc" / "src" / "data" / "slidesManifest.js"
LEGACY_REGISTRY_PATH = REPO_ROOT / "doc" / "src" / "data" / "slidesRegistry.js"
DECKS_OUT_DIR = REPO_ROOT / "doc" / "static" / "decks"
DEFAULT_DEV_PIN = "adk-trainer-2026"

# 16:9 Widescreen (13.333 x 7.5 inches — 1920x1080 / 1280x720 exact aspect ratio)
SLIDE_W = 13.333
SLIDE_H = 7.5

# Palette (Google AI / Gemini Enterprise Training)
C_DARK_HERO = RGBColor(11, 17, 32)       # #0B1120
C_DARK_CARD = RGBColor(23, 33, 56)       # #172138
C_DARK_BORDER = RGBColor(51, 65, 85)     # #334155
C_CANVAS = RGBColor(248, 250, 252)       # #F8FAFC
C_WHITE = RGBColor(255, 255, 255)        # #FFFFFF
C_BLUE = RGBColor(26, 115, 232)          # #1A73E8
C_BLUE_SOFT = RGBColor(232, 240, 254)    # #E8F0FE
C_BLUE_BORDER = RGBColor(186, 212, 252)  # #BAD4FC
C_INDIGO = RGBColor(66, 133, 244)        # #4285F4
C_CYAN = RGBColor(6, 182, 212)           # #06B6D4
C_CYAN_LIGHT = RGBColor(103, 232, 249)   # #67E8F9
C_EMERALD = RGBColor(4, 120, 87)         # #047857
C_EMERALD_SOFT = RGBColor(236, 253, 245) # #ECFDF5
C_EMERALD_BDR = RGBColor(167, 243, 208)  # #A7F3D0
C_AMBER = RGBColor(180, 83, 9)           # #B45309
C_AMBER_SOFT = RGBColor(255, 251, 235)   # #FFFBEB
C_AMBER_BDR = RGBColor(253, 230, 138)    # #FDE68A
C_CRIMSON = RGBColor(220, 38, 38)        # #DC2626
C_CRIMSON_SOFT = RGBColor(254, 242, 242) # #FEF2F2
C_CRIMSON_BDR = RGBColor(254, 202, 202)  # #FECACA
C_TEXT_DARK = RGBColor(15, 23, 42)       # #0F172A
C_TEXT_BODY = RGBColor(51, 65, 85)       # #334155
C_TEXT_MUTED = RGBColor(100, 116, 139)   # #64748B
C_BORDER = RGBColor(203, 213, 225)       # #CBD5E1
C_IDE_BG = RGBColor(15, 23, 42)          # #0F172A
C_IDE_HDR = RGBColor(30, 41, 59)         # #1E293B
C_CODE_KW = RGBColor(147, 197, 253)      # #93C5FD
C_CODE_STR = RGBColor(110, 231, 183)     # #6EE7B7
C_CODE_CMT = RGBColor(148, 163, 184)     # #94A3B8
C_CODE_TXT = RGBColor(241, 245, 249)     # #F1F5F9

FONT_SANS = "Arial"
FONT_MONO = "Courier New"

PY_KEYWORDS = {
    "from", "import", "def", "async", "await", "return", "class", "if",
    "else", "elif", "for", "in", "True", "False", "None", "with", "as",
    "try", "except", "raise", "and", "or", "not", "uv", "agents-cli", "gcloud", "cd",
}

TOKEN_SPLIT_RE = re.compile(
    r'(".*?"|\'.*?\'|--[a-z0-9-]+|\bagents-cli\b|\b[A-Za-z_][A-Za-z0-9_]*\b)'
)
CLI_FLAG_RE = re.compile(r"^--[a-z0-9-]+$")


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
    mapping = {
        "blue": (C_BLUE_SOFT, C_BLUE_BORDER, C_BLUE),
        "emerald": (C_EMERALD_SOFT, C_EMERALD_BDR, C_EMERALD),
        "amber": (C_AMBER_SOFT, C_AMBER_BDR, C_AMBER),
        "crimson": (C_CRIMSON_SOFT, C_CRIMSON_BDR, C_CRIMSON),
        "neutral": (C_WHITE, C_BORDER, C_TEXT_DARK),
    }
    return mapping.get(tone or "neutral", (C_WHITE, C_BORDER, C_BLUE))


class ClassroomDeckCompiler:
    def __init__(self, spec: Dict[str, Any]):
        self.spec = spec
        self.prs = Presentation()
        self.prs.slide_width = Inches(SLIDE_W)
        self.prs.slide_height = Inches(SLIDE_H)
        self.blank = self.prs.slide_layouts[6]
        raw_slides = spec.get("slides", [])
        extra_debriefs = sum(1 for s in raw_slides if s.get("archetype") == "ask_the_class")
        self.total_pptx_slides = len(raw_slides) + extra_debriefs

    def _set_bg(self, slide, color: RGBColor) -> None:
        fill = slide.background.fill
        fill.solid()
        fill.fore_color.rgb = color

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
        size_pt: float = 14,
        color: RGBColor = C_TEXT_DARK,
        bold: bool = False,
        italic: bool = False,
        font_name: str = FONT_SANS,
        align=PP_ALIGN.LEFT,
        anchor=MSO_ANCHOR.TOP,
    ):
        tb = slide.shapes.add_textbox(Inches(left), Inches(top), Inches(width), Inches(height))
        tf = tb.text_frame
        tf.word_wrap = True
        tf.vertical_anchor = anchor
        tf.margin_left = Inches(0.04)
        tf.margin_right = Inches(0.04)
        tf.margin_top = Inches(0.02)
        tf.margin_bottom = Inches(0.02)
        p = tf.paragraphs[0]
        p.alignment = align
        run = p.add_run()
        run.text = text
        run.font.name = font_name
        run.font.size = Pt(size_pt)
        run.font.color.rgb = color
        run.font.bold = bold
        run.font.italic = italic
        return tb

    def _add_bullets(
        self,
        slide,
        left: float,
        top: float,
        width: float,
        height: float,
        items: List[str],
        size_pt: float = 13.5,
        color: RGBColor = C_TEXT_BODY,
        bullet_prefix: str = "•  ",
        space_after_pt: float = 6,
    ):
        tb = slide.shapes.add_textbox(Inches(left), Inches(top), Inches(width), Inches(height))
        tf = tb.text_frame
        tf.word_wrap = True
        tf.margin_left = Inches(0.04)
        tf.margin_right = Inches(0.04)
        tf.margin_top = Inches(0.02)
        tf.margin_bottom = Inches(0.02)
        for idx, item in enumerate(items):
            p = tf.paragraphs[0] if idx == 0 else tf.add_paragraph()
            p.space_after = Pt(space_after_pt)
            r = p.add_run()
            r.text = f"{bullet_prefix}{item}"
            r.font.name = FONT_SANS
            r.font.size = Pt(size_pt)
            r.font.color.rgb = color
        return tb

    def _add_chrome(self, slide, slide_data: Dict[str, Any], index_1based: int) -> None:
        # Top accent bar
        self._add_box(slide, 0, 0, SLIDE_W, 0.08, C_BLUE, rounded=False)

        # Top-left Part/Module tag
        mod_num = self.spec.get("moduleNumber", "")
        part_num = self.spec.get("partNumber", "")
        part_title = self.spec.get("partTitle", "")
        tag_text = f"PART {part_num}: {part_title.upper()}  •  MODULE {mod_num}"
        self._add_text(
            slide, 0.65, 0.24, 8.5, 0.3, tag_text, size_pt=10.5, color=C_BLUE, bold=True
        )

        # Top-right archetype badge (min 10pt)
        pill_text = (
            slide_data.get("subtitlePill")
            or slide_data.get("archetype", "").replace("_", " ").upper()
        )
        self._add_box(slide, 9.45, 0.20, 3.23, 0.34, C_BLUE_SOFT, C_BLUE_BORDER, rounded=True)
        self._add_text(
            slide, 9.50, 0.21, 3.13, 0.32, pill_text, size_pt=10, color=C_BLUE,
            bold=True, align=PP_ALIGN.CENTER, anchor=MSO_ANCHOR.MIDDLE
        )

        # Slide title
        title_txt = slide_data.get("title", "")
        title_pt = 21.5 if len(title_txt) > 62 else 24
        self._add_text(
            slide, 0.65, 0.62, 12.03, 0.58, title_txt,
            size_pt=title_pt, color=C_TEXT_DARK, bold=True
        )

        # Optional lead/subtitle line
        lead = slide_data.get("subtitle", "")
        if lead:
            self._add_text(
                slide, 0.65, 1.18, 12.03, 0.38, lead, size_pt=13.5, color=C_TEXT_MUTED
            )

        # Footer divider & metadata
        self._add_box(slide, 0.65, 7.02, 12.03, 0.015, C_BORDER, rounded=False)
        self._add_text(
            slide, 0.65, 7.08, 8.5, 0.30,
            f"Google ADK 2.0: From Zero to Hero  |  {self.spec.get('title', '')}",
            size_pt=10, color=C_TEXT_MUTED
        )
        self._add_text(
            slide, 10.68, 7.08, 2.0, 0.30,
            f"{index_1based} / {self.total_pptx_slides}",
            size_pt=10.5, color=C_BLUE, bold=True, align=PP_ALIGN.RIGHT
        )

    def _set_notes(self, slide, notes_text: str) -> None:
        notes_slide = slide.notes_slide
        tf = notes_slide.notes_text_frame
        tf.text = notes_text or ""

    def render_cover(self, slide, data: Dict[str, Any], index_1based: int = 1) -> None:
        self._set_bg(slide, C_DARK_HERO)
        self._add_box(slide, 0, 0, 8.8, 0.12, C_BLUE, rounded=False)
        self._add_box(slide, 8.8, 0, SLIDE_W - 8.8, 0.12, C_CYAN, rounded=False)

        kicker = (
            data.get("kicker")
            or f"Part {self.spec.get('partNumber')} • Module {self.spec.get('moduleNumber')}"
        )
        self._add_box(slide, 0.75, 0.65, 3.6, 0.42, C_DARK_CARD, C_INDIGO, rounded=True)
        self._add_text(
            slide, 0.80, 0.66, 3.5, 0.40, kicker.upper(),
            size_pt=11, color=C_CYAN_LIGHT, bold=True, align=PP_ALIGN.CENTER, anchor=MSO_ANCHOR.MIDDLE
        )

        dur = self.spec.get("durationMinutes", 45)
        model_tag = data.get("modelBadge", "gemini-3.8-flash")
        self._add_box(slide, 9.25, 0.65, 3.33, 0.42, C_DARK_CARD, C_DARK_BORDER, rounded=True)
        self._add_text(
            slide, 9.30, 0.66, 3.23, 0.40, f"{dur} MIN  •  {model_tag}",
            size_pt=10.5, color=C_WHITE, bold=True, align=PP_ALIGN.CENTER, anchor=MSO_ANCHOR.MIDDLE
        )

        self._add_text(
            slide, 0.75, 1.45, 11.8, 1.55, data.get("title", self.spec.get("title", "")),
            size_pt=38, color=C_WHITE, bold=True
        )
        self._add_text(
            slide, 0.75, 3.05, 11.2, 0.85, data.get("subtitle", ""),
            size_pt=17, color=RGBColor(186, 212, 252)
        )

        self._add_text(
            slide, 0.75, 4.25, 6.0, 0.35, "SESSION LEARNING OBJECTIVES",
            size_pt=11, color=C_CYAN_LIGHT, bold=True
        )

        objs = data.get("objectives", [])[:3]
        if objs:
            gap = 0.28
            card_w = (11.83 - gap * (len(objs) - 1)) / len(objs)
            for i, obj in enumerate(objs):
                cx = 0.75 + i * (card_w + gap)
                self._add_box(slide, cx, 4.70, card_w, 1.95, C_DARK_CARD, C_DARK_BORDER, rounded=True)
                self._add_box(slide, cx + 0.22, 4.92, 0.44, 0.40, C_BLUE, rounded=True)
                self._add_text(
                    slide, cx + 0.22, 4.92, 0.44, 0.40, f"0{i + 1}",
                    size_pt=12, color=C_WHITE, bold=True, align=PP_ALIGN.CENTER, anchor=MSO_ANCHOR.MIDDLE
                )
                self._add_text(
                    slide, cx + 0.22, 5.45, card_w - 0.44, 1.05, obj,
                    size_pt=13, color=C_CODE_TXT
                )

        # Cover Footer + 1 / N slide counter
        self._add_text(
            slide, 0.75, 6.95, 9.6, 0.32,
            "Google ADK 2.0 Master Curriculum  •  Instructor Classroom Deck",
            size_pt=10.5, color=C_CODE_CMT
        )
        self._add_text(
            slide, 10.58, 6.95, 2.0, 0.32,
            f"{index_1based} / {self.total_pptx_slides}",
            size_pt=10.5, color=C_CYAN_LIGHT, bold=True, align=PP_ALIGN.RIGHT
        )

    def render_problem_hook(self, slide, data: Dict[str, Any]) -> None:
        before = data.get("before", {})
        after = data.get("after", {})
        top_y = 1.68 if data.get("subtitle") else 1.42
        card_h = 4.45 if data.get("takeawayBanner") else 5.15

        self._add_box(slide, 0.65, top_y, 5.82, card_h, C_CRIMSON_SOFT, C_CRIMSON_BDR, rounded=True, border_pt=1.5)
        self._add_text(
            slide, 0.95, top_y + 0.22, 5.22, 0.42,
            before.get("title", "Without Structured Architecture"),
            size_pt=17, color=C_CRIMSON, bold=True
        )
        self._add_bullets(
            slide, 0.95, top_y + 0.78, 5.22, card_h - 0.95,
            before.get("points", []), size_pt=14, color=C_TEXT_DARK, bullet_prefix="✕  ", space_after_pt=10
        )

        self._add_box(slide, 6.86, top_y, 5.82, card_h, C_EMERALD_SOFT, C_EMERALD_BDR, rounded=True, border_pt=1.5)
        self._add_text(
            slide, 7.16, top_y + 0.22, 5.22, 0.42,
            after.get("title", "With Google ADK 2.0"),
            size_pt=17, color=C_EMERALD, bold=True
        )
        self._add_bullets(
            slide, 7.16, top_y + 0.78, 5.22, card_h - 0.95,
            after.get("points", []), size_pt=14, color=C_TEXT_DARK, bullet_prefix="✓  ", space_after_pt=10
        )

        if data.get("takeawayBanner"):
            by = top_y + card_h + 0.20
            self._add_box(slide, 0.65, by, 12.03, 0.62, C_BLUE_SOFT, C_BLUE_BORDER, rounded=True)
            self._add_text(
                slide, 0.90, by + 0.06, 11.53, 0.50,
                f"KEY INSIGHT:  {data['takeawayBanner']}",
                size_pt=13, color=C_BLUE, bold=True, anchor=MSO_ANCHOR.MIDDLE
            )

    def render_architecture_flow(self, slide, data: Dict[str, Any]) -> None:
        nodes = data.get("nodes", [])
        top_y = 1.72 if data.get("subtitle") else 1.48
        n = max(1, len(nodes))
        arrow_w = 0.34 if n <= 4 else 0.22
        total_arrows = max(0, n - 1) * arrow_w
        gap = 0.10 if n <= 4 else 0.07
        total_gaps = max(0, n - 1) * gap * 2
        box_w = (12.03 - total_arrows - total_gaps) / n
        box_h = 2.65

        for i, node in enumerate(nodes):
            bg, bdr, accent = tone_colors(node.get("tone", "blue" if i % 2 == 0 else "neutral"))
            nx = 0.65 + i * (box_w + arrow_w + gap * 2)
            self._add_box(slide, nx, top_y, box_w, box_h, bg, bdr, rounded=True, border_pt=1.5)
            badge = node.get("badge") or f"STEP {i + 1}"
            badge_w = min(box_w - 0.28, 1.80)
            self._add_box(slide, nx + 0.14, top_y + 0.18, badge_w, 0.34, accent, rounded=True)
            self._add_text(
                slide, nx + 0.14, top_y + 0.18, badge_w, 0.34,
                badge.upper(), size_pt=10, color=C_WHITE, bold=True, align=PP_ALIGN.CENTER, anchor=MSO_ANCHOR.MIDDLE
            )
            self._add_text(
                slide, nx + 0.14, top_y + 0.62, box_w - 0.28, 0.62,
                node.get("title", ""), size_pt=14 if n <= 4 else 12.5, color=C_TEXT_DARK, bold=True
            )
            self._add_text(
                slide, nx + 0.14, top_y + 1.28, box_w - 0.28, 1.22,
                node.get("subtitle", ""), size_pt=11.5 if n <= 4 else 10.5, color=C_TEXT_BODY
            )

            if i < n - 1:
                ax = nx + box_w + gap
                ay = top_y + box_h / 2 - 0.18
                arr = slide.shapes.add_shape(
                    MSO_SHAPE.RIGHT_ARROW, Inches(ax), Inches(ay), Inches(arrow_w), Inches(0.36)
                )
                arr.fill.solid()
                arr.fill.fore_color.rgb = C_BLUE
                arr.line.fill.background()

        highlights = data.get("highlights", [])
        if highlights:
            hy = top_y + box_h + 0.32
            hc_count = len(highlights[:3])
            hc_gap = 0.25
            hc_w = (12.03 - hc_gap * (hc_count - 1)) / hc_count
            for j, hl in enumerate(highlights[:3]):
                hx = 0.65 + j * (hc_w + hc_gap)
                self._add_box(slide, hx, hy, hc_w, 1.95, C_WHITE, C_BORDER, rounded=True)
                self._add_text(
                    slide, hx + 0.20, hy + 0.16, hc_w - 0.40, 0.38,
                    hl.get("title", ""), size_pt=13.5, color=C_BLUE, bold=True
                )
                self._add_text(
                    slide, hx + 0.20, hy + 0.58, hc_w - 0.40, 1.25,
                    hl.get("body", ""), size_pt=12, color=C_TEXT_BODY
                )

    def render_bento_pillars(self, slide, data: Dict[str, Any]) -> None:
        cards = data.get("cards", [])[:4]
        n = max(1, len(cards))
        top_y = 1.68 if data.get("subtitle") else 1.44
        card_h = 5.05

        if n == 4:
            cw = (12.03 - 0.30) / 2
            ch = (card_h - 0.26) / 2
            for idx, card in enumerate(cards):
                r, c = divmod(idx, 2)
                cx = 0.65 + c * (cw + 0.30)
                cy = top_y + r * (ch + 0.26)
                bg, bdr, accent = tone_colors(card.get("tone", "neutral"))
                self._add_box(slide, cx, cy, cw, ch, bg, bdr, rounded=True, border_pt=1.25)
                if card.get("badge"):
                    self._add_text(
                        slide, cx + 0.24, cy + 0.16, cw - 0.48, 0.28,
                        card["badge"].upper(), size_pt=10, color=accent, bold=True
                    )
                title_txt = card.get("title", "")
                long_word = any(len(w) > 20 for w in title_txt.split())
                title_sz = 13.5 if long_word else 15.5
                title_y = cy + (0.44 if card.get("badge") else 0.20)
                self._add_text(
                    slide, cx + 0.24, title_y, cw - 0.48, 0.42,
                    title_txt, size_pt=title_sz, color=C_TEXT_DARK, bold=True
                )
                body_y = title_y + 0.44
                if card.get("description"):
                    self._add_text(
                        slide, cx + 0.24, body_y, cw - 0.48, 0.68,
                        card["description"], size_pt=12, color=C_TEXT_BODY
                    )
                    body_y += 0.68
                if card.get("bullets"):
                    self._add_bullets(
                        slide, cx + 0.24, body_y, cw - 0.48, cy + ch - body_y - 0.12,
                        card["bullets"], size_pt=11.5, space_after_pt=3
                    )
        else:
            gap = 0.28
            cw = (12.03 - gap * (n - 1)) / n
            for idx, card in enumerate(cards):
                cx = 0.65 + idx * (cw + gap)
                bg, bdr, accent = tone_colors(card.get("tone", "neutral"))
                self._add_box(slide, cx, top_y, cw, card_h, bg, bdr, rounded=True, border_pt=1.25)
                if card.get("badge"):
                    self._add_box(slide, cx + 0.24, top_y + 0.22, min(cw - 0.48, 2.35), 0.34, accent, rounded=True)
                    self._add_text(
                        slide, cx + 0.24, top_y + 0.22, min(cw - 0.48, 2.35), 0.34,
                        card["badge"].upper(), size_pt=10, color=C_WHITE, bold=True, align=PP_ALIGN.CENTER, anchor=MSO_ANCHOR.MIDDLE
                    )
                title_txt = card.get("title", "")
                long_word = any(len(w) > 20 for w in title_txt.split())
                title_sz = 13.5 if long_word else 16.5
                ty = top_y + (0.70 if card.get("badge") else 0.28)
                self._add_text(
                    slide, cx + 0.24, ty, cw - 0.48, 0.56,
                    title_txt, size_pt=title_sz, color=C_TEXT_DARK, bold=True
                )
                by = ty + 0.62
                if card.get("description"):
                    self._add_text(
                        slide, cx + 0.24, by, cw - 0.48, 1.10,
                        card["description"], size_pt=12.5, color=C_TEXT_BODY
                    )
                    by += 1.12
                if card.get("bullets"):
                    self._add_bullets(
                        slide, cx + 0.24, by, cw - 0.48, top_y + card_h - by - 0.20,
                        card["bullets"], size_pt=12.5, space_after_pt=7
                    )

    def render_code_spotlight(self, slide, data: Dict[str, Any]) -> None:
        top_y = 1.66 if data.get("subtitle") else 1.42
        ide_w = 7.90
        ide_h = 5.12
        language = data.get("language", "python")

        # Dark IDE container + top window chrome
        self._add_box(slide, 0.65, top_y, ide_w, ide_h, C_IDE_BG, C_DARK_BORDER, rounded=True)
        self._add_box(slide, 0.65, top_y, ide_w, 0.42, C_IDE_HDR, rounded=False)
        fname = data.get("filename") or f"{language} snippet"
        self._add_text(
            slide, 0.85, top_y + 0.06, ide_w - 0.40, 0.30,
            f"● ● ●   {fname}", size_pt=10.5, color=C_CYAN_LIGHT, bold=True, font_name=FONT_MONO
        )

        code_lines = (data.get("code") or "").splitlines()[:20]
        font_sz = 11.5 if len(code_lines) <= 15 else 10.5
        tb = slide.shapes.add_textbox(Inches(0.80), Inches(top_y + 0.50), Inches(ide_w - 0.30), Inches(ide_h - 0.58))
        tf = tb.text_frame
        tf.word_wrap = False
        tf.margin_left = Inches(0.02)
        tf.margin_top = Inches(0.02)

        for idx, line in enumerate(code_lines):
            p = tf.paragraphs[0] if idx == 0 else tf.add_paragraph()
            p.space_after = Pt(1.5)
            r_num = p.add_run()
            r_num.text = f"{idx + 1:2d}  "
            r_num.font.name = FONT_MONO
            r_num.font.size = Pt(font_sz)
            r_num.font.color.rgb = C_TEXT_MUTED

            code_part, comment_part = split_unquoted_comment(line)
            if code_part:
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
                    if (tok.startswith('"') and tok.endswith('"')) or (tok.startswith("'") and tok.endswith("'")):
                        run.font.color.rgb = C_CODE_STR
                    elif language == "bash" and CLI_FLAG_RE.match(tok):
                        run.font.color.rgb = C_CYAN_LIGHT
                        run.font.bold = True
                    elif not after_dot and tok in PY_KEYWORDS:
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

        # Right Column: Spotlight Steps & Callouts
        rx = 8.76
        rw = 3.92
        steps = data.get("spotlightSteps", [])
        callouts = data.get("callouts", [])
        items = []
        for s in steps[:3]:
            l_start, l_end = s.get("lines", [1, 1])[0], s.get("lines", [1, 1])[-1]
            line_lbl = f"Lines {l_start}–{l_end}" if l_start != l_end else f"Line {l_start}"
            items.append({"badge": line_lbl, "title": s.get("label", "Walkthrough Step"), "body": s.get("caption", ""), "tone": "blue"})
        for c in callouts[: max(0, 3 - len(items))]:
            items.append({"badge": "PRODUCTION NOTE", "title": c.get("title", ""), "body": c.get("body", ""), "tone": "emerald"})

        if items:
            gap = 0.20
            ch = (ide_h - gap * (len(items) - 1)) / len(items)
            for i, it in enumerate(items):
                cy = top_y + i * (ch + gap)
                bg, bdr, accent = tone_colors(it["tone"])
                self._add_box(slide, rx, cy, rw, ch, bg, bdr, rounded=True)
                self._add_text(slide, rx + 0.18, cy + 0.12, rw - 0.36, 0.26, it["badge"].upper(), size_pt=10, color=accent, bold=True)
                self._add_text(slide, rx + 0.18, cy + 0.38, rw - 0.36, 0.36, it["title"], size_pt=13, color=C_TEXT_DARK, bold=True)
                self._add_text(slide, rx + 0.18, cy + 0.74, rw - 0.36, ch - 0.84, it["body"], size_pt=11.2, color=C_TEXT_BODY)

    def render_ask_the_class(self, slide, data: Dict[str, Any], reveal_answer: bool = False) -> None:
        top_y = 1.66 if data.get("subtitle") else 1.42
        question_txt = data.get("question", "")
        q_font = 14.5 if len(question_txt) > 160 else 16.5

        self._add_box(slide, 0.65, top_y, 12.03, 1.35, C_BLUE_SOFT, C_BLUE_BORDER, rounded=True, border_pt=1.5)
        self._add_text(
            slide, 0.90, top_y + 0.12, 5.5, 0.28,
            "SOCRATIC CLASSROOM DISCUSSION", size_pt=10, color=C_BLUE, bold=True
        )
        self._add_text(
            slide, 0.90, top_y + 0.42, 11.53, 0.84,
            question_txt, size_pt=q_font, color=C_TEXT_DARK, bold=True
        )

        options = data.get("options", [])[:4]
        correct_idx = int(data.get("correctIndex", 0))
        opt_y = top_y + 1.54
        letters = ["A", "B", "C", "D"]
        cw = (12.03 - 0.28) / 2
        ch = 1.22

        for idx, opt in enumerate(options):
            r, c = divmod(idx, 2)
            ox = 0.65 + c * (cw + 0.28)
            oy = opt_y + r * (ch + 0.20)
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
            self._add_box(slide, ox + 0.18, oy + 0.22, 0.44, 0.44, badge_bg, rounded=True)
            self._add_text(
                slide, ox + 0.18, oy + 0.22, 0.44, 0.44, badge_lbl,
                size_pt=13, color=C_WHITE, bold=True, align=PP_ALIGN.CENTER, anchor=MSO_ANCHOR.MIDDLE
            )
            self._add_text(
                slide, ox + 0.76, oy + 0.16, cw - 0.94, ch - 0.28,
                opt, size_pt=12.5, color=txt_col, bold=is_correct
            )

        by = opt_y + 2 * (ch + 0.20) + 0.04
        if reveal_answer:
            ans_label = data.get("answer") or f"Option {letters[correct_idx]}"
            expl = data.get("explanation", "")
            bar_text = f"ANSWER:  {ans_label} — {expl}" if expl else f"ANSWER:  {ans_label}"
            bar_pt = 11 if len(bar_text) > 110 else 12
            self._add_box(slide, 0.65, by, 12.03, 0.68, C_EMERALD_SOFT, C_EMERALD_BDR, rounded=True, border_pt=1.5)
            self._add_text(
                slide, 0.88, by + 0.04, 11.57, 0.60,
                bar_text, size_pt=bar_pt, color=C_EMERALD, bold=True, anchor=MSO_ANCHOR.MIDDLE
            )
        else:
            hint_txt = data.get(
                "discussionHint",
                "Poll the room before advancing to the next slide for the architectural debrief.",
            )
            bar_text = f"THINKING PROMPT:  {hint_txt}"
            bar_pt = 11 if len(bar_text) > 110 else 12
            self._add_box(slide, 0.65, by, 12.03, 0.62, C_AMBER_SOFT, C_AMBER_BDR, rounded=True)
            self._add_text(
                slide, 0.88, by + 0.04, 11.57, 0.54,
                bar_text, size_pt=bar_pt, color=C_AMBER, bold=True, anchor=MSO_ANCHOR.MIDDLE
            )

    def render_gotchas_comparison(self, slide, data: Dict[str, Any]) -> None:
        top_y = 1.66 if data.get("subtitle") else 1.42
        col_w = 5.84
        col_h = 5.12

        self._add_box(slide, 0.65, top_y, col_w, col_h, C_CRIMSON_SOFT, C_CRIMSON_BDR, rounded=True, border_pt=1.5)
        self._add_text(slide, 0.90, top_y + 0.20, col_w - 0.50, 0.40, "COMMON PITFALLS (AVOID)", size_pt=15, color=C_CRIMSON, bold=True)
        donts = [f"{d.get('title', '')}: {d.get('detail', '')}" for d in data.get("donts", [])]
        self._add_bullets(slide, 0.90, top_y + 0.72, col_w - 0.50, col_h - 0.90, donts, size_pt=13, color=C_TEXT_DARK, bullet_prefix="✕  ", space_after_pt=10)

        self._add_box(slide, 6.84, top_y, col_w, col_h, C_EMERALD_SOFT, C_EMERALD_BDR, rounded=True, border_pt=1.5)
        self._add_text(slide, 7.09, top_y + 0.20, col_w - 0.50, 0.40, "PRODUCTION BEST PRACTICES", size_pt=15, color=C_EMERALD, bold=True)
        dos = [f"{d.get('title', '')}: {d.get('detail', '')}" for d in data.get("dos", [])]
        self._add_bullets(slide, 7.09, top_y + 0.72, col_w - 0.50, col_h - 0.90, dos, size_pt=13, color=C_TEXT_DARK, bullet_prefix="✓  ", space_after_pt=10)

    def render_lab_briefing(self, slide, data: Dict[str, Any]) -> None:
        top_y = 1.66 if data.get("subtitle") else 1.42
        self._add_box(slide, 0.65, top_y, 12.03, 1.15, C_BLUE_SOFT, C_BLUE_BORDER, rounded=True, border_pt=1.5)
        est = data.get("estimatedMinutes", 25)
        wpath = data.get("workspacePath", "adk-training/")
        self._add_text(
            slide, 0.90, top_y + 0.12, 11.53, 0.28,
            f"HANDS-ON LAB MISSION  •  {est} MINUTES  •  WORKSPACE: {wpath}",
            size_pt=10.5, color=C_BLUE, bold=True
        )
        self._add_text(
            slide, 0.90, top_y + 0.42, 11.53, 0.64,
            data.get("goal", ""), size_pt=14.5, color=C_TEXT_DARK, bold=True
        )

        steps = data.get("steps", [])[:4]
        if steps:
            sy = top_y + 1.38
            n = len(steps)
            gap = 0.22
            sw = (12.03 - gap * (n - 1)) / n
            sh = 2.65
            for i, st in enumerate(steps):
                sx = 0.65 + i * (sw + gap)
                self._add_box(slide, sx, sy, sw, sh, C_WHITE, C_BORDER, rounded=True)
                self._add_box(slide, sx + 0.18, sy + 0.18, 0.92, 0.34, C_BLUE, rounded=True)
                self._add_text(
                    slide, sx + 0.18, sy + 0.18, 0.92, 0.34, f"STEP {i + 1}",
                    size_pt=10, color=C_WHITE, bold=True, align=PP_ALIGN.CENTER, anchor=MSO_ANCHOR.MIDDLE
                )
                self._add_text(slide, sx + 0.18, sy + 0.62, sw - 0.36, 0.52, st.get("title", ""), size_pt=13.5, color=C_TEXT_DARK, bold=True)
                self._add_text(slide, sx + 0.18, sy + 1.18, sw - 0.36, 1.35, st.get("detail", ""), size_pt=12, color=C_TEXT_BODY)

        if data.get("verificationCommand"):
            vy = top_y + 4.25
            self._add_box(slide, 0.65, vy, 12.03, 0.72, C_IDE_BG, C_DARK_BORDER, rounded=True)
            self._add_text(
                slide, 0.90, vy + 0.12, 11.53, 0.48,
                f"$  {data['verificationCommand']}",
                size_pt=12.5, color=C_CODE_STR, bold=True, font_name=FONT_MONO, anchor=MSO_ANCHOR.MIDDLE
            )

    def render_debrief(self, slide, data: Dict[str, Any]) -> None:
        top_y = 1.66 if data.get("subtitle") else 1.42
        takeaways = data.get("takeaways", [])[:4]
        n = max(1, len(takeaways))
        gap = 0.24
        cw = (12.03 - gap * (n - 1)) / n
        ch = 3.85

        for i, tk in enumerate(takeaways):
            cx = 0.65 + i * (cw + gap)
            self._add_box(slide, cx, top_y, cw, ch, C_WHITE, C_BLUE_BORDER, rounded=True, border_pt=1.25)
            self._add_box(slide, cx + 0.20, top_y + 0.20, 0.48, 0.44, C_BLUE, rounded=True)
            self._add_text(
                slide, cx + 0.20, top_y + 0.20, 0.48, 0.44, f"0{i + 1}",
                size_pt=12.5, color=C_WHITE, bold=True, align=PP_ALIGN.CENTER, anchor=MSO_ANCHOR.MIDDLE
            )
            self._add_text(slide, cx + 0.20, top_y + 0.78, cw - 0.40, 0.62, tk.get("title", ""), size_pt=15, color=C_TEXT_DARK, bold=True)
            self._add_text(slide, cx + 0.20, top_y + 1.46, cw - 0.40, ch - 1.64, tk.get("body", ""), size_pt=12.5, color=C_TEXT_BODY)

        if data.get("nextModuleTeaser"):
            ny = top_y + ch + 0.28
            self._add_box(slide, 0.65, ny, 12.03, 0.80, C_DARK_HERO, C_INDIGO, rounded=True)
            self._add_text(
                slide, 0.92, ny + 0.14, 11.50, 0.52,
                f"UP NEXT  →  {data['nextModuleTeaser']}",
                size_pt=13.5, color=C_CYAN_LIGHT, bold=True, anchor=MSO_ANCHOR.MIDDLE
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

                # Emit companion click-to-reveal Answer & Debrief slide for PPTX / Google Slides parity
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


def compile_all(target_module: str = None, purge_stale: bool = False) -> None:
    deck_key = resolve_deck_key()
    SPECS_DIR.mkdir(parents=True, exist_ok=True)
    DECKS_OUT_DIR.mkdir(parents=True, exist_ok=True)

    if LEGACY_REGISTRY_PATH.exists():
        LEGACY_REGISTRY_PATH.unlink()

    spec_files = sorted(SPECS_DIR.glob("*.json"))
    if not spec_files:
        if target_module:
            print(f"ERROR: Module '{target_module}' not found (no specs in slides/specs/).", file=sys.stderr)
            sys.exit(1)
        print("No slide specs found in slides/specs/. Writing empty manifest.")
        MANIFEST_OUT_PATH.parent.mkdir(parents=True, exist_ok=True)
        MANIFEST_OUT_PATH.write_text("export const SLIDES_MANIFEST = {};\n", encoding="utf-8")
        return

    specs_by_slug: Dict[str, Dict[str, Any]] = {}
    for sf in spec_files:
        spec = json.loads(sf.read_text(encoding="utf-8"))
        specs_by_slug[spec["moduleSlug"]] = spec

    if target_module is not None and target_module not in specs_by_slug:
        print(
            f"ERROR: Unknown --module '{target_module}'. Available specs: {', '.join(sorted(specs_by_slug))}",
            file=sys.stderr,
        )
        sys.exit(1)

    expected_prefix = f"adk-{deck_key}-"
    if purge_stale:
        valid_Managed = {
            f"{expected_prefix}{slug}.{ext}"
            for slug in specs_by_slug
            for ext in ("json", "pptx")
        }
        for existing in list(DECKS_OUT_DIR.glob("adk-*.*")):
            if existing.suffix in (".pptx", ".json") and existing.name not in valid_Managed:
                existing.unlink()
                print(f"  🧹 Purged stale asset {existing.relative_to(REPO_ROOT)}")

    manifest: Dict[str, Any] = {}
    built_count = 0

    for slug, spec in specs_by_slug.items():
        json_out = DECKS_OUT_DIR / f"{expected_prefix}{slug}.json"
        pptx_out = DECKS_OUT_DIR / f"{expected_prefix}{slug}.pptx"

        if target_module is None or target_module == slug:
            json_out.write_text(
                json.dumps(spec, indent=2, ensure_ascii=False) + "\n", encoding="utf-8"
            )
            compiler = ClassroomDeckCompiler(spec)
            compiler.build(pptx_out)
            built_count += 1
            print(
                f"  ✓ Compiled {pptx_out.relative_to(REPO_ROOT)} "
                f"({compiler.total_pptx_slides} PPTX slides) + {json_out.name}"
            )

        manifest[slug] = {
            "moduleSlug": slug,
            "moduleNumber": spec.get("moduleNumber", ""),
            "partNumber": spec.get("partNumber", 0),
            "partTitle": spec.get("partTitle", ""),
            "title": spec.get("title", ""),
            "durationMinutes": spec.get("durationMinutes", 45),
            "slideCount": len(spec.get("slides", [])),
        }

    js_content = (
        "// AUTO-GENERATED BY scripts/build_slides.py — DO NOT EDIT MANUALLY\n"
        f"export const SLIDES_MANIFEST = {json.dumps(manifest, indent=2, ensure_ascii=False)};\n"
    )
    MANIFEST_OUT_PATH.parent.mkdir(parents=True, exist_ok=True)
    MANIFEST_OUT_PATH.write_text(js_content, encoding="utf-8")
    print(
        f"✓ Updated {MANIFEST_OUT_PATH.relative_to(REPO_ROOT)} "
        f"({len(manifest)} module(s) indexed, {built_count} deck bundle(s) built)"
    )


def main() -> None:
    parser = argparse.ArgumentParser(description="Compile ADK Classroom Slides (Manifest + JSON + PPTX).")
    parser.add_argument("--all", action="store_true", help="Compile all specs in slides/specs/ and purge stale assets")
    parser.add_argument("--module", help="Compile a single moduleSlug while refreshing manifest")
    args = parser.parse_args()

    if not args.all and not args.module:
        parser.error("Specify --all or --module <moduleSlug>")

    compile_all(target_module=args.module, purge_stale=bool(args.all))


if __name__ == "__main__":
    main()
