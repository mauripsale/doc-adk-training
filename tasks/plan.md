# Implementation Plan: Wave 1 Didactic Slide Redesign (`Part 1: Foundations`, `Modules 01–08`)

## 1. Execution Strategy & Parallel Partitioning

1. **4 Parallel Disjoint Deck-Author Pairs (`self` subagents, zero file overlap):**
   - **Pair A (`Modules 01–02`):** `slides/specs/module01-intro-to-ai-agents.json`, `slides/specs/module02-environment-setup.json` (+ visual inspection of 10 PNGs in `slides/assets/module01..02-*/` and alignment with `training/module01..02-*/{README.md,lab.md}`).
   - **Pair B (`Modules 03–04`):** `slides/specs/module03-first-agent-echo.json`, `slides/specs/module04-agent-deep-dive.json` (+ 10 PNGs + `training/module03..04-*/{README.md,lab.md}`).
   - **Pair C (`Modules 05–06`):** `slides/specs/module05-multi-model-litellm.json`, `slides/specs/module06-running-agents.json` (+ 10 PNGs + `training/module05..06-*/{README.md,lab.md}`).
   - **Pair D (`Modules 07–08`):** `slides/specs/module07-programmatic-execution.json`, `slides/specs/module08-multimodal-and-images.json` (+ 10 PNGs + `training/module07..08-*/{README.md,lab.md}`).

2. **Mandatory Didactic & Technical Invariants per Deck:**
   - **Plain-Language Classroom Arc (`12–13` slides):** Everyday developer English, honest *"When to Skip vs When to Use"* `problem_hook`, clear `architecture_flow`, concrete `code_spotlight` walkthroughs (`python` / `bash` / `markdown`, `3–20` lines, `<= 74` chars/line, `spotlightSteps[].caption` `12–34` words), relatable `ask_the_class` (`question` `16–40` words, `answer` starting with `Option A/B/C/D — ...`), practical `gotchas_comparison`, `lab_briefing`, and `debrief` with smooth `nextModuleTeaser` (`01 -> 02 -> ... -> 08 -> Part 2 Module 09`).
   - **3-Part Zero-Freeze Teleprompter (`speakerNotes`):**
     - `**OPENING HOOK:** "..."`
     - `**POINT AT SCREEN:**` (or `**WRAP-UP CUE:**` on final Debrief) with `2–3` `• **Cue:** ...` bullets (`<= 18` words/bullet; total `48–85` words per slide so `.notesBody` at `1440x900` `18px` has **`0px` vertical scroll overflow** across every single slide!).
     - `**NEXT SLIDE BRIDGE:** "..."` (on all slides except final Debrief).
   - **Visually Verified Margin Callouts:** Inspect all 5 Ligne Claire PNGs per module via `read_file`, placing `2–4` callouts (`3–32` chars) in clean negative space (`0.10..0.90`, `|dy| >= 0.16` or `|dx| >= 0.44` to avoid PPTX bounding-box collisions).

3. **Compilation, Adversarial Debate v2.0 & Live Browser Verification:**
   - Run `build_slides.py --all`, `validate_slides.py`, `validate_vaults.py`, `test_solutions.py --ignore-missing-optional`, `grade_lab.py --all`, and `npm --prefix doc run build`.
   - Execute 3-round Adversarial Debate v2.0 (`@ux-critic`, `@qa-hunter`, `@perf-spec`, `@sec-auditor` → Cross-Fire → Judge `0 OPEN`).
   - Execute Live Browser `user-journey` on `http://localhost:3456/doc-adk-training/presenter` programmatically checking `scrollHeight <= clientHeight` across **all slides of `Modules 01–08`** at `18px` (`1440x900`) and capturing user-facing carousel screenshots.
   - Merge `--no-ff` to `solution`, push `origin/solution`, verify `sync-main.yml` zero-leak status, and present the Wave 1 visual carousel report.
