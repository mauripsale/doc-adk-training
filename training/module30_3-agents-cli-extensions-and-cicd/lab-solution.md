---
sidebar_position: 3
title: "Lab Solution"
pagination_label: "Module 30.3: Extensions, Polyglot Templates & CI/CD — ✅ Lab Solution"
---

# Lab 30.3 Solution: Enforcing Release Gates with CLI Extensions & Promoting to GitOps CI/CD

## Goal

This complete reference solution provides the runnable `scripts/verify_eval_gate.py` release gate and CI/CD posture auditor, the `agents-cli-extension/v1alpha1` manifest (`agents-cli-extension.yaml`), verification commands demonstrating failing (`exit 1`) vs loop-free passing (`AGENTS_CLI_DISABLE_OVERRIDES=1`) delegation, and in-place GitOps CI/CD promotion + `pr_checks.yaml` hardening for **`support-ops-agent`** (`gemini-3.8-flash`).

---

### Step 1: Complete `scripts/verify_eval_gate.py`

Create `support-ops-agent/scripts/verify_eval_gate.py`:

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

### Step 2: Complete `agents-cli-extension.yaml`

Create `support-ops-agent/agents-cli-extension.yaml`:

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

### Step 3: Empirical Gate Verification (Failing vs Passing Scorecards)

```shell
cd /path/to/your/adk-training/support-ops-agent
mkdir -p scripts artifacts/grade_results

# 1. Confirm Project-scope auto-discovery
agents-cli extension list
agents-cli info

# 2. Simulate a below-threshold scorecard (2.0 < 4.0) -> BLOCKED (exit code 1)
cat << 'EOF' > artifacts/grade_results/results_20261201_010000.json
{
  "summary_metrics": [
    {"metric_name": "custom_response_quality", "mean_score": 2.0, "num_cases_total": 3, "num_cases_error": 0},
    {"metric_name": "final_response_quality_v1", "mean_score": 0.92, "num_cases_total": 3, "num_cases_error": 0}
  ]
}
EOF

agents-cli check-gate || echo "Gate blocked with exit code: $?"
agents-cli deploy --dry-run --skip-preflight \
  --deployment-target cloud_run \
  --project demo-support-ops \
  --region us-central1 || echo "Deploy blocked with exit code: $?"

# 3. Simulate a passing scorecard (4.8 >= 4.0, 3 cases) -> PASSED & delegated via AGENTS_CLI_DISABLE_OVERRIDES=1
sleep 1
cat << 'EOF' > artifacts/grade_results/results_20261201_020000.json
{
  "summary_metrics": [
    {"metric_name": "custom_response_quality", "mean_score": 4.8, "num_cases_total": 3, "num_cases_error": 0},
    {"metric_name": "final_response_quality_v1", "mean_score": 0.92, "num_cases_total": 3, "num_cases_error": 0}
  ]
}
EOF

agents-cli check-gate
agents-cli deploy --dry-run --skip-preflight \
  --deployment-target cloud_run \
  --project demo-support-ops \
  --region us-central1
```

Expected passing output:

```text
running 'deploy' via extension 'enterprise-release-gate' (project scope)
✅ RELEASE GATE PASSED (results_20261201_020000.json):
   - custom_response_quality: 4.80 >= 4.00
   - final_response_quality_v1: 0.92 >= 0.85
🚀 Delegating to built-in `agents-cli deploy` (AGENTS_CLI_DISABLE_OVERRIDES=1)...
  Would run: gcloud beta run deploy support-ops-agent --project demo-support-ops --region us-central1 --source . --memory 4Gi --cpu 1 --min-instances 0 --max-instances 10 --concurrency 8 --no-allow-unauthenticated ...
```

---

### Step 4: Promote Prototype In Place & Harden `.github/workflows/pr_checks.yaml`

```shell
agents-cli scaffold enhance . \
  --deployment-target cloud_run \
  --cicd-runner github_actions \
  --skip-checks \
  -y

# 1. Run Shared-Responsibility CI/CD Audit on raw scaffolded pr_checks.yaml (exits 1):
agents-cli audit-cicd || echo "Unhardened PR workflow flagged with code: $?"

# 2. Harden pr_checks.yaml (watched paths + read-only GCP_PR_CI_SERVICE_ACCOUNT + release gate step):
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

# 3. Verify hardened CI/CD posture passes cleanly (exits 0):
agents-cli audit-cicd
```

---

### Self-Reflection Answers

1. **Why does `agents-cli` execute `run:` as a direct `argv` list (`shell=False`) instead of `/bin/sh -c`, and why should `run:` start with an explicit program (`uv` or `python`)?**
   * **Answer:** Passing user arguments through a shell would allow shell metacharacters in flags or prompts to inject unintended commands. Executing `run:` directly as an `argv` vector forwards arguments verbatim without shell parsing, and prefixing an explicit interpreter (`["uv", "run", "python", "scripts/verify_eval_gate.py"]`) ensures cross-platform execution on macOS, Linux, and Windows without relying on POSIX shebangs.
2. **What would happen if `agents-cli` did not export `AGENTS_CLI_DISABLE_OVERRIDES=1` into the override child process?**
   * **Answer:** Calling `agents-cli deploy` inside `verify_eval_gate.py` would trigger `commands.override.deploy` again, creating an infinite recursion loop. Inheriting `AGENTS_CLI_DISABLE_OVERRIDES=1` instructs the inner `agents-cli` process to skip extension overrides and run the real built-in `deploy` command.
3. **Why split `cicd_runner_sa`, per-environment `app_sa`, and a dedicated read-only `pr_ci_sa` (`GCP_PR_CI_SERVICE_ACCOUNT`)?**
   * **Answer:** `cicd_runner_sa` holds administrative rollout privileges (`roles/run.admin`, Artifact Registry push, `iam.serviceAccountUser`) that should only be assumable on merged `refs/heads/main` runs—never by unreviewed pull requests (`pr_checks.yaml`) or live internet-facing containers (`app_sa`). Binding `pr_checks.yaml` to a read-only `pr_ci_sa` prevents untrusted PR workflow changes from pushing containers or mutating Staging/Production services.
4. **What precaution should you take before running `agents-cli` inside a freshly cloned untrusted external repository?**
   * **Answer:** Because Project-scope `./agents-cli-extension.yaml` takes highest precedence (`Project > User > Built-in`), always inspect `./agents-cli-extension.yaml` and `./agents-cli-extensions.yaml` first—or prefix **`AGENTS_CLI_DISABLE_OVERRIDES=1`** so untrusted project overrides cannot execute arbitrary `run:` subprocesses on your workstation.
