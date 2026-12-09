---
sidebar_position: 48
title: "Module 48: Spec-Driven Development & Gated Architect Agents"
pagination_label: "Module 48: Spec-Driven Development — 📖 Theory & Overview"
---

# Module 48: Spec-Driven Development: Blueprint Before Code

![Spec-Driven Development & Gated Architect Agents Banner (Light)](img/hero-light.webp#gh-light-mode-only)

![Spec-Driven Development & Gated Architect Agents Banner (Dark)](img/hero-dark.webp#gh-dark-mode-only)

*Figure: The core idea of Spec-Driven Development — agree on a short, clear blueprint (`SPEC.md`) and get a human green light before writing code.*

## Theory

### 1. What Is Spec-Driven Development (and Why "Vibe Coding" Fails)?

In **[Module 47: Agent Skills](../module47-agent-skills/)**, you learned how to package reusable playbooks with `SkillToolset`. Next come our two Part 8 capstones: **[Module 49: Personalized Shopping Agent Capstone](../module49-advanced-personalized-shopping-agent/)** and **[Module 50: Aegis Incident Response Capstone](../module50-advanced-capstone-aegis-incident-response/)**, where you will build a complete three-agent security platform (**Aegis**).

When developers build big systems with AI coding assistants today, most fall into **"vibe coding"**—typing a short, vague prompt (*"Build me a SecOps incident response system"*) and letting the AI generate hundreds of lines of Python right away. Three problems almost always follow:

1. **Hidden Guessing:** Whenever your prompt leaves out a detail (which database to use, how agents talk to each other, which data is private), the AI silently invents twenty choices inside your code.
2. **Tangled Pieces:** Without clear boundaries upfront, Agent A calls Agent B while Agent B calls Agent A back—creating a circular knot you cannot test one piece at a time.
3. **No Clear Finish Line:** When requirements only exist inside a long chat thread, nobody knows what *"done"* actually means.

**Spec-Driven Development (SDD)** fixes this with one simple rule: **write a short, structured specification (`SPEC.md`) first, review it as a human, and only start coding after you approve it.** Code without a spec is guessing.

#### When to Use SDD (and When to Skip It!)

SDD is **not** corporate paperwork—scale the spec to the size of the job, and skip it completely on tiny fixes:

| Everyday Situation | Use SDD? | What to Write |
| :--- | :--- | :--- |
| **Fixing a typo, log message, or 1-line bug** | **No — Skip SDD!** | Just fix the line and run your tests. |
| **Small, clear feature (`1–2` files)** | **Yes — Mini Spec** | A 10-line `SPEC.md` listing the goal, rules, and how to test it. |
| **Vague request or multi-file change (`> 30 min`)** | **Yes — Full `SPEC.md`** | List your assumptions, fill out the 6 short sections, and wait for approval. |
| **Big request bundling several separate agents** | **Yes — Step 0 Map + `SPEC.md`** | Write a 5-line **Capability Map** table first, then one clean spec per piece. |

---

### 2. How You Do SDD: Four Simple Steps + The Mandatory Human Stop Gate

Spec-Driven Development always follows the same **four-step flow**, guarded by a **mandatory human approval stop** right after Step 1:

![Spec-Driven Gated Workflow & Spec-as-Eval Pipeline (Light)](img/sdd-gated-pipeline-light.webp#gh-light-mode-only)

![Spec-Driven Gated Workflow & Spec-as-Eval Pipeline (Dark)](img/sdd-gated-pipeline-dark.webp#gh-dark-mode-only)

*Figure: Every step pauses for human review—especially the mandatory stop right after saving `SPEC.md`.*

| Step | File Created | What Happens (in Plain Words) |
| :--- | :--- | :--- |
| **Step 0: Map the Pieces** *(only for big multi-part requests)* | `Capability Map` table | List each separate piece and which piece must be built first—with **zero circular loops**. |
| **Step 1: SPECIFY** | `SPEC.md` | State your assumptions, write the 6 short sections + measurable goals, and **STOP for human approval**. |
| **Step 2: PLAN** | `tasks/plan.md` | Decide the build order, note what can run in parallel, and flag risks. |
| **Step 3: TASKS** | `tasks/todo.md` | Slice the plan into **small tasks (`<= 5` files each)**, each with its own test command. |
| **Step 4: IMPLEMENT** | Code + automated tests | Build and test **one task at a time**, keeping `SPEC.md` updated in Git if plans change. |

#### Step 0 — Phase 0: Scope Check & Acyclic Capability Mapping (For Big Systems Only)

Most everyday tasks describe a single feature—if yours does, skip Step 0 and start right at `SPEC.md`.

Only use a **Capability Map** when one request asks for **several independent pieces at once**—like **Module 50's Aegis security operations (SecOps) system**, which needs a log hunter, a patching advisor, and a central coordinator:

```markdown
# Capability Map: Aegis Incident Response System (AIRS)

| Module id | Target Python Folder (Module 50) | Responsibility | Depends on |
|---|---|---|---|
| threat-intel | `threat_intel_agent/` | Hunt audit logs via log-search (MCP) & mask private IPs | — |
| mitigation-patching | `mitigation_agent/` | Look up standard security patching (NIST/CIS) playbooks | — |
| aegis-orchestrator | `orchestrator_agent/` | Call both specialists & combine their findings | threat-intel, mitigation-patching |

Build order: threat-intel, mitigation-patching → aegis-orchestrator
```

Three common-sense rules keep this map clean:
1. **Short hyphen names (`kebab-case`):** Pick clear IDs like `threat-intel` once and never rename them mid-project (`SPEC-threat-intel.md` maps cleanly to Python folder `threat_intel_agent/`).
2. **One-way arrows only (zero circular loops):** Here, `threat-intel` and `mitigation-patching` depend on nothing, so you can build and test each one on its own before building `aegis-orchestrator`.
3. **Contracts live on the provider:** Because `aegis-orchestrator` depends on `threat-intel`, `SPEC-threat-intel.md` defines the exact input/output format it provides.

---

### 3. Step 1 (`Specify`): Assumptions, Traffic-Light Rules & a Real `SPEC.md`

Before filling out a spec, always do **two quick things**:

1. **Say your assumptions out loud** so your teammate (or user) can correct wrong guesses immediately:
   ```text
   ASSUMPTIONS I'M MAKING:
   1. Specialists run over agent-to-agent (A2A) via AgentTool (call-and-return), not one-way handoffs.
   2. Local classroom runs use simulated IP regex masking and a local MCP server (zero cloud cost).
   3. Every agent uses gemini-3.8-flash on Python 3.10+.
   → Tell me if any of these are wrong before I lock the spec!
   ```
2. **Turn vague wishes into numbers (`Success Criteria`):** Instead of writing *"Make Threat Intel safe and fast,"* write *"Mask 100% of private `10.x` and `192.168.x` IPs, and finish log lookup in at most 2 tool calls."*

Here is what a **complete, real-world `SPEC.md`** looks like—just **six short sections** plus testable **`Success Criteria`**:

```markdown
# Spec: Aegis Threat Intel Agent

## Objective
Help security-team (SOC) analysts hunt login attacks in audit logs without leaking internal private IP addresses.

## Commands
- Run unit tests: `uv run pytest`
- Launch local UI: `uv run adk web`

## Project Structure
- `threat_intel_agent/agent.py` -> ADK agent & IP masking hook
- `tests/test_threat_intel.py`  -> Unit tests for masking and log queries

## Code Style
# One real snippet beats three paragraphs of prose rules!
root_agent = Agent(model="gemini-3.8-flash", name="threat_intel_agent", tools=[...])

## Testing Strategy
Unit tests for deterministic IP masking + ADK eval checks built from Success Criteria.

## Boundaries
- Always: Mask internal 10.x.x.x and 192.168.x.x IPs before returning results
- Ask first: Adding new Python (PyPI) packages or changing audit-log schemas
- Never: Commit API keys or push directly to main

## Success Criteria
- Masks 100% of 10.x.x.x and 192.168.x.x addresses as `[REDACTED_INTERNAL_IP]`
- Finishes each incident log investigation in at most 2 log-search (MCP) tool calls
```

**🛑 The Golden Stop Rule:** As soon as `SPEC.md` is saved, **STOP YOUR TURN IMMEDIATELY**. Summarize the spec, list any open questions, and wait for the human to reply *"Approved."* Never write `SPEC.md` and jump straight into coding in the same turn!

> **💡 How Full SDD (`Module 48`) Relates to `.agents-cli-spec.md` (`Module 35`):** In **[Module 35: Spec-Driven AgentOps & Scaffolding](../module35-agents-cli-spec-and-scaffolding/)**, `.agents-cli-spec.md` was a quick starter card specifically for running `agents-cli create`. **Spec-Driven Development (`Module 48`)** is the universal daily engineering method you can use on *any* codebase—splitting big jobs with a Capability Map, setting **🟢 `Always` / 🟡 `Ask first` / 🔴 `Never`** traffic-light boundaries, stopping for human sign-off, and slicing work into small tasks.

---

### 4. Steps 2–4: Small Tasks (`<= 5` Files), Living Specs & Spec-as-Eval

Once a human approves `SPEC.md`:
- **Step 2 (`tasks/plan.md`):** Write down what gets built first, what can happen in parallel, and any risks.
- **Step 3 (`tasks/todo.md`):** Break the plan into **bite-sized tasks touching at most 5 files each**, where every task states what *"done"* means (`Acceptance`) and the exact command to prove it (`Verify`):
  ```markdown
  - [ ] Task 1: Build private IP masking helper and unit tests
    - Acceptance: Masks 100% of 10.x and 192.168.x IPs in sample logs
    - Verify: `uv run pytest tests/test_ip_masking.py`
    - Files: threat_intel_agent/masking.py, tests/test_ip_masking.py
  ```
- **Step 4 (Implement & Keep `SPEC.md` Alive):** Complete one task at a time. If you discover mid-build that requirements changed, **update `SPEC.md` in Git first**, then update the code! Even better, turn every `## Success Criteria` bullet and `Never:` rule into automated ADK evaluation checks (**Spec-as-Eval** -> `eval_contract.json`) so CI guards your spec automatically.

---

### 5. Enforcing SDD Inside an ADK 2.0 Architect Agent (`SkillToolset` + Turn-Boundary Gate)

In **Lab 48**, you will put this exact workflow inside an **ADK 2.0 Spec-Driven Architect Agent** (`sdd_architect_agent`) using `SkillToolset`. Here are the **three practical ADK 2.0 mechanics** you will wire up:

1. **Unlocking Python Tools When a Skill Loads (`metadata.adk_additional_tools`):**
   In ADK 2.0, `SkillToolset` hides custom Python `additional_tools` until `load_skill('spec-driven-development')` runs—**as long as you list those tool names under `metadata.adk_additional_tools` in `SKILL.md`**:
   ```yaml
   ---
   name: spec-driven-development
   description: Enforces the 4-phase human-gated Spec-Driven Development workflow.
   metadata:
     adk_additional_tools:
       - validate_capability_map
       - save_spec_and_request_approval
       - compile_plan_and_eval_contract
   ---
   ```
2. **Enforcing a Real Human Stop Gate Across Turns (`invocation_id` + `before_agent_callback`):**
   Prompt text alone cannot stop an eager LLM from calling `save_spec` and `compile_plan` in the very same turn—and if you put an `approve_spec()` tool inside `additional_tools`, the LLM can call `approve_spec()` itself! Instead:
   - `save_spec_and_request_approval` sets `sdd_spec_status = "PENDING_HUMAN_APPROVAL"`, saves compact pre-parsed `sdd_spec_rubrics` (`< 1 KB` in `Session.state`), and records `sdd_spec_invocation_id = tool_context.invocation_id`.
   - **No `approve_spec` tool is given to the LLM.** Only `before_agent_callback` (`unlock_gate_on_human_approval`) checks the human's message on a **later turn** (`invocation_id != sdd_spec_invocation_id`), unlocking `APPROVED` on clear sign-offs like *"No issues, I approve!"* while staying locked on questions or negations like *"I do **not** approve yet."*
3. **Dynamic Tool Progressive Disclosure (`SkillDiscoveryMode.EAGER` + `SAFE_SKILL_TOOLS`):**
   Pairing `SkillDiscoveryMode.EAGER` with `tool_filter=SAFE_SKILL_TOOLS` and omitting `code_executor` (`code_executor=None`, plus `_assert_no_symlinks` before loading the skill folder) removes both `run_skill_script` (zero host shell execution!) and redundant `list_skills` schemas—while **Kahn's topological sort** inside `validate_capability_map` verifies zero circular dependencies in $O(V + E)$.

```python
from google.adk.agents import Agent
from google.adk.agents.callback_context import CallbackContext
from google.adk.skills import load_skill_from_dir
from google.adk.tools.skill_toolset import SkillDiscoveryMode, SkillToolset
from google.adk.tools.tool_context import ToolContext

SAFE_SKILL_TOOLS = [
    "load_skill",
    "load_skill_resource",
    "validate_capability_map",
    "save_spec_and_request_approval",
    "compile_plan_and_eval_contract",
]


def save_spec_and_request_approval(spec_markdown: str, tool_context: ToolContext) -> dict:
    """Saves SPEC.md, stores compact rubrics, and locks Phase 2 until the next human turn."""
    tool_context.state["sdd_spec_rubrics"] = {"positive": [...], "negative": [...]}
    tool_context.state["sdd_spec_status"] = "PENDING_HUMAN_APPROVAL"
    tool_context.state["sdd_spec_invocation_id"] = tool_context.invocation_id
    return {"status": "STOP_FOR_HUMAN_REVIEW"}


def unlock_gate_on_human_approval(callback_context: CallbackContext) -> None:
    """Runs at the start of each NEW user turn; unlocks only on unambiguous human approval."""
    saved_inv = callback_context.state.get("sdd_spec_invocation_id")
    if (
        callback_context.state.get("sdd_spec_status") != "PENDING_HUMAN_APPROVAL"
        or not saved_inv
        or callback_context.invocation_id == saved_inv
    ):
        return
    # Starter code pre-supplies BENIGN_NO_RE + APPROVAL_RE + NEGATION_RE for clean sign-off checks!
    ...


def compile_plan_and_eval_contract(plan_md: str, tasks_md: str, tool_context: ToolContext) -> dict:
    """Fails closed (GATE_LOCKED) unless human-approved in a strictly later invocation."""
    spec_inv = tool_context.state.get("sdd_spec_invocation_id")
    if (
        tool_context.state.get("sdd_spec_status") not in {"APPROVED", "PLANNED_AND_COMPILED"}
        or not spec_inv
        or tool_context.invocation_id == spec_inv
    ):
        return {"status": "GATE_LOCKED", "error": "Wait for human approval in a later turn."}
    ...


# Dynamic Tool Progressive Disclosure: EAGER + SAFE_SKILL_TOOLS strips `run_skill_script`
# and redundant `list_skills`, exposing the 3 SDD tools strictly after `load_skill`!
sdd_skill_toolset = SkillToolset(
    skills=[load_skill_from_dir(SKILLS_DIR / "spec-driven-development")],
    additional_tools=[validate_capability_map, save_spec_and_request_approval, compile_plan_and_eval_contract],
    tool_filter=SAFE_SKILL_TOOLS,
    discovery_mode=SkillDiscoveryMode.EAGER,
)
```

---

### Key Takeaways

- **Blueprint Before Code:** Skip specs on 1-line fixes; on real features, a 15-minute `SPEC.md` catches silent AI assumptions before hours of code get written.
- **Four Steps, Human Checkpoints:** Follow `Specify → Plan → Tasks (<= 5 files) → Implement` (preceded by a one-way **Capability Map** when one request bundles multiple agents).
- **Traffic-Light Boundaries & Measurable Goals:** Use **🟢 `Always` / 🟡 `Ask first` / 🔴 `Never`** rules plus concrete `Success Criteria` that turn straight into automated tests (**Spec-as-Eval**).
- **Real Turn Locks in ADK 2.0:** Keep human approval inside `before_agent_callback` on a newer `invocation_id`—never as an LLM-callable tool—and list skill-bound tools under `metadata.adk_additional_tools`.

---

### 🧠 Interactive Knowledge Check

<KnowledgeCheck
  id="m48-spec-driven-development"
  question="You are building an ADK 2.0 Spec-Driven Architect Agent that must stop after saving SPEC.md and wait for human sign-off before generating tasks/plan.md. Why should approval state transitions live inside before_agent_callback paired with an invocation_id check rather than inside a standard FunctionTool in additional_tools?"
  options={[
    "Because a model given an approve_spec tool in additional_tools can call save_spec and approve_spec in one turn, bypassing human review entirely",
    "Because ADK 2.0 ToolContext.state stays strictly read-only inside FunctionTool calls and raises ValidationError unless mutated by a callback hook",
    "Because SkillToolset automatically drops every Python tool in additional_tools whenever load_skill_from_dir detects a local references directory",
    "Because InMemorySessionService wipes every session state key lacking a temp prefix at turn end unless refreshed inside before_agent_callback"
  ]}
  correctIndex={0}
  hint="Consider what tools the LLM itself is allowed to call within a single multi-step tool loop."
  explanation="Anything registered in Agent(tools=[...]) or unlocked via SkillToolset(additional_tools=[...]) is callable by the model itself during its reasoning loop. Keeping approval transitions out of the tool list and checking callback_context.invocation_id != sdd_spec_invocation_id inside before_agent_callback guarantees only a subsequent human turn can unlock Phase 2."
/>

<details>
<summary><b>1. Why must a Step 0 Capability Map forbid circular dependencies between pieces?</b></summary>

If <code>threat-intel</code> depends on <code>mitigation-patching</code> while <code>mitigation-patching</code> depends on <code>threat-intel</code>, neither agent can be specified, unit-tested, or deployed first on its own. A circle means either the two pieces belong in one module or a shared data format should be extracted into a base module first.
</details>

<details>
<summary><b>2. What happens in ADK 2.0 if you pass Python functions to <code>SkillToolset(additional_tools=[...])</code> without listing them under <code>metadata.adk_additional_tools</code> in <code>SKILL.md</code>?</b></summary>

<code>SkillToolset</code> unlocks <code>additional_tools</code> only when their names appear under <code>metadata.adk_additional_tools</code> in the activated skill's YAML header. If you forget that list, calling <code>load_skill('spec-driven-development')</code> loads the Markdown text, but your custom Python tools stay invisible to the model!
</details>

<details>
<summary><b>3. Why is writing <code>SPEC.md</code> after finishing the code NOT Spec-Driven Development?</b></summary>

Writing a document after the code already exists only describes whatever choices the AI happened to improvise. Writing <code>SPEC.md</code> <i>first</i>—and pausing for human approval—catches wrong assumptions while changing your mind still costs deleting two lines of text instead of rewriting ten files.
</details>
