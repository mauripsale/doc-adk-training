# Implementation Plan: Wave 3 Didactic Slide Redesign (`Part 3: Multi-Agent Systems & Workflows`, `Modules 17–24`)

**Spec Reference:** `specs/SPEC-slides-didactic-wave3-part3.md`

## 1. Architecture & Dependency Order
1. **Phase 1 — Branch & Plan Setup:** Create `feat/slides-didactic-wave3-part3` off `solution`, commit-stage spec, plan, and task list.
2. **Phase 2 — Parallel 4-Pair Deck Authoring (`Modules 17–24`):**
   - Worker Pair A (`Modules 17–18`): `module17-intro-to-multi-agent-systems.json` + `module18-collaborative-teams.json` (+ visual inspection of 10 PNGs & `.venv` ADK 2.0 `sub_agents`/`mode`/`rerun_on_resume` verification).
   - Worker Pair B (`Modules 19–20`): `module19-static-orchestration.json` + `module20-dynamic-orchestration.json` (+ visual inspection of 10 PNGs & `.venv` ADK 2.0 `Workflow`/`edges`/`@node`/`NodeContext`/`ctx.run_node` verification).
   - Worker Pair C (`Modules 21–22`): `module21-structured-routing.json` + `module22-cyclic-workflows.json` (+ visual inspection of 10 PNGs & `.venv` ADK 2.0 Dictionary Edges / `ctx.route` / cyclic `@node` & `Workflow` verification).
   - Worker Pair D (`Modules 23–24`): `module23-distributed-graphs.json` + `module24-mas-knowledge-milestone.json` (+ visual inspection of 10 PNGs & `.venv` ADK 2.0 `to_a2a`/`RemoteA2aAgent` verification).
3. **Phase 3 — Selective `--module` Compilation & Automated Gate Suite:**
   - Compile strictly `module17..24` via `scripts/build_slides.py --module <slug>` (`0` `.pptx` timestamp churn on `01..16` and `25..50`).
   - Run `validate_slides.py`, `validate_vaults.py`, `test_solutions.py --ignore-missing-optional`, `grade_lab.py --all`, and `npm --prefix doc run build`.
4. **Phase 4 — 3-Round Adversarial Debate v2.0 (`0 OPEN`):**
   - Round 1 Blind Audit (`@ux-critic`, `@qa-hunter`, `@perf-spec`, `@sec-auditor` in parallel).
   - Coordinator Triage & Round 2 Selective Cross-Fire (`MAX_CROSSFIRE_ROUNDS = 1`, `Evidence-or-Hold`).
   - Round 3 Judge Resolution (`0 OPEN` in Conflict Ledger) + selective recompile & re-validation.
5. **Phase 5 — Live Browser `user-journey` (`1440x900`, `18px` Font) & Release:**
   - Programmatically audit 100% of slides across `Modules 17–24` (`96/96` slides) in `/presenter` (`0px` vertical scroll overflow, `0px` horizontal clipping, single-line `.labCmdBar`, `40/40` PNGs loaded, `0` console errors/warnings) + capture 5 `1440x900` screenshots.
   - Merge `--no-ff` into `solution`, push `origin/solution`, verify `main` student branch cleanliness, and deliver Italian visual carousel report.

## 2. Risks & Mitigations
- **Risk: Legacy ADK 1.x Multi-Agent Syntax (`SequentialAgent` / `ParallelAgent` / `LoopAgent`):** Every author verifies ADK 2.0 `Workflow(edges=[...])`, `@node`, `NodeContext`, `ctx.run_node`, `ctx.route`, `to_a2a`, and `RemoteA2aAgent` directly against `.venv` `google.adk` source and `training/module17..24-*/lab-solution.md`.
- **Risk: Callout Collision or Wrong-Floor Cutaway Placement:** Enforce `x ∈ [0.21, 0.79]`, `|Δx| >= 0.36` on shared bands, Floor-2 callouts anchored on middle floor `y ∈ [0.50, 0.64]` in 3-story `bento_pillars` plates, and `label <= 19` chars.
- **Risk: Duplicate Socratic Polls Across Part 3:** Assign distinct poll topics per module (M17: `description` routing vs `instruction`; M18: `rerun_on_resume` / `task` vs `single_turn`; M19: unique `output_key` on parallel branches; M20: `@node` deterministic check vs LLM routing; M21: Dictionary Edges / `ctx.route` key mismatch; M22: missing `max_iterations` infinite loop; M23: `/.well-known/agent.json` Agent Card & port/context; M24: picking simplest pattern over over-engineered A2A).
