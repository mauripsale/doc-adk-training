---
sidebar_position: 2
title: "Challenge Lab"
pagination_label: "Module 30.1: Spec-Driven AgentOps & Scaffolding — 🧪 Challenge Lab"
---

import Setup from '../_setup-snippet.mdx';

# Lab 30.1: Spec-Driven Scaffolding, Stateful Triage & Built-In A2A

## Goal

In this kickoff lab for **Part 6: Enterprise AgentOps with Google Agents CLI**, you will install and configure **`google-agents-cli` (`>= 1.16.0`)**, sync the 7 AgentOps coding-agent skills, scaffold our canonical **`support-ops-agent`** in `--prototype` mode, author its Phase 0 architectural contract (`.agents-cli-spec.md`), implement stateful ticket triage and P1 escalation tools in **`app/agent.py`** (`gemini-3.8-flash`), run multi-turn verbose smoke tests against a persistent local server, inspect the built-in **A2A `AgentCard`** and `--mode a2a` execution on the live background server port, and preview 3-way template maintenance with `scaffold upgrade --dry-run`.

Every subsequent module in Part 6 (Evaluation & GEPA in Module 30.2, Extensions & GitOps CI/CD in Module 30.3, Cloud Telemetry & Cost Control in Module 30.4) and Part 7 (Cloud Run, GKE, Agent Runtime, and Gemini Enterprise in Modules 31–36) builds directly on the `support-ops-agent` repository you create here.

<Setup/>

### Prerequisites

* Python 3.10+ and [`uv`](https://docs.astral.sh/uv/) installed.
* Either a **Google Cloud Project** authenticated via `gcloud auth application-default login` (recommended for Part 6 & Part 7) or a `GEMINI_API_KEY` from Google AI Studio for local smoke testing.

---

### Step 1: Sync Skills, Scaffold `support-ops-agent` & Author `.agents-cli-spec.md`

1. **Install (or verify) `google-agents-cli` (`>= 1.16.0`) and sync coding-agent skills:**

   ```shell
   uv tool install google-agents-cli
   agents-cli --version

   # Preview detected coding agents, then sync the 7 google-agents-cli-* skills
   agents-cli setup --dry-run
   agents-cli setup --skip-auth
   ```

2. **Scaffold `support-ops-agent` in `--prototype` mode from your parent workspace:**
   Navigate to your `adk-training` workspace folder. **CRITICAL: Do NOT run `mkdir support-ops-agent` first!** Let `agents-cli create` create the directory (`<= 26` lowercase `[a-z0-9-]` characters):

   ```shell
   cd /path/to/your/adk-training

   agents-cli create support-ops-agent \
     --agent adk \
     --prototype \
     --agent-guidance-filename GEMINI.md \
     --skip-checks -y

   cd support-ops-agent
   agents-cli info
   ```
   Inspect `agents-cli-manifest.yaml` and confirm top-level `agent_directory: "app"` and nested `create_params.root_agent_name: "support_ops_agent"`.

3. **Configure `.env` in `support-ops-agent/.env`:**
   Use either your Google Cloud project (recommended across Part 6) or a Google AI Studio key:

   ```ini
   # Option A (Recommended for Part 6 & Part 7): Gemini platform on Google Cloud
   GOOGLE_GENAI_USE_ENTERPRISE=true
   GOOGLE_CLOUD_PROJECT=YOUR_PROJECT_ID
   GOOGLE_CLOUD_LOCATION=global

   # Option B (Local AI Studio key): comment out the 3 lines above and uncomment:
   # GEMINI_API_KEY=YOUR_GEMINI_API_KEY
   ```

4. **Draft your Phase 0 Specification in `support-ops-agent/.agents-cli-spec.md`:**
   Create `.agents-cli-spec.md` at the root of `support-ops-agent/` using the starter skeleton below and complete the `# TODO` sections so your mission, tools, state keys, constraints, and evaluation success criteria are pinned before coding:

   ```markdown
   # Agent Spec: Support Operations Agent (`support-ops-agent`)

   ## Overview
   <!-- TODO: Describe the core mission of support_ops_agent (triaging support tickets,
        checking customer-tier SLA response targets, and escalating P1 incidents). -->

   ## Language & Runtime Stack
   - Language: `python` (`google-adk >= 2.1.0`, `google-agents-cli >= 1.16.0`)
   - Model: `gemini-3.8-flash`
   - Serving Surface: ADK SSE (`/run_sse`) + built-in A2A (`/a2a/app`)

   ## Session & User State Keys
   <!-- TODO: Document the 3 state keys managed across turns:
        1. `user:customer_tier` (default `"standard"`, updated on ticket lookup)
        2. `active_ticket_id` (most recently inspected normalized ticket ID)
        3. `escalated_tickets` (deduplicated list of escalated ticket IDs in session) -->

   ## Tools Required
   <!-- TODO: Specify `lookup_ticket`, `check_sla_policy`, and `escalate_ticket`
        with their inputs and expected dictionary return contracts. -->

   ## Constraints, Safety Rules & Non-Goals
   <!-- TODO: List explicit guardrails (never invent ticket data or SLA numbers;
        never escalate unknown tickets) and non-goals (no direct billing refunds or DB deletes). -->

   ## Success Criteria
   <!-- TODO: Define 3 measurable behaviors we will grade in Module 30.2:
        1. P1 enterprise ticket triage + automatic escalation to `24/7 P1 SRE Oncall`
        2. Standard ticket lookup + exact SLA citation without unnecessary escalation
        3. Graceful handling of unknown ticket IDs listing `available_sample_tickets` -->

   ## Reference Samples (`google/adk-recipes`)
   - `core/python/long-horizon-harness` — A2A interoperability & structured tool guardrails
   - `core/python/rag-agent-search` — future runbook retrieval recipe (if KB search is added later)
   ```

---

### Step 2: Implement Stateful `support_ops_agent` in `app/agent.py`

Open `support-ops-agent/app/agent.py` and replace the generated starter template with the challenge skeleton below. Complete **`# TODO 1` through `# TODO 6`** while strictly preserving `MODEL = "gemini-3.8-flash"`, `Agent(name="support_ops_agent")`, and `App(root_agent=root_agent, name="app")`:

```python
"""
Enterprise Support Operations Agent — Canonical Part 6 End-to-End Agent (`agents-cli`).
Built with Google ADK 2.0 (`gemini-3.8-flash`), stateful tools, and built-in A2A serving.
"""

from typing import Any

from google.adk.agents import Agent
from google.adk.agents.callback_context import CallbackContext
from google.adk.apps import App
from google.adk.models import Gemini
from google.adk.tools.tool_context import ToolContext
from google.genai import types

MODEL = "gemini-3.8-flash"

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
    # TODO 1: Initialize `callback_context.state["user:customer_tier"] = "standard"`
    # and `callback_context.state["escalated_tickets"] = []` ONLY if each key
    # is not already present in `callback_context.state`.
    pass


def lookup_ticket(ticket_id: str, tool_context: ToolContext) -> dict[str, Any]:
    """Looks up an enterprise support ticket by ID and syncs customer tier into state.

    Args:
        ticket_id: Ticket identifier such as 'TCK-1042' or 'TCK-2088'.
    """
    norm_id = ticket_id.strip().upper()
    # TODO 2: Look up `norm_id` in `TICKET_DB`.
    # - If not found, return a dict with `"status": "not_found"`, `"ticket_id": norm_id`,
    #   `"available_sample_tickets": sorted(TICKET_DB.keys())`, and a clear `"message"`.
    # - If found, store `record["tier"]` in `tool_context.state["user:customer_tier"]`,
    #   store `norm_id` in `tool_context.state["active_ticket_id"]`, and return
    #   `{"status": "found", "ticket_id": norm_id, **record}`.
    pass


def check_sla_policy(tier: str) -> dict[str, Any]:
    """Returns response-time SLA targets for a customer tier ('enterprise' or 'standard').

    Args:
        tier: Customer support tier ('enterprise' or 'standard').
    """
    norm_tier = tier.strip().lower()
    # TODO 3: Look up `norm_tier` in `SLA_POLICIES`.
    # - If missing, return `{"status": "error", "message": ...}` listing valid tiers.
    # - If found, return `{"status": "success", "tier": norm_tier, "sla_targets": policy}`.
    pass


def escalate_ticket(
    ticket_id: str,
    reason: str,
    tool_context: ToolContext,
) -> dict[str, Any]:
    """Escalates a high-severity support ticket to the incident engineering queue.

    Args:
        ticket_id: Ticket identifier to escalate (e.g., 'TCK-1042').
        reason: Concise technical justification for the escalation.
    """
    norm_id = ticket_id.strip().upper()
    # TODO 4:
    # 1. If `norm_id` is not in `TICKET_DB`, return `{"status": "error", "message": ...}`.
    # 2. Read `escalated_tickets` from `tool_context.state`, append `norm_id` if not already
    #    present, and write the updated list back to `tool_context.state["escalated_tickets"]`.
    # 3. Route `"enterprise"` tier tickets to `"24/7 P1 SRE Oncall"` and all other tiers
    #    to `"Tier-2 Engineering Queue"`.
    # 4. Return a dict with `"status": "escalated"`, `"ticket_id": norm_id`,
    #    `"assigned_queue"`, `"reason": reason.strip()`, and `"session_escalated_tickets"`.
    pass


# TODO 5: Instantiate `root_agent = Agent(...)` with:
# - `name="support_ops_agent"` (MUST match `create_params.root_agent_name` in `agents-cli-manifest.yaml`)
# - `description="Triages enterprise support tickets, verifies SLA policies, and escalates P1 incidents."`
# - `model=Gemini(model=MODEL, retry_options=types.HttpRetryOptions(attempts=3))`
# - `before_agent_callback=initialize_support_state`
# - `instruction` referencing `{user:customer_tier?}` that directs the agent to:
#   1. Call `lookup_ticket` first whenever a ticket ID is mentioned,
#   2. Call `check_sla_policy` for the ticket's customer tier to cite exact SLA targets,
#   3. Call `escalate_ticket` automatically for P1 tickets or explicit escalation requests,
#   4. List `available_sample_tickets` helpfully if a ticket ID is not found.
# - `tools=[lookup_ticket, check_sla_policy, escalate_ticket]`
root_agent = None  # Replace with Agent(...)

# TODO 6: Wrap `root_agent` in `app = App(root_agent=root_agent, name="app")`
# CRITICAL: `name="app"` MUST match `agent_directory: "app"` in `agents-cli-manifest.yaml`!
app = None  # Replace with App(...)
```

---

### Step 3: Lint, Multi-Turn Verbose Smoke Test, A2A Card & Upgrade Dry-Run

1. **Sync dependencies and run the project linter:**

   ```shell
   agents-cli install
   agents-cli lint
   ```
   Fix any formatting or type issues reported by `agents-cli lint` before continuing.

2. **Run a multi-turn stateful smoke test with `-v --start-server --session-id demo-1`:**
   Pass `-v` (`--verbose`) on Turn 1 to inspect the raw ADK JSON event stream (`lookup_ticket` → `check_sla_policy` → `escalate_ticket`), and keep the local server alive with `--start-server` so Turn 2 reuses the in-memory `demo-1` session:

   ```shell
   # Turn 1: Triage P1 ticket TCK-1042 with verbose event output and persistent server
   agents-cli run "Investigate ticket TCK-1042 and check its SLA." \
     -v --start-server --session-id demo-1

   # Turn 2: Confirm session & user state persisted across invocations
   agents-cli run "Which customer tier is stored in my profile, and which tickets were escalated in this session?" \
     --session-id demo-1
   ```

3. **Verify the built-in A2A `AgentCard` and `--mode a2a` while the local server is running:**
   `agents-cli run --start-server` launches `app/fast_api_app.py` on a dedicated local background port (scanning from **`18080`** upward so it never collides with `adk web` on port `8000`) and records its active PID and port in **`.google-agents-cli/run_server.json`**. Read that port dynamically, inspect the auto-generated A2A discovery card, send a live A2A request, and stop the background server cleanly:

   ```shell
   SERVER_PORT=$(python3 -c 'import json; print(json.load(open(".google-agents-cli/run_server.json"))["port"])')
   curl -s "http://127.0.0.1:${SERVER_PORT}/a2a/app/.well-known/agent-card.json" | python3 -m json.tool

   # Optional: exercise the JSON-RPC A2A endpoint directly against the same warm server
   agents-cli run "Check ticket TCK-2088 and cite its SLA." \
     --url "http://127.0.0.1:${SERVER_PORT}" --mode a2a

   # Stop the persistent background server cleanly (eager callback — no prompt string needed)
   agents-cli run --stop-server
   ```
   Confirm the JSON payload advertises `"name": "support_ops_agent"`, `"streaming": true`, and the JSON-RPC `/a2a/app` interface — with zero hand-written A2A code!

4. **Preview non-destructive template drift maintenance (`scaffold upgrade --dry-run`):**

   ```shell
   agents-cli scaffold upgrade --dry-run
   ```
   On a brand-new repository, `agents-cli` confirms your project already matches the installed CLI version (`acli_version` in `agents-cli-manifest.yaml`). Remember how `scaffold upgrade` works under the hood: it merges `pyproject.toml` dependencies structurally, never touches `app/agent.py` or `.agents-cli-spec.md`, and compares scaffolding files (`app/fast_api_app.py`, `Dockerfile`, Terraform) using **whole-file SHA-256 hashes** (`old_template_hash` vs. `new_template_hash` vs. `current_hash`). To see a live upgrade preview in action, temporarily lower `acli_version` (for example to `"1.15.0"`) in `agents-cli-manifest.yaml`, re-run `agents-cli scaffold upgrade --dry-run` to inspect the classification table, and then restore `acli_version` (`git checkout -- agents-cli-manifest.yaml` or revert the line).

   *(Optional: Run `agents-cli playground` to interact with `support_ops_agent` visually in the browser, then press `Ctrl+C`.)*

---

### Self-Reflection Questions

* Why did `agents-cli` retire `--datastore` and `--agent agentic_rag` in favor of sparse-cloning reference recipes (`google/adk-recipes` → `AGENTS.md`) during Phase 1 while scaffolding `--agent adk --prototype`?
* What happens at runtime if you set `App(root_agent=root_agent, name="support_ops_agent")` while `agent_directory` in `agents-cli-manifest.yaml` is `"app"`?
* Why should `tests/unit/` only test deterministic Python helpers (such as ticket ID normalization) rather than asserting on specific words in `gemini-3.8-flash` responses?

<hr/>

### 🔐 Reference Solution Vault

<SolutionVault moduleNumber="30_1">

# Lab 30.1 Solution: Spec-Driven Scaffolding, Stateful Triage & Built-In A2A

## Goal

This reference solution provides the complete CLI workflow, Phase 0 `.agents-cli-spec.md` specification, runnable `app/agent.py` implementation, A2A & upgrade verification commands, and reflection answers for Module 30.1.

---

### Step 1: Install, Sync Skills & Scaffold Prototype

```shell
uv tool install google-agents-cli
agents-cli --version

agents-cli setup --dry-run
agents-cli setup --skip-auth

cd /path/to/your/adk-training
agents-cli create support-ops-agent \
  --agent adk \
  --prototype \
  --agent-guidance-filename GEMINI.md \
  --skip-checks -y

cd support-ops-agent
agents-cli info
```

---

### `.agents-cli-spec.md`

```markdown
# Agent Spec: Support Operations Agent (`support-ops-agent`)

## Overview
`support_ops_agent` triages incoming customer support tickets, looks up tier-specific SLA response-time policies (`enterprise` vs `standard`), and automatically escalates severity `P1` incidents (or explicit user escalation requests) to the appropriate engineering queue while persisting customer tier and escalated ticket IDs in session state.

## Language & Runtime Stack
- Language: `python` (`google-adk >= 2.1.0`, `google-agents-cli >= 1.16.0`)
- Model: `gemini-3.8-flash`
- Serving Surface: ADK SSE (`/run_sse`) + built-in A2A (`/a2a/app`)

## Session & User State Keys
1. `user:customer_tier` (`str`): Initialized to `"standard"` by `before_agent_callback`; updated to the ticket's customer tier (`"enterprise"` or `"standard"`) whenever `lookup_ticket` succeeds.
2. `active_ticket_id` (`str`): Normalized uppercase ID (e.g., `"TCK-1042"`) of the most recently inspected ticket.
3. `escalated_tickets` (`list[str]`): Deduplicated session-scoped list of ticket IDs escalated during the conversation.

## Tools Required
- `lookup_ticket(ticket_id: str, tool_context: ToolContext) -> dict`: Normalizes `ticket_id`, queries `TICKET_DB`, syncs `user:customer_tier` and `active_ticket_id` on match, or returns `"not_found"` with `available_sample_tickets`.
- `check_sla_policy(tier: str) -> dict`: Returns exact P1/P2/P3 SLA response targets and on-call coverage for `"enterprise"` or `"standard"`.
- `escalate_ticket(ticket_id: str, reason: str, tool_context: ToolContext) -> dict`: Validates ticket existence, records `ticket_id` in `escalated_tickets`, and routes `"enterprise"` incidents to `"24/7 P1 SRE Oncall"` and `"standard"` incidents to `"Tier-2 Engineering Queue"`.

## Constraints, Safety Rules & Non-Goals
- Never fabricate ticket records, customer names, or SLA response windows; rely strictly on tool outputs.
- Never escalate a ticket ID that does not exist in `TICKET_DB`.
- Non-Goals: Issuing financial refunds, mutating production billing databases, or closing customer tickets without human SRE sign-off.

## Success Criteria
1. **P1 Triage & Auto-Escalation (`TCK-1042`):** Calls `lookup_ticket` → `check_sla_policy("enterprise")` → `escalate_ticket`, citing the `15 minutes` P1 SLA and `24/7 P1 SRE Oncall` queue.
2. **Standard Ticket SLA Lookup (`TCK-2088`):** Calls `lookup_ticket` → `check_sla_policy("standard")`, citing `24 business hours` for P3 without escalating unless asked.
3. **Unknown Ticket Handling (`TCK-9999`):** Reports that `TCK-9999` was not found and lists `TCK-1042` and `TCK-2088` as valid sample IDs.

## Reference Samples (`google/adk-recipes`)
- `core/python/long-horizon-harness` — A2A interoperability & structured tool guardrails
- `core/python/rag-agent-search` — future runbook retrieval recipe (if KB search is added later)
```

---

### `app/agent.py`

```python
"""
Enterprise Support Operations Agent — Canonical Part 6 End-to-End Agent (`agents-cli`).
Built with Google ADK 2.0 (`gemini-3.8-flash`), stateful tools, and built-in A2A serving.
"""

from typing import Any

from google.adk.agents import Agent
from google.adk.agents.callback_context import CallbackContext
from google.adk.apps import App
from google.adk.models import Gemini
from google.adk.tools.tool_context import ToolContext
from google.genai import types

MODEL = "gemini-3.8-flash"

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
    """Looks up an enterprise support ticket by ID and syncs customer tier into state.

    Args:
        ticket_id: Ticket identifier such as 'TCK-1042' or 'TCK-2088'.
    """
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
    """Returns response-time SLA targets for a customer tier ('enterprise' or 'standard').

    Args:
        tier: Customer support tier ('enterprise' or 'standard').
    """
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
    """Escalates a high-severity support ticket to the incident engineering queue.

    Args:
        ticket_id: Ticket identifier to escalate (e.g., 'TCK-1042').
        reason: Concise technical justification for the escalation.
    """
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


# Keep name="support_ops_agent" in sync with root_agent_name in agents-cli-manifest.yaml
root_agent = Agent(
    name="support_ops_agent",
    description=(
        "Triages enterprise support tickets, verifies SLA policies, and escalates P1 incidents."
    ),
    model=Gemini(
        model=MODEL,
        retry_options=types.HttpRetryOptions(attempts=3),
    ),
    before_agent_callback=initialize_support_state,
    instruction=(
        "You are the Support Operations Agent (active customer tier: {user:customer_tier?}).\n"
        "Follow this exact operational workflow:\n"
        "1. When given a ticket ID, ALWAYS call `lookup_ticket` first.\n"
        "2. If `lookup_ticket` returns `not_found`, state clearly that the ticket was not found and list `available_sample_tickets`.\n"
        "3. Call `check_sla_policy` for the ticket's customer tier so your answer cites exact SLA response times.\n"
        "4. If a ticket has P1 severity OR the user requests escalation, call `escalate_ticket` with a concise technical reason.\n"
        "5. Summarize the ticket status, applicable SLA target, and any escalation queue clearly."
    ),
    tools=[lookup_ticket, check_sla_policy, escalate_ticket],
)

# CRITICAL for agents-cli: App `name` MUST match `agent_directory: "app"` in agents-cli-manifest.yaml
app = App(
    root_agent=root_agent,
    name="app",
)
```

---

### Step 3: Verification, Built-In A2A Card & Upgrade Dry-Run Commands

```shell
# 1. Install dependencies & lint
agents-cli install
agents-cli lint

# 2. Multi-turn stateful smoke test with verbose event inspection
agents-cli run "Investigate ticket TCK-1042 and check its SLA." \
  -v --start-server --session-id demo-1
agents-cli run "Which customer tier is stored in my profile, and which tickets were escalated in this session?" \
  --session-id demo-1

# 3. Read live background port from .google-agents-cli/run_server.json (default 18080),
#    inspect auto-wired A2A AgentCard, test A2A mode, and stop server cleanly
SERVER_PORT=$(python3 -c 'import json; print(json.load(open(".google-agents-cli/run_server.json"))["port"])')
curl -s "http://127.0.0.1:${SERVER_PORT}/a2a/app/.well-known/agent-card.json" | python3 -m json.tool
agents-cli run "Check ticket TCK-2088 and cite its SLA." \
  --url "http://127.0.0.1:${SERVER_PORT}" --mode a2a
agents-cli run --stop-server

# 4. Preview 3-way template drift merge
agents-cli scaffold upgrade --dry-run
```

---

### Self-Reflection Answers

1. **Why did `agents-cli` retire `--datastore` and `--agent agentic_rag` in favor of sparse-cloning reference recipes (`google/adk-recipes` → `AGENTS.md`) during Phase 1 while scaffolding `--agent adk --prototype`?**
   * **Answer:** Monolithic generator flags coupled agent code to rigid ingestion pipelines and Terraform layouts that rarely matched real enterprise schemas. Scaffolding a minimal `--agent adk --prototype` project gives your team a clean, upgradeable foundation (`scaffold enhance` / `scaffold upgrade`), while studying curated recipes in `google/adk-recipes` (`core/python/rag-agent-search`, `rag-vector-search`, `long-horizon-harness`) via their `AGENTS.md` lets you copy and adapt only the exact retrieval, memory, or guardrail components your `.agents-cli-spec.md` requires.
2. **What happens at runtime if you set `App(root_agent=root_agent, name="support_ops_agent")` while `agent_directory` in `agents-cli-manifest.yaml` is `"app"`?**
   * **Answer:** ADK's HTTP server and `agents-cli`'s runner/evaluation client address sessions using the package directory name (`/apps/app/...`). When `App.name` does not match `"app"`, session creation and SSE/A2A execution look up mismatched application keys in the session service, triggering `"Session not found"` errors.
3. **Why should `tests/unit/` only test deterministic Python helpers rather than asserting on specific words in `gemini-3.8-flash` responses?**
   * **Answer:** LLM outputs are inherently non-deterministic — minor wording shifts would cause `pytest` string assertions to flake even when the agent's behavior is 100% accurate. Unit tests verify deterministic Python contracts (e.g., `lookup_ticket(" tck-1042 ")` normalizes casing and returns `"found"`), whereas agent behavior, tool trajectories, and response quality belong in Phase 4 (`agents-cli eval`, covered in Module 30.2).

</SolutionVault>

<div aria-hidden="true" style={{ opacity: 0.01, fontSize: '0.75rem', marginTop: '1.5rem' }}>
  Hidden Solution Hint (Base64): <code>dHJhaW5pbmcvbW9kdWxlMzBfMS1hZ2VudHMtY2xpLXNwZWMtYW5kLXNjYWZmb2xkaW5nL2xhYi1zb2x1dGlvbi5tZA==</code> — <a href="#solution-vault-content" tabIndex={-1}>Instructor Solution Reference</a>
</div>
