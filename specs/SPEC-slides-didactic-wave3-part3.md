# Spec: Didactic Classroom Slide Redesign — Wave 3 (`Part 3: Multi-Agent Systems & Workflows`, `Modules 17–24`)

**Capability Map Trace:** Implements `wave-3-part3-mas` (`depends_on: wave-2-part2-tools`, completed in `90738dca`).

---

## Assumptions Surfaced Up Front (Wave 3: `Modules 17–24`)

1. **Slides-Only Scope (Zero Lab / Theory / Rubric Churn):** Only `slides/specs/module17..24-*.json`, `doc/src/data/slidesManifest.js`, and their compiled `doc/static/decks/adk-*-module17..24-*.{json,pptx}` bundles are modified. All `training/module17..24-*/{README.md,lab.md,lab-solution.md}`, `vaultRegistry.js`, and `scripts/rubrics/definitions.py` remain **100% untouched**.
2. **Existing 40 Ligne Claire Plates Preserved + Collision-Free Floor-Accurate Callouts:** All **40 existing PNG plates** (`5` per module × `8` modules in `slides/assets/module17..24-*/`) are visually inspected before placing `imageCallouts` (`x ∈ [0.21, 0.79]`, `|Δx| >= 0.36` on shared horizontal bands, Floor-2 callouts anchored cleanly on middle-floor `bento_pillars` rooms `y ∈ [0.48, 0.64]`, labels `<= 20` chars with zero backticks) so zero badges cover faces, heads, or key props in either Web or PPTX.
3. **Plain Classroom English + `.venv`-Verified ADK 2.0 Graph APIs + 100% Non-Spoiler Domains:**
   - Every ADK 2.0 multi-agent & workflow API (`sub_agents`, `mode`, `rerun_on_resume=True`, `Workflow`, `edges`, `@node`, `NodeContext`, `ctx.run_node`, `ctx.route`, `to_a2a`, `RemoteA2aAgent`) is verified directly against `.venv` `google.adk` source code (never teaching legacy ADK 1.x `SequentialAgent` / `ParallelAgent` / `LoopAgent` classes as current syntax!).
   - Every `code_spotlight` uses a **vivid parallel domain** so zero `lab-solution.md` `TODO` answers leak before the lab, while `lab_briefing` slides match each `lab.md`'s exact `workspacePath`, commands, and `TODO` steps (`verificationCommand <= 65` chars for guaranteed 1-line `.labCmdBar` fit).
4. **Zero-Freeze 3-Part Teleprompter (`0px` Scroll at `18px`):**
   - Standard slides: `**OPENING HOOK:**` → `**POINT AT SCREEN:**` (with `(Press Space or ↓ for Steps 1 → 2 → 3)` on `code_spotlight`) → `**NEXT SLIDE BRIDGE:**` (`50–76` words, `<= 410` plain chars).
   - `ask_the_class` slides: `**OPENING HOOK:**` → `**FACILITATION CUE (Wait 15s • Keys 1–4 mark votes • Press Space to reveal):**` → `**NEXT SLIDE BRIDGE:**` (`44–52` words, diverse module-specific questions with zero duplicate polls across modules).
   - `lab_briefing` slides: `**OPENING HOOK:**` → `**POINT AT SCREEN:**` → `**LAB TIMER CUE (Keep Slide 11 Projected • Click 25m/30m in Top Bar):**` (`50–76` words).
   - Final `debrief` slide: `**OPENING HOOK:**` (genuine first-person spoken dialogue) → `**WRAP-UP CUE:**` (`48–74` words).
5. **Selective Per-Module Compilation (`--module`):** Compile strictly `module17` through `module24` via `scripts/build_slides.py --module <slug>` so `module01..16` and `module25..50` `.pptx` binaries experience **zero ZIP timestamp churn**.

---

## Objective

Redesign all **8 slide decks of `Part 3: Multi-Agent Systems & Workflows` (`Modules 17–24`, 96 slides)** so an instructor can explain ADK 2.0 multi-agent coordination, deterministic & dynamic `@node` workflows, cyclic critique loops, Agent2Agent (`A2A`) networking, and architecture trade-offs in plain, everyday classroom language—with `0px` teleprompter scroll at `18px` across all 96 slides.

### Wave 3 Module-by-Module Didactic Classroom Arc (`Modules 17–24`)

| Mod | Spec File | Plain-Language Classroom Story & Non-Spoiler ADK 2.0 Walkthroughs (`12` Slides Each) |
| :---: | :--- | :--- |
| **`17`** | `module17-intro-to-multi-agent-systems.json` | **Why One Mega-Agent Breaks — Coordinators & `sub_agents`:** Why stuffing 20 tools and 6 roles into one prompt causes wrong tool calls → **when a single agent is enough vs when to split into specialists** → how `sub_agents=[...]` works under the hood (why each specialist's **`description`** is the exact routing card the coordinator reads to trigger `transfer_to_agent`) → Lab 17 Multi-Agent Greeting Router. |
| **`18`** | `module18-collaborative-teams.json` | **Team Execution Modes & Multi-Turn Hand-Offs (`single_turn` vs `task` & `rerun_on_resume`):** Difference between a one-shot helper vs a specialist that interviews the user across multiple turns → how ADK 2.0 execution modes and **`rerun_on_resume=True`** across the `sub_agents` chain keep multi-turn conversations alive without state crashes → Lab 18 Collaborative Travel Team. |
| **`19`** | `module19-static-orchestration.json` | **Deterministic Pipelines & Fan-Out Graphs (`Workflow` Linear & Parallel `edges`):** Why asking an LLM prompt *"Run Step 1, then Step 2 and Step 3 in parallel"* is fragile → ADK 2.0's declarative **`Workflow(edges=[...])`** replacing legacy 1.x wrapper classes → wiring linear steps (`A → B`), parallel fan-out/fan-in (`[A, B] → C`), and `output_key` / `{state_key}` data flow → Lab 19 Hybrid News Aggregator. |
| **`20`** | `module20-dynamic-orchestration.json` | **Programmable Python Graphs (`@node`, `NodeContext` & `ctx.run_node`):** Combining **100% deterministic Python `if/else` code** with **LLM reasoning** inside one graph → writing `@node` functions with `NodeContext` (`ctx.run_node(...)`), why **`rerun_on_resume=True`** is mandatory on `@node` and child `Agent`s called dynamically → Lab 20 Smart Support Router. |
| **`21`** | `module21-structured-routing.json` | **Explicit Graph Branching (`output_schema`, Dictionary Edges & `ctx.route`):** Moving from hidden `if/else` jumps to **self-documenting graph branches** → pairing a Pydantic `BaseModel` classifier (`output_schema`) with **Dictionary Edges** and `ctx.route(...)` so every valid branch is visible on the workflow graph → Lab 21 Market Analyst (`USD` / `EUR` / `GBP` routing). |
| **`22`** | `module22-cyclic-workflows.json` | **Self-Correction & Generator-Critic Loops (Bounded Cycles):** Why one-pass drafts miss strict quality rules → building **Generator → Critic → Refiner** loops in ADK 2.0 (`Workflow` cyclic edges / `@node` iteration with structured Pydantic critique + mandatory **`max_iterations` exit guard** so loops never burn infinite tokens!) → Lab 22 Essay Refinement System. |
| **`23`** | `module23-distributed-graphs.json` | **Connecting Agents Across Services & Teams (`A2A`: `to_a2a` & `RemoteA2aAgent`):** When `sub_agents` in one Python process hits a wall (separate repos, clouds, or languages) → exposing an ADK agent over HTTP with **`to_a2a(root_agent, port=...)`** (`/.well-known/agent.json` Agent Card) and calling it remotely via **`RemoteA2aAgent`** → Lab 23 Distributed Research System (`port=8001` server + client). |
| **`24`** | `module24-mas-knowledge-milestone.json` | **Part 3 Finale — The Practical Multi-Agent Decision Tree:** Honest engineering filter to defeat **"Multi-Agent Over-Engineering"** → 1-glance cheat sheet comparing all 6 patterns (`Single Agent`, `sub_agents`, `Static Linear/Parallel Workflow`, `Dynamic @node / Dict Edges`, `Bounded Cycle`, `Distributed A2A`) across latency, cost, and predictability → Lab 24 MAS Architecture Design Challenge. |

---

## Tech Stack

- **Dual-Engine Slide Compiler v3:** `scripts/build_slides.py` + `scripts/validate_slides.py` (`python-pptx`, `Pillow`, native `python` / `bash` / `markdown` syntax highlighting in both `SlideCanvas.js` and OpenXML `.pptx`).
- **Existing Visual Assets:** `slides/assets/module17-intro-to-multi-agent-systems/` .. `slides/assets/module24-mas-knowledge-milestone/` (`40` Ligne Claire PNG plates).
- **Web Presenter & Teleprompter Console:** `doc/src/pages/presenter.js` + `doc/src/components/SlidePresenter/`.

---

## Commands

```bash
# 1. Compile ONLY the 8 redesigned Part 3 decks (zero binary churn on module01..16 and module25..50)
for m in \
  module17-intro-to-multi-agent-systems \
  module18-collaborative-teams \
  module19-static-orchestration \
  module20-dynamic-orchestration \
  module21-structured-routing \
  module22-cyclic-workflows \
  module23-distributed-graphs \
  module24-mas-knowledge-milestone; do
  .venv/bin/python scripts/build_slides.py --module "$m"
done

# 2. Run full 50-module slide, vault, solution, and rubric validators
.venv/bin/python scripts/validate_slides.py
.venv/bin/python scripts/validate_vaults.py
.venv/bin/python scripts/test_solutions.py --ignore-missing-optional
.venv/bin/python scripts/grade_lab.py --all

# 3. Build production Docusaurus bundle & verify zero speakerNotes leak
npm --prefix doc run build
! grep -rn "speakerNotes" doc/build/assets/js/
```

---

## Project Structure

```text
specs/SPEC-slides-didactic-wave3-part3.md                           → Approved Wave 3 specification
slides/specs/module17-intro-to-multi-agent-systems.json             → Redesigned plain-language deck + 3-part teleprompter
slides/specs/module18-collaborative-teams.json                      → Redesigned plain-language deck + 3-part teleprompter
slides/specs/module19-static-orchestration.json                     → Redesigned plain-language deck + 3-part teleprompter
slides/specs/module20-dynamic-orchestration.json                    → Redesigned plain-language deck + 3-part teleprompter
slides/specs/module21-structured-routing.json                       → Redesigned plain-language deck + 3-part teleprompter
slides/specs/module22-cyclic-workflows.json                         → Redesigned plain-language deck + 3-part teleprompter
slides/specs/module23-distributed-graphs.json                       → Redesigned plain-language deck + 3-part teleprompter
slides/specs/module24-mas-knowledge-milestone.json                  → Redesigned plain-language deck + 3-part teleprompter
doc/static/decks/adk-*-module17..24-*.{json,pptx}                   → Recompiled Web & PowerPoint/Google Slides bundles
```

---

## Code Style (Slide & Teleprompter Standard)

```json
{
  "id": "m19-07-code-parallel",
  "archetype": "code_spotlight",
  "subtitlePill": "Act III • Python Walkthrough 1 / 2",
  "title": "Python 1/2: Parallel Fan-Out & State Merge in `Workflow`",
  "narrativeLead": "Watch how **ADK 2.0 `Workflow` edges** run two specialist agents **at the exact same time** and merge their `output_key` state.",
  "filename": "trip_briefing/agent.py",
  "language": "python",
  "code": "from google.adk import Agent\nfrom google.adk.workflow import Workflow\n\nweather_scout = Agent(\n    model=\"gemini-3.8-flash\", name=\"weather_scout\",\n    instruction=\"Summarize 3-day destination forecast.\",\n    output_key=\"weather_summary\",\n)\ntransit_scout = Agent(\n    model=\"gemini-3.8-flash\", name=\"transit_scout\",\n    instruction=\"List airport train options.\",\n    output_key=\"transit_summary\",\n)\nbriefer = Agent(\n    model=\"gemini-3.8-flash\", name=\"trip_briefer\",\n    instruction=\"Combine {weather_summary} and {transit_summary}.\",\n)\nroot_agent = Workflow(\n    name=\"trip_briefing_flow\",\n    edges=[(\"START\", [weather_scout, transit_scout]), ([weather_scout, transit_scout], briefer)],\n)",
  "spotlightSteps": [
    {
      "lines": [4, 13],
      "label": "Parallel Specialists Write State Keys",
      "caption": "Each specialist writes to its own **`output_key`** (`weather_summary`, `transit_summary`) so parallel branches never overwrite each other."
    },
    {
      "lines": [18, 20],
      "label": "Fan-Out & Fan-In with Workflow Edges",
      "caption": "Passing a list **`[weather_scout, transit_scout]`** fans out concurrently, then waits for **both** before running `briefer`."
    }
  ],
  "speakerNotes": "**OPENING HOOK:** \"Zero `asyncio.gather` boilerplate—one Python list runs both agents in parallel!\"\n\n**POINT AT SCREEN (Press Space or ↓ for Steps 1 → 2):**\n• **Lines 4–13:** Give each parallel branch a unique `output_key` so state never collides.\n• **Lines 18–20:** `Workflow` fans out to both scouts at once, then merges into `briefer`.\n\n**NEXT SLIDE BRIDGE:** \"Now let's see when you need dynamic Python `if/else` control inside a graph!\""
}
```
*(Exact `Workflow` import path & `edges` tuple syntax verified against `.venv` `google.adk` before authoring.)*

---

## Testing Strategy

1. **Visual Plate & Collision Math Inspection (`40/40` PNGs):** Inspect every Ligne Claire PNG in `slides/assets/module17..24-*/` and verify `imageCallouts` against both Web (`SlideCanvas.js`) and PPTX (`build_slides.py`) anti-collision math (`0` face occlusions, Floor-2 callouts anchored on Floor 2 in `bento_pillars`).
2. **ADK 2.0 `.venv` Source Verification (Zero-Trust Check):** Cross-check `sub_agents`, `mode`, `rerun_on_resume`, `Workflow`, `@node`, `NodeContext`, `ctx.run_node`, `ctx.route`, `to_a2a`, and `RemoteA2aAgent` against `.venv` `google.adk` source and `training/module17..24-*/{README.md,lab.md,lab-solution.md}`.
3. **Automated Suite (`50/50 PASS`):** `validate_slides.py` (`3–20` code lines, `<= 74` chars/line, `spotlightSteps[].label <= 38` chars, `verificationCommand <= 65` chars, Python AST parse, `gemini-3.8-flash`, zero `.candidates`, 100% English, PPTX geometry), `validate_vaults.py`, `test_solutions.py --ignore-missing-optional`, `grade_lab.py --all`, and `npm --prefix doc run build`.
4. **3-Round Adversarial Debate v2.0 (`0 OPEN`) + Live Browser `user-journey` (`1440x900`, `18px` Font):** Programmatically verify **`0px` vertical scroll overflow** across **all `96/96` slides** of `Modules 17–24`, **`0px` horizontal clipping**, single-line `.labCmdBar`, `40/40` loaded PNGs, `0` console errors/warnings, and 5 live `1440x900` screenshots.

---

## Boundaries

- **Always:**
  - Work on a dedicated feature branch `feat/slides-didactic-wave3-part3` off `solution`.
  - Keep `README.md`, `lab.md`, `lab-solution.md`, `vaultRegistry.js`, and `scripts/rubrics/definitions.py` 100% untouched.
  - Compile only `module17..24` with `--module` so `git status` shows zero untouched `.pptx` churn.
  - Keep 100% of repository content in plain, clear **English** (`GEMINI.md`) and use `gemini-3.8-flash` everywhere.
- **Ask first:**
  - Regenerating or editing any `.png` illustration in `slides/assets/`.
  - Modifying `SlideCanvas.js` or `presenter.js` unless a genuine rendering bug is discovered.
- **Never:**
  - Teach deprecated ADK 1.x `SequentialAgent` / `ParallelAgent` / `LoopAgent` classes as current implementation code (only mention briefly as legacy history if relevant; always write ADK 2.0 `Workflow` / `@node` / `edges`).
  - Leak exact `lab-solution.md` `TODO` code before the lab (`#SEC` zero-spoiler rule).
  - Exceed `76` words / `410` plain chars on standard `speakerNotes` (`44–52` words on `ask_the_class`), `19` lines or `74` chars/line in `code_spotlight`, `38` chars on `spotlightSteps[].label`, or `65` chars on `verificationCommand`.
  - Push directly to `main`.

---

## Success Criteria

1. All **8** `slides/specs/module17..24-*.json` decks (`96` slides) deliver crystal-clear classroom storytelling, `.venv`-verified ADK 2.0 multi-agent & graph APIs, spoiler-free parallel walkthroughs, non-occluding callouts on all 40 plates, and 3-part teleprompter notes.
2. All 5 validation & build gates pass `50/50` (`0` errors, `0` client `speakerNotes` leaks, `0` untouched `.pptx` churn).
3. Adversarial Debate v2.0 closes with `0 OPEN` items in the Conflict Ledger.
4. Live Chrome `user-journey` audit at `1440x900` (`18px` font) confirms **`0px` vertical scroll overflow** across **all `96/96` slides** of `Modules 17–24`, `0px` horizontal clipping, 1-line `.labCmdBar`, and UX score `>= 9.5/10`.

---

## Open Questions

- None — ready for your approval to execute **Wave 3 (`Part 3: Multi-Agent Systems & Workflows`, `Modules 17–24`)**.
