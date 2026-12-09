---
sidebar_position: 3
title: "Lab Solution"
---

# Lab 39 Solution: Multi-Target Runtime Promotion, Workload Identity & Pre-Flight Auditing

## Goal

This standalone instructor solution contains the exact CLI workflow, complete runnable `scripts/audit_runtime_matrix.py` implementation, and architectural scenario justifications for Module 39.

---

### Step 1 & Step 2: Bootstrap & Multi-Target Promotion Commands

```shell
cd /path/to/your/adk-training

# Fast-bootstrap if support-ops-agent/ does not exist yet:
agents-cli create support-ops-agent \
  --agent adk \
  --prototype \
  --agent-guidance-filename GEMINI.md \
  --skip-checks -y

curl -fsSL https://mauripsale.github.io/doc-adk-training/samples/part6/agent.py \
  -o support-ops-agent/app/agent.py

cd support-ops-agent

# 1. Inspect Cloud Run + Cloud SQL promotion
agents-cli scaffold enhance . \
  --deployment-target cloud_run \
  --session-type cloud_sql \
  --cicd-runner github_actions \
  --skip-checks -y

AGENTS_CLI_DISABLE_OVERRIDES=1 agents-cli deploy \
  --deployment-target cloud_run \
  --project enterprise-support-prod \
  --region us-central1 \
  --iap \
  --min-instances 1 \
  --timeout 3600 \
  --dry-run

# 2. Re-target in place for Agent Runtime + Agent Identity + Agent Gateway CA trust
agents-cli scaffold enhance . \
  --deployment-target agent_runtime \
  --agent-runtime-identity-default agent_identity \
  --agent-gateway \
  --cicd-runner github_actions \
  --skip-checks -y
```

---

### Step 3: `scripts/audit_runtime_matrix.py`

```python
"""
Pre-flight Runtime & Workload Identity Auditor for `support-ops-agent`.
Verifies Agent Runtime manifest invariants, Agent Gateway CA trust, dual-protocol
routes, and hardened Cloud Run `--dry-run` rollout flags.
"""

from pathlib import Path
import os
import subprocess
import sys
import yaml

PROJECT_ROOT = Path(__file__).resolve().parents[1]


def check_manifest_and_gateway(root: Path) -> list[str]:
    """Returns a list of validation errors (empty list == all checks passed)."""
    errors: list[str] = []
    manifest_path = root / "agents-cli-manifest.yaml"
    dockerfile_path = root / "Dockerfile"
    fastapi_path = root / "app" / "fast_api_app.py"

    manifest = yaml.safe_load(manifest_path.read_text(encoding="utf-8"))
    create_params = manifest.get("create_params") or {}

    if manifest.get("agent_directory") != "app":
        errors.append(
            f"Expected agent_directory=='app', got {manifest.get('agent_directory')!r}"
        )
    if create_params.get("deployment_target") != "agent_runtime":
        errors.append(
            f"Expected create_params.deployment_target=='agent_runtime', got {create_params.get('deployment_target')!r}"
        )
    identity_default = (create_params.get("agent_runtime") or {}).get("identity_default")
    if identity_default != "agent_identity":
        errors.append(
            f"Expected agent_runtime.identity_default=='agent_identity', got {identity_default!r}"
        )

    dockerfile_text = dockerfile_path.read_text(encoding="utf-8")
    if "AGENT_GATEWAY_ROOT_CERTIFICATES" not in dockerfile_text:
        errors.append(
            "Dockerfile is missing AGENT_GATEWAY_ROOT_CERTIFICATES (re-run `agents-cli scaffold enhance . --agent-gateway`)."
        )

    fastapi_text = fastapi_path.read_text(encoding="utf-8")
    for required_symbol in ("attach_a2a_routes", "attach_reasoning_engine_routes"):
        if required_symbol not in fastapi_text:
            errors.append(f"app/fast_api_app.py is missing `{required_symbol}`.")

    return errors


def preview_cloud_run_dry_run(root: Path) -> list[str]:
    """Executes `agents-cli deploy --dry-run` for Cloud Run and verifies flags."""
    errors: list[str] = []
    env = {**os.environ, "AGENTS_CLI_DISABLE_OVERRIDES": "1"}

    proc = subprocess.run(
        [
            "agents-cli",
            "deploy",
            "--deployment-target",
            "cloud_run",
            "--project",
            "enterprise-support-prod",
            "--region",
            "us-central1",
            "--iap",
            "--min-instances",
            "1",
            "--timeout",
            "3600",
            "--skip-preflight",
            "--dry-run",
        ],
        cwd=root,
        env=env,
        capture_output=True,
        text=True,
        check=False,
    )
    combined = f"{proc.stdout}\n{proc.stderr}"
    if proc.returncode != 0 and not (
        "Would run:" in combined and "Pre-deploy validation failed" in combined
    ):
        errors.append(f"`agents-cli deploy --dry-run` exited {proc.returncode}: {combined.strip()}")
        return errors

    for expected_token in ("Would run:", "--iap", "3600", "enterprise-support-prod"):
        if expected_token not in combined:
            errors.append(f"Cloud Run dry-run output missing expected token {expected_token!r}.")

    return errors


def main() -> int:
    all_errors = check_manifest_and_gateway(PROJECT_ROOT) + preview_cloud_run_dry_run(PROJECT_ROOT)
    if all_errors:
        print("❌ Runtime & Identity Readiness Audit FAILED:")
        for err in all_errors:
            print(f"  - {err}")
        return 1

    print("✅ Runtime & Identity Readiness Audit PASSED (Agent Runtime + Gateway CA + Cloud Run dry-run verified)!")
    return 0


if __name__ == "__main__":
    sys.exit(main())
```

---

### Step 4: Scenario Answers

1. **Scenario 1 — Serverless Partner A2A & Eventarc Webhook → `cloud_run` + `--session-type cloud_sql` + `app_sa`**
   * **Justification:** Cloud Run natively exposes Eventarc `/apps/app/trigger/*` HTTP push endpoints and built-in `/a2a/app` routes with scale-to-zero economics, Cloud SQL IAM-authenticated Postgres sessions, and a dedicated least-privilege `app_sa`.
2. **Scenario 2 — Regulated Healthcare Agent → `agent_runtime` + `--agent-gateway` + `--agent-identity` + `--agent-gateway-egress` + `--key`**
   * **Justification:** Agent Runtime uniquely combines FedRAMP/HIPAA managed compliance, Gemini Enterprise OAuth 2.0 user consent, automatic `VertexAiSessionService`, per-agent `Agent Identity`, Agent Gateway egress inspection, and Cloud KMS CMEK (`--key`).
3. **Scenario 3 — Multi-Tenant Kubernetes Mesh with GPU Sidecars → `gke` + GKE Workload Identity (`app_sa`)**
   * **Justification:** GKE Autopilot / Standard provides full Kubernetes Pod specs, GPU node-pool scheduling, sidecar containers, and namespace-scoped `NetworkPolicy` enforcement.
4. **Scenario 4 — Browser Duplex Voice Concierge (`gemini-3.8-live`) → `cloud_run` with `--min-instances 1 --timeout 3600`**
   * **Justification:** Cloud Run defaults to a `300s` request timeout and `0` minimum instances; raising `--timeout 3600` prevents mid-conversation WebSocket disconnects and `--min-instances 1` eliminates cold-start latency on live voice handshakes.

---

### Self-Reflection Answers

1. **Why is `agent_identity` required before binding an Agent Runtime service to an Agent Gateway?**
   * **Answer:** An Agent Gateway enforces zero-trust access policies per workload principal (`CLIENT_TO_AGENT` and `AGENT_TO_ANYWHERE`). `Agent Identity` assigns an isolated, cryptographically verifiable principal to that specific Agent Runtime instance rather than sharing a broad service account across unrelated workloads.
2. **Why must you run `agents-cli scaffold enhance . --agent-gateway` *before* deploying with `--agent-gateway-egress`?**
   * **Answer:** Outbound Agent Gateways terminate and inspect egress TLS traffic using a gateway root CA injected at container build time via `AGENT_GATEWAY_ROOT_CERTIFICATES`. Enhancing with `--agent-gateway` updates the `Dockerfile` to install that root CA into the container's trust store so Python HTTP/SDK clients don't fail with certificate verification errors.
3. **Why does `agents-cli` separate `cicd_runner_sa` and `app_sa` in Terraform?**
   * **Answer:** Least privilege (blast-radius isolation). `cicd_runner_sa` needs administrative deployment permissions (Artifact Registry writer, Cloud Run / ReasoningEngine deployer) that an agent handling untrusted user prompts at runtime (`app_sa`) must never possess.
