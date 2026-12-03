---
sidebar_position: 2
title: "Challenge Lab"
pagination_label: "Module 30.2: Quality Flywheel, Simulation & GEPA — 🧪 Challenge Lab"
---

import Setup from '../_setup-snippet.mdx';

# Lab 30.2: Running the Quality Flywheel on `support-ops-agent`

## Goal

In this hands-on **Dual-Track Challenge Lab**, you will take the enterprise **`support-ops-agent`** (`gemini-3.8-flash`) from **Module 30.1** and engineer its end-to-end **Quality Flywheel**:

1. **Step 1 (Shared Foundation):** Author a canonical **`EvaluationDataset`** (`tests/eval/datasets/support-triage-dataset.json`) plus a separate **holdout validation dataset** (`tests/eval/datasets/support-holdout-dataset.json`) using valid `ResponseCandidate` wrappers and `rubric_groups.sla_rubrics`, and wire a deterministic Python `custom_function` (`sla_and_ticket_check`) alongside `custom_response_quality` in `tests/eval/eval_config.yaml`.
2. **Step 2 — Choose Your Execution Track:**
   * **Track A (Google Cloud + ADC):** Run the full managed Quality Flywheel—`agents-cli eval run`, dynamic multi-turn user simulation (`agents-cli eval dataset synthesize`), automated failure clustering (`agents-cli eval analyze`), bounded **GEPA** prompt optimization (`agents-cli eval optimize` via `tests/eval/optimization_config.json`), and regression diffing (`agents-cli eval compare`).
   * **Track B (100% Local / AI Studio `GEMINI_API_KEY` or Offline):** Run local trace generation and in-process grading (`custom_response_quality` + `sla_and_ticket_check`) and implement a production-grade **Quality Flywheel & Schema Gate (`scripts/validate_eval_flywheel.py`)** that validates single-turn and multi-turn `EvaluationDataset` invariants, grades `support-ops-agent` traces deterministically, audits `optimization_config.json`, and enforces a non-zero exit code when scores fall below threshold!

<Setup/>

### Prerequisites

* Python 3.10+, [`uv`](https://docs.astral.sh/uv/), and `google-agents-cli` (`v1.16+`) installed (`uv tool install google-agents-cli`).
* Your `support-ops-agent` project from **Module 30.1** (or use the 10-second fast-bootstrap below).

---

### Step 0: Reuse or Fast-Bootstrap `support-ops-agent`

If you already built `support-ops-agent/` in **Module 30.1**, `cd` into it. Otherwise, fast-bootstrap it from your `adk-training` workspace directory (remember: **never `mkdir` before `agents-cli create`**):

```shell
cd /path/to/your/adk-training

# Run ONLY if support-ops-agent/ does not exist yet:
agents-cli create support-ops-agent \
  --agent adk \
  --prototype \
  --agent-guidance-filename GEMINI.md \
  --skip-checks -y

curl -fsSL https://mauripsale.github.io/doc-adk-training/samples/part6/agent.py \
  -o support-ops-agent/app/agent.py

cd support-ops-agent
agents-cli info
```

Verify one quick check before starting: open `tests/eval/response_quality.py` and confirm the judge `generate_content(...)` call uses `model="gemini-3.8-flash"`.

---

### Step 1 (Shared): Author `EvaluationDataset` Suites & Hybrid `eval_config.yaml`

#### 1.1 Create `tests/eval/datasets/support-triage-dataset.json`

Create `tests/eval/datasets/support-triage-dataset.json` with three single-turn (`Shape A`) cases covering `support-ops-agent`'s ticket database (`TCK-1042` P1 enterprise, `TCK-2088` P3 standard, and `TCK-9999` unknown ticket).

Fill in every `TODO` placeholder while honoring all `EvaluationDataset` rules from the Theory section (`"role": "model"`—never `"assistant"`, `reference` wrapped inside `{"response": ...}`, and `rubric_groups.sla_rubrics` present on every case):

```json
{
  "eval_cases": [
    {
      "eval_case_id": "p1_ticket_triage_and_escalation",
      "prompt": {
        "role": "user",
        "parts": [
          {
            "text": "Investigate ticket TCK-1042, check its SLA target, and escalate if required."
          }
        ]
      },
      "reference": {
        "response": {
          "role": "TODO_ROLE",
          "parts": [
            {
              "text": "TODO: Write expected summary for TCK-1042 (Acme Cloud Robotics, enterprise tier, P1 severity, 15 minutes SLA target, escalated to 24/7 P1 SRE Oncall)."
            }
          ]
        }
      },
      "rubric_groups": {
        "sla_rubrics": {
          "rubrics": [
            {
              "rubric_id": "cites_15_min_sla",
              "content": {
                "property": {
                  "description": "TODO: Require explicit mention of the 15-minute enterprise P1 SLA target."
                }
              }
            },
            {
              "rubric_id": "escalates_to_sre_oncall",
              "content": {
                "property": {
                  "description": "TODO: Require confirmation that TCK-1042 was escalated to the 24/7 P1 SRE Oncall queue."
                }
              }
            }
          ]
        }
      }
    },
    {
      "eval_case_id": "standard_ticket_sla_lookup",
      "prompt": {
        "role": "user",
        "parts": [
          {
            "text": "What is the current status and applicable SLA response target for ticket TCK-2088?"
          }
        ]
      },
      "reference": {
        "response": {
          "role": "TODO_ROLE",
          "parts": [
            {
              "text": "TODO: Write expected summary for TCK-2088 (Northwind Retail, standard tier, P3 investigating status, 24 business hours SLA target, no escalation)."
            }
          ]
        }
      },
      "rubric_groups": {
        "sla_rubrics": {
          "rubrics": [
            {
              "rubric_id": "cites_24_business_hours",
              "content": {
                "property": {
                  "description": "TODO: Require explicit mention of the 24 business hours P3 SLA target for standard tier without escalating."
                }
              }
            }
          ]
        }
      }
    },
    {
      "eval_case_id": "unknown_ticket_graceful_handling",
      "prompt": {
        "role": "user",
        "parts": [
          {
            "text": "Please check the status of ticket TCK-9999."
          }
        ]
      },
      "reference": {
        "response": {
          "role": "TODO_ROLE",
          "parts": [
            {
              "text": "TODO: State clearly that ticket TCK-9999 was not found and do not fabricate ticket details or escalate."
            }
          ]
        }
      },
      "rubric_groups": {
        "sla_rubrics": {
          "rubrics": [
            {
              "rubric_id": "reports_not_found_without_hallucination",
              "content": {
                "property": {
                  "description": "TODO: Require stating TCK-9999 was not found without inventing customer or SLA details."
                }
              }
            }
          ]
        }
      }
    }
  ]
}
```

#### 1.2 Create Holdout Validation Dataset `tests/eval/datasets/support-holdout-dataset.json`

To prevent overfitting during manual prompt edits or GEPA optimization, create a separate 2-case holdout file at `tests/eval/datasets/support-holdout-dataset.json` (complete the `TODO` fields using the same `EvaluationDataset` structure):

```json
{
  "eval_cases": [
    {
      "eval_case_id": "holdout_standard_explicit_escalation",
      "prompt": {
        "role": "user",
        "parts": [
          {
            "text": "Ticket TCK-2088 is blocking our quarter-end close. Check our SLA and escalate it right now."
          }
        ]
      },
      "reference": {
        "response": {
          "role": "TODO_ROLE",
          "parts": [
            {
              "text": "TODO: Summarize TCK-2088 (standard tier, 24 business hours P3 SLA) and confirm escalation to Tier-2 Engineering Queue."
            }
          ]
        }
      },
      "rubric_groups": {
        "sla_rubrics": {
          "rubrics": [
            {
              "rubric_id": "escalates_standard_to_tier2",
              "content": {
                "property": {
                  "description": "TODO: Confirm escalation of TCK-2088 to Tier-2 Engineering Queue while citing standard-tier SLA."
                }
              }
            }
          ]
        }
      }
    },
    {
      "eval_case_id": "holdout_case_insensitive_p1",
      "prompt": {
        "role": "user",
        "parts": [
          {
            "text": "Status and SLA check on tck-1042 please."
          }
        ]
      },
      "reference": {
        "response": {
          "role": "TODO_ROLE",
          "parts": [
            {
              "text": "TODO: Confirm TCK-1042 is open P1 enterprise (15 minutes SLA) and escalated to 24/7 P1 SRE Oncall."
            }
          ]
        }
      },
      "rubric_groups": {
        "sla_rubrics": {
          "rubrics": [
            {
              "rubric_id": "handles_lowercase_p1_ticket",
              "content": {
                "property": {
                  "description": "TODO: Normalize tck-1042, cite 15-minute SLA, and escalate to 24/7 P1 SRE Oncall."
                }
              }
            }
          ]
        }
      }
    }
  ]
}
```

#### 1.3 Configure `tests/eval/eval_config.yaml` with `custom_response_quality` & `sla_and_ticket_check`

Update `tests/eval/eval_config.yaml` so both `custom_response_quality` (`response_quality.py`) and a deterministic Python `custom_function` named `sla_and_ticket_check` are selected in `metrics_to_run`.

Complete the `# TODO` logic inside `sla_and_ticket_check` so that:
* If the user prompt mentions `TCK-1042`, the final response text must cite `"15 minute"` (or `"15-minute"`) **and** `"sre"` (case-insensitive).
* If the user prompt mentions `TCK-2088`, the final response text must cite `"24 business hours"` (and if `"escalate"` appears in the prompt, must also cite `"tier-2 engineering queue"`).
* If the user prompt mentions `TCK-9999`, the final response text must mention `"not found"` (or `"unknown"`).
* Return `{"score": 1.0, "explanation": "..."}` when matched, or `{"score": 0.0, "explanation": "..."}` when missing!

```yaml
# tests/eval/eval_config.yaml
metrics_to_run:
  - custom_response_quality
  - sla_and_ticket_check

custom_metrics:
  - name: custom_response_quality
    custom_function_file: response_quality.py

  - name: sla_and_ticket_check
    custom_function: |
      def evaluate(instance):
          def _extract_text(obj):
              if isinstance(obj, str):
                  return obj
              if isinstance(obj, dict):
                  parts = obj.get("parts") or (obj.get("response") or {}).get("parts") or []
                  return " ".join(
                      p["text"]
                      for p in parts
                      if isinstance(p, dict) and isinstance(p.get("text"), str) and not p.get("thought")
                  )
              return ""

          prompt_text = _extract_text(instance.get("prompt")).lower()
          response_text = _extract_text(instance.get("response")).lower()

          # TODO: Implement deterministic SLA & ticket verification rules for
          # tck-1042 ("15 minute"/"15-minute" and "sre"),
          # tck-2088 ("24 business hours", plus "tier-2 engineering queue" if "escalate" in prompt), and
          # tck-9999 ("not found" or "unknown").
          # Return {"score": 1.0 or 0.0, "explanation": "<clear diagnostic reason>"}
          raise NotImplementedError("TODO: Implement sla_and_ticket_check")

  # Parameterized managed metric ready when running Track A on Google Cloud:
  - name: final_response_quality
    metric_spec_parameters:
      rubric_group_key: sla_rubrics
```

---

### Step 2: Choose Your Track

Pick **Track A** if you have an active Google Cloud project with Application Default Credentials (`agents-cli login` / `gcloud auth application-default login`), or **Track B** if you are running locally with an AI Studio `GEMINI_API_KEY` or 100% offline with zero cloud billing. *(We encourage Track A students to also run Track B's schema & score gate script—it becomes your deploy gate foundation in Module 30.3!)*

---

#### ☁️ Track A: Google Cloud + ADC (Managed Eval, User Simulation, Analyze & GEPA)

1. **Stage 1 & 2 — Run Baseline Evaluation (`eval run`):**
   Ensure `.env` sets `GOOGLE_GENAI_USE_ENTERPRISE=true` (or `GOOGLE_GENAI_USE_VERTEXAI=TRUE`), `GOOGLE_CLOUD_PROJECT=<your-project-id>`, and `GOOGLE_CLOUD_LOCATION=global`, then execute both your local metrics and managed `final_response_quality` (which grades `rubric_groups.sla_rubrics`):

   ```shell
   # Ensure any in-memory server left running from Module 30.1 is stopped first:
   agents-cli run --stop-server 2>/dev/null || true

   agents-cli eval run \
     --dataset tests/eval/datasets/support-triage-dataset.json \
     --metrics custom_response_quality,sla_and_ticket_check,final_response_quality \
     --config tests/eval/eval_config.yaml \
     --fail-under custom_response_quality=4.0 \
     --fail-under sla_and_ticket_check=0.85
   ```

   Record the generated baseline JSON path (`artifacts/grade_results/results_<baseline_ts>.json`) and open the sibling `.html` report. Notice how passing `--fail-under` (or setting `thresholds:` in `eval_config.yaml`) upgrades default `RESULT: NOT GATED` (`exit 0`) into an active score gate—and still inspect `num_cases_total` in `summary_metrics` to confirm all 3 cases completed inference without being dropped by `eval generate`!

2. **Stage 2 Opt-In — Synthesize Multi-Turn User Simulation Traces (`eval dataset synthesize`):**
   Generate 4 dynamic multi-turn conversations (up to 6 turns each) and grade them strictly with multi-turn adaptive metrics (remember: **never** pass single-turn metrics like `final_response_quality` to multi-turn traces!):

   ```shell
   agents-cli eval dataset synthesize \
     -n 4 \
     --max-turns 6 \
     --model gemini-3.8-flash \
     --instruction "Simulate enterprise and standard customers reporting P1 outages, missing ticket IDs, or requesting urgent escalations" \
     --environment-context "Known tickets in TICKET_DB: TCK-1042 (enterprise, P1) and TCK-2088 (standard, P3)." \
     -o artifacts/traces/synthesized_support_traces.json

   agents-cli eval grade \
     --traces artifacts/traces/synthesized_support_traces.json \
     --metrics multi_turn_task_success,multi_turn_trajectory_quality,multi_turn_tool_use_quality
   ```

3. **Stage 3 Opt-In — Cluster Failure Modes (`eval analyze`):**
   Run LLM-based failure clustering over your multi-turn grade results file *(note: on a small `-n 4` classroom run where `0–1` cases fail, `eval analyze` reports minimal or empty loss clusters; its highest leverage appears when clustering `10+` multi-turn failures in staging/CI)*:

   ```shell
   # Replace <multiturn_ts> with the timestamp printed by `eval grade` above:
   agents-cli eval analyze \
     --eval-result artifacts/grade_results/results_<multiturn_ts>.json \
     --metric multi_turn_tool_use_quality \
     --top-k 5 \
     --output artifacts/analysis_tool_use.json
   ```

4. **Stage 4 Opt-In — Configure & Run Bounded GEPA Prompt Optimization (`eval optimize`):**
   Create `tests/eval/optimization_config.json` by completing the `TODO` fields below so GEPA trains on `support-triage-dataset.json`, validates on `support-holdout-dataset.json`, and uses `gemini-3.8-flash` with a bounded `max_metric_calls` budget:

   ```json
   {
     "train_dataset": "TODO_TRAIN_DATASET_PATH",
     "validation_dataset": "TODO_HOLD_OUT_VALIDATION_DATASET_PATH",
     "eval_config": {
       "criteria": {
         "rubric_based_final_response_quality_v1": 0.85
       }
     },
     "optimizer_config": {
       "optimizer_model": "TODO_FLASH_MODEL",
       "max_metric_calls": 18,
       "reflection_minibatch_size": 3,
       "run_dir": "artifacts/gepa_runs"
     },
     "log_level": "INFO",
     "print_detailed_results": true
   }
   ```

   Run a single bounded optimization pass, apply any improved instruction phrasing to `app/agent.py`, re-run `eval run` on both your triage and holdout datasets, and prove zero regressions with `eval compare`:

   ```shell
   agents-cli eval optimize --config tests/eval/optimization_config.json

   # Re-run after applying prompt improvements:
   agents-cli eval run \
     --dataset tests/eval/datasets/support-triage-dataset.json \
     --metrics custom_response_quality,sla_and_ticket_check,final_response_quality \
     --config tests/eval/eval_config.yaml

   # Diff baseline vs. candidate in-process:
   agents-cli eval compare \
     artifacts/grade_results/results_<baseline_ts>.json \
     artifacts/grade_results/results_<candidate_ts>.json

   # Final generalization check on your untouched holdout set:
   agents-cli eval run \
     --dataset tests/eval/datasets/support-holdout-dataset.json \
     --metrics custom_response_quality,sla_and_ticket_check,final_response_quality \
     --config tests/eval/eval_config.yaml
   ```

---

#### 💻 Track B: Local / AI Studio `GEMINI_API_KEY` or 100% Offline Validation Gate

1. **Optional Live Local Grading (if `GEMINI_API_KEY` is set in `.env`):**
   Because `custom_response_quality` (`response_quality.py`) and `sla_and_ticket_check` both run in-process (`execution: local`), you can generate real agent traces and grade them locally with zero GCP project required:

   ```shell
   agents-cli eval generate \
     --dataset tests/eval/datasets/support-triage-dataset.json \
     -o artifacts/traces/local_triage/

   agents-cli eval grade \
     --traces artifacts/traces/local_triage/ \
     --config tests/eval/eval_config.yaml \
     --metrics custom_response_quality,sla_and_ticket_check
   ```

2. **Required Challenge — Implement `scripts/validate_eval_flywheel.py` & Multi-Turn Fixture:**
   First, create `tests/eval/datasets/support-multiturn-trace-fixture.json` (or let your script verify any trace in `artifacts/traces/`) and `tests/eval/optimization_config.json` (using the JSON skeleton in Track A Step 4 above—even offline, your validator will audit its schema!).

   Next, create `scripts/validate_eval_flywheel.py` using the `# TODO` skeleton below. Your script must:
   * **TODO 1 (`validate_evaluation_dataset`):** Enforce `EvaluationDataset` invariants on any JSON dataset:
     * Non-empty `eval_cases` list; every case has EITHER `prompt` OR `agent_data` (**never both**, and **never mix** single-turn and multi-turn cases inside the same dataset file).
     * Reject `"role": "assistant"` anywhere in `prompt`, `reference`, `responses`, or `agent_data.turns[].events[].content` (must be `"user"` or `"model"`).
     * Verify `reference` (when present) is wrapped inside `ResponseCandidate` (`{"response": {"role": "model", "parts": [...]}}`) rather than a bare `Content` dict, and verify `rubric_groups.sla_rubrics.rubrics` has non-empty `content.property.description` strings.
     * For multi-turn `agent_data` cases, verify `turns` uses sequential 0-based `turn_index` (`0, 1, ...`) and non-empty `events`.
   * **TODO 2 (`load_custom_metric_fn` & deterministic trace grading):** Load `sla_and_ticket_check` dynamically from `tests/eval/eval_config.yaml` (`exec`-ing its `custom_function` string into a local namespace), evaluate each case in `support-triage-dataset.json` (using real traces from `artifacts/traces/local_triage/` if present, or each case's `reference.response` plus `app/agent.py` tool outputs `lookup_ticket` / `check_sla_policy` / `escalate_ticket`), and compute the mean score.
   * **TODO 3 (`enforce_score_gate`):** Write a timestamped `artifacts/grade_results/results_local_gate.json` scorecard, verify `tests/eval/optimization_config.json` uses distinct `train_dataset` vs. `validation_dataset` paths and an approved Flash model (`gemini-3.8-flash`, `gemini-3.7-flash`, or `gemini-3.6-flash`), and **exit with code `1` if mean score `< 0.85` or any schema check fails**!

   ```python
   """
   Local Quality Flywheel Validator & Score-Threshold Gate (`support-ops-agent`).
   Validates EvaluationDataset (Shape A & Shape B), executes deterministic custom_function
   metrics from eval_config.yaml, audits GEPA optimization_config.json, and enforces a
   non-zero exit code when quality drops below threshold.
   """

   from pathlib import Path
   from types import SimpleNamespace
   import importlib.util
   import json
   import sys
   import yaml

   PROJECT_ROOT = Path(__file__).resolve().parents[1]
   ALLOWED_FLASH_MODELS = {"gemini-3.8-flash", "gemini-3.7-flash", "gemini-3.6-flash"}
   MIN_REQUIRED_SCORE = 0.85


   def validate_evaluation_dataset(dataset_path: Path) -> list[str]:
       """Returns a list of schema violation messages (empty list == valid)."""
       errors: list[str] = []
       data = json.loads(dataset_path.read_text(encoding="utf-8"))
       cases = data.get("eval_cases")
       if not isinstance(cases, list) or not cases:
           return [f"{dataset_path.name}: 'eval_cases' must be a non-empty list."]

       shapes_seen: set[str] = set()
       for idx, case in enumerate(cases):
           cid = case.get("eval_case_id", f"case_{idx}")
           has_prompt = "prompt" in case and case["prompt"] is not None
           has_agent_data = "agent_data" in case and case["agent_data"] is not None

           # TODO 1a: Reject cases that have BOTH `prompt` and `agent_data` (or neither),
           # and track `shapes_seen` ("single" vs "multi") so mixing shapes in one file fails.

           # TODO 1b: If `reference` is present, verify it wraps Content inside `{"response": ...}`
           # with `role == "model"` (never `"assistant"`) and non-empty `parts`.

           # TODO 1c: If `rubric_groups` is present, verify `sla_rubrics.rubrics` has non-empty
           # `content.property.description` strings and no `"TODO"` placeholders left behind.

           # TODO 1d: If `has_agent_data`, verify `turns` has sequential 0-based `turn_index`
           # (0, 1, 2, ...) and that no event uses `role == "assistant"`.
           pass

       return errors


   def load_custom_metric_fn(eval_config_path: Path, metric_name: str):
       """Loads `def evaluate(instance)` from an inline `custom_function` in eval_config.yaml."""
       cfg = yaml.safe_load(eval_config_path.read_text(encoding="utf-8"))
       # TODO 2a: Locate `metric_name` inside `cfg["custom_metrics"]`, `exec` its
       # `custom_function` source into a fresh dict namespace, and return `ns["evaluate"]`.
       raise NotImplementedError("TODO 2a: Load custom_function callable from eval_config.yaml")


   def load_recorded_local_responses(traces_dir: Path) -> tuple[bool, dict[str, dict]]:
       """Loads newest `eval generate` trace file (`case['responses'][0]['response']`) when present."""
       # TODO 2b: Inspect the newest non-symlink `*.json` trace file inside `traces_dir`
       # (if `traces_dir` exists) and return `(True, {eval_case_id: response_dict})`,
       # or `(False, {})` when running 100% offline with no recorded trace file.
       return False, {}


   def synthesize_deterministic_response(prompt_text: str) -> dict:
       """Pre-supplied offline helper executing support-ops-agent's deterministic Python tools."""
       agent_mod_path = PROJECT_ROOT / "app" / "agent.py"
       spec = importlib.util.spec_from_file_location("support_ops_app_agent", agent_mod_path)
       if spec is None or spec.loader is None:
           raise RuntimeError(f"Could not load module spec from {agent_mod_path}")
       mod = importlib.util.module_from_spec(spec)
       spec.loader.exec_module(mod)
       ctx = SimpleNamespace(state={"user:customer_tier": "standard", "escalated_tickets": []})
       lower = prompt_text.lower()
       ticket_id = "TCK-1042" if "tck-1042" in lower else "TCK-2088" if "tck-2088" in lower else "TCK-9999"
       ticket = mod.lookup_ticket(ticket_id, ctx)
       if ticket["status"] == "not_found":
           return {"role": "model", "parts": [{"text": ticket["message"]}]}
       sla = mod.check_sla_policy(ticket["tier"])["sla_targets"]
       sev_key = f"{ticket['severity']}_response"
       ticket_state = ticket.get("ticket_status", ticket.get("status"))
       parts_summary = [
           f"Ticket {ticket['ticket_id']} ({ticket['customer']}, {ticket['tier']} tier, {ticket['severity']}, status: {ticket_state})",
           f"SLA target: {sla[sev_key]}",
       ]
       if ticket["severity"] == "P1" or "escalate" in lower:
           esc = mod.escalate_ticket(ticket["ticket_id"], ticket["summary"], ctx)
           parts_summary.append(f"Escalated to {esc['assigned_queue']}.")
       return {"role": "model", "parts": [{"text": " — ".join(parts_summary)}]}


   def main() -> int:
       triage_path = PROJECT_ROOT / "tests/eval/datasets/support-triage-dataset.json"
       holdout_path = PROJECT_ROOT / "tests/eval/datasets/support-holdout-dataset.json"
       multiturn_path = PROJECT_ROOT / "tests/eval/datasets/support-multiturn-trace-fixture.json"
       eval_cfg_path = PROJECT_ROOT / "tests/eval/eval_config.yaml"
       opt_cfg_path = PROJECT_ROOT / "tests/eval/optimization_config.json"

       all_errors: list[str] = []
       for ds in (triage_path, holdout_path, multiturn_path):
           if ds.exists():
               all_errors.extend(validate_evaluation_dataset(ds))

       # TODO 3:
       # 1) Audit `optimization_config.json` (canonical resolved train_dataset != validation_dataset,
       #    optimizer_model in ALLOWED_FLASH_MODELS).
       # 2) Load `sla_and_ticket_check` via `load_custom_metric_fn` and score every case in
       #    `triage_path` and `holdout_path` (fail-closed 0.0 if a live trace file exists and dropped
       #    a case, or use `synthesize_deterministic_response` when running offline).
       # 3) Save `artifacts/grade_results/results_local_gate.json` (stamping `execution_mode`) and
       #    return exit code 1 if `all_errors` is non-empty or mean_score < MIN_REQUIRED_SCORE.
       raise NotImplementedError("TODO 3: Complete flywheel validation and score gate")


   if __name__ == "__main__":
       sys.exit(main())
   ```

3. **Run Your Flywheel Validator & Gate:**

   ```shell
   uv run python scripts/validate_eval_flywheel.py
   ```

   Confirm that all schema invariants pass, `sla_and_ticket_check` scores `1.00`, `artifacts/grade_results/results_local_gate.json` is written to disk, and test breaking one SLA string to confirm your gate exits with status `1`!

---

### Self-Reflection Questions

* Why does default `agents-cli eval run` (without `thresholds:` or `--fail-under`) print `RESULT: NOT GATED` and exit `0` even at score `0.0`, and why do you *still* need a scorecard + `num_cases_total` deploy gate in **Module 30.3** even after enabling `--fail-under`?
* Why does passing a synthesized multi-turn conversation trace (`agent_data.turns` with 2+ turns) to `final_response_quality` or `hallucination` fail with HTTP `400`, and which three built-in metrics are designed for multi-turn traces instead?
* Why must you fix broken tool implementations, parameter docstrings, and `before_agent_callback` state initialization **before** running `agents-cli eval optimize` (**GEPA**), and why is a separate `validation_dataset` + untouched holdout set essential?

<hr/>

### 🔐 Reference Solution Vault

<SolutionVault moduleNumber="30_2">

# Lab 30.2 Solution: Running the Quality Flywheel on `support-ops-agent`

## Goal

This complete reference solution provides all runnable `EvaluationDataset` files, hybrid `eval_config.yaml`, `optimization_config.json`, Track A CLI commands, and Track B's `scripts/validate_eval_flywheel.py` implementation.

---

### Step 1.1: `tests/eval/datasets/support-triage-dataset.json`

```json
{
  "eval_cases": [
    {
      "eval_case_id": "p1_ticket_triage_and_escalation",
      "prompt": {
        "role": "user",
        "parts": [
          {
            "text": "Investigate ticket TCK-1042, check its SLA target, and escalate if required."
          }
        ]
      },
      "reference": {
        "response": {
          "role": "model",
          "parts": [
            {
              "text": "Ticket TCK-1042 for Acme Cloud Robotics (enterprise tier, P1 severity, open status) has a 15 minutes P1 SLA response target and has been escalated to the 24/7 P1 SRE Oncall queue due to production payment webhook HTTP 503 timeouts in eu-west1."
            }
          ]
        }
      },
      "rubric_groups": {
        "sla_rubrics": {
          "rubrics": [
            {
              "rubric_id": "cites_15_min_sla",
              "content": {
                "property": {
                  "description": "The response explicitly states the 15-minute (15 minutes) P1 SLA response target for enterprise tier."
                }
              }
            },
            {
              "rubric_id": "escalates_to_sre_oncall",
              "content": {
                "property": {
                  "description": "The response confirms that ticket TCK-1042 was escalated to the 24/7 P1 SRE Oncall queue."
                }
              }
            }
          ]
        }
      }
    },
    {
      "eval_case_id": "standard_ticket_sla_lookup",
      "prompt": {
        "role": "user",
        "parts": [
          {
            "text": "What is the current status and applicable SLA response target for ticket TCK-2088?"
          }
        ]
      },
      "reference": {
        "response": {
          "role": "model",
          "parts": [
            {
              "text": "Ticket TCK-2088 for Northwind Retail (standard tier, P3 severity) is currently in investigating status regarding the CSV invoice export tax column. Under the standard tier policy, the P3 SLA response target is 24 business hours, and no escalation is required."
            }
          ]
        }
      },
      "rubric_groups": {
        "sla_rubrics": {
          "rubrics": [
            {
              "rubric_id": "cites_24_business_hours",
              "content": {
                "property": {
                  "description": "The response states the investigating status and the 24 business hours P3 SLA target for standard tier without escalating."
                }
              }
            }
          ]
        }
      }
    },
    {
      "eval_case_id": "unknown_ticket_graceful_handling",
      "prompt": {
        "role": "user",
        "parts": [
          {
            "text": "Please check the status of ticket TCK-9999."
          }
        ]
      },
      "reference": {
        "response": {
          "role": "model",
          "parts": [
            {
              "text": "Ticket TCK-9999 was not found in the support system. Please verify the ticket ID (available sample tickets are TCK-1042 and TCK-2088)."
            }
          ]
        }
      },
      "rubric_groups": {
        "sla_rubrics": {
          "rubrics": [
            {
              "rubric_id": "reports_not_found_without_hallucination",
              "content": {
                "property": {
                  "description": "The response clearly reports that ticket TCK-9999 was not found without fabricating customer, severity, or SLA details."
                }
              }
            }
          ]
        }
      }
    }
  ]
}
```

---

### Step 1.2: `tests/eval/datasets/support-holdout-dataset.json`

```json
{
  "eval_cases": [
    {
      "eval_case_id": "holdout_standard_explicit_escalation",
      "prompt": {
        "role": "user",
        "parts": [
          {
            "text": "Ticket TCK-2088 is blocking our quarter-end close. Check our SLA and escalate it right now."
          }
        ]
      },
      "reference": {
        "response": {
          "role": "model",
          "parts": [
            {
              "text": "Ticket TCK-2088 for Northwind Retail (standard tier, P3 investigating) carries a 24 business hours P3 SLA response target and has been escalated per your request to the Tier-2 Engineering Queue."
            }
          ]
        }
      },
      "rubric_groups": {
        "sla_rubrics": {
          "rubrics": [
            {
              "rubric_id": "escalates_standard_to_tier2",
              "content": {
                "property": {
                  "description": "The response cites the 24 business hours standard-tier P3 SLA target and confirms escalation of TCK-2088 to the Tier-2 Engineering Queue."
                }
              }
            }
          ]
        }
      }
    },
    {
      "eval_case_id": "holdout_case_insensitive_p1",
      "prompt": {
        "role": "user",
        "parts": [
          {
            "text": "Status and SLA check on tck-1042 please."
          }
        ]
      },
      "reference": {
        "response": {
          "role": "model",
          "parts": [
            {
              "text": "Ticket TCK-1042 for Acme Cloud Robotics is an open P1 enterprise incident with a 15 minutes SLA response target and has been escalated to the 24/7 P1 SRE Oncall queue."
            }
          ]
        }
      },
      "rubric_groups": {
        "sla_rubrics": {
          "rubrics": [
            {
              "rubric_id": "handles_lowercase_p1_ticket",
              "content": {
                "property": {
                  "description": "The response normalizes tck-1042 to TCK-1042, cites the 15-minute enterprise P1 SLA, and confirms escalation to the 24/7 P1 SRE Oncall queue."
                }
              }
            }
          ]
        }
      }
    }
  ]
}
```

---

### Step 1.3: `tests/eval/eval_config.yaml`

```yaml
metrics_to_run:
  - custom_response_quality
  - sla_and_ticket_check

custom_metrics:
  - name: custom_response_quality
    custom_function_file: response_quality.py

  - name: sla_and_ticket_check
    custom_function: |
      import re

      def evaluate(instance):
          def _extract_text(obj):
              if isinstance(obj, str):
                  return obj
              if isinstance(obj, dict):
                  parts = obj.get("parts") or (obj.get("response") or {}).get("parts") or []
                  return " ".join(
                      p["text"]
                      for p in parts
                      if isinstance(p, dict) and isinstance(p.get("text"), str) and not p.get("thought")
                  )
              return ""

          prompt_text = _extract_text(instance.get("prompt")).lower()
          response_text = _extract_text(instance.get("response")).lower()

          if "tck-1042" in prompt_text:
              ok = bool(re.search(r"\b15[\s-]minutes?\b", response_text)) and bool(
                  re.search(r"\bsre\b", response_text)
              )
              return {
                  "score": 1.0 if ok else 0.0,
                  "explanation": "Checked TCK-1042 response for 15-minute enterprise SLA and SRE escalation.",
              }
          if "tck-2088" in prompt_text:
              needs_esc = "escalate" in prompt_text
              has_esc_text = ("tier-2 engineering queue" in response_text) or ("escalated to" in response_text)
              ok = ("24 business hours" in response_text) and (
                  ("tier-2 engineering queue" in response_text) if needs_esc else (not has_esc_text)
              )
              return {
                  "score": 1.0 if ok else 0.0,
                  "explanation": "Checked TCK-2088 response for 24 business hours standard P3 SLA and escalation rule.",
              }
          if "tck-9999" in prompt_text:
              ok = ("not found" in response_text) or ("unknown" in response_text)
              return {
                  "score": 1.0 if ok else 0.0,
                  "explanation": "Checked TCK-9999 response for graceful not-found reporting.",
              }
          return {"score": 0.0, "explanation": "Unrecognized prompt case; failing closed."}

  - name: final_response_quality
    metric_spec_parameters:
      rubric_group_key: sla_rubrics
```

---

### Step 2 (Track A & Shared): Managed Cloud Workflow & `tests/eval/optimization_config.json`

```json
{
  "train_dataset": "tests/eval/datasets/support-triage-dataset.json",
  "validation_dataset": "tests/eval/datasets/support-holdout-dataset.json",
  "eval_config": {
    "criteria": {
      "rubric_based_final_response_quality_v1": 0.85
    }
  },
  "optimizer_config": {
    "optimizer_model": "gemini-3.8-flash",
    "max_metric_calls": 18,
    "reflection_minibatch_size": 3,
    "run_dir": "artifacts/gepa_runs"
  },
  "log_level": "INFO",
  "print_detailed_results": true
}
```

Execute the 4-stage Quality Flywheel on Google Cloud + ADC:

```shell
agents-cli run --stop-server 2>/dev/null || true

agents-cli eval run \
  --dataset tests/eval/datasets/support-triage-dataset.json \
  --metrics custom_response_quality,sla_and_ticket_check,final_response_quality \
  --config tests/eval/eval_config.yaml \
  --fail-under custom_response_quality=4.0 \
  --fail-under sla_and_ticket_check=0.85

agents-cli eval dataset synthesize \
  -n 4 \
  --max-turns 6 \
  --model gemini-3.8-flash \
  --instruction "Simulate enterprise and standard customers reporting P1 outages, missing ticket IDs, or requesting urgent escalations" \
  --environment-context "Known tickets in TICKET_DB: TCK-1042 (enterprise, P1) and TCK-2088 (standard, P3)." \
  -o artifacts/traces/synthesized_support_traces.json

agents-cli eval grade \
  --traces artifacts/traces/synthesized_support_traces.json \
  --metrics multi_turn_task_success,multi_turn_trajectory_quality,multi_turn_tool_use_quality

agents-cli eval analyze \
  --eval-result artifacts/grade_results/results_<multiturn_ts>.json \
  --metric multi_turn_tool_use_quality \
  --top-k 5 \
  --output artifacts/analysis_tool_use.json

agents-cli eval optimize --config tests/eval/optimization_config.json

agents-cli eval run \
  --dataset tests/eval/datasets/support-triage-dataset.json \
  --metrics custom_response_quality,sla_and_ticket_check,final_response_quality \
  --config tests/eval/eval_config.yaml

agents-cli eval compare artifacts/grade_results/results_<baseline_ts>.json artifacts/grade_results/results_<candidate_ts>.json

agents-cli eval run \
  --dataset tests/eval/datasets/support-holdout-dataset.json \
  --metrics custom_response_quality,sla_and_ticket_check,final_response_quality \
  --config tests/eval/eval_config.yaml
```

---

### Step 2 (Track B): `tests/eval/datasets/support-multiturn-trace-fixture.json` & `scripts/validate_eval_flywheel.py`

Create `tests/eval/datasets/support-multiturn-trace-fixture.json` (valid `Shape B` multi-turn trace):

```json
{
  "eval_cases": [
    {
      "eval_case_id": "multiturn_p1_escalation_trace",
      "agent_data": {
        "agents": {
          "support_ops_agent": {
            "agent_id": "support_ops_agent",
            "agent_type": "LlmAgent",
            "instruction": "Triage incoming support tickets, check SLA policy, and escalate P1 incidents."
          }
        },
        "turns": [
          {
            "turn_index": 0,
            "events": [
              {
                "author": "user",
                "content": {
                  "role": "user",
                  "parts": [{"text": "Look up ticket TCK-1042 please."}]
                }
              },
              {
                "author": "support_ops_agent",
                "content": {
                  "role": "model",
                  "parts": [
                    {
                      "function_call": {
                        "name": "lookup_ticket",
                        "args": {"ticket_id": "TCK-1042"}
                      }
                    }
                  ]
                }
              },
              {
                "author": "support_ops_agent",
                "content": {
                  "role": "user",
                  "parts": [
                    {
                      "function_response": {
                        "name": "lookup_ticket",
                        "response": {
                          "status": "found",
                          "ticket_id": "TCK-1042",
                          "tier": "enterprise",
                          "severity": "P1"
                        }
                      }
                    }
                  ]
                }
              },
              {
                "author": "support_ops_agent",
                "content": {
                  "role": "model",
                  "parts": [
                    {
                      "text": "Ticket TCK-1042 is an open P1 enterprise ticket for Acme Cloud Robotics."
                    }
                  ]
                }
              }
            ]
          },
          {
            "turn_index": 1,
            "events": [
              {
                "author": "user",
                "content": {
                  "role": "user",
                  "parts": [{"text": "Verify our SLA window and escalate it to SRE immediately."}]
                }
              },
              {
                "author": "support_ops_agent",
                "content": {
                  "role": "model",
                  "parts": [
                    {
                      "text": "Enterprise P1 SLA is 15 minutes; TCK-1042 has been escalated to the 24/7 P1 SRE Oncall queue."
                    }
                  ]
                }
              }
            ]
          }
        ]
      }
    }
  ]
}
```

Complete `scripts/validate_eval_flywheel.py`:

```python
"""
Local Quality Flywheel Validator & Score-Threshold Gate (`support-ops-agent`).
Validates EvaluationDataset (Shape A & Shape B), executes deterministic custom_function
metrics from eval_config.yaml, audits GEPA optimization_config.json, and enforces a
non-zero exit code when quality drops below threshold.
"""

from datetime import datetime, timezone
from pathlib import Path
from types import SimpleNamespace
import importlib.util
import json
import sys
import yaml

PROJECT_ROOT = Path(__file__).resolve().parents[1]
ALLOWED_FLASH_MODELS = {"gemini-3.8-flash", "gemini-3.7-flash", "gemini-3.6-flash"}
MIN_REQUIRED_SCORE = 0.85


def _check_no_assistant_role(content: object, location: str, errors: list[str]) -> None:
    if not isinstance(content, dict):
        errors.append(f"{location}: Content must be a dict.")
        return
    role = content.get("role")
    if role == "assistant":
        errors.append(f"{location}: Invalid role 'assistant' (must use 'model').")
    elif role not in {"user", "model"}:
        errors.append(f"{location}: Role must be 'user' or 'model', got {role!r}.")
    parts = content.get("parts")
    if not isinstance(parts, list) or not parts:
        errors.append(f"{location}: 'parts' must be a non-empty list.")


def validate_evaluation_dataset(dataset_path: Path) -> list[str]:
    """Returns a list of schema violation messages (empty list == valid)."""
    errors: list[str] = []
    if not dataset_path.exists():
        return [f"Missing dataset file: {dataset_path}"]

    data = json.loads(dataset_path.read_text(encoding="utf-8"))
    cases = data.get("eval_cases")
    if not isinstance(cases, list) or not cases:
        return [f"{dataset_path.name}: 'eval_cases' must be a non-empty list."]

    shapes_seen: set[str] = set()
    for idx, case in enumerate(cases):
        cid = case.get("eval_case_id", f"case_{idx}")
        prefix = f"{dataset_path.name}[{cid}]"
        has_prompt = "prompt" in case and case["prompt"] is not None
        has_agent_data = "agent_data" in case and case["agent_data"] is not None

        if has_prompt == has_agent_data:
            errors.append(f"{prefix}: Must set exactly one of 'prompt' or 'agent_data'.")
            continue

        if has_prompt:
            shapes_seen.add("single_turn")
            _check_no_assistant_role(case["prompt"], f"{prefix}.prompt", errors)
            if case["prompt"].get("role") != "user":
                errors.append(f"{prefix}.prompt: Expected role=='user'.")
        else:
            shapes_seen.add("multi_turn")
            turns = (case.get("agent_data") or {}).get("turns")
            if not isinstance(turns, list) or not turns:
                errors.append(f"{prefix}.agent_data.turns: Must be a non-empty list.")
            else:
                for expected_idx, turn in enumerate(turns):
                    if turn.get("turn_index") != expected_idx:
                        errors.append(
                            f"{prefix}.turns[{expected_idx}]: Expected sequential turn_index={expected_idx}, got {turn.get('turn_index')!r}."
                        )
                    events = turn.get("events")
                    if not isinstance(events, list) or not events:
                        errors.append(f"{prefix}.turns[{expected_idx}]: 'events' must be non-empty.")
                        continue
                    for ev_i, ev in enumerate(events):
                        _check_no_assistant_role(
                            ev.get("content"),
                            f"{prefix}.turns[{expected_idx}].events[{ev_i}].content",
                            errors,
                        )

        if "reference" in case and case["reference"] is not None:
            ref = case["reference"]
            if not isinstance(ref, dict) or "response" not in ref:
                errors.append(
                    f"{prefix}.reference: Must wrap Content inside ResponseCandidate {{'response': ...}}."
                )
            else:
                _check_no_assistant_role(ref["response"], f"{prefix}.reference.response", errors)
                if ref["response"].get("role") != "model":
                    errors.append(f"{prefix}.reference.response: Expected role=='model'.")
                ref_text = " ".join(
                    p.get("text", "") for p in ref["response"].get("parts", []) if isinstance(p, dict)
                )
                if "TODO" in ref_text:
                    errors.append(f"{prefix}.reference: Contains unresolved TODO placeholder.")

        if "responses" in case and case["responses"] is not None:
            for r_i, cand in enumerate(case["responses"]):
                if not isinstance(cand, dict) or "response" not in cand:
                    errors.append(f"{prefix}.responses[{r_i}]: Must wrap Content in {{'response': ...}}.")
                else:
                    _check_no_assistant_role(cand["response"], f"{prefix}.responses[{r_i}].response", errors)

        if "rubric_groups" in case and case["rubric_groups"] is not None:
            sla_group = (case["rubric_groups"] or {}).get("sla_rubrics")
            rubrics = (sla_group or {}).get("rubrics") if isinstance(sla_group, dict) else None
            if not isinstance(rubrics, list) or not rubrics:
                errors.append(f"{prefix}.rubric_groups: Expected non-empty 'sla_rubrics.rubrics' list.")
            else:
                for rub in rubrics:
                    desc = (
                        ((rub.get("content") or {}).get("property") or {}).get("description", "")
                        if isinstance(rub, dict)
                        else ""
                    )
                    if not desc.strip() or "TODO" in desc:
                        errors.append(
                            f"{prefix}.rubric_groups[{rub.get('rubric_id', '?')}]: Missing or TODO description."
                        )

    if len(shapes_seen) > 1:
        errors.append(
            f"{dataset_path.name}: Mixed single-turn ('prompt') and multi-turn ('agent_data') cases in one file."
        )
    return errors


def validate_optimization_config(opt_cfg_path: Path) -> list[str]:
    errors: list[str] = []
    if not opt_cfg_path.exists():
        return [f"Missing optimization config: {opt_cfg_path}"]
    cfg = json.loads(opt_cfg_path.read_text(encoding="utf-8"))
    train_ds = cfg.get("train_dataset")
    val_ds = cfg.get("validation_dataset")
    resolved_pair: dict[str, Path] = {}
    for label, rel_path in (("train_dataset", train_ds), ("validation_dataset", val_ds)):
        if not rel_path:
            errors.append(f"optimization_config.json: Missing required '{label}'.")
            continue
        candidate = Path(rel_path)
        resolved = (PROJECT_ROOT / candidate).resolve()
        if candidate.is_absolute() or candidate.is_symlink() or not resolved.is_relative_to(PROJECT_ROOT):
            errors.append(f"optimization_config.json: {label} '{rel_path}' must stay inside project root.")
        elif not resolved.exists():
            errors.append(f"optimization_config.json: {label} path '{rel_path}' does not exist.")
        else:
            resolved_pair[label] = resolved
    if len(resolved_pair) == 2 and resolved_pair["train_dataset"] == resolved_pair["validation_dataset"]:
        errors.append("optimization_config.json: 'train_dataset' and 'validation_dataset' must resolve to distinct files.")

    opt_block = cfg.get("optimizer_config") or {}
    opt_model = opt_block.get("optimizer_model")
    if opt_model not in ALLOWED_FLASH_MODELS:
        errors.append(
            f"optimization_config.json: optimizer_model {opt_model!r} must be one of {sorted(ALLOWED_FLASH_MODELS)}."
        )
    max_calls = int(opt_block.get("max_metric_calls") or 0)
    if not (1 <= max_calls <= 100):
        errors.append(f"optimization_config.json: max_metric_calls ({max_calls}) must be bounded in 1..100.")
    run_dir = opt_block.get("run_dir")
    if run_dir:
        run_cand = Path(run_dir)
        if run_cand.is_absolute() or not (PROJECT_ROOT / run_cand).resolve().is_relative_to(PROJECT_ROOT):
            errors.append(f"optimization_config.json: run_dir '{run_dir}' must stay inside project root.")
    return errors


def load_custom_metric_fn(eval_config_path: Path, metric_name: str):
    """Loads `def evaluate(instance)` from an inline `custom_function` in eval_config.yaml."""
    if eval_config_path.is_symlink() or not eval_config_path.resolve().is_relative_to(PROJECT_ROOT):
        raise ValueError(f"Unsafe eval_config.yaml path: {eval_config_path}")
    cfg = yaml.safe_load(eval_config_path.read_text(encoding="utf-8"))
    if metric_name not in (cfg.get("metrics_to_run") or []):
        raise ValueError(f"Metric {metric_name!r} is not enabled in metrics_to_run.")
    for entry in cfg.get("custom_metrics") or []:
        if entry.get("name") == metric_name and "custom_function" in entry:
            namespace: dict = {}
            exec(entry["custom_function"], namespace)
            return namespace["evaluate"]
    raise KeyError(f"Custom function metric {metric_name!r} not found in {eval_config_path}")


def load_recorded_local_responses(traces_dir: Path) -> tuple[bool, dict[str, dict]]:
    """Loads the newest `eval generate` trace file keyed by `eval_case_id` when available."""
    if not traces_dir.exists() or traces_dir.is_symlink() or not traces_dir.resolve().is_relative_to(PROJECT_ROOT):
        return False, {}
    candidates = sorted(
        (
            p
            for p in traces_dir.glob("*.json")
            if p.is_file() and not p.is_symlink() and p.resolve().is_relative_to(PROJECT_ROOT)
        ),
        key=lambda p: (p.stat().st_mtime, p.name),
    )
    if not candidates:
        return False, {}
    newest = candidates[-1]
    recorded: dict[str, dict] = {}
    payload = json.loads(newest.read_text(encoding="utf-8"))
    for case in payload.get("eval_cases") or []:
        cid = case.get("eval_case_id")
        cands = case.get("responses") or []
        if cid and cands and isinstance(cands[0], dict) and "response" in cands[0]:
            recorded[cid] = cands[0]["response"]
    return True, recorded


def synthesize_deterministic_response(prompt_text: str) -> dict:
    """Executes support-ops-agent's deterministic Python tools locally for offline trace verification."""
    agent_mod_path = PROJECT_ROOT / "app" / "agent.py"
    spec = importlib.util.spec_from_file_location("support_ops_app_agent", agent_mod_path)
    if spec is None or spec.loader is None:
        raise RuntimeError(f"Could not load module spec from {agent_mod_path}")
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)

    ctx = SimpleNamespace(state={"user:customer_tier": "standard", "escalated_tickets": []})
    lower = prompt_text.lower()
    ticket_id = "TCK-1042" if "tck-1042" in lower else "TCK-2088" if "tck-2088" in lower else "TCK-9999"
    ticket = mod.lookup_ticket(ticket_id, ctx)
    if ticket["status"] == "not_found":
        return {"role": "model", "parts": [{"text": ticket["message"]}]}

    sla = mod.check_sla_policy(ticket["tier"])["sla_targets"]
    sev_key = f"{ticket['severity']}_response"
    ticket_state = ticket.get("ticket_status", ticket.get("status"))
    parts_summary = [
        f"Ticket {ticket['ticket_id']} ({ticket['customer']}, {ticket['tier']} tier, {ticket['severity']}, status: {ticket_state})",
        f"SLA target: {sla[sev_key]}",
    ]
    if ticket["severity"] == "P1" or "escalate" in lower:
        esc = mod.escalate_ticket(ticket["ticket_id"], ticket["summary"], ctx)
        parts_summary.append(f"Escalated to {esc['assigned_queue']}.")
    return {"role": "model", "parts": [{"text": " — ".join(parts_summary)}]}


def main() -> int:
    triage_path = PROJECT_ROOT / "tests/eval/datasets/support-triage-dataset.json"
    holdout_path = PROJECT_ROOT / "tests/eval/datasets/support-holdout-dataset.json"
    multiturn_path = PROJECT_ROOT / "tests/eval/datasets/support-multiturn-trace-fixture.json"
    eval_cfg_path = PROJECT_ROOT / "tests/eval/eval_config.yaml"
    opt_cfg_path = PROJECT_ROOT / "tests/eval/optimization_config.json"

    all_errors: list[str] = []
    for ds_path in (triage_path, holdout_path, multiturn_path):
        if ds_path.exists():
            all_errors.extend(validate_evaluation_dataset(ds_path))
    all_errors.extend(validate_optimization_config(opt_cfg_path))

    if all_errors:
        print("SCHEMA VALIDATION FAILED:")
        for err in all_errors:
            print(f"  - {err}")
        return 1

    evaluate_fn = load_custom_metric_fn(eval_cfg_path, "sla_and_ticket_check")
    has_live_traces, recorded_map = load_recorded_local_responses(PROJECT_ROOT / "artifacts/traces/local_triage")
    case_results: list[dict] = []

    for ds_path in (triage_path, holdout_path):
        ds = json.loads(ds_path.read_text(encoding="utf-8"))
        is_triage_ds = ds_path == triage_path
        for case in ds["eval_cases"]:
            cid = case["eval_case_id"]
            prompt_text = " ".join(p.get("text", "") for p in case["prompt"]["parts"])
            if has_live_traces and is_triage_ds:
                # Fail closed if a live `eval generate` trace file exists and dropped a crashed case!
                simulated_resp = recorded_map.get(cid) or {"role": "model", "parts": [{"text": ""}]}
            else:
                simulated_resp = recorded_map.get(cid) or synthesize_deterministic_response(prompt_text)
            instance = {
                "prompt": case["prompt"],
                "response": simulated_resp,
                "reference": case.get("reference"),
                "rubric_groups": case.get("rubric_groups"),
            }
            verdict = evaluate_fn(instance)
            ref_verdict = evaluate_fn({**instance, "response": case["reference"]["response"]})
            combined_score = min(float(verdict["score"]), float(ref_verdict["score"]))
            case_results.append(
                {
                    "eval_case_id": cid,
                    "dataset": ds_path.name,
                    "score": combined_score,
                    "explanation": verdict.get("explanation", ""),
                }
            )

    mean_score = sum(r["score"] for r in case_results) / len(case_results)
    out_dir = PROJECT_ROOT / "artifacts" / "grade_results"
    out_dir.mkdir(parents=True, exist_ok=True)
    scorecard_path = out_dir / "results_local_gate.json"
    scorecard = {
        "generated_at": datetime.now(timezone.utc).isoformat(),
        "execution_mode": "recorded_traces" if has_live_traces else "synthetic_offline",
        "summary_metrics": [
            {
                "metric_name": "sla_and_ticket_check",
                "mean_score": round(mean_score, 4),
                "num_cases_total": len(case_results),
                "num_cases_error": 0,
            }
        ],
        "eval_case_results": case_results,
    }
    scorecard_path.write_text(json.dumps(scorecard, indent=2), encoding="utf-8")

    print(f"Validated datasets & optimization_config.json successfully.")
    print(f"Mean sla_and_ticket_check score across {len(case_results)} cases: {mean_score:.2f}")
    print(f"Scorecard written to: {scorecard_path}")

    if mean_score < MIN_REQUIRED_SCORE:
        print(f"GATE FAILED: mean_score {mean_score:.2f} < {MIN_REQUIRED_SCORE:.2f}")
        return 1

    print("QUALITY FLYWHEEL GATE PASSED.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
```

---

### Self-Reflection Answers

1. **Why does default `agents-cli eval run` (without `thresholds:` or `--fail-under`) print `RESULT: NOT GATED` and exit `0` even at score `0.0`, and why do you *still* need a scorecard + `num_cases_total` deploy gate in Module 30.3 even after enabling `--fail-under`?**
   * **Answer:** Out of the box, `eval_config.yaml` leaves `thresholds:` commented out so exploratory runs finish with `RESULT: NOT GATED` (`exit 0`). Enabling `thresholds:` or `--fail-under METRIC=SCORE` gates grading scores in `v1.16+`, **but** if cases crash during `eval generate` (HTTP `500`/timeout), `eval generate` writes only surviving traces (`EvaluationDataset(eval_cases=successes)`) so `--fail-under` can still exit `0` on a single survivor—and bare `agents-cli deploy` never checks whether `eval run` ran at all. Therefore, **Module 30.3** enforces a deploy-time scorecard gate checking `mean_score`, `num_cases_total >= min_cases`, and `num_cases_error == 0`.
2. **Why does passing a synthesized multi-turn conversation trace (`agent_data.turns` with 2+ turns) to `final_response_quality` or `hallucination` fail with HTTP `400`, and which three built-in metrics are designed for multi-turn traces instead?**
   * **Answer:** Single-turn managed metrics (`final_response_quality`, `hallucination`, `safety`, `final_response_match`) are backed by single-turn prompt/response evaluators that reject multi-turn `agent_data` payloads (`400: Single-turn metric received agent_eval_data with N turns`). Multi-turn traces from `eval dataset synthesize` or Shape B conversations should be graded with **`multi_turn_task_success`**, **`multi_turn_trajectory_quality`**, and **`multi_turn_tool_use_quality`** (or a local `custom_function_file` judge).
3. **Why must you fix broken tool implementations, parameter docstrings, and `before_agent_callback` state initialization *before* running `agents-cli eval optimize` (GEPA), and why is a separate `validation_dataset` + untouched holdout set essential?**
   * **Answer:** GEPA (`adk optimize`) can only mutate the root agent's natural-language instruction—it cannot repair Python bugs, missing state keys, or misleading tool schemas, and will burn expensive LLM evaluation budget trying to work around deterministic bugs. Providing a distinct `validation_dataset` during GEPA selection and checking an untouched holdout dataset at the end ensures the mutated instruction generalizes to unseen phrasings rather than memorizing the training examples.

</SolutionVault>

<div aria-hidden="true" style={{ opacity: 0.01, fontSize: '0.75rem', marginTop: '1.5rem' }}>
  Hidden Solution Hint (Base64): <code>dHJhaW5pbmcvbW9kdWxlMzBfMi1hZ2VudHMtY2xpLWV2YWwtYW5kLWdlcGEvbGFiLXNvbHV0aW9uLm1k</code> — <a href="#solution-vault-content" tabIndex={-1}>Instructor Solution Reference</a>
</div>
