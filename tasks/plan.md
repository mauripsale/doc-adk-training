# Implementation Plan: End-to-End Curriculum Renumbering (`Module 01` → `Module 50`)

## 1. Architecture & Dependency Order

1. **Canonical Mapping Source of Truth (`scripts/renumber_curriculum.py`):**
   - Encodes the approved 50-row `(new_num, old_num, topic_slug, part_num, part_title)` table (`01..50`, moving `Shopping Agent Capstone` from `37` → `49` right before `50 Aegis Incident Response Capstone`).
   - Performs **Two-Phase Atomic `git mv`** (`old_path -> _renum_tmp_<new_num>_... -> new_path`) across:
     1. `training/module*` (46 moved directories; `01..04` unchanged)
     2. `slides/specs/module*.json` (46 moved JSON specs)
     3. `slides/assets/module*` (46 moved asset directories + two-phase `m<old>-` → `m<new>-` asset filename normalization)
   - Removes stale `doc/static/decks/adk-*` and `doc/static/decks/img/adk-*` via `git rm` prior to clean recompilation so zero orphaned `.pptx`/`.webp`/`.json` artifacts remain.

2. **Single-Pass Non-Cascading Content & Registry Rewrite:**
   - **Python Registries:**
     - `scripts/generate_vault_registry.py`: Parse `VAULT_DATA` via `ast.literal_eval`, re-key and sort `"01"`..`"50"`, single-pass rewrite internal `"Module X"` / `"Lab X"` strings, and regenerate `doc/src/data/vaultRegistry.js`.
     - `scripts/rubrics/definitions.py`: Parse each `ModuleRubric(...)` block by key, re-key and sort `"01"`..`"50"`, update `module_id="..."` and `theory_ref="Module NN ..."`.
     - `scripts/apply_vault_to_labs.py`: Update `<SolutionVault moduleNumber="NN">` in all 50 `lab.md` files (preserving 1:1 `lab-solution.md` body parity).
   - **Markdown, Slide Specs & Guides (Single-Pass Callback `re.sub`):**
     - Rewrite all `moduleXX(_Y)?-<topic>` slugs, `<SolutionVault moduleNumber="...">`, `<KnowledgeCheck id="mXX(_Y)?-..." />`, frontmatter `title` / `pagination_label`, `# Module X` / `# Lab X` headings, slide `moduleSlug` / `moduleNumber` / `partNumber` / `partTitle` / `id` / `kicker` / `image`, and prose `Module X` / `Lab X` references in **one simultaneous regex pass** so `05 → 06` never cascades into `06 → 07`.
     - Update `README.md`, `timetable-ilt.md`, `timetable-self-service.md`, `variant-a-1-day-workshop.md`, `variant-b-2-day-ilt.md`, and mirror copies in `training/`.

3. **Docusaurus Navigation, 1:1 Client Redirects & Idempotent `localStorage` Migration:**
   - `doc/sidebars.js`: Clean `01–08`, `09–16`, `17–24`, `25–30`, `31–34`, `35–38`, `39–44`, `45–50` categories.
   - `doc/src/pages/index.js`: Update `COURSE_TRACKS` (`Fast Track`, `Full Curriculum 01–50`, `Enterprise & Ops`) and `CURRICULUM_PARTS` (`PART 01`..`PART 08` ranges & target links).
   - `doc/docusaurus.config.js`: Direct single-hop `@docusaurus/plugin-client-redirects` from all 46 old `/docs/<oldSlug>/` & `/docs/<oldSlug>/lab` paths + updated 5 historical Part 3/4 redirects directly to their final `module01..50` targets.
   - `doc/src/context/ProgressContext.js`, `doc/src/components/KnowledgeCheck/index.js`, and `doc/src/components/SolutionVault/index.js`: Idempotent slug-based `LEGACY_PREFIX_MAP`, `LEGACY_QUIZ_ID_MAP`, and `adk_vault_v4_<moduleSlug>` (with one-time `adk_vault_v3_mod_<oldKey>` fallback).

## 2. Verification Checkpoints
1. Run `build_slides.py` (all 50 modules), `validate_slides.py`, `validate_vaults.py`, `test_solutions.py --ignore-missing-optional`, `grade_lab.py --all`, and `npm --prefix doc run build`.
2. Execute 3-Round Adversarial Debate v2.0 (`@ux-critic`, `@qa-hunter`, `@perf-spec`, `@sec-auditor` → Cross-Fire → Judge `0 OPEN`).
3. Execute Empirical Student Simulation (`module48` + `module50`) and Live Browser `user-journey` testing legacy URL redirects, `ProgressContext` + `SolutionVault` migration, sidebar `01..50`, and `/presenter`.
4. Merge `--no-ff` into `solution`, push `origin/solution`, audit automated `sync/solution-to-main` PR for zero leaks, and merge into `main`.
