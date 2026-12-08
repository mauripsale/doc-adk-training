---
sidebar_position: 1
title: "Module 30.1: Spec-Driven AgentOps, Coding Skills & Scaffolding"
pagination_label: "Module 30.1: Spec-Driven AgentOps & Scaffolding — 📖 Theory & Overview"
---

# Module 30.1: Spec-Driven AgentOps, Coding Skills & Scaffolding

## Theory

![Spec-Driven AgentOps, Coding Skills & Scaffolding (Light)](img/hero-light.webp#gh-light-mode-only)
![Spec-Driven AgentOps, Coding Skills & Scaffolding (Dark)](img/hero-dark.webp#gh-dark-mode-only)
*Figure: Spec-driven Enterprise AgentOps blueprint with `google-agents-cli v1.16+` — from `.agents-cli-spec.md` and coding-agent skills to reference recipes, prototype scaffolding, and built-in A2A serving.*

### Welcome to Part 6: Enterprise AgentOps with Google Agents CLI

Across Parts 1–5, you mastered the **ADK 2.0 cognitive runtime**: designing `Agent` personas, stateful `ToolContext` functions, deterministic `@node` workflows, `BasePlugin` interceptors, MCP integrations, and real-time streaming with zero infrastructure clutter.

Shipping an agent to production, however, demands a second engineering discipline: **Enterprise AgentOps**. Production systems require an explicit architectural specification, reproducible `uv` dependency locks, built-in Agent-to-Agent (A2A) protocol endpoints, rubric-driven evaluation gates, GitOps CI/CD pipelines, OpenTelemetry tracing, and strict token cost controls.

Throughout **Part 6 (Modules 30.1–30.4)** and **Part 7 (Modules 31–36)**, you will engineer, evaluate, govern, and deploy a single canonical enterprise application — **`support-ops-agent`**, powered by **`gemini-3.8-flash`** — using the **Google Agents CLI (`google-agents-cli >= 1.16.0`)**.

#### Architectural Compass: When to Use Pure ADK vs. `google-agents-cli`

Senior AI architects never adopt a CLI generator blindly. Before scaffolding, decide whether your workload belongs on **lean pure ADK** (Parts 1–5) or **opinionated `google-agents-cli` AgentOps** (Parts 6–7):

| Architectural Context | Prefer Pure ADK (`get_fast_api_app()` + 1 `Dockerfile`) | Adopt `google-agents-cli` (`v1.16+`) |
| :--- | :--- | :--- |
| **Existing Enterprise Monorepo & Platform IaC** | **Yes:** Your central Platform team already owns bespoke Terraform modules, Helm/ArgoCD charts, and GitHub workflows that a generated `deployment/terraform/` tree would duplicate. | **No** (or use `--prototype` / `--output-dir /tmp` solely as a reference chassis to cherry-pick `a2a.py` or `eval` configs). |
| **Custom Session / Database Stores** | **Yes:** You persist sessions in Firestore (Module 13.5), Spanner, or Redis rather than the CLI's three opinionated `services.py` backends (`in_memory`, `cloud_sql`, `agent_platform_sessions`). | **Best when** standardizing on `VertexAiSessionService` (Agent Runtime) or managed Cloud SQL PostgreSQL with IAM auth. |
| **Multi-Team Standardization, A2A & Gemini Catalog** | Requires hand-wiring `attach_a2a_routes`, `AgentCard` builders, OTel privacy filters, and Gemini Enterprise registration payloads per repo. | **Yes:** Out-of-the-box `/a2a/app` discovery, `EvaluationDataset` + GEPA (`eval`), two-tier PII-safe BigQuery telemetry (`telemetry.tf`), and 1-command `publish gemini`. |
| **Single Internal Microservice or Quick PoC** | **Yes:** Minimal moving parts (`agent.py` + `uv run adk deploy cloud_run` or a 12-line `Dockerfile`). | **Overkill** unless the PoC is explicitly graduating toward multi-environment Staging/Prod GitOps. |
| **Cold-Start Footprint & Container Sizing** | **Lighter (`512 MiB–1 GiB`):** Minimal `get_fast_api_app()` startup and higher per-pod concurrency for lightweight stateless agents. | **Heavier (`1 vCPU / 4 GiB`, `concurrency=8` default):** Pre-wires A2A `AgentCard` builders and OTel exporters in FastAPI `lifespan`. |

---

### The `agents-cli v1.16+` Lifecycle (Phases 0–7)

Rather than bolting Dockerfiles, FastAPI servers, A2A routers, and Terraform onto a script at the eleventh hour, `agents-cli v1.16+` structures engineering around an **8-phase spec-driven, prototype-first lifecycle**:

```mermaid
flowchart LR
    P0["Phase 0: Spec<br/>.agents-cli-spec.md"] --> P1["Phase 1: Study Recipes<br/>Clone & read AGENTS.md"]
    P1 --> P2["Phase 2: Prototype Scaffold<br/>agents-cli create --prototype"]
    P2 --> P3["Phase 3: Build & Smoke Test<br/>install, lint, run -v, playground"]
    P3 --> P4["Phase 4: Quality Flywheel<br/>Mod 30.2: eval, synthesize, GEPA"]
    P4 -->|"Refine prompts & tools"| P3
    P4 -->|"Quality bar met"| P5["Phases 5-6: Deploy & Publish<br/>Mod 30.3 + Part 7 (Mod 31-36)"]
    P5 --> P7["Phase 7: Observe & Govern<br/>Mod 30.4: Trace, BQ & Cost"]
```

| Lifecycle Phase | Core Commands / Artifacts | Curriculum Coverage & Purpose |
| :--- | :--- | :--- |
| **Phase 0: Understand & Specify** | `.agents-cli-spec.md` | **Module 30.1:** Pin mission, tools, session state keys, safety non-goals, and measurable evaluation criteria *before* scaffolding. |
| **Phase 1: Study Reference Recipes** | Sparse-clone `google/adk-recipes` (`core/python/<recipe>/AGENTS.md`) | **Module 30.1:** Study curated reference implementations for RAG, sandboxes, memory, or HITL instead of using rigid generator flags. |
| **Phase 2: Prototype Scaffold** | `agents-cli create support-ops-agent --agent adk --prototype` | **Module 30.1:** Generate a clean ADK Python (`adk` / `adk_python`) + FastAPI + A2A + eval repository without premature Terraform or CI/CD noise (`create` and `scaffold create` are equivalent). |
| **Phase 3: Build & Smoke Test** | `agents-cli install` · `agents-cli lint`<br/>`agents-cli run "..." -v --start-server`<br/>`agents-cli playground` | **Module 30.1:** Implement `app/agent.py`, run fast multi-turn smoke tests against a warm local server, and inspect JSON event payloads. |
| **Phase 4: Evaluate & Optimize** | `agents-cli eval run` · `eval dataset synthesize`<br/>`eval analyze` · `eval optimize` (GEPA) · `eval compare` | **Module 30.2:** Validate behavior on `EvaluationDataset` cases, synthesize multi-turn user personas, and optimize instructions with GEPA. |
| **Extensions & GitOps CI/CD** | `agents-cli-extension.yaml`<br/>`agents-cli scaffold enhance .` · `infra cicd` | **Module 30.3:** Enforce org-wide CLI guardrails, explore polyglot templates (`--agent adk_go`), and wire GitHub Actions / Cloud Build + Terraform. |
| **Phases 5–6: Deploy & Publish** | `agents-cli deploy`<br/>`agents-cli publish gemini` | **Part 7 (Modules 31–36):** Roll out containers to Cloud Run, GKE Autopilot, or Agent Runtime with `Agent Identity`, and register with Gemini Enterprise. |
| **Phase 7: Observe & Control Cost** | `playground --otel-to-cloud` · `--bq-analytics`<br/>`ContextCacheConfig` · `EventsCompactionConfig` | **Module 30.4:** Inspect Cloud Trace span trees, query BigQuery Agent Analytics (`v_llm_response`), and govern token and compute spend. |

---

### Installing `agents-cli` & Syncing the 7 Coding-Agent Skills

Install `google-agents-cli` once as an isolated global CLI tool via `uv`, then run `agents-cli setup` to equip your AI coding assistant with up-to-date operational knowledge:

```bash
# 1. Install google-agents-cli (>= 1.16.0) globally via uv
uv tool install google-agents-cli

# 2. Preview which coding agents are detected on your machine
agents-cli setup --dry-run

# 3. Sync the 7 official AgentOps skills without triggering cloud login prompts
agents-cli setup --skip-auth
# Optional: scope skills strictly to the current repository (.gemini/skills/, .claude/skills/, .agents/skills/)
# agents-cli setup --workspace --skip-auth
```

`agents-cli setup` detects your active coding environments (Antigravity, Gemini CLI, Claude Code, Cursor, Codex, Windsurf) and installs **seven phase-specific `google-agents-cli-*` developer skills** into `.gemini/skills/`, `.claude/skills/`, or `.agents/skills/`:

| Installed Coding-Agent Skill | When Your Coding Assistant Loads It | What It Enforces |
| :--- | :--- | :--- |
| `google-agents-cli-workflow` | **Always active** (Phase 0 entrypoint) | 8-phase lifecycle discipline, code-preservation rules, model preservation, and systematic 5-step debugging. |
| `google-agents-cli-scaffold` | Phase 2 (`create`, `enhance`, `upgrade`) | Strict programmatic flags, naming constraints (`<= 26` chars), `--prototype` workflow, and built-in A2A rules. |
| `google-agents-cli-adk-code` | Phases 1 & 3 (Design & Build) | ADK 2.0 Python/Go API patterns, `ToolContext`, graph `Workflow` syntax, and the **Reference Recipes topic index**. |
| `google-agents-cli-eval` | Phase 4 (Quality Flywheel) | `EvaluationDataset` JSON shapes, rubric metrics, user simulation, GEPA prompt optimization, and `eval compare`. |
| `google-agents-cli-deploy` | Phase 5 (Cloud Rollout) | Runtime target selection (`agent_runtime`, `cloud_run`, `gke`), IAM/403 troubleshooting, and Secret Manager wiring. |
| `google-agents-cli-publish` | Phase 6 (Enterprise Catalog) | Registering deployed agents and MCP servers with Gemini Enterprise and Agent Registry (`ADK` vs `A2A` modes). |
| `google-agents-cli-observability` | Phase 7 (Production Telemetry) | Cloud Trace span hierarchy, two-tier prompt/response logging, and BigQuery Agent Analytics SQL views. |

> **Coding-Agent Dev Skills vs. Runtime ADK Skills:** Do not confuse the 7 `google-agents-cli-*` skills installed by `agents-cli setup` (which guide **your IDE coding agent** while you write and deploy code) with ADK's runtime `SkillToolset` (covered in Module 39.5, which equips **your deployed `root_agent`** to load `SKILL.md` domain instructions at runtime).

---

### Phase 0 & Phase 1: `.agents-cli-spec.md` and Clone-and-Study Recipes

#### Phase 0: Pinning Intent in `.agents-cli-spec.md`

Before running `agents-cli create` or writing a single tool, Phase 0 captures a concise contract in **`.agents-cli-spec.md`** at the project root. If a coding agent or teammate opens the repository later, `.agents-cli-spec.md` serves as the single source of truth for:

* **Overview & Mission:** What operational problem the agent solves (and explicit **Non-Goals**).
* **Tools & State Keys:** Exact function signatures, external APIs, and `Session.state` keys (such as `user:customer_tier`, `active_ticket_id`, and `escalated_tickets`).
* **Constraints & Safety Rules:** Guardrails the agent must never violate (for example, never fabricating ticket IDs or escalating unverified tickets).
* **Success Criteria:** Measurable behavioral outcomes that directly seed Phase 4 evaluation rubrics.
* **Reference Samples:** Relevant recipes to inspect in Phase 1 before writing custom infrastructure.

> **🔗 Going Deeper — Full Spec-Driven Development (`Module 39.6`):** `.agents-cli-spec.md` is a lightweight intake card designed specifically for scaffolding a single `agents-cli` service. When architecting multi-agent initiatives across independent capabilities (with acyclic `Capability Map` DAGs, three-tier `Always / Ask first / Never` boundaries, vertical `<= 5`-file task slicing, and turn-boundary human approval gates), jump ahead or look forward to **[Module 39.6: Spec-Driven Development & Gated Architect Agents](../module39_6-spec-driven-development/)**.

#### Phase 1: Why `agents-cli` Retired `--datastore` and `agentic_rag`

In earlier releases, scaffolding tools bundled monolithic RAG templates (`--agent agentic_rag`, `--datastore`, `agents-cli infra datastore`, `agents-cli data-ingestion`). In real enterprise teams, baking opinionated chunking pipelines and Terraform datastores into a rigid CLI flag made projects brittle and hard to customize.

**`agents-cli v1.16+` retires `--datastore`, `agentic_rag`, `data-ingestion`, and legacy `adk@` shortcuts in favor of the Clone-and-Study Reference Recipe model:**

1. **Scaffold a clean, minimal foundation:** Always start your own repository with `--agent adk --prototype` (`adk` is the built-in alias for `adk_python`) so you own a lean, upgradeable codebase.
2. **Clone and study curated reference recipes (`google/adk-recipes`):** When your spec requires retrieval over private documents, sandboxed execution, cross-session Memory Bank, OAuth user consent, runner-wide safety plugins, or production trace quality monitoring, sparse-clone the matching canonical recipe from **`google/adk-recipes`** (`core/python/rag-agent-search`, `rag-vector-search`, `long-horizon-harness`, `cross-session-memory`, `safety-plugins`, or `ambient-quality-agent`), read its **`AGENTS.md`** architectural tour first, and lift only the exact pattern (`app/`, `infra/terraform/`, or `Makefile` target) your spec requires:

```bash
# Phase 1 pattern: sparse-clone a curated recipe from google/adk-recipes, study AGENTS.md, and adapt cleanly
git clone --filter=blob:none --depth 1 --sparse \
  https://github.com/google/adk-recipes /tmp/adk-recipes
cd /tmp/adk-recipes
git sparse-checkout add core/python/rag-agent-search
cat core/python/rag-agent-search/AGENTS.md
```

---

### Phase 2: Prototype Scaffolding & Complete Project Anatomy

Once `.agents-cli-spec.md` is approved, scaffold `support-ops-agent` in **prototype mode**. Note that **`agents-cli create` and `agents-cli scaffold create` are exact aliases**, and `agents-cli` runs in **strict programmatic mode** by default (raising a `UsageError` if required flags are omitted rather than hanging in non-interactive shells):

```bash
# Equivalent to: agents-cli scaffold create support-ops-agent ...
agents-cli create support-ops-agent \
  --agent adk \
  --prototype \
  --agent-guidance-filename GEMINI.md
```

This generates a standardized, production-grade repository without premature cloud infrastructure files:

```text
support-ops-agent/
├── .agents-cli-spec.md           # Phase 0 architectural contract (mission, tools, state, metrics)
├── agents-cli-manifest.yaml      # Canonical project metadata read by info, enhance, deploy & upgrade
├── GEMINI.md                     # IDE coding-agent guidance & safe-edit boundaries
├── pyproject.toml                # uv project dependencies (google-adk, fastapi, uvicorn, a2a-sdk)
├── Dockerfile                    # Production container serving uvicorn app.fast_api_app:app
├── .env                          # Gemini platform (GCP project/location) or AI Studio API key
├── app/
│   ├── __init__.py
│   ├── agent.py                  # YOUR CODE: tools, root_agent (gemini-3.8-flash) & App(name="app")
│   ├── fast_api_app.py           # Unified FastAPI server (/run_sse + built-in /a2a/app lifespan)
│   └── app_utils/
│       ├── a2a.py                # Dynamic AgentCardBuilder & JSON-RPC attach_a2a_routes()
│       └── services.py           # Process-wide shared://session & shared://artifact registry
└── tests/
    ├── eval/
    │   ├── eval_config.yaml      # Metric suite configuration (Module 30.2)
    │   └── datasets/
    │       └── basic-dataset.json # EvaluationDataset cases (Module 30.2)
    ├── integration/              # Smoke tests verifying FastAPI & Runner wiring
    └── unit/                     # Deterministic pure-Python unit tests (never LLM wording checks!)
```

#### Inside the Generated Serving Harness (`fast_api_app.py`, `a2a.py`, `services.py`)

* **Built-in A2A Protocol Surface (`app/fast_api_app.py` & `app/app_utils/a2a.py`):** During FastAPI `lifespan` startup, `fast_api_app.py` instantiates a shared `Runner` and calls `await attach_a2a_routes(app, agent=root_agent, runner=runner, task_store=InMemoryTaskStore(), rpc_path="/a2a/app")`. Your agent automatically serves both ADK's native `/run_sse` endpoint and a standards-compliant A2A JSON-RPC endpoint plus discovery card at **`/a2a/app/.well-known/agent-card.json`** — with v0.3 Gemini registration compatibility out of the box. **Never hand-write custom A2A server boilerplate in an `agents-cli` project.**
* **Unified `shared://` Session & Artifact Registry (`app/app_utils/services.py`):** Registers `shared://session` and `shared://artifact` process-wide so sessions created via ADK SSE, the Web Playground, or A2A share one backing store (`InMemorySessionService` locally, upgrading cleanly to Cloud SQL or `VertexAiSessionService` in cloud deployments).

---

### The 4 Critical `agents-cli` Rules

Violating any of these four invariants is the top cause of scaffolding failures or runtime `"Session not found"` errors:

1. **Project name `<= 26` characters (`[a-z0-9-]` only):** Names must use only lowercase letters, digits, and hyphens (e.g., `support-ops-agent`, 17 characters). Cloud IAM service accounts and Terraform resource identifiers append suffixes that hit GCP's 30-character limit if the project name exceeds 26 characters.
2. **NEVER `mkdir` before `agents-cli create`:** Always run `create` (or `scaffold create`) from the **parent** workspace directory. If you pre-create an empty `support-ops-agent/` folder, `agents-cli` refuses to overwrite it or misinterprets the directory state.
3. **`App(root_agent=root_agent, name="app")` MUST match `agent_directory: "app"`:** ADK's FastAPI router and `agents-cli eval` resolve `/apps/{app_name}` from the package folder name (`app`). Setting `App(..., name="support_ops_agent")` while code lives in `app/agent.py` causes `"Session not found"` failures.
4. **`Agent(name="support_ops_agent")` MUST match `create_params.root_agent_name` in `agents-cli-manifest.yaml`:** `agents-cli` coerces `support-ops-agent` to the Python identifier `support_ops_agent` inside `create_params.root_agent_name` in `agents-cli-manifest.yaml`. Keep `Agent(name=...)` and `create_params.root_agent_name` identical so OpenTelemetry `gen_ai.agent.name` attributes, eval runners, and your A2A `AgentCard` stay aligned.

---

### Phase 3 Smoke Testing, `scaffold enhance`, and `scaffold upgrade`

#### Fast Local Iteration (`install`, `lint`, `run -v --start-server`, `playground`)

During Phase 3, keep feedback loops tight from the terminal:

```bash
# Sync uv virtual environment & run ruff / static checks
agents-cli install
agents-cli lint

# Start a persistent background server (default port 18080, recorded in .google-agents-cli/run_server.json),
# stream full JSON event payloads (-v), and keep session state alive across turns
agents-cli run "Investigate ticket TCK-1042 and check its SLA." -v --start-server --session-id demo-1
agents-cli run "Was TCK-1042 escalated in this session?" --session-id demo-1

# Read the active background server port, inspect the built-in A2A AgentCard, and stop the server cleanly
SERVER_PORT=$(python3 -c 'import json; print(json.load(open(".google-agents-cli/run_server.json"))["port"])')
curl -s "http://127.0.0.1:${SERVER_PORT}/a2a/app/.well-known/agent-card.json" | python3 -m json.tool
agents-cli run --stop-server

# Or launch the browser-based ADK Web Playground
agents-cli playground
```

#### Code-Preservation & The Real Mechanics of `scaffold enhance` and `scaffold upgrade`

When your prototype passes Phase 4 evaluations, you do **not** start a new repository. Instead:

* **Adding Cloud Infrastructure (`agents-cli scaffold enhance .`):** Running `agents-cli scaffold enhance . --deployment-target cloud_run --cicd-runner github_actions` layers Terraform (`deployment/terraform/`), CI/CD workflows, and load tests **in place** while strictly preserving `agent_code` (`app/agent.py`, `app/tools/**`), `config_files` (`.env`, `*.tfvars`), and `user_content` (`GEMINI.md`, `tests/eval/**`).
* **How `agents-cli scaffold upgrade` Really Works (Whole-File SHA-256 Comparison, Not Line-Level Git Merge):** Under the hood (`scaffold/utils/upgrade.py`), `agents-cli scaffold upgrade --dry-run` performs **structured key-level merging** only on dependency manifests (`pyproject.toml`, `agents-cli-manifest.yaml`), whereas all `scaffolding` files (`app/fast_api_app.py`, `Dockerfile`, `deployment/terraform/**`, `.github/workflows/**`) are compared via **whole-file SHA-256 hashes** (`old_template_hash` vs. `new_template_hash` vs. `current_hash`):
  * If `current_hash == old_template_hash` (you never edited the generated file), `upgrade` replaces it cleanly (`auto_update`).
  * If **both** you and the new CLI release modified `app/fast_api_app.py` or `service.tf`, `upgrade` marks the file as **`conflict`** (it does *not* merge individual lines, and `--force` overwrites your scaffolding edits!).
  * **Architectural takeaway:** Keep custom business logic, `BasePlugin` hooks, and release gates inside `app/agent.py`, `app/tools/`, and `agents-cli-extension.yaml`—avoid hand-editing `fast_api_app.py` unless you consciously accept owning its future upgrades.

---

<KnowledgeCheck
  id="m30_1-agents-cli-scaffolding"
  question="Your team is kicking off an enterprise ADK agent ('support-ops-agent') that needs RAG, built-in A2A routes, and clean future CLI upgrades. Following Google Agents CLI v1.16+ best practices, which setup is right?"
  options={[
    "Pre-create the folder with 'mkdir support-ops-agent', pass the retired '--datastore vertex_search --agent agentic_rag' flags, and edit 'fast_api_app.py' directly assuming line-by-line Git merges",
    "Pin '.agents-cli-spec.md', study 'core/python/rag-agent-search/AGENTS.md' in 'google/adk-recipes', scaffold '--agent adk --prototype' from parent dir, and keep 'App(..., name=\"app\")'",
    "Use a 45-character slug with underscores, set 'App(root_agent=root_agent, name=\"support_ops_agent\")' inside 'app/agent.py', and assert exact LLM wording inside 'tests/unit/'",
    "Skip '--prototype' so production Terraform applies before any tool exists, hardcode custom routes inside 'app/app_utils/a2a.py', and downgrade the agent model in 'app/agent.py'"
  ]}
  correctIndex={1}
  hint="Recall why 'agents-cli' retired '--datastore', where recipes live ('google/adk-recipes'), how whole-file SHA-256 upgrades work, and the 4 critical naming invariants."
  explanation={'In agents-cli v1.16+, you start with .agents-cli-spec.md (Phase 0), study curated recipes in google/adk-recipes like core/python/rag-agent-search via AGENTS.md instead of removed --datastore/agentic_rag flags (Phase 1), scaffold cleanly from the parent directory with agents-cli create support-ops-agent --agent adk --prototype (<= 26 chars, no pre-mkdir), rely on the built-in /a2a/app endpoints in fast_api_app.py (preserving clean SHA-256 template upgrades), and keep App(..., name="app") aligned with agent_directory: "app".'}
/>

### Key Takeaways

* **Spec-First Lifecycle (`Phase 0 → Phase 7`):** Pin mission, tools, state keys, non-goals, and measurable evaluation criteria in `.agents-cli-spec.md` before scaffolding or coding.
* **Clone-and-Study Recipes Replace Rigid Flags:** `agents-cli v1.16+` retires `--datastore`, `agentic_rag`, `data-ingestion`, and `adk@` shortcuts. Scaffold a clean `--agent adk --prototype` project and sparse-clone curated recipes from `google/adk-recipes` (`rag-agent-search`, `long-horizon-harness`, `ambient-quality-agent`) to study their `AGENTS.md` patterns.
* **7 Coding-Agent Skills (`agents-cli setup`):** Syncs `workflow`, `scaffold`, `adk-code`, `eval`, `deploy`, `publish`, and `observability` skills directly into your IDE coding assistant.
* **Built-In A2A & Background Local Server:** Every scaffolded ADK app automatically mounts `/a2a/app/.well-known/agent-card.json` and JSON-RPC task handling alongside `/run_sse` over a unified `shared://session` store (`run --start-server` binds from port `18080`, recorded in `.google-agents-cli/run_server.json`, and stops cleanly via `agents-cli run --stop-server`).
* **The 4 Non-Negotiable Rules & Non-Destructive Upgrades:** Enforce `<= 26` char `[a-z0-9-]` project names, never `mkdir` before `create`, keep `App(..., name="app")` matched to `agent_directory: "app"`, keep `Agent(name="support_ops_agent")` matched to `root_agent_name`, and evolve safely via `scaffold enhance` and `scaffold upgrade --dry-run`.
