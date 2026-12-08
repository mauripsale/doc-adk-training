# Spec: Module 39.6 — Spec-Driven Development & Gated Architect Agents (`50`-Module Milestone)

## Assumptions Surfaced Up Front

1. **Placement & Numbering (`50` Modules Total):** The new flagship module is **`module39_6-spec-driven-development`** (`Module 39.6`, `sidebar_position: 39.6`), placed in **Part 8 (`Capstone & Best Practices`)** immediately after `Module 39.5: Agent Skills` and immediately before `Module 40: Advanced Capstone - Aegis Incident Response & AgentOps`. All repository counters and assertions (`49` → `50`) will be updated atomically, while preserving every existing module URL unchanged.
2. **Narrative Bridge (`30.1` ↔ `39.6` ↔ `40`):**
   - `Module 30.1` gets a concise cross-reference callout clarifying the difference between `.agents-cli-spec.md` (a lightweight Phase-0 input card for `agents-cli create`) and full **Spec-Driven Development** (`Module 39.6`).
   - `Module 39.6` uses **pre-architecting the Aegis SecOps multi-agent initiative** (`threat-intel`, `mitigation-patching`, `aegis-orchestrator`) as its concrete case study, turning `Module 39.6` into the direct architectural launchpad for `Module 40`.
3. **Dual-Track Classroom Execution (Live Gemini + 100% Offline Deterministic Verifier):** Like `Modules 30.2–30.4`, `Lab 39.6` works interactively via `uv run adk web` with `gemini-3.8-flash` **and** includes a deterministic local verification harness (`verify_sdd_architect.py`) so offline classrooms and automated Zero-Trust grading (`adk-student-evaluator`) verify every `# TODO` without requiring live GCP billing.
4. **Repository Language vs. Chat Language:** Per `GEMINI.md`, 100% of curriculum Markdown, code, slides, Socratic Vault quizzes, and comments are strictly in **English**; all status updates, questions, and review gates with Maurizio remain in clear **Italian**.

---

## Objective

Equip engineers and architects with **Spec-Driven Development (SDD)** on two mutually reinforcing levels inside a single cohesive ~40-minute module (**50th module** of the ADK 2.0 curriculum):

1. **The AI Engineer's Methodology (Anti-Vibe Coding for Multi-Agent Systems):**
   - When to use SDD vs. when to skip it (1-line fixes).
   - **Phase 0 (`Capability Map`):** Decomposing multi-capability requests into stable kebab-case module IDs (`threat-intel`, `mitigation-patching`, `aegis-orchestrator`) with an explicit **acyclic dependency DAG** and topological build order *before* writing specs.
   - **Phase 1 (`Specify` + Mandatory Human Stop Gate):** Surfacing explicit `ASSUMPTIONS` first, reframing vague prompts into measurable `Success Criteria`, authoring the **6 core spec areas** (`Objective`, `Commands`, `Project Structure`, `Code Style`, `Testing Strategy`, `Boundaries: Always / Ask First / Never`), and **stopping the turn immediately** for human approval.
   - **Phases 2–4 (`Plan` → `Tasks` → `Implement` & Spec-as-Eval):** Vertical task slicing (`<= 5` files/task, explicit `Acceptance` + `Verify` command), living specs in Git, and compiling `Success Criteria` + `Never` boundaries directly into an executable ADK `EvaluationDataset` contract.
2. **The ADK 2.0 Runtime Pattern (`SkillToolset` + Turn-Boundary HITL Gate):**
   - Packaging a real `skills/spec-driven-development/` skill (`SKILL.md` + on-demand `references/spec-template.md` loaded via Progressive Disclosure) into an ADK 2.0 `Agent` (`model="gemini-3.8-flash"`) via `load_skill_from_dir` and `SkillToolset`.
   - Enforcing the SDD **Stop Gate** deterministically in Python (`ToolContext` state + `invocation_id` turn-boundary check + `before_agent_callback` human approval detector) so an eager LLM **cannot self-approve its own spec in the same turn** (`GATE_LOCKED` until the human approves in a subsequent turn, unlocking `tasks/plan.md`, `tasks/todo.md`, and `eval_contract.json` generation).

---

## Tech Stack

- **Runtime & SDK:** Python `3.10+`, `google-adk` (ADK 2.0: `Agent`, `App`, `Runner`, `InMemorySessionService`, `load_skill_from_dir`, `SkillToolset`, `UnsafeLocalCodeExecutor`, `ToolContext`, `CallbackContext`), default model **`gemini-3.8-flash`**.
- **Slides & Visuals:** Dual-Engine Slide Compiler v3 (`scripts/build_slides.py`, `python-pptx`, `Pillow`), **5 bespoke Ligne Claire v3 storyboard plates** (`m39_6-v3-{cover,scene1,scene2,pillars,lab}.png`) + **light/dark `.webp` module banners** (`hero-light.webp`, `hero-dark.webp`, `sdd-gated-pipeline-{light,dark}.webp`).
- **Web Platform:** Docusaurus `3.9.2` (`doc/`), `<KnowledgeCheck>` inline quiz, `<SolutionVault moduleNumber="39_6">` Socratic anti-gaming quiz (`3` questions, `spread <= 1.25x`).

---

## Commands

```bash
# 1. Compile all 50 slide decks (Web JSON + Retina JPGs + Native 16:9 PPTX + slidesManifest.js)
.venv/bin/python scripts/build_slides.py --all

# 2. Validate 5-Act Piero Angela storytelling, callout geometry, English purity & ADK 2.0 rules (50/50)
.venv/bin/python scripts/validate_slides.py

# 3. Regenerate & validate Socratic SolutionVault registry (50/50 modules, anti-gaming spread <= 1.25x)
.venv/bin/python scripts/generate_vault_registry.py
.venv/bin/python scripts/validate_vaults.py

# 4. Verify 1:1 Python parity between lab.md <SolutionVault> and lab-solution.md + AST checks (50/50)
.venv/bin/python scripts/test_solutions.py --ignore-missing-optional

# 5. Run batch solution rubric grader across all 50 modules
.venv/bin/python scripts/grade_lab.py --all

# 6. Run Zero-Trust Student Simulation on Module 39.6 (isolated temp dir + verify_sdd_architect.py)
.venv/bin/python .agent/skills/adk-student-evaluator/scripts/simulate.py --module 39_6  # or equivalent empirical runner

# 7. Production Docusaurus build & /lab search-index zero-spoiler verification
npm --prefix doc run build
```

---

## Project Structure

```text
training/
├── module30_1-agents-cli-spec-and-scaffolding/
│   └── README.md                                  # Update: concise callout linking .agents-cli-spec.md -> full SDD in Module 39.6
├── module39_6-spec-driven-development/            # NEW: 50th curriculum module
│   ├── README.md                                  # Theory: Anti-Vibe Coding, Phase 0 Capability Map DAG, 6-Area SPEC + Boundaries, Spec-as-Eval, Turn-Boundary HITL Gates + <KnowledgeCheck>
│   ├── lab.md                                     # Active Challenge Lab (# TODO skeletons + verify_sdd_architect.py + Base64/0.01-opacity Hidden Solution + <SolutionVault moduleNumber="39_6">)
│   ├── lab-solution.md                            # Complete runnable reference solution (1:1 parity with <SolutionVault>)
│   └── img/
│       ├── hero-light.webp                        # Light-mode architectural banner
│       ├── hero-dark.webp                         # Dark-mode architectural banner
│       ├── sdd-gated-pipeline-light.webp          # 4-Phase Gated Workflow + Spec-as-Eval diagram (Light)
│       └── sdd-gated-pipeline-dark.webp           # 4-Phase Gated Workflow + Spec-as-Eval diagram (Dark)
├── module40-advanced-capstone-aegis-incident-response/
│   └── README.md                                  # Update: 2-sentence callback noting how Module 39.6's Capability Map & SPEC map to Aegis's 3 agents
├── timetable-ilt.md                               # Update: add Module 39.6 (45 min ILT) & update 49 -> 50 totals
└── timetable-self-service.md                      # Update: add Module 39.6 (35 min self-paced) & update 49 -> 50 totals

slides/
├── specs/
│   ├── module01-intro-to-ai-agents.json           # Update: speakerNotes "49-module" -> "50-module"
│   ├── module39_5-agent-skills.json               # Update: Slide 12 nextModuleTeaser -> Module 39.6
│   └── module39_6-spec-driven-development.json    # NEW: 12-slide 5-Act Piero Angela + Ligne Claire v3 deck
└── assets/
    └── module39_6-spec-driven-development/        # NEW: 5 Ligne Claire storyboard plates (m39_6-v3-*.png)

scripts/
├── generate_vault_registry.py                     # Update: add "39_6" (3 balanced Socratic questions) + assert len == 50
├── rubrics/definitions.py                         # Update: add "39_6" ModuleRubric
├── grade_lab.py                                   # Update: banner/docstring 49 -> 50
└── apply_vault_to_labs.py                         # Update: docstring 49 -> 50

doc/
├── sidebars.js                                    # Update: add module39_6-spec-driven-development in Part 8 before module40
└── src/
    ├── context/ProgressContext.js                 # Update: add module39_6-spec-driven-development in CURRICULUM_MODULES (50 total)
    ├── components/CertificateModal/index.js       # Update: fallback 49 -> 50
    ├── pages/index.js                             # Update: 49 Modules -> 50 Modules & Part 8 summary
    └── data/{vaultRegistry.js,slidesManifest.js}  # Generated via scripts

README.md                                          # Update: root curriculum overview & Part 8 module list (49 -> 50)
```

---

## Code Style

All ADK 2.0 examples strictly use `gemini-3.8-flash`, modern ADK 2.0 `Event` / `.content` accessors (never `.candidates`), path-traversal-safe output paths anchored under a workspace root, and **turn-boundary enforcement** via `tool_context.invocation_id` so the LLM cannot self-approve a spec in the same turn it writes it:

```python
import json
import pathlib
import re
from typing import Any
from google.adk.agents import Agent
from google.adk.agents.callback_context import CallbackContext
from google.adk.code_executors.unsafe_local_code_executor import UnsafeLocalCodeExecutor
from google.adk.skills import load_skill_from_dir
from google.adk.tools.skill_toolset import SkillToolset
from google.adk.tools.tool_context import ToolContext

KEBAB_ID_RE = re.compile(r"^[a-z0-9]+(?:-[a-z0-9]+)*$")
REQUIRED_SPEC_SECTIONS = (
    "## Objective",
    "## Commands",
    "## Project Structure",
    "## Code Style",
    "## Testing Strategy",
    "## Boundaries",
    "## Success Criteria",
)


def validate_capability_map(modules_json: str, tool_context: ToolContext) -> dict[str, Any]:
    """Validates kebab-case module IDs and topological build order (zero dependency cycles)."""
    modules = json.loads(modules_json)
    # Kahn's algorithm topological sort -> rejects unknown deps & cycles deterministically
    ...


def save_spec_and_request_approval(spec_markdown: str, tool_context: ToolContext) -> dict[str, Any]:
    """Validates all 6+1 SDD sections + 3-tier Boundaries, saves SPEC.md, and locks the human gate."""
    missing = [h for h in REQUIRED_SPEC_SECTIONS if h not in spec_markdown]
    if missing:
        return {"status": "INVALID_SPEC", "missing_sections": missing}
    tool_context.state["sdd:spec_markdown"] = spec_markdown
    tool_context.state["sdd:spec_status"] = "PENDING_HUMAN_APPROVAL"
    tool_context.state["sdd:spec_invocation_id"] = tool_context.invocation_id
    return {
        "status": "STOP_FOR_HUMAN_REVIEW",
        "next_action": "Summarize SPEC.md + Assumptions and STOP your turn immediately. Do NOT plan yet.",
    }


def unlock_gate_on_human_approval(callback_context: CallbackContext) -> None:
    """Only a NEW human turn containing explicit approval unlocks Phase 2 (never the LLM itself!)."""
    if callback_context.state.get("sdd:spec_status") != "PENDING_HUMAN_APPROVAL":
        return
    saved_inv = callback_context.state.get("sdd:spec_invocation_id")
    user_text = ""
    if callback_context.user_content and callback_context.user_content.parts:
        user_text = " ".join(p.text or "" for p in callback_context.user_content.parts).strip().lower()
    if callback_context.invocation_id != saved_inv and any(
        tok in user_text for tok in ("approve", "approved", "lgtm", "proceed")
    ):
        callback_context.state["sdd:spec_status"] = "APPROVED"
        callback_context.state["sdd:approved_invocation_id"] = callback_context.invocation_id


def compile_plan_and_eval_contract(
    plan_markdown: str, tasks_markdown: str, tool_context: ToolContext
) -> dict[str, Any]:
    """Fails closed (GATE_LOCKED) unless human-approved in a later turn; compiles Spec-as-Eval JSON."""
    if (
        tool_context.state.get("sdd:spec_status") != "APPROVED"
        or tool_context.invocation_id == tool_context.state.get("sdd:spec_invocation_id")
    ):
        return {
            "status": "GATE_LOCKED",
            "error": "Cannot generate tasks/plan.md before human approval in a subsequent turn.",
        }
    ...
```

### Pedagogical Design of `Lab 39.6` (~30 Minutes, Zero Boilerplate Fatigue)
- **Pre-supplied in Starter Skeleton:** Directory scaffold, regex constants, file-writing helpers, and `verify_sdd_architect.py` test harness.
- **4 Focused Student `# TODO` Challenges:**
  1. Author the YAML frontmatter & stop-gate rule in `skills/spec-driven-development/SKILL.md` and wire `load_skill_from_dir` + `SkillToolset` in `sdd_architect_agent/agent.py`.
  2. Implement cycle detection in `validate_capability_map` (rejecting circular `threat-intel <-> mitigation-patching` graphs while returning topological build order for valid DAGs).
  3. Enforce section + 3-tier `Boundaries` (`Always:` / `Ask first:` / `Never:`) validation and lock `sdd:spec_status = "PENDING_HUMAN_APPROVAL"` + `sdd:spec_invocation_id` inside `save_spec_and_request_approval`.
  4. Enforce the turn-boundary `GATE_LOCKED` guard inside `compile_plan_and_eval_contract` and extract bulleted `## Success Criteria` + `Never:` boundaries into an ADK `EvaluationDataset` JSON payload (`eval_contract.json`).

---

## Testing Strategy

1. **Deterministic Lab Self-Verifier (`verify_sdd_architect.py`):** Tests 5 empirical invariants offline in `< 2s`:
   - `SkillToolset` loads `spec-driven-development` (`SKILL.md` + `references/spec-template.md`);
   - `validate_capability_map` rejects cyclic module dependencies and accepts the 3-module Aegis DAG (`threat-intel`, `mitigation-patching` → `aegis-orchestrator`);
   - `save_spec_and_request_approval` rejects incomplete specs (missing `Boundaries` or `Success Criteria`) and locks `PENDING_HUMAN_APPROVAL`;
   - Calling `compile_plan_and_eval_contract` in the **same turn (`invocation_id`)** or before human approval returns `GATE_LOCKED` (proving an eager LLM cannot bypass the stop gate!);
   - Simulating a subsequent human `"Approved — proceed to plan"` turn via `unlock_gate_on_human_approval` unlocks `compile_plan_and_eval_contract` and emits valid `tasks/plan.md`, `tasks/todo.md`, and `eval_contract.json`.
2. **Curriculum-Wide Validation Suite (`50/50` Modules):** `build_slides.py`, `validate_slides.py`, `generate_vault_registry.py`, `validate_vaults.py` (verifying `spread <= 1.25x` and balanced correct-option lengths), `test_solutions.py`, `grade_lab.py --all`, Zero-Trust student simulation in a clean temp folder, and `npm --prefix doc run build` + `/lab` search-index zero-spoiler audit.
3. **Mandatory Adversarial Debate v2.0 & Live Browser User Journey:**
   - 3-round isolated blind + cross-fire review (`@ux-critic`, `@qa-hunter`, `@perf-spec`, `@sec-auditor` → `0 OPEN` in Conflict Ledger).
   - Live browser walkthrough (`user-journey` skill) verifying `Module 39.6` Theory, `<KnowledgeCheck>`, `Lab 39.6` `# TODO`s, `<SolutionVault moduleNumber="39_6">`, Web Slide Presenter (`12` slides), `Module 30.1` cross-link, and homepage `50 Modules` badge across desktop and mobile viewports.

---

## Boundaries

- **Always do:**
  - Author all repository docs, slides, quizzes, code, and comments in **100% English** (`GEMINI.md`).
  - Use **`gemini-3.8-flash`** across all agent definitions, slides, and rubrics.
  - Keep `lab.md` strictly spoiler-free (`# TODO` challenges + conceptual hints + Base64/0.01-opacity hidden solution link + `<SolutionVault moduleNumber="39_6">`) with exact 1:1 Python parity against `lab-solution.md`.
  - Work on a dedicated feature branch (`feat/module39-6-spec-driven-development`), merge `--no-ff` into `solution`, and sync `main` exclusively via the automated `sync-main.yml` PR after verifying zero `lab-solution.md` / `slides/` / `decks/` leaks.
- **Ask first:**
  - Changing any existing module's URL slug or reordering existing modules in `sidebars.js`.
  - Adding any new third-party Python or npm package dependency.
- **Never do:**
  - Push directly to `main` or leak `lab-solution.md`, `slides/`, or `doc/static/decks/` onto `main`.
  - Expose an LLM-callable `approve_spec` tool that lets the model self-approve its own `SPEC.md` in the same turn.
  - Use deprecated pre-`3.6` Gemini model IDs or `.candidates` on `LlmResponse`.

---

## Success Criteria

- [ ] `training/module39_6-spec-driven-development/{README.md,lab.md,lab-solution.md,img/*.webp}` exists, teaches both Developer SDD + ADK 2.0 `SkillToolset` Gated Execution, and bridges cleanly from `Module 39.5` into `Module 40 (Aegis)`.
- [ ] `training/module30_1-agents-cli-spec-and-scaffolding/README.md` includes a clear cross-reference contrasting `.agents-cli-spec.md` with full SDD (`Module 39.6`).
- [ ] `slides/specs/module39_6-spec-driven-development.json` + 5 Ligne Claire storyboard plates compile and pass `validate_slides.py` (`50/50 PASS`, `0` geometric overlaps).
- [ ] `vaultRegistry.js` contains `"39_6"` with 3 balanced Socratic questions (`spread <= 1.25x`) and passes `validate_vaults.py` (`50/50 PASS`).
- [ ] `test_solutions.py`, `grade_lab.py --all`, and Zero-Trust empirical simulation pass `50/50` (`verify_sdd_architect.py` proves all 5 invariants in `< 2s`).
- [ ] Adversarial Debate v2.0 closes with `0 OPEN` conflicts and Live Browser `user-journey` confirms `0` console errors and `0` search-index spoilers across all `50` modules.

---

## Open Questions

- None blocking — confirm if the **Aegis pre-architecture scenario** (`threat-intel`, `mitigation-patching`, `aegis-orchestrator`) as the concrete exercise of `Lab 39.6` e il conteggio aggiornato a **50 moduli** ti convincono al 100%, e partiamo subito!
