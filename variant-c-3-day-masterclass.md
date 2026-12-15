---
title: "⏱️ Course Guide: 3-Day Enterprise Masterclass"
pagination_label: "⏱️ Course Guide: 3-Day Masterclass"
---

# Variant C: 3-Day Enterprise Masterclass & Architecture Track

**Total Estimated Instruction & Lab Time:** 1,050 active instructional minutes (17.5 hours across 3 days) + 180 minutes Architecture Clinics & Capstone Demo Buffers + 300 minutes Lunch & Breaks (`09:00–17:30` daily, 25.5 wall-clock hours total)

> **🧭 Choosing the Right Classroom Track?**
> * **[Variant A: 1-Day Fast-Track Workshop](./variant-a-1-day-workshop.md):** Executive & rapid hands-on crash course (`360 min` active).
> * **[Variant B: 2-Day Practitioner ILT](./variant-b-2-day-ilt.md):** Core Practitioner Track covering Single-Agent foundations, `@node` Graphs, `BasePlugin` Safety, GenAI Eval/GEPA & Cloud Run / Agent Runtime (`780 min` active).
> * **3-Day Enterprise Masterclass (this guide):** Senior Architecture & Platform Track adding HITL `require_confirmation`, `ArtifactService`, Dict Routing & Cyclic Graphs, Distributed A2A (`to_a2a` / `RemoteA2aAgent`), Custom MCP Providers (`FastMCP` / `lowlevel.Server`), `SkillToolset`, BigQuery `v_llm_response` FinOps, Gemini Enterprise Governance & the **Aegis SecOps Capstone** (`1,050 min` active).
> * **[8-Day Comprehensive Academy](./timetable-ilt.md)** | **[Self-Paced Study Plan](./timetable-self-service.md):** Complete 50-module curriculum (`2,515 min` ILT / `2,035 min` self-paced).

This 3-day intensive masterclass is purpose-built for **Senior Engineers, Cloud Architects, Platform Engineering Teams, and Tech Leads** architecting mission-critical, multi-team agent platforms on **Google ADK 2.0**, **Google Agents CLI (`agents-cli`)**, and **Google Cloud**. Across three full `09:00–17:30` days powered by **`gemini-3.8-flash`**, participants move from stateful single-agent design and Human-in-the-Loop gates to distributed Agent-to-Agent (A2A) graph topologies, custom MCP servers, defense-in-depth `BasePlugin` shields, Spec-Driven `SkillToolset` governance, BigQuery AgentOps telemetry, keyless cloud runtimes, and the full **Module 50 Aegis Incident Response Capstone**.

---

## 🎯 Target Audience & Prerequisites
* **Target Audience:** Senior Software Engineers, Cloud & AI Architects, Platform / DevEx Engineers, SREs, and Technical Leads owning production AI architecture and multi-agent governance.
* **Prerequisites:** Strong Python 3.10+ (`asyncio`, Pydantic v2, FastAPI basics), familiarity with Docker/containers, REST/JSON-RPC concepts, and Google Cloud IAM fundamentals.
* **Standard Model:** `gemini-3.8-flash` (plus `gemini-3.8-live` if swapping in the Live Voice UI module).

---

## 📅 Day 1: Single-Agent Architecture, Stateful Tools, HITL & Memory (`09:00 – 17:30`)

**Focus:** Mastering the ADK 2.0 `Agent` runtime, structured contracts, programmatic `InMemoryRunner` integration, stateful `ToolContext` mutations, `require_confirmation=True` HITL gates, scoped session memory, and binary `ArtifactService` pipelines.

| Time Slot | Module | Duration | Type | Sub-Durations, Mode & Key Architectural Outcomes |
| :---: | :--- | :---: | :---: | :--- |
| **09:00 - 09:35** | [Module 01: Introduction to AI Agents & Google ADK](./training/module01-intro-to-ai-agents/) | 35 min | Theory | Cognitive loops vs. deterministic workflows, ADK 2.0 primitives, and event-driven execution. |
| **09:35 - 10:10** | [Module 02: Setting Up Your Environment (ADK 2.0)](./training/module02-environment-setup/) | 35 min | Lab | Reproducible `uv` workspaces, `google-adk`, `agents-cli`, and `.env` credential hygiene. |
| **10:10 - 10:30** | *Morning Break* | 20 min | Break | — |
| **10:30 - 11:20** | [Module 03: Echo Agent](./training/module03-first-agent-echo/) & [Module 04: `Agent` Deep Dive](./training/module04-agent-deep-dive/) | 50 min | Theory/Lab | **`M03` (`20m [Lab]`) + `M04` (`30m [Theory/Lab]`):** ADK 2.0 `Agent` anatomy, system instructions, and deterministic Pydantic `output_schema` on `gemini-3.8-flash`. |
| **11:20 - 12:15** | [Module 06: Running Agents](./training/module06-running-agents/) & [Module 07: Programmatic Execution](./training/module07-programmatic-execution/) | 55 min | Demo/Lab | **`M06` (`20m [Demo]`) + `M07` (`35m [Lab]`):** Trace inspection in `adk web` (from parent dir) and async backend integration via `InMemoryRunner`, `LlmRequest.contents`, and `LlmResponse.content`. |
| **12:15 - 13:15** | *Lunch Break* | 60 min | Break | — |
| **13:15 - 14:20** | [Module 10: Custom Function Tools](./training/module10-intro-custom-function-tools/) & [Module 11: Stateful Tools & ToolContext](./training/module11-advanced-function-tools/) | 65 min | Theory/Lab | **[Module 09](./training/module09-intro-to-tools/) (`10m [Theory]`) + `M10` (`25m [Lab]`) + `M11` (`30m [Lab]`):** Schema-first `FunctionTool` design, docstrings-as-contracts, and state mutation via `ToolContext`. |
| **14:20 - 15:05** | [Module 14: Actions & Human-in-the-Loop (HITL)](./training/module14-tool-context/) | 45 min | Lab | Protecting high-blast-radius operations with `require_confirmation=True` approval gates and pause/resume invocation flows. |
| **15:05 - 15:25** | *Afternoon Break* | 20 min | Break | — |
| **15:25 - 16:30** | [Module 25: State & Memory Management](./training/module25-state-and-memory/) & [Module 26: Handling Files with Artifacts](./training/module26-artifacts/) | 65 min | Lab | **`M25` (`35m [Lab]`) + `M26` (`30m [Lab]`):** Scoped state prefixes (`user:`, `app:`, `temp:`), cross-session `MemoryService` recall, and binary file versioning with `ArtifactService`. |
| **16:30 - 17:30** | *Day 1 Architecture Design Clinic, Lab Buffer & Q&A* | 60 min | Buffer | Guided lab completion, state/artifact storage trade-offs (Firestore vs. Cloud SQL vs. Vertex AI Sessions), and Q&A. |

*Day 1 Summary: **350 min active instruction (5.83 hrs)** + **60 min Architecture Clinic Buffer** + **100 min Lunch & Breaks** = **510 min (`09:00–17:30`, 8.5 hrs)**.*

---

## 📅 Day 2: Programmable Graph Workflows, Distributed A2A, Custom MCP & Defense-in-Depth (`09:00 – 17:30`)

**Focus:** Scaling beyond single agents with deterministic `Workflow` graphs, programmable `@node` functions, `ctx.route` dictionary edges, bounded self-correction loops, cross-network A2A federation, custom MCP servers, and layered evaluation/safety guardrails.

| Time Slot | Module | Duration | Type | Sub-Durations, Mode & Key Architectural Outcomes |
| :---: | :--- | :---: | :---: | :--- |
| **09:00 - 10:05** | [Module 18: Collaborative Teams](./training/module18-collaborative-teams/) & [Module 19: Static Workflows](./training/module19-static-orchestration/) | 65 min | Theory/Lab | **[Module 17](./training/module17-intro-to-multi-agent-systems/) (`10m [Theory]`) + `M18` (`30m [Lab]`) + `M19` (`25m [Demo/Lab]`):** Team modes (`chat`, `single_turn`, `task`), parallel fan-out, and `JoinNode` fan-in. |
| **10:05 - 10:25** | *Morning Break* | 20 min | Break | — |
| **10:25 - 11:30** | [Module 20: Dynamic Workflows (`@node`)](./training/module20-dynamic-orchestration/) & [Module 21: Structured Routing](./training/module21-structured-routing/) | 65 min | Demo/Lab | **`M20` (`40m [Lab]`) + `M21` (`25m [Demo]`):** Pure-Python `@node` orchestration (`ctx.run_node()`) and deterministic dictionary router edges (`ctx.route`). |
| **11:30 - 12:40** | [Module 22: Cyclic Workflows](./training/module22-cyclic-workflows/) & [Module 23: Distributed Graphs (A2A)](./training/module23-distributed-graphs/) | 70 min | Lab | **`M22` (`30m [Lab]`) + `M23` (`40m [Lab]`):** Critic/refiner loops with bounded Python `for` loops / `max_iterations`, plus cross-service federation via `to_a2a()`, `/.well-known/agent-card.json`, and `RemoteA2aAgent`. |
| **12:40 - 13:40** | *Lunch Break* | 60 min | Break | — |
| **13:40 - 14:50** | [Module 31: Intro to MCP](./training/module31-intro-to-mcp/) & [Module 32: Building Custom MCP Tools](./training/module32-building-mcp-tools/) | 70 min | Demo/Lab | **`M31` (`25m [Demo]`) + `M32` (`45m [Lab]`):** Consuming external MCP servers via `McpToolset` and authoring custom stateful MCP providers with `FastMCP` and `lowlevel.Server`. |
| **14:50 - 15:10** | *Afternoon Break* | 20 min | Break | — |
| **15:10 - 16:30** | [Module 27: Evaluation](./training/module27-evaluation/), [Module 28: Callbacks](./training/module28-callbacks/) & [Module 29: RAI & Safety Plugins](./training/module29-rai-safety-plugins/) | 80 min | Demo/Lab | **`M27` (`25m [Demo]`) + `M28` (`25m [Lab]`) + `M29` (`30m [Lab]`):** Trajectory testing with `adk eval`, node-level pre/post callbacks, and app-wide `BasePlugin` shields for PII redaction and prompt-injection blocking. |
| **16:30 - 17:30** | *Day 2 Distributed Systems Clinic, Lab Buffer & Q&A* | 60 min | Buffer | Deep-dive whiteboard review of in-process `Workflow` vs. cross-team A2A boundaries, MCP lifecycle management, and troubleshooting. |

*Day 2 Summary: **350 min active instruction (5.83 hrs)** + **60 min Distributed Systems Clinic Buffer** + **100 min Lunch & Breaks** = **510 min (`09:00–17:30`, 8.5 hrs)**.*

---

## 📅 Day 3: Agent Skills, Spec-Driven Development, AgentOps Flywheel, Cloud Runtimes & Aegis Capstone (`09:00 – 17:30`)

**Focus:** Packaging domain playbooks with `SkillToolset`, enforcing Spec-Driven architecture gates, running the `agents-cli` Evaluation/GEPA & BigQuery FinOps flywheel, deploying to Cloud Run & Agent Runtime with keyless identity, and building the distributed **Aegis Incident Response** platform.

| Time Slot | Module | Duration | Type | Sub-Durations, Mode & Key Architectural Outcomes |
| :---: | :--- | :---: | :---: | :--- |
| **09:00 - 09:40** | [Module 47: Agent Skills](./training/module47-agent-skills/) | 40 min | Theory/Lab | Modular domain expertise via `SkillToolset` and 3-level progressive disclosure (`L1` frontmatter → `L2` instructions → `L3` references/tools) to slash context bloat. |
| **09:40 - 10:25** | [Module 48: Spec-Driven Development & Gated Architect Agents](./training/module48-spec-driven-development/) | 45 min | Theory/Lab | Gated `SPECIFY → PLAN → TASKS → IMPLEMENT` blueprint, acyclic Capability Maps, `metadata.adk_additional_tools`, and `before_agent_callback` turn locks. |
| **10:25 - 10:45** | *Morning Break* | 20 min | Break | — |
| **10:45 - 11:45** | [Module 35: Spec-Driven AgentOps](./training/module35-agents-cli-spec-and-scaffolding/) & [Module 36: GenAI Eval, Simulation & GEPA](./training/module36-agents-cli-eval-and-gepa/) | 60 min | Demo/Lab | **`M35` (`20m [Demo]`) + `M36` (`40m [Lab]`):** Scaffolding with `agents-cli scaffold create <slug> --agent adk_python --prototype`, synthetic user generation (`agents-cli eval dataset synthesize`), rubric scoring, and GEPA prompt evolution. |
| **11:45 - 12:30** | [Module 38: Cloud Telemetry, BigQuery Analytics & Cost Control](./training/module38-agents-cli-observability-and-cost/) | 45 min | Lab | 2-tier PII-safe `NO_CONTENT` OTel logging, BigQuery `v_llm_response` SQL analytics (`--bq-analytics`), and `ContextCacheConfig` FinOps tuning. |
| **12:30 - 13:30** | *Lunch Break* | 60 min | Break | — |
| **13:30 - 14:35** | [Module 39: Deployment Strategies](./training/module39-production-deployment-strategies/), [Module 40: Cloud Run](./training/module40-deployment-cloud-run/), [Module 43: Agent Runtime](./training/module43-deployment-agent-runtime/) & [Module 44: Gemini Enterprise](./training/module44-gemini-enterprise/) | 65 min | Theory/Lab/Demo | **`M39` (`10m [Theory]`) + `M40` (`20m [Lab]`) + `M43` (`20m [Lab]`) + `M44` (`15m [Demo]`):** Runtime decision matrix, keyless Workload Identity, `agents-cli deploy` to Cloud Run & Agent Runtime, and fleet governance via `agents-cli publish gemini`. |
| **14:35 - 14:55** | *Afternoon Break* | 20 min | Break | — |
| **14:55 - 16:30** | [Module 50: Aegis Incident Response & AgentOps Capstone](./training/module50-advanced-capstone-aegis-incident-response/) | 95 min | Capstone Lab | **`25m [Theory] Architecture & Setup + 50m [Lab] Hands-On Lab Timer + 20m [Demo] Verification`:** Implementing the 3-agent SecOps **Aegis** DAG (`threat-intel`, `mitigation-patching` → `aegis-orchestrator`) over A2A + custom MCP + AgentOps callbacks. |
| **16:30 - 17:30** | *Capstone Architecture Demos, Production Checklist ([Module 45](./training/module45-best-practices/)) & Graduation* | 60 min | Buffer/Review | Live capstone walkthroughs, production readiness review, enterprise rollout roadmap, and masterclass graduation. |

*Day 3 Summary: **350 min active instruction (5.83 hrs)** + **60 min Capstone Demo & Review Buffer** + **100 min Lunch & Breaks** = **510 min (`09:00–17:30`, 8.5 hrs)**.*

---

## 🔀 Customization Swap-Ins (Exact `95 min` Day 3 Afternoon Slot — Zero Broken Prerequisites)

Instructors delivering private enterprise cohorts can swap the **Day 3 `14:55–16:30` (`95 min`) Capstone block** 1-for-1 without breaking any Day 1–3 prerequisites (keeping Day 1 `State`/`ArtifactService`, Day 2 A2A/MCP/`BasePlugin`, Day 3 Morning `SkillToolset`/SDD/`M35` scaffolding, and Day 3 `13:30–14:35` `M39–40` Cloud Run intact):

> * **🎙️ Frontend, Web & Multimodal Voice Teams (`95 min` replacing `Module 50` on Day 3 `14:55–16:30`):** **[Module 08: Multimodal & Image Processing](./training/module08-multimodal-and-images/)** (`20m [Demo]`) + **[Module 33: Introduction to UI Integration](./training/module33-ui-integration-intro/)** (`30m [Lab]` — `/run_sse` Server-Sent Events) + **[Module 34: Building Custom Streaming Clients](./training/module34-custom-streaming-client/)** (`45m [Lab]` — bidirectional `16kHz/24kHz` PCM audio over `/run_live` WebSockets with `gemini-3.8-live`). *Prerequisites satisfied:* builds directly on Day 1 `M07` runners and Day 3 `M40` Cloud Run serving.
> * **☸️ Kubernetes, SRE & Platform Infrastructure Teams (`95 min` replacing `Module 50` on Day 3 `14:55–16:30`):** **[Module 37: CLI Extensions, Polyglot Templates & GitOps CI/CD](./training/module37-agents-cli-extensions-and-cicd/)** (`25m [Demo]`) + **[Module 41: Deployment to GKE](./training/module41-deployment-gke/)** (`40m [Lab]` — GKE Autopilot, HPA & Workload Identity Federation) + **[Module 42: Deploying MCP Server to Cloud Run](./training/module42-deploying-mcp-server-cloud-run/)** (`30m [Lab]` — authenticated remote MCP microservices). *Prerequisites satisfied:* runs directly after Day 2 `M31–32` MCP, Day 3 Morning `M35` scaffolding, and Day 3 `13:30–14:35` `M39–40` Cloud Run & WIF.
> * **🛍️ Retail, E-Commerce & Consumer Digital Teams (`95 min` replacing `Module 50` on Day 3 `14:55–16:30`):** **[Module 49: Advanced Personalized Shopping Agent](./training/module49-advanced-personalized-shopping-agent/)** (`95 min`: `20m [Theory] Topology & Setup + 55m [Lab] Catalog/Memory/Cart MAS Build + 20m [Demo] Verification`). *Prerequisites satisfied:* synthesizes Day 1 `M25` `MemoryService`, Day 2 `M18–21` MAS routing, and Day 3 `M48` SDD.

---

## 🛠️ Verification & Architecture Assessment
* **Empirical Lab Validation:** Every module pairs conceptual architecture theory with active `TODO` coding skeletons verified via local `pytest` suites.
* **Spec-to-Capstone Lineage:** Learners specify and gate the 3-agent **Aegis** Capability Map in **Module 48** on Day 3 Morning before implementing and verifying the distributed A2A + MCP runtime in **Module 50** on Day 3 Afternoon.
