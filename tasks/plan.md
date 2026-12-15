# Technical Implementation Plan — Classroom Tracks (`1-Day / 2-Day / 3-Day Masterclass`) & Live `/presenter` Trap-FAQ Cheat Sheet

**Spec Reference:** `specs/SPEC-classroom-tracks-and-instructor-faq.md`

## 1. Components & Dependencies
1. **Public Course Delivery Tracks (`training/variant-{a,b,c}-*.md`, `training/timetable-ilt.md`, `doc/sidebars.js`):**
   - 100% English public guides synced to both `solution` and `main` (zero answer/quiz spoilers), fixing legacy `LlmAgent` / `agents-cli create` references, integrating `Module 48 (Spec-Driven Development)` across tracks, and introducing `Variant C: 3-Day Enterprise Masterclass`.
2. **Instructor-Only Playbook & Structured Trap-FAQ (`slides/INSTRUCTOR_PLAYBOOK.md`, `slides/instructor-faq.json`):**
   - Stored in `slides/` (automatically stripped from student `main` by `.github/workflows/sync-main.yml`), covering Run-of-Show checklists, pacing cut/stretch levers, live-demo fallback plans, and 32 high-frequency classroom trap questions across Parts 1–8 + SDD.
3. **PIN-Keyed FAQ Compiler & `/presenter` Ergonomics (`scripts/build_slides.py`, `scripts/validate_slides.py`, `doc/src/pages/presenter.js`, `doc/src/pages/presenter.module.css`, `doc/src/components/SlidePresenter/SlideCanvas.js`):**
   - `--faq-only` flag compiles `slides/instructor-faq.json` -> `doc/static/decks/adk-<deckKey>-instructor-faq.json` with zero `.pptx` churn.
   - `/presenter` adds `💬 FAQ (F)` slide-over drawer auto-filtered to active module/part, multi-vote `1–4` toggles on `ask_the_class`, and single-row `.topBar` width tuning at `1440×900`.

## 2. Parallel Execution Order
- **Step 1 (Sequential):** Branch setup, spec archival, `tasks/plan.md` & `tasks/todo.md`.
- **Step 2 (3-Way Parallel):**
  - Subagent A: Public course guides + `doc/sidebars.js` (`5` files).
  - Subagent B: `slides/instructor-faq.json` + `slides/INSTRUCTOR_PLAYBOOK.md` (`2` files).
  - Subagent C: `scripts/build_slides.py` (`--faq-only`), `scripts/validate_slides.py`, `presenter.js`, `presenter.module.css`, `SlideCanvas.js` (`5` files).
- **Step 3 (Sequential):** Run `.venv/bin/python scripts/build_slides.py --faq-only`, all 4 Python validators, Docusaurus build (`onBrokenLinks: 'throw'`), and leak checks.
- **Step 4 (Parallel R1 -> Selective R2 -> Judge R3):** 3-Round Adversarial Debate v2.0 (`0 OPEN`).
- **Step 5 (Live Browser):** `User Journey Tester` at `1440×900` verifying all 4 timetable/variant docs pages + `/presenter` `💬 FAQ (F)` drawer, multi-vote `1–4` toggles, 1-row `.topBar` on `50m` labs, and `0px` teleprompter scroll at `18px`.
- **Step 6 (Release):** Merge `--no-ff` to `solution`, push, verify `sync/solution-to-main` PR (`ZERO_STUDENT_MAIN_LEAKS_VERIFIED`), and deliver Italian visual report + quick Italian instructor cheat-sheet artifact.
