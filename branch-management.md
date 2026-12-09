# Branch Management Guide (`solution` vs `main`)

This repository maintains a strict two-branch isolation model between instructor assets and the public student curriculum:

1. **`solution` (Instructor & Authoring Source of Truth):**
   - Contains the complete ADK 2.0 curriculum, `training/**/lab-solution.md` answer keys, `slides/specs/`, `slides/assets/`, and instructor build tooling (`scripts/build_slides.py`, `scripts/validate_slides.py`, `scripts/set_instructor_pin.py`).
   - Always branch feature work off `solution` (e.g., `git checkout -b feat/... solution`) and merge reviewed PRs back into `solution`.

2. **`main` (Student-Facing Public Branch):**
   - Must **never** contain `training/**/lab-solution.md`, `slides/`, `doc/static/decks/`, `tasks/`, `specs/`, or active instructor PIN hashes.
   - Automated synchronization runs via `.github/workflows/sync-main.yml`, opening a pull request against `main` with all instructor-only files scrubbed and verified fail-closed:
     ```bash
     find training -name 'lab-solution.md' -delete
     rm -rf slides doc/static/decks tasks specs
     rm -f scripts/build_slides.py scripts/validate_slides.py scripts/set_instructor_pin.py doc/src/data/slidesRegistry.js
     printf "export const SLIDES_MANIFEST = {};\n" > doc/src/data/slidesManifest.js
     printf '{"salt":"","pinSha256":"DISABLED_ON_STUDENT_BRANCH","deckKeyVerifier":"","iterations":10000,"version":2}\n' > doc/src/data/instructorConfig.json
     test ! -e slides && test ! -e doc/static/decks && test ! -e specs && test ! -e tasks && test -z "$(find training -name 'lab-solution.md')"
     ```
