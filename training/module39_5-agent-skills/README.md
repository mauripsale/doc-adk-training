---
sidebar_position: 39.5
title: "Module 39.5: Agent Skills"
pagination_label: "Module 39.5: Agent Skills — 📖 Theory & Overview"
---

# Module 39.5: Enhancing Agents with Skills

![Autonomous Agent Skills & Dynamic On-Demand Capabilities Banner (Light)](img/hero-light.webp#gh-light-mode-only)
![Autonomous Agent Skills & Dynamic On-Demand Capabilities Banner (Dark)](img/hero-dark.webp#gh-dark-mode-only)

## Theory

### What is a Skill?

You've learned how to give agents basic tools (like calculators or weather APIs) to extend their capabilities. But what happens when an agent needs to perform a highly complex, domain-specific task? 

A **Skill** is a self-contained package that provides an agent with specialized procedural knowledge. Think of it as an "onboarding manual" for a specific job. While a basic tool is just a function, a Skill bundles together:

1.  **Instructions (`SKILL.md`):** High-level guidance on *when* and *how* to perform the task.
2.  **References (`references/`):** Domain-specific documentation (e.g., schemas, style guides) that the agent can read *if* it needs it.
3.  **Scripts (`scripts/`):** Executable code for tasks that require deterministic reliability (e.g., a Python script to parse a complex PDF, rather than trusting the LLM to write the code from scratch).
4.  **Tools (`additional_tools`):** The standard Python functions the skill relies on.

### The Problem: Context Window Bloat

If you put the instructions, schemas, and logic for every possible task directly into your agent's system prompt, you will quickly exhaust the LLM's context window. This makes the agent slow, expensive, and easily confused.

### The Solution: Progressive Disclosure

![Agent Skill Resolution & Execution Pipeline Architecture (Light)](img/agent-skill-resolution-pipeline-light.webp#gh-light-mode-only)
![Agent Skill Resolution & Execution Pipeline Architecture (Dark)](img/agent-skill-resolution-pipeline-dark.webp#gh-dark-mode-only)
*Figure: Progressive disclosure pipeline: skill discovery, sandboxed execution, and memory synthesis.*

Skills solve this through **Progressive Disclosure**:
1.  The agent is only given the name and a short description of the Skill.
2.  If the user's request matches the description, the agent *activates* the Skill.
3.  Only then are the instructions (`SKILL.md`) loaded into the context window.
4.  If the instructions say to read a specific reference file, the agent uses a tool to read just that file.

This keeps the main agent incredibly lightweight, loading heavy documentation only precisely when needed.

### Using Skills in the ADK

In the modern ADK, Skills are managed using the `SkillToolset`. Note that as of ADK 2.0, the Skills feature is still marked **experimental** in the official documentation — the core API you'll use here (`load_skill_from_dir`, `SkillToolset`) is stable enough for this course, but expect it to keep evolving.

```python
import pathlib
from google.adk.agents import Agent
from google.adk.skills import load_skill_from_dir
from google.adk.tools.skill_toolset import SkillToolset
from google.adk.code_executors.unsafe_local_code_executor import UnsafeLocalCodeExecutor

# 1. Load a skill from a local directory
weather_skill = load_skill_from_dir(
    pathlib.Path(__file__).parent / "skills" / "weather-skill"
)

# 2. Create a Toolset to manage the skills and any extra tools they need
# WARNING: UnsafeLocalCodeExecutor allows the agent to run the scripts/ folder
# locally. Do not use in untrusted production environments!
my_skill_toolset = SkillToolset(
    skills=[weather_skill],
    additional_tools=[get_current_humidity_tool], 
    code_executor=UnsafeLocalCodeExecutor(),
)

# 3. Give the entire toolset to the Agent
agent = Agent(
    model="gemini-3.8-flash",
    name="skill_user_agent",
    description="An agent that can use specialized skills.",
    tools=[my_skill_toolset]
)
```

**Production Alternative**: `UnsafeLocalCodeExecutor` is for learning only. For production, ADK offers sandboxed executors that isolate execution outside your own process — e.g. `GkeCodeExecutor` (runs code in a dedicated GKE pod) or `AgentEngineSandboxCodeExecutor` (a managed sandbox on Agent Runtime). Both require their respective infrastructure already provisioned, so they're mentioned here as a pointer rather than a lab exercise.

### The Structure of a Skill Directory

When you use `load_skill_from_dir`, the ADK expects a specific directory layout:

```text
my-skill/
├── SKILL.md           <-- Required: YAML frontmatter (name/desc) + Markdown body
├── scripts/           <-- Optional: Executable code (Python, Bash, etc.)
├── references/        <-- Optional: Documentation for the agent to read
└── assets/            <-- Optional: Files used in the output (templates, etc.)
```

The skill's frontmatter `name` must be lowercase kebab-case (letters, digits, hyphens — no underscores) and match its containing directory name exactly, or `load_skill_from_dir` will reject it.

### Going Further: The Skill Registry (Preview)

Everything above loads skills from your local filesystem — fine for a handful of skills you wrote yourself. In an enterprise setting with hundreds or thousands of skills shared across teams, ADK offers a **Skill Registry** (currently a Preview feature) that lets an agent discover and load skills on demand from a remote catalog instead of bundling them all upfront.

You connect it by passing a registry (e.g. `GCPSkillRegistry` from `google.adk.integrations.skill_registry`) to your `SkillToolset`. ADK then automatically injects two extra tools for the agent: `search_skills(query)` to find relevant skills semantically, and `load_skill(skill_name)` to pull one in only when needed — the same Progressive Disclosure idea, just applied to a catalog instead of a local folder. Locally loaded skills always take priority over registry ones with the same name. This is beyond the scope of this lab, but worth knowing about if you're designing a skill strategy for a larger organization.

### Runtime Agent Skills vs. Coding-Agent Dev Skills (`agents-cli setup`)

Because both ecosystems use `SKILL.md` folders with Progressive Disclosure, engineers frequently ask how **ADK Runtime Skills** (this module) differ from the **Coding-Agent Dev Skills** installed via `agents-cli setup` in **Module 30.1**. Keep the two planes cleanly separated:

| Dimension | Runtime Agent Skills (`SkillToolset` — Module 39.5) | Coding-Agent Dev Skills (`agents-cli setup` — Module 30.1) |
| :--- | :--- | :--- |
| **Who reads `SKILL.md`?** | **Your deployed ADK `Agent`** at runtime while serving end-user requests. | **Your IDE coding assistant** (Gemini CLI, Antigravity, Claude Code, Cursor) at development time while helping *you* write code. |
| **How is it wired?** | Loaded in Python via `load_skill_from_dir()` or `GCPSkillRegistry` and passed into `Agent(tools=[SkillToolset(...)])`. | Synced into `.gemini/skills/`, `.claude/skills/`, or `.agents/skills/` via `agents-cli setup`. |
| **What problem does it solve?** | Teaches your production agent domain SOPs, customer workflows, and sandboxed helper scripts without bloating its base `instruction`. | Teaches your coding assistant current `agents-cli` flags, ADK 2.0 idioms, Terraform patterns, and eval schemas so it doesn't hallucinate deprecated APIs. |
| **Ships inside your Docker image?** | **Yes** — bundled with `app/` (or fetched dynamically from `GCPSkillRegistry`). | **No** — developer workstation / repo authoring guidance only. |

### Key Takeaways
- **Skills** are modular packages containing instructions, references, and scripts to teach an agent complex domain knowledge.
- They prevent context bloat via **Progressive Disclosure**—loading detailed instructions only when the skill is activated.
- In ADK 2.0, you load runtime skills from a directory using `load_skill_from_dir()` and bundle them inside a `SkillToolset` (distinct from developer-IDE skills synced via `agents-cli setup` in Module 30.1).

---

### Up Next: Governing Architecture with Skills (`Module 39.6`)

Now that you know how to package procedural expertise inside `SkillToolset`, **[Module 39.6: Spec-Driven Development & Gated Architect Agents](../module39_6-spec-driven-development/)** elevates Skills from simple response templates into **human-gated architectural governance**—combining `metadata.adk_additional_tools`, acyclic Capability Maps, and turn-boundary HITL locks to pre-architect the **Module 40 Aegis SecOps Capstone**.