# Spec: Didactic Classroom Slide Redesign — Wave 4 (`Part 4: Production Readiness` & `Part 5: MCP & Streaming UI`, `Modules 25–34`)

**Capability Map Trace:** Implements `wave-4-parts4-5-prod-mcp-ui` (`depends_on: wave-3-part3-mas`, completed in `82e3c243`).

---

## Assumptions Surfaced Up Front (Wave 4: `Modules 25–34`, `10` Decks / `120` Slides)

1. **Slides-Only Scope (Zero Lab / Theory / Rubric Churn):** Only `slides/specs/module25..34-*.json`, `doc/src/data/slidesManifest.js`, and their compiled `doc/static/decks/adk-*-module25..34-*.{json,pptx}` bundles are modified. All `training/module25..34-*/{README.md,lab.md,lab-solution.md}`, `vaultRegistry.js`, and `scripts/rubrics/definitions.py` remain **100% untouched**.
2. **Existing 50 Ligne Claire Plates Preserved + Collision-Free Floor-Accurate Callouts:** All **50 existing PNG plates** (`5` per module × `10` modules in `slides/assets/module25..34-*/`) are visually inspected before placing `imageCallouts` (`x ∈ [0.21, 0.79]`, `|Δx| >= 0.36` on shared horizontal bands, Floor-2 callouts anchored on middle-floor `bento_pillars` rooms `y ∈ [0.48, 0.64]`, labels `<= 19` chars with zero backticks) so zero badges occlude faces, heads, or focal props in Web or PPTX.
3. **Plain Classroom English + `.venv`-Verified ADK 2.0 APIs + Strict `.content` / `.contents` Rule:**
   - Every ADK 2.0 production, MCP, and streaming API (`State` prefixes `user:`/`app:`/`temp:`, `InMemoryMemoryService`, `load_memory`, `InMemoryArtifactService`, `save_artifact`/`load_artifact`, `adk eval`, `CallbackContext`, `LlmRequest.contents`, `LlmResponse.content` — **NEVER `.candidates`!**, `BasePlugin`, `McpToolset`, `StdioConnectionParams`, `StreamableHTTPConnectionParams`, `FastMCP`, `adk api_server --allow_origins`, `LiveRequestQueue` / `run_live`) is verified directly against `.venv` `google.adk` source code and each module's `lab-solution.md`.
   - Every `code_spotlight` uses a **vivid parallel domain** (`100%` non-spoiler of `lab-solution.md` `TODO` code and `<KnowledgeCheck>` answers), while `lab_briefing` slides match each `lab.md`'s exact `workspacePath` (`<= 34` chars), `steps[].title` (`<= 28` chars), and `verificationCommand` (`<= 64` chars for guaranteed 1-line `.labCmdBar` fit).
4. **Zero-Freeze 3-Part Teleprompter (`0px` Scroll at `18px`):**
   - Standard slides: `**OPENING HOOK:**` → `**POINT AT SCREEN:**` (with `(Press Space or ↓ for Steps 1 → 2 → 3)` on `code_spotlight`) → `**NEXT SLIDE BRIDGE:**` (`50–72` words, `<= 390` plain chars).
   - `ask_the_class` slides: `**OPENING HOOK:**` → `**FACILITATION CUE (Wait 15s • Keys 1–4 mark votes • Press Space to reveal):**` → `**NEXT SLIDE BRIDGE:**` (`44–51` words, `explanation <= 250` chars, distinct poll topics balanced across Options `A, B, C, D`).
   - `lab_briefing` slides: `**OPENING HOOK:**` → `**POINT AT SCREEN:**` → `**LAB TIMER CUE (Keep Slide 11 Projected • Click 25m/30m in Top Bar):**` (`50–72` words).
   - Final `debrief` slide: First-person spoken dialogue in `**OPENING HOOK:**` + `**WRAP-UP CUE:**` (`48–68` words).
5. **Selective Per-Module Compilation (`--module`):** Compile strictly `module25` through `module34` via `scripts/build_slides.py --module <slug>` so `module01..24` and `module35..50` `.pptx` binaries experience **zero ZIP timestamp churn**.

---

## Objective

Redesign all **10 slide decks of `Part 4: Production Readiness` (`Modules 25–30`) and `Part 5: MCP & Streaming UI` (`Modules 31–34`) — `120` slides total** so an instructor can present ADK 2.0 state/memory scopes, binary artifacts, automated evaluation, callbacks, multi-layer safety plugins, observability, MCP client/server architecture, and live streaming UIs in plain, everyday classroom language—with `0px` teleprompter scroll at `18px` across all 120 slides.

### Wave 4 Module-by-Module Didactic Classroom Arc (`Modules 25–34`)

| Mod | Part | Spec File | Plain-Language Classroom Story & Non-Spoiler ADK 2.0 Walkthroughs (`12` Slides Each) |
| :---: | :---: | :--- | :--- |
| **`25`** | P4 | `module25-state-and-memory.json` | **Short-Term Blackboard vs. Long-Term Memory (`user:`, `app:`, `temp:` & `MemoryService`):** Why session chat vanishes when a user opens a new thread tomorrow → ADK's **4 state prefixes** (bare session, `user:`, `app:`, `temp:`) + cross-session recall via `MemoryService` (`add_session_to_memory` & `load_memory`) → Lab 25 Personal Learning Tutor. |
| **`26`** | P4 | `module26-artifacts.json` | **Handling Real Files Without Bloating Prompts (`ArtifactService`):** Why stuffing CSVs, PDFs, or PNGs into `session.state` burns token quota on every turn → versioned binary storage with `await tool_context.save_artifact(filename, part)` & `await tool_context.load_artifact(filename)` (`InMemoryArtifactService` → `GcsArtifactService`) → Lab 26 Document Processing Pipeline. |
| **`27`** | P4 | `module27-evaluation.json` | **Catching Prompt Regressions Automatically (`EvalSet` & `adk eval`):** Why manual *"chat with it twice"* testing misses broken tool calls after prompt edits → golden trajectories (`tool_trajectory_avg_score`) + response quality (`response_match_score`), capturing eval cases in `adk web`, and gating PRs with `uv run adk eval` → Lab 27 Calculator Evaluation Suite. |
| **`28`** | P4 | `module28-callbacks.json` | **Turn Checkpoints & Short-Circuit Caching (`before_model` / `before_tool` Callbacks):** Keeping logging, caching, and policy checks out of business tools → ADK 2.0 callback return rules (`return None` = proceed vs returning `LlmResponse(content=...)` / `dict` = skip the LLM/tool call!, reading **`llm_request.contents`** & **`llm_response.content`** — zero `.candidates`!) → Lab 28 Content Moderator with Caching. |
| **`29`** | P4 | `module29-rai-safety-plugins.json` | **App-Wide Defense-in-Depth Shields (`BasePlugin` Ingress & Egress Guardrails):** Why copy-pasting callbacks onto 15 separate sub-agents drifts → registering reusable `BasePlugin` shields once on `App(plugins=[...])` for ingress prompt-injection defense + egress PII / credit-card redaction & Model Armor → Lab 29 Multi-Layer Safety Guardrails. |
| **`30`** | P4 | `module30-observability.json` | **Part 4 Finale — Seeing Inside Production (`BasePlugin` Metrics & OpenTelemetry):** Why `adk web` laptop traces aren't enough at 10,000 requests/hour → custom `BasePlugin` error/latency hooks (`on_tool_error_callback`) + exporting OpenTelemetry spans to **Google Cloud Trace** → Lab 30 Observability Plugin & Cloud Telemetry. |
| **`31`** | P5 | `module31-intro-to-mcp.json` | **The USB-C Port for AI Tools (`McpToolset`):** Why writing bespoke adapters for Filesystem, GitHub, Slack, and Postgres doesn't scale → how **Model Context Protocol (MCP)** works (`Host → Client → Server`) and wiring `McpToolset` (`StdioConnectionParams` & remote HTTP, sandboxed paths, `tool_filter`) → Lab 31 Sandboxed Filesystem MCP Agent. |
| **`32`** | P5 | `module32-building-mcp-tools.json` | **Building Your Own Reusable MCP Server in Python (`FastMCP`):** Exposing internal company tools once so ADK, Cursor, and Gemini CLI can all call them → writing `@mcp.tool()` functions with `FastMCP`, choosing `stdio` vs `streamable-http` transport, and connecting `McpToolset` → Lab 32 Custom Shopping Cart MCP Server (`cart_server.py`). |
| **`33`** | P5 | `module33-ui-integration-intro.json` | **Connecting Real Web Apps to ADK (`adk api_server`, CORS & `/run_sse`):** Moving from `adk web` to your own branded customer UI → enabling `--allow_origins`, creating sessions via `POST`, parsing streamed **Server-Sent Events (SSE)** from `/run_sse` in JavaScript, and `A2UI` card concepts → Lab 33 Custom Full-Stack Chat UI. |
| **`34`** | P5 | `module34-custom-streaming-client.json` | **Part 5 Finale — Real-Time Bidirectional Voice & Video (`run_live` & WebSockets):** Why turn-by-turn HTTP feels robotic for voice assistants → full-duplex low-latency streaming with `LiveRequestQueue`, `runner.run_live(...)`, FastAPI WebSockets, and browser `AudioWorklet` PCM audio (with barge-in interruption!) → Lab 34 Custom Voice Streaming Client. |

---

## Tech Stack

- **Dual-Engine Slide Compiler v3:** `scripts/build_slides.py` + `scripts/validate_slides.py` (`python-pptx`, `Pillow`, native `python` / `bash` / `markdown` syntax highlighting in both `SlideCanvas.js` and OpenXML `.pptx`).
- **Existing Visual Assets:** `slides/assets/module25-state-and-memory/` .. `slides/assets/module34-custom-streaming-client/` (`50` Ligne Claire PNG plates).
- **Web Presenter & Teleprompter Console:** `doc/src/pages/presenter.js` + `doc/src/components/SlidePresenter/`.

---

## Commands

```bash
# 1. Compile ONLY the 10 redesigned Part 4 & Part 5 decks (zero binary churn on 01..24 and 35..50)
for m in \
  module25-state-and-memory \
  module26-artifacts \
  module27-evaluation \
  module28-callbacks \
  module29-rai-safety-plugins \
  module30-observability \
  module31-intro-to-mcp \
  module32-building-mcp-tools \
  module33-ui-integration-intro \
  module34-custom-streaming-client; do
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
specs/SPEC-slides-didactic-wave4-parts4-5.md               → Approved Wave 4 specification
slides/specs/module25-state-and-memory.json                → Part 4 • Module 25 redesigned deck + 3-part teleprompter
slides/specs/module26-artifacts.json                       → Part 4 • Module 26 redesigned deck + 3-part teleprompter
slides/specs/module27-evaluation.json                      → Part 4 • Module 27 redesigned deck + 3-part teleprompter
slides/specs/module28-callbacks.json                       → Part 4 • Module 28 redesigned deck + 3-part teleprompter
slides/specs/module29-rai-safety-plugins.json              → Part 4 • Module 29 redesigned deck + 3-part teleprompter
slides/specs/module30-observability.json                   → Part 4 • Module 30 redesigned deck + 3-part teleprompter
slides/specs/module31-intro-to-mcp.json                    → Part 5 • Module 31 redesigned deck + 3-part teleprompter
slides/specs/module32-building-mcp-tools.json              → Part 5 • Module 32 redesigned deck + 3-part teleprompter
slides/specs/module33-ui-integration-intro.json            → Part 5 • Module 33 redesigned deck + 3-part teleprompter
slides/specs/module34-custom-streaming-client.json         → Part 5 • Module 34 redesigned deck + 3-part teleprompter
doc/static/decks/adk-*-module25..34-*.{json,pptx}          → Recompiled Web & PowerPoint/Google Slides bundles
```

---

## Code Style (Slide & Teleprompter Standard — ADK 2.0 `.content` / `.contents`)

```json
{
  "id": "m28-07-code-before-model",
  "archetype": "code_spotlight",
  "subtitlePill": "Act III • Python Walkthrough 1 / 2",
  "title": "Python 1/2: Short-Circuiting Gemini in `before_model_callback`",
  "narrativeLead": "Return **`None`** to let the turn continue to Gemini—or return an **`LlmResponse(content=...)`** to reply instantly for zero tokens.",
  "filename": "faq_shield/callbacks.py",
  "language": "python",
  "code": "from typing import Optional\nfrom google.adk.agents.callback_context import CallbackContext\nfrom google.adk.models import LlmRequest, LlmResponse\nfrom google.genai import types\n\ndef block_secret_codes(\n    callback_context: CallbackContext, llm_request: LlmRequest\n) -> Optional[LlmResponse]:\n    last_msg = llm_request.contents[-1].parts[0].text or \"\"\n    if \"INTERNAL_ROOT_PW\" in last_msg:\n        return LlmResponse(\n            content=types.Content(\n                role=\"model\",\n                parts=[types.Part.from_text(text=\"Request blocked by policy.\")],\n            )\n        )\n    return None",
  "spotlightSteps": [
    {
      "lines": [9, 10],
      "label": "Inspect llm_request.contents",
      "caption": "Read prompt history directly from **`llm_request.contents`** in ADK 2.0 before a single network token is spent."
    },
    {
      "lines": [11, 17],
      "label": "Return LlmResponse(content=...) or None",
      "caption": "Returning **`LlmResponse(content=...)`** skips Gemini completely; returning **`None`** lets the model call proceed normally."
    }
  ],
  "speakerNotes": "**OPENING HOOK:** \"Watch lines 11 and 17—that `LlmResponse` vs `None` rule is the entire secret of ADK callbacks!\"\n\n**POINT AT SCREEN (Press Space or ↓ for Steps 1 → 2):**\n• **Lines 9–10:** Inspect `llm_request.contents` directly before any cloud API call happens.\n• **Lines 11–17:** Return `LlmResponse(content=...)` to short-circuit, or `None` to continue.\n\n**NEXT SLIDE BRIDGE:** \"Now let's guard tool arguments the exact same way with `before_tool_callback`!\""
}
```

---

## Testing Strategy

1. **Visual Plate & Collision Math Inspection (`50/50` PNGs):** Inspect every Ligne Claire PNG in `slides/assets/module25..34-*/` and verify `imageCallouts` against both Web (`SlideCanvas.js`) and PPTX (`build_slides.py`) anti-collision math (`0` clamps, `0` nudges, `0` face/prop occlusions, Floor-2 callouts anchored on Floor 2 in `bento_pillars`).
2. **ADK 2.0 `.venv` Source Verification (Zero-Trust Check):** Cross-check every ADK 2.0 class, callback signature, plugin hook, MCP connection param, and Live streaming API against `.venv` `google.adk` source and `training/module25..34-*/{README.md,lab.md,lab-solution.md}`.
3. **Automated Suite (`50/50 PASS`):** `validate_slides.py` (`3–19` code lines, `<= 72` chars/line, `spotlightSteps[].label <= 36` chars, `lab_briefing.steps[].title <= 28` chars, `workspacePath <= 34` chars, `verificationCommand <= 64` chars, cover titles `<= 44` clean chars, Python AST parse, `gemini-3.8-flash` / verified Live model IDs, zero `.candidates`, 100% English, PPTX geometry), `validate_vaults.py`, `test_solutions.py --ignore-missing-optional`, `grade_lab.py --all`, and `npm --prefix doc run build`.
4. **3-Round Adversarial Debate v2.0 (`0 OPEN`) + Live Browser `user-journey` (`1440x900`, `18px` Font):** Programmatically verify **`0px` vertical scroll overflow** across **all `120/120` slides** of `Modules 25–34`, **`0px` horizontal clipping**, single-line `.labCmdBar` & `.labMetaTag`, `50/50` loaded PNGs, `0` console errors/warnings, and 5 live `1440x900` screenshots.

---

## Boundaries

- **Always:**
  - Work on a dedicated feature branch `feat/slides-didactic-wave4-parts4-5` off `solution`.
  - Keep `README.md`, `lab.md`, `lab-solution.md`, `vaultRegistry.js`, and `scripts/rubrics/definitions.py` 100% untouched.
  - Use ADK 2.0 `.content` and `.contents` accessors exclusively (`GEMINI.md` mandate: NEVER `.candidates`!).
  - Compile only `module25..34` with `--module` so `git status` shows zero untouched `.pptx` churn.
  - Keep 100% of repository content in plain, clear **English** (`GEMINI.md`).
- **Ask first:**
  - Regenerating or editing any `.png` illustration in `slides/assets/`.
  - Modifying `SlideCanvas.js` or `presenter.js` unless a genuine rendering bug is discovered.
- **Never:**
  - Leak exact `lab-solution.md` `TODO` code or `<KnowledgeCheck>` answers before the lab (`#SEC` zero-spoiler rule).
  - Exceed `72` words / `390` plain chars on standard `speakerNotes` (`44–51` words on `ask_the_class`), `19` lines or `72` chars/line in `code_spotlight`, `36` chars on `spotlightSteps[].label`, or `64` chars on `verificationCommand`.
  - Push directly to `main`.

---

## Success Criteria

1. All **10** `slides/specs/module25..34-*.json` decks (`120` slides) deliver crystal-clear classroom storytelling, `.venv`-verified ADK 2.0 APIs, spoiler-free parallel walkthroughs, non-occluding callouts on all 50 plates, and 3-part teleprompter notes.
2. All 5 validation & build gates pass `50/50` (`0` errors, `0` client `speakerNotes` leaks, `0` untouched `.pptx` churn).
3. Adversarial Debate v2.0 closes with `0 OPEN` items in the Conflict Ledger.
4. Live Chrome `user-journey` audit at `1440x900` (`18px` font) confirms **`0px` vertical scroll overflow** across **all `120/120` slides** of `Modules 25–34`, `0px` horizontal clipping, 1-line `.labCmdBar` & `.labMetaTag`, and UX score `>= 9.5/10`.

---

## Open Questions

- None — ready for your approval to execute **Wave 4 (`Part 4: Production Readiness` & `Part 5: MCP & Streaming UI`, `Modules 25–34`)**.
