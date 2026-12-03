# Spec: Wave A — P0 Live-Classroom Alignment to `google-agents-cli v1.16+`

## 1. Objective
Eliminate all 4 P0 live-classroom discrepancies between Part 6 (`Modules 30.1–30.4` + v3 Slides + Part 7 handoff) and `google-agents-cli v1.16+` without changing the 49-module / 8-part structure, folder names, or canonical `support-ops-agent` (`TCK-1042` / `TCK-2088`) storyline, while adding explicit classroom wallet-protection & teardown callouts to cloud deployment labs.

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

## 3. Project Structure & Scope of Changes
1. **P0.1 — Module `30.1` (`training/module30_1-agents-cli-spec-and-scaffolding/*`, `slides/specs/module30_1-agents-cli-spec-and-scaffolding.json`):**
   - Replace hardcoded `http://127.0.0.1:8000` with dynamic port resolution from `.google-agents-cli/run_server.json` (default `18080`), inspect `/a2a/app/.well-known/agent-card.json`, test `--mode a2a`, and shut down cleanly with `agents-cli run --stop-server`.
   - Remove deprecated `--agent adk@data-science`, update `google/adk-samples` to `google/adk-recipes`, update CLI version references from `v1.10` to `v1.16+`, and explain how lowering `acli_version` in `agents-cli-manifest.yaml` previews `scaffold upgrade --dry-run` diffs.
2. **P0.2 — Modules `30.2` & `30.3` (`training/module30_2-*/*`, `training/module30_3-*/*`, `slides/specs/module30_2-*.json`, `slides/specs/module30_3-*.json`, `scripts/generate_vault_registry.py`):**
   - Document native `thresholds:` in `eval_config.yaml` and `--fail-under METRIC=SCORE` in `v1.16+` alongside the default ungated (`NOT GATED` = exit `0`) behavior and the silent inference-crash blind spot in `eval generate` (`EvaluationDataset(eval_cases=successes)`) and `eval submit`.
   - Frame `verify_eval_gate.py` + `commands.override.deploy` around the 3 real gaps `--fail-under` cannot close: blocking bare `agents-cli deploy` when no fresh scorecard exists, enforcing `num_cases_total >= min_cases` against dropped errored traces, and org-wide policy enforcement via `agents-cli-extension.yaml`. Update `google/agents-cli/extensions/langchain` to `google/agents-cli-extensions`.
3. **P0.3 — Module `30.4` (`training/module30_4-*/*`, `slides/specs/module30_4-*.json`):**
   - Align Slide 6 and Slide 11 in `module30_4-agents-cli-observability-and-cost.json` to `49.05% (152,850 tokens)` and `gen_ai_client_inference_operation_details`.
   - Fix `sql/daily_finops_summary.sql` and `finops_telemetry_audit.py` to match `genai_logs_schema.json` (`spanId` camelCase and `labels.gen_ai_response_finish_reasons`), and append `Active customer tier: {user:customer_tier?}` at the tail of `STATIC_SLA_SOP` to preserve prefix cache hits.
4. **P0.4 — Classroom Wallet Protection & Teardown (`training/module30_4-*/README.md`, `training/module32-deployment-cloud-run/lab.md`, `training/module35-deployment-agent-runtime/lab.md`):**
   - Contrast imperative `agents-cli deploy` (`min_instances=0`, `$0/month` idle) against declarative `agents-cli infra --apply` (`min_instances=1`, `$119-$700/month` production SLA floor) and provide explicit end-of-lab teardown commands.

## 4. Boundaries & Success Criteria
- Strictly English across all repository files (`GEMINI.md`).
- Default model `gemini-3.8-flash`; zero `.candidates`; 1:1 parity between `lab.md` `<SolutionVault>` and `lab-solution.md`.
- Zero occurrences of `:8000` on `--start-server`, `adk@data-science`, `adk-samples`, `span_id` on raw sink table, or `57.55%` / `127,350` in `30.4` slides.
