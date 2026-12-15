# Spec: Didactic Classroom Slide Redesign — Wave 5 Finale (`Part 6`, `Part 7` & `Part 8`, `Modules 35–47, 49–50`)

**Capability Map Trace:** Implements `wave-5-parts6-8-agentops-cloud-capstones` (`depends_on: wave-4-parts4-5-prod-mcp-ui`, completed in `68592b10`) — completing **`50 / 50` decks (`100%`)** of the ADK 2.0 curriculum.

---

## Assumptions Surfaced Up Front (Wave 5: `Modules 35–47, 49–50`, `15` Decks / `180` Slides)

1. **Slides-Only Scope (`Module 48` Pilot Preserved + Zero Lab / Theory / Rubric Churn):** Only `slides/specs/module{35..47,49,50}-*.json`, `doc/src/data/slidesManifest.js`, and their compiled `doc/static/decks/adk-*-module{35..47,49,50}-*.{json,pptx}` bundles are modified. `module48-spec-driven-development.json` (the approved Pilot) and all `training/module*-*/{README.md,lab.md,lab-solution.md}`, `vaultRegistry.js`, and `scripts/rubrics/definitions.py` remain **100% untouched**.
2. **Existing 75 Ligne Claire Plates Preserved + Collision-Free Floor-Accurate Callouts:** All **75 existing PNG plates** (`5` per module × `15` modules in `slides/assets/module{35..47,49,50}-*/`) are visually inspected before placing `imageCallouts` (`x ∈ [0.21, 0.79]`, `|Δx| >= 0.38` on shared horizontal bands, Floor-2 callouts anchored on middle-floor `bento_pillars` rooms `y ∈ [0.48, 0.64]`, labels `<= 19` plain chars with zero backticks) so zero badges occlude faces, heads, or focal props in Web or PPTX.
3. **Plain Classroom English + `.venv` & CLI-Verified APIs + Strict Zero-Spoiler Rule:**
   - Every `google-agents-cli` (`agents-cli` v1.16+), `gcloud`, Terraform/CI/CD, GKE Autopilot, Cloud Run, Agent Runtime, Gemini Enterprise / Agent Registry, `ReflectAndRetryToolPlugin`, `SkillToolset`, and ADK 2.0 API (`gemini-3.8-flash`, `LlmRequest.contents`, `LlmResponse.content` — **NEVER `.candidates`!**) is verified directly against `.venv` `google.adk`, installed `google-agents-cli-*` skills, and each module's `README.md` / `lab-solution.md`.
   - Every `code_spotlight` uses a **vivid parallel domain** (`100%` non-spoiler of `lab-solution.md` `TODO` code), and every `ask_the_class` poll tests a **distinct runtime/architectural scenario** with **zero overlap** against `vaultRegistry.js` or `README.md` `<KnowledgeCheck>` questions (`<= 2` inline backtick spans per option, `88–104` plain chars across all 4 choices so the correct option is never systematically longest).
4. **Hardened Box & Zero-Freeze 3-Part Teleprompter Caps (`0px` Scroll at `18px`):**
   - Standard slides: `**OPENING HOOK:**` → `**POINT AT SCREEN:**` (with `(Press Space or ↓ for Steps 1 → 2 → 3)` on `code_spotlight`) → `**NEXT SLIDE BRIDGE:**` (`50–66` words, `<= 365` plain chars).
   - `ask_the_class` slides: `**OPENING HOOK:**` → `**FACILITATION CUE (Wait 15s • Keys 1–4 mark votes • Press Space to reveal):**` → `**NEXT SLIDE BRIDGE:**` (`42–48` words, `<= 265` plain chars, `explanation <= 215` chars, balanced across `A, B, C, D`).
   - `lab_briefing` slides: `**OPENING HOOK:**` → `**POINT AT SCREEN:**` → `**LAB TIMER CUE (Keep Slide 11 Projected • Click XXm in Top Bar):**` (`50–66` words, `<= 365` plain chars, `workspacePath <= 34` chars, `steps[].title <= 28` chars, `steps[].detail <= 105` clean chars, `verificationCommand <= 60` chars).
   - Final `debrief` slide: 3-part spoken notes (`**OPENING HOOK:**` → `**POINT AT SCREEN:**` → `**WRAP-UP CUE:**`, `48–64` words, `<= 365` plain chars).
5. **Selective Per-Module Compilation (`--module`):** Compile strictly `module35..47` and `module49..50` via `scripts/build_slides.py --module <slug>` so `module01..34` and `module48` `.pptx` binaries experience **zero ZIP timestamp churn**.

---

## Objective

Redesign the final **15 slide decks across `Part 6: AgentOps & Google Agents CLI` (`Modules 35–38`), `Part 7: Cloud Runtimes & Enterprise` (`Modules 39–44`), and `Part 8: Capstone & Best Practices` (`Modules 45–47, 49–50`) — `180` slides total** so an instructor can present production AgentOps, Cloud Run/GKE/Agent Runtime deployments, Gemini Enterprise governance, self-healing plugins, agent skills, and both distributed capstones in plain, everyday classroom language—achieving `50 / 50` (`100%`) curriculum completion with `0px` teleprompter scroll at `18px`.

### Wave 5 Module-by-Module Didactic Classroom Arc (`Modules 35–47, 49–50`)

| Mod | Part | Spec File | Plain-Language Classroom Story & Non-Spoiler Walkthroughs (`12` Slides Each) |
| :---: | :---: | :--- | :--- |
| **`35`** | P6 | `module35-agents-cli-spec-and-scaffolding.json` | **From Laptop Toy to Production Repo (`agents-cli scaffold`):** Why hand-rolled agent folders break on day two of team collaboration → scaffolding golden-path repos (`scaffold create`, `scaffold enhance`, built-in A2A & coding skills) → Lab 35 Stateful Triage & Built-In A2A. |
| **`36`** | P6 | `module36-agents-cli-eval-and-gepa.json` | **The Quality Flywheel (`agents-cli eval`, User Sim & GEPA):** Moving beyond manual prompt tweaking → cloud rubric judges, multi-turn synthetic user simulation, and **Genetic-Pareto (GEPA)** automated prompt optimization → Lab 36 Quality Flywheel on `support-ops-agent`. |
| **`37`** | P6 | `module37-agents-cli-extensions-and-cicd.json` | **Automated Release Gates (`agents-cli` Extensions & GitOps CI/CD):** Why manual laptop deploys cause Friday outages → custom CLI pre-deploy extensions, polyglot templates, and GitHub Actions / Cloud Build promotion gates → Lab 37 CLI Extensions & GitOps CI/CD. |
| **`38`** | P6 | `module38-agents-cli-observability-and-cost.json` | **Part 6 Finale — Cloud Telemetry, BigQuery Analytics & FinOps:** Turning opaque token bills into queryable SQL insights → BigQuery Agent Analytics, Cloud Trace correlation, and token/model cost guardrails → Lab 38 Enterprise Telemetry & FinOps. |
| **`39`** | P7 | `module39-production-deployment-strategies.json` | **Choosing the Right Cloud Home & Zero-Key Auth (`Workload Identity`):** Why exported JSON service-account keys are ticking time bombs → comparing Cloud Run vs GKE Autopilot vs Agent Runtime + keyless IAM & pre-flight audits → Lab 39 Multi-Target Runtime Promotion. |
| **`40`** | P7 | `module40-deployment-cloud-run.json` | **Serverless Scale-to-Zero Agents (`Cloud Run`):** Going from local port `8000` to an HTTPS autoscaling endpoint in minutes → container lifecycle, Secret Manager injection, concurrency tuning, and `agents-cli deploy` → Lab 40 Deploying to Cloud Run. |
| **`41`** | P7 | `module41-deployment-gke.json` | **Full Cluster Control Without Node Babysitting (`GKE Autopilot`):** When platform teams need custom VPCs, sidecars, or GPU/Kubernetes policies → Workload Identity Federation for GKE, Horizontal Pod Autoscaling, and `Deployment`/`Service` manifests → Lab 41 GKE Autopilot Challenge. |
| **`42`** | P7 | `module42-deploying-mcp-server-cloud-run.json` | **Sharing MCP Tool Servers Across Teams (`Stateless HTTP MCP on Cloud Run`):** Moving beyond laptop `stdio` subprocesses → stateless `streamable-http` MCP servers on Cloud Run, IAM bearer auth, and remote `StreamableHTTPConnectionParams` → Lab 42 Stateless Cloud Run MCP Server. |
| **`43`** | P7 | `module43-deployment-agent-runtime.json` | **Managed Sessions & Memory Out of the Box (`Agent Runtime`):** When you want managed state, session persistence, and lifecycle operations without managing databases yourself → container-based Agent Runtime deployment & invocation → Lab 43 Agent Runtime Deployment. |
| **`44`** | P7 | `module44-gemini-enterprise.json` | **Part 7 Finale — Publishing to Workforce & Governing the Fleet (`Gemini Enterprise` & `Agent Registry`):** Connecting engineering agents to business users safely → `agents-cli publish gemini`, ADK vs A2A registration, OAuth workforce identity, and fleet governance → Lab 44 Gemini Enterprise & Fleet Governance. |
| **`45`** | P8 | `module45-best-practices.json` | **The Production Architecture Playbook (`ADK 2.0 Best Practices`):** Pulling Parts 1–7 into one crisp architectural checklist → deterministic vs LLM boundaries, context hygiene, idempotent tools, latency budgets, and layered testing → Lab 45 Production-Ready ADK 2.0 Agent. |
| **`46`** | P8 | `module46-plugins.json` | **Self-Healing Tool Recovery (`ReflectAndRetryToolPlugin` & Custom Plugins):** Why transient API hiccups and malformed tool args shouldn't crash user turns → structured error reflection, bounded retry budgets, and custom recovery plugins → Lab 46 Self-Healing Tool Recovery. |
| **`47`** | P8 | `module47-agent-skills.json` | **On-Demand Domain Playbooks Without Prompt Bloat (`SkillToolset` & `SKILL.md`):** Why stuffing 15 SOP manuals into `instruction` ruins latency and accuracy → progressive disclosure (`L1` metadata → `L2` `SKILL.md` → `L3` references) with `SkillToolset` (bridging into Module 48 SDD!) → Lab 47 Agent Skills. |
| **`49`** | P8 | `module49-advanced-personalized-shopping-agent.json` | **Capstone 1 of 2 — Distributed Multimodal Commerce (`A2A` + Vision + Catalog):** Architecting a realistic multi-service retail concierge combining multimodal visual search, stateful preferences, and remote A2A specialists → Lab 49 Distributed Personalized Shopping Challenge. |
| **`50`** | P8 | `module50-advanced-capstone-aegis-incident-response.json` | **Capstone 2 of 2 (Curriculum Grand Finale) — `Aegis` Autonomous Incident Response & AgentOps:** Combining programmable ADK 2.0 graphs, MCP runbooks, HITL blast-radius gates, `BasePlugin` safety/telemetry shields, and automated `adk eval` gates → Lab 50 Aegis Incident Response Challenge. |

---

## Tech Stack

- **Dual-Engine Slide Compiler v3:** `scripts/build_slides.py` + `scripts/validate_slides.py` (`python-pptx`, `Pillow`, native `python` / `bash` / `json` / `markdown` syntax highlighting in both `SlideCanvas.js` and OpenXML `.pptx`).
- **Existing Visual Assets:** `slides/assets/module35-*/` .. `slides/assets/module47-*/` and `slides/assets/module49-*/` .. `slides/assets/module50-*/` (`75` Ligne Claire PNG plates).
- **Web Presenter & Teleprompter Console:** `doc/src/pages/presenter.js` + `doc/src/components/SlidePresenter/`.

---

## Commands

```bash
# 1. Compile ONLY the 15 redesigned Wave 5 decks (zero binary churn on 01..34 and 48)
for m in \
  module35-agents-cli-spec-and-scaffolding \
  module36-agents-cli-eval-and-gepa \
  module37-agents-cli-extensions-and-cicd \
  module38-agents-cli-observability-and-cost \
  module39-production-deployment-strategies \
  module40-deployment-cloud-run \
  module41-deployment-gke \
  module42-deploying-mcp-server-cloud-run \
  module43-deployment-agent-runtime \
  module44-gemini-enterprise \
  module45-best-practices \
  module46-plugins \
  module47-agent-skills \
  module49-advanced-personalized-shopping-agent \
  module50-advanced-capstone-aegis-incident-response; do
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
specs/SPEC-slides-didactic-wave5-parts6-8.md                → Approved Wave 5 specification
slides/specs/module35..38-*.json                            → Part 6 (4 redesigned AgentOps & Agents CLI decks)
slides/specs/module39..44-*.json                            → Part 7 (6 redesigned Cloud Runtimes & Enterprise decks)
slides/specs/module45..47,49..50-*.json                     → Part 8 (5 redesigned Best Practices, Plugins, Skills & Capstone decks)
doc/static/decks/adk-*-module{35..47,49,50}-*.{json,pptx}   → Recompiled Web & PowerPoint/Google Slides bundles
```

---

## Code Style (Slide & Teleprompter Standard — Hardened v3)

```json
{
  "id": "m47-07-code-skilltoolset",
  "archetype": "code_spotlight",
  "subtitlePill": "Act III • Python Walkthrough 1 / 2",
  "title": "Python 1/2: Loading On-Demand Playbooks with `SkillToolset`",
  "narrativeLead": "Point **`SkillToolset`** at a folder of `SKILL.md` directories so **`gemini-3.8-flash`** loads full instructions **only when a task matches**.",
  "filename": "compliance_desk/agent.py",
  "language": "python",
  "code": "from pathlib import Path\nfrom google.adk import Agent\nfrom google.adk.skills import load_skill_from_dir\nfrom google.adk.tools.skill_toolset import SkillToolset\n\nSKILLS_DIR = Path(__file__).parent / \"skills\"\naudit_skill = load_skill_from_dir(SKILLS_DIR / \"vendor-audit\")\n\nroot_agent = Agent(\n    name=\"compliance_desk\",\n    model=\"gemini-3.8-flash\",\n    instruction=\"Use specialized skills for vendor compliance reviews.\",\n    tools=[SkillToolset(skills=[audit_skill])],\n)",
  "spotlightSteps": [
    {
      "lines": [6, 7],
      "label": "Load Skill Metadata at Startup",
      "caption": "Only compact Level-1 `name` and `description` frontmatter enter the initial prompt—saving thousands of idle tokens."
    },
    {
      "lines": [9, 14],
      "label": "Attach SkillToolset to Agent",
      "caption": "When a prompt matches `vendor-audit`, `SkillToolset` injects the full Level-2 `SKILL.md` playbook on demand."
    }
  ],
  "speakerNotes": "**OPENING HOOK:** \"Look at Lines 6–7—instead of pasting 3,000 lines of manuals into `instruction`, we load only two lines of frontmatter!\"\n\n**POINT AT SCREEN (Press Space or ↓ for Steps 1 → 2):**\n• **Lines 6–7:** `load_skill_from_dir` reads compact YAML metadata at startup.\n• **Lines 9–14:** `SkillToolset` loads full `SKILL.md` steps on demand.\n\n**NEXT SLIDE BRIDGE:** \"Now let's look inside the `SKILL.md` file itself!\""
}
```

---

## Testing Strategy

1. **Visual Plate & Collision Math Inspection (`75/75` PNGs):** Visually inspect every Ligne Claire PNG in `slides/assets/module{35..47,49,50}-*/` before placing `imageCallouts` (`x ∈ [0.21, 0.79]`, `|Δx| >= 0.38` on shared bands, Floor-2 callouts anchored on `y ∈ [0.50, 0.64]`, `0` face/prop occlusions).
2. **`.venv` & `google-agents-cli` Verification (Zero-Trust Check):** Cross-check every ADK 2.0 class (`ReflectAndRetryToolPlugin`, `SkillToolset`, `load_skill_from_dir`, `Workflow`, `to_a2a`, `RemoteA2aAgent`, `McpToolset`) and `agents-cli` subcommand (`scaffold`, `eval`, `deploy`, `publish gemini`) against `.venv`, installed `google-agents-cli-*` skills, and `training/module{35..47,49,50}-*/{README.md,lab.md,lab-solution.md}`.
3. **Automated Suite (`50/50 PASS`):** `validate_slides.py`, `validate_vaults.py`, `test_solutions.py --ignore-missing-optional`, `grade_lab.py --all`, and `npm --prefix doc run build` + `! grep -rn "speakerNotes" doc/build/assets/js/`.
4. **3-Round Adversarial Debate v2.0 (`0 OPEN`) + Live Browser `user-journey` (`1440x900`, `18px` Font):** Programmatically verify **`0px` vertical scroll overflow** across **all `180/180` slides** of `Modules 35–47, 49–50` (plus a full 50-module sanity sweep!), **`0px` horizontal clipping**, single-line `.labCmdBar` & `.labMetaTag`, `75/75` loaded WebPs, `0` console errors/warnings, and 5 live `1440x900` screenshots.

---

## Boundaries

- **Always:**
  - Work on a dedicated feature branch `feat/slides-didactic-wave5-parts6-8` off `solution`.
  - Keep `module48-spec-driven-development.json`, all `README.md`, `lab.md`, `lab-solution.md`, `vaultRegistry.js`, and `scripts/rubrics/definitions.py` 100% untouched.
  - Use `gemini-3.8-flash` (never `3.5`) and ADK 2.0 `.content` / `.contents` accessors exclusively (`GEMINI.md`: NEVER `.candidates`!).
  - Compile only `module{35..47,49,50}` with `--module` so `git status` shows zero untouched `.pptx` churn.
  - Keep 100% of repository content in plain, clear **English** (`GEMINI.md`).
- **Ask first:**
  - Regenerating or editing any `.png` illustration in `slides/assets/`.
  - Modifying `SlideCanvas.js` or `presenter.js` unless a genuine rendering bug is uncovered.
- **Never:**
  - Leak exact `lab-solution.md` `TODO` code or overlap `ask_the_class` with `vaultRegistry.js` / `README.md` `<KnowledgeCheck>` questions (`#SEC` zero-spoiler rule).
  - Exceed `66` words / `365` plain chars on standard `speakerNotes` (`42–48` words on `ask_the_class`), `19` lines or `72` chars/line in `code_spotlight`, `128` clean chars on `spotlightSteps[].caption`, or `60` chars on `verificationCommand`.
  - Push directly to `main`.

---

## Success Criteria

1. All **15** `slides/specs/module{35..47,49,50}-*.json` decks (`180` slides) deliver crystal-clear classroom storytelling, verified `agents-cli` & ADK 2.0 APIs, spoiler-free parallel walkthroughs, non-occluding callouts on all 75 plates, and 3-part teleprompter notes—completing **`50 / 50` (`100%`)** of the curriculum.
2. All 5 validation & build gates pass `50/50` (`0` errors, `0` client `speakerNotes` leaks, `0` untouched `.pptx` churn).
3. Adversarial Debate v2.0 closes with `0 OPEN` items in the Conflict Ledger.
4. Live Chrome `user-journey` audit at `1440x900` (`18px` font) confirms **`0px` vertical scroll overflow** across **all `180/180` Wave 5 slides** (`600+` total curriculum slides zero-scroll!), `0px` horizontal clipping, 1-line `.labCmdBar` & `.labMetaTag`, and UX score `>= 9.5/10`.

---

## Open Questions

- None — ready for your approval to execute **Wave 5 (`Parts 6–8`, `Modules 35–47, 49–50` — Final 15 Decks to `100%`)**.
