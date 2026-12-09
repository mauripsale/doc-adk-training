# Spec: End-to-End Curriculum Renumbering & Part 8 Capstone Re-Architecture (`Module 01` → `Module 50`)

## Assumptions Surfaced Up Front

1. **Zero Fractional Numbers Anywhere (`01` → `50`):** All 10 legacy fractional/underscore module IDs (`04_5`, `13_5`, `21_5`, `25_5`, `30_1`, `30_2`, `30_3`, `30_4`, `39_5`, `39_6`) are eliminated cleanly so the 50-module curriculum is numbered strictly **`Module 01` through `Module 50`** (`module01-<topic>` .. `module50-<topic>`).
2. **Logical Part 8 Capstone Finale:** The E-Commerce Distributed Shopping Capstone (formerly `Module 37`) moves after `Best Practices (45) → Plugins (46) → Agent Skills (47) → Spec-Driven Development (48)` to become **`Module 49`**, sitting right beside **`Module 50` (`Aegis SecOps Capstone`)** so both end-to-end capstones form the grand finale of Part 8 with 100% monotonic prerequisites.
3. **Full End-to-End Physical + UI Alignment:** Folders, URLs, Docusaurus sidebars, homepage tracks/cards, `ProgressContext`, `SolutionVault` (`moduleNumber="01".."50"`), `vaultRegistry.js`, `KnowledgeCheck` IDs, `scripts/rubrics/definitions.py`, `slides/specs/`, `slides/assets/`, compiled `doc/static/decks/` JSON/PPTX/WebP bundles, and course timetables/variants are all aligned to `01`..`50`.
4. **Strict Zero-Breakage Guarantee:**
   - Every previously published URL (`/docs/module04_5-.../`, `/docs/module30_1-.../lab`, `/docs/module39_6-.../`, etc., plus the 5 historical Part 3/Part 4 redirects) receives a **direct, single-hop client redirect** via `@docusaurus/plugin-client-redirects`.
   - Existing student checkmarks (`adk_student_progress_v1`), quiz mastery (`adk_quiz_mastery_v1`), and unlocked vaults (`adk_vault_v3_mod_*` → slug-scoped `adk_vault_v4_<moduleSlug>`) migrate **idempotently** without swap-cascade bugs.
   - `Module 48` (`Spec-Driven Development`) keeps its brand-new 13-slide didactic plain-language deck and 3-part teleprompter notes intact (updating only module/cross-link numbers `39.6 → 48` and `40 → 50`).

---

## Objective

Re-architect and renumber the entire **Google ADK 2.0: From Zero to Hero** curriculum into a contiguous, crystal-clear **`Module 01`–`Module 50`** sequence across **8 balanced Parts**, eliminating every decimal/underscore module identifier across filesystem paths, URLs, slides, graders, vaults, and docs—with **zero broken links, zero lost student progress, zero orphan deck bloat, and 100% green CI/student-main sync**.

### Canonical 50-Module Mapping (`Old` → `New 01..50`)

| New # | Old # | New Directory & URL Slug | Part |
| :---: | :---: | :--- | :--- |
| **`01`** | `01` | `module01-intro-to-ai-agents` *(unchanged)* | Part 1: Foundations (`01–08`) |
| **`02`** | `02` | `module02-environment-setup` *(unchanged)* | Part 1: Foundations (`01–08`) |
| **`03`** | `03` | `module03-first-agent-echo` *(unchanged)* | Part 1: Foundations (`01–08`) |
| **`04`** | `04` | `module04-agent-deep-dive` *(unchanged)* | Part 1: Foundations (`01–08`) |
| **`05`** | `04_5` | `module05-multi-model-litellm` | Part 1: Foundations (`01–08`) |
| **`06`** | `05` | `module06-running-agents` | Part 1: Foundations (`01–08`) |
| **`07`** | `06` | `module07-programmatic-execution` | Part 1: Foundations (`01–08`) |
| **`08`** | `07` | `module08-multimodal-and-images` | Part 1: Foundations (`01–08`) |
| **`09`** | `08` | `module09-intro-to-tools` | Part 2: Tools & Capabilities (`09–16`) |
| **`10`** | `09` | `module10-intro-custom-function-tools` | Part 2: Tools & Capabilities (`09–16`) |
| **`11`** | `10` | `module11-advanced-function-tools` | Part 2: Tools & Capabilities (`09–16`) |
| **`12`** | `11` | `module12-openapi-tools` | Part 2: Tools & Capabilities (`09–16`) |
| **`13`** | `12` | `module13-built-in-tools-grounding` | Part 2: Tools & Capabilities (`09–16`) |
| **`14`** | `13` | `module14-tool-context` | Part 2: Tools & Capabilities (`09–16`) |
| **`15`** | `13_5` | `module15-firestore-persistence` | Part 2: Tools & Capabilities (`09–16`) |
| **`16`** | `14` | `module16-third-party-tools` | Part 2: Tools & Capabilities (`09–16`) |
| **`17`** | `15` | `module17-intro-to-multi-agent-systems` | Part 3: Multi-Agent Systems (`17–24`) |
| **`18`** | `16` | `module18-collaborative-teams` | Part 3: Multi-Agent Systems (`17–24`) |
| **`19`** | `17` | `module19-static-orchestration` | Part 3: Multi-Agent Systems (`17–24`) |
| **`20`** | `18` | `module20-dynamic-orchestration` | Part 3: Multi-Agent Systems (`17–24`) |
| **`21`** | `19` | `module21-structured-routing` | Part 3: Multi-Agent Systems (`17–24`) |
| **`22`** | `20` | `module22-cyclic-workflows` | Part 3: Multi-Agent Systems (`17–24`) |
| **`23`** | `21` | `module23-distributed-graphs` | Part 3: Multi-Agent Systems (`17–24`) |
| **`24`** | `21_5` | `module24-mas-knowledge-milestone` | Part 3: Multi-Agent Systems (`17–24`) |
| **`25`** | `22` | `module25-state-and-memory` | Part 4: Production Readiness (`25–30`) |
| **`26`** | `23` | `module26-artifacts` | Part 4: Production Readiness (`25–30`) |
| **`27`** | `24` | `module27-evaluation` | Part 4: Production Readiness (`25–30`) |
| **`28`** | `25` | `module28-callbacks` | Part 4: Production Readiness (`25–30`) |
| **`29`** | `25_5` | `module29-rai-safety-plugins` | Part 4: Production Readiness (`25–30`) |
| **`30`** | `26` | `module30-observability` | Part 4: Production Readiness (`25–30`) |
| **`31`** | `27` | `module31-intro-to-mcp` | Part 5: MCP & Streaming UI (`31–34`) |
| **`32`** | `28` | `module32-building-mcp-tools` | Part 5: MCP & Streaming UI (`31–34`) |
| **`33`** | `29` | `module33-ui-integration-intro` | Part 5: MCP & Streaming UI (`31–34`) |
| **`34`** | `30` | `module34-custom-streaming-client` | Part 5: MCP & Streaming UI (`31–34`) |
| **`35`** | `30_1` | `module35-agents-cli-spec-and-scaffolding` | Part 6: AgentOps & Google Agents CLI (`35–38`) |
| **`36`** | `30_2` | `module36-agents-cli-eval-and-gepa` | Part 6: AgentOps & Google Agents CLI (`35–38`) |
| **`37`** | `30_3` | `module37-agents-cli-extensions-and-cicd` | Part 6: AgentOps & Google Agents CLI (`35–38`) |
| **`38`** | `30_4` | `module38-agents-cli-observability-and-cost` | Part 6: AgentOps & Google Agents CLI (`35–38`) |
| **`39`** | `31` | `module39-production-deployment-strategies` | Part 7: Cloud Runtimes & Enterprise (`39–44`) |
| **`40`** | `32` | `module40-deployment-cloud-run` | Part 7: Cloud Runtimes & Enterprise (`39–44`) |
| **`41`** | `33` | `module41-deployment-gke` | Part 7: Cloud Runtimes & Enterprise (`39–44`) |
| **`42`** | `34` | `module42-deploying-mcp-server-cloud-run` | Part 7: Cloud Runtimes & Enterprise (`39–44`) |
| **`43`** | `35` | `module43-deployment-agent-runtime` | Part 7: Cloud Runtimes & Enterprise (`39–44`) |
| **`44`** | `36` | `module44-gemini-enterprise` | Part 7: Cloud Runtimes & Enterprise (`39–44`) |
| **`45`** | `38` | `module45-best-practices` | Part 8: Architecture, SDD & Capstones (`45–50`) |
| **`46`** | `39` | `module46-plugins` | Part 8: Architecture, SDD & Capstones (`45–50`) |
| **`47`** | `39_5` | `module47-agent-skills` | Part 8: Architecture, SDD & Capstones (`45–50`) |
| **`48`** | `39_6` | `module48-spec-driven-development` | Part 8: Architecture, SDD & Capstones (`45–50`) |
| **`49`** | `37` | `module49-advanced-personalized-shopping-agent` | Part 8: Architecture, SDD & Capstones (`45–50`) |
| **`50`** | `40` | `module50-advanced-capstone-aegis-incident-response` | Part 8: Architecture, SDD & Capstones (`45–50`) |

---

## Tech Stack

- **Python 3.10+ (`uv` / `.venv`)**: Deterministic two-phase `git mv` + single-pass AST/regex migration tool (`scripts/renumber_curriculum.py`), `scripts/generate_vault_registry.py`, `scripts/apply_vault_to_labs.py`, `scripts/build_slides.py`, `scripts/validate_slides.py`, `scripts/validate_vaults.py`, `scripts/test_solutions.py`, and `scripts/grade_lab.py`.
- **Docusaurus `3.9.2` (`doc/`)**: `sidebars.js`, `docusaurus.config.js` (`@docusaurus/plugin-client-redirects`, `onBrokenLinks: 'throw'`), `ProgressContext.js`, `SolutionVault/index.js`, `KnowledgeCheck/index.js`, and `src/pages/index.js`.

---

## Commands

```bash
# 1. Execute deterministic 2-phase git mv + single-pass content migration
.venv/bin/python scripts/renumber_curriculum.py

# 2. Regenerate central Socratic Vault registry & re-sync all 50 lab.md SolutionVault blocks
.venv/bin/python scripts/generate_vault_registry.py
.venv/bin/python scripts/apply_vault_to_labs.py

# 3. Clean stale compiled decks and recompile all 50 slide decks (JSON + PPTX + WebP)
.venv/bin/python scripts/build_slides.py

# 4. Run full 50-module verification gates
.venv/bin/python scripts/validate_slides.py
.venv/bin/python scripts/validate_vaults.py
.venv/bin/python scripts/test_solutions.py --ignore-missing-optional
.venv/bin/python scripts/grade_lab.py --all

# 5. Production Docusaurus build (strict broken-link & client-redirect verification)
npm --prefix doc run build
```

---

## Project Structure

```text
training/module01-..<topic> .. module50-..<topic>/   → 50 contiguous module directories (README.md, lab.md, lab-solution.md, img/)
slides/specs/module01-..json .. module50-..json      → 50 slide deck specifications (moduleNumber "01".."50")
slides/assets/module01-.. .. module50-../            → 50 Ligne Claire asset folders
doc/static/decks/                                    → Cleanly regenerated 50 JSON/PPTX/WebP bundles (zero stale old-slug files)
doc/sidebars.js                                      → 8 Parts (01–08, 09–16, 17–24, 25–30, 31–34, 35–38, 39–44, 45–50)
doc/docusaurus.config.js                             → Direct single-hop client redirects for all 46 renamed slugs + 5 historical slugs
doc/src/context/ProgressContext.js                   → Updated CURRICULUM_MODULES + full idempotent LEGACY_PREFIX_MAP
doc/src/components/SolutionVault/index.js            → Slug-scoped adk_vault_v4_<moduleSlug> storage key + legacy v3 fallback read
doc/src/components/KnowledgeCheck/index.js           → Idempotent LEGACY_QUIZ_ID_MAP for renamed mXX-* quiz IDs
scripts/rubrics/definitions.py                       → RUBRICS keys "01".."50" with updated module_id and theory_ref
scripts/generate_vault_registry.py                   → VAULT_DATA keys "01".."50" with updated hint/question module references
README.md, timetable-*.md, variant-*.md              → Root + training/ synchronized course guides & timetables
```

---

## Code Style

Single-pass dictionary callback substitution (never sequential `replace()` loops that would cascade `05 → 06 → 07`):

```python
SLUG_RE = re.compile(r"\bmodule(?:\d{2}(?:_\d+)?)-[a-z0-9-]+\b")

def rewrite_slugs_single_pass(text: str, slug_map: dict[str, str]) -> str:
    """Replaces old module slugs with new slugs in a single non-cascading pass."""
    return SLUG_RE.sub(lambda m: slug_map.get(m.group(0), m.group(0)), text)
```

---

## Testing Strategy

1. **Zero-Cascade Invariant Check:** Assert `len(glob("training/module*")) == 50`, exact directory set `module01-*`..`module50-*`, and `0` remaining references to `module04_5`, `module13_5`, `module21_5`, `module25_5`, `module30_1..4`, `module39_5`, or `module39_6` outside `docusaurus.config.js` redirects, `ProgressContext.js` / `SolutionVault` legacy migration maps, and historical `specs/` / `archive/` logs.
2. **All 4 Automated Python Suites (`50/50 PASS`):** `validate_slides.py`, `validate_vaults.py`, `test_solutions.py --ignore-missing-optional` (verifying 1:1 `<SolutionVault>` vs `lab-solution.md` parity), and `grade_lab.py --all`.
3. **Strict Docusaurus Production Build:** `npm --prefix doc run build` (`onBrokenLinks: 'throw'` + `@docusaurus/plugin-client-redirects` target existence check).
4. **Empirical Student Simulation (`GEMINI.md` Zero-Trust Mandate):** Physical simulation check on `module48-spec-driven-development` + `module50-advanced-capstone-aegis-incident-response` verifying `grade_lab.py` auto-detection and lab code execution.
5. **Adversarial Debate v2.0 + Live Browser `user-journey`:** Verify sidebar navigation (`01 → 50`), homepage track links, legacy URL redirect (`/docs/module39_6-spec-driven-development/` → `/docs/module48-spec-driven-development/`), `SolutionVault` quiz/token unlock (`adk-module-48`), and `/presenter` console.

---

## Boundaries

- **Always:**
  - Create a dedicated feature branch (`feat/curriculum-50-renumbering`) from `solution`; never push directly to `main`.
  - Use two-phase `git mv` (`old → _renum_tmp_NN → new`) so Git tracks renames cleanly without path collisions.
  - Remove stale `doc/static/decks/adk-*` and `doc/static/decks/img/adk-*` files before recompiling all 50 decks so repository size does not bloat.
  - Keep all repository files, UI strings, slides, comments, and docs 100% in **English** (`GEMINI.md`).
- **Ask first:**
  - Changing any module's pedagogical code logic, ADK 2.0 API patterns, or adding npm/Python dependencies.
  - Deleting or altering historical spec archives under `archive/` or `specs/`.
- **Never:**
  - Run chained sequential regex replacements (`05 → 06` followed by `06 → 07`).
  - Create multi-hop redirect chains (`A → B → C`) in `docusaurus.config.js`.
  - Leak `lab-solution.md`, `slides/`, `doc/static/decks/`, `specs/`, or `tasks/` onto the public `main` branch.

---

## Success Criteria

1. Exactly **50 directories** named `training/module01-<topic>` through `training/module50-<topic>` exist in strict numerical order `01..50` with **zero** `_` fractional IDs.
2. Part 8 ends cleanly with `45 Best Practices → 46 Plugins → 47 Agent Skills → 48 Spec-Driven Development → 49 Personalized Shopping Capstone → 50 Aegis Incident Response Capstone`.
3. `validate_slides.py`, `validate_vaults.py`, `test_solutions.py`, `grade_lab.py --all`, and `npm --prefix doc run build` all pass `50/50` (`100%`) with `0` broken links.
4. Navigating to any legacy URL (e.g., `/docs/module04_5-multi-model-litellm/`, `/docs/module30_1-agents-cli-spec-and-scaffolding/lab`, `/docs/module39_6-spec-driven-development/`, `/docs/module37-advanced-personalized-shopping-agent/`) redirects cleanly in the browser to its new `module01..module50` route, and pre-existing `localStorage` student progress/vault unlocks are preserved.
5. `sync-main.yml` syncs cleanly to `main` with `0` restricted instructor/solution files leaked.

---

## Open Questions

- None — ready for your approval to proceed to Plan → Tasks → Implement.
