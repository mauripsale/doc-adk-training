---
title: "⏱️ Timetable: Instructor-Led Classroom (Comprehensive Track)"
pagination_label: "⏱️ Timetable: Instructor-Led Classroom"
---

# 👨‍🏫 Instructor-Led Classroom (ILC) Comprehensive Timetable

**Total Estimated Instruction & Lab Time:** 41 Hours 55 Minutes (2,515 active minutes across 8 Modular Parts / 50 Modules)  
**Standard Curriculum Agent Model:** `gemini-3.8-flash`  
**Standard Developer CLI:** `agents-cli` & `google-adk`

This detailed timetable maps out the complete multi-day master track for enterprise corporate academies and comprehensive bootcamps. It covers all 50 modules across 8 architectural parts—from introductory setup to distributed multi-agent systems, Enterprise AgentOps with `google-agents-cli`, Spec-Driven Development, Cloud Runtimes, and full capstone implementations.

---

## 🎯 Quick Track Selector (`1-Day` vs `2-Day` vs `3-Day` vs `8-Day`)

Need a condensed instructor-led delivery for a specific audience or schedule? Choose the right curated track below (or see the **[Self-Paced Study Plan](./timetable-self-service.md)** for individual study):

| Classroom Track | Duration | Active Instruction | Ideal Audience | Core Scope & Capstone |
| :--- | :---: | :---: | :--- | :--- |
| **[Variant A: 1-Day Fast-Track Workshop](./variant-a-1-day-workshop.md)** | **1 Day** (`09:00–16:30`) | **360 min** (6.0 hrs) | Tech Leads, Architects, Product & Backend Leads | `Agent` foundations, `FunctionTool`, Search Grounding, `McpToolset`, **Module 48 Spec-Driven Development**, and Production Preview. |
| **[Variant B: 2-Day Practitioner ILT](./variant-b-2-day-ilt.md)** | **2 Days** (`09:00–17:00`) | **780 min** (13.0 hrs) | Software, Backend & AI Practitioners | Everything in 1-Day + `InMemoryRunner`, `ToolContext`, `State`, Collaborative Teams, Static `Workflow` + `@node` Graphs, `BasePlugin` Safety, `agents-cli` Eval/GEPA & Cloud Run / Agent Runtime. |
| **[Variant C: 3-Day Enterprise Masterclass](./variant-c-3-day-masterclass.md)** | **3 Days** (`09:00–17:30`) | **1,050 min** (17.5 hrs) | Senior Engineers, Cloud Architects, Platform Teams | Deep Architecture Track: HITL `require_confirmation`, `ArtifactService`, `ctx.route` & Cyclic Graphs, Distributed A2A (`to_a2a`/`RemoteA2aAgent`), Custom MCP (`FastMCP`/`lowlevel.Server`), `SkillToolset`, BigQuery `v_llm_response` FinOps, Gemini Enterprise & **Module 50 Aegis SecOps Capstone**. |
| **Master 8-Day Comprehensive Academy** *(this guide)* | **8 Days** (8 Parts) | **2,515 min** (41h 55m) | Corporate Academies & Full-Stack AI Bootcamps | All **50 Modules** across Parts 1–8 including LiteLLM, Multimodal Vision, OpenAPI, Firestore, Live Voice WebSockets (`gemini-3.8-live`), GKE Autopilot, Custom Plugins & **Both Capstones (M49 + M50)**. |

> **⚖️ Instructor Pacing & Day 1–8 Load-Balancing Note:** Active instructional load averages **~315 min/day (~5.25 hrs)** across 8 days (`350m`, `360m`, `355m`, `305m`, `210m`, `210m`, `320m`, `405m`). Parts 5 and 6 (**Days 5–6: `210 min` active each**) are intentionally lighter to absorb browser audio/WebSocket debugging (`M34`), GCP project/IAM pre-flight setup ahead of Part 7 (`320 min`), or pulling **`Modules 45–47` (`135 min`)** forward into Days 5–6 Afternoon so **Day 8 (`405 min` → `270 min`)** has unhurried studio time for both Capstones (`M49` + `M50`).

---

## 📅 Part-by-Part Master Breakdown

### 🟢 Part 1: Foundations (Day 1) — 350 min
| Module | Estimated Complexity | Duration (min) | Focus |
| :--- | :---: | :---: | :--- |
| 📖 [Module 01: Introduction to AI Agents & Google ADK](./training/module01-intro-to-ai-agents/) | Low | 45 | Agent loop, ADK 2.0 principles & architecture |
| 📖 [Module 02: Setting Up Your Environment (ADK 2.0)](./training/module02-environment-setup/) | Medium | 45 | `uv`, `google-adk`, `agents-cli`, API keys |
| 📖 [Module 03: Your First Agent: Echo Agent](./training/module03-first-agent-echo/) | Low | 40 | `Agent` constructor, minimal execution |
| 📖 [Module 04: Core Agent Concepts & Deep Dive](./training/module04-agent-deep-dive/) | Low | 40 | `Agent` instructions, temperature, Pydantic `output_schema` |
| 📖 [Module 05: Model Configuration & LiteLLM](./training/module05-multi-model-litellm/) | Medium | 40 | Multi-model routing, fallback providers |
| 📖 [Module 06: Running & Interacting with Agents](./training/module06-running-agents/) | Medium | 45 | `adk web` UI and CLI REPL runner |
| 📖 [Module 07: Programmatic Execution: Apps & Runners](./training/module07-programmatic-execution/) | Medium | 45 | `InMemoryRunner`, Python backend integration |
| 📖 [Module 08: Multimodal & Image Processing 📸](./training/module08-multimodal-and-images/) | High | 50 | Vision understanding with `gemini-3.8-flash` |

---

### 🛠️ Part 2: Tools & Capabilities (Day 2) — 360 min
| Module | Estimated Complexity | Duration (min) | Focus |
| :--- | :---: | :---: | :--- |
| 🛠️ [Module 09: Introduction to Tools](./training/module09-intro-to-tools/) | Medium | 40 | Tool mechanics, parameter schemas |
| 🛠️ [Module 10: Custom Function Tools](./training/module10-intro-custom-function-tools/) | High | 55 | Type hints, docstring schemas, validation |
| 🛠️ [Module 11: Stateful Tools & ToolContext](./training/module11-advanced-function-tools/) | High | 50 | Session state mutation inside tools |
| 🛠️ [Module 12: Enterprise Integration with OpenAPI](./training/module12-openapi-tools/) | High | 45 | Auto-generating tools from OpenAPI/Swagger |
| 🛠️ [Module 13: Built-in Tools & Grounding](./training/module13-built-in-tools-grounding/) | Medium | 40 | Google Search grounding integration |
| 🛠️ [Module 14: Actions & Human-in-the-Loop (HITL)](./training/module14-tool-context/) | High | 55 | `require_confirmation=True` approval gates & sensitive actions |
| 🛠️ [Module 15: Custom Persistence with Firestore](./training/module15-firestore-persistence/) | High | 40 | External NoSQL persistence layer |
| 🛠️ [Module 16: Integrating Third-Party Tools](./training/module16-third-party-tools/) | Medium | 35 | LangChain/CrewAI/LlamaIndex bridge tools |

---

### 🤖🤖 Part 3: Multi-Agent Systems (Day 3) — 355 min
| Module | Estimated Complexity | Duration (min) | Focus |
| :--- | :---: | :---: | :--- |
| 🤖 [Module 17: Introduction to MAS](./training/module17-intro-to-multi-agent-systems/) | Low | 30 | MAS architectures & `sub_agents` delegation |
| 🤖 [Module 18: Collaborative Teams (Modes & Handoffs)](./training/module18-collaborative-teams/) | Medium | 55 | `mode` (`chat`, `single_turn`, `task`) & handoffs |
| 🤖 [Module 19: Static Workflows (Linear & Parallel)](./training/module19-static-orchestration/) | Medium | 50 | Sequential/parallel `Workflow` edges & `JoinNode` |
| 🤖 [Module 20: Dynamic Workflows (@node)](./training/module20-dynamic-orchestration/) | High | 55 | Programmable Python orchestration & `ctx.run_node()` |
| 🤖 [Module 21: Structured Routing (Dict Edges)](./training/module21-structured-routing/) | Medium-High | 45 | Dictionary router edges & `ctx.route` |
| 🤖 [Module 22: Cyclic Workflows (Self-Correction)](./training/module22-cyclic-workflows/) | High | 50 | Bounded Python loops, evaluator agents, iterative refinement |
| 🤖 [Module 23: Distributed Graphs (A2A & External)](./training/module23-distributed-graphs/) | High | 50 | Distributed A2A (`to_a2a`, `RemoteA2aAgent`) & `AgentTool` |
| 🏁 [Module 24: MAS Architecture Milestone](./training/module24-mas-knowledge-milestone/) | Low | 20 | Multi-agent design review milestone |

---

### 🏭 Part 4: Production Readiness & Enterprise Guardrails (Day 4) — 305 min
| Module | Estimated Complexity | Duration (min) | Focus |
| :--- | :---: | :---: | :--- |
| 🧠 [Module 25: State & Memory Management](./training/module25-state-and-memory/) | Medium | 45 | Sessions, memory stores, rewind capabilities |
| 📦 [Module 26: Handling Files with Artifacts](./training/module26-artifacts/) | Medium | 50 | Binary files, CSV/PDF input & outputs |
| 🏭 [Module 27: Evaluating Agent Performance](./training/module27-evaluation/) | Medium-High | 60 | `adk eval`, golden trajectories, LLM-as-judge |
| 🛡️ [Module 28: Callbacks & Node-Level Guardrails](./training/module28-callbacks/) | High | 55 | Pre/Post-execution hooks, caching & interceptors |
| 🦺 [Module 29: Responsible AI (RAI) & Safety Plugins](./training/module29-rai-safety-plugins/) | Medium | 45 | `BasePlugin`, safety policies, PII & prompt injection defense |
| 🏭 [Module 30: Observability & Tracing Plugins](./training/module30-observability/) | High | 50 | Cloud Trace, OpenTelemetry & fleet metrics |

---

### 🔌 Part 5: MCP & Streaming UI (Day 5) — 210 min
| Module | Estimated Complexity | Duration (min) | Focus |
| :--- | :---: | :---: | :--- |
| 🔌 [Module 31: Introduction to MCP & Stateful Tools](./training/module31-intro-to-mcp/) | High | 55 | Model Context Protocol core architecture |
| 🔌 [Module 32: Building Custom MCP Tools](./training/module32-building-mcp-tools/) | High | 55 | Authoring `FastMCP` & `lowlevel.Server` MCP providers |
| 🔌 [Module 33: Introduction to UI Integration](./training/module33-ui-integration-intro/) | High | 50 | Connecting React/Next.js/Streamlit to ADK |
| 🔌 [Module 34: Building Custom Streaming Clients](./training/module34-custom-streaming-client/) | High | 50 | `SSE` (`/run_sse`) & `gemini-3.8-live` `/run_live` WebSockets |

---

### 🚀 Part 6: Enterprise AgentOps with Google Agents CLI (Day 6) — 210 min
| Module | Estimated Complexity | Duration (min) | Focus |
| :--- | :---: | :---: | :--- |
| 🚀 [Module 35: Spec-Driven AgentOps, Coding Skills & Scaffolding](./training/module35-agents-cli-spec-and-scaffolding/) | Medium | 50 | `.agents-cli-spec.md`, `agents-cli setup`, `scaffold create --prototype`, built-in A2A |
| 🧪 [Module 36: The Quality Flywheel — GenAI Eval, Simulation & GEPA](./training/module36-agents-cli-eval-and-gepa/) | High | 60 | `EvaluationDataset`, `rubric_groups`, `eval dataset synthesize`, GEPA `optimize` |
| 🧩 [Module 37: CLI Extensions, Polyglot Templates & GitOps CI/CD](./training/module37-agents-cli-extensions-and-cicd/) | High | 55 | `agents-cli-extension/v1alpha1`, `deploy` override gates, `adk_go`, `infra cicd` |
| 📊 [Module 38: Cloud Telemetry, BigQuery Analytics & Cost Control](./training/module38-agents-cli-observability-and-cost/) | Medium-High | 45 | `otel_to_cloud`, 2-tier `NO_CONTENT` logging, BigQuery `v_llm_response`, `ContextCacheConfig` |

---

### ☁️ Part 7: Cloud Runtimes & Gemini Enterprise (Day 7) — 320 min
| Module | Estimated Complexity | Duration (min) | Focus |
| :--- | :---: | :---: | :--- |
| ☁️ [Module 39: Production Deployment Strategies & Identity](./training/module39-production-deployment-strategies/) | Medium | 35 | Cloud Run vs GKE vs Agent Runtime matrix, `Agent Identity` & Agent Gateway |
| ☁️ [Module 40: Deployment to Cloud Run](./training/module40-deployment-cloud-run/) | High | 50 | Docker containerization & Cloud Run deploy |
| ☁️ [Module 41: Deployment to GKE](./training/module41-deployment-gke/) | High | 75 | Kubernetes manifests, Autopilot, autoscaling |
| ☁️ [Module 42: Deploying MCP Server to Cloud Run](./training/module42-deploying-mcp-server-cloud-run/) | High | 70 | Remote authenticated MCP microservices |
| ☁️ [Module 43: Deploying to Agent Runtime](./training/module43-deployment-agent-runtime/) | High | 65 | Container-based `agents-cli deploy`, `--no-wait`, `VertexAiSessionService` |
| ☁️ [Module 44: Gemini Enterprise Publishing](./training/module44-gemini-enterprise/) | Low | 25 | `agents-cli publish gemini` & Agent Registry |

---

### 🏆 Part 8: Capstones, Plugins & Best Practices (Day 8) — 405 min
| Module | Estimated Complexity | Duration (min) | Focus |
| :--- | :---: | :---: | :--- |
| 🏆 [Module 45: Production Best Practices & Patterns](./training/module45-best-practices/) | High | 45 | Production checklist, resiliency, cost tuning |
| 🔌 [Module 46: ADK Plugins Deep Dive](./training/module46-plugins/) | High | 45 | Creating modular ADK plugin packages |
| 🎓 [Module 47: Agent Skills](./training/module47-agent-skills/) | High | 45 | `SkillToolset` 3-level progressive disclosure & composable skills |
| 📐 [Module 48: Spec-Driven Development & Gated Architect Agents](./training/module48-spec-driven-development/) | High | 45 | Acyclic Capability Maps, turn-boundary HITL gates & Spec-as-Eval |
| 🏆 [Module 49: Advanced Personalized Shopping Agent](./training/module49-advanced-personalized-shopping-agent/) | High | 100 | E-Commerce MAS Capstone with search & carts |
| 🎯 [Module 50: Aegis Incident Response Capstone](./training/module50-advanced-capstone-aegis-incident-response/) | High | 125 | Multi-agent SRE incident triaging & remediation |

---

## 🛠️ Hands-on Labs & Knowledge Verification
* **Student Experience:** Interactive Socratic Quizzes, hands-on active coding challenges with `TODO` skeletons, and automated local unit tests (`pytest`).
