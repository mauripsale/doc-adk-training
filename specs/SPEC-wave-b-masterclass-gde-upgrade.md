# Spec: Wave B — Masterclass GDE Pedagogical & Empirical Upgrade (`Parts 6 & 7`)

## 1. Objective
Upgrade Part 6 (`Modules 30.1–30.4`) and Part 7 (`Modules 31, 32, 35`) from a command-oriented CLI tour into a critical-thinking Google Developer Expert (GDE) Masterclass while keeping all 49 module URLs and the canonical `support-ops-agent` (`gemini-3.8-flash`) storyline intact:
1. **B1 (`Module 30.1`):** Pure ADK (`get_fast_api_app`) vs. `google-agents-cli` architectural decision compass + accurate SHA-256 whole-file comparison mechanics in `scaffold upgrade` (`scaffold/utils/upgrade.py`).
2. **B2 (`Modules 30.2 & 30.3`):** At-a-glance `EvaluationDataset` Shape A vs. Shape B pocket cheat-sheet, real local trace ingestion + strict path/role validation in `validate_eval_flywheel.py`, and an active **Shared-Responsibility Security Audit** on generated `.github/workflows/pr_checks.yaml`, `wif.tf`, and cloned `./agents-cli-extension.yaml` files in `Lab 30.3 Step 4`.
3. **B3 (`Module 30.4`):** Live $0 offline OpenTelemetry span redaction proof using `InMemorySpanExporter` (`call_llm` PII presence vs. `NO_CONTENT` redaction) + real in-memory `sqlite3` execution of `sql/daily_finops_summary.sql` inside `scripts/finops_telemetry_audit.py`.
4. **B4 (`Modules 30.1–35`):** Eliminate length-cue bias across `vaultRegistry.js` and `<KnowledgeCheck>` options (`ratio <= 1.4x`), add active-learning `# TODO` skeletons to `Lab 32`, and synchronize `<SolutionVault>` ↔ `lab-solution.md` section parity.
5. **B5 (`doc/static/img/`):** Compress `social-card.jpg` (`1200x630`, `< 150 KiB`) and `maurizio-avatar.jpg` (`400x400`, `< 45 KiB`).

## 2. Commands
```bash
ADK_INSTRUCTOR_PIN="adk-trainer-2026" .venv/bin/python scripts/build_slides.py --all
ADK_INSTRUCTOR_PIN="adk-trainer-2026" .venv/bin/python scripts/validate_slides.py
.venv/bin/python scripts/generate_vault_registry.py
.venv/bin/python scripts/validate_vaults.py
.venv/bin/python scripts/test_solutions.py --ignore-missing-optional
.venv/bin/python scripts/grade_lab.py --all
npm --prefix doc run build
```

## 3. Boundaries & Success Criteria
- Strictly English across all repository files (`GEMINI.md`); default model `gemini-3.8-flash`; zero `.candidates`.
- 100% $0 offline execution for `InMemorySpanExporter` and `sqlite3` rollup verification in `Lab 30.4`.
- Balanced option lengths across Socratic vaults (`30_1`–`35`) and `< 200 KiB` combined footprint for `social-card.jpg` + `maurizio-avatar.jpg`.
