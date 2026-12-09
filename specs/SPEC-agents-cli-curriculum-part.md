# Spec: Dedicated "Enterprise AgentOps with Google Agents CLI (`v1.10+`)" Part & Legacy Module Refactoring

> [!IMPORTANT]
> **Official Documentation Alignment (`google-agents-cli`):** Historical specification based on https://google.github.io/agents-cli/ (`lifecycle`, `cli`, `evaluation`, `eval-dataset-migration`, `extensions`, `observability`, `cost`, `debugging`, `cicd`, `security`) and repository guidelines in `GEMINI.md` (`gemini-3.8-flash`, Python 3.10+, ADK 2.0 `>= 2.1.0`, empirical `adk-student-evaluator` verification, and 100% English curriculum materials).

---

## 0. Capability Map & Execution Order (Phase 0 Decomposition)

Because this initiative spans 4 independently testable capabilities, work is decomposed into the following acyclic **Capability Map**:

| Module ID (Kebab-Case) | Responsibility | Target Files / Modules | Depends On |
| :--- | :--- | :--- | :--- |
| `core-curriculum-cleanup` | Remove deprecated patterns and align instructional boundaries in Parts 1–4 and 8 | Core Foundations, MAS, Evaluation, Observability, Best Practices, Skills | — |
| `agents-cli-part6-modules` | Author **Part 6: Enterprise AgentOps with `agents-cli`** (4 modules with `README.md`, `TODO` `lab.md`, `lab-solution.md`, and empirical verification) | Part 6 (`Modules 35–38` after contiguous renumbering) | `core-curriculum-cleanup` |
| `cloud-runtimes-part7-dedup` | Streamline the Deployment Part (**Part 7**, `Modules 39–44`) by removing duplicate scaffolding explanations and legacy pickle deployments | Part 7 (`Modules 39–44`) | `agents-cli-part6-modules` |
| `portal-and-slides-sync` | Synchronize Docusaurus navigation, student progress tracker, classroom timetables, and Dual-Engine v3 slide decks | `doc/sidebars.js`, `ProgressContext.js`, `timetable-*.md`, `slides/specs/*`, `slides/assets/*` | `agents-cli-part6-modules`, `cloud-runtimes-part7-dedup` |

**Build Order:** `core-curriculum-cleanup` → `agents-cli-part6-modules` → `cloud-runtimes-part7-dedup` → `portal-and-slides-sync`

---

## 1. Objective

Clearly separate two distinct engineering competencies across the curriculum:
1. **Building agent reasoning & graph workflows (pure `google-adk` — Parts 1–5):** Learners master `Agent`, `Tools`, `ToolContext`, `Workflow`, `@node`, `Callbacks`, `BasePlugin`, `MCP`, and `Streaming` with minimal cognitive load (`uv run adk web` / `adk run`) rather than 60 infrastructure files on Day 1.
2. **Engineering, evaluating, governing, and shipping production agents (`google-agents-cli` — Part 6 + Part 7 Cloud Runtimes):** Learners master the 8-phase `agents-cli` lifecycle, coding-agent skills, `EvaluationDataset` + user simulation + **GEPA** prompt optimization, **Enterprise CLI Extensions (`agents-cli-extension.yaml`)**, token FinOps, and multi-runtime cloud deployment with `Agent Identity`.

---

## 2. Tech Stack

- **Runtime & Package Manager:** Python `3.10+`, `uv`, `google-adk >= 2.1.0`
- **AgentOps Toolchain:** `google-agents-cli` (`agents-cli`), GenAI Eval SDK (`EvaluationDataset`), OpenTelemetry, Terraform
- **Standard Curriculum Agent Model:** **`gemini-3.8-flash`** (automated graders accept `gemini-3.8-flash`, `gemini-3.7-flash`, and `gemini-3.6-flash`)
- **Portal & Slide Engine:** Docusaurus 3 (`doc/`), Python OpenXML Slide Compiler (`scripts/build_slides.py` + `scripts/validate_slides.py`, `python-pptx`, `Pillow`)

---

## 3. Verification Commands

```bash
# 1. Verify locally installed agents-cli flags
agents-cli --version
agents-cli create --help
agents-cli eval --help
agents-cli extension --help

# 2. Compile and validate all 50 Dual-Engine slide decks
.venv/bin/python scripts/build_slides.py --all
.venv/bin/python scripts/validate_slides.py

# 3. Production static Docusaurus build (zero broken links)
npm --prefix doc run build
```

---

## 4. Boundaries

- **Always:**
  - Work on a dedicated feature branch off `solution`.
  - Author 100% of documentation, code, quizzes, slides, and speaker notes in **English**.
  - Use `gemini-3.8-flash` and modern ADK 2.0 accessors (`event.content`, `event.is_final_response()`).
- **Ask first:**
  - Running commands that provision billable Google Cloud resources (`agents-cli deploy` / `terraform apply` live).
- **Never:**
  - Push directly to `main`.
  - Include full lab solutions inside `lab.md` or leak solution spoilers into `code_spotlight` slides.

---

## 5. Success Criteria

- [x] 4 dedicated Part 6 AgentOps modules (`Modules 35–38`) authored with `README.md`, `TODO` `lab.md`, and `lab-solution.md`.
- [x] Legacy pickle deployment and obsolete eval JSON schemas removed from existing modules.
- [x] Docusaurus portal, slide decks, vaults, and graders pass 100% validation with zero broken links.
