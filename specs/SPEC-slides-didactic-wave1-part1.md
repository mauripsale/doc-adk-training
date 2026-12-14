# Spec: Didactic Classroom Slide Redesign — 5-Wave Capability Map & Wave 1 (`Part 1: Foundations`, `Modules 01–08`)

## Phase 0: 5-Wave Capability Map (All 49 Remaining Slide Decks)

`Module 48` (`Spec-Driven Development`) established the golden classroom standard (`9.8/10` live UX, `0px` teleprompter scroll overflow). The remaining **49 slide decks (`588` slides)** are decomposed into **5 independently verifiable, zero-breakage waves**:

| Wave ID | Target Part(s) & Modules | Decks | Responsibility | Depends On |
| :--- | :--- | :---: | :--- | :--- |
| **`wave-1-part1-foundations`** *(This Spec)* | **Part 1: Foundations (`Modules 01–08`)** | **8** | Day-1 classroom foundations: AI Agents vs Chatbots, `uv`/Auth Setup, First Agent, `output_schema`/`output_key`, `LiteLlm` & Retries, `adk web`/`run`/`api_server`, `InMemoryRunner` & Events, Multimodal Vision | — |
| `wave-2-part2-tools` | **Part 2: Tools & Capabilities (`Modules 09–16`)** | **8** | Function tools, docstrings/schemas, `ToolContext`, OpenAPI, Grounding, HITL confirmations, Firestore persistence, third-party tools | `wave-1-part1-foundations` |
| `wave-3-part3-mas` | **Part 3: Multi-Agent Systems (`Modules 17–24`)** | **8** | `sub_agents`, collaboration modes, static/dynamic `@node` workflows, dict routing, cyclic loops, A2A, MAS decision milestone | `wave-2-part2-tools` |
| `wave-4-parts4-5-prod-mcp-ui` | **Part 4 & Part 5 (`Modules 25–34`)** | **10** | State/Memory, Artifacts, Evaluation, Callbacks, RAI Safety Plugins, Observability, MCP client/server, A2UI & Live Streaming | `wave-3-part3-mas` |
| `wave-5-parts6-8-ops-cloud-capstones` | **Part 6, Part 7 & Part 8 (`Modules 35–47, 49–50`)** | **15** | `google-agents-cli` lifecycle/GEPA/CI-CD/FinOps, Cloud Run/GKE/Agent Runtime/Gemini Enterprise, Best Practices/Plugins/Skills, and Capstones `49` & `50` *(skipping `48`, already complete)* | `wave-4-parts4-5-prod-mcp-ui` |

**Build Order:** `wave-1-part1-foundations` → `wave-2-part2-tools` → `wave-3-part3-mas` → `wave-4-parts4-5-prod-mcp-ui` → `wave-5-parts6-8-ops-cloud-capstones`

---

## Assumptions Surfaced Up Front (Wave 1: `Modules 01–08`)

1. **Slides-Only Scope (Zero Lab / Theory Churn):** Only `slides/specs/module01..08-*.json` and their compiled `doc/static/decks/adk-*-module01..08-*` outputs (`.json` + `.pptx`) are redesigned. All `training/module01..08-*/{README.md,lab.md,lab-solution.md}`, `vaultRegistry.js`, and `scripts/rubrics/definitions.py` remain **100% untouched**.
2. **Existing 40 Ligne Claire Plates Preserved + Margin-Safe Callouts:** All 40 existing illustrations (`5` per module × `8` modules in `slides/assets/module01..08-*/`) are visually inspected before placing `imageCallouts` `(x, y)` so dark callout pills sit in clean negative space and **never cover key visual subjects**.
3. **Plain, Everyday Classroom English (Zero Academic Poetry):** Replace ornate metaphors (*"Eloquence without agency..."*) and unexplained buzzwords with simple, concrete developer language: **what problem we hit in real work**, **when to use this ADK feature (and when NOT to)**, and **step-by-step walkthroughs of real files/commands/code** matching each module's actual lab.
4. **Zero-Freeze 3-Part Instructor Teleprompter (`0px` Scroll at `18px`):** Every slide's `speakerNotes` uses the exact scannable 3-block cue card structure:
   - `**OPENING HOOK:** "..."` (1 conversational sentence to grab the room)
   - `**POINT AT SCREEN:**` (or `**WRAP-UP CUE:**` on Slide 12/13) with `2–3` short `• **Cue:** ...` hanging-indent bullets (`<= 20` words each, including explicit action cues like `Press Space or ↓ for Steps 1 → 2 → 3` on `code_spotlight` and `hold up 1, 2, 3, or 4 fingers!` on `ask_the_class`)
   - `**NEXT SLIDE BRIDGE:** "..."` (1 smooth transition sentence into the next slide; omitted on final Debrief slide)
   - Total `speakerNotes` length strictly **55–95 words** so `.notesBody` in `/presenter` (`1440x900`, `18px` font) has **`0px` vertical scroll overflow** across all ~96–104 slides!

---

## Objective (Wave 1: `Part 1: Foundations`, `Modules 01–08`)

Transform all **8 Foundation slide decks (`Modules 01–08`)** into effortless, super-didactic live classroom presentations so Maurizio can walk into Day 1 of any corporate training or workshop, glance at `/presenter` for one second per slide, and explain every ADK 2.0 foundation concept in plain words with concrete on-screen examples.

### Wave 1 Module-by-Module Didactic Classroom Arc (`Modules 01–08`)

| Mod | Spec File | Plain-Language Classroom Story & Concrete On-Screen Walkthroughs (`12–13` Slides) |
| :---: | :--- | :--- |
| **`01`** | `module01-intro-to-ai-agents.json` | **Chatbot vs. AI Agent (And When You Actually Need One):** Why a plain LLM prompt is like a smart advisor locked behind glass → honest rule of thumb (*when a simple Python `if/else` or 1-shot prompt is enough vs when you need an agent*) → the 4-step loop (`Read Input → Think → Call Tool → Check Result`) → concrete walkthrough of a minimal ADK 2.0 `Agent` + `InMemoryRunner` in Python. |
| **`02`** | `module02-environment-setup.json` | **Zero-Headache ADK 2.0 Workspace Setup:** Why `"pip install"` into system Python breaks half the class → `uv` + `.venv` in 3 commands → concrete `.env` walkthrough (**AI Studio `GOOGLE_API_KEY`** vs **Google Cloud Vertex AI `GOOGLE_GENAI_USE_VERTEXAI=1`**) + `uvx google-agents-cli setup` → how to fix common `404 Model not found` and wrong-Python `PATH` errors in 30 seconds. |
| **`03`** | `module03-first-agent-echo.json` | **Your First Real Agent (`agent.py` + Parent-Folder Rule):** Why folder layout matters in ADK → live Markdown/tree walkthrough of `my_agent/__init__.py` + `my_agent/agent.py` + `.env` → line-by-line spotlight on `root_agent = Agent(model="gemini-3.8-flash", name=..., description=..., instruction=...)` → **the #1 classroom gotcha:** launching `adk web` from the **parent directory** (never inside `my_agent/`!). |
| **`04`** | `module04-agent-deep-dive.json` | **Reliable Instructions, `output_schema` & `output_key`:** Why vague `"Be helpful"` prompts produce random prose → the 3-part instruction recipe (`Role + Clear Rules + Fallback`) → `GenerateContentConfig` (`temperature` control) → live Python walkthrough of a Pydantic `BaseModel` (`output_schema`) + `output_key` saving structured JSON straight into `session.state`. |
| **`05`** | `module05-multi-model-litellm.json` | **Resilient Models, Retries & Multi-Model Routing (`LiteLlm`):** What happens when an API returns `429 Too Many Requests` during a live demo → configuring `Gemini` retry/backoff resilience → swapping or routing models via `LiteLlm` (`openai/...`, `anthropic/...`, Vertex endpoints) **without rewriting a single tool or workflow** + pinning clean dependency versions. |
| **`06`** | `module06-running-agents.json` | **Three Ways to Run & Inspect Your Agent (`run`, `web`, `api_server`):** Picking the right tool for the job → `adk run` for quick terminal checks → `adk web` as your X-ray debugger (inspecting tool calls, events, and state tabs live) → `adk api_server` + real `curl` `/run_sse` walkthrough showing how web/mobile frontends talk to ADK. |
| **`07`** | `module07-programmatic-execution.json` | **Running Agents Inside Real Python Apps (`App` & `InMemoryRunner`):** Moving beyond the CLI into your own FastAPI/backend code → how `App`, `Runner`, and `Session` fit together → clean step-by-step `async def main()` spotlight (`create_session` → `Content` → `async for event in runner.run_async(...)` → `event.is_final_response()`) → **ADK 2.0 golden rule:** read `event.content.parts[0].text` (never `.candidates`!). |
| **`08`** | `module08-multimodal-and-images.json` | **Giving Your Agent Eyes — Images & Documents (`Part.from_bytes`):** Why OCR copy-pasting loses layout and visual context → how `gemini-3.8-flash` reads text + images/PDFs natively in one turn → concrete Python walkthrough loading `headphones.jpg` via `types.Part.from_bytes(data=..., mime_type="image/jpeg")` → combining vision input with structured catalogue checking in Lab 08. |

---

## Tech Stack

- **Dual-Engine Slide Compiler v3:** `scripts/build_slides.py` + `scripts/validate_slides.py` (`python-pptx`, `Pillow`, `10–13` slides/deck, native `python` / `bash` / `markdown` syntax highlighting in both `SlideCanvas.js` and OpenXML `.pptx`).
- **Existing Visual Assets:** `slides/assets/module01-intro-to-ai-agents/` .. `slides/assets/module08-multimodal-and-images/` (`40` Ligne Claire PNG plates).
- **Web Presenter & Teleprompter Console:** `doc/src/pages/presenter.js` + `doc/src/components/SlidePresenter/`.

---

## Commands

```bash
# 1. Compile ONLY the 8 redesigned Part 1 decks (preventing binary timestamp churn on module09..50)
for m in \
  module01-intro-to-ai-agents \
  module02-environment-setup \
  module03-first-agent-echo \
  module04-agent-deep-dive \
  module05-multi-model-litellm \
  module06-running-agents \
  module07-programmatic-execution \
  module08-multimodal-and-images; do
  .venv/bin/python scripts/build_slides.py --module "$m"
done

# 2. Run full 50-module slide, vault, solution, and rubric validators
.venv/bin/python scripts/validate_slides.py
.venv/bin/python scripts/validate_vaults.py
.venv/bin/python scripts/test_solutions.py --ignore-missing-optional
.venv/bin/python scripts/grade_lab.py --all

# 3. Build production Docusaurus bundle
npm --prefix doc run build
```

---

## Project Structure

```text
specs/SPEC-slides-didactic-wave1-part1.md            → Approved Wave 1 specification
slides/specs/module01-intro-to-ai-agents.json        → Redesigned plain-language 12–13 slide deck + 3-part teleprompter
slides/specs/module02-environment-setup.json         → Redesigned plain-language 12–13 slide deck + 3-part teleprompter
slides/specs/module03-first-agent-echo.json          → Redesigned plain-language 12–13 slide deck + 3-part teleprompter
slides/specs/module04-agent-deep-dive.json           → Redesigned plain-language 12–13 slide deck + 3-part teleprompter
slides/specs/module05-multi-model-litellm.json       → Redesigned plain-language 12–13 slide deck + 3-part teleprompter
slides/specs/module06-running-agents.json            → Redesigned plain-language 12–13 slide deck + 3-part teleprompter
slides/specs/module07-programmatic-execution.json    → Redesigned plain-language 12–13 slide deck + 3-part teleprompter
slides/specs/module08-multimodal-and-images.json     → Redesigned plain-language 12–13 slide deck + 3-part teleprompter
doc/static/decks/adk-*-module01..08-*.{json,pptx}    → Recompiled Web & PowerPoint/Google Slides bundles
```

---

## Code Style (Slide & Teleprompter Standard)

```json
{
  "id": "m03-07-agent-py-walkthrough",
  "archetype": "code_spotlight",
  "subtitlePill": "Act III • Real File 1 / 2",
  "title": "Inside `my_agent/agent.py` (Just 9 Plain Lines)",
  "narrativeLead": "Every ADK 2.0 agent starts with **one Python variable named `root_agent`**—here is the entire file line by line.",
  "language": "python",
  "filename": "my_agent/agent.py",
  "code": "from google.adk.agents import Agent\n\nroot_agent = Agent(\n    model=\"gemini-3.8-flash\",\n    name=\"echo_assistant\",\n    description=\"Repeats and clarifies user requests.\",\n    instruction=\"Reply in one clear sentence and confirm key details.\",\n)",
  "spotlightSteps": [
    {
      "lines": [1, 4],
      "label": "Import & Standard Model",
      "explanation": "Imports `Agent` from `google.adk.agents` and selects `gemini-3.8-flash` for fast, low-cost responses."
    }
  ],
  "speakerNotes": "**OPENING HOOK:** \"Good news—your first real Google ADK agent is literally eight lines of plain Python!\"\n\n**POINT AT SCREEN:**\n• **Press Space (`Steps 1 → 2`):** Step through `root_agent`—that exact variable name is what `adk web` looks for.\n• **`name` vs `description`:** `name` is a Python identifier (no spaces!); `description` helps multi-agent routing later.\n\n**NEXT SLIDE BRIDGE:** \"Now watch the number-one folder mistake almost everyone makes the first time they run `adk web`!\""
}
```

---

## Testing Strategy

1. **Visual Plate Callout Inspection:** Inspect all **40** PNG plates across `slides/assets/module01..08-*/` before finalizing `imageCallouts` coordinates so zero callout badges occlude key characters, icons, or props.
2. **Automated `validate_slides.py` (`50/50 PASS`):** Enforces word-count bounds (`narrativeLead` `12–42` words, items `<= 48` words, slide prose `<= 165` words, code lines `<= 76` chars, valid Python AST on Python snippets, `gemini-3.8-flash` compliance, zero `.candidates`, 100% English, and OpenXML `.pptx` geometry).
3. **Teleprompter Overflow Audit (`0px` Overflow Invariant):** Programmatically & visually verify in headless/live Chrome at `1440x900` (`18px` default notes font) that **all ~96–104 slides across `Modules 01–08`** satisfy `scrollHeight <= clientHeight` in `/presenter` (`0px` vertical scroll) and `scrollWidth <= clientWidth` on all `code_spotlight` blocks (`0px` horizontal clipping).
4. **Adversarial Debate v2.0 (`0 OPEN`) + Live Browser `user-journey`:** Full 3-round review (`@ux-critic`, `@qa-hunter`, `@perf-spec`, `@sec-auditor`) + live Chrome walkthrough capturing sample slides and `/presenter` views across `Modules 01–08`.

---

## Boundaries

- **Always:**
  - Work on a dedicated feature branch `feat/slides-didactic-wave1-part1` off `solution`.
  - Keep `README.md`, `lab.md`, `lab-solution.md`, `vaultRegistry.js`, and `definitions.py` untouched.
  - Ensure every technical detail on the slides matches the actual `lab.md` commands, filenames, and ADK 2.0 APIs of `Modules 01–08` (`gemini-3.8-flash`, `event.content`, parent-dir `adk web`).
  - Keep 100% of repository files in plain, clear **English** (`GEMINI.md`).
- **Ask first:**
  - Regenerating or replacing any Ligne Claire `.png` artwork.
  - Modifying `SlideCanvas.js` or `presenter.js` UI components unless a genuine rendering bug is discovered.
- **Never:**
  - Paste full `lab-solution.md` spoiler code into `code_spotlight` slides.
  - Exceed `95` words in `speakerNotes` (which would risk vertical scrolling in `/presenter` at `18px`) or `76` characters per code line.
  - Push directly to `main` (Note: since `slides/` and `doc/static/decks/` are stripped on `main`, verify whether `sync-main.yml` produces zero diff or clean PR).

---

## Success Criteria

1. All **8** `slides/specs/module01..08-*.json` decks use plain, jargon-free classroom English, concrete file/command/code examples (`language: "python" | "bash" | "markdown"`), non-occluding margin `imageCallouts`, and 3-part teleprompter `speakerNotes` (`OPENING HOOK` → `POINT AT SCREEN` → `NEXT SLIDE BRIDGE`).
2. `build_slides.py --all`, `validate_slides.py`, `validate_vaults.py`, `test_solutions.py`, `grade_lab.py --all`, and `npm --prefix doc run build` all pass `50/50` (`0` errors).
3. Live Chrome DOM audit on `/presenter` (`1440x900`, `18px` font) confirms **`0px` vertical scroll overflow** (`scrollHeight === clientHeight`) across **100% of slides in `Modules 01–08`** and **`0px` horizontal code clipping**.
4. Adversarial Debate v2.0 closes with `0 OPEN` items and Live Browser `user-journey` scores `>= 9.5/10`.

---

## Open Questions

- None — ready for your approval to execute Wave 1 (`Modules 01–08`).
