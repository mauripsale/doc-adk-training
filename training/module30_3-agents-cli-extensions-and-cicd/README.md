---
sidebar_position: 1
title: "Module 30.3: CLI Extensions, Polyglot Templates & GitOps CI/CD"
pagination_label: "Module 30.3: Extensions, Polyglot Templates & CI/CD — 📖 Theory & Overview"
---

# Module 30.3: CLI Extensions, Polyglot Templates & GitOps CI/CD

## Theory

![CLI Extensions, Polyglot Templates & GitOps CI/CD Architecture (Light)](img/hero-light.webp#gh-light-mode-only)
![CLI Extensions, Polyglot Templates & GitOps CI/CD Architecture (Dark)](img/hero-dark.webp#gh-dark-mode-only)
*Figure: Enterprise governance and delivery pipeline combining `agents-cli-extension/v1alpha1` command interception, polyglot scaffolding (`adk` / `adk_go` / remote templates), and two-tier GitOps CI/CD promotion.*

### Why Governance Must Live Inside the CLI Surface

In Module 30.2, you learned both how `agents-cli v1.16+` gates individual evaluation runs (`thresholds:` in `eval_config.yaml` and `--fail-under`) **and** the three production gaps that standalone eval flags cannot close on their own:
1. **Ungated `deploy` calls:** Running `agents-cli deploy` directly never checks whether `eval run` was executed on the current repository state—or whether `eval_config.yaml` left `thresholds:` commented out (`RESULT: NOT GATED` → `exit 0`).
2. **Silent `eval generate` crash drops:** If 9 out of 10 dataset cases crash during inference (HTTP `500`/timeout) and 1 easy case survives, `eval generate` writes only `EvaluationDataset(eval_cases=successes)` to `traces_file`, allowing `--fail-under` to exit `0` unless a gate verifies `num_cases_total >= min_cases`!
3. **Async cloud jobs & multi-repo drift:** `eval submit` ignores local `thresholds:`, and optional bash scripts on an internal wiki inevitably drift across teams.

Platform engineering teams need three capabilities to standardize AgentOps across dozens of repositories without maintaining brittle fork scripts:

1. **CLI Command Governance (`agents-cli-extension/v1alpha1`):** Add organization-specific commands (such as `agents-cli check-gate` or `agents-cli sbom-audit`) and transparently wrap built-in commands like `agents-cli deploy` so compliance, rubric thresholds, and `num_cases_total` coverage gates execute *automatically* before any container is rolled out.
2. **Polyglot & Custom Template Standardization:** Scaffold both Python ADK (`--agent adk_python` or its alias `--agent adk`), Go ADK (`--agent adk_go`), and custom organization or third-party framework templates (`local@`, `google/agents-cli-extensions/core/...`, `https://github.com/org/repo/path@ref`, `--base-template`) under one unified operational contract.
3. **In-Place Promotion & Two-Tier GitOps CI/CD:** Upgrade a validated `--prototype` agent in place via `agents-cli scaffold enhance`—preserving `app/agent.py` and `.env` untouched—while layering keyless Workload Identity Federation (`wif.tf`), Staging load tests, and manual Production approval gates.

---

### Deep Dive: The `agents-cli-extension/v1alpha1` Extension System

An `agents-cli` extension is a directory containing an **`agents-cli-extension.yaml`** manifest that contributes new subcommands or wraps existing built-in commands. Extensions use the **exact same YAML format** whether authored ad-hoc at the root of a single project or published in a central Git repository for an entire engineering organization.

#### 1. Precedence, Scope Hierarchy & Pinning

When `agents-cli` starts up, it discovers extensions across scopes and merges their command contributions in strict priority order:

| Priority | Scope | Manifest & Storage Location | How It Is Activated & Shared |
| :--- | :--- | :--- | :--- |
| **1 (Highest)** | **Project Scope** | `./agents-cli-extension.yaml` *(inline)*<br/>`./agents-cli-extensions.yaml` + `./extensions/<name>/` *(pinned)* | Auto-loaded for the repository in `cwd`. Committed to Git so every teammate and CI runner enforces the exact same gates automatically. |
| **2** | **User Scope (`--global`)** | `~/.config/agents-cli/agents-cli-extensions.yaml`<br/>`~/.config/agents-cli/extensions/<name>/` | Installed via `agents-cli extension add <ref> --global`. Applies across all projects on your workstation (and even outside any project). |
| **3 (Lowest)** | **Built-in CLI** | Bundled inside `google-agents-cli` | Default implementation executed when no active extension overrides the target command (or when overrides are bypassed). |

Key lifecycle mechanics for enterprise teams:
* **Cross-scope resolution:** If both User scope and Project scope define the same command (for example, `deploy`), **Project scope always wins**. Running `agents-cli extension list` or `agents-cli info` prints every active extension, its scope, and any shadowed conflicts.
* **Same-scope conflict protection:** If two extensions within the *same* scope claim the same command, `agents-cli` applies a deterministic **first-wins** rule, logs a warning, and records the collision in `agents-cli info`.
* **Immutable SHA pinning & team skills:** Running `agents-cli extension add acme/agentops-extensions#release-gate --ref v1.2.0` resolves `v1.2.0` to an exact Git commit `sha`, records `source` / `ref` / `sha` in `agents-cli-extensions.yaml` (kept separate from `agents-cli-manifest.yaml` so extension updates never touch scaffold metadata), vendors the code under `extensions/`, and syncs any bundled `skills:` into `.agents/skills/`. Fresh checkouts and offline CI jobs re-materialize pinned copies via `agents-cli install` without advancing the pin.

#### 2. Strict Manifest Anatomy (`schema: agents-cli-extension/v1alpha1`)

The extension loader validates `agents-cli-extension.yaml` using a strict Pydantic model (`extra="forbid"`). Any unknown or misspelled top-level key—such as writing Kubernetes-style `apiVersion:` instead of `schema:`—fails loudly instead of silently doing nothing:

```yaml
# yaml-language-server: $schema=https://raw.githubusercontent.com/google/agents-cli/main/schemas/agents-cli-extension-v1alpha1.schema.json
schema: agents-cli-extension/v1alpha1
name: enterprise-release-gate
description: Enforces minimum evaluation rubric scores before permitting cloud deploy.
requires:
  agents_cli: ">=1.16,<2"
  on_incompatible: error  # fail-closed: error | warn

commands:
  add:
    check-gate:
      run: ["uv", "run", "python", "scripts/verify_eval_gate.py"]
      description: Verify the latest evaluation scorecard in artifacts/grade_results/.
  override:
    deploy:
      run: ["uv", "run", "python", "scripts/verify_eval_gate.py", "--delegate-deploy"]
      description: Validate evaluation scorecard before delegating to built-in deploy.
```

> **Compatibility Enforcement (`on_incompatible: warn` vs `error`):** Always declare a `requires.agents_cli` range matching your tested CLI version (`>=1.16,<2`). In `warn` mode, an out-of-range CLI prints a warning and still runs the extension. In `error` mode, if a developer upgrades `agents-cli` outside the supported range, `agents-cli` **blocks the overridden command with remediation instructions** rather than silently falling back to the built-in command—preventing an unguarded `deploy` from bypassing a mandatory security gate!

#### 3. `commands.add` vs `commands.override` (And Why Group Overrides Are Rejected)

`agents-cli` separates command registration into two explicit contracts so extensions never accidentally clobber CLI functionality:

* **`commands.add` (Brand-New Commands + Collision Protection):** Registers a new top-level command (e.g., `check-gate` → `agents-cli check-gate`) or a new single-level subcommand under an existing group (e.g., `eval.audit` → `agents-cli eval audit`). If `commands.add` names an existing built-in command like `deploy` or `lint`, `agents-cli` **refuses to register it** and warns you to use `commands.override` instead.
* **`commands.override` (Wrapping Leaf & Dotted Subcommands):** Intercepts an existing leaf command (`deploy`) or single-level dotted subcommand (`eval.generate`). `agents-cli` also automatically mirrors overrides across registered command aliases (for example, overriding `scaffold.create` also intercepts the top-level `create` alias) and honors overrides during internal cross-calls (for example, `agents-cli eval run` dispatches to an active `eval.generate` override).
* **Why Overriding a Command Group (e.g., `eval` or `scaffold`) Is Rejected:** Built-in groups like `eval` are Click `Group` routers housing multiple independent subcommands (`eval generate`, `eval grade`, `eval compare`, `eval analyze`, `eval optimize`, `eval dataset`). Allowing an extension to override `eval` as a whole would **wipe out the entire subcommand tree** and break every sibling command. Therefore, `agents-cli` rejects group overrides (`cannot override command group 'eval'; override a subcommand instead`) so peer subcommands retain their built-in behavior.
* **Non-Overridable Recovery Commands:** `install`, `info`, `login`, `setup`, `update`, `extension`, `extension.add`, `extension.list`, `extension.remove`, and `extension.update` are permanently protected (`RECOVERY_COMMANDS`)—so `agents-cli info` and `extension remove` remain unhijackable even inside an untrusted or broken repository.

#### 4. No-Shell Execution Security & Loop Prevention (`AGENTS_CLI_DISABLE_OVERRIDES=1`)

Every extension command runs under a hardened subprocess contract:

1. **No-Shell `argv` Vector (`run:`):** `run:` must be a non-empty list of strings starting with an explicit executable or interpreter (such as `["uv", "run", "python", "scripts/verify_eval_gate.py"]`), **never** a shell command line (`sh -c "..."`). User arguments typed after the command name (such as `--dry-run --project my-gcp-proj`) are appended verbatim to the `argv` vector with `shell=False`, eliminating shell metacharacter injection and ensuring cross-platform portability across macOS, Linux, and Windows.
2. **Working Directory & Path Expansion:** `agents-cli` executes the child process with `cwd` set to the project root (or the caller's working directory when invoked outside a project), automatically resolves relative script paths inside `run:` against the extension directory, and merges two environment variables into the child's environment (`os.environ`):
   * **`AGENTS_CLI_EXTENSION_DIR`:** Absolute path to the extension's root directory so wrapper scripts can reliably locate sibling helper scripts, schemas, or templates regardless of caller `cwd`.
   * **`AGENTS_CLI_DISABLE_OVERRIDES=1`:** Automatic re-entrancy guard preventing infinite recursion.
3. **Loop Prevention via `AGENTS_CLI_DISABLE_OVERRIDES=1`:** Suppose your `commands.override.deploy` script validates the latest evaluation scorecard and then runs `agents-cli deploy "$@"`. Without a guard, that inner `agents-cli deploy` call would trigger your `deploy` override again in an infinite fork loop! Because `agents-cli` automatically exports `AGENTS_CLI_DISABLE_OVERRIDES=1` into the override child process, the inner `agents-cli deploy` call sees `AGENTS_CLI_DISABLE_OVERRIDES=1`, skips extension loading completely, and delegates cleanly to the **real built-in `deploy` command**:

```mermaid
sequenceDiagram
    autonumber
    actor Dev as Developer / CI Runner
    participant CLI1 as agents-cli (Outer Process)
    participant Gate as scripts/verify_eval_gate.py
    participant Disk as artifacts/grade_results/
    participant CLI2 as agents-cli (Inner Re-Entry)

    Dev->>CLI1: agents-cli deploy --dry-run --project demo-proj
    Note over CLI1: Loads ./agents-cli-extension.yaml<br/>Matches commands.override.deploy
    CLI1->>Gate: Spawn argv (no shell) + append ["--dry-run", "--project", "demo-proj"]<br/>env: AGENTS_CLI_DISABLE_OVERRIDES=1, AGENTS_CLI_EXTENSION_DIR=...
    Gate->>Disk: Read newest results_*.json scorecard
    alt Missing scorecard OR metric score < MIN_EVAL_SCORE
        Disk-->>Gate: Score = 2.0 (< 4.0 threshold)
        Gate-->>CLI1: Exit code 1 (Deployment Blocked!)
        CLI1-->>Dev: Non-zero exit 1 (Cloud rollout aborted)
    else All metrics >= MIN_EVAL_SCORE
        Disk-->>Gate: Score = 4.8 (>= 4.0 threshold)
        Gate->>CLI2: subprocess.run(["agents-cli", "deploy", "--dry-run", "--project", "demo-proj"])<br/>(inherits AGENTS_CLI_DISABLE_OVERRIDES=1)
        Note over CLI2: Sees AGENTS_CLI_DISABLE_OVERRIDES=1<br/>Skips extension overrides -> runs built-in deploy!
        CLI2-->>Gate: Prints gcloud / runtime dry-run plan (Exit 0)
        Gate-->>CLI1: Exit code 0
        CLI1-->>Dev: Gate passed & built-in deploy completed cleanly
    end
```

*(Tip: Humans debugging a misbehaving extension interactively can also use the same variable directly from their shell—`AGENTS_CLI_DISABLE_OVERRIDES=1 agents-cli deploy --dry-run`—to bypass overrides for a single invocation.)*

---

### Polyglot & Organization Template Ecosystem

Because every `agents-cli` deployment target (**Agent Runtime**, **Cloud Run**, and **GKE**) is **container-based**, your agent runtime contract is defined by HTTP/A2A and OpenTelemetry rather than a single programming language.

#### 1. Python ADK (`--agent adk`) vs Go ADK (`--agent adk_go`)

`adk` (Python, default) and `adk_go` (Go, `google.golang.org/adk/v2`) are the two first-party ADK templates shipped inside `agents-cli`. Both wire up `gemini-3.8-flash`, built-in A2A discovery (`/.well-known/agent-card.json`), evaluation endpoints, and Cloud Trace out of the box:

| Dimension | Python ADK (`--agent adk`) | Go ADK (`--agent adk_go`) |
| :--- | :--- | :--- |
| **Scaffold Command** | `agents-cli create my-py-agent --agent adk --prototype` | `agents-cli create my-go-agent --agent adk_go --prototype` |
| **Agent Entrypoint** | `app/agent.py` (`root_agent` + `App(name="app", ...)`) | `app/agent.go` (`NewRootAgent(ctx) (agent.Agent, error)` via `llmagent.New`) |
| **HTTP & A2A Launcher** | `app/fast_api_app.py` + `app/app_utils/a2a.py` (Uvicorn/FastAPI) | `main.go` (`universal.NewLauncher` + `a2a.NewLauncher()` + `-path_prefix /`) & `appurl.go` |
| **Telemetry Wiring** | `get_fast_api_app(otel_to_cloud=True)` | `observability.go` (OpenTelemetry spans & Cloud Trace exporter) |
| **Container Build** | `uv sync --frozen` Python slim image (`uv.lock`) | Multi-stage Go build compiling a static native binary (`go.mod` / `go.sum`) |
| **Tests & Load Suite** | `pytest` (`tests/unit/`, `tests/integration/`) + `tests/load_test/` | `go test ./...` (`app/agent_test.go`, `e2e/integration/`) + `e2e/load_test/` |

#### 2. Remote, Framework & Organization Templates (`google/agents-cli-extensions`, `local@`, Git URLs, `--base-template`)

`adk_python` (alias `adk`, the default) and `adk_go` are the only two built-in templates shipped inside `agents-cli` itself (remember from Module 30.1 that domain capabilities like RAG or Memory Bank live as Clone-and-Study recipes in `google/adk-recipes`, not `adk@` flags). Beyond those two built-ins, `--agent` (`-a`) accepts local paths and remote Git repository templates so platform teams and external ecosystems can distribute opinionated starter kits without global installation:

```bash
# 1. First-party non-ADK framework templates in google/agents-cli-extensions
#    (bundles its own project-scoped agents-cli-extension.yaml!)
agents-cli create lc-support-bot \
  --agent google/agents-cli-extensions/core/langchain/template \
  --prototype

# 2. Migrate or scaffold a Claude Agent SDK project via google/agents-cli-extensions
agents-cli create claude-support-bot \
  --agent google/agents-cli-extensions/core/claude/template \
  --prototype

# 3. Local organization template directory (ideal while developing custom templates)
agents-cli create internal-bot --agent local@../platform-templates/soc2-adk --prototype

# 4. Layering a remote org template over a specific CLI base template (--base-template / -bt)
agents-cli create custom-py-bot \
  --agent https://github.com/acme-corp/agent-templates/triage@main \
  --base-template adk_python \
  --deployment-target cloud_run
```

* **Framework templates carry their own extensions:** When you scaffold from `google/agents-cli-extensions/core/langchain/template` or `google/agents-cli-extensions/core/claude/template` (replacing the deprecated `google/agents-cli/extensions/` paths), the template includes a project-scoped `agents-cli-extension.yaml` that overrides framework-specific hooks like `eval.generate` while reusing `agents-cli`'s Terraform, CI/CD, and `deploy` machinery unchanged.
* **`--base-template` (`-bt`):** Supplies the foundational language/infrastructure layer (`adk_python` / `adk`, `adk_go`) underneath a remote `--agent` template so organization authors only maintain their `app/` code and delta files rather than duplicating Terraform modules.

---

### Promoting Prototypes to Infrastructure & Two-Tier GitOps CI/CD

Following the **Prototype-First** lifecycle from Module 30.1, you start without infrastructure noise (`--prototype`), lock in behavior with `eval` in Module 30.2, attach your release gate extension, and then promote the repository **in place** using `agents-cli scaffold enhance`:

```bash
# Promote current prototype directory in place with Cloud Run + GitHub Actions CI/CD
agents-cli scaffold enhance . \
  --deployment-target cloud_run \
  --cicd-runner github_actions \
  --skip-checks \
  -y
```

`scaffold enhance` reads `agents-cli-manifest.yaml`, renders the selected deployment target and CI/CD runner (`github_actions` or `google_cloud_build`), and **preserves your `app/agent.py`, `.env`, `agents-cli-extension.yaml`, and evaluation datasets untouched**.

#### Comparing `single-project` vs Two-Tier `cicd` Infrastructure

Enhancing a project generates two distinct Terraform roots under `deployment/terraform/`. Notice that both `agents-cli infra single-project` and `agents-cli infra cicd` **run `terraform plan` preview mode by default**—nothing is provisioned in Google Cloud unless you explicitly pass `--apply`:

| Capability | `deployment/terraform/single-project/`<br/>(`agents-cli infra single-project`) | `deployment/terraform/cicd/`<br/>(`agents-cli infra cicd`) |
| :--- | :--- | :--- |
| **Target Use Case** | Optional single-project setup for dev/team sandboxes needing dedicated IAM, Secret Manager, or BigQuery/GCS telemetry buckets without CI/CD. | Production multi-environment GitOps pipeline promoting code across isolated **Staging** and **Production** GCP projects. |
| **Plan / Preview Mode** | `agents-cli infra single-project --project <DEV_PROJECT>` *(default preview without `--apply`)* | `agents-cli infra cicd --staging-project <STG> --prod-project <PRD> --repository-name <REPO>` *(preview without `--apply`)* |
| **Authentication** | Developer's ambient `gcloud` ADC credentials (`agents-cli deploy --service-account <app_sa>`). | Keyless **Workload Identity Federation (`wif.tf`)** exchanging GitHub Actions / Cloud Build OIDC tokens—zero long-lived JSON keys! |
| **Service Accounts (`iam.tf`)** | Single runtime **`app_sa`** scoped to the target GCP project. | Strict privilege separation: **`cicd_runner_sa`** (build & rollout identity in CI/CD project) + isolated per-environment **`app_sa`** (Staging & Prod). |
| **Cold-Start Sizing** | `agents-cli deploy` defaults to `--min-instances 0` (scale-to-zero cost savings in dev); `service.tf` pins `min_instances = 1`. | `service.tf` provisions warm capacity (`min_instances = 1`) in Staging/Prod and validates concurrency via post-deploy load tests. |

:::info[💳 Classroom Wallet Protection]
Keep `agents-cli infra` in its default **plan preview mode** (omit `--apply`) during classroom exercises: whereas imperative `agents-cli deploy` scales down to `min_instances = 0` (`$0/month` idle compute), applying `service.tf` via `infra --apply` provisions always-warm `min_instances = 1` production resources (`~$33–$411/month` per environment until `terraform destroy`).
:::

#### The 3-Stage GitOps Promotion Pipeline

Once `agents-cli infra cicd --apply` wires your GitHub repository variables and Workload Identity Pool, every code change flows through three automated stages (`.github/workflows/` or `.cloudbuild/`):

1. **Stage 1 — Pull Request CI (`pr_checks.yaml`):** Triggered on every PR targeting `main`. Out of the box, runs `uv sync --locked` plus `pytest tests/unit` and `tests/integration` (which enterprise teams extend with `agents-cli check-gate` and a read-only PR service account—see **Shared-Responsibility Hardening** below).
2. **Stage 2 — Automated Staging CD + Load Testing (`staging.yaml`):** Triggered automatically on merge to `main` when watched paths change (`app/**`, `tests/**`, `deployment/**`, `uv.lock` for Python; `app/**`, `e2e/**`, `deployment/**`, `go.mod`, `go.sum`, `main.go`, `Dockerfile` for Go). `cicd_runner_sa` builds the container image once, deploys it to the **Staging** GCP project, and runs **Locust post-deploy load tests** (`tests/load_test/`) against the live Staging endpoint to catch latency spikes or memory/OOM bottlenecks under concurrent load.
3. **Stage 3 — Gated Production Rollout (`deploy-to-prod.yaml`):** Triggered via `workflow_run` only after Staging CD + load tests succeed. Pauses at a **manual approval gate** (GitHub `production` Environment protection rules or `gcloud builds approve`) before promoting the **exact same immutable container digest** into the **Production** project running as Production's least-privilege `app_sa`.

#### Shared-Responsibility & Supply-Chain Hardening Checklist

Generated templates accelerate Day-1 setup, but enterprise security teams still own **three post-scaffold hardening boundaries** before opening a repository to pull requests or external contributors:

| Surface | Default `v1.16+` Scaffold Behavior | Production Hardening Action |
| :--- | :--- | :--- |
| **1. PR Identity Blast Radius (`pr_checks.yaml` + `wif.tf`)** | `.github/workflows/pr_checks.yaml` authenticates pull requests via WIF as `secrets.GCP_SERVICE_ACCOUNT` (`cicd_runner_sa`, which also holds Staging/Prod deploy and Artifact Registry write permissions). | Bind `pr_checks.yaml` to a dedicated, read-only **`pr_ci_sa`** (`secrets.GCP_PR_CI_SERVICE_ACCOUNT`), add `"attribute.ref" = "assertion.ref"` to `attribute_mapping` in `wif.tf`, and scope `cicd_runner_sa`'s `principalSet://` binding to `.../attribute.ref/refs/heads/main`. |
| **2. Evaluation Gate & Watched Paths in PR CI (`pr_checks.yaml`)** | Default `pr_checks.yaml` runs `uv sync --locked` + `pytest` (`google-agents-cli` is not in `pyproject.toml`), and `on.pull_request.paths` omits `agents-cli-extension.yaml` and `scripts/**`. | Add `'agents-cli-extension.yaml'` and `'scripts/**'` to `on.pull_request.paths`, and add a PR step running `uv run python scripts/verify_eval_gate.py` (or `uvx --from "google-agents-cli>=1.16,<2" agents-cli check-gate`) so regressions fail on PRs without `exit 127`. |
| **3. Untrusted Clone Hygiene (`./agents-cli-extension.yaml`)** | Project-scope manifests take highest precedence (`Project > User > Built-in`), so running overridden `agents-cli` commands inside an untrusted third-party repo executes its `run:` vector. | Inspect `./agents-cli-extension.yaml` and `./agents-cli-extensions.yaml` (or run protected `agents-cli info`) before invoking other commands in external clones, and prefix exact **`AGENTS_CLI_DISABLE_OVERRIDES=1`** (`"1"`, not `"true"`) when auditing untrusted checkouts. |

<KnowledgeCheck
  id="m30_3-extensions-and-cicd"
  question="Your platform team authors a project-scoped 'agents-cli-extension.yaml' that overrides 'deploy' with a Python script verifying evaluation scores before calling 'agents-cli deploy'. Why doesn't the inner 'agents-cli deploy' call trigger an infinite recursion loop, and why did the team override 'eval.generate' instead of 'eval' for their custom trace runner?"
  options={[
    "Because 'agents-cli' restricts subprocess spawning to one level per terminal session so nested CLI invocations halt automatically, and overriding top-level 'eval' is reserved exclusively for '--global' User-scope extensions rather than project manifests.",
    "Because 'agents-cli' exports 'AGENTS_CLI_DISABLE_OVERRIDES=1' into the override child environment so re-entering 'agents-cli deploy' hits the built-in command; and overriding Click group 'eval' is rejected so sibling subcommands survive intact.",
    "Because 'run:' executes inside '/bin/sh -c' where shell alias expansion strips duplicate 'deploy' hooks on re-entry, and 'eval' is permanently locked inside the hardcoded recovery-command allowlist alongside 'install' and 'extension.remove'.",
    "Because 'agents-cli eval run' exits non-zero by default whenever rubric thresholds are omitted from 'eval_config.yaml', causing the Python wrapper script to terminate before reaching the inner 'agents-cli deploy' delegation call."
  ]}
  correctIndex={1}
  hint="Check what environment variable 'agents-cli' sets when spawning an override's no-shell 'argv' vector, and remember what happens to sibling subcommands if an entire Click command group were replaced."
  explanation="When 'agents-cli' dispatches an extension override (using a no-shell 'argv' vector), it injects 'AGENTS_CLI_DISABLE_OVERRIDES=1' into the child process environment. When the wrapper script finishes its scorecard check and invokes 'agents-cli deploy', the inner CLI sees 'AGENTS_CLI_DISABLE_OVERRIDES=1', skips extension discovery, and runs the real built-in 'deploy' without recursion. Similarly, command groups like 'eval' cannot be overridden as a whole so sibling subcommands like 'eval grade' and 'eval compare' preserve their built-in behavior—only leaf or dotted subcommands ('eval.generate') can be overridden."
/>

### Key Takeaways

* **Zero-Fork CLI Governance (`agents-cli-extension/v1alpha1`):** Drop `agents-cli-extension.yaml` (`schema: agents-cli-extension/v1alpha1`) at your repo root for instant Project-scope governance (`Project > User > Built-in`), or share SHA-pinned extensions and `.agents/skills/` across repositories via `agents-cli extension add <org>/<repo> --ref <tag>`.
* **Safe Command Contracts:** Use `commands.add` for new commands (protected against shadowing built-ins) and `commands.override` for leaf or dotted subcommands (`deploy`, `eval.generate`). Command groups (`eval`, `scaffold`) and recovery commands (`install`, `extension.*`) can never be overridden.
* **No-Shell Vectors & `AGENTS_CLI_DISABLE_OVERRIDES=1`:** `run:` executes a direct `argv` list without a shell (`["uv", "run", "python", ...]`) and automatically sets `AGENTS_CLI_DISABLE_OVERRIDES=1` and `AGENTS_CLI_EXTENSION_DIR` so wrapper scripts can inspect `artifacts/grade_results/` and delegate cleanly back to built-in commands without infinite loops.
* **Polyglot Templates & Two-Tier GitOps:** Scaffold Python (`--agent adk_python` / `--agent adk`), Go (`--agent adk_go`), or remote/org templates (`google/agents-cli-extensions/core/...`, `local@`, Git URLs, `--base-template`), promote prototypes in place with `agents-cli scaffold enhance .`, and graduate from single-project previews to keyless WIF Staging → Locust load test → manual-approval Production pipelines (`agents-cli infra cicd`) separating `cicd_runner_sa` from runtime `app_sa`.
