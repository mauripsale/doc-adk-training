# Implementation Plan: Module 39.6 Didactic Slide Deck & Theory Clarity Redesign

1. **13-Slide Plain-Language Classroom Arc (`slides/specs/module39_6-spec-driven-development.json`):**
   - Slides 1–10 teach **what SDD is** and **how to practice it step-by-step** in everyday developer English, including live Markdown projector walkthroughs of a real `SPEC.md` (Slide 7) and a real `tasks/todo.md` (Slide 8), plus a 3-part teleprompter format (`OPENING HOOK` / `POINT AT SCREEN` / `NEXT SLIDE BRIDGE`) in every `speakerNotes` field.
   - Slide 11 bridges cleanly into the ADK 2.0 `SkillToolset` + human stop-gate agent without regex clutter, followed by Lab Briefing (Slide 12) and Pocket Checklist Debrief (Slide 13).
2. **Theory Prose Simplification (`training/module39_6-spec-driven-development/README.md`):**
   - Align Sections 1–4 to the exact same plain-English flow while keeping Section 5's technical ADK 2.0 reference intact for Lab 39.6.
3. **Validation, Adversarial Debate v2.0 & Live Presenter User Journey:**
   - Compile & validate `50/50` modules (`build_slides.py`, `validate_slides.py`, `validate_vaults.py`, `test_solutions.py`, `grade_lab.py --all`).
   - Run 3-round Adversarial Debate v2.0 (`0 OPEN`) auditing pedagogical clarity, Naive-Reader comprehension, technical accuracy, and presenter ergonomics.
   - Unlock Instructor Mode live in Chrome DevTools (`isolatedContext`), step through all 13 slides in `/presenter` + Slide Drawer, capture rendered screenshots of key slides for Maurizio's review, and release cleanly via `solution` → `sync-main.yml` PR (`0` leaks on `main`).
