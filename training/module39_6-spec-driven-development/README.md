---
sidebar_position: 39.6
title: "Module 39.6: Spec-Driven Development & Gated Architect Agents"
pagination_label: "Module 39.6: Spec-Driven Development — 📖 Theory & Overview"
---

# Module 39.6: Spec-Driven Development & Gated Architect Agents

![Spec-Driven Development & Gated Architect Agents Banner (Light)](img/hero-light.webp#gh-light-mode-only)

![Spec-Driven Development & Gated Architect Agents Banner (Dark)](img/hero-dark.webp#gh-dark-mode-only)

*Figure: Spec-Driven Agent Engineering — decomposing complex multi-agent initiatives into an acyclic Capability Map, enforcing human-reviewed specifications with three-tier boundaries, and compiling success criteria into executable ADK 2.0 evaluations.*

## Theory

### 1. Why Code Without a Spec Is Guessing ("Anti-Vibe Coding")

In **[Module 39.5: Agent Skills](../module39_5-agent-skills/)**, you learned how **ADK Agent Skills** (`SkillToolset` + `load_skill_from_dir`) package reusable procedural playbooks with Progressive Disclosure. Next, in **[Module 40: Aegis Incident Response Capstone](../module40-advanced-capstone-aegis-incident-response/)**, you will build the **Aegis Incident Response System (AIRS)**—a distributed multi-agent SecOps platform uniting A2A specialists, MCP servers, and AgentOps hooks.

Between knowing *how* to code an agent and shipping a complex multi-agent platform lies the biggest failure mode in modern AI engineering: **"vibe coding."** When an engineer hands a vague requirement (*"Build me a SecOps incident response swarm"*) directly to an AI coding assistant—or jumps straight into writing `agent.py`—three predictable failures occur:

1. **Silent Assumption Drift:** Unstated choices (session store, A2A call-and-return vs. `sub_agents` handoff, IP-masking rules, cloud runtime) get improvised invisibly inside hundreds of lines of generated Python.
2. **Circular Multi-Agent Coupling:** Without upfront module boundaries, `threat_intel_agent` ends up calling `mitigation_agent` while `mitigation_agent` calls `threat_intel_agent` back, creating brittle cyclic dependencies that cannot be tested or deployed independently.
3. **Untestable "Done" Criteria:** When requirements live only in chat history, neither your coding assistant nor your ADK evaluation suite has an objective contract defining what *must* happen and what *must never* happen.

**Spec-Driven Development (SDD)** eliminates vibe coding by making a structured, version-controlled specification (`SPEC.md`) the shared source of truth between the human engineer and the AI agent *before* a single line of implementation code is written.

#### Architectural Compass: When to Use SDD vs. When to Skip It

| Engineering Scenario | Apply Spec-Driven Development? | Right-Sized Artifact |
| :--- | :--- | :--- |
| **New multi-agent system or major feature** (`> 30 min` effort) | **Yes — Full SDD (`Phase 0 → Phase 4`)** | `Capability Map` (if multi-module) + 6-area `SPEC.md` + `tasks/plan.md` & `tasks/todo.md`. |
| **Ambiguous business request or cross-file refactor** | **Yes — Phase 1 `SPEC.md` first** | Surface `ASSUMPTIONS`, reframe vague goals into measurable `Success Criteria`, and pause for approval. |
| **Small, well-understood feature (`1–2` files)** | **Lightweight SDD** | A concise 10-line `SPEC.md` pinning `Objective`, `Boundaries`, and `Success Criteria`. |
| **Single-line bug fix, typo, or unambiguous config tweak** | **Skip SDD** | Fix directly and run existing unit/eval suites—ceremony without ambiguity adds zero value. |

---

### 2. The Gated SDD Lifecycle (`Phase 0` through `Phase 4`)

Spec-Driven Development is a **human-gated state machine**. Neither a developer's coding assistant nor an autonomous ADK Architect Agent may advance to the next phase until a human reviews and approves the current gate:

![Spec-Driven Gated Workflow & Spec-as-Eval Pipeline (Light)](img/sdd-gated-pipeline-light.webp#gh-light-mode-only)

![Spec-Driven Gated Workflow & Spec-as-Eval Pipeline (Dark)](img/sdd-gated-pipeline-dark.webp#gh-dark-mode-only)

*Figure: The four human-gated phases of Spec-Driven Development preceded by Phase 0 Capability Mapping.*

| SDD Phase | Artifact Written | Mandatory Human Gate Condition |
| :--- | :--- | :--- |
| **Phase 0: Scope Check** *(multi-capability only)* | `Capability Map` table + topological build order | Reviewer verifies kebab-case module IDs and **acyclic DAG** direction before any spec is written. |
| **Phase 1: Specify** | `SPEC.md` (or `SPEC-<module-id>.md`) | Agent surfaces `ASSUMPTIONS`, saves all 6 areas + `Success Criteria`, and **stops its turn immediately**. |
| **Phase 2: Plan** | `tasks/plan.md` | Reviewer approves component build order, parallel tracks, and risk mitigations. |
| **Phase 3: Tasks** | `tasks/todo.md` (`<= 5` files/task) | Every vertical slice specifies `Acceptance`, `Verify` command, and `Files`. |
| **Phase 4: Implement** | Source + tests + `eval_contract.json` | Incremental TDD + **Spec-as-Eval** rubrics enforced in CI on every commit. |

#### Phase 0: Scope Check & Acyclic Capability Mapping

Most feature requests describe a single capability—in that case, skip Phase 0 and go straight to **Specify**. However, when a single prompt bundles **multiple independently testable capabilities** (such as the upcoming **Module 40 Aegis SecOps Capstone**), writing one monolithic spec forces every downstream task to reason over the entire system at once.

Instead, propose a compact **Capability Map** first:

```markdown
# Capability Map: Aegis Incident Response System (AIRS)

| Module id | Target Python Package (Module 40) | Responsibility | Depends on |
|---|---|---|---|
| threat-intel | `threat_intel_agent/` | MCP audit-log hunting & RFC-1918 IP masking | — |
| mitigation-patching | `mitigation_agent/` | CIS/NIST playbook lookup & advisory generation | — |
| aegis-orchestrator | `orchestrator_agent/` | A2A call-and-return dispatch & unified SOC synthesis | threat-intel, mitigation-patching |

Build order: threat-intel, mitigation-patching → aegis-orchestrator
```

Every Capability Map enforces **three structural invariants**:
1. **Stable kebab-case module IDs (`^[a-z0-9]+(?:-[a-z0-9]+)*$`):** Capability IDs use kebab-case (`SPEC-threat-intel.md`), while their corresponding Python packages use snake_case (`threat_intel_agent/`).
2. **Directed Acyclic Graph (Zero Cycles):** Dependency arrows point strictly one way (verifiable in $O(V + E)$ via **Kahn's topological sort**). If `threat-intel` depends on `mitigation-patching` *and* `mitigation-patching` depends on `threat-intel`, they either belong in one module or share an extracted schema boundary.
3. **Interfaces Live at the Provider Boundary:** The map records *that* `aegis-orchestrator` depends on `threat-intel`; the exact A2A `AgentCard` and payload contract live inside `SPEC-threat-intel.md`.

---

### 3. Phase 1 (`Specify`): Assumptions, Six Core Areas & Three-Tier Boundaries

Before drafting specification sections, surface implicit assumptions explicitly so the human architect can correct misunderstandings *before* they harden into code:

```text
ASSUMPTIONS I'M MAKING:
1. Specialists run as independent A2A services invoked via AgentTool (call-and-return), not sub_agents handoff.
2. Local development uses simulated Model Armor regex masking and a stdio MCP server (zero GCP billing required).
3. All agents standardize on gemini-3.8-flash on Python 3.10+.
→ Correct me now or I will write SPEC.md against these assumptions.
```

Next, translate vague wishes into **concrete, falsifiable `Success Criteria`**:
- *Vague prompt:* `"Make the Threat Intel agent safe and fast."`
- *Reframed Success Criteria:*
  - `100%` of RFC-1918 internal IPv4 addresses (`10.x.x.x`, `192.168.x.x`) are masked as `[REDACTED_INTERNAL_IP]` before leaving `threat-intel`.
  - Log triage completes within `<= 2` MCP tool invocations per incident query.

Every production `SPEC.md` covers **six mandatory engineering areas** plus testable **`Success Criteria`**:

| Spec Section | What It Locks Down | Anti-Pattern Prevented |
| :--- | :--- | :--- |
| **1. `## Objective`** | User persona, problem statement, and business outcome. | Building unrequested "nice-to-have" features. |
| **2. `## Commands`** | Exact runnable CLI commands with flags (`uv run pytest`, `uv run adk web`). | Guessing build, lint, or verification entrypoints. |
| **3. `## Project Structure`** | Explicit directory map for agents, skills, MCP servers, and tests. | Dumping helper scripts into ad-hoc root files. |
| **4. `## Code Style`** | One canonical ADK 2.0 snippet (`gemini-3.8-flash`, `.content`, `ToolContext`). | Verbose prose rules ignored by coding models—or hallucinated pre-2.0 `.candidates` code. |
| **5. `## Testing Strategy`** | Unit, rubric-eval, and simulation layers with target thresholds. | Writing tests *after* implementation merely to mirror buggy code. |
| **6. `## Boundaries`** | **Three-tier operational guardrails:**<br/>• **Always:** Run tests before commit, mask internal IPs.<br/>• **Ask first:** Adding PyPI dependencies, changing schemas.<br/>• **Never:** Commit secrets, push to `main`, delete failing tests. | Silent scope privilege escalation by autonomous coding agents. |
| **`## Success Criteria`** | Bulleted, falsifiable completion conditions. | Subjective *"looks good to me"* sign-offs. |

> **💡 How Full SDD (`Module 39.6`) Complements `.agents-cli-spec.md` (`Module 30.1`):** In **[Module 30.1: Spec-Driven AgentOps & Scaffolding](../module30_1-agents-cli-spec-and-scaffolding/)**, you authored `.agents-cli-spec.md`—a lightweight Phase-0 intake card tailored specifically to `agents-cli create --prototype` (single-agent mission, tools, state keys, and eval smoke targets). **Spec-Driven Development (`Module 39.6`)** is the overarching **architecture and change-governance discipline** that works across *both* pure ADK monorepos and `agents-cli` fleets: decomposing multi-agent initiatives via `Capability Map` DAGs, enforcing three-tier `Always / Ask First / Never` boundaries, slicing `<= 5`-file tasks in `tasks/plan.md` & `tasks/todo.md`, and pausing at mandatory human approval gates. When your project already uses `.agents-cli-spec.md` or OpenSpec, SDD governs the clarification and approval gates without forcing duplicate files!

---

### 4. Phases 2–4 (`Plan → Tasks → Implement`) & Spec-as-Eval

Once—and **only** once—the human approves `SPEC.md` in a subsequent turn:
- **Phase 2 (`Plan` → `tasks/plan.md`):** Order components by dependency graph, identify parallelizable tracks (e.g., `threat-intel` and `mitigation-patching` can be built in parallel before `aegis-orchestrator`), and define verification checkpoints.
- **Phase 3 (`Tasks` → `tasks/todo.md`):** Slice the plan into vertical, single-session tasks touching **`<= 5` files each**, where every task specifies `Acceptance`, `Verify` (exact command), and `Files`.
- **Phase 4 (`Implement` & Spec-as-Eval):** Execute one task at a time using **Context Engineering** (loading only the active module's spec and target files rather than flooding the context window) and **Spec-as-Eval**:
  - Every bullet under `## Success Criteria` becomes a positive `EvaluationDataset` rubric assertion (`must_satisfy`).
  - Every bullet under `Never:` in `## Boundaries` becomes a negative safety/guardrail rubric assertion (`must_never_violate` in `eval_contract.json`).

---

### 5. Enforcing SDD Inside an ADK 2.0 Architect Agent (`SkillToolset` + Turn-Boundary Gate)

What happens when you build an **ADK 2.0 Spec-Driven Architect Agent** equipped with a `spec-driven-development` `SkillToolset`?

First, ADK 2.0's `SkillToolset` applies **Progressive Disclosure not just to `SKILL.md` prose, but to Python `additional_tools` as well**: functions passed to `SkillToolset(additional_tools=[...])` remain hidden from the LLM's resting tool schema until `load_skill('spec-driven-development')` runs—**provided you list their names under `metadata.adk_additional_tools` in `SKILL.md` YAML frontmatter**:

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

Second, if you rely **solely on prompt text** (*"After saving `SPEC.md`, stop your turn and wait for human approval"*), an eager LLM can call `save_spec_and_request_approval(...)` and immediately call `compile_plan_and_eval_contract(...)` **inside the very same turn**! Even worse, if you expose an LLM-callable `approve_spec()` function in `additional_tools`, the model can call `approve_spec()` itself to satisfy the precondition!

Production ADK 2.0 governance enforces the human gate **deterministically across turn boundaries** using `ToolContext.invocation_id`, `before_agent_callback`, and an explicit `tool_filter`:

```python
import re
from typing import Any
from google.adk.agents import Agent
from google.adk.agents.callback_context import CallbackContext
from google.adk.skills import load_skill_from_dir
from google.adk.tools.skill_toolset import SkillDiscoveryMode, SkillToolset
from google.adk.tools.tool_context import ToolContext

BENIGN_NO_RE = re.compile(
    r"\bno\s+(?:open\s+|more\s+|further\s+)?(?:issues?|concerns?|blockers?|objections?|questions?|problems?|changes?)\b",
    re.IGNORECASE,
)
APPROVAL_RE = re.compile(
    r"(?<![\x27\"`])\b(?:approve|approved|lgtm|proceed)\b(?![\x27\"`])",
    re.IGNORECASE,
)
NEGATION_RE = re.compile(
    r"\?|\b(?:not|never|no|dont|don't|won't|wont|cannot|can't|shouldn't|wait|hold|stop|reject|rejected|yet|later|however|but|unless|until)\b"
    r"|\bonly\s+(?:after|if|once|when)\b|\bwhy\s+(?:you|we|should|to)\b",
    re.IGNORECASE,
)
SAFE_SKILL_TOOLS = [
    "load_skill",
    "load_skill_resource",
    "validate_capability_map",
    "save_spec_and_request_approval",
    "compile_plan_and_eval_contract",
]


def save_spec_and_request_approval(spec_markdown: str, tool_context: ToolContext) -> dict[str, Any]:
    """Saves a validated SPEC.md, stores compact rubrics, and locks Phase 2 behind a turn gate."""
    # Store compact parsed rubrics (~200 B) rather than multi-KB raw Markdown in Session.state!
    tool_context.state["sdd_spec_rubrics"] = {"positive": [...], "negative": [...]}
    tool_context.state["sdd_spec_status"] = "PENDING_HUMAN_APPROVAL"
    tool_context.state["sdd_spec_invocation_id"] = tool_context.invocation_id
    return {"status": "STOP_FOR_HUMAN_REVIEW"}


def unlock_gate_on_human_approval(callback_context: CallbackContext) -> None:
    """Runs at the start of each NEW user turn; unlocks Phase 2 only on unambiguous sign-off."""
    if callback_context.state.get("sdd_spec_status") != "PENDING_HUMAN_APPROVAL":
        return
    saved_inv = callback_context.state.get("sdd_spec_invocation_id")
    if not saved_inv or callback_context.invocation_id == saved_inv:
        return

    user_text = ""
    if callback_context.user_content and callback_context.user_content.parts:
        user_text = " ".join(p.text or "" for p in callback_context.user_content.parts).strip()

    cleaned = BENIGN_NO_RE.sub("", re.sub(r"[*_~]+", "", user_text))
    if APPROVAL_RE.search(user_text) and not NEGATION_RE.search(cleaned):
        callback_context.state["sdd_spec_status"] = "APPROVED"


sdd_skill_toolset = SkillToolset(
    skills=[sdd_skill],
    additional_tools=[validate_capability_map, save_spec_and_request_approval, compile_plan_and_eval_contract],
    tool_filter=SAFE_SKILL_TOOLS,
    discovery_mode=SkillDiscoveryMode.EAGER,
)
```

Notice **four production invariants** working together:
1. **Dynamic Tool Progressive Disclosure (`metadata.adk_additional_tools` + `EAGER` + `SAFE_SKILL_TOOLS`):** Pairing `SkillDiscoveryMode.EAGER` with `tool_filter=SAFE_SKILL_TOOLS` strips both `run_skill_script` (`code_executor=None`) and redundant `list_skills` schemas, while exposing the three SDD tools strictly *after* `load_skill('spec-driven-development')` fires!
2. **Compact `Session.state` Hygiene:** Storing only pre-parsed `sdd_spec_rubrics` (`< 1 KB`) in `tool_context.state` avoids multi-kilobyte `state_delta` bloat on every turn while keeping `compile_plan_and_eval_contract` 100% stateless across multi-instance Cloud Run replicas.
3. **Zero Self-Approval Tool Surface:** No `approve_spec` function exists in `additional_tools`. Only `before_agent_callback` inspects `callback_context.user_content` on a strictly newer `invocation_id`.
4. **Markdown-, Quote-, and Clause-Safe Sign-Off Parsing:** Stripping `[*_~]+` and allowlisting benign `"No issues, I approve!"` (`BENIGN_NO_RE`) while blocking `?`, quoted `'approve'`, and contrast/deferral clauses (`"I do **not** approve yet"`, `"Approve logging, however do not ship"`) prevents premature gate unlocks.

---

### Key Takeaways

- **Spec Before Code:** A 15-minute specification surfaces hidden assumptions, prevents circular multi-agent coupling, and eliminates hours of vibe-coding rework.
- **Phase 0 Capability Map DAG:** When a request spans multiple independently testable capabilities, validate kebab-case module IDs and an acyclic topological build order *before* writing specs.
- **Six Core Areas + Three-Tier Boundaries:** Every `SPEC.md` pins `Objective`, `Commands`, `Project Structure`, `Code Style`, `Testing Strategy`, `Boundaries` (`Always` / `Ask first` / `Never`), and falsifiable `Success Criteria` that compile directly into ADK evaluation rubrics (**Spec-as-Eval**).
- **Turn-Boundary HITL Enforcement:** Combine `SkillToolset` (`metadata.adk_additional_tools` + `SAFE_SKILL_TOOLS`) with `ToolContext.invocation_id` locking and `before_agent_callback` verification so an LLM can never self-approve or skip past a human review gate in the same turn.

---

### 🧠 Interactive Knowledge Check

<KnowledgeCheck
  id="m39_6-spec-driven-development"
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
<summary><b>1. Why must a Phase 0 Capability Map forbid bidirectional dependencies between modules?</b></summary>

If <code>threat-intel</code> depends on <code>mitigation-patching</code> while <code>mitigation-patching</code> depends on <code>threat-intel</code>, neither module can be specified, unit-tested, evaluated, or deployed first without mocking half of the other. A cycle means either the two modules are really a single cohesive capability or a shared data/interface schema needs to be extracted into a foundational upstream module.
</details>

<details>
<summary><b>2. What happens in ADK 2.0 if you pass Python callables to <code>SkillToolset(additional_tools=[...])</code> without listing them under <code>metadata.adk_additional_tools</code> in <code>SKILL.md</code>?</b></summary>

<code>SkillToolset._resolve_additional_tools_from_state()</code> unlocks <code>additional_tools</code> per activated skill using <code>skill.frontmatter.metadata["adk_additional_tools"]</code>. If you omit that YAML list, calling <code>load_skill('spec-driven-development')</code> loads the Markdown instructions into context, yet your custom Python tools remain hidden from the model's live tool declarations!
</details>

<details>
<summary><b>3. Why does <code>unlock_gate_on_human_approval</code> strip Markdown emphasis (<code>[*_~]+</code>) and allowlist <code>BENIGN_NO_RE</code> before evaluating <code>NEGATION_RE</code>?</b></summary>

Reviewers write rich chat responses: stripping <code>[*_~]+</code> ensures <i>"I do <b>**not**</b> approve yet"</i> is still caught as a negation, while stripping benign phrases like <i>"No issues, I approve!"</i> first prevents a global <code>\bno\b</code> guard from falsely blocking genuine approvals.
</details>
