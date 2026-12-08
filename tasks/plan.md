# Implementation Plan: Module 39.6 — Spec-Driven Development & Gated Architect Agents (`50` Modules)

## 1. Component & Dependency Graph

```text
[T1: Visual Assets (.webp banners + 5 Ligne Claire .png plates)] ──┐
                                                                   ├──> [T4: 12-Slide Deck + 50-Module Build & Validation]
[T2: Module 39.6 Theory, Lab, Solution & Cross-Links (30.1, 40)] ──┼──> [T5: Adversarial Debate v2.0 (R1 -> R2 -> R3, 0 OPEN)]
                                                                   │         │
[T3: 50-Module Registries, Rubrics, Vaults, UI & Timetables] ──────┘         ▼
                                                                   [T6: Live Browser User Journey + Zero-Trust Student Sim]
                                                                             │
                                                                             ▼
                                                                   [T7: Merge to solution + PR Zero-Leak Audit to main]
```

## 2. Parallel vs. Sequential Execution
- **Parallelizable upfront:** `T1` (`image-generator` visual plates & banners) runs concurrently in the background while `T2` (authoring `training/module39_6-spec-driven-development/{README.md,lab.md,lab-solution.md}` + `30.1` & `40` cross-links) and `T3` (`sidebars.js`, `ProgressContext.js`, `generate_vault_registry.py`, `definitions.py`, `index.js`, `CertificateModal`, timetables, `README.md`) are implemented.
- **Sequential verification:** `T4` (`build_slides.py`, `validate_slides.py`, `validate_vaults.py`, `test_solutions.py`, `grade_lab.py`) runs once `T1–T3` finish, followed by `T5` (3-round Adversarial Debate + Round 3 hardening), `T6` (Live Browser `user-journey` + isolated Zero-Trust `verify_sdd_architect.py` student simulation), and `T7` (`solution` merge + `sync/solution-to-main` PR audit & merge).

## 3. Risks & Mitigations
- **Risk 1 — LLM Self-Approval Bypass:** An eager model might call an approval tool in the same turn it saves `SPEC.md`. **Mitigation:** Do not expose any approval tool to `Agent(tools=[...])`; enforce turn-boundary locking (`tool_context.invocation_id != sdd:spec_invocation_id`) via `before_agent_callback` (`unlock_gate_on_human_approval`).
- **Risk 2 — Slide Text / Callout Overlap:** `validate_slides.py` enforces strict word counts (`narrativeLead` 12–42 words, item <= 48 words, >= 5 visual slides, >= 3 callout slides) and OpenXML geometry. **Mitigation:** Author `module39_6-spec-driven-development.json` to exact v3 token budgets and validate with `validate_slides.py`.
- **Risk 3 — Socratic Length Bias:** Long correct answers let students game `<SolutionVault>`. **Mitigation:** Enforce `spread <= 1.25x` across all 4 options in each of `39_6`'s 3 Socratic questions and keep the correct answer strictly longest in `<= 1/3` questions.
- **Risk 4 — Binary `.pptx` Timestamp Churn:** Running `build_slides.py --all` touches ZIP timestamps on unchanged decks. **Mitigation:** Revert untouched `.pptx` files outside `module01`, `module39_5`, and `module39_6` via `git checkout --` before committing.
