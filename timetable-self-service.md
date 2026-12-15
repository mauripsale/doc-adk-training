---
title: "⏱️ Timetable: Self-Paced Learning (Complete 50-Module Track)"
pagination_label: "⏱️ Timetable: Self-Paced"
---

# 🧑‍💻 Self-Paced Learning Timetable

**Total Estimated Duration:** ~33.9 Hours (2,035 active learning minutes across 8 Parts / 50 Modules)  
**Standard Curriculum Agent Model:** `gemini-3.8-flash`  
**Standard Developer CLI:** `agents-cli` & `google-adk`

> **🧭 Looking for an Instructor-Led Classroom Track Instead?**
> * **[Variant A: 1-Day Fast-Track Workshop](./variant-a-1-day-workshop.md):** Executive & crash course (`360 min` active).
> * **[Variant B: 2-Day Practitioner ILT](./variant-b-2-day-ilt.md):** Core Practitioner Track (`780 min` active).
> * **[Variant C: 3-Day Enterprise Masterclass](./variant-c-3-day-masterclass.md):** Senior Architecture & Aegis Capstone Track (`1,050 min` active).
> * **[8-Day Comprehensive Academy](./timetable-ilt.md):** Full 50-module instructor-led corporate academy (`2,515 min` active).

This self-paced track is optimized for individual software developers, AI practitioners, and cloud architects working autonomously through the 50-module Google ADK 2.0 curriculum. Each module features clear conceptual theory, active coding challenge labs with solution vaults, interactive Socratic Knowledge checks, and unit tests.

---

## 📊 Module Breakdown & Self-Study Estimates

### 🌱 Part 1: Foundations (~4.5 Hours / 275 min)
| Module | Complexity | Estimated Time | Focus |
| :--- | :---: | :---: | :--- |
| 📖 [Module 01: Introduction to AI Agents & Google ADK](./training/module01-intro-to-ai-agents/) | Low | 35 min | Agent loop fundamentals & ADK 2.0 concepts |
| 📖 [Module 02: Setting Up Your Environment (ADK 2.0)](./training/module02-environment-setup/) | Medium | 40 min | `uv`, `google-adk`, `agents-cli`, environment variables |
| 📖 [Module 03: Your First Agent: Echo Agent](./training/module03-first-agent-echo/) | Low | 35 min | `Agent` constructor & minimal run loop |
| 📖 [Module 04: Core Agent Concepts & Deep Dive](./training/module04-agent-deep-dive/) | Low | 30 min | `Agent` system instructions & Pydantic `output_schema` |
| 📖 [Module 05: Model Configuration & LiteLLM](./training/module05-multi-model-litellm/) | Medium | 30 min | Multi-model routing and provider fallbacks |
| 📖 [Module 06: Running & Interacting with Agents](./training/module06-running-agents/) | Medium | 30 min | Interactive web UI (`adk web`) & CLI REPL |
| 📖 [Module 07: Programmatic Execution: Apps & Runners](./training/module07-programmatic-execution/) | Medium | 35 min | Python integration with `InMemoryRunner` |
| 📖 [Module 08: Multimodal & Image Processing 📸](./training/module08-multimodal-and-images/) | High | 40 min | Multimodal vision tasks with `gemini-3.8-flash` |

---

### 🛠️ Part 2: Tools & Capabilities (~4.7 Hours / 285 min)
| Module | Complexity | Estimated Time | Focus |
| :--- | :---: | :---: | :--- |
| 🛠️ [Module 09: Introduction to Tools](./training/module09-intro-to-tools/) | Medium | 35 min | Tool declaration & JSON schema mapping |
| 🛠️ [Module 10: Custom Function Tools](./training/module10-intro-custom-function-tools/) | High | 45 min | Python function tools, type hints, error handling |
| 🛠️ [Module 11: Stateful Tools & ToolContext](./training/module11-advanced-function-tools/) | High | 40 min | Accessing session context & mutating state |
| 🛠️ [Module 12: Enterprise Integration with OpenAPI](./training/module12-openapi-tools/) | High | 35 min | Generating tools from OpenAPI / Swagger specs |
| 🛠️ [Module 13: Built-in Tools & Grounding](./training/module13-built-in-tools-grounding/) | Medium | 30 min | Google Search grounding for fresh knowledge |
| 🛠️ [Module 14: Actions & Human-in-the-Loop (HITL)](./training/module14-tool-context/) | High | 40 min | `require_confirmation=True` approval workflows & sensitive actions |
| 🛠️ [Module 15: Custom Persistence with Firestore](./training/module15-firestore-persistence/) | High | 30 min | NoSQL database session storage |
| 🛠️ [Module 16: Integrating Third-Party Tools](./training/module16-third-party-tools/) | Medium | 30 min | Ecosystem interoperability |

---

### 🤝 Part 3: Multi-Agent Systems (~4.75 Hours / 285 min)
| Module | Complexity | Estimated Time | Focus |
| :--- | :---: | :---: | :--- |
| 🤖 [Module 17: Introduction to MAS](./training/module17-intro-to-multi-agent-systems/) | Low | 25 min | Multi-agent architectures & `sub_agents` delegation |
| 🤖 [Module 18: Collaborative Teams (Modes & Handoffs)](./training/module18-collaborative-teams/) | Medium | 45 min | Collaboration modes (`chat`, `single_turn`, `task`) |
| 🤖 [Module 19: Static Workflows (Linear & Parallel)](./training/module19-static-orchestration/) | Medium | 40 min | Deterministic `Workflow` pipelines & `JoinNode` |
| 🤖 [Module 20: Dynamic Workflows (@node)](./training/module20-dynamic-orchestration/) | High | 40 min | Programmable `@node` orchestration & `ctx.run_node()` |
| 🤖 [Module 21: Structured Routing (Dict Edges)](./training/module21-structured-routing/) | Medium-High | 30 min | Dictionary router edges & `ctx.route` |
| 🤖 [Module 22: Cyclic Workflows (Self-Correction)](./training/module22-cyclic-workflows/) | High | 40 min | Bounded Python iteration loops & evaluator agents |
| 🤖 [Module 23: Distributed Graphs (A2A & External)](./training/module23-distributed-graphs/) | High | 50 min | Distributed A2A (`to_a2a`, `RemoteA2aAgent`) & `AgentTool` |
| 🏁 [Module 24: MAS Architecture Milestone](./training/module24-mas-knowledge-milestone/) | Low | 15 min | Multi-agent architecture synthesis |

---

### 🏭 Part 4: Production Readiness (~3.9 Hours / 235 min)
| Module | Complexity | Estimated Time | Focus |
| :--- | :---: | :---: | :--- |
| 🧠 [Module 25: State & Memory Management](./training/module25-state-and-memory/) | Medium | 35 min | Session stores, memory rewind, state lifecycle |
| 📦 [Module 26: Handling Files with Artifacts](./training/module26-artifacts/) | Medium | 40 min | Reading & generating files with agents |
| 🏭 [Module 27: Evaluating Agent Performance](./training/module27-evaluation/) | Medium-High | 50 min | `adk eval`, trajectory scoring, LLM judge |
| 🛡️ [Module 28: Callbacks & Node-Level Guardrails](./training/module28-callbacks/) | High | 40 min | Pre/Post execution interceptors & response caching |
| 🦺 [Module 29: Responsible AI (RAI) & Safety Plugins](./training/module29-rai-safety-plugins/) | Medium | 35 min | `BasePlugin`, PII redaction & prompt injection guardrails |
| 🏭 [Module 30: Observability & Tracing Plugins](./training/module30-observability/) | High | 35 min | Cloud Trace, OpenTelemetry & turn logging |

---

### 🔌 Part 5: MCP & Streaming UI (~2.7 Hours / 160 min)
| Module | Complexity | Estimated Time | Focus |
| :--- | :---: | :---: | :--- |
| 🔌 [Module 31: Introduction to MCP & Stateful Tools](./training/module31-intro-to-mcp/) | High | 40 min | Model Context Protocol architecture |
| 🔌 [Module 32: Building Custom MCP Tools](./training/module32-building-mcp-tools/) | High | 40 min | Authoring `FastMCP` & `lowlevel.Server` MCP providers |
| 🔌 [Module 33: Introduction to UI Integration](./training/module33-ui-integration-intro/) | High | 35 min | Frontend chat integration |
| 🔌 [Module 34: Building Custom Streaming Clients](./training/module34-custom-streaming-client/) | High | 45 min | `SSE` (`/run_sse`) & `gemini-3.8-live` `/run_live` WebSockets |

---

### 🚀 Part 6: Enterprise AgentOps with Google Agents CLI (~3.5 Hours / 210 min)
| Module | Complexity | Estimated Time | Focus |
| :--- | :---: | :---: | :--- |
| 🚀 [Module 35: Spec-Driven AgentOps, Coding Skills & Scaffolding](./training/module35-agents-cli-spec-and-scaffolding/) | Medium | 50 min | `.agents-cli-spec.md`, coding skills, `scaffold create --prototype` & A2A |
| 🧪 [Module 36: The Quality Flywheel — GenAI Eval, Simulation & GEPA](./training/module36-agents-cli-eval-and-gepa/) | High | 60 min | `EvaluationDataset`, `eval dataset synthesize`, failure clustering & GEPA |
| 🧩 [Module 37: CLI Extensions, Polyglot Templates & GitOps CI/CD](./training/module37-agents-cli-extensions-and-cicd/) | High | 55 min | `agents-cli-extension/v1alpha1`, `deploy` override gates & GitOps |
| 📊 [Module 38: Cloud Telemetry, BigQuery Analytics & Cost Control](./training/module38-agents-cli-observability-and-cost/) | Medium-High | 45 min | 2-tier `NO_CONTENT` telemetry, BigQuery `v_llm_response` & FinOps cost levers |

---

### ☁️ Part 7: Cloud Runtimes & Enterprise (~4.3 Hours / 260 min)
| Module | Complexity | Estimated Time | Focus |
| :--- | :---: | :---: | :--- |
| ☁️ [Module 39: Production Deployment Strategies & Identity](./training/module39-production-deployment-strategies/) | Medium | 30 min | Runtime decision matrix, `Agent Identity` & `--dry-run` audits |
| ☁️ [Module 40: Deployment to Cloud Run](./training/module40-deployment-cloud-run/) | High | 35 min | Containerization & Cloud Run service |
| ☁️ [Module 41: Deployment to GKE](./training/module41-deployment-gke/) | High | 60 min | GKE Autopilot & Kubernetes deployments |
| ☁️ [Module 42: Deploying MCP Server to Cloud Run](./training/module42-deploying-mcp-server-cloud-run/) | High | 70 min | Production remote MCP microservices |
| ☁️ [Module 43: Deploying to Agent Runtime](./training/module43-deployment-agent-runtime/) | High | 50 min | Container-based `agents-cli deploy` to Agent Runtime |
| ☁️ [Module 44: Gemini Enterprise Publishing](./training/module44-gemini-enterprise/) | Low | 15 min | Enterprise registry publishing |

---

### 🏆 Part 8: Capstones & Best Practices (~5.4 Hours / 325 min)
| Module | Complexity | Estimated Time | Focus |
| :--- | :---: | :---: | :--- |
| 🏆 [Module 45: Production Best Practices & Patterns](./training/module45-best-practices/) | High | 35 min | Enterprise checklist & reliability |
| 🔌 [Module 46: ADK Plugins Deep Dive](./training/module46-plugins/) | High | 35 min | Plugin architecture & extension points |
| 🎓 [Module 47: Agent Skills](./training/module47-agent-skills/) | High | 35 min | `SkillToolset` 3-level progressive disclosure & composable skills |
| 📐 [Module 48: Spec-Driven Development & Gated Architect Agents](./training/module48-spec-driven-development/) | High | 35 min | Capability Map DAGs, turn-boundary HITL gates & Spec-as-Eval |
| 🏆 [Module 49: Advanced Personalized Shopping Agent](./training/module49-advanced-personalized-shopping-agent/) | High | 85 min | Multi-Agent E-Commerce Capstone |
| 🎯 [Module 50: Aegis Incident Response Capstone](./training/module50-advanced-capstone-aegis-incident-response/) | High | 100 min | SRE Incident Management MAS Capstone |

---

## 💡 Recommended Self-Study Strategy
1. **Interactive Self-Assessment:** Complete the 3 Socratic Questions at the end of each module's Theory section before attempting the challenge lab.
2. **Hands-On Coding:** Write your solutions in the `lab.md` files; use the `<SolutionVault>` unlock only after attempting the challenge.
3. **Run Local Tests:** Validate your agent implementations locally using `pytest` and interactive debugging with `adk web` (launched from parent directory).
