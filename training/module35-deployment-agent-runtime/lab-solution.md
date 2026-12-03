---
sidebar_position: 3
title: "Lab Solution"
---

# Lab 35 Solution: Container-Based Deployment of `support-ops-agent` to Agent Runtime

## Goal

This standalone instructor solution contains the verified `agents-cli` commands, complete runnable `scripts/verify_agent_runtime_bundle.py` verifier, and dual-protocol cloud invocation commands (`--mode adk` and `--mode a2a`) for Module 35.

---

### Step 1: Enhance & Install Commands

```shell
agents-cli scaffold enhance . \
  --deployment-target agent_runtime \
  --agent-runtime-identity-default agent_identity \
  --agent-gateway \
  --cicd-runner github_actions \
  --region us-central1 \
  --skip-checks -y

agents-cli install
```

---

### Step 2: `scripts/verify_agent_runtime_bundle.py`

```python
"""
Verifies the container-based Agent Runtime bundle for `support-ops-agent`
and validates dynamic `GOOGLE_CLOUD_AGENT_ENGINE_ID` session-URI promotion.
"""

import importlib
import json
import os
from pathlib import Path
import sys
import yaml

PROJECT_ROOT = Path(__file__).resolve().parents[1]
if str(PROJECT_ROOT) not in sys.path:
    sys.path.insert(0, str(PROJECT_ROOT))


def verify_scaffold_files(root: Path) -> list[str]:
    errors: list[str] = []
    manifest = yaml.safe_load((root / "agents-cli-manifest.yaml").read_text(encoding="utf-8"))
    create_params = manifest.get("create_params") or {}
    fastapi_src = (root / "app" / "fast_api_app.py").read_text(encoding="utf-8")
    dockerfile_src = (root / "Dockerfile").read_text(encoding="utf-8")

    if create_params.get("deployment_target") != "agent_runtime":
        errors.append(
            f"Expected create_params.deployment_target=='agent_runtime', got {create_params.get('deployment_target')!r}"
        )
    if manifest.get("agent_directory") != "app":
        errors.append(
            f"Expected agent_directory=='app', got {manifest.get('agent_directory')!r}"
        )
    if create_params.get("session_type") == "cloud_sql":
        errors.append(
            "Conflicting session_type=='cloud_sql' found on agent_runtime target; omit custom session_type."
        )
    if "AGENT_GATEWAY_ROOT_CERTIFICATES" not in dockerfile_src:
        errors.append(
            "Dockerfile missing AGENT_GATEWAY_ROOT_CERTIFICATES (enhance with `--agent-gateway`)."
        )

    for required in (
        "GOOGLE_CLOUD_AGENT_ENGINE_ENABLE_TELEMETRY",
        "attach_a2a_routes",
        "attach_reasoning_engine_routes",
    ):
        if required not in fastapi_src:
            errors.append(f"app/fast_api_app.py missing `{required}`.")

    return errors


def verify_dynamic_session_upgrade() -> list[str]:
    """Simulates Agent Runtime injecting GOOGLE_CLOUD_AGENT_ENGINE_ID at startup."""
    errors: list[str] = []
    saved = {
        k: os.environ.get(k)
        for k in (
            "GOOGLE_CLOUD_AGENT_ENGINE_ID",
            "GOOGLE_CLOUD_PROJECT",
            "GOOGLE_CLOUD_AGENT_ENGINE_LOCATION",
            "SESSION_SERVICE_URI",
        )
    }
    try:
        for k in saved:
            os.environ.pop(k, None)
        import app.app_utils.services as services

        services.get_session_service.cache_clear()
        local_svc = services.get_session_service()

        os.environ["GOOGLE_CLOUD_AGENT_ENGINE_ID"] = "9876543210"
        os.environ["GOOGLE_CLOUD_PROJECT"] = "demo-project"
        os.environ["GOOGLE_CLOUD_AGENT_ENGINE_LOCATION"] = "us-central1"
        services.get_session_service.cache_clear()
        cloud_svc = services.get_session_service()

        if type(local_svc).__name__ != "InMemorySessionService":
            errors.append(
                f"Expected local InMemorySessionService, got {type(local_svc).__name__}"
            )
        if type(cloud_svc).__name__ != "VertexAiSessionService":
            errors.append(
                f"Expected cloud VertexAiSessionService, got {type(cloud_svc).__name__}"
            )
    finally:
        for k, v in saved.items():
            if v is None:
                os.environ.pop(k, None)
            else:
                os.environ[k] = v
    return errors


def ensure_sample_metadata_if_offline(root: Path) -> None:
    """Writes a valid sample deployment_metadata.json only if Track B (offline) has none yet."""
    meta_path = root / "deployment_metadata.json"
    if not meta_path.exists():
        sample = {
            "remote_agent_runtime_id": "projects/demo-project/locations/us-central1/reasoningEngines/9876543210",
            "deployment_target": "agent_runtime",
            "is_a2a": True,
            "agent_directory": "app",
            "deployment_timestamp": "2026-12-01T12:00:00+00:00",
        }
        meta_path.write_text(json.dumps(sample, indent=2) + "\n", encoding="utf-8")
        print("ℹ️ Wrote offline preview `deployment_metadata.json` for Module 36 handoff.")


def main() -> int:
    errors = verify_scaffold_files(PROJECT_ROOT) + verify_dynamic_session_upgrade()
    if errors:
        print("❌ Agent Runtime Bundle Verification FAILED:")
        for e in errors:
            print(f"  - {e}")
        return 1

    ensure_sample_metadata_if_offline(PROJECT_ROOT)
    print("✅ Agent Runtime Bundle & Dynamic Session Promotion Verified!")
    return 0


if __name__ == "__main__":
    sys.exit(main())
```

---

### Step 3: Non-Blocking Rollout & Live Dual-Mode Invocation

```shell
export GOOGLE_CLOUD_PROJECT="YOUR_PROJECT_ID"
export DEPLOY_REGION="us-central1"

rm -f deployment_metadata.json

agents-cli deploy \
  --project "$GOOGLE_CLOUD_PROJECT" \
  --region "$DEPLOY_REGION" \
  --agent-identity \
  --env-vars "GOOGLE_GENAI_USE_ENTERPRISE=1,GOOGLE_CLOUD_LOCATION=global" \
  --no-confirm-project \
  --no-wait

agents-cli deploy --status
agents-cli deploy --list --project "$GOOGLE_CLOUD_PROJECT" --region "$DEPLOY_REGION"

export AGENT_RUNTIME_ID=$(python3 -c 'import json; print(json.load(open("deployment_metadata.json"))["remote_agent_runtime_id"])')
export AGENT_RUNTIME_URL="https://${DEPLOY_REGION}-aiplatform.googleapis.com/v1/${AGENT_RUNTIME_ID}"

agents-cli run "Investigate ticket TCK-1042 and escalate if P1." \
  --url "$AGENT_RUNTIME_URL" \
  --mode adk

agents-cli run "Check ticket TCK-2088 and summarize its SLA response target." \
  --url "$AGENT_RUNTIME_URL" \
  --mode a2a
```

---

### Self-Reflection Answers

1. **Why did `agents-cli` standardize on container-based Agent Runtime builds (`Dockerfile`) instead of legacy `cloudpickle` scripts?**
   * **Answer:** Building directly from your root `Dockerfile` guarantees exact `uv.lock` dependency parity, eliminates `cloudpickle` version/object-serialization failures, supports custom OS packages and Agent Gateway root CA certificates, and runs the exact same `uvicorn app.fast_api_app:app` image across Cloud Run, GKE, and Agent Runtime.
2. **Why must you omit or clear custom `session_type` overrides when enhancing `support-ops-agent` for `--deployment-target agent_runtime`?**
   * **Answer:** Agent Runtime injects `GOOGLE_CLOUD_AGENT_ENGINE_ID` into the container at runtime, and `app/app_utils/services.py` automatically upgrades `shared://session` to managed **`VertexAiSessionService`**.
3. **How do `agents-cli deploy --no-wait` and `agents-cli deploy --status` protect developer and CI workflows?**
   * **Answer:** `--no-wait` starts the remote 5–10 minute container build and `ReasoningEngine` provisioning asynchronously and exits immediately; polling `agents-cli deploy --status` tracks server-side completion and writes **`deployment_metadata.json`** (`remote_agent_runtime_id`, `deployment_target`, `is_a2a`, `agent_directory: "app"`), ready for Module 36's `agents-cli publish gemini`.
