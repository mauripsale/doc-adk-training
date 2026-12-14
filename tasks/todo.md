# Wave 4 Tasks — Didactic Slides Redesign (`Modules 25–34`)

- [x] Task 1: Branch, spec archival, and planning setup
  - Acceptance: `feat/slides-didactic-wave4-parts4-5` created off `solution`, spec archived in `specs/SPEC-slides-didactic-wave4-parts4-5.md`, `tasks/plan.md` & `tasks/todo.md` written.
  - Verify: `git branch --show-current` and file check.
  - Files: `specs/SPEC-slides-didactic-wave4-parts4-5.md`, `tasks/plan.md`, `tasks/todo.md`

- [x] Task 2A: Redesign `Modules 25–26` (`State & Memory` + `Artifacts`)
  - Acceptance: `module25-state-and-memory.json` & `module26-artifacts.json` authored with `.venv`-verified APIs, visual PNG inspection (`10` PNGs), non-spoiler code spotlights, and 3-part teleprompter notes (`0` leaks).
  - Verify: `build_slides.py --module` + `validate_slides.py`.
  - Files: `slides/specs/module25-state-and-memory.json`, `slides/specs/module26-artifacts.json`

- [x] Task 2B: Redesign `Modules 27–28` (`Evaluation` + `Callbacks`)
  - Acceptance: `module27-evaluation.json` & `module28-callbacks.json` authored using strictly `llm_request.contents` & `llm_response.content` (zero `.candidates`), visual PNG inspection (`10` PNGs), and 3-part teleprompter notes.
  - Verify: `build_slides.py --module` + `validate_slides.py`.
  - Files: `slides/specs/module27-evaluation.json`, `slides/specs/module28-callbacks.json`

- [x] Task 2C: Redesign `Modules 29–30` (`RAI & Safety Plugins` + `Observability` Part 4 Finale)
  - Acceptance: `module29-rai-safety-plugins.json` & `module30-observability.json` authored with `BasePlugin` / OpenTelemetry `.venv`-verified APIs, visual PNG inspection (`10` PNGs), and Part 4 -> Part 5 bridge on Slide 12 of Module 30.
  - Verify: `build_slides.py --module` + `validate_slides.py`.
  - Files: `slides/specs/module29-rai-safety-plugins.json`, `slides/specs/module30-observability.json`

- [x] Task 2D: Redesign `Modules 31–32` (`Intro to MCP` + `Building MCP Tools`)
  - Acceptance: `module31-intro-to-mcp.json` & `module32-building-mcp-tools.json` authored with `.venv`-verified `McpToolset`, `StdioConnectionParams`, `StreamableHTTPConnectionParams`, `FastMCP`, and `mcp.server.lowlevel.Server`, visual PNG inspection (`10` PNGs), and non-spoiler domains.
  - Verify: `build_slides.py --module` + `validate_slides.py`.
  - Files: `slides/specs/module31-intro-to-mcp.json`, `slides/specs/module32-building-mcp-tools.json`

- [x] Task 2E: Redesign `Modules 33–34` (`UI Integration Intro` + `Custom Streaming Client` Part 5 Finale)
  - Acceptance: `module33-ui-integration-intro.json` & `module34-custom-streaming-client.json` authored with verified `adk api_server`, `/run_sse`, `LiveRequestQueue`, `runner.run_live`, visual PNG inspection (`10` PNGs), and Part 5 -> Part 6 bridge on Slide 12 of Module 34.
  - Verify: `build_slides.py --module` + `validate_slides.py`.
  - Files: `slides/specs/module33-ui-integration-intro.json`, `slides/specs/module34-custom-streaming-client.json`

- [x] Task 3: Selective compilation & full repository validation
  - Acceptance: Only `module25..34` recompiled; `validate_slides.py`, `validate_vaults.py`, `test_solutions.py --ignore-missing-optional`, `grade_lab.py --all`, `npm --prefix doc run build`, and `! grep -rn "speakerNotes" doc/build/assets/js/` all pass `50/50`.
  - Verify: Automated CLI suite exit codes `0` and `git status` shows zero untouched `.pptx` churn.
  - Files: `doc/static/decks/adk-*-module25..34-*.{json,pptx}`, `doc/src/data/slidesManifest.js`

- [x] Task 4: 3-Round Adversarial Debate v2.0 (`0 OPEN`)
  - Acceptance: R1 Blind (`@ux-critic`, `@qa-hunter`, `@perf-spec`, `@sec-auditor`) -> Triage & R2 Selective Cross-Fire -> R3 Judge patches applied and re-verified (`0 OPEN` in Conflict Ledger).
  - Verify: Re-run `build_slides.py --module`, `validate_slides.py`, and `npm --prefix doc run build`.
  - Files: `slides/specs/module25..34-*.json`, `scripts/build_slides.py`, `doc/src/components/SlidePresenter/SlideCanvas.js`

- [x] Task 5: Live Browser `user-journey` Audit (`1440x900`, `18px` Font) & Release
  - Acceptance: `120/120` slides verified at `0px` vertical scroll overflow and `0px` horizontal clipping (`9.8/10` UX score), 5 screenshots captured, merged `--no-ff` to `solution`, synced to `main` (`ZERO_STUDENT_MAIN_LEAKS_VERIFIED`), and Italian report delivered.
  - Verify: Live Chrome DevTools DOM telemetry + `git log` / `gh pr view`.
  - Files: `wave4_parts4_5_didactic_slides_report.md`
