# Tasks — Classroom Tracks & PIN-Protected Instructor Trap-FAQ

- [x] Task 1: Branch, spec archival, and planning setup
  - Acceptance: `feat/classroom-tracks-and-instructor-faq` created off `solution`, spec archived, `tasks/plan.md` & `tasks/todo.md` written.
  - Verify: `git branch --show-current`.
  - Files: `specs/SPEC-classroom-tracks-and-instructor-faq.md`, `tasks/plan.md`, `tasks/todo.md`

- [x] Task 2A: Upgrade `1-Day` & `2-Day` guides, author `Variant C: 3-Day Masterclass`, and sync `timetable-ilt.md` + `sidebars.js`
  - Acceptance: Legacy `LlmAgent`/`agents-cli create` fixed, `Module 48` SDD integrated, `variant-c-3-day-masterclass.md` created & wired in `doc/sidebars.js`, all module links valid.
  - Verify: Link check + `npm --prefix doc run build`.
  - Files: `variant-a-1-day-workshop.md`, `variant-b-2-day-ilt.md`, `variant-c-3-day-masterclass.md`, `timetable-ilt.md`, `timetable-self-service.md`, `README.md`, `doc/sidebars.js`, `doc/docusaurus.config.js`

- [x] Task 2B: Author `slides/instructor-faq.json` & `slides/INSTRUCTOR_PLAYBOOK.md`
  - Acceptance: 32 crisp classroom trap FAQs + pacing levers across Parts 1–8 (`01–50`), T-24h/T-15m checklists, demo fallback guide, 100% English, zero `gemini-3.5` / `.candidates`.
  - Verify: JSON schema & `FORBIDDEN_PATTERNS` check.
  - Files: `slides/instructor-faq.json`, `slides/INSTRUCTOR_PLAYBOOK.md`

- [x] Task 2C: Add `--faq-only` compiler, `/presenter` `💬 FAQ (F)` drawer, multi-vote `1–4` toggles & 1-row `.topBar`
  - Acceptance: `build_slides.py --faq-only` emits `adk-<deckKey>-instructor-faq.json` with zero `.pptx` churn; `/presenter` opens module-filtered left-side FAQ drawer (`F`/`?`), toggles multi-votes (`1–4` + `R`), and keeps `.topBar` 1-row (`42px`) on `50m` labs.
  - Verify: `build_slides.py --faq-only` + `validate_slides.py` + `npm --prefix doc run build`.
  - Files: `scripts/build_slides.py`, `scripts/validate_slides.py`, `doc/src/pages/presenter.js`, `doc/src/pages/presenter.module.css`, `doc/src/components/SlidePresenter/SlideCanvas.js`, `doc/src/components/SlidePresenter/SlideCanvas.module.css`, `doc/src/components/SlidePresenter/index.js`, `doc/src/components/InstructorSlideBar/index.js`, `doc/src/context/InstructorContext.js`, `doc/src/utils/deckCache.js`, `doc/src/constants/presenter.js`

- [x] Task 3: Compile PIN-keyed FAQ, run full 50-module validation & verify zero leaks
  - Acceptance: `50/50` validators pass, Docusaurus builds cleanly, zero FAQ/`speakerNotes` strings in `doc/build/assets/js/`, zero `.pptx` churn.
  - Verify: Automated CLI suite.
  - Files: `doc/static/decks/adk-*-instructor-faq.json`

- [x] Task 4: 3-Round Adversarial Debate v2.0 (`0 OPEN`)
  - Acceptance: Blind R1 + Selective R2 Cross-Fire + R3 Judge patches verified (`0 OPEN` in Conflict Ledger).
  - Verify: Re-run build & validators.
  - Files: Scoped track/FAQ/presenter files

- [x] Task 5: Live Browser `user-journey` (`1440×900`) & Release to `solution` / `main`
  - Acceptance: Live verification of Variants A/B/C, `/presenter` `💬 FAQ (F)` drawer, multi-vote `1–4`, 1-row `.topBar`, `0px` teleprompter scroll (`9.8/10`), merged to `solution` and synced to `main` (`ZERO_STUDENT_MAIN_LEAKS_VERIFIED`).
  - Verify: Chrome DevTools telemetry + PR audit.
  - Files: `classroom_tracks_and_faq_report.md`
