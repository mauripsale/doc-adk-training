# Implementation Plan: Wave 2 Didactic Slide Redesign (`Part 2: Tools & Capabilities`, `Modules 09–16`)

**Spec Reference:** `specs/SPEC-slides-didactic-wave2-part2.md`

## 1. Architecture & Dependency Order
1. **Phase 1 — Branch & Plan Setup:** Create `feat/slides-didactic-wave2-part2` off `solution`, commit-stage spec, plan, and task list.
2. **Phase 2 — Parallel 4-Pair Deck Authoring (`Modules 09–16`):**
   - Worker Pair A (`Modules 09–10`): `module09-intro-to-tools.json` + `module10-intro-custom-function-tools.json` (+ visual inspection of 10 PNGs).
   - Worker Pair B (`Modules 11–12`): `module11-advanced-function-tools.json` + `module12-openapi-tools.json` (+ visual inspection of 10 PNGs).
   - Worker Pair C (`Modules 13–14`): `module13-built-in-tools-grounding.json` + `module14-tool-context.json` (+ visual inspection of 10 PNGs).
   - Worker Pair D (`Modules 15–16`): `module15-firestore-persistence.json` + `module16-third-party-tools.json` (+ visual inspection of 10 PNGs).
3. **Phase 3 — Selective `--module` Compilation & Automated Gate Suite:**
   - Compile strictly `module09..16` with `scripts/build_slides.py --module <slug>` (zero `.pptx` timestamp churn on `01..08` and `17..50`).
   - Run `validate_slides.py`, `validate_vaults.py`, `test_solutions.py --ignore-missing-optional`, `grade_lab.py --all`, and `npm --prefix doc run build`.
4. **Phase 4 — 3-Round Adversarial Debate v2.0 (`0 OPEN`):**
   - Round 1 Blind Audit (`@ux-critic`, `@qa-hunter`, `@perf-spec`, `@sec-auditor` in parallel).
   - Coordinator Triage & Round 2 Selective Cross-Fire (`MAX_CROSSFIRE_ROUNDS = 1`, `Evidence-or-Hold`).
   - Round 3 Judge Resolution (`0 OPEN` in Conflict Ledger) + selective recompile & re-validation.
5. **Phase 5 — Live Browser `user-journey` (`1440x900`, `18px` Font) & Release:**
   - Programmatically audit 100% of slides across `Modules 09–16` in `/presenter` (`0px` vertical scroll overflow, `0px` horizontal clipping, `40/40` PNGs loaded, `0` console errors) + capture 5 `1440x900` screenshots.
   - Merge `--no-ff` into `solution`, push `origin/solution`, verify `main` student branch cleanliness, and deliver Italian visual carousel report.

## 2. Risks & Mitigations
- **Risk: Clamped `.calloutPill` Covering Faces (`SlideCanvas.js` inward clamp):** Enforce `x ∈ [0.20, 0.80]`, top/bottom bands `y ∈ [0.10, 0.16]` or `[0.84, 0.88]`, and `label <= 20` chars after visual inspection of every PNG.
- **Risk: ADK 2.0 Symbol Drift or Lab Spoilers:** Require every deck author and `@qa-hunter` to verify `FunctionTool`, `ToolContext`, `OpenAPIToolset`, `google_search`, `AgentTool`, `EventActions`, `BaseSessionService`, and `LangchainTool` against `.venv` `google.adk` source and each module's `lab.md`, using parallel domains in `code_spotlight`.
- **Risk: `ask_the_class` Teleprompter Scroll Overflow:** Restrict `ask_the_class` `speakerNotes` to `44–52` words (`>= 40` validator floor, `< 60%` box height).
