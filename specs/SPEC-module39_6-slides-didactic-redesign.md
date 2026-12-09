# Spec: Module 39.6 Didactic Slide Deck & Theory Clarity Redesign

## Assumptions Surfaced Up Front

1. **Root Cause of the Problem:** The current 12 slides of `Module 39.6` jump immediately into dense internal jargon (`Kahn DAG Sort`, `invocation_id`, `BENIGN_NO_RE`, `SkillDiscoveryMode.EAGER`, `SAFE_SKILL_TOOLS`) and never even show a real `SPEC.md` or `tasks/todo.md` on screen—making it hard to explain simply in class *what SDD is* and *how a developer actually does it*.
2. **80 / 20 Pedagogical Rebalance (`13` Slides Total):**
   - **Slides 1–10 (`80%` of the lesson):** Pure, crystal-clear, jargon-free explanation of **what Spec-Driven Development is**, **why Vibe Coding fails**, **when to use SDD (and when NOT to)**, and **how to execute every step (`Step 0 Capability Map` → `Step 1 SPEC.md + Stop` → `Step 2 Plan` → `Step 3 Small Tasks` → `Step 4 Implement`)**—including two dedicated visual Markdown walkthrough slides showing a real `SPEC.md` and a real `tasks/todo.md`!
   - **Slides 11–13 (`20%` of the lesson):** One clean, readable bridge slide showing how we package that exact workflow into our ADK 2.0 `sdd_architect_agent` (`SkillToolset` + human stop gate), followed by the Lab Briefing and Pocket Checklist Debrief.
3. **Lab Code Untouched:** `Lab 39.6` (`lab.md`, `lab-solution.md`, `verify_sdd_architect.py`, and `vaultRegistry.js`) stays intact (`50/50 PASS`), while `training/module39_6-spec-driven-development/README.md` Sections 1–4 are also simplified to match the clear, everyday tone of the new slides.
4. **Language Split:** Slide text and docs remain in **simple, plain, everyday English** (`GEMINI.md` mandate—zero academic buzzwords!), while our discussion with Maurizio stays in **Italian**.

---

## Objective

Redesign `slides/specs/module39_6-spec-driven-development.json` (and align `training/module39_6-spec-driven-development/README.md` Sections 1–4) so Maurizio can stand in front of any developer classroom and explain **what Spec-Driven Development is** and **how to apply it tomorrow morning** using plain words, relatable analogies, and concrete Markdown examples on screen.

### The New 13-Slide Plain-Language Classroom Arc

| # | Archetype | Slide Title (Plain English) | Core Classroom Message (1 Simple Idea per Slide) |
| :---: | :--- | :--- | :--- |
| **1** | `cover` | **Spec-Driven Development: Blueprint Before Code** | Write and agree on a short, clear specification (`SPEC.md`) **before** coding—because code without a spec is guessing. |
| **2** | `story_scene` | **The Trap of "Vibe Coding": Prompting in the Dark** | Sending a two-line chat prompt to build a big feature forces the AI to silently invent 20 hidden choices, creating tangled rewrites. |
| **3** | `problem_hook` | **What SDD Is—and When NOT to Use It** | Contrast *Prompt & Pray* vs *Agree, Approve, Then Build*. **Rule of thumb:** Skip SDD for typos/1-line fixes; use it for new features, ambiguity, or `> 30 min` multi-file work. |
| **4** | `architecture_flow` | **How You Do SDD: 4 Simple Steps, 4 Human Green Lights** | Visual map: `1. SPECIFY (SPEC.md)` → `🛑 Human Approves` → `2. PLAN (plan.md)` → `3. TASKS (todo.md)` → `4. IMPLEMENT (1 task at a time)`. |
| **5** | `story_scene` | **Step 0 (Only for Big Systems): Map the Pieces First** | If one request bundles several distinct features (like Module 40's 3 Aegis agents), draw a 5-line **Capability Map** table first so no two pieces depend on each other in a circle. |
| **6** | `bento_pillars` | **Step 1 (`Specify`): Assumptions First, Numbers Second, Then STOP** | 1) List your `Assumptions` out loud; 2) Turn vague wishes (*"make it fast & safe"*) into testable numbers (`Success Criteria`); 3) **Stop your turn** and wait for human sign-off. |
| **7** | `code_spotlight` *(Markdown)* | **Walkthrough: A Real `SPEC.md` in 18 Lines** | Live projector walkthrough of an actual `SPEC.md`: `Objective`, `Commands`, `Project Structure`, `Code Style` (1 real snippet!), `Testing Strategy`, **🟢 `Always:` / 🟡 `Ask first:` / 🔴 `Never:`** boundaries, and `Success Criteria`. |
| **8** | `code_spotlight` *(Markdown)* | **Steps 2–4: From `plan.md` to Small `<= 5`-File Tasks** | Live projector walkthrough of `tasks/todo.md`: breaking the plan into small vertical tasks (`<= 5` files each) with explicit `Acceptance` + `Verify` commands, and keeping `SPEC.md` alive in Git. |
| **9** | `ask_the_class` | **Quick Classroom Check: Spot the SDD Mistake!** | Relatable developer scenario: your AI assistant writes `SPEC.md`, `plan.md`, and 12 Python files all in Turn 1—why did SDD fail? *(It skipped the mandatory Human Stop Gate after `SPEC.md`!)* |
| **10** | `gotchas_comparison` | **Three Classic Developer Excuses vs Reality** | *"Specs slow us down"* (15 min saves 15 hrs) · *"I'll write it after coding"* (that's docs, not a spec) · *"Requirements will change"* (update living `SPEC.md` first, then code). |
| **11** | `code_spotlight` *(Python)* | **How We Put SDD Inside an ADK 2.0 Agent** | Clean, readable 16-line Python overview (zero regex clutter!) showing `SkillToolset` loading `SKILL.md` + `before_agent_callback` waiting for the human's next-turn `"Approved"` before unlocking planning. |
| **12** | `lab_briefing` | **Hands-On Lab 39.6: Spec Out Capstone 40 (`Aegis`)** | Clear 4-step mission in plain English (`SKILL.md` → piece map & `SPEC.md` check → plan & `eval_contract.json` → run `verify_sdd_architect.py`). |
| **13** | `debrief` | **Your SDD Pocket Checklist (Ready for Module 40)** | 1) Surface assumptions & `Always / Ask / Never` boundaries upfront; 2) Stop after `SPEC.md` for human approval; 3) Slice `<= 5`-file tasks with testable verification commands. |

---

## Tech Stack

- Dual-Engine Slide Compiler v3 (`scripts/build_slides.py` + `scripts/validate_slides.py`, `10–13` slides supported natively).
- Existing 5 Ligne Claire v3 visual plates (`m39_6-v3-{cover,scene1,scene2,pillars,lab}.png`) with simplified, jargon-free vector `imageCallouts`.
- Docusaurus `3.9.2` (`doc/`) + Web Slide Presenter (`/presenter` and inline module slide drawer).

---

## Commands

```bash
.venv/bin/python scripts/build_slides.py --module module39_6-spec-driven-development
.venv/bin/python scripts/validate_slides.py
.venv/bin/python scripts/validate_vaults.py
.venv/bin/python scripts/test_solutions.py --ignore-missing-optional
.venv/bin/python scripts/grade_lab.py --all
npm --prefix doc run build
```

---

## Project Structure

```text
slides/specs/module39_6-spec-driven-development.json   # Rewritten: 13 super-didactic, plain-English slides
doc/static/decks/adk-*-module39_6-*.{json,pptx}        # Recompiled Web Presenter JSON + native 16:9 PPTX
doc/src/data/slidesManifest.js                         # Updated slideCount (12 -> 13)
training/module39_6-spec-driven-development/README.md  # Simplified Sections 1-4 prose to match the slides' clear, jargon-free flow
```

---

## Code Style (Plain-Language Markdown Slide Spotlight Example)

Instead of showing cryptic regexes on Slide 7, show a crystal-clear, real-world `SPEC.md` that instructors can point to line by line:

```markdown
# Spec: Aegis Threat Intel Agent
## Objective
Help SOC analysts hunt login attacks in audit logs without leaking private IPs.
## Commands
Verify: uv run pytest   |   Dev UI: uv run adk web
## Project Structure & Code Style
threat_intel_agent/agent.py -> Agent(model="gemini-3.8-flash", tools=[...])
## Testing Strategy
Unit tests for IP masking + ADK eval cases built from Success Criteria.
## Boundaries
- Always: Mask internal 10.x and 192.168.x IPs before replying
- Ask first: Adding new Python packages or changing log schemas
- Never: Commit API keys or push directly to main
## Success Criteria
- Masks 100% of internal IPs as [REDACTED_INTERNAL_IP]
- Finishes log lookup in at most 2 MCP tool calls
```

---

## Testing Strategy

1. **`validate_slides.py` (`50/50 PASS`):** Verify all 13 slides respect word limits, narrative flow, 0 PPTX shape overlaps, and balanced `ask_the_class` option lengths (`spread <= 1.20x`).
2. **Adversarial Debate v2.0 (3 Rounds):** Include rigorous pedagogical comprehension scrutiny (`@ux-critic` acting as a first-time learner checking zero unexplained acronyms/jargon on Slides 1–10!) alongside `@qa-hunter`, `@perf-spec`, and `@sec-auditor` (`0 OPEN` in Conflict Ledger).
3. **Live Browser User Journey (`user-journey`):** Unlock Instructor Mode in an isolated browser session, step through **all 13 slides live** in the Web Slide Presenter + inspect `Module 39.6` Theory, capture screenshots of the new plain-language slides (including the live `SPEC.md` and `todo.md` walkthrough slides!), and verify `0` console errors.

---

## Boundaries

- **Always do:** Use plain, concrete everyday words on Slides 1–10 (`"no circular loops"` instead of `"Kahn's O(V+E) topological sort"`, `"stop and wait for human OK"` instead of `"invocation_id inequality"`); keep 100% English in repo files; release via `solution` → `sync-main.yml` PR (`0` leaks on `main`).
- **Ask first:** Changing any `Lab 39.6` Python function signature or `vaultRegistry.js` quiz schema.
- **Never do:** Put regexes or internal ADK class plumbing on Slides 1–10, or push directly to `main`.

---

## Success Criteria

- [ ] An instructor opening `Module 39.6` slides can explain **what SDD is** and **how to run all 4 steps** in simple everyday language using Slides 1–10 alone, with real `SPEC.md` and `tasks/todo.md` examples visible on screen.
- [ ] Technical ADK 2.0 `SkillToolset` + Stop-Gate wiring appears cleanly on Slide 11 *after* the SDD method is 100% clear.
- [ ] All 50-module gates (`validate_slides.py`, `validate_vaults.py`, `test_solutions.py`, `grade_lab.py`, `npm --prefix doc run build`) pass `100%`, and Live Browser User Journey captures the redesigned slides in Presenter Mode.

---

## Open Questions

- None blocking — approved by Maurizio to execute the 80/20 plain-language 13-slide classroom redesign (`SPEC.md` and `tasks/todo.md` live Markdown walkthroughs upfront, clean ADK 2.0 bridge at Slide 11).
