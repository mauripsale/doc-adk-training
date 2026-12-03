---
sidebar_position: 2
title: "Challenge Lab"
pagination_label: "Module 31: Deployment Strategies & Identity — 🧪 Challenge Lab"
---

import Setup from '../_setup-snippet.mdx';

# Lab 31: Multi-Target Runtime Promotion, Workload Identity & Pre-Flight Auditing

## Goal

Welcome to the hands-on kickoff of **Part 7: Cloud Runtimes & Enterprise**! Taking the canonical **`support-ops-agent`** (`gemini-3.8-flash`) that you built, evaluated, gated, and cost-tuned in **Part 6 (`Modules 30.1–30.4`)**, you will:
1. Promote `support-ops-agent` across `cloud_run` and `agent_runtime` infrastructure profiles (including **Agent Identity** and **Agent Gateway** `Dockerfile` root-CA readiness) without touching `app/agent.py`.
2. Inspect live non-destructive rollout plans using **`agents-cli deploy --dry-run`**.
3. Build a Python **Cloud Runtime & Identity Readiness Auditor (`scripts/audit_runtime_matrix.py`)** that programmatically verifies manifest invariants, `Dockerfile` gateway CA trust, reasoning-engine adapter routes, and Cloud Run `--dry-run` security flags.
4. Solve four enterprise deployment architecture & Workload Identity design scenarios.

*(Zero live cloud billing is required in this lab — every command runs 100% locally via `scaffold enhance --skip-checks` and `deploy --dry-run`, preparing your workspace for live Cloud Run, GKE, and Agent Runtime rollouts in Modules 32–35!)*

<Setup/>

### Prerequisites

* Python 3.10+, [`uv`](https://docs.astral.sh/uv/), and `google-agents-cli` (`v1.16+`) installed from Part 6 (`uv tool install google-agents-cli`).
* Your `support-ops-agent` project from Part 6 (or use the 10-second fast-bootstrap in Step 1 below).

---

### Step 1: Reuse or Fast-Bootstrap `support-ops-agent`

If you already have `support-ops-agent/` from Part 6, `cd` into it. Otherwise, fast-bootstrap the canonical `support-ops-agent` in your workspace directory (remember: **never `mkdir` before `agents-cli create`**):

```shell
cd /path/to/your/adk-training

# Only if support-ops-agent/ does not exist yet:
agents-cli create support-ops-agent \
  --agent adk \
  --prototype \
  --agent-guidance-filename GEMINI.md \
  --skip-checks -y

curl -fsSL https://mauripsale.github.io/doc-adk-training/samples/part6/agent.py \
  -o support-ops-agent/app/agent.py

cd support-ops-agent
agents-cli info
```

Verify that `app/agent.py` uses `MODEL = "gemini-3.8-flash"`, `Agent(name="support_ops_agent", ...)`, and `app = App(root_agent=root_agent, name="app")`.

---

### Step 2: Compare `cloud_run` vs. `agent_runtime` Infrastructure Promotion

1. **First, enhance `support-ops-agent` for Cloud Run with managed Cloud SQL Postgres sessions:**

   ```shell
   agents-cli scaffold enhance . \
     --deployment-target cloud_run \
     --session-type cloud_sql \
     --cicd-runner github_actions \
     --skip-checks -y
   ```

   Inspect `agents-cli-manifest.yaml`, `app/fast_api_app.py`, and `deployment/terraform/`. Notice how `otel_to_cloud = True` is wired directly in `app/fast_api_app.py` and Terraform includes Cloud SQL + `app_sa` + `cicd_runner_sa` definitions while `app/agent.py` was **preserved untouched**.

2. **Preview a hardened Cloud Run rollout with `agents-cli deploy --dry-run`:**
   Suppose `support-ops-agent` will sit behind Identity-Aware Proxy (`--iap`), keep 1 warm instance (`--min-instances 1`), and support long-lived streaming sessions (`--timeout 3600`):

   ```shell
   # If you added the deploy override gate in Module 30.3, either pass with a green scorecard
   # or set AGENTS_CLI_DISABLE_OVERRIDES=1 to inspect the raw built-in dry-run directly:
   AGENTS_CLI_DISABLE_OVERRIDES=1 agents-cli deploy \
     --deployment-target cloud_run \
     --project enterprise-support-prod \
     --region us-central1 \
     --iap \
     --min-instances 1 \
     --timeout 3600 \
     --dry-run
   ```

3. **Now re-target the project in place for Agent Runtime with `agent_identity` and `--agent-gateway`:**
   Remember: on **Agent Runtime**, sessions are managed automatically via `VertexAiSessionService`, so you must **not** pass a custom `--session-type`!

   ```shell
   # TODO: Run `agents-cli scaffold enhance .` with:
   #   --deployment-target agent_runtime
   #   --agent-runtime-identity-default agent_identity
   #   --agent-gateway
   #   --cicd-runner github_actions
   #   --skip-checks -y
   ```

   Open `Dockerfile` and `app/fast_api_app.py` after running the command:
   * What build argument and CA certificate block did `--agent-gateway` add to `Dockerfile`?
   * Which adapter route helper did `--deployment-target agent_runtime` attach at the bottom of `app/fast_api_app.py`?

---

### Step 3: Implement the Runtime & Identity Readiness Auditor (`scripts/audit_runtime_matrix.py`)

Platform engineering teams validate repository scaffolding invariants in CI before allowing `agents-cli deploy` to run. Create `scripts/audit_runtime_matrix.py` inside `support-ops-agent/` and complete the **`# TODO 1` through `# TODO 4`** checks:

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

    # TODO 1: Verify core `agents-cli-manifest.yaml` invariants for Agent Runtime:
    # - `manifest.get("agent_directory")` MUST equal `"app"`
    # - `create_params.get("deployment_target")` MUST equal `"agent_runtime"`
    # - `(create_params.get("agent_runtime") or {}).get("identity_default")` MUST equal `"agent_identity"`
    # - Record an error string in `errors` if any check fails.

    dockerfile_text = dockerfile_path.read_text(encoding="utf-8")
    # TODO 2: Verify Agent Gateway TLS inspection readiness in `Dockerfile`:
    # - Confirm `"AGENT_GATEWAY_ROOT_CERTIFICATES"` appears in `dockerfile_text`
    #   so `--agent-gateway-egress` will not fail outbound TLS handshakes.

    fastapi_text = fastapi_path.read_text(encoding="utf-8")
    # TODO 3: Verify dual-protocol serving in `app/fast_api_app.py`:
    # - Confirm BOTH `"attach_a2a_routes"` AND `"attach_reasoning_engine_routes"`
    #   are present in `fastapi_text`.

    return errors


def preview_cloud_run_dry_run(root: Path) -> list[str]:
    """Executes `agents-cli deploy --dry-run` for Cloud Run and verifies flags."""
    errors: list[str] = []
    env = {**os.environ, "AGENTS_CLI_DISABLE_OVERRIDES": "1"}

    # TODO 4: Run `subprocess.run(...)` from `cwd=root` with `env=env`, `capture_output=True`, `text=True`:
    # Command:
    #   ["agents-cli", "deploy", "--deployment-target", "cloud_run",
    #    "--project", "enterprise-support-prod", "--region", "us-central1",
    #    "--iap", "--min-instances", "1", "--timeout", "3600", "--skip-preflight", "--dry-run"]
    # Confirm `"Would run:"`, `"--iap"`, `"3600"`, and `"enterprise-support-prod"` appear in
    # combined stdout/stderr (note: `agents-cli v1.16+` also runs read-only GCP IAM checks on
    # `--dry-run`, so accept either `proc.returncode == 0` or `"Pre-deploy validation failed"`
    # on the placeholder `enterprise-support-prod` project once `"Would run:"` is emitted).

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

Run your auditor and confirm it exits `0`:

```shell
uv run python scripts/audit_runtime_matrix.py
```

---

### Step 4: Enterprise Runtime & Workload Identity Scenarios

Match each architecture requirement below to the exact `agents-cli` target, session, and identity configuration:

1. **Scenario 1 — Serverless Partner A2A & Eventarc Webhook:** Needs instant HTTPS scale-to-zero, Eventarc Pub/Sub triggers (`/apps/app/trigger/*`), durable PostgreSQL sessions, and least-privilege service-account execution.
2. **Scenario 2 — Regulated Healthcare Agent with Governed Egress & User OAuth:** Needs HIPAA + FedRAMP posture, per-agent cryptographic identity, outbound TLS inspection via an Agent Gateway, CMEK encryption, and Gemini Enterprise OAuth 2.0 user consent.
3. **Scenario 3 — Multi-Tenant Kubernetes Mesh with GPU Sidecars:** Runs inside an existing platform cluster requiring custom GPU node pools and strict Kubernetes `NetworkPolicy` isolation between namespaces.
4. **Scenario 4 — Browser Duplex Voice Concierge (`gemini-3.8-live`) on Serverless Containers:** Serves long-lived 30-minute WebSocket `/run_live` streams without cold-start audio dropouts or 5-minute request cutoffs.

### Self-Reflection Questions
* Why is **`agent_identity`** (`--agent-runtime-identity-default agent_identity` / `--agent-identity`) required before binding an Agent Runtime service to an **Agent Gateway**, and how does it differ from a shared project service account?
* Why must you run `agents-cli scaffold enhance . --agent-gateway` *before* deploying with `--agent-gateway-egress`?
* Why does `agents-cli` create two distinct identities in Terraform (`cicd_runner_sa` and `app_sa`) instead of reusing a single service account for both CI/CD rollouts and runtime execution?

<hr/>

### 🔐 Reference Solution Vault

<SolutionVault moduleNumber="31">

# Lab 31 Solution: Multi-Target Runtime Promotion, Workload Identity & Pre-Flight Auditing

## Goal

This reference solution provides the exact CLI commands for Step 2, the complete runnable `scripts/audit_runtime_matrix.py` implementation for Step 3, and the architectural justifications for Step 4.

---

### Step 2: Agent Runtime Enhancement Command

```shell
agents-cli scaffold enhance . \
  --deployment-target agent_runtime \
  --agent-runtime-identity-default agent_identity \
  --agent-gateway \
  --cicd-runner github_actions \
  --skip-checks -y
```

* **`Dockerfile` inspection:** `--agent-gateway` adds `ARG AGENT_GATEWAY_ROOT_CERTIFICATES=""` and appends any platform-injected gateway root CA certificate into `/etc/ssl/certs/ca-certificates.crt` during image build so outbound TLS inspection via `--agent-gateway-egress` succeeds cleanly.
* **`app/fast_api_app.py` inspection:** `--deployment-target agent_runtime` attaches `attach_reasoning_engine_routes(app)` alongside `attach_a2a_routes(...)` so the same container serves both native `:streamQuery` and `/api/a2a/app/...` passthrough endpoints.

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

</SolutionVault>

<div aria-hidden="true" style={{ opacity: 0.01, fontSize: '0.75rem', marginTop: '1.5rem' }}>
  Hidden Solution Hint (Base64): <code>dHJhaW5pbmcvbW9kdWxlMzEtcHJvZHVjdGlvbi1kZXBsb3ltZW50LXN0cmF0ZWdpZXMvbGFiLXNvbHV0aW9uLm1k</code> — <a href="#solution-vault-content" tabIndex={-1}>Instructor Solution Reference</a>
</div>
