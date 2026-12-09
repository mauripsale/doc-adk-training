#!/usr/bin/env python3
"""
Deterministic 2-Phase Git Rename & Single-Pass Curriculum Renumbering Engine.
Transforms the 50-module ADK 2.0 curriculum into contiguous Module 01..Module 50
and moves Personalized Shopping Capstone (old 37) to Module 49 alongside Module 50 (Aegis).
"""

from __future__ import annotations

import json
import os
import re
import shutil
import subprocess
import sys
from pathlib import Path
from typing import Any

REPO_ROOT = Path(__file__).resolve().parent.parent
if str(REPO_ROOT) not in sys.path:
    sys.path.insert(0, str(REPO_ROOT))

# Canonical 50-row mapping: (new_num, old_key, topic_slug, part_num, part_title)
MODULES: list[tuple[str, str, str, int, str]] = [
    # Part 1: Foundations (01-08)
    ("01", "01", "intro-to-ai-agents", 1, "Foundations"),
    ("02", "02", "environment-setup", 1, "Foundations"),
    ("03", "03", "first-agent-echo", 1, "Foundations"),
    ("04", "04", "agent-deep-dive", 1, "Foundations"),
    ("05", "04_5", "multi-model-litellm", 1, "Foundations"),
    ("06", "05", "running-agents", 1, "Foundations"),
    ("07", "06", "programmatic-execution", 1, "Foundations"),
    ("08", "07", "multimodal-and-images", 1, "Foundations"),
    # Part 2: Tools & Capabilities (09-16)
    ("09", "08", "intro-to-tools", 2, "Tools & Capabilities"),
    ("10", "09", "intro-custom-function-tools", 2, "Tools & Capabilities"),
    ("11", "10", "advanced-function-tools", 2, "Tools & Capabilities"),
    ("12", "11", "openapi-tools", 2, "Tools & Capabilities"),
    ("13", "12", "built-in-tools-grounding", 2, "Tools & Capabilities"),
    ("14", "13", "tool-context", 2, "Tools & Capabilities"),
    ("15", "13_5", "firestore-persistence", 2, "Tools & Capabilities"),
    ("16", "14", "third-party-tools", 2, "Tools & Capabilities"),
    # Part 3: Multi-Agent Systems (17-24)
    ("17", "15", "intro-to-multi-agent-systems", 3, "Multi-Agent Systems"),
    ("18", "16", "collaborative-teams", 3, "Multi-Agent Systems"),
    ("19", "17", "static-orchestration", 3, "Multi-Agent Systems"),
    ("20", "18", "dynamic-orchestration", 3, "Multi-Agent Systems"),
    ("21", "19", "structured-routing", 3, "Multi-Agent Systems"),
    ("22", "20", "cyclic-workflows", 3, "Multi-Agent Systems"),
    ("23", "21", "distributed-graphs", 3, "Multi-Agent Systems"),
    ("24", "21_5", "mas-knowledge-milestone", 3, "Multi-Agent Systems"),
    # Part 4: Production Readiness (25-30)
    ("25", "22", "state-and-memory", 4, "Production Readiness"),
    ("26", "23", "artifacts", 4, "Production Readiness"),
    ("27", "24", "evaluation", 4, "Production Readiness"),
    ("28", "25", "callbacks", 4, "Production Readiness"),
    ("29", "25_5", "rai-safety-plugins", 4, "Production Readiness"),
    ("30", "26", "observability", 4, "Production Readiness"),
    # Part 5: MCP & Streaming UI (31-34)
    ("31", "27", "intro-to-mcp", 5, "MCP & Streaming UI"),
    ("32", "28", "building-mcp-tools", 5, "MCP & Streaming UI"),
    ("33", "29", "ui-integration-intro", 5, "MCP & Streaming UI"),
    ("34", "30", "custom-streaming-client", 5, "MCP & Streaming UI"),
    # Part 6: AgentOps & Google Agents CLI (35-38)
    ("35", "30_1", "agents-cli-spec-and-scaffolding", 6, "AgentOps & Google Agents CLI"),
    ("36", "30_2", "agents-cli-eval-and-gepa", 6, "AgentOps & Google Agents CLI"),
    ("37", "30_3", "agents-cli-extensions-and-cicd", 6, "AgentOps & Google Agents CLI"),
    ("38", "30_4", "agents-cli-observability-and-cost", 6, "AgentOps & Google Agents CLI"),
    # Part 7: Cloud Runtimes & Enterprise (39-44)
    ("39", "31", "production-deployment-strategies", 7, "Cloud Runtimes & Enterprise"),
    ("40", "32", "deployment-cloud-run", 7, "Cloud Runtimes & Enterprise"),
    ("41", "33", "deployment-gke", 7, "Cloud Runtimes & Enterprise"),
    ("42", "34", "deploying-mcp-server-cloud-run", 7, "Cloud Runtimes & Enterprise"),
    ("43", "35", "deployment-agent-runtime", 7, "Cloud Runtimes & Enterprise"),
    ("44", "36", "gemini-enterprise", 7, "Cloud Runtimes & Enterprise"),
    # Part 8: Modular Architecture, SDD & Capstones (45-50)
    ("45", "38", "best-practices", 8, "Capstone & Best Practices"),
    ("46", "39", "plugins", 8, "Capstone & Best Practices"),
    ("47", "39_5", "agent-skills", 8, "Capstone & Best Practices"),
    ("48", "39_6", "spec-driven-development", 8, "Capstone & Best Practices"),
    ("49", "37", "advanced-personalized-shopping-agent", 8, "Capstone & Best Practices"),
    ("50", "40", "advanced-capstone-aegis-incident-response", 8, "Capstone & Best Practices"),
]

assert len(MODULES) == 50
assert [m[0] for m in MODULES] == [f"{i:02d}" for i in range(1, 51)]


def normalize_old_token(raw: str) -> str:
    """Normalizes '4.5', '04.5', '04_5', '25-5', '5', '05' -> canonical old_key ('04_5', '25_5', '05')."""
    s = raw.strip().replace(".", "_").replace("-", "_")
    if "_" in s:
        major, minor = s.split("_", 1)
        return f"{int(major):02d}_{minor}"
    return f"{int(s):02d}"


OLD_TO_NEW_NUM: dict[str, str] = {old_k: new_k for new_k, old_k, _, _, _ in MODULES}
SLUG_MAP: dict[str, str] = {
    f"module{old_k}-{topic}": f"module{new_k}-{topic}"
    for new_k, old_k, topic, _, _ in MODULES
}

QUIZ_ID_MIGRATIONS: dict[str, str] = {}

MASTER_RE = re.compile(
    r"(?P<sample>/samples/module(?P<snum>23|24)/)"
    r"|(?P<slug>\bmodule(?:\d{2}(?:_\d+)?)-[a-z0-9-]+\b)"
    r"|(?P<vault><SolutionVault\s+moduleNumber=\")(?P<vnum>[^\"]+)(?P<vault_end>\")"
    r"|(?P<mid>\bm(?P<mprefix>\d{2}(?:_\d+|-5)?)-(?P<msuffix>[a-z0-9_-]+)\b)"
    r"|(?P<part3_hdr>Part\s+3:\s+Multi-Agent\s+Systems\s*\(Modules\s+15[\-–—]21(?:\.5)?\))"
    r"|(?P<part8_hdr>(?:Modules\s+37[\-–—]40|\(37[\-–—]40\)))"
    r"|(?P<range>\b(?P<rword>Modules?)\s+(?P<ra>\d{1,2}(?:[._]\d+)?)\s*(?P<rsep>[\-–—]|&|and)\s*(?P<rb>\d{1,2}(?:[._]\d+)?)\b)"
    r"|(?P<modref>\b(?P<mword>Module|Lab|Mod)\s+(?P<mnum>\d{1,2}(?:[._]\d+)?)\b)"
)


def rewrite_text_single_pass(text: str, record_quiz_ids: bool = False) -> str:
    """Rewrites slugs, SolutionVault IDs, KnowledgeCheck/slide IDs, ranges, and Module/Lab refs in one pass."""

    def _repl(m: re.Match[str]) -> str:
        if m.group("sample"):
            snum = m.group("snum")
            new_snum = "26" if snum == "23" else "27"
            return f"/samples/module{new_snum}/"

        if m.group("slug"):
            slug = m.group("slug")
            return SLUG_MAP.get(slug, slug)

        if m.group("vault"):
            old_v = normalize_old_token(m.group("vnum"))
            new_v = OLD_TO_NEW_NUM.get(old_v, m.group("vnum"))
            return f'{m.group("vault")}{new_v}{m.group("vault_end")}'

        if m.group("mid"):
            full_old = m.group("mid")
            old_p = normalize_old_token(m.group("mprefix"))
            suffix = m.group("msuffix")
            new_p = OLD_TO_NEW_NUM.get(old_p)
            if not new_p:
                return full_old
            full_new = f"m{new_p}-{suffix}"
            if record_quiz_ids and full_old != full_new and not suffix.startswith("v3-"):
                QUIZ_ID_MIGRATIONS[full_old] = full_new
            return full_new

        if m.group("part3_hdr"):
            return "Part 3: Multi-Agent Systems (Modules 17–24)"

        if m.group("part8_hdr"):
            raw_hdr = m.group("part8_hdr")
            return "(45–50)" if raw_hdr.startswith("(") else "Modules 45–50"

        if m.group("range"):
            rword = m.group("rword")
            rsep = m.group("rsep")
            ra_norm = normalize_old_token(m.group("ra"))
            rb_norm = normalize_old_token(m.group("rb"))
            na = OLD_TO_NEW_NUM.get(ra_norm)
            nb = OLD_TO_NEW_NUM.get(rb_norm)
            if not na or not nb:
                return m.group("range")
            if rsep in ("-", "–", "—"):
                return f"{rword} {na}{rsep}{nb}"
            return f"{rword} {na} {rsep} {nb}"

        if m.group("modref"):
            mword = m.group("mword")
            mnum_norm = normalize_old_token(m.group("mnum"))
            new_num = OLD_TO_NEW_NUM.get(mnum_norm)
            if not new_num:
                return m.group("modref")
            return f"{mword} {new_num}"

        return m.group(0)

    return MASTER_RE.sub(_repl, text)


def run_git(args: list[str]) -> None:
    subprocess.run(["git", *args], cwd=REPO_ROOT, check=True)


def clean_stale_decks() -> None:
    decks_dir = REPO_ROOT / "doc" / "static" / "decks"
    if not decks_dir.exists():
        return
    tracked = subprocess.run(
        ["git", "ls-files", "doc/static/decks"],
        cwd=REPO_ROOT,
        check=True,
        capture_output=True,
        text=True,
    ).stdout.splitlines()
    if tracked:
        run_git(["rm", "-f", *tracked])
    # Also clean any untracked leftovers under doc/static/decks
    for p in list(decks_dir.rglob("*")):
        if p.is_file():
            p.unlink()


def two_phase_git_mv(pairs: list[tuple[Path, Path]], tag: str) -> None:
    active = [(src, dst) for src, dst in pairs if src != dst]
    temps: list[tuple[Path, Path]] = []
    for idx, (src, dst) in enumerate(active):
        tmp = src.parent / f"_renum_tmp_{tag}_{idx:02d}_{dst.name}"
        run_git(["mv", str(src.relative_to(REPO_ROOT)), str(tmp.relative_to(REPO_ROOT))])
        temps.append((tmp, dst))
    for tmp, dst in temps:
        run_git(["mv", str(tmp.relative_to(REPO_ROOT)), str(dst.relative_to(REPO_ROOT))])


def mirror_static_samples() -> None:
    samples_dir = REPO_ROOT / "doc" / "static" / "samples"
    for old_n, new_n in [("module23", "module26"), ("module24", "module27")]:
        src = samples_dir / old_n
        dst = samples_dir / new_n
        if src.exists() and not dst.exists():
            shutil.copytree(src, dst)


def rewrite_json_value(val: Any) -> Any:
    if isinstance(val, str):
        return rewrite_text_single_pass(val, record_quiz_ids=False)
    if isinstance(val, list):
        return [rewrite_json_value(x) for x in val]
    if isinstance(val, dict):
        return {k: rewrite_json_value(v) for k, v in val.items()}
    return val


def update_training_and_slides(asset_renames: dict[str, dict[str, str]]) -> None:
    for new_k, old_k, topic, part_num, part_title in MODULES:
        new_slug = f"module{new_k}-{topic}"
        mod_dir = REPO_ROOT / "training" / new_slug

        for md_name in ("README.md", "lab.md", "lab-solution.md"):
            md_path = mod_dir / md_name
            if not md_path.exists():
                continue
            raw = md_path.read_text(encoding="utf-8")
            updated = rewrite_text_single_pass(raw, record_quiz_ids=True)
            if md_name == "README.md":
                pos_int = int(new_k)
                if re.search(r"^sidebar_position:\s*\d+(?:\.\d+)?", updated, flags=re.M):
                    updated = re.sub(
                        r"^sidebar_position:\s*\d+(?:\.\d+)?",
                        f"sidebar_position: {pos_int}",
                        updated,
                        count=1,
                        flags=re.M,
                    )
            md_path.write_text(updated, encoding="utf-8")

        spec_path = REPO_ROOT / "slides" / "specs" / f"{new_slug}.json"
        deck = json.loads(spec_path.read_text(encoding="utf-8"))
        deck = rewrite_json_value(deck)
        deck["moduleSlug"] = new_slug
        deck["moduleNumber"] = new_k
        deck["partNumber"] = part_num
        deck["partTitle"] = part_title

        fmap = asset_renames.get(new_slug, {})
        for idx, sl in enumerate(deck.get("slides", []), 1):
            # Normalize slide id prefix to m<new_k>-<idx:02d>-...
            sid = sl.get("id", "")
            m_sid = re.match(r"^m\d{2}(?:_\d+|-5)?-(.*)$", sid)
            if m_sid:
                sl["id"] = f"m{new_k}-{m_sid.group(1)}"
            if sl.get("archetype") == "cover" and "kicker" in sl:
                sl["kicker"] = f"Part {part_num} • Module {new_k}"
            img = sl.get("image")
            if img and img in fmap:
                sl["image"] = fmap[img]

        spec_path.write_text(json.dumps(deck, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")


def update_rubrics_definitions() -> None:
    from scripts.rubrics.definitions import RUBRICS

    lines: list[str] = [
        '"""',
        "Module Rubrics Definitions for Google ADK Training (From Zero to Hero)",
        '"""',
        "",
        "from typing import Dict, Optional",
        "from scripts.rubrics import ModuleRubric",
        "",
        "RUBRICS: Dict[str, ModuleRubric] = {",
    ]

    for new_k, old_k, _, _, _ in MODULES:
        old_r = RUBRICS[old_k]
        title = rewrite_text_single_pass(old_r.title)
        theory_ref = rewrite_text_single_pass(old_r.theory_ref)
        hints = {hk: rewrite_text_single_pass(hv) for hk, hv in (old_r.hints or {}).items()}

        lines.append(f'    "{new_k}": ModuleRubric(')
        lines.append(f'        module_id="{new_k}",')
        lines.append(f"        title={json.dumps(title, ensure_ascii=False)},")
        if not old_r.has_code:
            lines.append(f"        theory_ref={json.dumps(theory_ref, ensure_ascii=False)},")
            lines.append("        has_code=False,")
        else:
            lines.append(f"        required_imports={json.dumps(list(old_r.required_imports), ensure_ascii=False)},")
            if old_r.required_symbols:
                lines.append(f"        required_symbols={json.dumps(list(old_r.required_symbols), ensure_ascii=False)},")
            if old_r.expected_models:
                clean_models = [m for m in old_r.expected_models if m in ("gemini-3.8-flash", "gemini-3.7-flash", "gemini-3.6-flash")]
                if clean_models:
                    lines.append(f"        expected_models={json.dumps(clean_models, ensure_ascii=False)},")
            lines.append(f"        theory_ref={json.dumps(theory_ref, ensure_ascii=False)},")
            if hints:
                lines.append(f"        hints={json.dumps(hints, ensure_ascii=False)},")
        lines.append("    ),")

    lines.extend(
        [
            "}",
            "",
            "",
            "def get_rubric_for_module(identifier: str) -> Optional[ModuleRubric]:",
            '    """',
            "    Finds rubric by module number or directory name.",
            '    """',
            "    clean_id = identifier.strip().lower()",
            "",
            '    # 1. Direct key match (e.g. "03", "48")',
            "    if clean_id in RUBRICS:",
            "        return RUBRICS[clean_id]",
            "",
            '    # 2. Number normalization (e.g. "3" -> "03")',
            "    if clean_id.isdigit():",
            '        padded = f"{int(clean_id):02d}"',
            "        if padded in RUBRICS:",
            "            return RUBRICS[padded]",
            "",
            "    # 3. Exact directory prefix match",
            "    for key, rubric in RUBRICS.items():",
            '        token = f"module{key}"',
            '        if clean_id == token or clean_id.startswith(f"{token}-"):',
            "            return rubric",
            "        if clean_id == rubric.title.lower():",
            "            return rubric",
            "",
            "    return None",
            "",
        ]
    )

    (REPO_ROOT / "scripts" / "rubrics" / "definitions.py").write_text("\n".join(lines), encoding="utf-8")


def update_vault_generator() -> None:
    from scripts.generate_vault_registry import VAULT_DATA

    new_vault_data: dict[str, Any] = {}
    for new_k, old_k, _, _, _ in MODULES:
        entry = rewrite_json_value(VAULT_DATA[old_k])
        new_vault_data[new_k] = entry

    gen_path = REPO_ROOT / "scripts" / "generate_vault_registry.py"
    raw = gen_path.read_text(encoding="utf-8")
    tail_idx = raw.index("\ndef strip_backticks(")
    tail = raw[tail_idx:]

    header = (
        "# scripts/generate_vault_registry.py\n"
        '"""Generates doc/src/data/vaultRegistry.js with 50/50 bespoke technical quizzes."""\n\n'
        "import json\n"
        "import os\n\n"
        "VAULT_DATA = "
        + json.dumps(new_vault_data, indent=4, ensure_ascii=False)
        + "\n\n"
    )
    gen_path.write_text(header + tail.lstrip("\n"), encoding="utf-8")


def reorder_part8_shopping_row(text: str) -> str:
    """Moves the Module 49 (personalized-shopping-agent) line right before Module 50 (aegis) in Part 8."""
    lines = text.splitlines(keepends=True)
    shop_idx = None
    aegis_idx = None
    for idx, line in enumerate(lines):
        if "module49-advanced-personalized-shopping-agent" in line:
            shop_idx = idx
        elif "module50-advanced-capstone-aegis-incident-response" in line:
            aegis_idx = idx
    if shop_idx is not None and aegis_idx is not None and shop_idx < aegis_idx:
        shop_line = lines.pop(shop_idx)
        # Recompute aegis_idx after pop
        aegis_idx = next(
            i for i, l in enumerate(lines) if "module50-advanced-capstone-aegis-incident-response" in l
        )
        lines.insert(aegis_idx, shop_line)
    return "".join(lines)


def update_course_guides() -> None:
    guide_files = [
        REPO_ROOT / "README.md",
        REPO_ROOT / "timetable-ilt.md",
        REPO_ROOT / "timetable-self-service.md",
        REPO_ROOT / "variant-a-1-day-workshop.md",
        REPO_ROOT / "variant-b-2-day-ilt.md",
        REPO_ROOT / "tutorial.md",
        REPO_ROOT / "training" / "timetable-ilt.md",
        REPO_ROOT / "training" / "timetable-self-service.md",
        REPO_ROOT / "training" / "variant-a-1-day-workshop.md",
        REPO_ROOT / "training" / "variant-b-2-day-ilt.md",
    ]
    for gf in guide_files:
        if not gf.exists():
            continue
        raw = gf.read_text(encoding="utf-8")
        rewritten = rewrite_text_single_pass(raw, record_quiz_ids=False)
        rewritten = reorder_part8_shopping_row(rewritten)
        gf.write_text(rewritten, encoding="utf-8")


def main() -> None:
    # 0. Sanity-check all 50 old modules exist before touching git
    for new_k, old_k, topic, _, _ in MODULES:
        old_slug = f"module{old_k}-{topic}"
        assert (REPO_ROOT / "training" / old_slug).is_dir(), f"Missing training/{old_slug}"
        assert (REPO_ROOT / "slides" / "specs" / f"{old_slug}.json").is_file(), f"Missing slides/specs/{old_slug}.json"
        assert (REPO_ROOT / "slides" / "assets" / old_slug).is_dir(), f"Missing slides/assets/{old_slug}"

    print("1. Cleaning stale compiled decks under doc/static/decks/ ...")
    clean_stale_decks()

    print("2. Executing 2-phase atomic git mv on training/, slides/specs/, and slides/assets/ ...")
    training_pairs = [
        (REPO_ROOT / "training" / f"module{old_k}-{topic}", REPO_ROOT / "training" / f"module{new_k}-{topic}")
        for new_k, old_k, topic, _, _ in MODULES
    ]
    spec_pairs = [
        (
            REPO_ROOT / "slides" / "specs" / f"module{old_k}-{topic}.json",
            REPO_ROOT / "slides" / "specs" / f"module{new_k}-{topic}.json",
        )
        for new_k, old_k, topic, _, _ in MODULES
    ]
    asset_dir_pairs = [
        (
            REPO_ROOT / "slides" / "assets" / f"module{old_k}-{topic}",
            REPO_ROOT / "slides" / "assets" / f"module{new_k}-{topic}",
        )
        for new_k, old_k, topic, _, _ in MODULES
    ]

    two_phase_git_mv(training_pairs, "tr")
    two_phase_git_mv(spec_pairs, "sp")
    two_phase_git_mv(asset_dir_pairs, "as")

    print("3. Normalizing slide asset filenames inside slides/assets/moduleNN-*/ ...")
    asset_renames: dict[str, dict[str, str]] = {}
    for new_k, old_k, topic, _, _ in MODULES:
        new_slug = f"module{new_k}-{topic}"
        adir = REPO_ROOT / "slides" / "assets" / new_slug
        file_pairs: list[tuple[Path, Path]] = []
        fmap: dict[str, str] = {}
        for p in sorted(adir.iterdir()):
            if not p.is_file():
                continue
            m = re.match(r"^m(?:\d{2}(?:_\d+|-5)?)-(.*)$", p.name)
            if m:
                new_fname = f"m{new_k}-{m.group(1)}"
                fmap[p.name] = new_fname
                if new_fname != p.name:
                    file_pairs.append((p, adir / new_fname))
        if file_pairs:
            two_phase_git_mv(file_pairs, f"img{new_k}")
        asset_renames[new_slug] = fmap

    print("4. Mirroring static sample directories (module23->module26, module24->module27) ...")
    mirror_static_samples()

    print("5. Rewriting rubrics/definitions.py & generate_vault_registry.py BEFORE content pass ...")
    update_rubrics_definitions()
    update_vault_generator()

    print("6. Rewriting all 50 training modules, 50 slide specs, and course guides in a single pass ...")
    update_training_and_slides(asset_renames)
    update_course_guides()

    print(f"Done! Migrated {len(QUIZ_ID_MIGRATIONS)} KnowledgeCheck IDs.")


if __name__ == "__main__":
    main()
