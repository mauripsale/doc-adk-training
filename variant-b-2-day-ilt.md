---
title: "⏱️ Course Guide: 2-Day Standard ILT"
pagination_label: "⏱️ Course Guide: 2-Day ILT"
---

# Variant B: Standard 2-Day ILT (Core Practitioner Track)

**Total Estimated Instruction & Lab Time:** 780 active minutes (13.0 hours across 2 days) + 180 minutes Lunch & Breaks (`09:00–17:00` daily, 16.0 wall-clock hours total)

> **🧭 Choosing the Right Classroom Track?**
> * **[Variant A: 1-Day Fast-Track Workshop](./variant-a-1-day-workshop.md):** Executive & rapid hands-on crash course (`360 min` active).
> * **2-Day Practitioner ILT (this guide):** Core Practitioner Track from zero setup to `@node` Graphs, `BasePlugin` Safety, GenAI Eval/GEPA & Cloud Run / Agent Runtime (`780 min` active).
> * **[Variant C: 3-Day Enterprise Masterclass](./variant-c-3-day-masterclass.md):** Senior Architecture Track adding HITL `require_confirmation`, Artifacts, Distributed A2A, Custom MCP (`FastMCP` / `lowlevel.Server`), `SkillToolset`, BigQuery Telemetry & the **Aegis SecOps Capstone** (`1,050 min` active).
> * **[8-Day Comprehensive Academy](./timetable-ilt.md)** | **[Self-Paced Study Plan](./timetable-self-service.md):** Complete 50-module curriculum (`2,515 min` ILT / `2,035 min` self-paced).

This 2-day Instructor-Led Training (ILT) is the flagship practitioner curriculum for engineering teams adopting **Google ADK 2.0** and **Google Agents CLI (`agents-cli`)**. Across two balanced `09:00–17:00` days, practitioners master single-agent `Agent` foundations, stateful `ToolContext` functions, session memory, Model Context Protocol (`McpToolset`), static `Workflow` + programmable `@node` multi-agent graphs, **Spec-Driven Development (`SPEC.md`)**, app-wide `BasePlugin` safety guardrails, automated GenAI Evaluation & GEPA optimization, and cloud deployment with **`gemini-3.8-flash`**.

---

## 🎯 Target Audience & Prerequisites
* **Target Audience:** Software Engineers, Backend Developers, Cloud Engineers, and AI Practitioners building production-ready autonomous systems.
* **Prerequisites:** Proficient in Python (3.10+), async programming fundamentals, REST APIs, and Google Cloud basics.
* **Standard Model:** `gemini-3.8-flash`.

---

## 📅 Day 1: Single-Agent Mastery, Stateful Tools & Session Management

**Focus:** Building, executing, testing, and persisting single-agent workflows in ADK 2.0.

| Time Slot | Module | Duration | Type | Highlights, Sub-Durations & Key Takeaways |
| :---: | :--- | :---: | :---: | :--- |
| **09:00 - 09:40** | [Module 01: Introduction to AI Agents & Google ADK](./training/module01-intro-to-ai-agents/) | 40 min | Theory | Agent reasoning loops, ADK 2.0 architecture, and core component models. |
| **09:40 - 10:20** | [Module 02: Environment Setup & Tooling](./training/module02-environment-setup/) | 40 min | Lab | Python 3.10+ setup, `uv`, `google-adk`, `agents-cli`, and `.env` credentials. |
| **10:20 - 10:35** | *Morning Break* | 15 min | Break | — |
| **10:35 - 11:10** | [Module 03: Your First Agent: Echo Agent](./training/module03-first-agent-echo/) | 35 min | Lab | Minimal `Agent` definition, constructor syntax, and running with `gemini-3.8-flash`. |
| **11:10 - 11:50** | [Module 04: Core Agent Concepts: `Agent` Deep Dive](./training/module04-agent-deep-dive/) | 40 min | Theory/Lab | System instructions, Pydantic `output_schema` contracts, temperature, and prompt design. |
| **11:50 - 12:30** | [Module 06: Running & Interacting with Agents](./training/module06-running-agents/) | 40 min | Lab | Interactive Dev UI (`adk web` launched from parent directory) and CLI REPL runner. |
| **12:30 - 13:30** | *Lunch Break* | 60 min | Break | — |
| **13:30 - 14:10** | [Module 07: Running an Agent Programmatically](./training/module07-programmatic-execution/) | 40 min | Lab | Embedding agents into Python backends with `InMemoryRunner`, sessions, and `.content` events. |
| **14:10 - 15:10** | [Module 09: Intro to Tools](./training/module09-intro-to-tools/) & [Module 10: Custom Function Tools](./training/module10-intro-custom-function-tools/) | 60 min | Theory/Lab | **`M09` (`15m [Theory]`) + `M10` (`45m [Lab]`):** JSON schema mapping, type-annotated Python tools, docstring schemas, and structured return dicts. |
| **15:10 - 15:25** | *Afternoon Break* | 15 min | Break | — |
| **15:25 - 16:05** | [Module 11: Stateful Tools & ToolContext](./training/module11-advanced-function-tools/) | 40 min | Lab | Accessing session state, user context, and mutating state cleanly inside tools via `ToolContext`. |
| **16:05 - 16:50** | [Module 25: State, Memory & Session Management](./training/module25-state-and-memory/) | 45 min | Lab | Scoped state prefixes (`user:`, `app:`, `temp:`), `MemoryService` recall, and session lifecycles. |
| **16:50 - 17:00** | Day 1 Wrap-up & Q&A | 10 min | Review | Synthesis of Day 1 patterns and architectural preview of Day 2 Multi-Agent Graphs. |

*Day 1 Summary: **390 min active instruction (6.5 hrs)** + **90 min Lunch & Breaks (1.5 hrs)** = **480 min (`09:00–17:00`, 8.0 hrs)**.*

---

## 📅 Day 2: Multi-Agent Graphs, Spec-Driven Guardrails, AgentOps & Cloud Deployment

**Focus:** Grounding, MCP, static & programmable `@node` graphs, Spec-Driven Development, `BasePlugin` safety shields, GenAI Eval/GEPA, and Cloud Run / Agent Runtime deployment.

| Time Slot | Module | Duration | Type | Highlights, Sub-Durations & Key Takeaways |
| :---: | :--- | :---: | :---: | :--- |
| **09:00 - 09:30** | [Module 13: Built-in Tools and Grounding](./training/module13-built-in-tools-grounding/) | 30 min | Lab | Grounding `Agent` responses with live Google Search and enterprise retrieval patterns. |
| **09:30 - 10:15** | [Module 31: Introduction to MCP & Stateful Tools](./training/module31-intro-to-mcp/) | 45 min | Theory/Lab | Connecting ADK agents to external Model Context Protocol (`McpToolset`) tool servers. |
| **10:15 - 10:30** | *Morning Break* | 15 min | Break | — |
| **10:30 - 11:30** | [Module 17: Intro to MAS](./training/module17-intro-to-multi-agent-systems/) & [Module 18: Collaborative Teams](./training/module18-collaborative-teams/) | 60 min | Theory/Lab | **`M17` (`20m [Theory/Demo]`) + `M18` (`40m [Lab]`):** `sub_agents` delegation, collaboration modes (`chat`, `single_turn`, `task`), and clean handoffs. |
| **11:30 - 12:35** | [Module 19: Static Workflows](./training/module19-static-orchestration/) & [Module 20: Dynamic Workflows (`@node`)](./training/module20-dynamic-orchestration/) | 65 min | Demo/Lab | **`M19` (`25m [Demo]`) + `M20` (`40m [Lab]`):** Linear/parallel `Workflow` pipelines with `JoinNode` plus programmable Python `@node` graphs (`ctx.run_node()`). |
| **12:35 - 13:35** | *Lunch Break* | 60 min | Break | — |
| **13:35 - 14:10** | [Module 48: Spec-Driven Development: Blueprint Before Code](./training/module48-spec-driven-development/) | 35 min | Theory/Lab | Gated `SPECIFY → PLAN → TASKS → IMPLEMENT` workflow, acyclic Capability Maps, and turn-boundary HITL locks. |
| **14:10 - 14:45** | [Module 29: Responsible AI (RAI) & Safety Plugins](./training/module29-rai-safety-plugins/) | 35 min | Lab | App-wide `BasePlugin` safety guardrails, PII redaction, and prompt-injection defense across every agent and tool. |
| **14:45 - 15:40** | [Module 35: Spec-Driven AgentOps](./training/module35-agents-cli-spec-and-scaffolding/) & [Module 36: GenAI Eval & GEPA](./training/module36-agents-cli-eval-and-gepa/) | 55 min | Demo/Lab | **`M35` (`20m [Demo]`) + `M36` (`35m [Lab]`):** `agents-cli scaffold create <slug> --agent adk_python --prototype`, `eval run` Quality Flywheel, and GEPA optimization. |
| **15:40 - 15:55** | *Afternoon Break* | 15 min | Break | — |
| **15:55 - 16:40** | [Module 40: Cloud Run](./training/module40-deployment-cloud-run/) & [Module 43: Agent Runtime Deployment](./training/module43-deployment-agent-runtime/) | 45 min | Demo/Lab | **`M40` (`25m [Lab]`) + `M43` (`20m [Demo]`):** Containerization, `agents-cli deploy` to Cloud Run and managed Agent Runtime, and `VertexAiSessionService`. |
| **16:40 - 17:00** | [Module 45: Production Best Practices & Graduation](./training/module45-best-practices/) | 20 min | Review | Production resiliency, telemetry/cost checklist, architectural Q&A, and practitioner graduation. |

*Day 2 Summary: **390 min active instruction (6.5 hrs)** + **90 min Lunch & Breaks (1.5 hrs)** = **480 min (`09:00–17:00`, 8.0 hrs)**.*

---

## 🛠️ Assessment & Labs
* **In-Doc Socratic Checks:** Learners complete embedded conceptual verification checks after each module.
* **Challenge Labs:** Learners implement working `TODO` skeletons validated locally against deterministic `pytest` suites.
