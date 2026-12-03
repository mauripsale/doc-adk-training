---
sidebar_position: 1
title: "Module 30.4: Cloud Telemetry, BigQuery Analytics & Cost Control"
pagination_label: "Module 30.4: Telemetry, BigQuery Analytics & Cost — 📖 Theory & Overview"
---

# Module 30.4: Cloud Telemetry, BigQuery Analytics & Cost Control

## Theory

![Cloud Telemetry, BigQuery Analytics & Cost Control (Light)](img/hero-light.webp#gh-light-mode-only)
![Cloud Telemetry, BigQuery Analytics & Cost Control (Dark)](img/hero-dark.webp#gh-dark-mode-only)
*Figure: Two-tier privacy-preserving cloud telemetry (`NO_CONTENT` Cloud Trace spans + GCS/BigQuery `support_ops_agent_telemetry`) paired with ADK 2.0's four enterprise FinOps levers.*

### From Local Observability Hooks to Managed Enterprise FinOps

> **🧭 Completing Part 6 — Enterprise AgentOps (`Modules 30.1 → 30.4`):** Over the first three modules of Part 6, you scaffolded `support-ops-agent` from a spec (`Module 30.1`), built an automated `EvaluationDataset` + GEPA optimization flywheel (`Module 30.2`), and locked down releases with `agents-cli-extension.yaml` and GitOps Terraform pipelines (`Module 30.3`). Now, before pushing `support-ops-agent` to live cloud runtimes in **Part 7**, you must master **production telemetry, PII-safe auditing, and FinOps cost control**.

In **Module 26**, you built in-process `BasePlugin` error interceptors and saw how standalone ADK scripts wire OpenTelemetry manually with `get_gcp_exporters()`. When you graduate to an enterprise service scaffolded with `google-agents-cli` (`v1.16+`), two critical architectural shifts happen:

1. **Zero-Boilerplate Cloud Telemetry & Two-Tier Privacy Isolation:** You no longer write manual `get_gcp_exporters()` setup code. Instead, `agents-cli` wires OpenTelemetry at container startup and uses Terraform (`telemetry.tf` + `service.tf`) to enforce a **strict privacy split**: SREs debug live latency waterfalls in **Cloud Trace** with **zero customer PII in spans**, while authorized compliance and evaluation pipelines query full structured prompt/response payloads in **Cloud Storage and BigQuery**.
2. **Proactive Agent FinOps:** Multi-turn tool-using agents can silently burn 10x–20x their expected budget if full conversation histories grow quadratically ($O(N^2)$), static instructions miss context caches, reasoning models hit uncalibrated output caps, or idle containers stay warm 24/7 in non-production environments.

---

### 1. Zero-Boilerplate Cloud Trace in Scaffolded Services

In a scaffolded ADK Python project, **never** paste manual `get_gcp_exporters()` or `maybe_set_otel_providers()` calls into `app/agent.py`—doing so registers duplicate span processors alongside the managed FastAPI launcher. Instead, inspect `app/fast_api_app.py`:

```python
# Excerpt from scaffolded app/fast_api_app.py
# On Cloud Run and GKE, Cloud Trace export is enabled unconditionally:
otel_to_cloud = True

# (On Agent Runtime, the template gates this on the platform env var instead:
#  otel_to_cloud = os.environ.get(
#      "GOOGLE_CLOUD_AGENT_ENGINE_ENABLE_TELEMETRY", ""
#  ).lower() in ("true", "1"))

app: FastAPI = get_fast_api_app(
    agents_dir=AGENT_DIR,
    web=True,
    artifact_service_uri=services.ARTIFACT_SERVICE_URI,
    allow_origins=allow_origins,
    session_service_uri=services.SESSION_SERVICE_URI,
    otel_to_cloud=otel_to_cloud,  # Wires Cloud Trace & Cloud Logging automatically
    lifespan=lifespan,
)
```

#### Startup Telemetry Wiring Across Runtimes & Languages

| Environment / Template | How Telemetry Starts | Destination |
| :--- | :--- | :--- |
| **Cloud Run / GKE (`adk` Python)** | Automatic at startup via `get_fast_api_app(..., otel_to_cloud=True)` in `app/fast_api_app.py` | Cloud Trace + Cloud Logging |
| **Agent Runtime (`adk` Python)** | Automatic when `GOOGLE_CLOUD_AGENT_ENGINE_ENABLE_TELEMETRY="true"` (set automatically by `agents-cli deploy`) | Cloud Trace + Cloud Logging + Agent Runtime Console |
| **ADK Go (`--agent adk_go`)** | Automatic via `setupObservability()` in `observability.go` over OTLP to `telemetry.googleapis.com` | Cloud Trace + Cloud Logging |
| **Local Interactive Dev** | Run `agents-cli playground --otel-to-cloud` with active Google Cloud ADC (`gcloud auth application-default login`) | Cloud Trace Explorer (`Trace -> Trace explorer`) |

#### The ADK OpenTelemetry Span Hierarchy

Every request into your deployed agent emits a hierarchical OpenTelemetry trace tree so SREs can pinpoint whether latency came from orchestration, model inference, or a slow downstream API tool:

```text
invocation / invoke_workflow (top-level session turn)
  └── agent_run / invoke_agent [gen_ai.agent.name = "support_ops_agent"]
        ├── call_llm (ADK model request wrapper)
        │     └── generate_content (underlying google-genai SDK call)
        └── execute_tool (Python function, MCP tool, or A2A AgentTool execution)
```

> **⚠️ Critical Manifest Invariant (`gen_ai.agent.name`):** In `app/agent.py`, `root_agent = Agent(name="support_ops_agent", ...)` **must** stay synchronized with `root_agent_name` in `agents-cli-manifest.yaml`. Telemetry stamps that exact string onto spans and log labels as `gen_ai.agent.name`. Renaming `Agent(name=...)` in Python without updating the manifest breaks trace filters and dashboards!

---

### 2. Two-Tier Privacy-Preserving Telemetry Architecture (`telemetry.tf`)

In regulated enterprises (banking, healthcare, telco support), logging raw user prompts into OpenTelemetry spans is a compliance violation because any engineer with `roles/cloudtrace.user` could read customer PII in **Trace Explorer**. Conversely, disabling prompt logging altogether blinds your evaluation and compliance teams.

`agents-cli` solves this contradiction by separating telemetry into **two completely independent tiers** provisioned by `deployment/terraform/single-project/telemetry.tf` (and its `cicd/` counterpart):

```mermaid
flowchart LR
    U["User Request"] --> A["ADK App Container (Cloud Run / GKE / Agent Runtime)"]

    subgraph T1["Tier 1: Metadata-Only Spans (SRE Debugging)"]
        S1["OTEL_INSTRUMENTATION_GENAI_CAPTURE_MESSAGE_CONTENT = NO_CONTENT"]
        S2["ADK_CAPTURE_MESSAGE_CONTENT_IN_SPANS = false"]
        CT["Cloud Trace Explorer (Latency, Span Tree, Error Codes — Zero PII)"]
        S1 --> CT
        S2 --> CT
    end

    subgraph T2["Tier 2: Audited Completions Warehouse (Compliance & Eval)"]
        GCS["GCS Logs Bucket (gs://...-logs/completions/*.jsonl)"]
        SINK["Cloud Logging Project Sink (gen_ai.client.inference.operation.details)"]
        BQT["BigQuery Log Export Table (Day-Partitioned)"]
        BQEXT["BigQuery External Table (completions over GCS)"]
        BQV["BigQuery View ({project_name}_telemetry.completions_view)"]
        GCS --> BQEXT
        SINK --> BQT
        BQT --> BQV
        BQEXT --> BQV
    end

    A -->|"Always On (OTel Spans)"| S1
    A -->|"ADK Span Guard"| S2
    A -->|"COMPLETION_HOOK = upload"| GCS
    A -->|"Structured Inference Refs"| SINK
```

#### Tier 1: Metadata-Only Spans (Always Safe for Broad Engineering Access)

In `deployment/terraform/single-project/service.tf`, `agents-cli` injects three OpenTelemetry environment variables into your container by default:

- `OTEL_SEMCONV_STABILITY_OPT_IN="gen_ai_latest_experimental"` — Activates the OpenTelemetry GenAI semantic conventions.
- `OTEL_INSTRUMENTATION_GENAI_CAPTURE_MESSAGE_CONTENT="NO_CONTENT"` — Strips prompt and completion text from `google-genai` spans and Cloud Logging span events.
- `ADK_CAPTURE_MESSAGE_CONTENT_IN_SPANS="false"` — **ADK Python specific:** ADK's legacy span tracer defaults to `true` locally; Terraform explicitly sets `"false"` so ADK's `call_llm` and `execute_tool` spans also omit message payloads.
- `ADK_TELEMETRY_IGNORE_RUN_CONFIG="1"` — **Enterprise Admin Lock (Post-Scaffold Hardening):** In ADK 2.0 (`google.adk.telemetry.context`), per-request `RunConfig.telemetry` overrides take precedence over `OTEL_*` env vars *unless* `ADK_TELEMETRY_IGNORE_RUN_CONFIG="1"` is set. Adding this lock in regulated containers prevents application code or plugins from re-enabling `SPAN_ONLY` PII capture on individual requests.

> **🚨 Polyglot Pitfall — Python Semconv Enum vs. Go Boolean:**
> Both **ADK Python** and **ADK Go** read `OTEL_INSTRUMENTATION_GENAI_CAPTURE_MESSAGE_CONTENT`, but they parse **incompatible value types**:
> - **ADK Python** expects the semconv enum: `"NO_CONTENT"` (default), `"EVENT_ONLY"`, `"SPAN_ONLY"`, or `"SPAN_AND_EVENT"`. Beware: passing `"true"` or `"1"` in ADK Python coerces to legacy **`"EVENT_ONLY"`** (which **emits unredacted prompt/completion PII into Cloud Logging events**!), whereas `"false"` / `"0"` falls back to `"NO_CONTENT"`. Always set explicit `"NO_CONTENT"`.
> - **ADK Go (`--agent adk_go`)** parses the exact same variable as a **boolean**: `"1"` or `"true"` captures content, while *every other string* (including `"false"` and `"NO_CONTENT"`) elides content!

#### Tier 2: Audited GCS + BigQuery Completions Warehouse

Tier 2 operates **independently** of `OTEL_INSTRUMENTATION_GENAI_CAPTURE_MESSAGE_CONTENT`. Even when Tier 1 is locked to `"NO_CONTENT"`, setting the upload hook variables in `service.tf` exports full structured interactions to an IAM-locked GCS bucket and joins them in BigQuery:

- `LOGS_BUCKET_NAME="<project-id>-<project-name>-logs"` (bare bucket name, without `gs://`)
- `OTEL_INSTRUMENTATION_GENAI_COMPLETION_HOOK="upload"`
- `OTEL_INSTRUMENTATION_GENAI_UPLOAD_BASE_PATH="gs://<bucket>/completions"`
- `OTEL_INSTRUMENTATION_GENAI_UPLOAD_FORMAT="jsonl"`

When `agents-cli infra single-project --apply --project $PROJECT_ID` runs **before** `agents-cli deploy`, `telemetry.tf` provisions:

1. **Hyphen-Normalized BigQuery Dataset (`{project_name//-/_}_telemetry`):** BigQuery dataset IDs **cannot contain hyphens**. Terraform runs `replace("${var.project_name}_telemetry", "-", "_")`. Thus, our project **`support-ops-agent`** maps to dataset **`support_ops_agent_telemetry`**!
2. **Runtime-Specific Log Sink Table:** A Cloud Logging project sink routes `gen_ai.client.inference.operation.details` entries (carrying GCS file references `labels.gen_ai_input_messages_ref` and `labels.gen_ai_output_messages_ref`, token usage labels, and `gen_ai.agent.name`) into a day-partitioned BigQuery table whose name depends on the target runtime:
   - **Cloud Run & GKE:** `gen_ai_client_inference_operation_details`
   - **Agent Runtime:** `aiplatform_googleapis_com_reasoning_engine_stdout` *(because Reasoning Engine containers emit structured GenAI logs via stdout)*
3. **External Table & Deduplicated `completions_view`:** Using a BigQuery Cloud Resource Connection (`roles/storage.objectViewer` on the logs bucket), `telemetry.tf` creates the `completions` external table over `gs://<bucket>/completions/*` and builds **`completions_view`**, which joins log metadata (`trace`, `span_id`, `conversation_id`, `usage_input_tokens`, `usage_output_tokens`, `finish_reasons`) with the unpacked NDJSON message parts (`role`, `content`, `tool_name`, `tool_args`, `tool_response`) while deduplicating repeated multi-turn history!

```bash
# Verify Tier 2 telemetry in BigQuery (note the ${PROJECT_NAME//-/_} hyphen-to-underscore rule!)
PROJECT_ID="my-gcp-project"
PROJECT_NAME="support-ops-agent"

bq query --use_legacy_sql=false \
  "SELECT conversation_id, role, tool_name, usage_input_tokens, usage_output_tokens
   FROM \`${PROJECT_ID}.${PROJECT_NAME//-/_}_telemetry.completions_view\`
   WHERE timestamp >= TIMESTAMP_SUB(CURRENT_TIMESTAMP(), INTERVAL 7 DAY)
   LIMIT 10"
```

> **⚡ BigQuery Optimizer Note (`completions_view` vs. Partitioned Sink Table):** Because `completions_view` computes `ROW_NUMBER() OVER (PARTITION BY conversation_id ... ORDER BY timestamp ASC)` across GCS external NDJSON files, an outer `WHERE timestamp >= ...` predicate on `completions_view` **cannot prune partitions** or skip GCS scans. Use `completions_view` for targeted forensic payload audits, and run daily FinOps token rollups directly against the day-partitioned sink table (`gen_ai_client_inference_operation_details`) with `WHERE timestamp >= TIMESTAMP_SUB(...)`!

> **⚠️ Deployment Order Rule:** If you want Terraform-managed Tier 2 logging or BigQuery Analytics, always run `agents-cli infra single-project --apply --project $PROJECT_ID` **first**, and `agents-cli deploy` **second**. On Agent Runtime in particular, Terraform owns the Reasoning Engine resource, so running `terraform apply` after an imperative `agents-cli deploy` cannot reconcile cleanly without recreating the deployment.

---

### 3. Opt-In Conversational Analytics (`--bq-analytics`)

While Tier 2 Prompt-Response Logging archives raw OpenTelemetry GenAI request/response files for compliance auditing, product and data teams often want **real-time, structured ADK agent lifecycle analytics** ready for **Looker Studio** and SQL evaluation pipelines.

Scaffolding a Python ADK project with `--bq-analytics` (or wiring the plugin post-scaffold in `app/agent.py`) enables ADK's **`BigQueryAgentAnalyticsPlugin`**:

```bash
agents-cli create support-ops-agent --agent adk --bq-analytics
```

Under the hood, `BigQueryAgentAnalyticsPlugin` + `BigQueryLoggerConfig` adds four enterprise capabilities on top of Tier 2 logging:

- **High-Throughput Storage Write API + Auto-Schema Evolution:** Streams structured event rows directly into BigQuery via the asynchronous `BigQueryWriteAsyncClient` (Apache Arrow serialization) and automatically upgrades table schemas across ADK releases without manual migrations.
- **Multimodal GCS Offloading:** Large binary attachments (screenshots, audio streams, PDFs) are offloaded automatically to GCS via `BigQueryLoggerConfig(gcs_bucket_name=os.environ.get("BQ_ANALYTICS_GCS_BUCKET"), connection_id=os.environ.get("BQ_ANALYTICS_CONNECTION_ID"))` so BigQuery rows remain fast and compact.
- **Tool Provenance & HITL Classification:** Every tool execution is tagged with its architectural origin—**`LOCAL`**, **`MCP`**, **`SUB_AGENT`**, **`A2A`**, or **`TRANSFER_AGENT`**—alongside Human-in-the-Loop pause kinds (`hitl_confirmation`, `hitl_input`, `hitl_credential`) and OpenTelemetry `trace`/`span_id` correlation.
- **Pre-Built Analytical Views (`v_llm_response`):** Provides ready-to-query SQL surfaces for Looker Studio executive dashboards (latency percentiles, token burn by agent node, tool error rates) and feeds real production failure trajectories directly back into **Module 30.2's `EvaluationDataset` flywheel**.

```python
# Zero-RPC, offline-safe initialization pattern in app/agent.py
# (Terraform `telemetry.tf` provisions `support_ops_agent_telemetry` ahead of time,
#  so container startup performs zero blocking `create_dataset` network calls!)
import logging
import os

def build_telemetry_plugins() -> list:
    """Initializes BigQueryAgentAnalyticsPlugin only when GCP env & extras are present."""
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
```

> **💡 Why Lazy-Import Inside `if project_id:`?** `bigquery_agent_analytics_plugin` imports `google.cloud.bigquery_storage_v1` and `pyarrow` (`google-adk[bigquery-analytics]`). Importing them lazily inside `try ... except Exception:` guarantees that local `uv run pytest` and API-key-only prototype runs never crash with `ModuleNotFoundError` or missing ADC credentials!

---

### 4. The 4 Enterprise Cost Optimization Levers (FinOps for Agents)

Once `completions_view` and `BigQueryAgentAnalyticsPlugin` make token and compute consumption visible, you govern production spend across **four architectural levers**:

| Lever | Where Configured | Primary Cost Driver Addressed | Typical Production Impact |
| :--- | :--- | :--- | :--- |
| **1. Context Caching** | `App(context_cache_config=ContextCacheConfig(...))` | Repeated static SOPs, rubrics & tool schemas on every turn | Up to **75% reduction** on cached static input tokens |
| **2. History Compaction** | `App(events_compaction_config=EventsCompactionConfig(...))` | Quadratic $O(N^2)$ multi-turn conversation & tool JSON growth | Bounds multi-turn input cost from **$O(N^2)$ to $O(N)$** |
| **3. Output Guardrails & Model Tiering** | `Agent(model="gemini-3.8-flash", generate_content_config=...)` + `eval compare` | Runaway output tokens, thinking starvation, or oversized models | **5x–10x lower unit cost** with verified rubric parity |
| **4. Compute Scaling** | `agents-cli deploy --min-instances 0` vs. `service.tf` `scaling` | Idle container CPU/RAM charges during off-peak hours | **$0 idle compute** in dev/bursty workloads vs. zero cold start in prod |

#### Lever 1: Context Caching (`ContextCacheConfig`) & Prefix Hygiene

Enterprise agents frequently carry `4,000+` tokens of static SLA runbooks, compliance policies, and MCP tool schemas. Without caching, you pay full input-token pricing to re-tokenize that identical prefix on every LLM call.

```python
from google.adk.agents.context_cache_config import ContextCacheConfig
from google.adk.apps import App

context_cache = ContextCacheConfig(
    min_tokens=4096,     # Only create caches when static prefix >= 4,096 tokens
    ttl_seconds=1800,    # Keep cached prefix warm for 30 minutes
    cache_intervals=10,  # Refresh cache lifecycle across multi-invocation bursts
)
```

- **Golden Rule of Prefix Determinism (`static_instruction=` vs `instruction=`):** In ADK 2.0, `GeminiContextCacheManager` hashes `system_instruction` with SHA-256. Pass immutable SOPs, SLA matrices, and compliance rules via **`static_instruction=STATIC_SLA_SOP`** *(note: curriculum snippets abbreviate `STATIC_SLA_SOP` for readability, whereas production enterprise runbooks + MCP tool schemas routinely exceed the `4,096`-token caching floor)*, and keep dynamic session state templates (`instruction="Active session customer tier: {user:customer_tier?}"`) separate—never inject `datetime.now().isoformat()` or mutable state into `static_instruction`, or every state/timestamp change invalidates the cached prefix!

#### Lever 2: History Compaction (`EventsCompactionConfig`)

In an uncompacted `N`-turn troubleshooting session where each turn appends `T_turn` tokens of user messages and verbose JSON tool outputs, cumulative history tokens grow quadratically:

```text
Cumulative_History_Tokens_uncompacted = sum(t * T_turn for t in 1..N) = N * (N + 1) / 2 * T_turn = O(N^2)
```

Enabling `EventsCompactionConfig` on `App(...)` instructs ADK to periodically summarize completed invocations (`compaction_interval`) while overlapping consecutive summary windows by `overlap_size` invocations for narrative continuity *(or use `token_threshold=32000` paired with `event_retention_size=5` to retain raw tail events)*:

```python
from google.adk.apps.app import EventsCompactionConfig

# Sliding-window turn compaction (or use token_threshold=32000, event_retention_size=5)
compaction = EventsCompactionConfig(
    compaction_interval=10,  # Summarize completed invocations every 10 turns
    overlap_size=2,          # Overlap consecutive summary windows by 2 invocations
)

app = App(
    name="app",
    root_agent=root_agent,
    context_cache_config=context_cache,
    events_compaction_config=compaction,
)
```

#### Lever 3: Output & Thinking Token Guardrails + Eval-Driven Model Tiering

Set `generate_content_config=types.GenerateContentConfig(max_output_tokens=2048)` on `Agent(...)` so a looping or overly verbose turn cannot emit tens of thousands of output tokens (which cost significantly more per token than input tokens).

```python
from google.adk.agents import Agent
from google.genai import types

root_agent = Agent(
    name="support_ops_agent",
    model="gemini-3.8-flash",
    static_instruction=STATIC_SLA_SOP,
    instruction="Active session customer tier: {user:customer_tier?}",
    tools=[lookup_ticket, check_sla_policy, escalate_ticket],
    generate_content_config=types.GenerateContentConfig(
        max_output_tokens=2048,  # Leaves headroom for Gemini 3.8 thinking + final reply!
    ),
)
```

> **🧠 Gemini 3.8 Thinking Token Headroom Trap:** In reasoning-capable models like **`gemini-3.8-flash`**, internal **thinking tokens count against `max_output_tokens`**! If you set `max_output_tokens=256`, the model can consume all 256 tokens during internal reasoning and stop with `finish_reason = MAX_TOKENS` before emitting a single visible character to the user. Always budget headroom for both reasoning and output (e.g., `1024–2048` tokens for structured operational triage) and watch `finish_reasons` in `completions_view`.

Pair output guardrails with **Eval-Driven Model Tiering**: standardize high-throughput operational agents on **`gemini-3.8-flash`**, and validate every prompt or model change with `agents-cli eval compare` (Module 30.2) against your holdout `EvaluationDataset` so cost reductions never degrade `multi_turn_task_success` or `hallucination` scores.

#### Lever 4: Compute Right-Sizing (`--min-instances 0` vs. Warm `service.tf`)

LLM tokens are only half the bill; container compute is the other half. Inspect `deployment/terraform/single-project/service.tf`:

```hcl
# Production default in scaffolded service.tf (Cloud Run v2)
max_instance_request_concurrency = 8
session_affinity                 = true

scaling {
  min_instance_count = 1   # Eliminates cold starts for strict customer SLAs
  max_instance_count = 10  # Caps runaway horizontal autoscaling during traffic spikes
}
```

- **Dev, Staging & Bursty Internal Agents:** Deploy with `agents-cli deploy --min-instances 0` (the CLI default on Cloud Run, or set `min_instance_count = 0` in non-prod Terraform workspaces). Cloud Run scales down to **zero containers (\$0 compute)** when idle and handles up to `8` concurrent async ADK turns per warm container when traffic arrives.
- **Customer-Facing SLA Production:** Keep `min_instance_count >= 1` in `service.tf` so Python, FastAPI, and OpenTelemetry exporters are already warm before the first P1 ticket arrives.

:::warning[💳 Classroom Wallet Protection (`agents-cli deploy` vs. `agents-cli infra --apply`)]
* **Imperative `agents-cli deploy` (Cloud Run & Agent Runtime labs):** In `agents-cli v1.16+`, initial `deploy` defaults to **`min_instances = 0`, `1 vCPU / 4 GiB`** (**~\$0/month idle compute** after scale-down, noting `--no-cpu-throttling` bills active container windows and subsequent updates preserve existing `min_instances` unless `--min-instances 0` is explicitly passed).
* **Declarative `agents-cli infra ... --apply` (`service.tf` production IaC):** Provisions always-warm production capacity (`min_instance_count = 1`: **~\$33–\$68/month** on Cloud Run alone, **~\$84–\$119/month** with `service.tf`'s zonal `db-custom-1-3840` Cloud SQL instance, and **~\$305–\$411/month** per `4 vCPU / 8 GiB` Agent Runtime environment). During training workshops, keep `agents-cli infra` in its default **plan preview mode** (omit `--apply`) and run the end-of-lab teardown commands when your Part 7 exercises conclude!
:::

---

### Key Takeaways

- **Zero-Boilerplate Cloud Trace:** Scaffolded FastAPI entrypoints enable `get_fast_api_app(..., otel_to_cloud=True)` automatically on Cloud Run/GKE (and honor `GOOGLE_CLOUD_AGENT_ENGINE_ENABLE_TELEMETRY` on Agent Runtime)—never duplicate OTel exporters manually in `app/agent.py`.
- **Two-Tier Privacy Split:** `OTEL_INSTRUMENTATION_GENAI_CAPTURE_MESSAGE_CONTENT="NO_CONTENT"` + `ADK_CAPTURE_MESSAGE_CONTENT_IN_SPANS="false"` keep customer PII out of Cloud Trace spans, while `OTEL_INSTRUMENTATION_GENAI_COMPLETION_HOOK="upload"` independently archives full NDJSON completions to GCS and `{project_name//-/_}_telemetry.completions_view`.
- **Know Your Naming & Polyglot Rules:** BigQuery replaces hyphens with underscores (`support-ops-agent` → `support_ops_agent_telemetry`), sink table names vary by runtime (`gen_ai_client_inference_operation_details` vs. `aiplatform_googleapis_com_reasoning_engine_stdout`), and Python uses semconv enums (`NO_CONTENT`) whereas Go uses booleans (`true`/`false`).
- **Four FinOps Levers:** Combine `ContextCacheConfig(min_tokens=4096)` (with deterministic static prefixes), `EventsCompactionConfig`, thinking-aware `max_output_tokens`, and right-sized `min_instance_count` scaling to run enterprise agents at predictable unit economics.

---

### 🧠 Interactive Knowledge Check

<KnowledgeCheck
  id="m30_4-observability-and-cost"
  question="Your team scaffolds 'support-ops-agent' in ADK Python and deploys it with Terraform defaults (OTEL_INSTRUMENTATION_GENAI_CAPTURE_MESSAGE_CONTENT='NO_CONTENT', ADK_CAPTURE_MESSAGE_CONTENT_IN_SPANS='false', and OTEL_INSTRUMENTATION_GENAI_COMPLETION_HOOK='upload'). Where can an authorized auditor inspect full prompt and tool-response text?"
  options={[
    "In BigQuery view support_ops_agent_telemetry.completions_view (backed by the IAM-locked GCS completions bucket), while Cloud Trace spans carry zero message text",
    "Directly inside Cloud Trace Explorer span attributes, because setting COMPLETION_HOOK='upload' automatically overrides NO_CONTENT on all exported GenAI spans",
    "In BigQuery dataset support-ops-agent-telemetry.completions_view with hyphens preserved verbatim from the agents-cli project name inside the BigQuery dataset ID",
    "Nowhere in Google Cloud, because setting OTEL_INSTRUMENTATION_GENAI_CAPTURE_MESSAGE_CONTENT='NO_CONTENT' disables both Cloud Trace payloads and GCS JSONL uploads"
  ]}
  correctIndex={0}
  hint="Remember how the two telemetry tiers interact and how Terraform normalizes hyphens in BigQuery dataset IDs."
  explanation="The two telemetry tiers are completely independent: NO_CONTENT + ADK_CAPTURE_MESSAGE_CONTENT_IN_SPANS='false' strip message text from Cloud Trace spans for SRE safety, while COMPLETION_HOOK='upload' still writes full NDJSON completions to GCS and exposes them in BigQuery under the hyphen-normalized dataset support_ops_agent_telemetry.completions_view."
/>

<details>
<summary><b>1. Why does injecting <code>datetime.now()</code> at the top of an agent's <code>instruction</code> destroy <code>ContextCacheConfig</code> savings?</b></summary>

Prefix context caching matches identical token sequences starting from token 0 of the system prompt and tool declarations. Placing a per-second timestamp at the top of <code>instruction</code> mutates the very first tokens on every turn, causing 100% cache misses. Keep static SOPs and schemas at the top, and supply live timestamps via tools or end-of-turn user context.
</details>

<details>
<summary><b>2. What happens in ADK Python vs. ADK Go if an engineer sets <code>OTEL_INSTRUMENTATION_GENAI_CAPTURE_MESSAGE_CONTENT="true"</code>?</b></summary>

In <b>ADK Go</b>, <code>"true"</code> (or <code>"1"</code>) is parsed as a boolean and <b>enables</b> prompt/response capture in traces. In <b>ADK Python</b>, the variable expects an OpenTelemetry GenAI experimental semconv enum (<code>NO_CONTENT</code>, <code>EVENT_ONLY</code>, <code>SPAN_ONLY</code>, <code>SPAN_AND_EVENT</code>): passing <code>"true"</code> or <code>"1"</code> coerces to legacy <code>EVENT_ONLY</code> (emitting unredacted PII in Cloud Logging events!), whereas <code>"false"</code> or <code>"0"</code> falls back to <code>NO_CONTENT</code>. Always set explicit <code>NO_CONTENT</code> plus <code>ADK_TELEMETRY_IGNORE_RUN_CONFIG="1"</code>!
</details>

<details>
<summary><b>3. Why must <code>max_output_tokens</code> leave extra headroom on <code>gemini-3.8-flash</code>?</b></summary>

Reasoning models bill and count internal <b>thinking tokens</b> against the same <code>max_output_tokens</code> budget as the visible response. Setting an overly tight cap like <code>128</code> or <code>256</code> can exhaust the budget mid-thought, returning an empty or truncated answer with <code>finish_reason = MAX_TOKENS</code>.
</details>

---

### Closing Out Part 6: Ready for Cloud Runtimes & Enterprise (Part 7)

Congratulations—you have completed **Part 6: Enterprise AgentOps with Google Agents CLI (`v1.16+`)**! Across Modules `30.1` through `30.4`, you transformed `support-ops-agent` from a raw specification into a scaffolded, rubric-evaluated, GEPA-optimized, extension-governed, privacy-audited, and cost-controlled production package.

Next, in **Part 7: Cloud Runtimes & Enterprise (`Modules 31–36`)**, you will take this hardened `support-ops-agent` package and deploy it across Google Cloud's production execution surfaces—starting in **Module 31** with the **Cloud Runtime Decision Matrix & Workload Identity (`Agent Identity` vs. custom Service Accounts)**, followed by hands-on rollouts to **Cloud Run (`Module 32`)**, **GKE (`Module 33`)**, **Remote MCP Servers (`Module 34`)**, **Agent Runtime & Agent Gateway (`Module 35`)**, and **Gemini Enterprise & Agent Registry (`Module 36`)**!
