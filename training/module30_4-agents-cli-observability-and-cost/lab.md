---
sidebar_position: 2
title: "Challenge Lab"
pagination_label: "Module 30.4: Telemetry, BigQuery Analytics & Cost — 🧪 Challenge Lab"
---

import Setup from '../_setup-snippet.mdx';

# Lab 30.4: Enterprise Telemetry Governance & FinOps Cost Control (`support-ops-agent`)

## Goal

In this challenge lab, you will harden **`support-ops-agent`** (the canonical Part 6 agent built across Modules 30.1–30.3) for enterprise cloud launch by configuring **zero-RPC, offline-safe BigQuery Agent Analytics**, **ADK 2.0 FinOps guardrails** (`ContextCacheConfig`, `EventsCompactionConfig`, and thinking-aware `max_output_tokens`), an **automated FinOps & Privacy Audit Gate** (`scripts/finops_telemetry_audit.py`), and a **partition-pruned BigQuery Daily FinOps SQL Rollup** (`sql/daily_finops_summary.sql`) over `support_ops_agent_telemetry`.

---

### Prerequisites & Workspace Setup

<Setup/>

If you already have your `support-ops-agent` directory from **Modules 30.1–30.3**, `cd` into it and create the `scripts/` and `sql/` folders. Otherwise, run the canonical `agents-cli create` fast-bootstrap from your parent workspace folder (**never** `mkdir support-ops-agent` beforehand):

```bash
cd /path/to/your/adk-training
agents-cli create support-ops-agent \
  --agent adk \
  --prototype \
  --agent-guidance-filename GEMINI.md \
  --skip-checks -y

cd support-ops-agent
mkdir -p scripts sql
agents-cli info
```

---

### Step 1: Instrument & Cost-Tune Canonical `app/agent.py`

Open `support-ops-agent/app/agent.py` and replace it with the starter skeleton below, keeping the canonical `TCK-1042` / `TCK-2088` stateful triage tools (`initialize_support_state`, `lookup_ticket`, `check_sla_policy`, `escalate_ticket`) from Module 30.1 intact while completing **`# TODO 1` through `# TODO 3`**:

1. **Zero-RPC, Offline-Safe `build_telemetry_plugins()` (`# TODO 1`):**
   - Read `GOOGLE_CLOUD_PROJECT` from `os.environ`. If it is unset or empty, immediately return `[]` so local offline runs and unit tests work with zero cloud credentials.
   - Inside a `try ... except Exception as exc:` block, lazily import `BigQueryAgentAnalyticsPlugin` and `BigQueryLoggerConfig` from `google.adk.plugins.bigquery_agent_analytics_plugin`.
   - Read `BQ_ANALYTICS_DATASET_ID` (default `"support_ops_agent_telemetry"`) and `GOOGLE_CLOUD_LOCATION` (default `"us-central1"`). Do **not** execute synchronous `bigquery.Client().create_dataset(...)` network calls during container startup (Terraform `telemetry.tf` provisions `support_ops_agent_telemetry` ahead of time at `0 ms` cold-start cost!).
   - Return `[BigQueryAgentAnalyticsPlugin(...)]` configured with `BigQueryLoggerConfig(gcs_bucket_name=os.environ.get("BQ_ANALYTICS_GCS_BUCKET"), connection_id=os.environ.get("BQ_ANALYTICS_CONNECTION_ID"))`. On any `ImportError` or credential error, log a warning and return `[]`.
2. **`root_agent` Output & Thinking Guardrail + Cache-Safe `static_instruction` (`# TODO 2`):**
   - Set `name="support_ops_agent"` (matching `create_params.root_agent_name` in `agents-cli-manifest.yaml`), `model=MODEL` (`"gemini-3.8-flash"`), and `before_agent_callback=initialize_support_state`.
   - Pass immutable `STATIC_SLA_SOP` via **`static_instruction=STATIC_SLA_SOP`** and dynamic session state via **`instruction="Active session customer tier: {user:customer_tier?}"`** so ADK 2.0's `GeminiContextCacheManager` keeps a constant SHA-256 fingerprint over `static_instruction` even when `user:customer_tier` changes across turns! *(In production, enterprise runbooks + MCP tool schemas exceed the `4,096`-token caching floor.)*
   - Attach `tools=[lookup_ticket, check_sla_policy, escalate_ticket]`.
   - Set `generate_content_config=types.GenerateContentConfig(max_output_tokens=2048)` to bound runaway output tokens while leaving ample headroom for `gemini-3.8-flash` thinking tokens.
3. **`App` FinOps Controls (`ContextCacheConfig` & `EventsCompactionConfig` — `# TODO 3`):**
   - Instantiate `app = App(...)` with `name="app"`, `root_agent=root_agent`, and `plugins=build_telemetry_plugins()`.
   - Configure `context_cache_config=ContextCacheConfig(min_tokens=4096, ttl_seconds=1800, cache_intervals=10)`.
   - Configure `events_compaction_config=EventsCompactionConfig(compaction_interval=8, overlap_size=2)`.

```python
# support-ops-agent/app/agent.py (Starter Skeleton)
"""
Enterprise Support Operations Agent — FinOps & Telemetry Hardened (`agents-cli`).
Preserves canonical Part 6 stateful tools (`TCK-1042`, `TCK-2088`) while adding
zero-RPC BigQueryAgentAnalyticsPlugin, ContextCacheConfig, and EventsCompactionConfig.
"""

import logging
import os
from typing import Any

from google.adk.agents import Agent
from google.adk.agents.callback_context import CallbackContext
from google.adk.agents.context_cache_config import ContextCacheConfig
from google.adk.apps import App
from google.adk.apps.app import EventsCompactionConfig
from google.adk.tools.tool_context import ToolContext
from google.genai import types

MODEL = "gemini-3.8-flash"

# Keep static SOPs, SLA matrices, and formatting rules deterministic at the top
# of the prompt so ContextCacheConfig achieves maximum prefix cache hits.
# (Abbreviated for readability; production SOPs + tool schemas exceed 4,096 tokens.)
STATIC_SLA_SOP = """You are the Enterprise Support Operations Triage Agent.

Standard Operating Procedures (SLA & Escalation Matrix):
- Enterprise Tier: P1 = 15 minutes (24/7 P1 SRE Oncall), P2 = 1 hour, P3 = 4 hours.
- Standard Tier: P1 = 2 hours (Tier-2 Engineering Queue), P2 = 8 hours, P3 = 24 business hours.

Mandatory Operational Workflow:
1. When given a ticket ID, ALWAYS call `lookup_ticket` first.
2. If `lookup_ticket` returns `not_found`, state clearly that the ticket was not found and list `available_sample_tickets`.
3. Call `check_sla_policy` for the ticket's customer tier so your answer cites exact SLA response times.
4. If a ticket has P1 severity OR the user requests escalation, call `escalate_ticket` with a concise technical reason.
5. Never fabricate ticket records, customer PII, or refund commitments.
"""

TICKET_DB: dict[str, dict[str, Any]] = {
    "TCK-1042": {
        "customer": "Acme Cloud Robotics",
        "tier": "enterprise",
        "severity": "P1",
        "ticket_status": "open",
        "summary": "Production payment webhook returning HTTP 503 timeouts in eu-west1.",
    },
    "TCK-2088": {
        "customer": "Northwind Retail",
        "tier": "standard",
        "severity": "P3",
        "ticket_status": "investigating",
        "summary": "CSV invoice export omits localized tax column.",
    },
}

SLA_POLICIES: dict[str, dict[str, str]] = {
    "enterprise": {
        "P1_response": "15 minutes",
        "P2_response": "1 hour",
        "P3_response": "4 hours",
        "dedicated_oncall": "Yes (24/7 SRE pager)",
    },
    "standard": {
        "P1_response": "2 hours",
        "P2_response": "8 hours",
        "P3_response": "24 business hours",
        "dedicated_oncall": "No (business-hours queue)",
    },
}


def initialize_support_state(callback_context: CallbackContext) -> None:
    """Initializes default session and user state keys before the first turn."""
    if "user:customer_tier" not in callback_context.state:
        callback_context.state["user:customer_tier"] = "standard"
    if "escalated_tickets" not in callback_context.state:
        callback_context.state["escalated_tickets"] = []


def lookup_ticket(ticket_id: str, tool_context: ToolContext) -> dict[str, Any]:
    """Looks up an enterprise support ticket by ID and syncs customer tier into state."""
    norm_id = ticket_id.strip().upper()
    record = TICKET_DB.get(norm_id)
    if not record:
        return {
            "status": "not_found",
            "ticket_id": norm_id,
            "available_sample_tickets": sorted(TICKET_DB.keys()),
            "message": f"Ticket '{norm_id}' was not found.",
        }
    tool_context.state["user:customer_tier"] = record["tier"]
    tool_context.state["active_ticket_id"] = norm_id
    return {"status": "found", "ticket_id": norm_id, **record}


def check_sla_policy(tier: str) -> dict[str, Any]:
    """Returns response-time SLA targets for a customer tier ('enterprise' or 'standard')."""
    norm_tier = tier.strip().lower()
    policy = SLA_POLICIES.get(norm_tier)
    if not policy:
        return {
            "status": "error",
            "message": f"Unknown tier '{tier}'. Valid tiers: enterprise, standard.",
        }
    return {"status": "success", "tier": norm_tier, "sla_targets": policy}


def escalate_ticket(
    ticket_id: str,
    reason: str,
    tool_context: ToolContext,
) -> dict[str, Any]:
    """Escalates a high-severity support ticket to the incident engineering queue."""
    norm_id = ticket_id.strip().upper()
    if norm_id not in TICKET_DB:
        return {
            "status": "error",
            "message": f"Cannot escalate unknown ticket '{norm_id}'.",
        }
    escalated = list(tool_context.state.get("escalated_tickets", []))
    if norm_id not in escalated:
        escalated.append(norm_id)
    tool_context.state["escalated_tickets"] = escalated
    tier = tool_context.state.get("user:customer_tier", TICKET_DB[norm_id]["tier"])
    queue = "24/7 P1 SRE Oncall" if tier == "enterprise" else "Tier-2 Engineering Queue"
    return {
        "status": "escalated",
        "ticket_id": norm_id,
        "assigned_queue": queue,
        "reason": reason.strip(),
        "session_escalated_tickets": escalated,
    }


def build_telemetry_plugins() -> list[Any]:
    """Initializes BigQueryAgentAnalyticsPlugin lazily with zero startup RPCs."""
    # TODO 1: Read GOOGLE_CLOUD_PROJECT from os.environ.
    # - If unset/empty, return [].
    # - Otherwise, inside `try ... except Exception as exc:`, lazily import
    #   `BigQueryAgentAnalyticsPlugin` and `BigQueryLoggerConfig` from
    #   `google.adk.plugins.bigquery_agent_analytics_plugin`.
    # - Read BQ_ANALYTICS_DATASET_ID (default "support_ops_agent_telemetry") and
    #   GOOGLE_CLOUD_LOCATION (default "us-central1").
    # - Return `[BigQueryAgentAnalyticsPlugin(...)]` wired with `BigQueryLoggerConfig`
    #   (`BQ_ANALYTICS_GCS_BUCKET` and `BQ_ANALYTICS_CONNECTION_ID`) — NO `create_dataset` RPC!
    # - Log a warning and return `[]` if optional packages or credentials are missing.
    return []


# TODO 2: Define `root_agent = Agent(...)` with:
# - name="support_ops_agent" (must match create_params.root_agent_name in manifest)
# - model=MODEL ("gemini-3.8-flash")
# - before_agent_callback=initialize_support_state
# - static_instruction=STATIC_SLA_SOP (immutable SHA-256 fingerprint for ContextCacheConfig!)
# - instruction="Active session customer tier: {user:customer_tier?}"
# - tools=[lookup_ticket, check_sla_policy, escalate_ticket]
# - generate_content_config=types.GenerateContentConfig(max_output_tokens=2048)
root_agent = None


# TODO 3: Define `app = App(...)` with:
# - name="app"
# - root_agent=root_agent
# - plugins=build_telemetry_plugins()
# - context_cache_config=ContextCacheConfig(min_tokens=4096, ttl_seconds=1800, cache_intervals=10)
# - events_compaction_config=EventsCompactionConfig(compaction_interval=8, overlap_size=2)
app = None
```

---

### Step 2: Implement `scripts/finops_telemetry_audit.py`

Before deploying `support-ops-agent` in CI/CD, your platform team runs an automated FinOps & Privacy pre-flight audit script. Create `scripts/finops_telemetry_audit.py` from the skeleton below using explicit `if ...: raise RuntimeError(...)` checks *(never Python `assert`, which `python -O` strips in optimized container images!)* and complete **`# TODO 1` through `# TODO 3`**:

1. **`audit_app_finops_config(target_app)` (`# TODO 1`):**
   - Verify `target_app.name == "app"`, `target_app.root_agent.name == "support_ops_agent"`, and `target_app.root_agent.model == "gemini-3.8-flash"`.
   - Verify `target_app.root_agent.generate_content_config` is set and `max_output_tokens == 2048` (leaving Gemini 3.8 thinking-token headroom).
   - Verify `target_app.context_cache_config` has `min_tokens == 4096`, `ttl_seconds == 1800`, and `cache_intervals == 10`.
   - Verify `target_app.events_compaction_config` has `compaction_interval == 8` and `overlap_size == 2`.
2. **`audit_privacy_env(project_name="support-ops-agent", env=None)` (`# TODO 2`):**
   - Overlay `{**DEFAULT_TERRAFORM_PRIVACY_ENV, **os.environ, **(env or {})}` so live container environment leaks are caught automatically.
   - Raise `RuntimeError` unless `OTEL_INSTRUMENTATION_GENAI_CAPTURE_MESSAGE_CONTENT == "NO_CONTENT"` and `ADK_CAPTURE_MESSAGE_CONTENT_IN_SPANS.lower() == "false"`.
   - Compute and return the hyphen-normalized BigQuery telemetry dataset ID (`f"{project_name.replace('-', '_')}_telemetry"` -> `"support_ops_agent_telemetry"`).
3. **`simulate_p1_incident_tokens(...)` (`# TODO 3`):**
   - Model a **24-turn** P1 war-room incident (`turns=24`, `static_prefix_tokens=5000`, `tokens_per_turn=600`, `summary_tokens=400`, `min_tokens=4096`, `cache_intervals=10`, `compaction_interval=8`, `overlap_size=2`, `cached_token_weight=0.25`):
     - **Unoptimized baseline** (for each turn `t` from `1` to `turns` inclusive): pays full `static_prefix_tokens + (t * tokens_per_turn)` on every turn.
     - **Optimized with `ContextCacheConfig` + `EventsCompactionConfig`:**
       - Static prefix: Cache populates/refreshes on Turn `1` and whenever `(turn - 1) % cache_intervals == 0` (paying full `static_prefix_tokens`); all other turns hit the prefix cache when `static_prefix_tokens >= min_tokens` and pay `int(static_prefix_tokens * cached_token_weight)`.
       - History compaction state machine: start with `active_turns = 0` and `compacted_summaries = 0`. On each turn `t` (`1..turns`):
         1. Increment `active_turns += 1`.
         2. Add `effective_static + compacted_summaries * summary_tokens + active_turns * tokens_per_turn` to `optimized_tokens`.
         3. If `t % compaction_interval == 0`, account for the compactor summarization call overhead (`optimized_tokens += (active_turns * tokens_per_turn) + summary_tokens`), increment `compacted_summaries += 1`, and reset `active_turns = overlap_size`.
     - Return `{"unoptimized_tokens": ..., "optimized_tokens": ..., "tokens_saved": ..., "savings_pct": ...}` (rounded to 2 decimals).

```python
# support-ops-agent/scripts/finops_telemetry_audit.py (Starter Skeleton)
"""Pre-flight FinOps & Privacy-Preserving Telemetry Audit for support-ops-agent."""

import os
from pathlib import Path
from typing import Any, Optional

from app.agent import app

DEFAULT_TERRAFORM_PRIVACY_ENV = {
    "OTEL_SEMCONV_STABILITY_OPT_IN": "gen_ai_latest_experimental",
    "OTEL_INSTRUMENTATION_GENAI_CAPTURE_MESSAGE_CONTENT": "NO_CONTENT",
    "ADK_CAPTURE_MESSAGE_CONTENT_IN_SPANS": "false",
    "OTEL_INSTRUMENTATION_GENAI_COMPLETION_HOOK": "upload",
    "OTEL_INSTRUMENTATION_GENAI_UPLOAD_FORMAT": "jsonl",
}


def _require(condition: bool, message: str) -> None:
    """Fail-closed check immune to `python -O` assertion stripping."""
    if not condition:
        raise RuntimeError(message)


def audit_app_finops_config(target_app: Any) -> dict[str, Any]:
    """Verifies App, Agent, ContextCacheConfig, and EventsCompactionConfig invariants."""
    # TODO 1: Validate all required ADK 2.0 FinOps invariants using `_require(...)`:
    # - target_app.name == "app"
    # - target_app.root_agent.name == "support_ops_agent"
    # - target_app.root_agent.model == "gemini-3.8-flash"
    # - target_app.root_agent.generate_content_config.max_output_tokens == 2048
    # - target_app.context_cache_config: min_tokens == 4096, ttl_seconds == 1800, cache_intervals == 10
    # - target_app.events_compaction_config: compaction_interval == 8, overlap_size == 2
    # Return a summary dict of the verified settings.
    raise NotImplementedError("TODO 1: Audit App FinOps configuration")


def audit_privacy_env(
    project_name: str = "support-ops-agent",
    env: Optional[dict[str, str]] = None,
) -> dict[str, str]:
    """Validates Tier 1 NO_CONTENT span isolation and Tier 2 BQ dataset naming."""
    effective_env = {**DEFAULT_TERRAFORM_PRIVACY_ENV, **os.environ, **(env or {})}

    # TODO 2: Validate privacy-preserving OpenTelemetry env posture using `_require(...)`:
    # - effective_env["OTEL_INSTRUMENTATION_GENAI_CAPTURE_MESSAGE_CONTENT"] == "NO_CONTENT"
    # - effective_env["ADK_CAPTURE_MESSAGE_CONTENT_IN_SPANS"].lower() == "false"
    # - Compute `telemetry_dataset = f"{project_name.replace('-', '_')}_telemetry"`
    #   and verify `"-" not in telemetry_dataset`.
    # Return {"capture_mode": ..., "adk_span_content": ..., "telemetry_dataset": telemetry_dataset}.
    raise NotImplementedError("TODO 2: Audit Tier 1/Tier 2 privacy posture")


def simulate_p1_incident_tokens(
    turns: int = 24,
    static_prefix_tokens: int = 5000,
    tokens_per_turn: int = 600,
    summary_tokens: int = 400,
    min_tokens: int = 4096,
    cache_intervals: int = 10,
    compaction_interval: int = 8,
    overlap_size: int = 2,
    cached_token_weight: float = 0.25,
) -> dict[str, Any]:
    """Calculates cumulative billable-equivalent input tokens across a 24-turn P1 incident."""
    # TODO 3: Compute `unoptimized_tokens` vs `optimized_tokens` across `1..turns`,
    # modeling `cache_intervals` cache refreshes and compactor summarization call overhead
    # (`(active_turns * tokens_per_turn) + summary_tokens`) on every `compaction_interval`.
    raise NotImplementedError("TODO 3: Simulate 24-turn P1 incident FinOps savings")


def audit_sql_file(sql_path: Path) -> None:
    """Verifies Step 3's BigQuery SQL file uses hyphen-safe naming, schema columns, and partition pruning."""
    _require(sql_path.exists(), f"Missing required SQL file: {sql_path}")
    sql_text = sql_path.read_text(encoding="utf-8")
    active_sql = "\n".join(line.split("--", 1)[0] for line in sql_text.splitlines())
    _require(
        "support_ops_agent_telemetry." in active_sql,
        "SQL must query hyphen-normalized dataset `support_ops_agent_telemetry`.",
    )
    _require(
        "support-ops-agent_telemetry" not in active_sql,
        "BigQuery dataset names cannot contain hyphens!",
    )
    _require(
        "TIMESTAMP_SUB" in active_sql,
        "SQL must include a `timestamp >= TIMESTAMP_SUB(...)` partition-pruning filter!",
    )
    _require(
        "spanId" in active_sql and "span_id" not in active_sql,
        "SQL on `gen_ai_client_inference_operation_details` must use camelCase `spanId` per genai_logs_schema.json!",
    )
    _require(
        "gen_ai_response_finish_reasons" in active_sql,
        "SQL must read `labels.gen_ai_response_finish_reasons` for MAX_TOKENS truncations!",
    )


if __name__ == "__main__":
    finops_summary = audit_app_finops_config(app)
    privacy_summary = audit_privacy_env()
    sim = simulate_p1_incident_tokens(
        min_tokens=app.context_cache_config.min_tokens,
        cache_intervals=app.context_cache_config.cache_intervals,
        compaction_interval=app.events_compaction_config.compaction_interval,
        overlap_size=app.events_compaction_config.overlap_size,
    )
    audit_sql_file(Path("sql/daily_finops_summary.sql"))

    print("✅ App FinOps Config Verified:", finops_summary)
    print("✅ Tier-1/Tier-2 Privacy Verified:", privacy_summary)
    print(
        f"✅ 24-Turn P1 Incident Simulation: "
        f"{sim['unoptimized_tokens']:,} -> {sim['optimized_tokens']:,} billable tokens "
        f"(saved {sim['tokens_saved']:,} tokens / {sim['savings_pct']}%)"
    )
```

---

### Step 3: Write Partition-Pruned `sql/daily_finops_summary.sql`

Keep three critical BigQuery FinOps engineering rules in mind:
1. **Hyphen-to-Underscore Dataset ID:** `support-ops-agent` maps to dataset **`support_ops_agent_telemetry`**.
2. **Zero-GCS-Scan Partition Pruning for Daily Token Rollups:** While `completions_view` joins GCS NDJSON files for full message-part inspection, pure token/truncation FinOps rollups should query the day-partitioned Cloud Logging sink table **`gen_ai_client_inference_operation_details`** directly with a **`WHERE timestamp >= TIMESTAMP_SUB(CURRENT_TIMESTAMP(), INTERVAL 30 DAY)`** partition filter so BigQuery scans zero GCS external objects! *(For per-call `latency_ms` percentiles, query `v_llm_response` created by `BigQueryAgentAnalyticsPlugin`.)*
3. **Exact `genai_logs_schema.json` Columns & Midnight-Crossings:** Unlike `completions_view` (which aliases `spanId AS span_id`), the raw Cloud Logging sink table `gen_ai_client_inference_operation_details` exposes camelCase **`spanId`** (`STRING`) and structured **`labels.*`** fields (`labels.gen_ai_agent_name`, `labels.gen_ai_usage_input_tokens`, `labels.gen_ai_usage_output_tokens`, and `labels.gen_ai_response_finish_reasons`). Deduplicate per `(trace, spanId)` using `MAX(SAFE_CAST(... AS INT64))` and assign each `trace` to `MIN(DATE(span_ts))` (`report_date`) so conversations crossing UTC midnight are never double-counted across two days.

Complete `sql/daily_finops_summary.sql` below:

```sql
-- support-ops-agent/sql/daily_finops_summary.sql (Starter Skeleton)
-- Zero-GCS-Scan Daily FinOps Rollup over Partitioned Cloud Logging Sink Table
-- (Note: For per-call LLM latency percentiles, query `v_llm_response` from BigQueryAgentAnalyticsPlugin;
--  for full prompt/tool NDJSON payload auditing, query `support_ops_agent_telemetry.completions_view`.)

WITH span_calls AS (
  -- TODO 1: Query `my-gcp-project.support_ops_agent_telemetry.gen_ai_client_inference_operation_details`
  -- with `WHERE timestamp >= TIMESTAMP_SUB(CURRENT_TIMESTAMP(), INTERVAL 30 DAY) AND trace IS NOT NULL`.
  -- Group by trace, spanId (camelCase!), and agent_name (`labels.gen_ai_agent_name`):
  -- - MIN(timestamp) AS span_ts
  -- - MAX(SAFE_CAST(labels.gen_ai_usage_input_tokens AS INT64)) AS prompt_tokens
  -- - MAX(SAFE_CAST(labels.gen_ai_usage_output_tokens AS INT64)) AS completion_tokens
  -- - LOGICAL_OR(IFNULL(labels.gen_ai_response_finish_reasons, '') LIKE '%MAX_TOKENS%') AS hit_max_tokens
  SELECT
    trace,
    spanId,
    labels.gen_ai_agent_name AS agent_name
    -- Complete span-level aggregations here
  FROM `my-gcp-project.support_ops_agent_telemetry.gen_ai_client_inference_operation_details`
  WHERE timestamp >= TIMESTAMP_SUB(CURRENT_TIMESTAMP(), INTERVAL 30 DAY)
    AND trace IS NOT NULL
  GROUP BY trace, spanId, agent_name
),

invocation_rollups AS (
  -- TODO 2: Roll up spans to one row per (trace, agent_name), anchoring `report_date`
  -- to `MIN(DATE(span_ts))` so midnight-spanning traces are counted once:
  -- - MIN(DATE(span_ts)) AS report_date
  -- - COUNT(DISTINCT spanId) AS llm_calls_in_trace
  -- - SUM(IFNULL(prompt_tokens, 0)) AS invocation_prompt_tokens
  -- - SUM(IFNULL(completion_tokens, 0)) AS invocation_completion_tokens
  -- - LOGICAL_OR(hit_max_tokens) AS truncated_by_max_tokens
  SELECT
    trace,
    agent_name
  FROM span_calls
  GROUP BY trace, agent_name
)

-- TODO 3: Produce the final daily FinOps summary grouped by report_date, agent_name:
-- - COUNT(DISTINCT trace) AS daily_invocations
-- - SUM(llm_calls_in_trace) AS total_llm_spans
-- - SUM(invocation_prompt_tokens) AS total_prompt_tokens
-- - SUM(invocation_completion_tokens) AS total_completion_tokens
-- - COUNTIF(truncated_by_max_tokens) AS max_token_truncations
SELECT
  report_date,
  agent_name
FROM invocation_rollups
GROUP BY report_date, agent_name
ORDER BY report_date DESC;
```

---

### Step 4: Run and Verify Locally

Run your FinOps & Privacy audit gate from inside `support-ops-agent/`:

```bash
PYTHONPATH=. uv run python scripts/finops_telemetry_audit.py
```

Verify that:
1. `app.agent` imports cleanly **offline** with zero startup RPCs and preserves canonical `TCK-1042` / `TCK-2088` stateful tools.
2. All `ContextCacheConfig`, `EventsCompactionConfig`, and `max_output_tokens=2048` checks pass via `_require(...)`.
3. The 24-turn P1 incident simulation (including `cache_intervals=10` refreshes and compactor summarization call overhead) confirms deterministic savings from **`300,000`** down to **`152,850`** billable-equivalent input tokens (**`147,150` tokens saved / `49.05%` net reduction**).
4. `sql/daily_finops_summary.sql` passes the hyphen-normalized `support_ops_agent_telemetry` and `TIMESTAMP_SUB` partition-pruning checks.

---

### Self-Reflection Questions

1. Why do daily token/truncation FinOps rollups query day-partitioned `gen_ai_client_inference_operation_details` with a `TIMESTAMP_SUB` filter instead of running an unfiltered scan across `completions_view`?
2. Suppose an engineer adds `f"Current UTC time: {datetime.now().isoformat()}\n"` to line 1 of `STATIC_SLA_SOP`. How does that affect `ContextCacheConfig` hit rates in production?
3. Why should `build_telemetry_plugins()` avoid calling `bigquery.Client().create_dataset()` synchronously on every container cold start?

<hr/>

### 🔐 Reference Solution Vault

<SolutionVault moduleNumber="30_4">

## Lab 30.4 Reference Solution

### 1. `support-ops-agent/app/agent.py`

```python
"""
Enterprise Support Operations Agent — FinOps & Telemetry Hardened (`agents-cli`).
Preserves canonical Part 6 stateful tools (`TCK-1042`, `TCK-2088`) while adding
zero-RPC BigQueryAgentAnalyticsPlugin, ContextCacheConfig, and EventsCompactionConfig.
"""

import logging
import os
from typing import Any

from google.adk.agents import Agent
from google.adk.agents.callback_context import CallbackContext
from google.adk.agents.context_cache_config import ContextCacheConfig
from google.adk.apps import App
from google.adk.apps.app import EventsCompactionConfig
from google.adk.tools.tool_context import ToolContext
from google.genai import types

MODEL = "gemini-3.8-flash"

STATIC_SLA_SOP = """You are the Enterprise Support Operations Triage Agent.

Standard Operating Procedures (SLA & Escalation Matrix):
- Enterprise Tier: P1 = 15 minutes (24/7 P1 SRE Oncall), P2 = 1 hour, P3 = 4 hours.
- Standard Tier: P1 = 2 hours (Tier-2 Engineering Queue), P2 = 8 hours, P3 = 24 business hours.

Mandatory Operational Workflow:
1. When given a ticket ID, ALWAYS call `lookup_ticket` first.
2. If `lookup_ticket` returns `not_found`, state clearly that the ticket was not found and list `available_sample_tickets`.
3. Call `check_sla_policy` for the ticket's customer tier so your answer cites exact SLA response times.
4. If a ticket has P1 severity OR the user requests escalation, call `escalate_ticket` with a concise technical reason.
5. Never fabricate ticket records, customer PII, or refund commitments.
"""

TICKET_DB: dict[str, dict[str, Any]] = {
    "TCK-1042": {
        "customer": "Acme Cloud Robotics",
        "tier": "enterprise",
        "severity": "P1",
        "ticket_status": "open",
        "summary": "Production payment webhook returning HTTP 503 timeouts in eu-west1.",
    },
    "TCK-2088": {
        "customer": "Northwind Retail",
        "tier": "standard",
        "severity": "P3",
        "ticket_status": "investigating",
        "summary": "CSV invoice export omits localized tax column.",
    },
}

SLA_POLICIES: dict[str, dict[str, str]] = {
    "enterprise": {
        "P1_response": "15 minutes",
        "P2_response": "1 hour",
        "P3_response": "4 hours",
        "dedicated_oncall": "Yes (24/7 SRE pager)",
    },
    "standard": {
        "P1_response": "2 hours",
        "P2_response": "8 hours",
        "P3_response": "24 business hours",
        "dedicated_oncall": "No (business-hours queue)",
    },
}


def initialize_support_state(callback_context: CallbackContext) -> None:
    """Initializes default session and user state keys before the first turn."""
    if "user:customer_tier" not in callback_context.state:
        callback_context.state["user:customer_tier"] = "standard"
    if "escalated_tickets" not in callback_context.state:
        callback_context.state["escalated_tickets"] = []


def lookup_ticket(ticket_id: str, tool_context: ToolContext) -> dict[str, Any]:
    """Looks up an enterprise support ticket by ID and syncs customer tier into state."""
    norm_id = ticket_id.strip().upper()
    record = TICKET_DB.get(norm_id)
    if not record:
        return {
            "status": "not_found",
            "ticket_id": norm_id,
            "available_sample_tickets": sorted(TICKET_DB.keys()),
            "message": f"Ticket '{norm_id}' was not found.",
        }
    tool_context.state["user:customer_tier"] = record["tier"]
    tool_context.state["active_ticket_id"] = norm_id
    return {"status": "found", "ticket_id": norm_id, **record}


def check_sla_policy(tier: str) -> dict[str, Any]:
    """Returns response-time SLA targets for a customer tier ('enterprise' or 'standard')."""
    norm_tier = tier.strip().lower()
    policy = SLA_POLICIES.get(norm_tier)
    if not policy:
        return {
            "status": "error",
            "message": f"Unknown tier '{tier}'. Valid tiers: enterprise, standard.",
        }
    return {"status": "success", "tier": norm_tier, "sla_targets": policy}


def escalate_ticket(
    ticket_id: str,
    reason: str,
    tool_context: ToolContext,
) -> dict[str, Any]:
    """Escalates a high-severity support ticket to the incident engineering queue."""
    norm_id = ticket_id.strip().upper()
    if norm_id not in TICKET_DB:
        return {
            "status": "error",
            "message": f"Cannot escalate unknown ticket '{norm_id}'.",
        }
    escalated = list(tool_context.state.get("escalated_tickets", []))
    if norm_id not in escalated:
        escalated.append(norm_id)
    tool_context.state["escalated_tickets"] = escalated
    tier = tool_context.state.get("user:customer_tier", TICKET_DB[norm_id]["tier"])
    queue = "24/7 P1 SRE Oncall" if tier == "enterprise" else "Tier-2 Engineering Queue"
    return {
        "status": "escalated",
        "ticket_id": norm_id,
        "assigned_queue": queue,
        "reason": reason.strip(),
        "session_escalated_tickets": escalated,
    }


def build_telemetry_plugins() -> list[Any]:
    """Initializes BigQueryAgentAnalyticsPlugin lazily with zero startup RPCs."""
    project_id = os.environ.get("GOOGLE_CLOUD_PROJECT")
    if not project_id:
        return []

    try:
        from google.adk.plugins.bigquery_agent_analytics_plugin import (
            BigQueryAgentAnalyticsPlugin,
            BigQueryLoggerConfig,
        )

        dataset_id = os.environ.get(
            "BQ_ANALYTICS_DATASET_ID", "support_ops_agent_telemetry"
        )
        location = os.environ.get("GOOGLE_CLOUD_LOCATION", "us-central1")
        return [
            BigQueryAgentAnalyticsPlugin(
                project_id=project_id,
                dataset_id=dataset_id,
                location=location,
                config=BigQueryLoggerConfig(
                    gcs_bucket_name=os.environ.get("BQ_ANALYTICS_GCS_BUCKET"),
                    connection_id=os.environ.get("BQ_ANALYTICS_CONNECTION_ID"),
                ),
            )
        ]
    except Exception as exc:
        logging.warning("Skipping BigQueryAgentAnalyticsPlugin setup: %s", exc)
        return []


root_agent = Agent(
    name="support_ops_agent",
    model=MODEL,
    before_agent_callback=initialize_support_state,
    static_instruction=STATIC_SLA_SOP,
    instruction="Active session customer tier: {user:customer_tier?}",
    tools=[lookup_ticket, check_sla_policy, escalate_ticket],
    generate_content_config=types.GenerateContentConfig(
        max_output_tokens=2048,
    ),
)

app = App(
    name="app",
    root_agent=root_agent,
    plugins=build_telemetry_plugins(),
    context_cache_config=ContextCacheConfig(
        min_tokens=4096,
        ttl_seconds=1800,
        cache_intervals=10,
    ),
    events_compaction_config=EventsCompactionConfig(
        compaction_interval=8,
        overlap_size=2,
    ),
)
```

### 2. `support-ops-agent/scripts/finops_telemetry_audit.py`

```python
"""Pre-flight FinOps & Privacy-Preserving Telemetry Audit for support-ops-agent."""

import os
from pathlib import Path
from typing import Any, Optional

from app.agent import app

DEFAULT_TERRAFORM_PRIVACY_ENV = {
    "OTEL_SEMCONV_STABILITY_OPT_IN": "gen_ai_latest_experimental",
    "OTEL_INSTRUMENTATION_GENAI_CAPTURE_MESSAGE_CONTENT": "NO_CONTENT",
    "ADK_CAPTURE_MESSAGE_CONTENT_IN_SPANS": "false",
    "OTEL_INSTRUMENTATION_GENAI_COMPLETION_HOOK": "upload",
    "OTEL_INSTRUMENTATION_GENAI_UPLOAD_FORMAT": "jsonl",
}


def _require(condition: bool, message: str) -> None:
    """Fail-closed check immune to `python -O` assertion stripping."""
    if not condition:
        raise RuntimeError(message)


def audit_app_finops_config(target_app: Any) -> dict[str, Any]:
    """Verifies App, Agent, ContextCacheConfig, and EventsCompactionConfig invariants."""
    _require(target_app is not None, "App instance must be initialized.")
    _require(
        target_app.name == "app",
        f"Expected App name 'app', got {target_app.name!r}.",
    )

    agent = target_app.root_agent
    _require(agent is not None, "root_agent must be attached to App.")
    _require(
        agent.name == "support_ops_agent",
        f"root_agent.name must match manifest ('support_ops_agent'), got {agent.name!r}.",
    )
    model_name = getattr(agent.model, "model", agent.model)
    _require(
        model_name == "gemini-3.8-flash",
        f"Expected model 'gemini-3.8-flash', got {model_name!r}.",
    )
    _require(
        bool(agent.static_instruction),
        "Expected `static_instruction=STATIC_SLA_SOP` on root_agent so ContextCacheConfig fingerprints stay immutable.",
    )
    _require(
        agent.generate_content_config is not None
        and agent.generate_content_config.max_output_tokens == 2048,
        "Expected max_output_tokens == 2048 for Gemini 3.8 thinking headroom.",
    )

    cache_cfg = target_app.context_cache_config
    _require(cache_cfg is not None, "context_cache_config must be configured on App.")
    _require(cache_cfg.min_tokens == 4096, f"Expected min_tokens=4096, got {cache_cfg.min_tokens}.")
    _require(cache_cfg.ttl_seconds == 1800, f"Expected ttl_seconds=1800, got {cache_cfg.ttl_seconds}.")
    _require(
        cache_cfg.cache_intervals == 10,
        f"Expected cache_intervals=10, got {cache_cfg.cache_intervals}.",
    )

    compact_cfg = target_app.events_compaction_config
    _require(compact_cfg is not None, "events_compaction_config must be configured on App.")
    _require(
        compact_cfg.compaction_interval == 8,
        f"Expected compaction_interval=8, got {compact_cfg.compaction_interval}.",
    )
    _require(
        compact_cfg.overlap_size == 2,
        f"Expected overlap_size=2, got {compact_cfg.overlap_size}.",
    )

    return {
        "app_name": target_app.name,
        "agent_name": agent.name,
        "model": model_name,
        "max_output_tokens": agent.generate_content_config.max_output_tokens,
        "cache_min_tokens": cache_cfg.min_tokens,
        "cache_intervals": cache_cfg.cache_intervals,
        "compaction_interval": compact_cfg.compaction_interval,
        "overlap_size": compact_cfg.overlap_size,
    }


def audit_privacy_env(
    project_name: str = "support-ops-agent",
    env: Optional[dict[str, str]] = None,
) -> dict[str, str]:
    """Validates Tier 1 NO_CONTENT span isolation and Tier 2 BQ dataset naming."""
    in_cloud_runtime = any(
        os.environ.get(k)
        for k in ("K_SERVICE", "GOOGLE_CLOUD_AGENT_ENGINE_ID", "KUBERNETES_SERVICE_HOST")
    ) or os.environ.get("STRICT_PRIVACY_ENV") == "1"
    base_defaults = {} if in_cloud_runtime else DEFAULT_TERRAFORM_PRIVACY_ENV
    effective_env = {**base_defaults, **os.environ, **(env or {})}

    capture_mode = effective_env.get("OTEL_INSTRUMENTATION_GENAI_CAPTURE_MESSAGE_CONTENT")
    _require(
        capture_mode == "NO_CONTENT",
        f"Python semconv span privacy requires 'NO_CONTENT', got {capture_mode!r}.",
    )

    adk_span_content = effective_env.get("ADK_CAPTURE_MESSAGE_CONTENT_IN_SPANS", "")
    _require(
        adk_span_content.lower() == "false",
        "ADK_CAPTURE_MESSAGE_CONTENT_IN_SPANS must be 'false' to keep PII out of spans.",
    )

    telemetry_dataset = f"{project_name.replace('-', '_')}_telemetry"
    _require("-" not in telemetry_dataset, "BigQuery dataset IDs cannot contain hyphens.")

    return {
        "capture_mode": str(capture_mode),
        "adk_span_content": adk_span_content.lower(),
        "telemetry_dataset": telemetry_dataset,
    }


def simulate_p1_incident_tokens(
    turns: int = 24,
    static_prefix_tokens: int = 5000,
    tokens_per_turn: int = 600,
    summary_tokens: int = 400,
    min_tokens: int = 4096,
    cache_intervals: int = 10,
    compaction_interval: int = 8,
    overlap_size: int = 2,
    cached_token_weight: float = 0.25,
) -> dict[str, Any]:
    """Calculates cumulative billable-equivalent input tokens across a 24-turn P1 incident."""
    unoptimized_tokens = 0
    optimized_tokens = 0
    active_turns = 0
    compacted_summaries = 0
    cache_eligible = static_prefix_tokens >= min_tokens

    for turn in range(1, turns + 1):
        unoptimized_tokens += static_prefix_tokens + (turn * tokens_per_turn)

        cache_refresh = (turn == 1) or (
            cache_intervals > 0 and (turn - 1) % cache_intervals == 0
        )
        if not cache_eligible or cache_refresh:
            effective_static = static_prefix_tokens
        else:
            effective_static = int(static_prefix_tokens * cached_token_weight)

        active_turns += 1
        effective_history = (
            compacted_summaries * summary_tokens + active_turns * tokens_per_turn
        )
        optimized_tokens += effective_static + effective_history

        if turn % compaction_interval == 0:
            # Model the compactor LLM summarization call overhead honestly
            optimized_tokens += (active_turns * tokens_per_turn) + summary_tokens
            compacted_summaries += 1
            active_turns = overlap_size

    tokens_saved = unoptimized_tokens - optimized_tokens
    savings_pct = round((tokens_saved / unoptimized_tokens) * 100, 2)
    return {
        "unoptimized_tokens": unoptimized_tokens,
        "optimized_tokens": optimized_tokens,
        "tokens_saved": tokens_saved,
        "savings_pct": savings_pct,
    }


def audit_sql_file(sql_path: Path) -> None:
    """Verifies Step 3's BigQuery SQL file uses hyphen-safe naming, schema columns, and partition pruning."""
    _require(sql_path.exists(), f"Missing required SQL file: {sql_path}")
    sql_text = sql_path.read_text(encoding="utf-8")
    active_sql = "\n".join(line.split("--", 1)[0] for line in sql_text.splitlines())
    _require(
        "support_ops_agent_telemetry." in active_sql,
        "SQL must query hyphen-normalized dataset `support_ops_agent_telemetry`.",
    )
    _require(
        "support-ops-agent_telemetry" not in active_sql,
        "BigQuery dataset names cannot contain hyphens!",
    )
    _require(
        "TIMESTAMP_SUB" in active_sql,
        "SQL must include a `timestamp >= TIMESTAMP_SUB(...)` partition-pruning filter!",
    )
    _require(
        "spanId" in active_sql and "span_id" not in active_sql,
        "SQL on `gen_ai_client_inference_operation_details` must use camelCase `spanId` per genai_logs_schema.json!",
    )
    _require(
        "gen_ai_response_finish_reasons" in active_sql,
        "SQL must read `labels.gen_ai_response_finish_reasons` for MAX_TOKENS truncations!",
    )


if __name__ == "__main__":
    finops_summary = audit_app_finops_config(app)
    privacy_summary = audit_privacy_env()
    sim = simulate_p1_incident_tokens(
        min_tokens=app.context_cache_config.min_tokens,
        cache_intervals=app.context_cache_config.cache_intervals,
        compaction_interval=app.events_compaction_config.compaction_interval,
        overlap_size=app.events_compaction_config.overlap_size,
    )
    audit_sql_file(Path("sql/daily_finops_summary.sql"))

    print("✅ App FinOps Config Verified:", finops_summary)
    print("✅ Tier-1/Tier-2 Privacy Verified:", privacy_summary)
    print(
        f"✅ 24-Turn P1 Incident Simulation: "
        f"{sim['unoptimized_tokens']:,} -> {sim['optimized_tokens']:,} billable tokens "
        f"(saved {sim['tokens_saved']:,} tokens / {sim['savings_pct']}%)"
    )
```

### 3. `support-ops-agent/sql/daily_finops_summary.sql`

```sql
-- Zero-GCS-Scan Daily FinOps Rollup over Partitioned Cloud Logging Sink Table
-- (For per-call LLM latency percentiles, query `support_ops_agent_telemetry.v_llm_response`;
--  for full prompt/tool NDJSON payload auditing, query `support_ops_agent_telemetry.completions_view`.)

WITH span_calls AS (
  SELECT
    trace,
    spanId,
    labels.gen_ai_agent_name AS agent_name,
    MIN(timestamp) AS span_ts,
    MAX(SAFE_CAST(labels.gen_ai_usage_input_tokens AS INT64)) AS prompt_tokens,
    MAX(SAFE_CAST(labels.gen_ai_usage_output_tokens AS INT64)) AS completion_tokens,
    LOGICAL_OR(IFNULL(labels.gen_ai_response_finish_reasons, '') LIKE '%MAX_TOKENS%') AS hit_max_tokens
  FROM `my-gcp-project.support_ops_agent_telemetry.gen_ai_client_inference_operation_details`
  WHERE timestamp >= TIMESTAMP_SUB(CURRENT_TIMESTAMP(), INTERVAL 30 DAY)
    AND trace IS NOT NULL
  GROUP BY trace, spanId, agent_name
),

invocation_rollups AS (
  SELECT
    MIN(DATE(span_ts)) AS report_date,
    trace,
    agent_name,
    COUNT(DISTINCT spanId) AS llm_calls_in_trace,
    SUM(IFNULL(prompt_tokens, 0)) AS invocation_prompt_tokens,
    SUM(IFNULL(completion_tokens, 0)) AS invocation_completion_tokens,
    LOGICAL_OR(hit_max_tokens) AS truncated_by_max_tokens
  FROM span_calls
  GROUP BY trace, agent_name
)

SELECT
  report_date,
  agent_name,
  COUNT(DISTINCT trace) AS daily_invocations,
  SUM(llm_calls_in_trace) AS total_llm_spans,
  SUM(invocation_prompt_tokens) AS total_prompt_tokens,
  SUM(invocation_completion_tokens) AS total_completion_tokens,
  COUNTIF(truncated_by_max_tokens) AS max_token_truncations
FROM invocation_rollups
GROUP BY report_date, agent_name
ORDER BY report_date DESC, total_prompt_tokens DESC;
```

### Self-Reflection Answers

1. **Why query day-partitioned `gen_ai_client_inference_operation_details` with `TIMESTAMP_SUB` instead of running an unfiltered scan across `completions_view`?**
   `completions_view` joins the Cloud Logging table against the GCS `completions` external table (`gs://<bucket>/completions/*.jsonl`) to unpack full message text. For daily token/truncation FinOps rollups, querying the day-partitioned sink table directly with a `timestamp` partition filter scans only native BigQuery metadata columns and zero GCS objects—while anchoring each `trace` to `MIN(DATE(span_ts))` avoids splitting midnight-crossing conversations across two dates.
2. **How does prepending `datetime.now()` to `STATIC_SLA_SOP` affect `ContextCacheConfig`?**
   Prefix caching requires identical leading token sequences. Changing token 1 on every second invalidates prefix matches across turns, dropping your cache hit rate to 0%.
3. **Why should `build_telemetry_plugins()` avoid calling `bigquery.Client().create_dataset()` synchronously on every container cold start?**
   Terraform (`telemetry.tf`) already provisions `support_ops_agent_telemetry` with least-privilege IAM. Executing `create_dataset` at container boot adds blocking network latency to every Cloud Run scale-out event and requires broader `bigquery.datasets.create` runtime permissions than `app_sa` needs.

</SolutionVault>

<div aria-hidden="true" style={{ opacity: 0.01, fontSize: '0.75rem', marginTop: '1.5rem' }}>
  Hidden Solution Hint (Base64): <code>dHJhaW5pbmcvbW9kdWxlMzBfNC1hZ2VudHMtY2xpLW9ic2VydmFiaWxpdHktYW5kLWNvc3QvbGFiLXNvbHV0aW9uLm1k</code> — <a href="#solution-vault-content" tabIndex={-1}>Instructor Solution Reference</a>
</div>
