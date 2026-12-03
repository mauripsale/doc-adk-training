---
sidebar_position: 3
title: "Lab Solution"
pagination_label: "Module 30.4: Telemetry, BigQuery Analytics & Cost — ✅ Lab Solution"
---

# Lab 30.4 Solution: Enterprise Telemetry Governance & FinOps Cost Control (`support-ops-agent`)

## Goal

This reference solution contains the complete, runnable implementation of canonical `app/agent.py`, `scripts/finops_telemetry_audit.py`, and partition-pruned `sql/daily_finops_summary.sql` for Module 30.4.

---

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

---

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

---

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

---

### Verification Output

```bash
$ PYTHONPATH=. uv run python scripts/finops_telemetry_audit.py
✅ App FinOps Config Verified: {'app_name': 'app', 'agent_name': 'support_ops_agent', 'model': 'gemini-3.8-flash', 'max_output_tokens': 2048, 'cache_min_tokens': 4096, 'cache_intervals': 10, 'compaction_interval': 8, 'overlap_size': 2}
✅ Tier-1/Tier-2 Privacy Verified: {'capture_mode': 'NO_CONTENT', 'adk_span_content': 'false', 'telemetry_dataset': 'support_ops_agent_telemetry'}
✅ 24-Turn P1 Incident Simulation: 300,000 -> 152,850 billable tokens (saved 147,150 tokens / 49.05%)
```

### Self-Reflection Answers

1. **Why query day-partitioned `gen_ai_client_inference_operation_details` with `TIMESTAMP_SUB` instead of running an unfiltered scan across `completions_view`?**
   `completions_view` joins the Cloud Logging table against the GCS `completions` external table (`gs://<bucket>/completions/*.jsonl`) to unpack full message text. For daily token/truncation FinOps rollups, querying the day-partitioned sink table directly with a `timestamp` partition filter scans only native BigQuery metadata columns and zero GCS objects—while anchoring each `trace` to `MIN(DATE(span_ts))` avoids splitting midnight-crossing conversations across two dates.
2. **How does prepending `datetime.now()` to `STATIC_SLA_SOP` affect `ContextCacheConfig`?**
   Prefix caching requires identical leading token sequences. Changing token 1 on every second invalidates prefix matches across turns, dropping your cache hit rate to 0%.
3. **Why should `build_telemetry_plugins()` avoid calling `bigquery.Client().create_dataset()` synchronously on every container cold start?**
   Terraform (`telemetry.tf`) already provisions `support_ops_agent_telemetry` with least-privilege IAM. Executing `create_dataset` at container boot adds blocking network latency to every Cloud Run scale-out event and requires broader `bigquery.datasets.create` runtime permissions than `app_sa` needs.
