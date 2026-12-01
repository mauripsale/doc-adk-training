# Implementation Plan: ADK Classroom Dual-Engine Slide System (Wave 1 -> Wave 3)

## Architecture & Component Dependencies

1. **Instructor Auth & Student Isolation (`instructor-auth`)**
   - `scripts/set_instructor_pin.py`: Generates salted SHA-256 hash (`SALT = "adk-zero-to-hero-instructor-v1:"`) and deterministic 8-char `.pptx` filename prefix (`deckKey`) stored in `doc/src/data/instructorConfig.json`. Never stores plaintext PIN.
   - `doc/src/context/InstructorContext.js`: Global React Context listening for `Ctrl+Alt+I`, `Cmd+Shift+I` / `Ctrl+Shift+I`, and 5 rapid clicks on the navbar logo. Opens native `<dialog>` (`showModal()`) for PIN entry, validates SHA-256 hash, persists in `localStorage` (`adk_instructor_auth_v1`), and syncs `sessionStorage.setItem('adk_instructor_mode', 'true')` + custom event `adk-instructor-changed` so `SolutionVault` and `DocCompletionCard` unlock/lock immediately.
   - `.github/workflows/sync-main.yml`: Strips `slides/`, `doc/static/decks/`, and `SPEC_CLASSROOM_SLIDES.md` when syncing `solution` -> `main`.

2. **Slide Schema, Validator & OpenXML `.pptx` Compiler (`slide-schema-validator`, `pptx-compiler`)**
   - `slides/specs/<moduleSlug>.json`: Single Source of Truth per module (8–12 slides across 8 pedagogical archetypes: `cover`, `problem_hook`, `architecture_flow`, `bento_pillars`, `code_spotlight`, `ask_the_class`, `gotchas_comparison`, `lab_briefing`, `debrief`).
   - `scripts/validate_slides.py`: Validates slide count (8–12), speakerNotes (>= 20 words), English-only compliance, ADK 2.0 patterns (`gemini-3.8-flash` / `gemini-3.8-live`, no `.candidates` or `gemini-3.5-flash`), code line budget (<= 20 lines), and OpenXML `.pptx` geometry/notes integrity.
   - `scripts/build_slides.py`: Compiles `slides/specs/*.json` into:
     - `doc/src/data/slidesRegistry.js` (Web Presenter registry)
     - `doc/static/decks/adk-<deckKey>-<moduleSlug>.pptx` (Widescreen `13.333" x 7.5"` native PowerPoint / Google Slides files with editable shapes, Bento cards, dark IDE code blocks with Python/Bash syntax coloring, vector architecture flow diagrams, and Speaker Notes).

3. **Web 16:9 Presenter & Dual-Screen Presenter Console (`web-presenter-engine`)**
   - `doc/src/components/InstructorSlideBar/`: Injected via `doc/src/theme/DocItem/Content/index.js` on module pages ONLY when `isInstructor === true` (zero DOM footprint for students). Offers **Present Slides (16:9)**, **Presenter Console (Dual-Screen)**, **Download `.pptx`**, and **Lock Instructor Mode**.
   - `doc/src/components/SlidePresenter/`: Native `<dialog>` full-screen 16:9 (`1280x720` scaled via `ResizeObserver`), Light/Dark theme switch (`T`), Code Line Spotlight (`ArrowDown`/`ArrowUp` through `spotlightSteps`), Socratic Answer Reveal (`Space`), Laser Pointer (`L`), Slide Grid Overview (`G`), and real-time `BroadcastChannel('adk-slide-presenter-v1')` sync.
   - `doc/src/pages/presenter.js`: Dedicated second-window Presenter Console (`/doc-adk-training/presenter?module=<slug>`) displaying Current Slide, Next Slide preview, high-legibility Speaker Notes, Wall Clock + Lesson Stopwatch + Lab Countdown Timer, Spotlight step controls, and Slide Jumper.

4. **Content Production Waves**
   - **Wave 1 (Pilot):** `module27-intro-to-mcp` & `module31-production-deployment-strategies` + Adversarial Debate + Live Browser User Journey -> Instructor Gate.
   - **Wave 2 (Classroom Priority — Parts 5–7):** Remaining 13 modules (`28–30, 32–36, 37–40` incl. `39.5`) = 15/15 Part 5–7 modules.
   - **Wave 3 (Full Curriculum — Parts 1–4):** Remaining 30 modules (`01–26` incl. `04.5, 13.5, 21.5, 25.5`) = 45/45 modules.
