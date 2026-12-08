# 🎓 Google ADK Training: From Zero to Hero 🚀

[![Open in GitHub Codespaces](https://github.com/codespaces/badge.svg)](https://codespaces.new/mauripsale/doc-adk-training?quickstart=1)
[![Open in Cloud Shell](https://gstatic.com/cloudssh/images/open-btn.svg)](https://shell.cloud.google.com/cloudshell/editor?cloudshell_git_repo=https://github.com/mauripsale/doc-adk-training.git&cloudshell_tutorial=tutorial.md)

Welcome! This repository contains a comprehensive, multi-module training course for the **Google Agent Development Kit (ADK)**. Through a series of hands-on modules, you will learn the core and advanced concepts of the ADK to build, test, deploy, and observe your own AI agents.

## 🎯 Our Philosophy: From Zero to Hero

This course was born from a specific need: to create a complete learning path that takes a developer from the foundational concepts of AI agents to building complex, production-ready systems. The goal is to transform you from "Zero" to "Hero" in the world of AI Agent development with the Google ADK, providing not just the theory, but the hands-on practice required to become confident and proficient.

## ✍️ About the Author

This course was created and is maintained by [**Maurizio Ipsale**](https://www.linkedin.com/in/maurizioipsale/), a Google Cloud Authorized Trainer and Google Developer Expert (GDE) in AI and Cloud. This project stems from a passion for empowering developers with the skills needed to build the next generation of AI agents.

## 🚧 Project Status 🚧

**Current Version:** `v2.0.0` 🎉

This repository is now a **fully interactive, gamified Learning Management Platform & Training Course** for the Google Agent Development Kit (ADK), covering the complete ADK 2.0 curriculum across 50 modules in 8 architectural parts — from your first agent to distributed multi-agent systems, Enterprise AgentOps with `google-agents-cli`, Spec-Driven Development, Cloud Runtimes, and full AgentOps observability.

We continue to refine and expand the material as the ADK evolves. Your feedback and contributions are highly encouraged! If you find an issue or have a suggestion, please [open an issue on GitHub](https://github.com/mauripsale/doc-adk-training/issues).

### 🚀 What's New in `v2.0.0` (Major Platform Release):
*   🧠 **Interactive In-Doc Knowledge Checks (`KnowledgeCheck`):** Embedded concept quizzes with Socratic feedback, misconception breakdowns, guided hints, dynamic option shuffling (Fisher-Yates), and reflection cooldowns to prevent brute-forcing.
*   🏆 **Student Progress Tracker & Gated Completion:** Real-time completion tracking with interactive checklist drawer in the navbar, multi-tab sync, and atomic progress reset engine.
*   📜 **Official Student Completion Certificate:** In-app verification modal and instant vector/canvas PDF export with custom learner name, date, verification ID, and credential checklist.
*   🔒 **Interactive Solution Vault (`SolutionVault`):** Socratic mastery-gated solution reveals with fast completion prompt, dedicated workshop facilitator support, and WCAG AAA high-contrast light mode styling.
*   🔍 **Instant Offline Local Search:** Integrated full-text offline search bar across all 50 modules powered by `@easyops-cn/docusaurus-search-local`.
*   🤖 **Automated Student Grader (`adk-student-evaluator`):** Zero-cost empirical verification framework that simulates student lab executions and audits code syntax against real ADK runtimes.
*   ⚡ **Zero-Setup Cloud Onboarding:** 1-click cloud launch buttons for **GitHub Codespaces**, **Google Cloud Shell**, and **VS Code DevContainers** with pre-configured Python 3.11, `uv`, and GCP tooling.
*   ⚡ **Full ADK 2.0 API Alignment:** Comprehensive coverage of Human-in-the-Loop (HITL), Context Caching & Compaction, Session Rewind, Callbacks, and Custom Plugins with zero inline code spoilers in student lab challenges.

---

### Previous Releases:
*   **`v1.0.3`:** ADK 2.4-2.6 coverage, full empirical re-validation pass, module bug fixes (M9, M12, M21, M24, M27, M28, M33).
*   **`v1.0.2`:** ADK 2.6.0 updates (`ManagedAgent`, custom eval metrics, retry plugins).
*   **`v1.0.1`:** Initial documentation alignment pass against modern ADK standards.
*   **`v1.0.0`:** First complete 40-module training curriculum release.

## ⏱️ Time Estimation

This comprehensive training course is designed for both self-service and instructor-led delivery. The estimates below provide a realistic guide for pacing, considering the technical depth and hands-on nature of the labs.

*   🧑‍💻 **Self-Service (SS) Duration:** This estimate reflects the time a motivated individual learner would take to read the theory, complete the labs, and account for a 25% troubleshooting/review factor.
*   👨‍🏫 **Instructor-Led Training (ILT) Duration:** This estimate is tailored for a classroom environment (up to 16 participants) with a net delivery time of 6 hours per day. It includes a 75% buffer for instructor guidance, Q&A, and assisting students during labs, plus a 5-minute transition buffer between modules.

---

## ⏱️ Course Outline

### 🌱 Part 1: Foundations (Modules 1-7)
This part covers the absolute basics of AI agents and the ADK, getting your environment set up and guiding you through building and running your first agents, including multimodal capabilities.

*   📖 **[Module 1: Introduction to AI Agents & Google ADK](./training/module01-intro-to-ai-agents/)** (🧑‍💻 35 min / 👨‍🏫 55 min)
*   📖 **[Module 2: Setting Up Your Development Environment](./training/module02-environment-setup/)** (🧑‍💻 40 min / 👨‍🏫 60 min)
*   📖 **[Module 3: Your First Agent: The "Echo" Agent](./training/module03-first-agent-echo/)** (🧑‍💻 35 min / 👨‍🏫 55 min)
*   📖 **[Module 4: Core Agent Concepts: `LlmAgent` Deep Dive](./training/module04-agent-deep-dive/)** (🧑‍💻 30 min / 👨‍🏫 50 min)
*   📖 **[Module 4.5: Professional Model Configuration, Resiliency & Portability](./training/module04_5-multi-model-litellm/)** (🧑‍💻 30 min / 👨‍🏫 45 min)
*   📖 **[Module 5: Running and Interacting with Agents](./training/module05-running-agents/)** (🧑‍💻 30 min / 👨‍🏫 50 min)
*   📖 **[Module 6: Running an Agent Programmatically](./training/module06-programmatic-execution/)** (🧑‍💻 35 min / 👨‍🏫 55 min)
*   📖 **[Module 7: Multimodal and Images 📸](./training/module07-multimodal-and-images/)** (🧑‍💻 40 min / 👨‍🏫 60 min)

### 🛠️ Part 2: Tools & Capabilities (Modules 8-14)
This part focuses on giving your agents "superpowers" by connecting them to tools, from built-in capabilities to custom functions and third-party libraries.

*   🧰 **[Module 8: Introduction to Tools](./training/module08-intro-to-tools/)** (🧑‍💻 35 min / 👨‍🏫 55 min)
*   🧰 **[Module 9: Intro to Custom Function Tools](./training/module09-intro-custom-function-tools/)** (🧑‍💻 45 min / 👨‍🏫 70 min)
*   🧰 **[Module 10: Stateful Tools & ToolContext](./training/module10-advanced-function-tools/)** (🧑‍💻 40 min / 👨‍🏫 65 min)
*   🧰 **[Module 11: OpenAPI Tools](./training/module11-openapi-tools/)** (🧑‍💻 35 min / 👨‍🏫 55 min)
*   🧰 **[Module 12: Built-in Tools and Grounding](./training/module12-built-in-tools-grounding/)** (🧑‍💻 30 min / 👨‍🏫 45 min)
*   🧰 **[Module 13: Advanced Interactions: Actions & HITL](./training/module13-tool-context/)** (🧑‍💻 40 min / 👨‍🏫 65 min)
*   🧰 **[Module 13.5: Extending ADK - Custom Persistence with Firestore](./training/module13_5-firestore-persistence/)** (🧑‍💻 30 min / 👨‍🏫 45 min)
*   🧰 **[Module 14: Third-Party Tools](./training/module14-third-party-tools/)** (🧑‍💻 30 min / 👨‍🏫 40 min)

### 🤖🤖 Part 3: Multi-Agent Systems (Modules 15-21)
Learn how to go beyond single agents and build complex systems where multiple agents collaborate to solve complex problems using ADK 2.0 Graph-based Workflows.

*   🤝 **[Module 15: Introduction to Multi-Agent Systems](./training/module15-intro-to-multi-agent-systems/)** (🧑‍💻 25 min / 👨‍🏫 40 min)
*   🤝 **[Module 16: Collaborative Teams](./training/module16-collaborative-teams/)** (🧑‍💻 45 min / 👨‍🏫 60 min)
*   🤝 **[Module 17: Static Workflows](./training/module17-static-orchestration/)** (🧑‍💻 40 min / 👨‍🏫 55 min)
*   🤝 **[Module 18: Dynamic Workflows (`@node`)](./training/module18-dynamic-orchestration/)** (🧑‍💻 40 min / 👨‍🏫 60 min)
*   🤝 **[Module 19: Structured Routing](./training/module19-structured-routing/)** (🧑‍💻 30 min / 👨‍🏫 45 min)
*   🤝 **[Module 20: Cyclic Workflows](./training/module20-cyclic-workflows/)** (🧑‍💻 40 min / 👨‍🏫 60 min)
*   🤝 **[Module 21: Distributed Graphs](./training/module21-distributed-graphs/)** (🧑‍💻 50 min / 👨‍🏫 70 min)
*   🏁 **[Module 21.5: MAS Knowledge Milestone](./training/module21_5-mas-knowledge-milestone/)** (🧑‍💻 15 min / 👨‍🏫 25 min)

### 🏭 Part 4: Production Readiness (Modules 22-26)
This part covers the essential features for making your agents robust, observable, and reliable in a production environment.

*   🧠 **[Module 22: State and Memory](./training/module22-state-and-memory/)** (🧑‍💻 35 min / 👨‍🏫 55 min)
*   📦 **[Module 23: Artifacts](./training/module23-artifacts/)** (🧑‍💻 40 min / 👨‍🏫 65 min)
*   🧪 **[Module 24: Evaluation](./training/module24-evaluation/)** (🧑‍💻 50 min / 👨‍🏫 75 min)
*   🛡️ **[Module 25: Callbacks](./training/module25-callbacks/)** (🧑‍💻 40 min / 👨‍🏫 65 min)
*   🦺 **[Module 25.5: Responsible AI (RAI) & Safety Plugins](./training/module25_5-rai-safety-plugins/)** (🧑‍💻 35 min / 👨‍🏫 55 min)
*   📊 **[Module 26: Observability](./training/module26-observability/)** (🧑‍💻 35 min / 👨‍🏫 55 min)

### 🔌 Part 5: Advanced Integrations & UI (Modules 27-30)
This section covers advanced tooling with the Model Context Protocol (MCP) and strategies for integrating your agents with user interfaces.

*   🔗 **[Module 27: Introduction to MCP](./training/module27-intro-to-mcp/)** (🧑‍💻 40 min / 👨‍🏫 65 min)
*   🔗 **[Module 28: Building MCP Tools](./training/module28-building-mcp-tools/)** (🧑‍💻 40 min / 👨‍🏫 65 min)
*   🖼️ **[Module 29: UI Integration Intro](./training/module29-ui-integration-intro/)** (🧑‍💻 35 min / 👨‍🏫 55 min)
*   🖼️ **[Module 30: Custom Streaming Client](./training/module30-custom-streaming-client/)** (🧑‍💻 45 min / 👨‍🏫 65 min)

### 🚀 Part 6: Enterprise AgentOps with Google Agents CLI (Modules 30.1-30.4)
Master the official `google-agents-cli` (`v1.16+`) lifecycle: spec-driven prototype scaffolding, coding-assistant skills, the GenAI Evaluation Quality Flywheel & GEPA prompt optimization, custom CLI extensions & GitOps CI/CD, and privacy-preserving Cloud Telemetry + token FinOps.

*   🚀 **[Module 30.1: Spec-Driven AgentOps, Coding Skills & Scaffolding](./training/module30_1-agents-cli-spec-and-scaffolding/)** (🧑‍💻 50 min / 👨‍🏫 70 min)
*   🧪 **[Module 30.2: The Quality Flywheel — GenAI Eval, User Simulation & GEPA](./training/module30_2-agents-cli-eval-and-gepa/)** (🧑‍💻 60 min / 👨‍🏫 85 min)
*   🧩 **[Module 30.3: CLI Extensions, Polyglot Templates & GitOps CI/CD](./training/module30_3-agents-cli-extensions-and-cicd/)** (🧑‍💻 55 min / 👨‍🏫 75 min)
*   📊 **[Module 30.4: Cloud Telemetry, BigQuery Analytics & Cost Control](./training/module30_4-agents-cli-observability-and-cost/)** (🧑‍💻 45 min / 👨‍🏫 65 min)

### ☁️ Part 7: Cloud Runtimes & Enterprise (Modules 31-36)
Learn how to govern Workload Identity and deploy your containerized agents across Cloud Run, GKE Autopilot, and Agent Runtime, culminating in Gemini Enterprise & Agent Registry fleet governance.

*   🚀 **[Module 31: Production Deployment Strategies & Workload Identity](./training/module31-production-deployment-strategies/)** (🧑‍💻 30 min / 👨‍🏫 45 min)
*   🚀 **[Module 32: Deployment to Cloud Run](./training/module32-deployment-cloud-run/)** (🧑‍💻 35 min / 👨‍🏫 50 min)
*   🚀 **[Module 33: Deployment to GKE](./training/module33-deployment-gke/)** (🧑‍💻 60 min / 👨‍🏫 95 min)
*   🚀 **[Module 34: Deploying an MCP Server to Cloud Run](./training/module34-deploying-mcp-server-cloud-run/)** (🧑‍💻 70 min / 👨‍🏫 105 min)
*   🚀 **[Module 35: Deployment to Agent Runtime](./training/module35-deployment-agent-runtime/)** (🧑‍💻 50 min / 👨‍🏫 75 min)
*   🚀 **[Module 36: Gemini Enterprise](./training/module36-gemini-enterprise/)** (🧑‍💻 15 min / 👨‍🏫 25 min)

### 🏆 Part 8: Capstone Project & Best Practices (Modules 37-40)
Apply everything you've learned in a final capstone project, review essential best practices for building production-ready agents, and explore advanced extensibility patterns like plugins and skills before tackling a full enterprise-grade capstone.

*   ✨ **[Module 37: Advanced Personalized Shopping Agent](./training/module37-advanced-personalized-shopping-agent/)** (🧑‍💻 85 min / 👨‍🏫 120 min)
*   ✨ **[Module 38: Best Practices](./training/module38-best-practices/)** (🧑‍💻 35 min / 👨‍🏫 50 min)
*   🔌 **[Module 39: ADK Plugins](./training/module39-plugins/)** (🧑‍💻 35 min / 👨‍🏫 50 min)
*   🎓 **[Module 39.5: Agent Skills](./training/module39_5-agent-skills/)** (🧑‍💻 35 min / 👨‍🏫 50 min)
*   📐 **[Module 39.6: Spec-Driven Development & Gated Architect Agents](./training/module39_6-spec-driven-development/)** (🧑‍💻 35 min / 👨‍🏫 45 min)
*   🎯 **[Module 40: Advanced Capstone - Aegis Incident Response & AgentOps](./training/module40-advanced-capstone-aegis-incident-response/)** (🧑‍💻 100 min / 👨‍🏫 140 min)

---
## Detailed Timetables

For a detailed breakdown of the time required for each module, please see the following timetables:

*   **[🧑‍💻 Self-Service (SS) Detailed Timetable](./timetable-self-service.md)**
*   **[👨‍🏫 Instructor-Led Classroom (ILC) Detailed Timetable](./timetable-ilt.md)**

---
## 📚 Course Variants

While this repository contains the full, comprehensive "From Zero to Hero" track, we also offer shorter, focused delivery variants for different training needs:

*   **[Variant A: 1-Day Workshop (ILC)](./variant-a-1-day-workshop.md)**: A high-impact, 6-hour workshop focused on building your first tool-powered agent.
*   **[Variant B: Standard 2-Day ILT](./variant-b-2-day-ilt.md)**: A comprehensive 2-day course covering all foundational and key intermediate skills.
---

## ▶️ Getting Started

### ⚡ 1-Click Cloud Workspace (Zero Setup)
Get started immediately without installing Python, Docker, or Google Cloud SDK on your machine:
* [![Open in GitHub Codespaces](https://github.com/codespaces/badge.svg)](https://codespaces.new/mauripsale/doc-adk-training?quickstart=1) — *Launches a full cloud VS Code environment with Python 3.11, `uv`, `gcloud`, and all dependencies pre-installed.*
* [![Open in Cloud Shell](https://gstatic.com/cloudssh/images/open-btn.svg)](https://shell.cloud.google.com/cloudshell/editor?cloudshell_git_repo=https://github.com/mauripsale/doc-adk-training.git) — *Clones and opens the project directly in Google Cloud Shell.*

### 🐳 VS Code DevContainer (Local Docker)
1. Open the repository in [VS Code](https://code.visualstudio.com/) with Docker Desktop running.
2. Click **"Reopen in Container"** when prompted.

### 💻 Standard Local Setup (`uv`)
Before you begin, please ensure you have the following prerequisites installed:
*   Git
*   Python 3.11+
*   A Google Cloud Project with billing enabled
*   The Google Cloud CLI (`gcloud`)

To get started with the course:
1.  **Clone the repository:** `git clone https://github.com/mauripsale/doc-adk-training.git`
2.  **Navigate to the directory:** `cd training`
3.  **Begin with Module 1** and proceed through the modules in order. Each lab builds upon the concepts and code from the previous one.

Happy building!

---

## 🤝 Contributing

Contributions are welcome! If you find an issue, have a suggestion for a new module, or want to improve the existing content, please see our **[Contributing Guidelines](./CONTRIBUTING.md)** to get started.

---

## 📜 Licensing

The documentation and textual content of this training course are licensed under the **Creative Commons Attribution 4.0 International License (CC BY 4.0)**.

Software components, such as the code in the `sample-agents` directory, are licensed under the **Apache License, Version 2.0**. Please see the `LICENSE` file within those directories for full details.

## 🙏 Acknowledgements

This training course was initially inspired by the ADK Training Hub created by Raphael Mansuy. The course has since evolved its own structure and challenge-lab-based pedagogy, with all content originally written and adapted — but we gratefully acknowledge his early influence.
