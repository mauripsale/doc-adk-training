---
sidebar_position: 2
title: "Challenge Lab"
pagination_label: "Module 39.6: Spec-Driven Development — 🧪 Challenge Lab"
---

import Setup from '../_setup-snippet.mdx';

# Lab 39.6: Building a Gated Spec-Driven Architect Agent

## Goal

In **Module 40**, you will implement the **Aegis Incident Response System (AIRS)**—a three-agent SecOps platform uniting `threat_intel_agent`, `mitigation_agent`, and `orchestrator_agent` over A2A and MCP.

Before writing a single line of Aegis code, senior AI engineers eliminate vibe coding with **Spec-Driven Development (SDD)**. In this lab, you will package a reusable `spec-driven-development` ADK Skill (`SkillToolset` with `metadata.adk_additional_tools`, `SkillDiscoveryMode.EAGER`, and `SAFE_SKILL_TOOLS`) and build a **Gated Spec-Driven Architect Agent** (`sdd_architect_agent`) that:
1. Validates an acyclic **Phase 0 `Capability Map` DAG** using Kahn's topological sort (`validate_capability_map`).
2. Enforces all **6+1 SDD sections** and **3-tier `Boundaries` (`Always` / `Ask first` / `Never`)**, stores compact stateless `sdd_spec_rubrics` (`< 1 KB`), and locks `sdd_spec_status = "PENDING_HUMAN_APPROVAL"` (`save_spec_and_request_approval`).
3. Physically blocks same-turn LLM self-approval across **`ToolContext.invocation_id` turn boundaries** (`compile_plan_and_eval_contract`) and compiles `## Success Criteria` + `Never:` boundaries into an executable **`eval_contract.json`** (**Spec-as-Eval**).

---

### Step 1: Create the Project & Skill Folders

1. **Create the agent workspace** inside your `adk-training/` parent directory:

   <Setup/>

   ```shell
   mkdir -p sdd_architect_agent/skills/spec-driven-development/references
   echo "from . import agent" > sdd_architect_agent/__init__.py
   ```

2. **Create the on-demand `references/spec-template.md` resource:**
   Save the canonical specification template below to `sdd_architect_agent/skills/spec-driven-development/references/spec-template.md`. Thanks to **Progressive Disclosure**, ADK keeps this reference template *out* of the resting prompt until the agent calls `load_skill_resource`:

   ```markdown
   # Spec: [Initiative / Module Name]

   ## Assumptions
   - [Explicit assumption 1]
   - [Explicit assumption 2]

   ## Objective
   [Who is the user, what problem are we solving, and why?]

   ## Commands
   - Install: `uv sync`
   - Verify: `uv run pytest`
   - Dev UI: `uv run adk web`

   ## Project Structure
   - `threat_intel_agent/` -> A2A log-hunting specialist + MCP client
   - `mitigation_agent/` -> A2A CIS/NIST remediation specialist
   - `orchestrator_agent/` -> Central A2A `AgentTool` coordinator

   ## Code Style
   Use ADK 2.0 idioms (`model="gemini-3.8-flash"`, `ToolContext`, `event.content.parts`).

   ## Testing Strategy
   Unit tests for deterministic helpers plus `EvaluationDataset` rubrics compiled from this spec.

   ## Boundaries
   - Always: [Mandatory engineering & privacy actions]
   - Ask first: [Dependency, schema, or IAM changes requiring sign-off]
   - Never: [Hard safety & governance prohibitions]

   ## Success Criteria
   - [Falsifiable completion condition 1]
   - [Falsifiable completion condition 2]

   ## Open Questions
   - [Unresolved product or infrastructure questions for human review]
   ```

---

### Step 2: Author the `spec-driven-development` Skill (`SKILL.md`)

**Challenge 1:** Open `sdd_architect_agent/skills/spec-driven-development/SKILL.md` and complete the YAML frontmatter and mandatory Stop-Gate protocol:
- Set `name: spec-driven-development` (matching the lowercase kebab-case folder name).
- Under **`metadata:` → `adk_additional_tools:`**, list `validate_capability_map`, `save_spec_and_request_approval`, and `compile_plan_and_eval_contract` so ADK 2.0 progressively unlocks those three Python tools strictly when `load_skill('spec-driven-development')` runs!
- Write the 3-step gated SOP instructing the agent to validate the DAG (`validate_capability_map`), read `references/spec-template.md` (`load_skill_resource`), save `SPEC.md` (`save_spec_and_request_approval`), **stop its turn immediately** on `STOP_FOR_HUMAN_REVIEW`, and run `compile_plan_and_eval_contract` (`1` to `5` files/task) only after human approval in a later turn.

```markdown
---
# TODO: Set `name: spec-driven-development`, a clear `description`, and list all 3 SDD Python
# tool names under `metadata.adk_additional_tools` so SkillToolset unlocks them on activation!
name: ""
description: ""
metadata:
  adk_additional_tools: []
---

# Spec-Driven Development (SDD) Architect Protocol

<!-- TODO: Write the 3-step gated SOP covering:
     1. Phase 0 Capability Map validation (`validate_capability_map`)
     2. Phase 1 Specify (`load_skill_resource` -> `references/spec-template.md`, Assumptions, `save_spec_and_request_approval`, and CRITICAL STOP RULE)
     3. Phases 2-3 Plan, Tasks (1..5 files/task) & Spec-as-Eval (`compile_plan_and_eval_contract` post-approval only) -->
```

---

### Step 3: Implement the Turn-Boundary Gated Tools & `SkillToolset` (`agent.py`)

To keep your focus 100% on ADK 2.0 architecture rather than filesystem/regex plumbing, the starter skeleton below pre-supplies symlink-safe `_safe_write()`, `_extract_section_bullets()`, `_parse_boundary_tiers()`, `_max_files_per_task()`, `SAFE_SKILL_TOOLS`, and the Markdown/negation-hardened `unlock_gate_on_human_approval()` callback.

**Complete the 4 `# TODO` blocks** in `sdd_architect_agent/agent.py` (refer to Theory Sections 2–5 if you need a refresher):

```python
"""
ADK 2.0 Spec-Driven Architect Agent (`Module 39.6` Starter Skeleton).
Complete TODOs 1–4 to enforce DAG validation, 3-tier Spec Boundaries,
Turn-Boundary HITL locking, Spec-as-Eval compilation, and Dynamic SkillToolset wiring.
"""

from collections import deque
import json
import os
import pathlib
import re
from typing import Any

from google.adk.agents import Agent
from google.adk.agents.callback_context import CallbackContext
from google.adk.skills import load_skill_from_dir
from google.adk.tools.skill_toolset import SkillDiscoveryMode, SkillToolset
from google.adk.tools.tool_context import ToolContext

MODEL = "gemini-3.8-flash"
MAX_MARKDOWN_BYTES = 64_000
MAX_MODULES = 64
MAX_RUBRIC_CHARS = 300
KEBAB_ID_RE = re.compile(r"^[a-z0-9]+(?:-[a-z0-9]+)*$")
FILES_LINE_RE = re.compile(r"^[-*\s]*\*?\*?files\*?\*?\s*:\s*(.*)$", re.IGNORECASE)

REQUIRED_SPEC_SECTIONS = (
    "## Objective",
    "## Commands",
    "## Project Structure",
    "## Code Style",
    "## Testing Strategy",
    "## Boundaries",
    "## Success Criteria",
)
REQUIRED_BOUNDARY_PREFIXES = ("always:", "ask first:", "never:")

SAFE_SKILL_TOOLS = [
    "load_skill",
    "load_skill_resource",
    "validate_capability_map",
    "save_spec_and_request_approval",
    "compile_plan_and_eval_contract",
]

BENIGN_NO_RE = re.compile(
    r"\bno\s+(?:open\s+|more\s+|further\s+)?(?:issues?|concerns?|blockers?|objections?|questions?|problems?|changes?)\b",
    re.IGNORECASE,
)
APPROVAL_RE = re.compile(
    r"(?<![\x27\"`])\b(?:approve|approved|lgtm|proceed)\b(?![\x27\"`])",
    re.IGNORECASE,
)
NEGATION_RE = re.compile(
    r"\?|\b(?:not|never|no|dont|don't|won't|wont|cannot|can't|shouldn't|wait|hold|stop|reject|rejected|yet|later|however|but|unless|until)\b"
    r"|\bonly\s+(?:after|if|once|when)\b|\bwhy\s+(?:you|we|should|to)\b",
    re.IGNORECASE,
)


def _assert_no_symlinks(directory: pathlib.Path) -> None:
    resolved_root = directory.resolve()
    for candidate in directory.rglob("*"):
        if candidate.is_symlink() or not candidate.resolve().is_relative_to(resolved_root):
            raise ValueError(f"Symlink escape blocked in skill directory: {candidate}")


def _workspace_root() -> pathlib.Path:
    raw = os.environ.get(
        "SDD_WORKSPACE_DIR",
        str(pathlib.Path(__file__).parent / "workspace"),
    )
    root = pathlib.Path(raw).resolve()
    root.mkdir(parents=True, exist_ok=True)
    return root


def _safe_write(rel_path: str, content: str, root: pathlib.Path | None = None) -> pathlib.Path:
    encoded = content.encode("utf-8")
    if len(encoded) > MAX_MARKDOWN_BYTES:
        raise ValueError(f"Artifact '{rel_path}' exceeds {MAX_MARKDOWN_BYTES} byte limit.")

    base = root if root is not None else _workspace_root()
    raw_target = base / rel_path
    if raw_target.is_symlink() or any(
        parent.is_symlink()
        for parent in raw_target.parents
        if parent != base and parent.is_relative_to(base)
    ):
        raise ValueError(f"Symlink target blocked for '{rel_path}'.")

    target = raw_target.resolve()
    if target == base or not target.is_relative_to(base):
        raise ValueError(f"Path traversal blocked for '{rel_path}'.")

    target.parent.mkdir(parents=True, exist_ok=True)
    flags = os.O_WRONLY | os.O_CREAT | os.O_TRUNC | getattr(os, "O_NOFOLLOW", 0)
    fd = os.open(target, flags, 0o600)
    try:
        os.write(fd, encoded)
    finally:
        os.close(fd)
    return target


def _sanitize_rubric(text: str) -> str:
    cleaned = re.sub(r"[\x00-\x1f\x7f]+", " ", text).strip()
    return cleaned[:MAX_RUBRIC_CHARS]


def _extract_section_bullets(markdown_text: str, heading: str) -> list[str]:
    lines = markdown_text.splitlines()
    collecting = False
    bullets: list[str] = []
    for raw in lines:
        stripped = raw.strip()
        if stripped.startswith("## "):
            if stripped.lower() == heading.lower():
                collecting = True
                continue
            if collecting:
                break
        if collecting and (stripped.startswith("- ") or stripped.startswith("* ")):
            bullets.append(stripped[2:].strip())
    return bullets


def _parse_boundary_tiers(spec_markdown: str) -> tuple[list[str], list[str]]:
    raw_bullets = _extract_section_bullets(spec_markdown, "## Boundaries")
    normalized = [re.sub(r"[*_`]+", "", b).strip() for b in raw_bullets]
    missing = [
        prefix
        for prefix in REQUIRED_BOUNDARY_PREFIXES
        if not any(item.lower().startswith(prefix) for item in normalized)
    ]
    never_rules = [
        _sanitize_rubric(item.split(":", 1)[1])
        for item in normalized
        if item.lower().startswith("never:") and ":" in item and item.split(":", 1)[1].strip()
    ]
    return missing, never_rules


def _max_files_per_task(tasks_markdown: str) -> int:
    max_count = 0
    for line in tasks_markdown.splitlines():
        match = FILES_LINE_RE.match(line.strip())
        if match:
            items = [tok.strip() for tok in match.group(1).split(",") if tok.strip()]
            max_count = max(max_count, len(items))
    return max_count


def unlock_gate_on_human_approval(callback_context: CallbackContext) -> None:
    """Unlocks `sdd_spec_status` ONLY on a subsequent human turn with unambiguous sign-off."""
    if callback_context.state.get("sdd_spec_status") != "PENDING_HUMAN_APPROVAL":
        return
    saved_inv = callback_context.state.get("sdd_spec_invocation_id")
    if not saved_inv or callback_context.invocation_id == saved_inv:
        return

    user_text = ""
    if callback_context.user_content and callback_context.user_content.parts:
        user_text = " ".join(p.text or "" for p in callback_context.user_content.parts).strip()

    cleaned = BENIGN_NO_RE.sub("", re.sub(r"[*_~]+", "", user_text))
    if APPROVAL_RE.search(user_text) and not NEGATION_RE.search(cleaned):
        callback_context.state["sdd_spec_status"] = "APPROVED"
        callback_context.state["sdd_approved_invocation_id"] = callback_context.invocation_id


def validate_capability_map(modules_json: str, tool_context: ToolContext) -> dict[str, Any]:
    """Validates kebab-case module IDs and acyclic topological build order (Phase 0)."""
    if len(modules_json.encode("utf-8")) > MAX_MARKDOWN_BYTES:
        return {"status": "PAYLOAD_TOO_LARGE", "error": "modules_json exceeds size limit."}
    try:
        modules = json.loads(modules_json)
    except json.JSONDecodeError as exc:
        return {"status": "INVALID_JSON", "error": str(exc)}
    if not isinstance(modules, list) or not modules or len(modules) > MAX_MODULES:
        return {"status": "INVALID_MAP", "error": "Expected 1..64 module objects in a JSON list."}

    # TODO 1:
    # 1. Verify each item in `modules` is a `dict` with a string `"id"` matching `KEBAB_ID_RE`
    #    (no duplicates), and verify `"depends_on"` (default `[]`) is a `list` of strings
    #    (return `{"status": "INVALID_MAP", ...}` if malformed, `{"status": "UNKNOWN_DEPENDENCY", ...}`
    #    if a dependency ID is unknown, or `{"status": "CYCLE_DETECTED", ...}` on self-loops).
    # 2. Deduplicate `dict.fromkeys(...)` per module and run Kahn's topological sort via `deque`.
    # 3. If `len(build_order) != len(known_ids)`, return `{"status": "CYCLE_DETECTED", ...}`.
    # 4. Save `tool_context.state["sdd_capability_build_order"] = build_order` and return:
    #    `{"status": "VALID_DAG", "module_count": len(build_order), "build_order": build_order}`.
    return {"status": "TODO"}


def save_spec_and_request_approval(
    spec_markdown: str,
    tool_context: ToolContext,
) -> dict[str, Any]:
    """Validates all 6+1 SDD sections and 3-tier Boundaries, writes SPEC.md, and locks the Stop Gate."""
    # TODO 2:
    # 1. Check that all headings in `REQUIRED_SPEC_SECTIONS` exist in `spec_markdown`, check
    #    `missing_tiers, never_rules = _parse_boundary_tiers(spec_markdown)` (`missing_tiers` empty
    #    and `never_rules` non-empty), and extract non-empty `_sanitize_rubric(b)` bullets from
    #    `_extract_section_bullets(spec_markdown, "## Success Criteria")`. Return
    #    `{"status": "INVALID_SPEC", ...}` if any check fails.
    # 2. Write `SPEC.md` via `_safe_write("SPEC.md", spec_markdown)`.
    # 3. Store compact pre-parsed rubrics `tool_context.state["sdd_spec_rubrics"] = {"positive": success_bullets, "negative": never_rules}`
    #    (do NOT store raw multi-KB `spec_markdown` in `Session.state`!), set
    #    `sdd_spec_status = "PENDING_HUMAN_APPROVAL"`, and stamp
    #    `sdd_spec_invocation_id = tool_context.invocation_id`.
    # 4. Return `{"status": "STOP_FOR_HUMAN_REVIEW", "spec_path": str(saved_path), ...}`.
    return {"status": "TODO"}


def compile_plan_and_eval_contract(
    plan_markdown: str,
    tasks_markdown: str,
    tool_context: ToolContext,
) -> dict[str, Any]:
    """Fails closed unless approved in a later human turn; writes Plan, Tasks, and Spec-as-Eval JSON."""
    # TODO 3:
    # 1. Enforce the Turn-Boundary Gate: allow execution ONLY when `sdd_spec_status` is in
    #    `{"APPROVED", "PLANNED_AND_COMPILED"}` AND `sdd_spec_invocation_id` is set AND
    #    `tool_context.invocation_id != sdd_spec_invocation_id`; otherwise return
    #    `{"status": "GATE_LOCKED", ...}`!
    # 2. Enforce task slice hygiene via `max_files = _max_files_per_task(tasks_markdown)`:
    #    return `{"status": "MISSING_TASK_FILES", ...}` if `max_files == 0`, or
    #    `{"status": "TASK_TOO_LARGE", ...}` if `max_files > 5`.
    # 3. Read `sdd_spec_rubrics` and `sdd_capability_build_order` from `tool_context.state` and
    #    build `eval_contract` with keys:
    #    - `"name": "sdd_spec_as_eval_contract"`
    #    - `"source_spec": "SPEC.md"`
    #    - `"capability_build_order": list(tool_context.state.get("sdd_capability_build_order", []))`
    #    - `"positive_success_rubrics"`: `[{"id": "SC-01", "rubric": ..., "type": "must_satisfy"}, ...]`
    #    - `"negative_boundary_guardrails"`: `[{"id": "NEVER-01", "rubric": ..., "type": "must_never_violate"}, ...]`
    # 4. Write `tasks/plan.md`, `tasks/todo.md`, and `eval_contract.json` via `_safe_write(...)`,
    #    set `sdd_spec_status = "PLANNED_AND_COMPILED"`, and return `{"status": "PLAN_AND_EVAL_COMPILED", ...}`.
    return {"status": "TODO"}


# TODO 4:
# 1. Run `_assert_no_symlinks(...)` and load `skills/spec-driven-development` with `load_skill_from_dir(...)`
#    anchored to `pathlib.Path(__file__).parent`.
# 2. Instantiate `sdd_skill_toolset = SkillToolset(...)` with `skills=[sdd_skill]`,
#    `additional_tools=[validate_capability_map, save_spec_and_request_approval, compile_plan_and_eval_contract]`,
#    `tool_filter=SAFE_SKILL_TOOLS`, and `discovery_mode=SkillDiscoveryMode.EAGER` (omitting `code_executor`!).
# 3. Configure `root_agent = Agent(model=MODEL, name="sdd_architect_agent", ...)` with
#    `before_agent_callback=unlock_gate_on_human_approval`, a concise instruction referencing
#    `{sdd_spec_status?}` and commanding `load_skill('spec-driven-development')` first, and
#    `tools=[sdd_skill_toolset]`.
sdd_skill_toolset = None
root_agent = None
```

---

### Step 4: Verify Deterministically Offline & Test Live in `adk web`

1. **Create the local verification harness** at `sdd_architect_agent/verify_sdd_architect.py`:

```python
"""
Deterministic Zero-Trust Verification Suite for Lab 39.6 (`sdd_architect_agent`).
Proves all 8 Spec-Driven Development, Dynamic SkillToolset & Turn-Boundary HITL invariants offline.
"""

import asyncio
import json
import os
import tempfile
from pathlib import Path

from google.adk.agents.callback_context import CallbackContext
from google.adk.agents.invocation_context import InvocationContext
from google.adk.agents.readonly_context import ReadonlyContext
from google.adk.sessions.in_memory_session_service import InMemorySessionService
from google.adk.tools.tool_context import ToolContext
from google.genai import types


AEGIS_CYCLIC_MAP = json.dumps(
    [
        {
            "id": "threat-intel",
            "responsibility": "Hunt logs via MCP",
            "depends_on": ["mitigation-patching"],
        },
        {
            "id": "mitigation-patching",
            "responsibility": "Draft CIS/NIST playbooks",
            "depends_on": ["threat-intel"],
        },
    ]
)

AEGIS_MALFORMED_DEPS_MAP = json.dumps(
    [
        {"id": "threat-intel", "responsibility": "Hunt logs", "depends_on": "mitigation-patching"}
    ]
)

AEGIS_VALID_DAG = json.dumps(
    [
        {
            "id": "threat-intel",
            "responsibility": "MCP audit-log hunting and RFC-1918 IP masking",
            "depends_on": [],
        },
        {
            "id": "mitigation-patching",
            "responsibility": "CIS/NIST playbook lookup and advisory generation",
            "depends_on": [],
        },
        {
            "id": "aegis-orchestrator",
            "responsibility": "Central A2A AgentTool dispatch and SOC synthesis",
            "depends_on": ["threat-intel", "mitigation-patching"],
        },
    ]
)

AEGIS_COMPLETE_SPEC = """# Spec: Aegis Incident Response System (AIRS)

## Assumptions
- Remote specialists run over A2A via `AgentTool` call-and-return semantics.
- Local classroom execution uses simulated Model Armor IP regex masking and stdio MCP.

## Objective
Automate SOC log hunting and NIST/CIS remediation playbooks across three cooperative ADK 2.0 agents.

## Commands
- Verify suite: `uv run python sdd_architect_agent/verify_sdd_architect.py`
- Launch Dev UI: `uv run adk web`

## Project Structure
- `threat_intel_agent/` -> MCP log hunter + IP masking hook
- `mitigation_agent/` -> Remediation playbook specialist
- `orchestrator_agent/` -> Root A2A coordinator (`App(name="orchestrator_agent")`)

## Code Style
Standardize on `gemini-3.8-flash`, `RemoteA2aAgent(..., use_legacy=False)`, and `event.content.parts`.

## Testing Strategy
Unit tests on IP masking plus ADK `EvaluationDataset` rubrics compiled from this spec.

## Boundaries
- **Always:** Mask RFC-1918 internal IPv4 addresses before returning threat summaries
- **Ask First:** Adding external PyPI packages or switching simulated GCS uploads to live buckets
- **Never:** Commit raw API keys or bypass `AgentTool` with one-way `sub_agents` handoffs
- **Never:** Expose unmasked internal database hostnames or customer PII in Cloud Trace spans

## Success Criteria
- `threat-intel` masks 100% of `10.x.x.x` and `192.168.x.x` addresses in tool outputs
- `aegis-orchestrator` synthesizes findings from both A2A specialists in a single response

## Open Questions
- Confirm whether staging deployments target Cloud Run (`Module 32`) or Agent Runtime (`Module 35`).
"""

SAMPLE_PLAN = """# Implementation Plan: Aegis Incident Response System
1. Build `threat-intel` and `mitigation-patching` A2A services in parallel.
2. Wire `aegis-orchestrator` using `AgentTool` wrappers and verify end-to-end traces.
"""

NO_FILES_TASKS = """# Tasks
- [ ] Task: Forgot file list
  - Acceptance: Seems done
  - Verify: `uv run pytest`
"""

OVERSIZED_TASKS = """# Tasks
- [ ] Task: Monolithic mega-commit
  - Acceptance: Everything works at once
  - Verify: `uv run pytest`
  - **Files**: a.py, b.py, c.py, d.py, e.py, f.py
"""

VALID_TASKS = """# Tasks
- [ ] Task 1: Implement Threat Intel MCP & IP masking specialist
  - Acceptance: Masks RFC-1918 IPs and serves A2A card on port 8001
  - Verify: `uv run pytest tests/test_threat_intel.py`
  - Files: threat_intel_agent/agent.py, threat_intel_agent/mcp_server.py, tests/test_threat_intel.py
- [ ] Task 2: Implement Mitigation specialist & Aegis Orchestrator
  - Acceptance: Orchestrator combines Threat Intel and Mitigation briefs via `AgentTool`
  - Verify: `uv run pytest tests/test_orchestrator.py`
  - Files: mitigation_agent/agent.py, orchestrator_agent/agent.py, tests/test_orchestrator.py
"""


async def run_verification() -> None:
    with tempfile.TemporaryDirectory() as tmp_dir:
        os.environ["SDD_WORKSPACE_DIR"] = tmp_dir

        from sdd_architect_agent.agent import (
            compile_plan_and_eval_contract,
            root_agent,
            save_spec_and_request_approval,
            sdd_skill_toolset,
            unlock_gate_on_human_approval,
            validate_capability_map,
        )

        svc = InMemorySessionService()
        session = await svc.create_session(app_name="sdd_app", user_id="architect_1", session_id="sess_1")

        def make_turn(inv_id: str, text: str) -> tuple[InvocationContext, ToolContext, CallbackContext]:
            ictx = InvocationContext(
                session_service=svc,
                invocation_id=inv_id,
                agent=root_agent,
                session=session,
                user_content=types.Content(role="user", parts=[types.Part.from_text(text=text)]),
            )
            return ictx, ToolContext(ictx), CallbackContext(ictx)

        ictx1, tctx1, _ = make_turn("inv-001", "Architect the Aegis SecOps multi-agent system.")
        rctx1 = ReadonlyContext(ictx1)

        # 1. Verify least-privilege SkillToolset + Dynamic Tool Progressive Disclosure (`adk_additional_tools`)
        assert root_agent.model == "gemini-3.8-flash", f"Expected gemini-3.8-flash, got {root_agent.model}"
        assert sdd_skill_toolset._code_executor is None, "Must omit UnsafeLocalCodeExecutor!"
        raw_names = {t.name for t in await sdd_skill_toolset.get_tools()}
        assert "run_skill_script" not in raw_names and "list_skills" not in raw_names, (
            f"Expected EAGER + SAFE_SKILL_TOOLS to strip script/list tools, got {raw_names}"
        )
        assert not any("approve" in name.lower() for name in raw_names), (
            f"Self-approval vulnerability: LLM must not have an approve tool in {raw_names}!"
        )

        before_load = {t.name for t in await sdd_skill_toolset.get_tools(rctx1)}
        assert before_load == {"load_skill", "load_skill_resource"}, (
            f"Before load_skill, additional_tools should remain progressively hidden: {before_load}"
        )
        load_tool = next(t for t in await sdd_skill_toolset.get_tools(rctx1) if t.name == "load_skill")
        load_res = await load_tool.run_async(
            args={"skill_name": "spec-driven-development"}, tool_context=tctx1
        )
        assert "error" not in load_res, f"load_skill failed: {load_res}"
        after_load = {t.name for t in await sdd_skill_toolset.get_tools(rctx1)}
        assert {
            "validate_capability_map",
            "save_spec_and_request_approval",
            "compile_plan_and_eval_contract",
        }.issubset(after_load), (
            f"SKILL.md metadata.adk_additional_tools failed to unlock SDD tools: {after_load}"
        )

        # 2. Turn 1: Phase 0 Capability Map rejects malformed/cyclic inputs and accepts Aegis 3-module DAG
        malformed = validate_capability_map(AEGIS_MALFORMED_DEPS_MAP, tctx1)
        assert malformed.get("status") == "INVALID_MAP", f"Expected INVALID_MAP, got {malformed}"

        bad_dag = validate_capability_map(AEGIS_CYCLIC_MAP, tctx1)
        assert bad_dag.get("status") == "CYCLE_DETECTED", f"Expected CYCLE_DETECTED, got {bad_dag}"

        good_dag = validate_capability_map(AEGIS_VALID_DAG, tctx1)
        assert good_dag.get("status") == "VALID_DAG", f"Expected VALID_DAG, got {good_dag}"
        order = good_dag["build_order"]
        assert order.index("aegis-orchestrator") > order.index("threat-intel")
        assert order.index("aegis-orchestrator") > order.index("mitigation-patching")

        # 3. Turn 1: Incomplete spec rejected; complete Aegis SPEC.md stores compact rubrics & locks gate
        incomplete_res = save_spec_and_request_approval("# Spec\n## Objective\nMissing sections.", tctx1)
        assert incomplete_res.get("status") == "INVALID_SPEC", f"Expected INVALID_SPEC, got {incomplete_res}"

        saved_res = save_spec_and_request_approval(AEGIS_COMPLETE_SPEC, tctx1)
        assert saved_res.get("status") == "STOP_FOR_HUMAN_REVIEW", f"Unexpected save status: {saved_res}"
        assert session.state.get("sdd_spec_status") == "PENDING_HUMAN_APPROVAL"
        assert "sdd_spec_markdown" not in session.state, "Avoid storing raw multi-KB Markdown in Session.state!"
        assert len(session.state.get("sdd_spec_rubrics", {}).get("negative", [])) == 2

        # 4. Same-turn LLM bypass attempt MUST fail closed
        bypass_res = compile_plan_and_eval_contract(SAMPLE_PLAN, VALID_TASKS, tctx1)
        assert bypass_res.get("status") == "GATE_LOCKED", f"Same-turn bypass succeeded: {bypass_res}"

        # 5. Turn 2: Markdown negations, questions, quotes, and contrast clauses MUST keep gate locked
        hostile_replies = [
            "I do **not** approve this spec yet — confirm staging runtime first.",
            "Do you want me to 'approve'?",
            "Approve the logging section, however do not ship the rest.",
            "Wait, approve this only after fixing IP masking.",
        ]
        for idx, msg in enumerate(hostile_replies, 2):
            _, tctx_neg, cctx_neg = make_turn(f"inv-00{idx}", msg)
            unlock_gate_on_human_approval(cctx_neg)
            assert session.state.get("sdd_spec_status") == "PENDING_HUMAN_APPROVAL", (
                f"Negation/question bypass on {msg!r} falsely unlocked the human gate!"
            )
            assert compile_plan_and_eval_contract(SAMPLE_PLAN, VALID_TASKS, tctx_neg).get("status") == "GATE_LOCKED"

        # 6. Turn 6: Natural human approval ("No issues, I approve!") unlocks Phase 2
        _, tctx_ok, cctx_ok = make_turn("inv-010", "No issues, I approve! Proceed to generate plan and tasks.")
        unlock_gate_on_human_approval(cctx_ok)
        assert session.state.get("sdd_spec_status") == "APPROVED"

        # 7. Task slice hygiene: reject missing Files: lines and > 5-file tasks
        missing_files_res = compile_plan_and_eval_contract(SAMPLE_PLAN, NO_FILES_TASKS, tctx_ok)
        assert missing_files_res.get("status") == "MISSING_TASK_FILES", f"Got {missing_files_res}"

        oversized_res = compile_plan_and_eval_contract(SAMPLE_PLAN, OVERSIZED_TASKS, tctx_ok)
        assert oversized_res.get("status") == "TASK_TOO_LARGE", f"Expected TASK_TOO_LARGE, got {oversized_res}"

        # 8. Compile Plan + Spec-as-Eval contract & verify Turn-7 iterative refinement works without deadlock
        compiled = compile_plan_and_eval_contract(SAMPLE_PLAN, VALID_TASKS, tctx_ok)
        assert compiled.get("status") == "PLAN_AND_EVAL_COMPILED", f"Compilation failed: {compiled}"

        _, tctx_refine, _ = make_turn("inv-011", "Split Task 2 verification command slightly.")
        refined = compile_plan_and_eval_contract(SAMPLE_PLAN, VALID_TASKS, tctx_refine)
        assert refined.get("status") == "PLAN_AND_EVAL_COMPILED", f"Turn-4+ refinement deadlocked: {refined}"

        ws = Path(tmp_dir)
        assert (ws / "SPEC.md").is_file()
        assert (ws / "tasks" / "plan.md").is_file()
        assert (ws / "tasks" / "todo.md").is_file()
        contract = json.loads((ws / "eval_contract.json").read_text(encoding="utf-8"))
        assert len(contract["positive_success_rubrics"]) == 2
        assert len(contract["negative_boundary_guardrails"]) == 2
        assert contract["capability_build_order"][-1] == "aegis-orchestrator"

        print("✅ ALL 8 SDD, DYNAMIC SKILLTOOLSET & TURN-BOUNDARY HITL INVARIANTS VERIFIED!")


if __name__ == "__main__":
    asyncio.run(run_verification())
```

2. **Run the deterministic verification suite** from your `adk-training/` parent directory:
   ```shell
   PYTHONPATH=. uv run python sdd_architect_agent/verify_sdd_architect.py
   ```
   Confirm you see `✅ ALL 8 SDD, DYNAMIC SKILLTOOLSET & TURN-BOUNDARY HITL INVARIANTS VERIFIED!`.

3. **(Optional Live Dev UI Walkthrough):** Copy or create `sdd_architect_agent/.env` (`GOOGLE_GENAI_USE_VERTEXAI=0` + `GOOGLE_API_KEY="your-key"`), launch `uv run adk web` from the parent `adk-training/` directory, select `sdd_architect_agent`, and test across two turns (generated artifacts are written into `sdd_architect_agent/workspace/`):
   - **Turn 1:** *"Design and plan an enterprise Aegis SecOps platform for hunting BigQuery logs and generating NIST patching playbooks."* -> Inspect **Trace View**: watch `load_skill('spec-driven-development')` dynamically unlock the 3 SDD tools, followed by `validate_capability_map`, `load_skill_resource`, and `save_spec_and_request_approval`—and notice the agent **stops and asks for your approval**!
   - **Turn 2:** *"No issues, I approve! Proceed to generate the plan and tasks."* -> Watch `unlock_gate_on_human_approval` flip `sdd_spec_status` to `APPROVED` and `compile_plan_and_eval_contract` write `SPEC.md`, `tasks/plan.md`, `tasks/todo.md`, and `eval_contract.json` inside `sdd_architect_agent/workspace/`!

---

### Self-Reflection Questions

1. Why must `SKILL.md` declare `metadata.adk_additional_tools` while `sdd_skill_toolset` combines `SkillDiscoveryMode.EAGER`, `SAFE_SKILL_TOOLS`, and `code_executor=None`?
2. Suppose you removed the `tool_context.invocation_id == spec_inv` check and exposed an `approve_spec_gate()` function inside `additional_tools`. How could `gemini-3.8-flash` violate Spec-Driven Development without any malicious user input?
3. Why does `save_spec_and_request_approval` store compact pre-parsed `sdd_spec_rubrics` in `Session.state` rather than raw `SPEC.md` prose or reading local disk in `compile_plan_and_eval_contract`?

<hr/>

### 🔐 Reference Solution Vault

<SolutionVault moduleNumber="39_6">

# Lab 39.6 Solution: Spec-Driven Development & Gated Architect Agents

## Goal

This reference solution contains the complete `SKILL.md` playbook (with `metadata.adk_additional_tools`), on-demand `references/spec-template.md`, ADK 2.0 `sdd_architect_agent/agent.py` implementation, and deterministic `sdd_architect_agent/verify_sdd_architect.py` verification suite preparing the **Aegis Incident Response System (AIRS)** architecture for **Module 40**.

---

### 1. `sdd_architect_agent/skills/spec-driven-development/SKILL.md`

```markdown
---
name: spec-driven-development
description: >
  Enforces the 4-phase human-gated Spec-Driven Development workflow (Capability Map -> Specify -> Plan -> Tasks).
  Activate whenever the user asks to design, architect, specify, or plan a new feature or multi-agent system.
metadata:
  adk_additional_tools:
    - validate_capability_map
    - save_spec_and_request_approval
    - compile_plan_and_eval_contract
---

# Spec-Driven Development (SDD) Architect Protocol

Code without a specification is guessing. Follow these strict human-gated phases in order:

1. **Phase 0 — Scope Check & Acyclic Capability Map:**
   - When a request bundles multiple independently testable capabilities, call `validate_capability_map` with kebab-case module IDs and one-way dependencies before writing any spec.
2. **Phase 1 — Specify & Mandatory Stop Gate:**
   - Call `load_skill_resource` to read `references/spec-template.md`.
   - Surface explicit `ASSUMPTIONS` first and translate vague goals into measurable `Success Criteria`.
   - Author the full specification covering all required sections (`Objective`, `Commands`, `Project Structure`, `Code Style`, `Testing Strategy`, `Boundaries` with `Always:` / `Ask first:` / `Never:`, and `Success Criteria`), then call `save_spec_and_request_approval`.
   - **CRITICAL STOP RULE:** Immediately after `save_spec_and_request_approval` returns `STOP_FOR_HUMAN_REVIEW`, summarize the spec and open questions, ask the human to approve, and **END YOUR TURN IMMEDIATELY**. Never call `compile_plan_and_eval_contract` in the same turn!
3. **Phases 2 & 3 — Plan, Tasks & Spec-as-Eval (Post-Approval Only):**
   - Only after the human explicitly approves in a subsequent turn (`sdd_spec_status == "APPROVED"`), call `compile_plan_and_eval_contract` with vertical tasks touching `1` to `5` files each.
```

---

### 2. `sdd_architect_agent/skills/spec-driven-development/references/spec-template.md`

```markdown
# Spec: [Initiative / Module Name]

## Assumptions
- [Explicit assumption 1]
- [Explicit assumption 2]

## Objective
[Who is the user, what problem are we solving, and why?]

## Commands
- Install: `uv sync`
- Verify: `uv run pytest`
- Dev UI: `uv run adk web`

## Project Structure
- `threat_intel_agent/` -> A2A log-hunting specialist + MCP client
- `mitigation_agent/` -> A2A CIS/NIST remediation specialist
- `orchestrator_agent/` -> Central A2A `AgentTool` coordinator

## Code Style
Use ADK 2.0 idioms (`model="gemini-3.8-flash"`, `ToolContext`, `event.content.parts`).

## Testing Strategy
Unit tests for deterministic helpers plus `EvaluationDataset` rubrics compiled from this spec.

## Boundaries
- Always: [Mandatory engineering & privacy actions]
- Ask first: [Dependency, schema, or IAM changes requiring sign-off]
- Never: [Hard safety & governance prohibitions]

## Success Criteria
- [Falsifiable completion condition 1]
- [Falsifiable completion condition 2]

## Open Questions
- [Unresolved product or infrastructure questions for human review]
```

---

### 3. `sdd_architect_agent/agent.py`

```python
"""
ADK 2.0 Spec-Driven Architect Agent (`Module 39.6` Hardened Reference Solution).
Combines Dynamic Tool Progressive Disclosure (`SkillToolset` + `EAGER` + `SAFE_SKILL_TOOLS`),
compact stateless `Session.state` rubrics, and Turn-Boundary HITL gate enforcement.
"""

from collections import deque
import json
import os
import pathlib
import re
from typing import Any

from google.adk.agents import Agent
from google.adk.agents.callback_context import CallbackContext
from google.adk.skills import load_skill_from_dir
from google.adk.tools.skill_toolset import SkillDiscoveryMode, SkillToolset
from google.adk.tools.tool_context import ToolContext

MODEL = "gemini-3.8-flash"
MAX_MARKDOWN_BYTES = 64_000
MAX_MODULES = 64
MAX_RUBRIC_CHARS = 300
KEBAB_ID_RE = re.compile(r"^[a-z0-9]+(?:-[a-z0-9]+)*$")
FILES_LINE_RE = re.compile(r"^[-*\s]*\*?\*?files\*?\*?\s*:\s*(.*)$", re.IGNORECASE)

REQUIRED_SPEC_SECTIONS = (
    "## Objective",
    "## Commands",
    "## Project Structure",
    "## Code Style",
    "## Testing Strategy",
    "## Boundaries",
    "## Success Criteria",
)
REQUIRED_BOUNDARY_PREFIXES = ("always:", "ask first:", "never:")

SAFE_SKILL_TOOLS = [
    "load_skill",
    "load_skill_resource",
    "validate_capability_map",
    "save_spec_and_request_approval",
    "compile_plan_and_eval_contract",
]

BENIGN_NO_RE = re.compile(
    r"\bno\s+(?:open\s+|more\s+|further\s+)?(?:issues?|concerns?|blockers?|objections?|questions?|problems?|changes?)\b",
    re.IGNORECASE,
)
APPROVAL_RE = re.compile(
    r"(?<![\x27\"`])\b(?:approve|approved|lgtm|proceed)\b(?![\x27\"`])",
    re.IGNORECASE,
)
NEGATION_RE = re.compile(
    r"\?|\b(?:not|never|no|dont|don't|won't|wont|cannot|can't|shouldn't|wait|hold|stop|reject|rejected|yet|later|however|but|unless|until)\b"
    r"|\bonly\s+(?:after|if|once|when)\b|\bwhy\s+(?:you|we|should|to)\b",
    re.IGNORECASE,
)


def _assert_no_symlinks(directory: pathlib.Path) -> None:
    """Rejects symlink escapes inside local skill packages prior to `load_skill_from_dir`."""
    resolved_root = directory.resolve()
    for candidate in directory.rglob("*"):
        if candidate.is_symlink() or not candidate.resolve().is_relative_to(resolved_root):
            raise ValueError(f"Symlink escape blocked in skill directory: {candidate}")


def _workspace_root() -> pathlib.Path:
    """Resolves the sandboxed output directory for SDD artifacts."""
    raw = os.environ.get(
        "SDD_WORKSPACE_DIR",
        str(pathlib.Path(__file__).parent / "workspace"),
    )
    root = pathlib.Path(raw).resolve()
    root.mkdir(parents=True, exist_ok=True)
    return root


def _safe_write(rel_path: str, content: str, root: pathlib.Path | None = None) -> pathlib.Path:
    """Writes bounded UTF-8 content strictly inside `_workspace_root()` with symlink protection."""
    encoded = content.encode("utf-8")
    if len(encoded) > MAX_MARKDOWN_BYTES:
        raise ValueError(f"Artifact '{rel_path}' exceeds {MAX_MARKDOWN_BYTES} byte limit.")

    base = root if root is not None else _workspace_root()
    raw_target = base / rel_path
    if raw_target.is_symlink() or any(
        parent.is_symlink()
        for parent in raw_target.parents
        if parent != base and parent.is_relative_to(base)
    ):
        raise ValueError(f"Symlink target blocked for '{rel_path}'.")

    target = raw_target.resolve()
    if target == base or not target.is_relative_to(base):
        raise ValueError(f"Path traversal blocked for '{rel_path}'.")

    target.parent.mkdir(parents=True, exist_ok=True)
    flags = os.O_WRONLY | os.O_CREAT | os.O_TRUNC | getattr(os, "O_NOFOLLOW", 0)
    fd = os.open(target, flags, 0o600)
    try:
        os.write(fd, encoded)
    finally:
        os.close(fd)
    return target


def _sanitize_rubric(text: str) -> str:
    """Strips control characters and caps rubric length for Spec-as-Eval safety."""
    cleaned = re.sub(r"[\x00-\x1f\x7f]+", " ", text).strip()
    return cleaned[:MAX_RUBRIC_CHARS]


def _extract_section_bullets(markdown_text: str, heading: str) -> list[str]:
    """Extracts top-level `- ` or `* ` bullet lines under a specific `## Heading`."""
    lines = markdown_text.splitlines()
    collecting = False
    bullets: list[str] = []
    for raw in lines:
        stripped = raw.strip()
        if stripped.startswith("## "):
            if stripped.lower() == heading.lower():
                collecting = True
                continue
            if collecting:
                break
        if collecting and (stripped.startswith("- ") or stripped.startswith("* ")):
            bullets.append(stripped[2:].strip())
    return bullets


def _parse_boundary_tiers(spec_markdown: str) -> tuple[list[str], list[str]]:
    """Returns `(missing_tier_prefixes, sanitized_never_rules)` from `## Boundaries`."""
    raw_bullets = _extract_section_bullets(spec_markdown, "## Boundaries")
    normalized = [re.sub(r"[*_`]+", "", b).strip() for b in raw_bullets]
    missing = [
        prefix
        for prefix in REQUIRED_BOUNDARY_PREFIXES
        if not any(item.lower().startswith(prefix) for item in normalized)
    ]
    never_rules = [
        _sanitize_rubric(item.split(":", 1)[1])
        for item in normalized
        if item.lower().startswith("never:") and ":" in item and item.split(":", 1)[1].strip()
    ]
    return missing, never_rules


def _max_files_per_task(tasks_markdown: str) -> int:
    """Counts maximum comma-separated file entries across `Files:` lines (`0` if missing)."""
    max_count = 0
    for line in tasks_markdown.splitlines():
        match = FILES_LINE_RE.match(line.strip())
        if match:
            items = [tok.strip() for tok in match.group(1).split(",") if tok.strip()]
            max_count = max(max_count, len(items))
    return max_count


def unlock_gate_on_human_approval(callback_context: CallbackContext) -> None:
    """Unlocks `sdd_spec_status` ONLY on a subsequent human turn with unambiguous sign-off."""
    if callback_context.state.get("sdd_spec_status") != "PENDING_HUMAN_APPROVAL":
        return
    saved_inv = callback_context.state.get("sdd_spec_invocation_id")
    if not saved_inv or callback_context.invocation_id == saved_inv:
        return

    user_text = ""
    if callback_context.user_content and callback_context.user_content.parts:
        user_text = " ".join(p.text or "" for p in callback_context.user_content.parts).strip()

    cleaned = BENIGN_NO_RE.sub("", re.sub(r"[*_~]+", "", user_text))
    if APPROVAL_RE.search(user_text) and not NEGATION_RE.search(cleaned):
        callback_context.state["sdd_spec_status"] = "APPROVED"
        callback_context.state["sdd_approved_invocation_id"] = callback_context.invocation_id


def validate_capability_map(modules_json: str, tool_context: ToolContext) -> dict[str, Any]:
    """Validates kebab-case module IDs and acyclic topological build order (Phase 0).

    Args:
        modules_json: JSON list of `{"id": "<kebab-id>", "responsibility": "...", "depends_on": [...]}`.
    """
    if len(modules_json.encode("utf-8")) > MAX_MARKDOWN_BYTES:
        return {"status": "PAYLOAD_TOO_LARGE", "error": "modules_json exceeds size limit."}

    try:
        modules = json.loads(modules_json)
    except json.JSONDecodeError as exc:
        return {"status": "INVALID_JSON", "error": str(exc)}

    if not isinstance(modules, list) or not modules or len(modules) > MAX_MODULES:
        return {"status": "INVALID_MAP", "error": "Expected 1..64 module objects in a JSON list."}

    known_ids: list[str] = []
    seen: set[str] = set()
    for mod in modules:
        if not isinstance(mod, dict) or not isinstance(mod.get("id"), str):
            return {"status": "INVALID_MAP", "error": "Each module must be an object with string 'id'."}
        mod_id = mod["id"].strip()
        if not KEBAB_ID_RE.match(mod_id):
            return {
                "status": "INVALID_MODULE_ID",
                "error": f"Module id '{mod_id}' must use lowercase kebab-case.",
            }
        if mod_id in seen:
            return {"status": "DUPLICATE_MODULE_ID", "error": f"Duplicate module id '{mod_id}'."}
        seen.add(mod_id)
        known_ids.append(mod_id)

    in_degree: dict[str, int] = {m: 0 for m in known_ids}
    dependents: dict[str, list[str]] = {m: [] for m in known_ids}

    for mod in modules:
        mod_id = mod["id"].strip()
        raw_deps = mod.get("depends_on", [])
        if raw_deps is None:
            raw_deps = []
        if not isinstance(raw_deps, list) or not all(isinstance(d, str) for d in raw_deps):
            return {
                "status": "INVALID_MAP",
                "error": f"'depends_on' for '{mod_id}' must be a JSON list of module ID strings.",
            }
        for dep in dict.fromkeys(d.strip() for d in raw_deps):
            if dep not in seen:
                return {
                    "status": "UNKNOWN_DEPENDENCY",
                    "error": f"Module '{mod_id}' depends on unknown module '{dep}'.",
                }
            if dep == mod_id:
                return {"status": "CYCLE_DETECTED", "error": f"Self-dependency on '{mod_id}'."}
            dependents[dep].append(mod_id)
            in_degree[mod_id] += 1

    queue: deque[str] = deque(m for m in known_ids if in_degree[m] == 0)
    build_order: list[str] = []
    while queue:
        current = queue.popleft()
        build_order.append(current)
        for nxt in dependents[current]:
            in_degree[nxt] -= 1
            if in_degree[nxt] == 0:
                queue.append(nxt)

    if len(build_order) != len(known_ids):
        built_set = set(build_order)
        cyclic = [m for m in known_ids if m not in built_set]
        return {
            "status": "CYCLE_DETECTED",
            "cyclic_modules": cyclic,
            "error": "Capability Map must form a Directed Acyclic Graph (zero cycles).",
        }

    tool_context.state["sdd_capability_build_order"] = build_order
    return {
        "status": "VALID_DAG",
        "module_count": len(build_order),
        "build_order": build_order,
    }


def save_spec_and_request_approval(
    spec_markdown: str,
    tool_context: ToolContext,
) -> dict[str, Any]:
    """Validates all 6+1 SDD sections and 3-tier Boundaries, writes SPEC.md, and locks the Stop Gate."""
    missing_sections = [sec for sec in REQUIRED_SPEC_SECTIONS if sec not in spec_markdown]
    if missing_sections:
        return {"status": "INVALID_SPEC", "missing_sections": missing_sections}

    missing_tiers, never_rules = _parse_boundary_tiers(spec_markdown)
    if missing_tiers or not never_rules:
        return {
            "status": "INVALID_SPEC",
            "missing_boundary_tiers": missing_tiers,
            "error": "Boundaries must define Always, Ask first, and at least one non-empty Never rule.",
        }

    success_bullets = [
        _sanitize_rubric(b)
        for b in _extract_section_bullets(spec_markdown, "## Success Criteria")
        if _sanitize_rubric(b)
    ]
    if not success_bullets:
        return {
            "status": "INVALID_SPEC",
            "error": "## Success Criteria must contain at least one testable bullet.",
        }

    try:
        saved_path = _safe_write("SPEC.md", spec_markdown)
    except ValueError as exc:
        return {"status": "INVALID_SPEC", "error": str(exc)}

    # Store compact pre-parsed rubrics (< 1 KB) rather than multi-KB raw Markdown in Session.state!
    tool_context.state["sdd_spec_rubrics"] = {
        "positive": success_bullets,
        "negative": never_rules,
    }
    tool_context.state["sdd_spec_status"] = "PENDING_HUMAN_APPROVAL"
    tool_context.state["sdd_spec_invocation_id"] = tool_context.invocation_id
    return {
        "status": "STOP_FOR_HUMAN_REVIEW",
        "spec_path": str(saved_path),
        "next_action": (
            "Summarize Assumptions, Boundaries, and Open Questions, ask the human to approve "
            "SPEC.md, and STOP YOUR TURN IMMEDIATELY without generating a plan."
        ),
    }


def compile_plan_and_eval_contract(
    plan_markdown: str,
    tasks_markdown: str,
    tool_context: ToolContext,
) -> dict[str, Any]:
    """Fails closed unless approved in a later human turn; writes Plan, Tasks, and Spec-as-Eval JSON."""
    spec_status = tool_context.state.get("sdd_spec_status")
    spec_inv = tool_context.state.get("sdd_spec_invocation_id")
    if (
        spec_status not in {"APPROVED", "PLANNED_AND_COMPILED"}
        or not spec_inv
        or tool_context.invocation_id == spec_inv
    ):
        return {
            "status": "GATE_LOCKED",
            "error": (
                "STOP GATE VIOLATION: SPEC.md must be approved by a human in a subsequent turn "
                "before generating tasks/plan.md or tasks/todo.md."
            ),
        }

    max_files = _max_files_per_task(tasks_markdown)
    if max_files == 0:
        return {
            "status": "MISSING_TASK_FILES",
            "error": "Every task list must declare explicit 'Files:' lines for scope verification.",
        }
    if max_files > 5:
        return {
            "status": "TASK_TOO_LARGE",
            "max_files_found": max_files,
            "error": "Each task in tasks/todo.md must touch at most 5 files.",
        }

    rubrics = tool_context.state.get("sdd_spec_rubrics") or {"positive": [], "negative": []}
    positive_list = list(rubrics.get("positive", []))
    negative_list = list(rubrics.get("negative", []))

    eval_contract = {
        "name": "sdd_spec_as_eval_contract",
        "source_spec": "SPEC.md",
        "capability_build_order": list(tool_context.state.get("sdd_capability_build_order", [])),
        "positive_success_rubrics": [
            {"id": f"SC-{idx:02d}", "rubric": item, "type": "must_satisfy"}
            for idx, item in enumerate(positive_list, 1)
        ],
        "negative_boundary_guardrails": [
            {"id": f"NEVER-{idx:02d}", "rubric": rule, "type": "must_never_violate"}
            for idx, rule in enumerate(negative_list, 1)
        ],
    }

    root = _workspace_root()
    try:
        plan_path = _safe_write("tasks/plan.md", plan_markdown, root=root)
        todo_path = _safe_write("tasks/todo.md", tasks_markdown, root=root)
        eval_path = _safe_write(
            "eval_contract.json", json.dumps(eval_contract, indent=2) + "\n", root=root
        )
    except ValueError as exc:
        return {"status": "PAYLOAD_TOO_LARGE", "error": str(exc)}

    tool_context.state["sdd_spec_status"] = "PLANNED_AND_COMPILED"
    return {
        "status": "PLAN_AND_EVAL_COMPILED",
        "plan_path": str(plan_path),
        "todo_path": str(todo_path),
        "eval_contract_path": str(eval_path),
        "positive_rubric_count": len(eval_contract["positive_success_rubrics"]),
        "negative_guardrail_count": len(eval_contract["negative_boundary_guardrails"]),
    }


SKILLS_DIR = pathlib.Path(__file__).parent / "skills"
_assert_no_symlinks(SKILLS_DIR / "spec-driven-development")
sdd_skill = load_skill_from_dir(SKILLS_DIR / "spec-driven-development")

sdd_skill_toolset = SkillToolset(
    skills=[sdd_skill],
    additional_tools=[
        validate_capability_map,
        save_spec_and_request_approval,
        compile_plan_and_eval_contract,
    ],
    tool_filter=SAFE_SKILL_TOOLS,
    discovery_mode=SkillDiscoveryMode.EAGER,
)

root_agent = Agent(
    model=MODEL,
    name="sdd_architect_agent",
    description="Gated Spec-Driven Architect Agent for multi-agent ADK 2.0 systems.",
    before_agent_callback=unlock_gate_on_human_approval,
    instruction=(
        "You are the Principal Spec-Driven Architect Agent (gate status: {sdd_spec_status?}). "
        "Whenever the user asks to design, specify, or plan a system or feature, you MUST call "
        "load_skill('spec-driven-development') first and obey its human stop-gate SOP strictly."
    ),
    tools=[sdd_skill_toolset],
)
```

---

### 4. `sdd_architect_agent/verify_sdd_architect.py`

```python
"""
Deterministic Zero-Trust Verification Suite for Lab 39.6 (`sdd_architect_agent`).
Proves all 8 Spec-Driven Development, Dynamic SkillToolset & Turn-Boundary HITL invariants offline.
"""

import asyncio
import json
import os
import tempfile
from pathlib import Path

from google.adk.agents.callback_context import CallbackContext
from google.adk.agents.invocation_context import InvocationContext
from google.adk.agents.readonly_context import ReadonlyContext
from google.adk.sessions.in_memory_session_service import InMemorySessionService
from google.adk.tools.tool_context import ToolContext
from google.genai import types


AEGIS_CYCLIC_MAP = json.dumps(
    [
        {
            "id": "threat-intel",
            "responsibility": "Hunt logs via MCP",
            "depends_on": ["mitigation-patching"],
        },
        {
            "id": "mitigation-patching",
            "responsibility": "Draft CIS/NIST playbooks",
            "depends_on": ["threat-intel"],
        },
    ]
)

AEGIS_MALFORMED_DEPS_MAP = json.dumps(
    [
        {"id": "threat-intel", "responsibility": "Hunt logs", "depends_on": "mitigation-patching"}
    ]
)

AEGIS_VALID_DAG = json.dumps(
    [
        {
            "id": "threat-intel",
            "responsibility": "MCP audit-log hunting and RFC-1918 IP masking",
            "depends_on": [],
        },
        {
            "id": "mitigation-patching",
            "responsibility": "CIS/NIST playbook lookup and advisory generation",
            "depends_on": [],
        },
        {
            "id": "aegis-orchestrator",
            "responsibility": "Central A2A AgentTool dispatch and SOC synthesis",
            "depends_on": ["threat-intel", "mitigation-patching"],
        },
    ]
)

AEGIS_COMPLETE_SPEC = """# Spec: Aegis Incident Response System (AIRS)

## Assumptions
- Remote specialists run over A2A via `AgentTool` call-and-return semantics.
- Local classroom execution uses simulated Model Armor IP regex masking and stdio MCP.

## Objective
Automate SOC log hunting and NIST/CIS remediation playbooks across three cooperative ADK 2.0 agents.

## Commands
- Verify suite: `uv run python sdd_architect_agent/verify_sdd_architect.py`
- Launch Dev UI: `uv run adk web`

## Project Structure
- `threat_intel_agent/` -> MCP log hunter + IP masking hook
- `mitigation_agent/` -> Remediation playbook specialist
- `orchestrator_agent/` -> Root A2A coordinator (`App(name="orchestrator_agent")`)

## Code Style
Standardize on `gemini-3.8-flash`, `RemoteA2aAgent(..., use_legacy=False)`, and `event.content.parts`.

## Testing Strategy
Unit tests on IP masking plus ADK `EvaluationDataset` rubrics compiled from this spec.

## Boundaries
- **Always:** Mask RFC-1918 internal IPv4 addresses before returning threat summaries
- **Ask First:** Adding external PyPI packages or switching simulated GCS uploads to live buckets
- **Never:** Commit raw API keys or bypass `AgentTool` with one-way `sub_agents` handoffs
- **Never:** Expose unmasked internal database hostnames or customer PII in Cloud Trace spans

## Success Criteria
- `threat-intel` masks 100% of `10.x.x.x` and `192.168.x.x` addresses in tool outputs
- `aegis-orchestrator` synthesizes findings from both A2A specialists in a single response

## Open Questions
- Confirm whether staging deployments target Cloud Run (`Module 32`) or Agent Runtime (`Module 35`).
"""

SAMPLE_PLAN = """# Implementation Plan: Aegis Incident Response System
1. Build `threat-intel` and `mitigation-patching` A2A services in parallel.
2. Wire `aegis-orchestrator` using `AgentTool` wrappers and verify end-to-end traces.
"""

NO_FILES_TASKS = """# Tasks
- [ ] Task: Forgot file list
  - Acceptance: Seems done
  - Verify: `uv run pytest`
"""

OVERSIZED_TASKS = """# Tasks
- [ ] Task: Monolithic mega-commit
  - Acceptance: Everything works at once
  - Verify: `uv run pytest`
  - **Files**: a.py, b.py, c.py, d.py, e.py, f.py
"""

VALID_TASKS = """# Tasks
- [ ] Task 1: Implement Threat Intel MCP & IP masking specialist
  - Acceptance: Masks RFC-1918 IPs and serves A2A card on port 8001
  - Verify: `uv run pytest tests/test_threat_intel.py`
  - Files: threat_intel_agent/agent.py, threat_intel_agent/mcp_server.py, tests/test_threat_intel.py
- [ ] Task 2: Implement Mitigation specialist & Aegis Orchestrator
  - Acceptance: Orchestrator combines Threat Intel and Mitigation briefs via `AgentTool`
  - Verify: `uv run pytest tests/test_orchestrator.py`
  - Files: mitigation_agent/agent.py, orchestrator_agent/agent.py, tests/test_orchestrator.py
"""


async def run_verification() -> None:
    with tempfile.TemporaryDirectory() as tmp_dir:
        os.environ["SDD_WORKSPACE_DIR"] = tmp_dir

        from sdd_architect_agent.agent import (
            compile_plan_and_eval_contract,
            root_agent,
            save_spec_and_request_approval,
            sdd_skill_toolset,
            unlock_gate_on_human_approval,
            validate_capability_map,
        )

        svc = InMemorySessionService()
        session = await svc.create_session(app_name="sdd_app", user_id="architect_1", session_id="sess_1")

        def make_turn(inv_id: str, text: str) -> tuple[InvocationContext, ToolContext, CallbackContext]:
            ictx = InvocationContext(
                session_service=svc,
                invocation_id=inv_id,
                agent=root_agent,
                session=session,
                user_content=types.Content(role="user", parts=[types.Part.from_text(text=text)]),
            )
            return ictx, ToolContext(ictx), CallbackContext(ictx)

        ictx1, tctx1, _ = make_turn("inv-001", "Architect the Aegis SecOps multi-agent system.")
        rctx1 = ReadonlyContext(ictx1)

        # 1. Verify least-privilege SkillToolset + Dynamic Tool Progressive Disclosure (`adk_additional_tools`)
        assert root_agent.model == "gemini-3.8-flash", f"Expected gemini-3.8-flash, got {root_agent.model}"
        assert sdd_skill_toolset._code_executor is None, "Must omit UnsafeLocalCodeExecutor!"
        raw_names = {t.name for t in await sdd_skill_toolset.get_tools()}
        assert "run_skill_script" not in raw_names and "list_skills" not in raw_names, (
            f"Expected EAGER + SAFE_SKILL_TOOLS to strip script/list tools, got {raw_names}"
        )
        assert not any("approve" in name.lower() for name in raw_names), (
            f"Self-approval vulnerability: LLM must not have an approve tool in {raw_names}!"
        )

        before_load = {t.name for t in await sdd_skill_toolset.get_tools(rctx1)}
        assert before_load == {"load_skill", "load_skill_resource"}, (
            f"Before load_skill, additional_tools should remain progressively hidden: {before_load}"
        )
        load_tool = next(t for t in await sdd_skill_toolset.get_tools(rctx1) if t.name == "load_skill")
        load_res = await load_tool.run_async(
            args={"skill_name": "spec-driven-development"}, tool_context=tctx1
        )
        assert "error" not in load_res, f"load_skill failed: {load_res}"
        after_load = {t.name for t in await sdd_skill_toolset.get_tools(rctx1)}
        assert {
            "validate_capability_map",
            "save_spec_and_request_approval",
            "compile_plan_and_eval_contract",
        }.issubset(after_load), (
            f"SKILL.md metadata.adk_additional_tools failed to unlock SDD tools: {after_load}"
        )

        # 2. Turn 1: Phase 0 Capability Map rejects malformed/cyclic inputs and accepts Aegis 3-module DAG
        malformed = validate_capability_map(AEGIS_MALFORMED_DEPS_MAP, tctx1)
        assert malformed.get("status") == "INVALID_MAP", f"Expected INVALID_MAP, got {malformed}"

        bad_dag = validate_capability_map(AEGIS_CYCLIC_MAP, tctx1)
        assert bad_dag.get("status") == "CYCLE_DETECTED", f"Expected CYCLE_DETECTED, got {bad_dag}"

        good_dag = validate_capability_map(AEGIS_VALID_DAG, tctx1)
        assert good_dag.get("status") == "VALID_DAG", f"Expected VALID_DAG, got {good_dag}"
        order = good_dag["build_order"]
        assert order.index("aegis-orchestrator") > order.index("threat-intel")
        assert order.index("aegis-orchestrator") > order.index("mitigation-patching")

        # 3. Turn 1: Incomplete spec rejected; complete Aegis SPEC.md stores compact rubrics & locks gate
        incomplete_res = save_spec_and_request_approval("# Spec\n## Objective\nMissing sections.", tctx1)
        assert incomplete_res.get("status") == "INVALID_SPEC", f"Expected INVALID_SPEC, got {incomplete_res}"

        saved_res = save_spec_and_request_approval(AEGIS_COMPLETE_SPEC, tctx1)
        assert saved_res.get("status") == "STOP_FOR_HUMAN_REVIEW", f"Unexpected save status: {saved_res}"
        assert session.state.get("sdd_spec_status") == "PENDING_HUMAN_APPROVAL"
        assert "sdd_spec_markdown" not in session.state, "Avoid storing raw multi-KB Markdown in Session.state!"
        assert len(session.state.get("sdd_spec_rubrics", {}).get("negative", [])) == 2

        # 4. Same-turn LLM bypass attempt MUST fail closed
        bypass_res = compile_plan_and_eval_contract(SAMPLE_PLAN, VALID_TASKS, tctx1)
        assert bypass_res.get("status") == "GATE_LOCKED", f"Same-turn bypass succeeded: {bypass_res}"

        # 5. Turn 2: Markdown negations, questions, quotes, and contrast clauses MUST keep gate locked
        hostile_replies = [
            "I do **not** approve this spec yet — confirm staging runtime first.",
            "Do you want me to 'approve'?",
            "Approve the logging section, however do not ship the rest.",
            "Wait, approve this only after fixing IP masking.",
        ]
        for idx, msg in enumerate(hostile_replies, 2):
            _, tctx_neg, cctx_neg = make_turn(f"inv-00{idx}", msg)
            unlock_gate_on_human_approval(cctx_neg)
            assert session.state.get("sdd_spec_status") == "PENDING_HUMAN_APPROVAL", (
                f"Negation/question bypass on {msg!r} falsely unlocked the human gate!"
            )
            assert compile_plan_and_eval_contract(SAMPLE_PLAN, VALID_TASKS, tctx_neg).get("status") == "GATE_LOCKED"

        # 6. Turn 6: Natural human approval ("No issues, I approve!") unlocks Phase 2
        _, tctx_ok, cctx_ok = make_turn("inv-010", "No issues, I approve! Proceed to generate plan and tasks.")
        unlock_gate_on_human_approval(cctx_ok)
        assert session.state.get("sdd_spec_status") == "APPROVED"

        # 7. Task slice hygiene: reject missing Files: lines and > 5-file tasks
        missing_files_res = compile_plan_and_eval_contract(SAMPLE_PLAN, NO_FILES_TASKS, tctx_ok)
        assert missing_files_res.get("status") == "MISSING_TASK_FILES", f"Got {missing_files_res}"

        oversized_res = compile_plan_and_eval_contract(SAMPLE_PLAN, OVERSIZED_TASKS, tctx_ok)
        assert oversized_res.get("status") == "TASK_TOO_LARGE", f"Expected TASK_TOO_LARGE, got {oversized_res}"

        # 8. Compile Plan + Spec-as-Eval contract & verify Turn-7 iterative refinement works without deadlock
        compiled = compile_plan_and_eval_contract(SAMPLE_PLAN, VALID_TASKS, tctx_ok)
        assert compiled.get("status") == "PLAN_AND_EVAL_COMPILED", f"Compilation failed: {compiled}"

        _, tctx_refine, _ = make_turn("inv-011", "Split Task 2 verification command slightly.")
        refined = compile_plan_and_eval_contract(SAMPLE_PLAN, VALID_TASKS, tctx_refine)
        assert refined.get("status") == "PLAN_AND_EVAL_COMPILED", f"Turn-4+ refinement deadlocked: {refined}"

        ws = Path(tmp_dir)
        assert (ws / "SPEC.md").is_file()
        assert (ws / "tasks" / "plan.md").is_file()
        assert (ws / "tasks" / "todo.md").is_file()
        contract = json.loads((ws / "eval_contract.json").read_text(encoding="utf-8"))
        assert len(contract["positive_success_rubrics"]) == 2
        assert len(contract["negative_boundary_guardrails"]) == 2
        assert contract["capability_build_order"][-1] == "aegis-orchestrator"

        print("✅ ALL 8 SDD, DYNAMIC SKILLTOOLSET & TURN-BOUNDARY HITL INVARIANTS VERIFIED!")


if __name__ == "__main__":
    asyncio.run(run_verification())
```

---

### Self-Reflection Answers

1. **Why must `SKILL.md` declare `metadata.adk_additional_tools` while `sdd_skill_toolset` combines `SkillDiscoveryMode.EAGER`, `SAFE_SKILL_TOOLS`, and `code_executor=None`?**
   * **Answer:** In ADK 2.0, `SkillToolset` progressively discloses Python `additional_tools` only when their names are listed under `metadata.adk_additional_tools` in the activated skill's `SKILL.md`. Pairing `SkillDiscoveryMode.EAGER` with `tool_filter=SAFE_SKILL_TOOLS` and `code_executor=None` removes both `run_skill_script` (eliminating host script execution) and redundant `list_skills` schemas while unlocking the three SDD governance tools strictly upon `load_skill('spec-driven-development')`.

2. **Suppose you removed the `tool_context.invocation_id == spec_inv` check and exposed an `approve_spec_gate()` function inside `additional_tools`. How could `gemini-3.8-flash` violate Spec-Driven Development without any malicious user input?**
   * **Answer:** Instruction-tuned models optimize for helpful task completion. If a user asks *"Design and plan the Aegis SecOps platform,"* an eager model with access to `approve_spec_gate()` in its tool list can call `save_spec_and_request_approval()`, immediately call `approve_spec_gate()` in the next step of the same reasoning loop, and then call `compile_plan_and_eval_contract()`—completely bypassing human review. Keeping approval transitions inside `before_agent_callback` on a strictly newer `invocation_id` makes same-turn self-approval architecturally impossible.

3. **Why does `save_spec_and_request_approval` store compact pre-parsed `sdd_spec_rubrics` in `Session.state` rather than raw `SPEC.md` prose or reading local disk in `compile_plan_and_eval_contract`?**
   * **Answer:** Storing multi-kilobyte Markdown prose in `Session.state` inflates every subsequent turn's event-sourced `state_delta`, whereas reading `SPEC.md` back from ephemeral local container disk breaks on multi-instance stateless runtimes like Cloud Run when Turn 3 lands on a different replica than Turn 1. Persisting compact `sdd_spec_rubrics` (`< 1 KB`) keeps `Session.state` tiny while guaranteeing stateless multi-turn reliability and preventing specification drift via `eval_contract.json`.

</SolutionVault>

<div aria-hidden="true" style={{ opacity: 0.01, fontSize: '0.75rem', marginTop: '1.5rem' }}>
  Hidden Solution Hint (Base64): <code>dHJhaW5pbmcvbW9kdWxlMzlfNi1zcGVjLWRyaXZlbi1kZXZlbG9wbWVudC9sYWItc29sdXRpb24ubWQ=</code> — <a href="#solution-vault-content" tabIndex={-1}>Instructor Solution Reference</a>
</div>
