---
sidebar_position: 2
title: "Challenge Lab"
pagination_label: "Module 30.3: Extensions, Polyglot Templates & CI/CD — 🧪 Challenge Lab"
---

import Setup from '../_setup-snippet.mdx';

# Lab 30.3: Enforcing Release Gates with CLI Extensions & Promoting to GitOps CI/CD

## Goal

In Module 30.2, you saw that default `agents-cli eval run` is ungated (`RESULT: NOT GATED` → `exit 0`), that `--fail-under` misses HTTP-500 inference crashes dropped by `eval generate` (`num_cases_total`), and that running `agents-cli deploy` directly never verifies whether an evaluation ran at all. In this hands-on challenge, you will harden **`support-ops-agent`** (`gemini-3.8-flash`) so an unverified, partial, or low-scoring build can **never** be deployed:

1. Build an automated evaluation gate script (`scripts/verify_eval_gate.py`) that inspects the newest `artifacts/grade_results/results_*.json` scorecard, enforces minimum evaluated case counts (`num_cases_total >= MIN_EVAL_CASES` and `num_cases_error == 0`) alongside rubric score thresholds, blocks failing builds (`exit code 1`), and delegates passing builds to `agents-cli deploy`.
2. Author a project-scoped **`agents-cli-extension.yaml`** (`schema: agents-cli-extension/v1alpha1`) registering `agents-cli check-gate` (`commands.add`) and wrapping `agents-cli deploy` (`commands.override`) with loop-free **`AGENTS_CLI_DISABLE_OVERRIDES=1`** delegation.
3. Prove empirically that a failing or dropped-case scorecard blocks `agents-cli deploy --dry-run` while a complete passing scorecard (`4.8`, `3` cases) delegates cleanly to the built-in Cloud Run dry-run plan without infinite recursion.
4. Promote your `support-ops-agent` prototype **in place** via `agents-cli scaffold enhance`, run a **Shared-Responsibility CI/CD Security Audit** (`agents-cli audit-cicd`) over the generated `.github/workflows/pr_checks.yaml`, and harden PR identity separation (`GCP_PR_CI_SERVICE_ACCOUNT`) + release-gate enforcement (`verify_eval_gate.py`) while keeping `app/agent.py` untouched.

<Setup/>

### Prerequisites

* Python 3.10+, [`uv`](https://docs.astral.sh/uv/), and `google-agents-cli` (`>= 1.16.0`) installed from Module 30.1.
* Your `support-ops-agent` directory from Modules 30.1–30.2.
  *(Starting fresh in Module 30.3? Run `agents-cli scaffold create support-ops-agent --agent adk --prototype --agent-guidance-filename GEMINI.md --skip-checks -y` from your parent workspace folder first—remember **never** to `mkdir` beforehand!)*

---

### Step 1: Implement the Scorecard Gate (`scripts/verify_eval_gate.py`)

Navigate into your `support-ops-agent` project root and create the `scripts/` and `artifacts/grade_results/` directories:

```shell
cd /path/to/your/adk-training/support-ops-agent
mkdir -p scripts artifacts/grade_results
```

Create `scripts/verify_eval_gate.py` using the starter skeleton below and complete the **`# TODO` blocks**:

```python
"""Evaluation release gate & CI/CD posture auditor for support-ops-agent (Module 30.3).

Enforces minimum evaluation rubric thresholds on the newest results_*.json
artifact before allowing cloud deployment, and audits scaffolded PR CI workflows.
"""

from __future__ import annotations

import argparse
import json
import math
import os
import re
import subprocess
import sys
from pathlib import Path
from typing import Any
import yaml

PROJECT_ROOT = Path(__file__).resolve().parents[1]
DEFAULT_MIN_SCORE_5PT = 4.0
DEFAULT_MIN_SCORE_UNIT = 0.85
DEFAULT_MIN_CASES = 3
# Scaffolded `custom_response_quality` uses 1-5; managed & custom Python metrics use 0.0-1.0:
FIVE_POINT_METRICS = frozenset({"custom_response_quality"})


def find_latest_scorecard(results_dir: Path) -> Path | None:
    """Return the newest results_*.json scorecard in artifacts/grade_results/."""
    # TODO 1: Locate regular non-symlink files matching `results_*.json` inside `results_dir`
    # whose `.resolve()` stays inside `PROJECT_ROOT`, sort by `(path.stat().st_mtime, path.name)`,
    # and return the newest `Path` (or `None` if no scorecard exists).
    pass


def validate_case_coverage(payload: dict[str, Any]) -> list[str]:
    """Verify minimum evaluated case count and zero grading errors across metrics."""
    min_cases = max(1, int(os.environ.get("MIN_EVAL_CASES", str(DEFAULT_MIN_CASES))))
    # TODO 1b: Inspect each dict entry in `payload.get("summary_metrics") or []`:
    # - Reject any metric with `int(entry.get("num_cases_error") or 0) > 0`.
    # - Reject any metric with `int(entry.get("num_cases_total") or 0) < min_cases`
    #   (guards against `eval generate` silently omitting HTTP-500 crashed cases!).
    # Return a list of human-readable issue strings (empty list == valid).
    return []


def extract_metric_scores(payload: dict[str, Any]) -> list[tuple[str, float, float]]:
    """Extract (metric_name, actual_score, required_threshold) from a scorecard JSON."""
    min_5pt = max(1.0, float(os.environ.get("MIN_EVAL_SCORE", str(DEFAULT_MIN_SCORE_5PT))))
    min_unit = max(0.5, float(os.environ.get("MIN_UNIT_EVAL_SCORE", str(DEFAULT_MIN_SCORE_UNIT))))

    # TODO 2: Read `payload.get("summary_metrics")` (return `[]` if missing or not a list).
    # For each dict entry in `summary_metrics`:
    # 1. Read `name` from `entry.get("metric_name") or entry.get("name") or "unknown_metric"`,
    #    normalize `base = re.sub(r"_v\d+$", "", name.lower())`, and skip `*_count` metrics.
    # 2. Read `raw` from `entry.get("mean_score")` (falling back to `entry.get("score")` if None).
    #    Use `float("nan")` if `raw is None` or `isinstance(raw, bool)` so fail-closed checks catch it.
    # 3. Choose `threshold = min_5pt` if `base in FIVE_POINT_METRICS`, otherwise `min_unit`.
    # 4. Append `(name, float(raw), threshold)` and return the list.
    return []


def audit_cicd_posture(project_root: Path) -> list[str]:
    """Audit `.github/workflows/pr_checks.yaml` for shared-responsibility security gaps."""
    pr_workflow = project_root / ".github" / "workflows" / "pr_checks.yaml"
    if not pr_workflow.exists() or pr_workflow.is_symlink() or not pr_workflow.resolve().is_relative_to(project_root.resolve()):
        return [f"Missing or unsafe workflow file: {pr_workflow}"]
    # TODO 2b: Parse `pr_workflow` structurally with `yaml.safe_load(...)` and verify:
    # 1. Trigger uses `pull_request` (never `pull_request_target`) and `paths` (if set)
    #    includes `'agents-cli-extension.yaml'` and `'scripts/**'`.
    # 2. No step authenticates via `secrets.GCP_SERVICE_ACCOUNT` (`cicd_runner_sa`);
    #    require a dedicated read-only identity (e.g. `secrets.GCP_PR_CI_SERVICE_ACCOUNT`).
    # 3. An active (`if` not False/'false') `run:` step executes `verify_eval_gate.py`
    #    (without `--audit-cicd`) or `uvx --from google-agents-cli agents-cli check-gate`.
    return []


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(add_help=False)
    parser.add_argument(
        "--delegate-deploy",
        action="store_true",
        help="Delegate to built-in `agents-cli deploy` after passing the gate.",
    )
    parser.add_argument(
        "-n",
        "--dry-run",
        action="store_true",
        help="Track dry-run mode (re-forwarded on delegation) so synthetic offline scorecards never ship live.",
    )
    parser.add_argument(
        "--audit-cicd",
        action="store_true",
        help="Audit `.github/workflows/pr_checks.yaml` for PR identity & eval-gate hardening.",
    )
    parser.add_argument(
        "--results-dir",
        default="artifacts/grade_results",
        help="Directory containing results_*.json evaluation scorecards.",
    )
    # `parse_known_args` captures gate flags while preserving caller flags in `extra_args`!
    args, extra_args = parser.parse_known_args(argv)
    if args.dry_run:
        extra_args = ["--dry-run", *extra_args]

    if args.audit_cicd:
        findings = audit_cicd_posture(PROJECT_ROOT)
        if findings:
            print("❌ CI/CD POSTURE AUDIT FAILED (.github/workflows/pr_checks.yaml):", file=sys.stderr)
            for item in findings:
                print(f"   - {item}", file=sys.stderr)
            return 1
        print("✅ CI/CD POSTURE AUDIT PASSED (.github/workflows/pr_checks.yaml hardened).")
        return 0

    raw_results_dir = Path(args.results_dir)
    results_dir = (
        raw_results_dir
        if raw_results_dir.is_absolute()
        else (PROJECT_ROOT / raw_results_dir)
    ).resolve()
    if not results_dir.is_relative_to(PROJECT_ROOT):
        print(
            f"❌ RELEASE GATE BLOCKED: '--results-dir' must remain inside '{PROJECT_ROOT}'.",
            file=sys.stderr,
        )
        return 1

    latest = find_latest_scorecard(results_dir)
    if latest is None:
        print(
            f"❌ RELEASE GATE BLOCKED: No evaluation scorecard (results_*.json) found in '{results_dir}'.\n"
            "   Run `agents-cli eval run` before attempting deployment.",
            file=sys.stderr,
        )
        return 1

    try:
        payload = json.loads(latest.read_text(encoding="utf-8"))
    except (OSError, json.JSONDecodeError) as exc:
        print(
            f"❌ RELEASE GATE BLOCKED: Could not parse scorecard '{latest}': {exc}",
            file=sys.stderr,
        )
        return 1

    # TODO 3: First call `validate_case_coverage(payload)` and block (exit 1) if any
    # coverage/error issues are returned; then call `extract_metric_scores(payload)` and
    # collect all `(name, score, threshold)` entries where `not (math.isfinite(score) and score >= threshold)`.
    # If any check failed (or `checks` is empty):
    # - Print a clear `❌ RELEASE GATE BLOCKED` error banner and each failure to `sys.stderr`.
    # - Return exit code `1`.
    checks: list[tuple[str, float, float]] = []

    if args.delegate_deploy and not args.dry_run and payload.get("execution_mode") == "synthetic_offline":
        print(
            f"❌ RELEASE GATE BLOCKED: Scorecard '{latest.name}' used synthetic offline mode; "
            "run live `agents-cli eval run` before a non-dry-run cloud deployment.",
            file=sys.stderr,
        )
        return 1

    print(f"✅ RELEASE GATE PASSED ({latest.name}):")
    for name, score, threshold in checks:
        print(f"   - {name}: {score:.2f} >= {threshold:.2f}")

    # TODO 4: If `args.delegate_deploy` is True:
    # - Print a status line showing `os.environ.get("AGENTS_CLI_DISABLE_OVERRIDES")`.
    # - Invoke `subprocess.run(["agents-cli", "deploy", *extra_args], env={**os.environ, "AGENTS_CLI_DISABLE_OVERRIDES": "1"}, check=False)` (no shell!).
    # - Return `completed.returncode`.
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
```

---

### Step 2: Author the Project Extension (`agents-cli-extension.yaml`)

Create `agents-cli-extension.yaml` at the root of `support-ops-agent/` (next to `agents-cli-manifest.yaml`). Remember that the `agents-cli-extension/v1alpha1` validator uses strict schema validation (`extra="forbid"`), so the top-level version key **must** be `schema:` (not `apiVersion:`):

```yaml
# yaml-language-server: $schema=https://raw.githubusercontent.com/google/agents-cli/main/schemas/agents-cli-extension-v1alpha1.schema.json
schema: agents-cli-extension/v1alpha1
name: enterprise-release-gate
description: Enforce evaluation scorecard thresholds before permitting cloud deployment.
requires:
  agents_cli: ">=1.16,<2"
  on_incompatible: error

commands:
  add:
    # TODO 1: Register two new commands using no-shell `run:` argv lists:
    # - `check-gate`: `["uv", "run", "python", "scripts/verify_eval_gate.py"]`
    # - `audit-cicd`: `["uv", "run", "python", "scripts/verify_eval_gate.py", "--audit-cicd"]`
    # with concise `description` fields for each.

  override:
    # TODO 2: Override the built-in `deploy` command using a no-shell `run:` argv list
    # that passes `"--delegate-deploy"` to `scripts/verify_eval_gate.py`, plus a `description`.
```

---

### Step 3: Verify Registration, Gate Blocking & Loop-Free Delegation

1. **Confirm your extension is auto-discovered at Project scope:**

   ```shell
   agents-cli extension list
   agents-cli info
   ```
   Verify that `enterprise-release-gate` appears at `project` scope contributing `check-gate (add)`, `audit-cicd (add)`, and `deploy (override)`.

2. **Simulate a regressed evaluation scorecard (`custom_response_quality: 2.0`) and verify deployment is blocked:**

   ```shell
   cat << 'EOF' > artifacts/grade_results/results_20261201_010000.json
   {
     "summary_metrics": [
       {"metric_name": "custom_response_quality", "mean_score": 2.0, "num_cases_total": 3, "num_cases_error": 0},
       {"metric_name": "final_response_quality_v1", "mean_score": 0.92, "num_cases_total": 3, "num_cases_error": 0}
     ]
   }
   EOF

   agents-cli check-gate || echo "Gate exited with code: $?"
   agents-cli deploy --dry-run --skip-preflight --deployment-target cloud_run --project demo-support-ops --region us-central1 || echo "Deploy blocked with code: $?"
   ```
   Confirm that **both** commands print `❌ RELEASE GATE BLOCKED` (`custom_response_quality: 2.00 (required >= 4.00)`) and exit with **code `1`** before any `gcloud` deployment command is constructed! *(Try setting `"num_cases_total": 1` with `"mean_score": 4.8` as well to see your gate catch silent `eval generate` crash drops!)*

3. **Write a passing scorecard (`custom_response_quality: 4.8`, `final_response_quality_v1: 0.92`, `num_cases_total: 3`) and verify loop-free delegation:**

   *(Note: In `agents-cli v1.16+`, `--dry-run` prints `Would run: gcloud beta run deploy ...` first and then runs read-only GCP IAM checks against `--project`; if you have no active `$GOOGLE_CLOUD_PROJECT`, expect the `Would run:` proof on stdout followed by a non-zero cloud pre-flight check on placeholder `demo-support-ops`.)*

   ```shell
   sleep 1
   cat << 'EOF' > artifacts/grade_results/results_20261201_020000.json
   {
     "summary_metrics": [
       {"metric_name": "custom_response_quality", "mean_score": 4.8, "num_cases_total": 3, "num_cases_error": 0},
       {"metric_name": "final_response_quality_v1", "mean_score": 0.92, "num_cases_total": 3, "num_cases_error": 0}
     ]
   }
   EOF

   agents-cli deploy --dry-run --skip-preflight \
     --deployment-target cloud_run \
     --project "${GOOGLE_CLOUD_PROJECT:-demo-support-ops}" \
     --region us-central1
   ```
   Verify three things in the terminal output:
   * `agents-cli` logs `running 'deploy' via extension 'enterprise-release-gate' (project scope)`.
   * Your gate reports `✅ RELEASE GATE PASSED (results_20261201_020000.json)` and prints `AGENTS_CLI_DISABLE_OVERRIDES=1`.
   * The inner `agents-cli deploy` call skips extension overrides—**zero infinite recursion**—and prints `Would run: gcloud beta run deploy support-ops-agent ...`!

---

### Step 4: Promote `support-ops-agent` In Place & Harden `pr_checks.yaml` (Shared-Responsibility Audit)

Now promote `support-ops-agent` from `--prototype` mode (`deployment_target: none`) to a full **Cloud Run + GitHub Actions** repository in place—and audit what the default scaffold generates vs. what enterprise security teams must harden:

1. **Run `agents-cli scaffold enhance` from inside `support-ops-agent/`:**

   ```shell
   agents-cli scaffold enhance . \
     --deployment-target cloud_run \
     --cicd-runner github_actions \
     --skip-checks \
     -y
   ```

2. **Verify code preservation & inspect generated IaC:**
   Check the CLI summary (`Skipping (your code): .env, app/agent.py`) and inspect `deployment/terraform/cicd/wif.tf`, `deployment/terraform/cicd/service_accounts.tf`, `.github/workflows/staging.yaml`, and `.github/workflows/deploy-to-prod.yaml`.

3. **Run your Shared-Responsibility CI/CD Audit (`agents-cli audit-cicd`) on the raw generated `.github/workflows/pr_checks.yaml`:**

   ```shell
   agents-cli audit-cicd || echo "Audit exited with code: $?"
   ```
   Observe that `agents-cli audit-cicd` **fails (`exit 1`)** on the freshly scaffolded `.github/workflows/pr_checks.yaml` for three real reasons:
   * **Finding 1 (PR Identity Blast Radius):** `google-github-actions/auth` `service_account:` authenticates pull requests as `secrets.GCP_SERVICE_ACCOUNT` (`cicd_runner_sa`, the same privileged identity used to deploy Staging/Prod).
   * **Finding 2 (Unwatched Gate Files):** `on.pull_request.paths` omits `'agents-cli-extension.yaml'` and `'scripts/**'`, so a PR deleting your release gate wouldn't even trigger `pr_checks.yaml`!
   * **Finding 3 (Missing PR Eval Gate):** `pr_checks.yaml` runs `uv sync --locked` + `pytest` (`google-agents-cli` is not in `pyproject.toml`), without invoking `uv run python scripts/verify_eval_gate.py` (or `uvx --from "google-agents-cli>=1.16,<2" agents-cli check-gate`).

4. **Harden `.github/workflows/pr_checks.yaml` and re-verify `agents-cli audit-cicd`:**
   Update `.github/workflows/pr_checks.yaml` so pull requests watch `agents-cli-extension.yaml` + `scripts/**`, authenticate as a dedicated read-only `secrets.GCP_PR_CI_SERVICE_ACCOUNT` (`pr_ci_sa`), and run `uv run python scripts/verify_eval_gate.py`:

   ```yaml
   # In .github/workflows/pr_checks.yaml:
   # 1) Add under `on.pull_request.paths`:
         - 'agents-cli-extension.yaml'
         - 'scripts/**'

   # 2) Replace `service_account: '${{ secrets.GCP_SERVICE_ACCOUNT }}'` with:
             service_account: '${{ secrets.GCP_PR_CI_SERVICE_ACCOUNT }}'

   # 3) Append at the end of `jobs.test.steps`:
         - name: Enforce evaluation release gate
           run: uv run python scripts/verify_eval_gate.py
   ```

   Re-run `agents-cli audit-cicd` and confirm it now prints `✅ CI/CD POSTURE AUDIT PASSED (.github/workflows/pr_checks.yaml hardened)` (`exit 0`)!

If you get stuck, check `lab-solution.md` or unlock the **Reference Solution Vault** below.

### Self-Reflection Questions

1. Why does `agents-cli` execute `run:` as a direct `argv` list (`shell=False`) instead of passing a command string to `/bin/sh -c`, and why should `run:` always start with an explicit program like `uv` or `python` rather than `"scripts/verify_eval_gate.py"`?
2. What would happen if `agents-cli` did **not** inject `AGENTS_CLI_DISABLE_OVERRIDES=1` into the child process when `commands.override.deploy` invokes `agents-cli deploy`?
3. Why does `deployment/terraform/cicd/` split `cicd_runner_sa` from per-environment `app_sa`, and why did we further switch `.github/workflows/pr_checks.yaml` from `secrets.GCP_SERVICE_ACCOUNT` (`cicd_runner_sa`) to a read-only `secrets.GCP_PR_CI_SERVICE_ACCOUNT` (`pr_ci_sa`)?
4. Because Project-scope `./agents-cli-extension.yaml` overrides User and Built-in commands (`Project > User > Built-in`), what precaution should you take before running `agents-cli` inside a freshly cloned untrusted external repository?

<hr/>

### 🔐 Reference Solution Vault

<SolutionVault moduleNumber="30_3">

# Lab 30.3 Solution: Enforcing Release Gates with CLI Extensions & Promoting to GitOps CI/CD

### `scripts/verify_eval_gate.py`

```python
"""Evaluation release gate & CI/CD posture auditor for support-ops-agent (Module 30.3).

Enforces minimum evaluation rubric thresholds on the newest results_*.json
artifact before allowing cloud deployment, and audits scaffolded PR CI workflows.
"""

from __future__ import annotations

import argparse
import json
import math
import os
import re
import subprocess
import sys
from pathlib import Path
from typing import Any
import yaml

PROJECT_ROOT = Path(__file__).resolve().parents[1]
DEFAULT_MIN_SCORE_5PT = 4.0
DEFAULT_MIN_SCORE_UNIT = 0.85
DEFAULT_MIN_CASES = 3
FIVE_POINT_METRICS = frozenset({"custom_response_quality"})


def find_latest_scorecard(results_dir: Path) -> Path | None:
    """Return the newest results_*.json scorecard in artifacts/grade_results/."""
    candidates = sorted(
        (
            p
            for p in results_dir.glob("results_*.json")
            if p.is_file() and not p.is_symlink() and p.resolve().is_relative_to(PROJECT_ROOT)
        ),
        key=lambda p: (p.stat().st_mtime, p.name),
    )
    return candidates[-1] if candidates else None


def validate_case_coverage(payload: dict[str, Any]) -> list[str]:
    """Verify minimum evaluated case count and zero grading errors across metrics."""
    min_cases = max(1, int(os.environ.get("MIN_EVAL_CASES", str(DEFAULT_MIN_CASES))))
    issues: list[str] = []
    for entry in payload.get("summary_metrics") or []:
        if not isinstance(entry, dict):
            continue
        name = str(entry.get("metric_name") or entry.get("name") or "unknown_metric")
        errors = int(entry.get("num_cases_error") or 0)
        total = int(entry.get("num_cases_total") or 0)
        if errors > 0:
            issues.append(f"{name}: {errors} grading error(s) recorded")
        if total < min_cases:
            issues.append(
                f"{name}: only {total} case(s) graded (required >= {min_cases}; check for dropped eval generate crashes)"
            )
    return issues


def extract_metric_scores(payload: dict[str, Any]) -> list[tuple[str, float, float]]:
    """Extract (metric_name, actual_score, required_threshold) from a scorecard JSON."""
    min_5pt = max(1.0, float(os.environ.get("MIN_EVAL_SCORE", str(DEFAULT_MIN_SCORE_5PT))))
    min_unit = max(0.5, float(os.environ.get("MIN_UNIT_EVAL_SCORE", str(DEFAULT_MIN_SCORE_UNIT))))

    summary = payload.get("summary_metrics")
    if not isinstance(summary, list) or not summary:
        return []

    evaluated: list[tuple[str, float, float]] = []
    for entry in summary:
        if not isinstance(entry, dict):
            continue
        name = str(entry.get("metric_name") or entry.get("name") or "unknown_metric")
        base = re.sub(r"_v\d+$", "", name.lower())
        if base.endswith("_count"):
            continue
        raw = entry.get("mean_score") if entry.get("mean_score") is not None else entry.get("score")
        score = float("nan") if raw is None or isinstance(raw, bool) else float(raw)
        threshold = min_5pt if base in FIVE_POINT_METRICS else min_unit
        evaluated.append((name, score, threshold))
    return evaluated


def audit_cicd_posture(project_root: Path) -> list[str]:
    """Audit `.github/workflows/pr_checks.yaml` for shared-responsibility security gaps."""
    pr_workflow = project_root / ".github" / "workflows" / "pr_checks.yaml"
    if (
        not pr_workflow.exists()
        or pr_workflow.is_symlink()
        or not pr_workflow.resolve().is_relative_to(project_root.resolve())
    ):
        return [f"Missing or unsafe workflow file: {pr_workflow}"]

    doc = yaml.safe_load(pr_workflow.read_text(encoding="utf-8")) or {}
    if not isinstance(doc, dict):
        return ["pr_checks.yaml must parse as a YAML mapping."]

    findings: list[str] = []
    # Note: YAML 1.1 parses unquoted `on:` as boolean True
    triggers = doc.get("on") or doc.get(True) or {}
    if isinstance(triggers, dict) and "pull_request_target" in triggers:
        findings.append("Unsafe trigger: pr_checks.yaml must use `pull_request`, never `pull_request_target`.")

    pr_cfg = triggers.get("pull_request") if isinstance(triggers, dict) else None
    if isinstance(pr_cfg, dict) and isinstance(pr_cfg.get("paths"), list):
        watched = set(str(p) for p in pr_cfg["paths"])
        for req_path in ("agents-cli-extension.yaml", "scripts/**"):
            if req_path not in watched:
                findings.append(f"Unwatched governance path: add '{req_path}' to on.pull_request.paths.")

    has_active_gate = False
    jobs = doc.get("jobs") or {}
    for job in jobs.values() if isinstance(jobs, dict) else []:
        if not isinstance(job, dict):
            continue
        for step in job.get("steps") or []:
            if not isinstance(step, dict):
                continue
            with_cfg = step.get("with") or {}
            if isinstance(with_cfg, dict) and "secrets.GCP_SERVICE_ACCOUNT" in str(with_cfg.get("service_account", "")):
                findings.append(
                    "PR identity blast radius: pr_checks.yaml authenticates via secrets.GCP_SERVICE_ACCOUNT "
                    "(cicd_runner_sa); bind pull requests to read-only secrets.GCP_PR_CI_SERVICE_ACCOUNT instead."
                )
            step_if = step.get("if")
            if step_if is False or str(step_if).strip().lower() == "false":
                continue
            run_cmd = str(step.get("run") or "")
            if ("verify_eval_gate.py" in run_cmd and "--audit-cicd" not in run_cmd) or (
                "uvx" in run_cmd and "check-gate" in run_cmd
            ):
                has_active_gate = True

    if not has_active_gate:
        findings.append(
            "Missing PR eval gate: add an active `run:` step invoking `uv run python scripts/verify_eval_gate.py` "
            "(or `uvx --from 'google-agents-cli>=1.16,<2' agents-cli check-gate`)."
        )
    return findings


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(add_help=False)
    parser.add_argument(
        "--delegate-deploy",
        action="store_true",
        help="Delegate to built-in `agents-cli deploy` after passing the gate.",
    )
    parser.add_argument(
        "-n",
        "--dry-run",
        action="store_true",
        help="Track dry-run mode (re-forwarded on delegation) so synthetic offline scorecards never ship live.",
    )
    parser.add_argument(
        "--audit-cicd",
        action="store_true",
        help="Audit `.github/workflows/pr_checks.yaml` for PR identity & eval-gate hardening.",
    )
    parser.add_argument(
        "--results-dir",
        default="artifacts/grade_results",
        help="Directory containing results_*.json evaluation scorecards.",
    )
    args, extra_args = parser.parse_known_args(argv)
    if args.dry_run:
        extra_args = ["--dry-run", *extra_args]

    if args.audit_cicd:
        findings = audit_cicd_posture(PROJECT_ROOT)
        if findings:
            print("❌ CI/CD POSTURE AUDIT FAILED (.github/workflows/pr_checks.yaml):", file=sys.stderr)
            for item in findings:
                print(f"   - {item}", file=sys.stderr)
            return 1
        print("✅ CI/CD POSTURE AUDIT PASSED (.github/workflows/pr_checks.yaml hardened).")
        return 0

    raw_results_dir = Path(args.results_dir)
    results_dir = (
        raw_results_dir
        if raw_results_dir.is_absolute()
        else (PROJECT_ROOT / raw_results_dir)
    ).resolve()
    if not results_dir.is_relative_to(PROJECT_ROOT):
        print(
            f"❌ RELEASE GATE BLOCKED: '--results-dir' must remain inside '{PROJECT_ROOT}'.",
            file=sys.stderr,
        )
        return 1

    latest = find_latest_scorecard(results_dir)
    if latest is None:
        print(
            f"❌ RELEASE GATE BLOCKED: No evaluation scorecard (results_*.json) found in '{results_dir}'.\n"
            "   Run `agents-cli eval run` before attempting deployment.",
            file=sys.stderr,
        )
        return 1

    try:
        payload = json.loads(latest.read_text(encoding="utf-8"))
    except (OSError, json.JSONDecodeError) as exc:
        print(
            f"❌ RELEASE GATE BLOCKED: Could not parse scorecard '{latest}': {exc}",
            file=sys.stderr,
        )
        return 1

    coverage_issues = validate_case_coverage(payload)
    if coverage_issues:
        print(
            f"❌ RELEASE GATE BLOCKED: Scorecard '{latest.name}' failed case-coverage checks:",
            file=sys.stderr,
        )
        for issue in coverage_issues:
            print(f"   - {issue}", file=sys.stderr)
        return 1

    checks = extract_metric_scores(payload)
    if not checks:
        print(
            f"❌ RELEASE GATE BLOCKED: Scorecard '{latest.name}' contains no summary_metrics.",
            file=sys.stderr,
        )
        return 1

    failures = [
        (name, score, threshold)
        for name, score, threshold in checks
        if not (math.isfinite(score) and math.isfinite(threshold) and score >= threshold)
    ]
    if failures:
        print(
            f"❌ RELEASE GATE BLOCKED: Scorecard '{latest.name}' failed minimum quality thresholds:",
            file=sys.stderr,
        )
        for name, score, threshold in failures:
            print(f"   - {name}: {score:.2f} (required >= {threshold:.2f})", file=sys.stderr)
        return 1

    if args.delegate_deploy and not args.dry_run and payload.get("execution_mode") == "synthetic_offline":
        print(
            f"❌ RELEASE GATE BLOCKED: Scorecard '{latest.name}' used synthetic offline mode; "
            "run live `agents-cli eval run` before a non-dry-run cloud deployment.",
            file=sys.stderr,
        )
        return 1

    print(f"✅ RELEASE GATE PASSED ({latest.name}):")
    for name, score, threshold in checks:
        print(f"   - {name}: {score:.2f} >= {threshold:.2f}")

    if args.delegate_deploy:
        guard = os.environ.get("AGENTS_CLI_DISABLE_OVERRIDES", "1")
        print(
            f"🚀 Delegating to built-in `agents-cli deploy` "
            f"(AGENTS_CLI_DISABLE_OVERRIDES={guard})..."
        )
        completed = subprocess.run(
            ["agents-cli", "deploy", *extra_args],
            env={**os.environ, "AGENTS_CLI_DISABLE_OVERRIDES": "1"},
            check=False,
        )
        return completed.returncode

    return 0


if __name__ == "__main__":
    raise SystemExit(main())
```

---

### `agents-cli-extension.yaml`

```yaml
# yaml-language-server: $schema=https://raw.githubusercontent.com/google/agents-cli/main/schemas/agents-cli-extension-v1alpha1.schema.json
schema: agents-cli-extension/v1alpha1
name: enterprise-release-gate
description: Enforce evaluation scorecard thresholds before permitting cloud deployment.
requires:
  agents_cli: ">=1.16,<2"
  on_incompatible: error

commands:
  add:
    check-gate:
      run: ["uv", "run", "python", "scripts/verify_eval_gate.py"]
      description: Verify the latest evaluation scorecard in artifacts/grade_results/.
    audit-cicd:
      run: ["uv", "run", "python", "scripts/verify_eval_gate.py", "--audit-cicd"]
      description: Audit .github/workflows/pr_checks.yaml for PR identity and eval-gate hardening.
  override:
    deploy:
      run: ["uv", "run", "python", "scripts/verify_eval_gate.py", "--delegate-deploy"]
      description: Validate evaluation scorecard before delegating to built-in deploy.
```

---

### Verification, Promotion & CI/CD Hardening Commands (Steps 3 & 4)

```shell
# 1. Inspect registered Project-scope extension
agents-cli extension list
agents-cli info

# 2. Failing scorecard -> exits 1 and blocks deploy!
cat << 'EOF' > artifacts/grade_results/results_20261201_010000.json
{
  "summary_metrics": [
    {"metric_name": "custom_response_quality", "mean_score": 2.0, "num_cases_total": 3, "num_cases_error": 0},
    {"metric_name": "final_response_quality_v1", "mean_score": 0.92, "num_cases_total": 3, "num_cases_error": 0}
  ]
}
EOF
agents-cli deploy --dry-run --skip-preflight --deployment-target cloud_run --project demo-support-ops --region us-central1 || echo "Deploy blocked with code: $?"

# 3. Passing scorecard -> passes gate & delegates cleanly with AGENTS_CLI_DISABLE_OVERRIDES=1
sleep 1
cat << 'EOF' > artifacts/grade_results/results_20261201_020000.json
{
  "summary_metrics": [
    {"metric_name": "custom_response_quality", "mean_score": 4.8, "num_cases_total": 3, "num_cases_error": 0},
    {"metric_name": "final_response_quality_v1", "mean_score": 0.92, "num_cases_total": 3, "num_cases_error": 0}
  ]
}
EOF
agents-cli deploy --dry-run --skip-preflight --deployment-target cloud_run --project demo-support-ops --region us-central1

# 4. Promote prototype in place to Cloud Run + GitHub Actions CI/CD & run Shared-Responsibility Audit
agents-cli scaffold enhance . \
  --deployment-target cloud_run \
  --cicd-runner github_actions \
  --skip-checks \
  -y

# Observe default pr_checks.yaml findings (exit 1):
agents-cli audit-cicd || echo "Unhardened PR workflow flagged with code: $?"

# Harden .github/workflows/pr_checks.yaml (watched paths + least-privilege PR SA + eval gate step):
python3 - << 'PY'
from pathlib import Path
wf = Path(".github/workflows/pr_checks.yaml")
text = wf.read_text(encoding="utf-8").replace(
    "secrets.GCP_SERVICE_ACCOUNT", "secrets.GCP_PR_CI_SERVICE_ACCOUNT"
).replace(
    "      - 'uv.lock'\n",
    "      - 'uv.lock'\n      - 'agents-cli-extension.yaml'\n      - 'scripts/**'\n",
)
if "verify_eval_gate.py" not in text:
    text = text.rstrip() + "\n\n      - name: Enforce evaluation release gate\n        run: uv run python scripts/verify_eval_gate.py\n"
wf.write_text(text, encoding="utf-8")
PY

agents-cli audit-cicd
```

---

### Self-Reflection Answers

1. **Why does `agents-cli` execute `run:` as a direct `argv` list (`shell=False`) instead of `/bin/sh -c`, and why start with `uv` or `python`?**
   * **Answer:** Passing user arguments through `/bin/sh -c` would expose overrides to shell-injection vulnerabilities whenever prompts or flags contain spaces, quotes, or metacharacters. Direct `argv` execution passes every argument verbatim as an OS process vector. Starting with an explicit executable (`["uv", "run", "python", "scripts/verify_eval_gate.py"]`) avoids relying on POSIX `+x` bits and shebangs, ensuring the extension works identically on macOS, Linux, and Windows.
2. **What would happen without `AGENTS_CLI_DISABLE_OVERRIDES=1`?**
   * **Answer:** The inner `agents-cli deploy` call inside `verify_eval_gate.py` would re-load `./agents-cli-extension.yaml`, match `commands.override.deploy` again, and spawn `verify_eval_gate.py` in an unbounded fork loop. `AGENTS_CLI_DISABLE_OVERRIDES=1` tells the re-entered CLI process to skip extension discovery and execute the built-in `deploy` command directly.
3. **Why split `cicd_runner_sa`, per-environment `app_sa`, and a dedicated read-only `pr_ci_sa` (`GCP_PR_CI_SERVICE_ACCOUNT`)?**
   * **Answer:** `cicd_runner_sa` holds administrative rollout privileges (`roles/run.admin`, Artifact Registry write, `iam.serviceAccountUser`) that should only be assumable on merged `refs/heads/main` deployments—never by unreviewed pull-request branches (`pr_checks.yaml`) or live internet-facing containers (`app_sa`). Binding `pr_checks.yaml` to a read-only `pr_ci_sa` prevents malicious PR workflow changes from pushing containers or mutating Staging/Prod services.
4. **What precaution should you take before running `agents-cli` inside an untrusted external clone?**
   * **Answer:** Because Project-scope `./agents-cli-extension.yaml` takes highest priority (`Project > User > Built-in`), always inspect `./agents-cli-extension.yaml` and `./agents-cli-extensions.yaml` first—or prefix **`AGENTS_CLI_DISABLE_OVERRIDES=1`** so untrusted project overrides cannot execute arbitrary `run:` subprocesses on your workstation.

</SolutionVault>

<div aria-hidden="true" style={{ opacity: 0.01, fontSize: '0.75rem', marginTop: '1.5rem' }}>
  Hidden Solution Hint (Base64): <code>dHJhaW5pbmcvbW9kdWxlMzBfMy1hZ2VudHMtY2xpLWV4dGVuc2lvbnMtYW5kLWNpY2QvbGFiLXNvbHV0aW9uLm1k</code> — <a href="#solution-vault-content" tabIndex={-1}>Instructor Solution Reference</a>
</div>
