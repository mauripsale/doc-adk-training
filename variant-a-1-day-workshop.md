---
title: "⏱️ Course Guide: 1-Day Fast-Track Workshop"
pagination_label: "⏱️ Course Guide: 1-Day Workshop"
---

# Variant A: 1-Day Fast-Track Workshop (Executive & Crash Course)

**Total Estimated Instruction & Lab Time:** 360 active minutes (6.0 hours) + 90 minutes Lunch & Breaks (`09:00–16:30`, plus optional `30 min` Q&A & Architecture Clinic to `17:00`)

> **🧭 Choosing the Right Classroom Track?**
> * **1-Day Fast-Track Workshop (this guide):** Executive & rapid hands-on crash course (`360 min` active).
> * **[Variant B: 2-Day Practitioner ILT](./variant-b-2-day-ilt.md):** Core Practitioner Track covering Multi-Agent `@node` Graphs, `BasePlugin` Safety, GenAI Eval/GEPA & Cloud Run / Agent Runtime (`780 min` active).
> * **[Variant C: 3-Day Enterprise Masterclass](./variant-c-3-day-masterclass.md):** Senior Architecture Track adding Distributed A2A, Custom MCP (`FastMCP` / `lowlevel.Server`), `SkillToolset`, BigQuery Telemetry & the **Aegis SecOps Capstone** (`1,050 min` active).
> * **[8-Day Comprehensive Academy](./timetable-ilt.md)** | **[Self-Paced Study Plan](./timetable-self-service.md):** Complete 50-module curriculum (`2,515 min` ILT / `2,035 min` self-paced).

This workshop is a high-impact, fast-paced training variant designed to deliver a self-contained, hands-on learning experience in a single day. The selected modules form the **critical path of modern agent engineering** with **Google ADK 2.0** and the **Google Agents CLI (`agents-cli`)**, taking developers from zero setup to building, testing, grounding, and governing a tool-powered **`Agent`** on **`gemini-3.8-flash`**—complete with Model Context Protocol (`McpToolset`) integration and **Spec-Driven Development (`SPEC.md`)** habits before shipping code.

---

## 🎯 Target Audience & Prerequisites
* **Target Audience:** Tech Leads, Solution Architects, Backend Engineers, and Product Technical Directors who need an intensive, practical immersion into ADK 2.0 architecture in a single day.
* **Prerequisites:** Intermediate Python (3.10+), familiarity with virtual environments (`uv` / `venv`), and a Google Gemini API Key.
* **Standard Model:** `gemini-3.8-flash`.

---

## 📋 Module Selection & Clock Timetable (`09:00 – 16:30` / `17:00`)

| Time Slot | Order | Module | Duration | Type | Justification & Learning Outcomes |
| :---: | :---: | :--- | :---: | :---: | :--- |
| **09:00 - 09:35** | **1** | [Module 01: Introduction to AI Agents & Google ADK](./training/module01-intro-to-ai-agents/) | 35 min | Theory | Essential foundation: agent reasoning loop, deterministic vs. agentic logic, and ADK 2.0 architecture. |
| **09:35 - 10:10** | **2** | [Module 02: Setting Up Your Development Environment](./training/module02-environment-setup/) | 35 min | Lab | Environment initialization with `uv`, `google-adk`, `agents-cli`, and `.env` API credentials. |
| **10:10 - 10:25** | — | *Morning Break* | 15 min | Break | — |
| **10:25 - 10:55** | **3** | [Module 03: Your First Agent: The "Echo" Agent](./training/module03-first-agent-echo/) | 30 min | Lab | Hands-on: `Agent` anatomy, constructor patterns, and minimal execution with `gemini-3.8-flash`. |
| **10:55 - 11:30** | **4** | [Module 04: Core Agent Concepts: `Agent` Deep Dive](./training/module04-agent-deep-dive/) | 35 min | Theory/Lab | Controlling `Agent` behavior via system instructions, Pydantic `output_schema`, and prompt engineering. |
| **11:30 - 12:00** | **5** | [Module 06: Running and Interacting with Agents](./training/module06-running-agents/) | 30 min | Lab | Interactive chat inspection via `adk web` (launched from parent directory) and the CLI REPL runner. |
| **12:00 - 12:30** | **6** | [Module 09: Introduction to Tools](./training/module09-intro-to-tools/) | 30 min | Theory | Core concept: function calling mechanics, JSON schema translation, and tool declaration. |
| **12:30 - 13:30** | — | *Lunch Break* | 60 min | Break | — |
| **13:30 - 14:20** | **7** | [Module 10: Intro to Custom Function Tools](./training/module10-intro-custom-function-tools/) | 50 min | Lab | Core hands-on: Python type hints, docstrings-as-schemas, structured return dicts, and error handling. |
| **14:20 - 14:45** | **8** | [Module 13: Built-in Tools and Grounding](./training/module13-built-in-tools-grounding/) | 25 min | Lab | Instant enterprise value: grounding `Agent` responses with real-time Google Search. |
| **14:45 - 15:00** | — | *Afternoon Break* | 15 min | Break | — |
| **15:00 - 15:35** | **9** | [Module 31: Introduction to MCP & Stateful Tools](./training/module31-intro-to-mcp/) | 35 min | Theory/Lab | Open standard: connecting ADK agents to external Model Context Protocol (`McpToolset`) servers. |
| **15:35 - 16:10** | **10** | [Module 48: Spec-Driven Development: Blueprint Before Code](./training/module48-spec-driven-development/) | 35 min | Theory/Lab | Eliminating "vibe coding" via the gated `SPECIFY → PLAN → TASKS → IMPLEMENT` workflow and turn-boundary HITL locks. |
| **16:10 - 16:30** | **11** | [Module 45: Production Best Practices & Deployment Preview](./training/module45-best-practices/) | 20 min | Summary | Production readiness checklist, safety guardrails, and deployment preview (`agents-cli scaffold create <slug> --agent adk_python --prototype` & `agents-cli deploy`). |
| **16:30 - 17:00** | — | *Optional Q&A, Setup Buffer & Architecture Clinic* | 30 min | Buffer | Dedicated time for team architecture discussion, local debugging, and next-step roadmap planning. |
| **TOTAL** | — | **1-Day Fast-Track Workshop** | **360 min active** | — | **7.5 Hours (`09:00–16:30` with 90m Lunch/Breaks) or 8.0 Hours (`09:00–17:00` with 30m Q&A Clinic)** |

---

## 🛠️ Verification & Evaluation
* **Knowledge Checks:** Each module includes interactive **Socratic Quizzes** inside the documentation and hands-on active coding labs validated with `pytest`.
