#!/usr/bin/env python3
"""
Dual-Engine Classroom Slide Compiler v2 (Visual Keynote & Nano Banana Edition).
Compiles slides/specs/<moduleSlug>.json + slides/assets/<moduleSlug>/* into:
  1. doc/src/data/slidesManifest.js (lightweight public-safe metadata ONLY)
  2. doc/static/decks/img/adk-<deckKey>-<moduleSlug>-<stem>.jpg (retina-optimized Web visuals)
  3. doc/static/decks/adk-<deckKey>-<moduleSlug>.json (dynamic Web Presenter payload)
  4. doc/static/decks/adk-<deckKey>-<moduleSlug>.pptx (native 16:9 OpenXML PowerPoint / Google Slides
     with aspect-fitted embedded Nano Banana illustrations and Speaker Notes)
"""

import argparse
import io
import json
import os
import re
import sys
from pathlib import Path
from typing import Any, Dict, List, Optional, Tuple

from PIL import Image, ImageOps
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
ASSETS_DIR = REPO_ROOT / "slides" / "assets"
MANIFEST_OUT_PATH = REPO_ROOT / "doc" / "src" / "data" / "slidesManifest.js"
LEGACY_REGISTRY_PATH = REPO_ROOT / "doc" / "src" / "data" / "slidesRegistry.js"
DECKS_OUT_DIR = REPO_ROOT / "doc" / "static" / "decks"
DECKS_IMG_OUT_DIR = DECKS_OUT_DIR / "img"
DEFAULT_DEV_PIN = "adk-trainer-2026"

# 16:9 Widescreen (13.333 x 7.5 inches — exact 16:9 ratio)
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
    def __init__(self, spec: Dict[str, Any], assets_folder: Path):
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
        candidate = self.assets_folder / img_name
        return candidate if candidate.exists() else None

    def _add_fitted_picture(
        self,
        slide,
        img_path: Path,
        left: float,
        top: float,
        width: float,
        height: float,
        border_color: RGBColor = C_BORDER,
        caption: str = "",
        dark_frame: bool = False,
    ) -> None:
        frame_bg = C_DARK_CARD if dark_frame else C_WHITE
        self._add_box(slide, left, top, width, height, frame_bg, border_color, rounded=True, border_pt=1.5)
        pad = 0.08
        cap_h = 0.46 if caption else 0.0
        pic_w = max(0.5, width - pad * 2)
        pic_h = max(0.5, height - pad * 2 - cap_h)

        target_px_w = max(320, int(round(pic_w * 165)))
        target_px_h = max(200, int(round(pic_h * 165)))

        with Image.open(img_path) as im:
            rgb = im.convert("RGB")
            edge_bg = rgb.getpixel((4, 4))
            padded = ImageOps.pad(
                rgb,
                (target_px_w, target_px_h),
                method=Image.Resampling.LANCZOS,
                color=edge_bg,
            )
            bio = io.BytesIO()
            padded.save(bio, format="JPEG", quality=90, optimize=True)
            bio.seek(0)

        slide.shapes.add_picture(
            bio,
            Inches(left + pad),
            Inches(top + pad),
            width=Inches(pic_w),
            height=Inches(pic_h),
        )

        if caption:
            cap_pt = 9.5 if len(caption) > 46 else 10.5
            self._add_text(
                slide,
                left + 0.14,
                top + height - cap_h - 0.02,
                width - 0.28,
                cap_h,
                caption,
                size_pt=cap_pt,
                color=C_CYAN_LIGHT if dark_frame else C_BLUE,
                bold=True,
                align=PP_ALIGN.CENTER,
                anchor=MSO_ANCHOR.MIDDLE,
            )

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
        size_pt: float = 14.5,
        color: RGBColor = C_TEXT_BODY,
        bullet_prefix: str = "•  ",
        space_after_pt: float = 8,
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
        self._add_box(slide, 0, 0, SLIDE_W, 0.08, C_BLUE, rounded=False)

        mod_num = self.spec.get("moduleNumber", "")
        part_num = self.spec.get("partNumber", "")
        part_title = self.spec.get("partTitle", "")
        tag_text = f"PART {part_num}: {part_title.upper()}  •  MODULE {mod_num}"
        self._add_text(
            slide, 0.65, 0.24, 8.5, 0.3, tag_text, size_pt=10.5, color=C_BLUE, bold=True
        )

        pill_text = (
            slide_data.get("subtitlePill")
            or slide_data.get("archetype", "").replace("_", " ").upper()
        )
        self._add_box(slide, 9.45, 0.20, 3.23, 0.34, C_BLUE_SOFT, C_BLUE_BORDER, rounded=True)
        self._add_text(
            slide, 9.50, 0.21, 3.13, 0.32, pill_text, size_pt=10, color=C_BLUE,
            bold=True, align=PP_ALIGN.CENTER, anchor=MSO_ANCHOR.MIDDLE
        )

        title_txt = slide_data.get("title", "")
        title_pt = 21.5 if len(title_txt) > 62 else 24
        self._add_text(
            slide, 0.65, 0.60, 12.03, 0.52, title_txt,
            size_pt=title_pt, color=C_TEXT_DARK, bold=True
        )

        lead = slide_data.get("subtitle", "")
        if lead:
            self._add_text(
                slide, 0.65, 1.16, 12.03, 0.36, lead, size_pt=13.5, color=C_TEXT_MUTED
            )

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
        self._add_box(slide, 0.72, 0.58, 3.6, 0.42, C_DARK_CARD, C_INDIGO, rounded=True)
        self._add_text(
            slide, 0.77, 0.59, 3.5, 0.40, kicker.upper(),
            size_pt=11, color=C_CYAN_LIGHT, bold=True, align=PP_ALIGN.CENTER, anchor=MSO_ANCHOR.MIDDLE
        )

        dur = self.spec.get("durationMinutes", 45)
        model_tag = data.get("modelBadge", "gemini-3.8-flash")
        self._add_box(slide, 9.28, 0.58, 3.33, 0.42, C_DARK_CARD, C_DARK_BORDER, rounded=True)
        self._add_text(
            slide, 9.33, 0.59, 3.23, 0.40, f"{dur} MIN  •  {model_tag}",
            size_pt=10.5, color=C_WHITE, bold=True, align=PP_ALIGN.CENTER, anchor=MSO_ANCHOR.MIDDLE
        )

        img_path = self._resolve_image_path(data)
        objs = data.get("objectives", [])[:3]

        if img_path:
            # Split Hero Layout: Left typography + 3 crisp Objective Pills | Right Nano Banana Hero
            self._add_text(
                slide, 0.72, 1.30, 6.55, 1.55, data.get("title", self.spec.get("title", "")),
                size_pt=33, color=C_WHITE, bold=True
            )
            self._add_text(
                slide, 0.72, 2.92, 6.45, 0.80, data.get("subtitle", ""),
                size_pt=15.5, color=RGBColor(186, 212, 252)
            )
            if objs:
                self._add_text(
                    slide, 0.72, 3.82, 5.5, 0.30, "SESSION GOALS",
                    size_pt=10.5, color=C_CYAN_LIGHT, bold=True
                )
                for i, obj in enumerate(objs):
                    py = 4.18 + i * 0.82
                    self._add_box(slide, 0.72, py, 6.48, 0.70, C_DARK_CARD, C_DARK_BORDER, rounded=True)
                    self._add_box(slide, 0.88, py + 0.14, 0.44, 0.42, C_BLUE, rounded=True)
                    self._add_text(
                        slide, 0.88, py + 0.14, 0.44, 0.42, f"0{i + 1}",
                        size_pt=11.5, color=C_WHITE, bold=True, align=PP_ALIGN.CENTER, anchor=MSO_ANCHOR.MIDDLE
                    )
                    self._add_text(
                        slide, 1.46, py + 0.10, 5.58, 0.50, obj,
                        size_pt=13, color=C_CODE_TXT, bold=True, anchor=MSO_ANCHOR.MIDDLE
                    )

            self._add_fitted_picture(
                slide, img_path, 7.52, 1.32, 5.09, 5.25, border_color=C_INDIGO, dark_frame=True
            )
        else:
            self._add_text(
                slide, 0.75, 1.45, 11.8, 1.55, data.get("title", self.spec.get("title", "")),
                size_pt=38, color=C_WHITE, bold=True
            )
            self._add_text(
                slide, 0.75, 3.05, 11.2, 0.85, data.get("subtitle", ""),
                size_pt=17, color=RGBColor(186, 212, 252)
            )

        self._add_text(
            slide, 0.72, 6.95, 9.6, 0.32,
            "Google ADK 2.0 Master Curriculum  •  Instructor Classroom Deck",
            size_pt=10.5, color=C_CODE_CMT
        )
        self._add_text(
            slide, 10.58, 6.95, 2.0, 0.32,
            f"{index_1based} / {self.total_pptx_slides}",
            size_pt=10.5, color=C_CYAN_LIGHT, bold=True, align=PP_ALIGN.RIGHT
        )

    def render_visual_story(self, slide, data: Dict[str, Any]) -> None:
        top_y = 1.62 if data.get("subtitle") else 1.40
        h = 5.18
        img_path = self._resolve_image_path(data)

        if img_path:
            self._add_fitted_picture(
                slide,
                img_path,
                0.65,
                top_y,
                5.95,
                h,
                border_color=C_BORDER,
                caption=data.get("imageCaption", ""),
            )

        points = data.get("points", [])[:3]
        if points:
            rx = 6.88
            rw = 5.80
            gap = 0.22
            ch = (h - gap * (len(points) - 1)) / len(points)
            default_tones = ["blue", "emerald", "neutral"]
            for idx, pt in enumerate(points):
                cy = top_y + idx * (ch + gap)
                tone = pt.get("tone") or default_tones[idx % 3]
                bg, bdr, accent = tone_colors(tone)
                self._add_box(slide, rx, cy, rw, ch, bg, bdr, rounded=True, border_pt=1.5)
                if pt.get("badge"):
                    bw = min(rw - 0.44, 2.2)
                    self._add_box(slide, rx + 0.22, cy + 0.14, bw, 0.30, accent, rounded=True)
                    self._add_text(
                        slide, rx + 0.22, cy + 0.14, bw, 0.30,
                        pt["badge"].upper(), size_pt=10, color=C_WHITE, bold=True,
                        align=PP_ALIGN.CENTER, anchor=MSO_ANCHOR.MIDDLE
                    )
                ty = cy + (0.50 if pt.get("badge") else 0.20)
                self._add_text(
                    slide, rx + 0.22, ty, rw - 0.44, 0.36,
                    pt.get("title", ""), size_pt=15.5, color=C_TEXT_DARK, bold=True
                )
                self._add_text(
                    slide, rx + 0.22, ty + 0.38, rw - 0.44, ch - (ty - cy) - 0.46,
                    pt.get("text", ""), size_pt=13, color=C_TEXT_BODY
                )

    def render_problem_hook(self, slide, data: Dict[str, Any]) -> None:
        before = data.get("before", {})
        after = data.get("after", {})
        top_y = 1.66 if data.get("subtitle") else 1.42
        card_h = 4.42 if data.get("takeawayBanner") else 5.15

        self._add_box(slide, 0.65, top_y, 5.82, card_h, C_CRIMSON_SOFT, C_CRIMSON_BDR, rounded=True, border_pt=1.5)
        self._add_text(
            slide, 0.95, top_y + 0.28, 5.22, 0.44,
            before.get("title", "Before ADK"),
            size_pt=18, color=C_CRIMSON, bold=True
        )
        self._add_bullets(
            slide, 0.95, top_y + 0.92, 5.22, card_h - 1.10,
            before.get("points", []), size_pt=15.5, color=C_TEXT_DARK, bullet_prefix="✕  ", space_after_pt=14
        )

        self._add_box(slide, 6.86, top_y, 5.82, card_h, C_EMERALD_SOFT, C_EMERALD_BDR, rounded=True, border_pt=1.5)
        self._add_text(
            slide, 7.16, top_y + 0.28, 5.22, 0.44,
            after.get("title", "With Google ADK 2.0"),
            size_pt=18, color=C_EMERALD, bold=True
        )
        self._add_bullets(
            slide, 7.16, top_y + 0.92, 5.22, card_h - 1.10,
            after.get("points", []), size_pt=15.5, color=C_TEXT_DARK, bullet_prefix="✓  ", space_after_pt=14
        )

        if data.get("takeawayBanner"):
            by = top_y + card_h + 0.20
            self._add_box(slide, 0.65, by, 12.03, 0.62, C_BLUE_SOFT, C_BLUE_BORDER, rounded=True)
            self._add_text(
                slide, 0.90, by + 0.06, 11.53, 0.50,
                f"KEY INSIGHT:  {data['takeawayBanner']}",
                size_pt=13.5, color=C_BLUE, bold=True, anchor=MSO_ANCHOR.MIDDLE
            )

    def render_architecture_flow(self, slide, data: Dict[str, Any]) -> None:
        nodes = data.get("nodes", [])
        top_y = 1.70 if data.get("subtitle") else 1.46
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
            self._add_box(slide, nx + 0.14, top_y + 0.20, badge_w, 0.34, accent, rounded=True)
            self._add_text(
                slide, nx + 0.14, top_y + 0.20, badge_w, 0.34,
                badge.upper(), size_pt=10, color=C_WHITE, bold=True, align=PP_ALIGN.CENTER, anchor=MSO_ANCHOR.MIDDLE
            )
            self._add_text(
                slide, nx + 0.14, top_y + 0.68, box_w - 0.28, 0.58,
                node.get("title", ""), size_pt=15 if n <= 4 else 13, color=C_TEXT_DARK, bold=True
            )
            self._add_text(
                slide, nx + 0.14, top_y + 1.32, box_w - 0.28, 1.15,
                node.get("subtitle", ""), size_pt=12.5 if n <= 4 else 11, color=C_TEXT_BODY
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
            hy = top_y + box_h + 0.30
            hc_count = len(highlights[:3])
            hc_gap = 0.25
            hc_w = (12.03 - hc_gap * (hc_count - 1)) / hc_count
            for j, hl in enumerate(highlights[:3]):
                hx = 0.65 + j * (hc_w + hc_gap)
                self._add_box(slide, hx, hy, hc_w, 1.95, C_WHITE, C_BORDER, rounded=True)
                self._add_text(
                    slide, hx + 0.22, hy + 0.24, hc_w - 0.44, 0.40,
                    hl.get("title", ""), size_pt=14.5, color=C_BLUE, bold=True
                )
                self._add_text(
                    slide, hx + 0.22, hy + 0.72, hc_w - 0.44, 1.05,
                    hl.get("body", ""), size_pt=13, color=C_TEXT_BODY
                )

    def render_bento_pillars(self, slide, data: Dict[str, Any]) -> None:
        cards = data.get("cards", [])[:4]
        n = max(1, len(cards))
        top_y = 1.64 if data.get("subtitle") else 1.42
        total_h = 5.12
        img_path = self._resolve_image_path(data)
        img_layout = data.get("imageLayout", "left")

        if img_path and img_layout == "top_banner":
            banner_h = 2.15
            self._add_fitted_picture(slide, img_path, 0.65, top_y, 12.03, banner_h, border_color=C_BORDER)
            cards_y = top_y + banner_h + 0.22
            cards_h = total_h - banner_h - 0.22
            gap = 0.26
            cw = (12.03 - gap * (n - 1)) / n
            for idx, card in enumerate(cards):
                cx = 0.65 + idx * (cw + gap)
                bg, bdr, accent = tone_colors(card.get("tone", "neutral"))
                self._add_box(slide, cx, cards_y, cw, cards_h, bg, bdr, rounded=True, border_pt=1.5)
                if card.get("badge"):
                    bw = min(cw - 0.40, 2.35)
                    self._add_box(slide, cx + 0.20, cards_y + 0.16, bw, 0.32, accent, rounded=True)
                    self._add_text(
                        slide, cx + 0.20, cards_y + 0.16, bw, 0.32,
                        card["badge"].upper(), size_pt=10, color=C_WHITE, bold=True,
                        align=PP_ALIGN.CENTER, anchor=MSO_ANCHOR.MIDDLE
                    )
                title_txt = card.get("title", "")
                title_sz = 13.5 if any(len(w) > 20 for w in title_txt.split()) else 16
                ty = cards_y + (0.56 if card.get("badge") else 0.20)
                self._add_text(slide, cx + 0.20, ty, cw - 0.40, 0.42, title_txt, size_pt=title_sz, color=C_TEXT_DARK, bold=True)
                by = ty + 0.44
                if card.get("description"):
                    self._add_text(slide, cx + 0.20, by, cw - 0.40, 0.56, card["description"], size_pt=12, color=C_TEXT_BODY)
                    by += 0.56
                if card.get("bullets"):
                    self._add_bullets(slide, cx + 0.20, by, cw - 0.40, cards_y + cards_h - by - 0.12, card["bullets"], size_pt=12, space_after_pt=4)
            return

        if img_path:
            self._add_fitted_picture(
                slide, img_path, 0.65, top_y, 5.05, total_h,
                border_color=C_BORDER, caption=data.get("imageCaption", "")
            )
            rx = 5.95
            rw = 6.73
            gap = 0.18
            ch = (total_h - gap * (n - 1)) / n
            for idx, card in enumerate(cards):
                cy = top_y + idx * (ch + gap)
                bg, bdr, accent = tone_colors(card.get("tone", "neutral"))
                self._add_box(slide, rx, cy, rw, ch, bg, bdr, rounded=True, border_pt=1.5)
                if card.get("badge"):
                    bw = min(rw - 0.40, 2.2)
                    self._add_box(slide, rx + 0.20, cy + 0.14, bw, 0.30, accent, rounded=True)
                    self._add_text(
                        slide, rx + 0.20, cy + 0.14, bw, 0.30,
                        card["badge"].upper(), size_pt=10, color=C_WHITE, bold=True,
                        align=PP_ALIGN.CENTER, anchor=MSO_ANCHOR.MIDDLE
                    )
                title_txt = card.get("title", "")
                title_sz = 13.5 if any(len(w) > 22 for w in title_txt.split()) else 15.5
                ty = cy + (0.50 if card.get("badge") else 0.18)
                self._add_text(slide, rx + 0.20, ty, rw - 0.40, 0.38, title_txt, size_pt=title_sz, color=C_TEXT_DARK, bold=True)
                by = ty + 0.40
                if card.get("description"):
                    desc_h = 0.48 if card.get("bullets") else ch - (by - cy) - 0.12
                    self._add_text(slide, rx + 0.20, by, rw - 0.40, desc_h, card["description"], size_pt=12.5, color=C_TEXT_BODY)
                    by += desc_h
                if card.get("bullets"):
                    self._add_bullets(slide, rx + 0.20, by, rw - 0.40, ch - (by - cy) - 0.10, card["bullets"], size_pt=12, space_after_pt=3)
            return

        if n == 4:
            cw = (12.03 - 0.30) / 2
            ch = (total_h - 0.26) / 2
            for idx, card in enumerate(cards):
                r, c = divmod(idx, 2)
                cx = 0.65 + c * (cw + 0.30)
                cy = top_y + r * (ch + 0.26)
                bg, bdr, accent = tone_colors(card.get("tone", "neutral"))
                self._add_box(slide, cx, cy, cw, ch, bg, bdr, rounded=True, border_pt=1.25)
                if card.get("badge"):
                    self._add_text(slide, cx + 0.24, cy + 0.16, cw - 0.48, 0.28, card["badge"].upper(), size_pt=10, color=accent, bold=True)
                title_txt = card.get("title", "")
                title_sz = 13.5 if any(len(w) > 20 for w in title_txt.split()) else 16
                title_y = cy + (0.46 if card.get("badge") else 0.22)
                self._add_text(slide, cx + 0.24, title_y, cw - 0.48, 0.42, title_txt, size_pt=title_sz, color=C_TEXT_DARK, bold=True)
                body_y = title_y + 0.46
                if card.get("description"):
                    self._add_text(slide, cx + 0.24, body_y, cw - 0.48, 0.60, card["description"], size_pt=12.5, color=C_TEXT_BODY)
                    body_y += 0.60
                if card.get("bullets"):
                    self._add_bullets(slide, cx + 0.24, body_y, cw - 0.48, cy + ch - body_y - 0.12, card["bullets"], size_pt=12.5, space_after_pt=4)
        else:
            gap = 0.28
            cw = (12.03 - gap * (n - 1)) / n
            for idx, card in enumerate(cards):
                cx = 0.65 + idx * (cw + gap)
                bg, bdr, accent = tone_colors(card.get("tone", "neutral"))
                self._add_box(slide, cx, top_y, cw, total_h, bg, bdr, rounded=True, border_pt=1.25)
                if card.get("badge"):
                    self._add_box(slide, cx + 0.24, top_y + 0.24, min(cw - 0.48, 2.35), 0.34, accent, rounded=True)
                    self._add_text(
                        slide, cx + 0.24, top_y + 0.24, min(cw - 0.48, 2.35), 0.34,
                        card["badge"].upper(), size_pt=10, color=C_WHITE, bold=True, align=PP_ALIGN.CENTER, anchor=MSO_ANCHOR.MIDDLE
                    )
                title_txt = card.get("title", "")
                title_sz = 13.5 if any(len(w) > 20 for w in title_txt.split()) else 17
                ty = top_y + (0.74 if card.get("badge") else 0.30)
                self._add_text(slide, cx + 0.24, ty, cw - 0.48, 0.56, title_txt, size_pt=title_sz, color=C_TEXT_DARK, bold=True)
                by = ty + 0.64
                if card.get("description"):
                    self._add_text(slide, cx + 0.24, by, cw - 0.48, 0.90, card["description"], size_pt=13, color=C_TEXT_BODY)
                    by += 0.92
                if card.get("bullets"):
                    self._add_bullets(slide, cx + 0.24, by, cw - 0.48, top_y + total_h - by - 0.20, card["bullets"], size_pt=13, space_after_pt=8)

    def render_code_spotlight(self, slide, data: Dict[str, Any]) -> None:
        top_y = 1.66 if data.get("subtitle") else 1.42
        ide_w = 7.90
        ide_h = 5.12
        language = data.get("language", "python")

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
            items.append({"badge": "KEY RULE", "title": c.get("title", ""), "body": c.get("body", ""), "tone": "emerald"})

        if items:
            gap = 0.20
            ch = (ide_h - gap * (len(items) - 1)) / len(items)
            for i, it in enumerate(items):
                cy = top_y + i * (ch + gap)
                bg, bdr, accent = tone_colors(it["tone"])
                self._add_box(slide, rx, cy, rw, ch, bg, bdr, rounded=True)
                self._add_text(slide, rx + 0.18, cy + 0.16, rw - 0.36, 0.26, it["badge"].upper(), size_pt=10, color=accent, bold=True)
                self._add_text(slide, rx + 0.18, cy + 0.44, rw - 0.36, 0.38, it["title"], size_pt=13.5, color=C_TEXT_DARK, bold=True)
                self._add_text(slide, rx + 0.18, cy + 0.84, rw - 0.36, ch - 0.96, it["body"], size_pt=12, color=C_TEXT_BODY)

    def render_ask_the_class(self, slide, data: Dict[str, Any], reveal_answer: bool = False) -> None:
        top_y = 1.66 if data.get("subtitle") else 1.42
        question_txt = data.get("question", "")
        q_font = 15 if len(question_txt) > 140 else 17

        self._add_box(slide, 0.65, top_y, 12.03, 1.32, C_BLUE_SOFT, C_BLUE_BORDER, rounded=True, border_pt=1.5)
        self._add_text(
            slide, 0.90, top_y + 0.12, 5.5, 0.28,
            "SOCRATIC CLASSROOM DISCUSSION", size_pt=10, color=C_BLUE, bold=True
        )
        self._add_text(
            slide, 0.90, top_y + 0.42, 11.53, 0.80,
            question_txt, size_pt=q_font, color=C_TEXT_DARK, bold=True
        )

        options = data.get("options", [])[:4]
        correct_idx = int(data.get("correctIndex", 0))
        opt_y = top_y + 1.52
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
            self._add_box(slide, ox + 0.18, oy + 0.36, 0.46, 0.46, badge_bg, rounded=True)
            self._add_text(
                slide, ox + 0.18, oy + 0.36, 0.46, 0.46, badge_lbl,
                size_pt=13.5, color=C_WHITE, bold=True, align=PP_ALIGN.CENTER, anchor=MSO_ANCHOR.MIDDLE
            )
            self._add_text(
                slide, ox + 0.78, oy + 0.18, cw - 0.96, ch - 0.36,
                opt, size_pt=13.5, color=txt_col, bold=is_correct, anchor=MSO_ANCHOR.MIDDLE
            )

        by = opt_y + 2 * (ch + 0.20) + 0.04
        if reveal_answer:
            ans_label = data.get("answer") or f"Option {letters[correct_idx]}"
            expl = data.get("explanation", "")
            bar_text = f"ANSWER:  {ans_label} — {expl}" if expl else f"ANSWER:  {ans_label}"
            bar_pt = 11.5 if len(bar_text) > 105 else 12.5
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
            bar_text = f"PROMPT:  {hint_txt}"
            self._add_box(slide, 0.65, by, 12.03, 0.62, C_AMBER_SOFT, C_AMBER_BDR, rounded=True)
            self._add_text(
                slide, 0.88, by + 0.04, 11.57, 0.54,
                bar_text, size_pt=12, color=C_AMBER, bold=True, anchor=MSO_ANCHOR.MIDDLE
            )

    def render_gotchas_comparison(self, slide, data: Dict[str, Any]) -> None:
        top_y = 1.66 if data.get("subtitle") else 1.42
        col_w = 5.84
        col_h = 5.12

        self._add_box(slide, 0.65, top_y, col_w, col_h, C_CRIMSON_SOFT, C_CRIMSON_BDR, rounded=True, border_pt=1.5)
        self._add_text(slide, 0.92, top_y + 0.26, col_w - 0.54, 0.42, "PITFALLS TO AVOID", size_pt=16.5, color=C_CRIMSON, bold=True)
        donts = [f"{d.get('title', '')}: {d.get('detail', '')}" for d in data.get("donts", [])]
        self._add_bullets(slide, 0.92, top_y + 0.88, col_w - 0.54, col_h - 1.05, donts, size_pt=14.5, color=C_TEXT_DARK, bullet_prefix="✕  ", space_after_pt=14)

        self._add_box(slide, 6.84, top_y, col_w, col_h, C_EMERALD_SOFT, C_EMERALD_BDR, rounded=True, border_pt=1.5)
        self._add_text(slide, 7.11, top_y + 0.26, col_w - 0.54, 0.42, "PRODUCTION GUARDRAILS", size_pt=16.5, color=C_EMERALD, bold=True)
        dos = [f"{d.get('title', '')}: {d.get('detail', '')}" for d in data.get("dos", [])]
        self._add_bullets(slide, 7.11, top_y + 0.88, col_w - 0.54, col_h - 1.05, dos, size_pt=14.5, color=C_TEXT_DARK, bullet_prefix="✓  ", space_after_pt=14)

    def render_lab_briefing(self, slide, data: Dict[str, Any]) -> None:
        top_y = 1.64 if data.get("subtitle") else 1.42
        total_h = 5.14
        img_path = self._resolve_image_path(data)
        est = data.get("estimatedMinutes", 30)
        wpath = data.get("workspacePath", "adk-training/")
        steps = data.get("steps", [])[:4]

        if img_path:
            lw = 7.15
            self._add_box(slide, 0.65, top_y, lw, 1.04, C_BLUE_SOFT, C_BLUE_BORDER, rounded=True, border_pt=1.5)
            self._add_text(
                slide, 0.86, top_y + 0.10, lw - 0.42, 0.26,
                f"HANDS-ON LAB  •  {est} MIN  •  {wpath}",
                size_pt=10.5, color=C_BLUE, bold=True
            )
            self._add_text(
                slide, 0.86, top_y + 0.38, lw - 0.42, 0.58,
                data.get("goal", ""), size_pt=13.5, color=C_TEXT_DARK, bold=True
            )

            grid_y = top_y + 1.18
            grid_h = 3.08
            cw = (lw - 0.20) / 2
            ch = (grid_h - 0.18) / 2
            for idx, st in enumerate(steps):
                r, c = divmod(idx, 2)
                sx = 0.65 + c * (cw + 0.20)
                sy = grid_y + r * (ch + 0.18)
                self._add_box(slide, sx, sy, cw, ch, C_WHITE, C_BORDER, rounded=True)
                self._add_box(slide, sx + 0.16, sy + 0.14, 0.88, 0.30, C_BLUE, rounded=True)
                self._add_text(
                    slide, sx + 0.16, sy + 0.14, 0.88, 0.30, f"STEP {idx + 1}",
                    size_pt=10, color=C_WHITE, bold=True, align=PP_ALIGN.CENTER, anchor=MSO_ANCHOR.MIDDLE
                )
                self._add_text(slide, sx + 0.16, sy + 0.50, cw - 0.32, 0.36, st.get("title", ""), size_pt=13, color=C_TEXT_DARK, bold=True)
                self._add_text(slide, sx + 0.16, sy + 0.86, cw - 0.32, ch - 0.94, st.get("detail", ""), size_pt=11.5, color=C_TEXT_BODY)

            if data.get("verificationCommand"):
                vy = top_y + total_h - 0.70
                self._add_box(slide, 0.65, vy, lw, 0.70, C_IDE_BG, C_DARK_BORDER, rounded=True)
                self._add_text(
                    slide, 0.86, vy + 0.10, lw - 0.42, 0.50,
                    f"$  {data['verificationCommand']}",
                    size_pt=11.5, color=C_CODE_STR, bold=True, font_name=FONT_MONO, anchor=MSO_ANCHOR.MIDDLE
                )

            self._add_fitted_picture(
                slide,
                img_path,
                8.04,
                top_y,
                4.64,
                total_h,
                border_color=C_BORDER,
                caption=data.get("imageCaption", ""),
            )
            return

        self._add_box(slide, 0.65, top_y, 12.03, 1.15, C_BLUE_SOFT, C_BLUE_BORDER, rounded=True, border_pt=1.5)
        self._add_text(
            slide, 0.90, top_y + 0.12, 11.53, 0.28,
            f"HANDS-ON LAB MISSION  •  {est} MINUTES  •  WORKSPACE: {wpath}",
            size_pt=10.5, color=C_BLUE, bold=True
        )
        self._add_text(slide, 0.90, top_y + 0.42, 11.53, 0.64, data.get("goal", ""), size_pt=14.5, color=C_TEXT_DARK, bold=True)

    def render_debrief(self, slide, data: Dict[str, Any]) -> None:
        top_y = 1.66 if data.get("subtitle") else 1.42
        takeaways = data.get("takeaways", [])[:4]
        n = max(1, len(takeaways))
        gap = 0.26
        cw = (12.03 - gap * (n - 1)) / n
        ch = 3.85

        for i, tk in enumerate(takeaways):
            cx = 0.65 + i * (cw + gap)
            self._add_box(slide, cx, top_y, cw, ch, C_WHITE, C_BLUE_BORDER, rounded=True, border_pt=1.5)
            self._add_box(slide, cx + 0.24, top_y + 0.34, 0.52, 0.46, C_BLUE, rounded=True)
            self._add_text(
                slide, cx + 0.24, top_y + 0.34, 0.52, 0.46, f"0{i + 1}",
                size_pt=13, color=C_WHITE, bold=True, align=PP_ALIGN.CENTER, anchor=MSO_ANCHOR.MIDDLE
            )
            self._add_text(slide, cx + 0.24, top_y + 1.02, cw - 0.48, 0.62, tk.get("title", ""), size_pt=17, color=C_TEXT_DARK, bold=True)
            self._add_text(slide, cx + 0.24, top_y + 1.72, cw - 0.48, ch - 1.94, tk.get("body", ""), size_pt=14, color=C_TEXT_BODY)

        if data.get("nextModuleTeaser"):
            ny = top_y + ch + 0.28
            self._add_box(slide, 0.65, ny, 12.03, 0.80, C_DARK_HERO, C_INDIGO, rounded=True)
            self._add_text(
                slide, 0.92, ny + 0.14, 11.50, 0.52,
                f"UP NEXT  →  {data['nextModuleTeaser']}",
                size_pt=14, color=C_CYAN_LIGHT, bold=True, anchor=MSO_ANCHOR.MIDDLE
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
                    "visual_story": self.render_visual_story,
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


def export_web_image(src_path: Path, dst_path: Path) -> str:
    dst_path.parent.mkdir(parents=True, exist_ok=True)
    with Image.open(src_path) as im:
        rgb = im.convert("RGB")
        r, g, b = rgb.getpixel((4, 4))
        bg_hex = f"#{r:02x}{g:02x}{b:02x}"
        if rgb.width > 1366:
            new_h = int(round(rgb.height * (1366 / rgb.width)))
            rgb = rgb.resize((1366, new_h), Image.Resampling.LANCZOS)
        rgb.save(dst_path, format="JPEG", quality=90, optimize=True)
        return bg_hex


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
        specs_by_slug[spec["moduleSlug"]] = spec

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
                expected_imgs.add(f"{expected_prefix}{slug}-{stem}.jpg")

    if purge_stale:
        valid_managed = {
            f"{expected_prefix}{slug}.{ext}"
            for slug in specs_by_slug
            for ext in ("json", "pptx")
        }
        for existing in list(DECKS_OUT_DIR.glob("adk-*.*")):
            if existing.suffix in (".pptx", ".json") and existing.name not in valid_managed:
                existing.unlink()
        for existing_img in list(DECKS_IMG_OUT_DIR.glob("adk-*.*")):
            if existing_img.name not in expected_imgs:
                existing_img.unlink()

    manifest: Dict[str, Any] = {}
    built_count = 0

    for slug, spec in specs_by_slug.items():
        json_out = DECKS_OUT_DIR / f"{expected_prefix}{slug}.json"
        pptx_out = DECKS_OUT_DIR / f"{expected_prefix}{slug}.pptx"
        assets_folder = ASSETS_DIR / slug

        if target_module is None or target_module == slug:
            web_spec = json.loads(json.dumps(spec))
            for sl in web_spec.get("slides", []):
                img_name = sl.get("image")
                if img_name:
                    src_img = assets_folder / img_name
                    if not src_img.exists():
                        raise FileNotFoundError(f"Missing slide image asset: {src_img}")
                    stem = Path(img_name).stem
                    web_img_name = f"{stem}.jpg"
                    dst_img = DECKS_IMG_OUT_DIR / f"{expected_prefix}{slug}-{web_img_name}"
                    bg_hex = export_web_image(src_img, dst_img)
                    sl["imageAsset"] = web_img_name
                    sl["imageBg"] = bg_hex

            json_out.write_text(
                json.dumps(web_spec, indent=2, ensure_ascii=False) + "\n", encoding="utf-8"
            )
            compiler = ClassroomDeckCompiler(spec, assets_folder)
            compiler.build(pptx_out)
            built_count += 1
            print(
                f"  ✓ Compiled {pptx_out.relative_to(REPO_ROOT)} "
                f"({compiler.total_pptx_slides} PPTX slides) + Web JSON & visuals"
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
        f"({len(manifest)} module(s) indexed, {built_count} visual deck bundle(s) built)"
    )


def main() -> None:
    parser = argparse.ArgumentParser(description="Compile ADK Classroom Slides v2 (Visual Keynote).")
    parser.add_argument("--all", action="store_true", help="Compile all specs in slides/specs/ and purge stale assets")
    parser.add_argument("--module", help="Compile a single moduleSlug while refreshing manifest")
    args = parser.parse_args()

    if not args.all and not args.module:
        parser.error("Specify --all or --module <moduleSlug>")

    compile_all(target_module=args.module, purge_stale=bool(args.all))


if __name__ == "__main__":
    main()
