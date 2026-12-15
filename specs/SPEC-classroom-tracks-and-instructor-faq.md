# Spec: Classroom Delivery Tracks (`1-Day`, `2-Day`, `3-Day Masterclass`) & PIN-Protected Instructor Trap-FAQ Cheat Sheet

---

## Assumptions Surfaced Up Front

1. **Strict Repository Language & Branch Isolation (`GEMINI.md` & `sync-main.yml`):**
   - All repository files (`training/*.md`, `doc/sidebars.js`, `slides/INSTRUCTOR_PLAYBOOK.md`, `slides/instructor-faq.json`, `presenter.js`) are authored **100% in clear English** per `GEMINI.md`.
   - Public course track guides (`variant-a-1-day-workshop.md`, `variant-b-2-day-ilt.md`, `variant-c-3-day-masterclass.md`, `timetable-ilt.md`) live in `training/` (visible to learners and training managers, containing **zero** lab-solution or quiz spoilers).
   - Instructor-only facilitation notes, pacing cut/stretch levers, and **Senior-Architect Trap-FAQ Answers** live inside `slides/INSTRUCTOR_PLAYBOOK.md` and `slides/instructor-faq.json` → compiled into `doc/static/decks/adk-<deckKey>-instructor-faq.json`. Because `.github/workflows/sync-main.yml` executes `rm -rf slides doc/static/decks`, **zero bytes of instructor FAQ ever reach student `main` or the public JS bundle**.
2. **Zero Churn on the 50 Validated Slide Decks & Labs:**
   - None of the 50 `slides/specs/moduleXX-*.json` files, `.pptx` files, `README.md`, `lab.md`, `lab-solution.md`, or `vaultRegistry.js` entries are modified.
3. **Live In-Console Ergonomics (`/presenter`):**
   - Adding a **`💬 FAQ` (`Key F`)** toggle drawer inside the PIN-unlocked `/presenter` console lets the instructor view the **exact 3–4 toughest student/architect questions + crisp 20-second spoken answers** for the currently selected module/part without switching browser tabs—while also tightening `.moduleSelect` width so 4-button lab timers (`35m–50m`) stay on **1 single top-bar row** at `1440×900` (`0px` teleprompter scroll preserved).

---

## Objective

Equip the instructor to deliver **1-Day Crash Courses**, **2-Day Practitioner Bootcamps**, **3-Day Enterprise Masterclasses**, or the **Full 8-Day Academy** with 100% ADK 2.0 & `agents-cli` v1.16+ accuracy, first-class **Spec-Driven Development (`Module 48`)** placement, and an instant **Classroom Trap-FAQ Cheat Sheet** accessible both as a markdown handbook and live inside `/presenter`.

### Deliverables Overview

| Deliverable | File Path | Audience & Visibility | Key Improvements |
| :--- | :--- | :--- | :--- |
| **Variant A (1-Day Workshop)** | `training/variant-a-1-day-workshop.md` | Public (`solution` & `main`) | Fixes legacy `LlmAgent` → ADK 2.0 `Agent`, adds **`Module 48: Spec-Driven Development`** (blueprint-first habit before production), updates `adk web` / `McpToolset` notes. |
| **Variant B (2-Day Standard ILT)** | `training/variant-b-2-day-ilt.md` | Public (`solution` & `main`) | Fixes `LlmAgent` → `Agent` and `agents-cli create` → `agents-cli scaffold create --prototype`; weaves **`Module 20 (@node)`**, **`Module 29 (BasePlugin)`**, and **`Module 48 (SDD)`** into a cohesive 2-day arc. |
| **Variant C (3-Day Masterclass — NEW)** | `training/variant-c-3-day-masterclass.md` + `doc/sidebars.js` | Public (`solution` & `main`) | Flagship **3-Day GDE / Enterprise Architect Track** (`~1,050` active min + buffers): Day 1 Core + Stateful HITL Tools; Day 2 `@node`/Dict `Workflow`s + A2A + Custom MCP + Safety Plugins; Day 3 `SkillToolset` (`M47`) + **SDD (`M48`)** + `agents-cli` Quality Flywheel/FinOps + Cloud Run/Agent Runtime WIF + **`M50` Aegis Capstone**. |
| **Master ILT Timetable Sync** | `training/timetable-ilt.md` | Public (`solution` & `main`) | Aligns ADK 2.0 terminology (`gemini-3.8-live` `/run_live` on M34, `lowlevel.Server` + `FastMCP` on M32, cross-links Variants A / B / C at top). |
| **Instructor Playbook & Trap-FAQ** | `slides/INSTRUCTOR_PLAYBOOK.md` + `slides/instructor-faq.json` | **Instructor-Only (`solution`)** | Pre-class setup checklist, pacing emergency valves (*"15 min behind schedule? Cut X, keep Y"*), and **32 high-frequency tough classroom questions** across Parts 1–8 + Module 48 SDD (*"ADK `@node` vs LangGraph?"*, *"Why `LlmResponse.content` vs `.candidates`?"*, *"Doesn't SDD slow down agile teams?"*, *"Why `421` on Cloud Run `FastMCP`?"*, etc.). |
| **Live `/presenter` `💬 FAQ` Drawer + Top-Bar Polish** | `scripts/build_slides.py`, `doc/src/pages/presenter.js`, `doc/src/pages/presenter.module.css` | **PIN-Gated (`/presenter`)** | Compiles `adk-<deckKey>-instructor-faq.json`, adds `💬 FAQ (F)` slide-over panel auto-filtered to the active module/part, adds multi-vote `1–4` option toggles on `ask_the_class`, and keeps `.topBar` single-row on `35m–50m` labs. |

---

## Tech Stack

- **Docusaurus 3 (`doc/`):** Markdown course guides in `training/`, sidebar config in `doc/sidebars.js`, React presenter console in `doc/src/pages/presenter.js`.
- **PIN-Keyed Static Asset Pipeline (`scripts/build_slides.py` + `scripts/validate_slides.py`):** Compiles `slides/instructor-faq.json` → `doc/static/decks/adk-<deckKey>-instructor-faq.json` without touching any `.pptx` binary.

---

## Commands

```bash
# 1. Compile ONLY the PIN-keyed instructor FAQ JSON (zero .pptx binary churn!)
.venv/bin/python scripts/build_slides.py --faq-only

# 2. Run all 50-module slide, vault, solution, and rubric validators
.venv/bin/python scripts/validate_slides.py
.venv/bin/python scripts/validate_vaults.py
.venv/bin/python scripts/test_solutions.py --ignore-missing-optional
.venv/bin/python scripts/grade_lab.py --all

# 3. Build production Docusaurus bundle & verify zero secret/FAQ leaks in client JS
npm --prefix doc run build
! grep -rn "speakerNotes" doc/build/assets/js/
! grep -rn "TRAP_QUESTION_MARKER" doc/build/assets/js/
```

---

## Project Structure

```text
specs/SPEC-classroom-tracks-and-instructor-faq.md   → Approved specification
training/variant-a-1-day-workshop.md                → Upgraded 1-Day Fast-Track (ADK 2.0 + M48 SDD)
training/variant-b-2-day-ilt.md                     → Upgraded 2-Day Standard ILT (scaffold create + @node + SDD)
training/variant-c-3-day-masterclass.md             → NEW 3-Day Enterprise Masterclass & Architecture Track
training/timetable-ilt.md                           → Synced Master 8-Day ILT Timetable + Variant A/B/C selector table
doc/sidebars.js                                     → Registers variant-c-3-day-masterclass under Course Guides
slides/INSTRUCTOR_PLAYBOOK.md                       → Instructor-only Run-of-Show, Pacing Levers & 32 Trap FAQs
slides/instructor-faq.json                          → Structured per-Part & per-Module Trap FAQs + Pacing Tips
doc/static/decks/adk-<deckKey>-instructor-faq.json  → PIN-protected JSON fetched by /presenter on unlock
doc/src/pages/presenter.js                          → Adds 💬 FAQ (F) drawer, multi-vote 1–4 toggles & 1-row topBar
doc/src/pages/presenter.module.css                  → Responsive styling for FAQ drawer & compact module selector
```

---

## Code Style (`slides/instructor-faq.json` Entry Pattern)

```json
{
  "id": "faq-m20-langgraph",
  "part": 3,
  "modules": ["19", "20", "21", "22"],
  "question": "How is ADK 2.0 Workflow + @node different from LangGraph?",
  "shortAnswer": "ADK 2.0 uses standard async Python and unified Nodes—no custom state-reducer DSL required.",
  "spokenBullets": [
    "In ADK 2.0, static edges handle fixed fan-out/fan-in (`JoinNode`), while `@node` is just ordinary `async def` Python calling `await ctx.run_node(...)`.",
    "Every `Agent`, `Workflow`, and `@node` function shares one Node interface—so the exact same unit plugs into a graph OR `Agent(tools=[...])`.",
    "You get built-in OpenTelemetry Schema v2 spans, `adk eval` trajectory scoring, and `agents-cli` Cloud Run / Agent Runtime deployment out of the box."
  ],
  "pacingTip": "If running 10m behind on Day 2, demo Module 21 Dict Edges live in 8m and keep full hands-on time for Module 20 `@node`."
}
```

---

## Testing Strategy

1. **CLI & Link Verification:** Verify every relative module link (`./moduleXX-.../`) across `variant-a`, `variant-b`, `variant-c`, and `timetable-ilt.md` resolves to an existing directory and Docusaurus builds with `0` broken links (`onBrokenLinks: 'throw'`).
2. **Zero-Churn & Confidentiality Gate:** Confirm `git status` shows **zero** modified `.pptx` or `moduleXX-*.json` files, `validate_slides.py` + `validate_vaults.py` + `test_solutions.py` + `grade_lab.py --all` pass `50/50`, and `grep` confirms zero FAQ or `speakerNotes` strings in `doc/build/assets/js/`.
3. **3-Round Adversarial Debate v2.0 (`0 OPEN`):** Blind R1 + Selective R2 Cross-Fire + R3 Judge across UX/Classroom Pacing, QA/Link & CLI Accuracy, Performance/Bundle Size, and Security/Branch-Sync Isolation (`sync-main.yml` dry-run check).
4. **Live Browser `user-journey` (`1440×900`):** Navigate `/docs/variant-a-1-day-workshop`, `/docs/variant-b-2-day-ilt`, `/docs/variant-c-3-day-masterclass`, and `/presenter` (testing `💬 FAQ` / `Key F` drawer filtering across modules, multi-vote `1–4` pills on `ask_the_class`, single-row `.topBar` on Module 50's `50m` timer, and `0px` teleprompter scroll at `18px`).

---

## Boundaries

- **Always:**
  - Work on a dedicated feature branch `feat/classroom-tracks-and-instructor-faq` off `solution`.
  - Keep 100% of repository files in English (`GEMINI.md`).
  - Keep all 50 `slides/specs/moduleXX-*.json` and `.pptx` files untouched (`--faq-only` flag in `build_slides.py`).
  - Verify `.github/workflows/sync-main.yml` strips `slides/` and `doc/static/decks/` cleanly so `main` stays 100% student-safe.
- **Ask first:**
  - Changing any module's `README.md`, `lab.md`, or `lab-solution.md`.
- **Never:**
  - Expose `instructor-faq.json` answers or lab spoilers in public `training/*.md` files or unkeyed client bundles.
  - Push directly to `main`.

---

## Success Criteria

1. `variant-a` (`1-Day`), `variant-b` (`2-Day`), `variant-c` (`3-Day Masterclass`), and `timetable-ilt.md` are 100% aligned with ADK 2.0 (`Agent`, `gemini-3.8-flash`, `agents-cli scaffold create`), feature `Module 48 (Spec-Driven Development)`, and build in Docusaurus with zero broken links.
2. `slides/INSTRUCTOR_PLAYBOOK.md` and the live `/presenter` `💬 FAQ (F)` drawer give instant, module-aware answers to 30+ real classroom trap questions plus pacing cut/stretch tips, with zero leakage to student `main`.
3. `/presenter` supports multi-option classroom vote marking (`Keys 1–4`) on `ask_the_class` and maintains a single-row `.topBar` + `0px` teleprompter scroll at `1440×900` (`18px` font).
4. Adversarial Debate v2.0 (`0 OPEN`) and Live `user-journey` (`>= 9.5/10`) pass cleanly.

---

## Open Questions

- None — ready for your approval to build the **Classroom Tracks (`1-Day / 2-Day / 3-Day Masterclass`), Instructor Playbook & Live `/presenter` FAQ Drawer**!
