# Technical Implementation Plan — Wave 4 (`Part 4: Production Readiness` & `Part 5: MCP & Streaming UI`, `Modules 25–34`)

**Spec Reference:** `specs/SPEC-slides-didactic-wave4-parts4-5.md` (`wave-4-parts4-5-prod-mcp-ui`)

## 1. Major Components & Dependencies
1. **Source Truth & Visual Assets (`training/module25..34-*/` + `slides/assets/module25..34-*/` + `.venv` `google.adk`):**
   - Read-only upstream reference for every ADK 2.0 production/MCP/streaming API (`State` prefixes, `InMemoryMemoryService`, `load_memory`, `InMemoryArtifactService`, `adk eval`, `CallbackContext`, `LlmRequest.contents`, `LlmResponse.content`, `BasePlugin`, `McpToolset`, `StdioConnectionParams`, `StreamableHTTPConnectionParams`, `FastMCP`, `adk api_server --allow_origins`, `LiveRequestQueue`, `runner.run_live`) and all 50 existing Ligne Claire PNG plates.
2. **Slide Specifications (`slides/specs/module25..34-*.json` — 10 Decks / 120 Slides):**
   - Redesigned in 5 independent 2-deck batches (`25–26`, `27–28`, `29–30`, `31–32`, `33–34`) with plain classroom English, parallel non-spoiler walkthrough domains, floor-accurate collision-free `imageCallouts`, balanced `ask_the_class` answer indices across `A/B/C/D`, and 3-part zero-scroll teleprompter notes.
3. **Selective Dual-Engine Slide Compiler (`scripts/build_slides.py --module <slug>`):**
   - Generates Web JSON + OpenXML PPTX strictly for `module25..34` and refreshes `doc/src/data/slidesManifest.js` with zero `.pptx` binary churn on `module01..24` and `module35..50`.
4. **Automated & Live Verification Gates:**
   - `validate_slides.py`, `validate_vaults.py`, `test_solutions.py --ignore-missing-optional`, `grade_lab.py --all`, `npm --prefix doc run build`, 3-Round Adversarial Debate v2.0 (`0 OPEN`), and live Chrome `user-journey` at `1440x900` (`18px` font, `120/120` slides `0px` overflow).

## 2. Implementation Order & Parallelism
- **Step 1 (Sequential):** Create branch `feat/slides-didactic-wave4-parts4-5`, persist `specs/SPEC-slides-didactic-wave4-parts4-5.md`, `tasks/plan.md`, and `tasks/todo.md`.
- **Step 2 (5-Way Parallel):** Launch 5 `self` subagents in parallel (`Modules 25–26`, `27–28`, `29–30`, `31–32`, `33–34`) so each task modifies only 2 files (`<= 5` files rule), visually inspects all 10 PNGs in its slice, and verifies `.venv` `google.adk` APIs.
- **Step 3 (Sequential):** Selectively compile `module25..34` and run all 5 automated validators + Docusaurus production build.
- **Step 4 (Parallel R1 -> Selective R2 -> Judge R3):** Execute Adversarial Debate v2.0 across UI/UX, QA/ADK APIs, Performance/PPTX geometry, and Security/Zero-Spoiler compliance (`0 OPEN`).
- **Step 5 (Sequential Live Browser):** Run `User Journey Tester` (`1440x900`, `18px` font) across all `120/120` slides of `Modules 25–34` and capture 5 live screenshots.
- **Step 6 (Sequential Release):** Commit, `--no-ff` merge to `solution`, push `origin/solution`, verify `main` sync PR (`ZERO_STUDENT_MAIN_LEAKS_VERIFIED`), and publish visual report.

## 3. Risks & Mitigations
- **Deprecated `.candidates` or pre-3.6 model IDs:** Strictly enforce `llm_request.contents`, `llm_response.content`, and `gemini-3.8-flash` / verified `gemini-3.8-*` IDs (`FORBIDDEN_PATTERNS` in `validate_slides.py`).
- **Callout clamping/nudging or head occlusion:** Keep `x ∈ [0.21, 0.79]`, `label <= 19` plain chars (zero backticks in `label`, `sceneTakeawayLabel`, or `subtitlePill`), `|Δx| >= 0.38` on shared bands, and anchor Floor-2 `bento_pillars` callouts on `y ∈ [0.50, 0.64]`.
- **Teleprompter scroll at `18px`:** Enforce `50–72` words (`<= 390` plain chars) on standard slides and `44–51` words (`explanation <= 250` chars) on `ask_the_class`.
