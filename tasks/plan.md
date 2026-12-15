# Technical Implementation Plan — Wave 5 Finale (`Parts 6–8`, `Modules 35–47, 49–50`)

**Spec Reference:** `specs/SPEC-slides-didactic-wave5-parts6-8.md` (`wave-5-parts6-8-agentops-cloud-capstones`)

## 1. Major Components & Dependencies
1. **Source Truth, Skills & Visual Assets (`training/module{35..47,49,50}-*/` + `slides/assets/module{35..47,49,50}-*/` + `.venv` `google.adk` + `google-agents-cli-*` skills + `vaultRegistry.js`):**
   - Read-only upstream reference for every `google-agents-cli` v1.16+ command (`scaffold`, `eval`, `deploy`, `publish gemini`), Cloud Run / GKE Autopilot / Agent Runtime / Workload Identity config, ADK 2.0 `ReflectAndRetryToolPlugin`, `SkillToolset`, `load_skill_from_dir`, `Workflow`, `to_a2a`, `RemoteA2aAgent`, `McpToolset`, and all 75 existing Ligne Claire PNG plates.
2. **Slide Specifications (`slides/specs/module{35..47,49,50}-*.json` — 15 Decks / 180 Slides; `module48` Pilot Untouched):**
   - Redesigned in 5 independent 3-deck batches (`35–37`, `38–40`, `41–43`, `44–46`, `47+49+50`) with plain classroom English, parallel non-spoiler domains, zero overlap with `vaultRegistry.js` or `README.md` `<KnowledgeCheck>`, floor-accurate collision-free `imageCallouts`, balanced `ask_the_class` options (`88–104` plain chars with backticks, correct option never longest), and 3-part zero-scroll teleprompter notes (`18px`).
3. **Selective Dual-Engine Slide Compiler (`scripts/build_slides.py --module <slug>`):**
   - Generates Web JSON + OpenXML PPTX strictly for `module{35..47,49,50}` and refreshes `doc/src/data/slidesManifest.js` with zero `.pptx` binary churn on `module01..34` and `module48`.
4. **Automated & Live Verification Gates:**
   - `validate_slides.py`, `validate_vaults.py`, `test_solutions.py --ignore-missing-optional`, `grade_lab.py --all`, `npm --prefix doc run build`, 3-Round Adversarial Debate v2.0 (`0 OPEN`), and live Chrome `user-journey` at `1440x900` (`18px` font, `180/180` Wave 5 slides + full 50-module sanity check `0px` overflow).

## 2. Implementation Order & Parallelism
- **Step 1 (Sequential):** Create branch `feat/slides-didactic-wave5-parts6-8`, persist `specs/SPEC-slides-didactic-wave5-parts6-8.md`, `tasks/plan.md`, and `tasks/todo.md`.
- **Step 2 (5-Way Parallel):** Launch 5 `self` subagents in parallel (`3` files each `<= 5` files rule), each visually inspecting all 15 PNGs in its slice, reading matching `google-agents-cli-*`/`gcloud` skills + `.venv` source + `vaultRegistry.js`, and running inline AST/PPTX validation without invoking `scripts/build_slides.py`.
- **Step 3 (Sequential):** Selectively compile `module{35..47,49,50}` and run all 5 automated validators + Docusaurus production build.
- **Step 4 (Parallel R1 -> Selective R2 -> Judge R3):** Execute Adversarial Debate v2.0 across UI/UX, QA/APIs/CLIs, Performance/PPTX geometry, and Security/Zero-Spoiler compliance (`0 OPEN`).
- **Step 5 (Sequential Live Browser):** Run `User Journey Tester` (`1440x900`, `18px` font) across all `180/180` slides of `Modules 35–47, 49–50` and capture 5 live screenshots.
- **Step 6 (Sequential Release):** Commit, `--no-ff` merge to `solution`, push `origin/solution`, verify `main` sync PR (`ZERO_STUDENT_MAIN_LEAKS_VERIFIED`), and publish visual `100%` completion report.

## 3. Risks & Mitigations
- **CLI flag drift (`agents-cli` / `gcloud`):** Authors verify exact flags against `training/moduleXX-*/{README.md,lab.md,lab-solution.md}` and installed `google-agents-cli-*` / `gcloud` skills.
- **Vault / `<KnowledgeCheck>` / `TODO` spoilers:** Authors explicitly read `vaultRegistry.js` entries for their 3 modules and `lab-solution.md` before writing `code_spotlight` and `ask_the_class`.
- **PPTX / Web overflow:** Pre-apply all Wave 4 hardened caps (`spotlightSteps[].caption <= 125` clean chars, `steps[].detail <= 105` clean chars, `cover.objectives[] <= 112` clean chars, `cover.subtitle <= 170` clean chars, `ask_the_class.options` `88–104` plain chars with `1–2` backtick spans, `speakerNotes <= 365` plain chars / `<= 265` on `ask_the_class`).
