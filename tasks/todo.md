# Wave 5 Tasks — Final Didactic Slides Redesign (`Modules 35–47, 49–50` -> `50/50 = 100%`)

- [x] Task 1: Branch, spec archival, and planning setup
  - Acceptance: `feat/slides-didactic-wave5-parts6-8` created off `solution`, spec archived in `specs/SPEC-slides-didactic-wave5-parts6-8.md`, `tasks/plan.md` & `tasks/todo.md` written.
  - Verify: `git branch --show-current` and file check.
  - Files: `specs/SPEC-slides-didactic-wave5-parts6-8.md`, `tasks/plan.md`, `tasks/todo.md`

- [x] Task 2A: Redesign `Modules 35–37` (`Part 6`: Spec Scaffolding, Eval/GEPA & Extensions/CI-CD)
  - Acceptance: `module35..37-*.json` authored with verified `agents-cli` flags, visual PNG inspection (`15` PNGs), non-spoiler domains, zero Vault overlap, and 3-part teleprompter notes.
  - Verify: Inline Python + PPTX validation (`0` errors).
  - Files: `slides/specs/module35-agents-cli-spec-and-scaffolding.json`, `slides/specs/module36-agents-cli-eval-and-gepa.json`, `slides/specs/module37-agents-cli-extensions-and-cicd.json`

- [x] Task 2B: Redesign `Modules 38–40` (`Part 6 Finale` Observability/Cost + `Part 7` Deployment Strategies & Cloud Run)
  - Acceptance: `module38..40-*.json` authored with verified BigQuery `v_llm_response`/FinOps, Workload Identity, and Cloud Run configs, visual PNG inspection (`15` PNGs), and Part 6 -> Part 7 bridge on Slide 12 of Module 38.
  - Verify: Inline Python + PPTX validation (`0` errors).
  - Files: `slides/specs/module38-agents-cli-observability-and-cost.json`, `slides/specs/module39-production-deployment-strategies.json`, `slides/specs/module40-deployment-cloud-run.json`

- [x] Task 2C: Redesign `Modules 41–43` (`Part 7`: GKE Autopilot, Cloud Run MCP Server & Agent Runtime)
  - Acceptance: `module41..43-*.json` authored with verified GKE Autopilot, stateless Cloud Run `streamable-http` MCP (`TransportSecuritySettings` + `redis.asyncio`), and Agent Runtime container workflows, visual PNG inspection (`15` PNGs), and non-spoiler domains.
  - Verify: Inline Python + PPTX validation (`0` errors).
  - Files: `slides/specs/module41-deployment-gke.json`, `slides/specs/module42-deploying-mcp-server-cloud-run.json`, `slides/specs/module43-deployment-agent-runtime.json`

- [x] Task 2D: Redesign `Modules 44–46` (`Part 7 Finale` Gemini Enterprise + `Part 8` Best Practices & Self-Healing Plugins)
  - Acceptance: `module44..46-*.json` authored with verified `agents-cli publish gemini`, Agent Registry, ADK 2.0 Best Practices, and `.venv` `ReflectAndRetryToolPlugin`, visual PNG inspection (`15` PNGs), and Part 7 -> Part 8 bridge on Slide 12 of Module 44.
  - Verify: Inline Python + PPTX validation (`0` errors).
  - Files: `slides/specs/module44-gemini-enterprise.json`, `slides/specs/module45-best-practices.json`, `slides/specs/module46-plugins.json`

- [x] Task 2E: Redesign `Modules 47, 49–50` (`Part 8`: Agent Skills + Shopping & Aegis Capstones — Curriculum Grand Finale)
  - Acceptance: `module47`, `module49`, and `module50` authored (`module48` Pilot untouched!) with `.venv`-verified `SkillToolset` / `load_skill_from_dir`, A2A/MCP/Workflow capstone architectures, visual PNG inspection (`15` PNGs), M47 -> M48 -> M49 -> M50 bridges, and 50-Module Grand Finale celebration on Slide 12 of Module 50.
  - Verify: Inline Python + PPTX validation (`0` errors).
  - Files: `slides/specs/module47-agent-skills.json`, `slides/specs/module49-advanced-personalized-shopping-agent.json`, `slides/specs/module50-advanced-capstone-aegis-incident-response.json`

- [x] Task 3: Selective compilation & full 50-module validation
  - Acceptance: Only `module{35..47,49,50}` recompiled; `validate_slides.py`, `validate_vaults.py`, `test_solutions.py --ignore-missing-optional`, `grade_lab.py --all`, `npm --prefix doc run build`, and `! grep -rn "speakerNotes" doc/build/assets/js/` pass `50/50`.
  - Verify: Automated CLI suite exit codes `0` and `git status` shows zero untouched `.pptx` churn (`module01..34` and `module48` untouched).
  - Files: `doc/static/decks/adk-*-module{35..47,49,50}-*.{json,pptx}`, `doc/src/data/slidesManifest.js`

- [x] Task 4: 3-Round Adversarial Debate v2.0 (`0 OPEN`)
  - Acceptance: R1 Blind (`@ux-critic`, `@qa-hunter`, `@perf-spec`, `@sec-auditor`) -> Triage & R2 Selective Cross-Fire -> R3 Judge patches applied and re-verified (`0 OPEN` in Conflict Ledger).
  - Verify: Re-run `build_slides.py --module`, `validate_slides.py`, and `npm --prefix doc run build`.
  - Files: `slides/specs/module{35..47,49,50}-*.json`, `scripts/build_slides.py`, `doc/src/components/SlidePresenter/SlideCanvas.js`

- [x] Task 5: Live Browser `user-journey` Audit (`1440x900`, `18px` Font) & `100%` Release
  - Acceptance: `180/180` Wave 5 slides verified at `0px` vertical scroll overflow and `0px` horizontal clipping (`9.9/10` UX score), 5 screenshots captured, merged `--no-ff` to `solution`, synced to `main` (`ZERO_STUDENT_MAIN_LEAKS_VERIFIED`), and Italian `50/50 (100%)` completion report delivered.
  - Verify: Live Chrome DevTools DOM telemetry + `git log` / `gh pr view`.
  - Files: `wave5_parts6_8_didactic_slides_report.md`
