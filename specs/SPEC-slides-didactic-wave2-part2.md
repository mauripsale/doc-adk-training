# Spec: Didactic Classroom Slide Redesign — Wave 2 (`Part 2: Tools & Capabilities`, `Modules 09–16`)

**Capability Map Trace:** Implements `wave-2-part2-tools` (`depends_on: wave-1-part1-foundations`, completed in `5247bdb2`).

---

## Assumptions Surfaced Up Front (Wave 2: `Modules 09–16`)

1. **Slides-Only Scope (Zero Lab / Theory / Rubric Churn):** Only `slides/specs/module09..16-*.json`, `doc/src/data/slidesManifest.js`, and their compiled `doc/static/decks/adk-*-module09..16-*.{json,pptx}` bundles are modified. All `training/module09..16-*/{README.md,lab.md,lab-solution.md}`, `vaultRegistry.js`, and `scripts/rubrics/definitions.py` remain **100% untouched**.
2. **Existing 40 Ligne Claire Plates Preserved + Margin-Safe Callouts:** All **40 existing PNG plates** (`5` per module × `8` modules in `slides/assets/module09..16-*/`) are visually inspected before placing `imageCallouts` (`x ∈ [0.20, 0.80]`, top/bottom safe bands `y ∈ [0.10, 0.16]` or `[0.84, 0.88]`, labels `<= 20` chars) so clamped `.calloutPill` badges never cover faces or key props.
3. **Plain Classroom English + 100% Non-Spoiler Parallel Walkthroughs:** Every slide replaces dense jargon with everyday developer English, an honest **"When NOT to use vs. When to use"** filter, and concrete ADK 2.0 Python/OpenAPI/CLI walkthroughs using **parallel domains** (never leaking exact `lab-solution.md` `TODO` implementations, while keeping `lab_briefing` `workspacePath`, commands, and `TODO` steps 100% aligned with each `lab.md`).
4. **Zero-Freeze 3-Part Teleprompter (`0px` Scroll at `18px`):**
   - Standard slides: `**OPENING HOOK:**` → `**POINT AT SCREEN:**` (`2–3` crisp bullets) → `**NEXT SLIDE BRIDGE:**` (`52–85` words total).
   - `ask_the_class` slides: `**OPENING HOOK:**` → `**FACILITATION CUE (Wait 15s • Keys 1–4 mark votes • Press Space to reveal):**` → `**NEXT SLIDE BRIDGE:**` (`44–53` words total so `.answerCheatBox` + notes co-fit with generous headroom).
   - Final `debrief` slide: `**OPENING HOOK:**` → `**WRAP-UP CUE:**` (`50–78` words total).
5. **Selective Per-Module Compilation (`--module`):** Compile strictly `module09` through `module16` via `scripts/build_slides.py --module <slug>` so `module01..08` and `module17..50` `.pptx` binaries experience **zero ZIP timestamp churn**.

---

## Objective

Redesign all **8 slide decks of `Part 2: Tools & Capabilities` (`Modules 09–16`, ~96 slides)** so an instructor can present Day 2 of the ADK 2.0 curriculum live in class with effortless clarity—explaining how agents safely read live data, call custom Python/OpenAPI/third-party tools, pause for human approval, and persist sessions in Firestore without ever stalling on a slide or scrolling speaker notes.

### Wave 2 Module-by-Module Didactic Classroom Arc (`Modules 09–16`)

| Mod | Spec File | Plain-Language Classroom Story & Non-Spoiler ADK 2.0 Walkthroughs (`12` Slides Each) |
| :---: | :--- | :--- |
| **`09`** | `module09-intro-to-tools.json` | **Giving Your Agent Hands (`Tools` & Function Calling):** Why even the smartest model guesses today's prices or news without tools → **when NOT to add a tool** vs when you need one → how Function Calling actually works (`Gemini emits FunctionCall JSON → ADK runs Python → feeds FunctionResponse back`) → tour of ADK's 3 tool families (`google_search`, custom Python functions, OpenAPI/MCP) → Lab 09 Researcher Agent (`google_search`). |
| **`10`** | `module10-intro-custom-function-tools.json` | **Writing Clean Custom Python Function Tools:** How ADK turns a normal Python function into a tool automatically → why **type hints + clear docstrings** are the actual prompt Gemini reads (and why **never to put default values or vague `Any` args**) → returning structured `{"status": "success" | "error", ...}` dicts instead of crashing with uncaught exceptions → clean `tools/` package layout → Lab 10 Calculator Agent. |
| **`11`** | `module11-advanced-function-tools.json` | **Stateful Tools (`ToolContext`) & Destructive-Action Confirmations:** How tools read and write memory across turns via `tool_context: ToolContext` (`tool_context.state[...]`, hidden automatically from Gemini's schema!) → protecting dangerous tools (`delete`, `clear`, `refund`) with `FunctionTool(func=..., require_confirmation=True)` → Lab 11 Stateful Memory Agent (`clear_memory` confirmation). |
| **`12`** | `module12-openapi-tools.json` | **Connecting REST APIs Automatically with `OpenAPIToolset`:** Why hand-writing 25 `requests.get()` wrapper functions wastes days → feeding an OpenAPI v3 JSON/YAML spec into `OpenAPIToolset` → why **`operationId` and parameter descriptions** make or break tool selection → wiring API key / OAuth auth cleanly → Lab 12 Global Market Analyst. |
| **`13`** | `module13-built-in-tools-grounding.json` | **Built-In Google Tools, Grounding & The `AgentTool` Pattern:** Using `google_search` and `VertexAiSearchTool` to ground answers in real sources → **the #1 ADK Grounding Rule:** why built-in `google_search` cannot sit in the same `tools=[...]` list alongside custom Python functions on a single `Agent`, and how wrapping a specialist inside **`AgentTool(agent=...)`** solves it cleanly → Lab 13 Research Assistant. |
| **`14`** | `module14-tool-context.json` | **Dynamic Actions & Conditional Human-in-the-Loop (`ToolContext.actions`):** Going beyond static `require_confirmation=True` → inspecting amounts/risk inside Python (`if amount > 1000: tool_context.request_confirmation(...)`) → triggering `tool_context.actions.transfer_to_agent` and `escalate` from inside a tool → Lab 14 Secure Finance Agent with HITL & Supervisor escalation. |
| **`15`** | `module15-firestore-persistence.json` | **Surviving Server Restarts — Custom Persistence with Firestore:** Why `InMemorySessionService` loses every customer chat on deploy or restart → how ADK's `BaseSessionService` contract works (`create_session`, `get_session`, `append_event` state deltas) → mapping ADK sessions & events cleanly to Google Cloud **Firestore** documents → Lab 15 Custom `FirestoreSessionService`. |
| **`16`** | `module16-third-party-tools.json` | **Plugging In Ecosystem Tools (`LangchainTool` & `CrewaiTool`):** When to reuse an existing community connector vs writing 10 lines of plain Python → wrapping LangChain / CrewAI tools with `LangchainTool(...)` and `CrewaiTool(...)` → real-world production gotchas (custom `User-Agent` headers for Wikimedia/APIs, dependency pinning) → Lab 16 LangChain Wikipedia Agent. |

---

## Tech Stack

- **Dual-Engine Slide Compiler v3:** `scripts/build_slides.py` + `scripts/validate_slides.py` (`python-pptx`, `Pillow`, native `python` / `bash` / `markdown` syntax highlighting in both `SlideCanvas.js` and OpenXML `.pptx`).
- **Existing Visual Assets:** `slides/assets/module09-intro-to-tools/` .. `slides/assets/module16-third-party-tools/` (`40` Ligne Claire PNG plates).
- **Web Presenter & Teleprompter Console:** `doc/src/pages/presenter.js` + `doc/src/components/SlidePresenter/`.

---

## Commands

```bash
# 1. Compile ONLY the 8 redesigned Part 2 decks (zero binary churn on module01..08 and module17..50)
for m in \
  module09-intro-to-tools \
  module10-intro-custom-function-tools \
  module11-advanced-function-tools \
  module12-openapi-tools \
  module13-built-in-tools-grounding \
  module14-tool-context \
  module15-firestore-persistence \
  module16-third-party-tools; do
  .venv/bin/python scripts/build_slides.py --module "$m"
done

# 2. Run full 50-module slide, vault, solution, and rubric validators
.venv/bin/python scripts/validate_slides.py
.venv/bin/python scripts/validate_vaults.py
.venv/bin/python scripts/test_solutions.py --ignore-missing-optional
.venv/bin/python scripts/grade_lab.py --all

# 3. Build production Docusaurus bundle & verify zero speakerNotes leak
npm --prefix doc run build
! grep -rn "speakerNotes" doc/build/assets/js/
```

---

## Project Structure

```text
specs/SPEC-slides-didactic-wave2-part2.md                        → Approved Wave 2 specification
slides/specs/module09-intro-to-tools.json                        → Redesigned plain-language deck + 3-part teleprompter
slides/specs/module10-intro-custom-function-tools.json           → Redesigned plain-language deck + 3-part teleprompter
slides/specs/module11-advanced-function-tools.json               → Redesigned plain-language deck + 3-part teleprompter
slides/specs/module12-openapi-tools.json                         → Redesigned plain-language deck + 3-part teleprompter
slides/specs/module13-built-in-tools-grounding.json              → Redesigned plain-language deck + 3-part teleprompter
slides/specs/module14-tool-context.json                          → Redesigned plain-language deck + 3-part teleprompter
slides/specs/module15-firestore-persistence.json                 → Redesigned plain-language deck + 3-part teleprompter
slides/specs/module16-third-party-tools.json                     → Redesigned plain-language deck + 3-part teleprompter
doc/static/decks/adk-*-module09..16-*.{json,pptx}                → Recompiled Web & PowerPoint/Google Slides bundles
```

---

## Code Style (Slide & Teleprompter Standard)

```json
{
  "id": "m10-07-code-tool-contract",
  "archetype": "code_spotlight",
  "subtitlePill": "Act III • Python Walkthrough 1 / 2",
  "title": "How Gemini Reads Your Python Function Signature",
  "narrativeLead": "Notice how **type hints, a crisp docstring, and a structured `dict` return** turn plain Python into a self-describing ADK tool.",
  "filename": "shipping_helper/tools/rates.py",
  "language": "python",
  "code": "def lookup_shipping_fee(country_code: str, weight_kg: float) -> dict:\n    \"\"\"Return express shipping fee in EUR for a 2-letter ISO country.\n\n    Args:\n        country_code: Two-letter ISO code such as 'IT' or 'DE'.\n        weight_kg: Positive parcel weight in kilograms.\n    \"\"\"\n    if weight_kg <= 0:\n        return {\"status\": \"error\", \"message\": \"weight_kg must be > 0\"}\n    fee = round(6.50 + weight_kg * 2.20, 2)\n    return {\"status\": \"success\", \"country\": country_code, \"eur\": fee}",
  "spotlightSteps": [
    {
      "lines": [1, 7],
      "label": "1. Type Hints + Docstring = Gemini's Tool Manual",
      "caption": "ADK inspects **`country_code: str`**, **`weight_kg: float`**, and your **`Args:` docstring** to build the schema automatically."
    },
    {
      "lines": [8, 11],
      "label": "2. Return Structured Dicts Instead of Crashing",
      "caption": "Returning **`{\"status\": \"error\", ...}`** lets `gemini-3.8-flash` read what went wrong and self-correct cleanly."
    }
  ],
  "speakerNotes": "**OPENING HOOK:** \"Here is the secret of ADK tools: your Python docstring IS the prompt Gemini reads!\"\n\n**POINT AT SCREEN (Press Space or ↓ for Steps 1 → 2):**\n• **Lines 1–7:** Type hints and `Args:` tell `gemini-3.8-flash` exact parameter names and formats.\n• **Lines 8–11:** Return a clean `status` dictionary on bad inputs instead of crashing Python.\n\n**NEXT SLIDE BRIDGE:** \"Now let's wire this function into `root_agent` inside `agent.py`!\""
}
```

---

## Testing Strategy

1. **Visual Plate Callout Inspection (`40/40` PNGs):** Inspect every Ligne Claire PNG in `slides/assets/module09..16-*/` before finalizing `imageCallouts` coordinates (`x ∈ [0.20, 0.80]`, `<= 20` chars, zero face/subject occlusion).
2. **ADK 2.0 Source Verification (`.venv` Zero-Trust Check):** Cross-check every ADK symbol (`FunctionTool`, `ToolContext`, `OpenAPIToolset`, `google_search`, `AgentTool`, `EventActions`, `BaseSessionService`, `LangchainTool`) against installed `.venv` `google.adk` source and each module's `lab.md` / `lab-solution.md`.
3. **Automated Suite (`50/50 PASS`):** `validate_slides.py` (`3–20` code lines, `<= 76` chars/line, Python AST parse, `gemini-3.8-flash`, zero `.candidates`, 100% English, PPTX geometry), `validate_vaults.py`, `test_solutions.py --ignore-missing-optional`, `grade_lab.py --all`, and `npm --prefix doc run build`.
4. **3-Round Adversarial Debate v2.0 (`0 OPEN`) + Live Browser `user-journey` (`1440x900`, `18px` Font):** Programmatically verify **`0px` vertical scroll overflow** across **100% of slides in `Modules 09–16`** (including all 8 `ask_the_class` slides), **`0px` horizontal clipping**, `40/40` loaded PNGs, `0` console errors, and 5 live `1440x900` screenshots.

---

## Boundaries

- **Always:**
  - Work on a dedicated feature branch `feat/slides-didactic-wave2-part2` off `solution`.
  - Keep `README.md`, `lab.md`, `lab-solution.md`, `vaultRegistry.js`, and `scripts/rubrics/definitions.py` 100% untouched.
  - Compile only `module09..16` with `--module` so `git status` shows zero untouched `.pptx` churn.
  - Keep 100% of repository content in plain, clear **English** (`GEMINI.md`) and use `gemini-3.8-flash` everywhere.
- **Ask first:**
  - Regenerating or editing any `.png` illustration in `slides/assets/`.
  - Modifying `SlideCanvas.js` or `presenter.js` unless a genuine rendering bug is discovered.
- **Never:**
  - Leak exact `lab-solution.md` `TODO` code or answers before the lab (`#SEC` zero-spoiler rule).
  - Exceed `88` words on regular `speakerNotes` (`53` words on `ask_the_class`), `20` lines or `76` chars/line in `code_spotlight`, or omit leading/trailing numbering hygiene on `steps[].title` and `takeaways[].title`.
  - Push directly to `main`.

---

## Success Criteria

1. All **8** `slides/specs/module09..16-*.json` decks (~96 slides) deliver crystal-clear classroom storytelling, accurate ADK 2.0 APIs, spoiler-free parallel walkthroughs, margin-safe callouts on all 40 plates, and 3-part teleprompter notes.
2. All 5 validation & build gates pass `50/50` (`0` errors, `0` client `speakerNotes` leaks, `0` untouched `.pptx` churn).
3. Adversarial Debate v2.0 closes with `0 OPEN` items in the Conflict Ledger.
4. Live Chrome `user-journey` audit at `1440x900` (`18px` font) confirms **`0px` vertical scroll overflow** across **all `96/96` slides** of `Modules 09–16`, `0px` horizontal clipping, and UX score `>= 9.5/10`.

---

## Open Questions

- None — ready for your approval to execute **Wave 2 (`Part 2: Tools & Capabilities`, `Modules 09–16`)**.
