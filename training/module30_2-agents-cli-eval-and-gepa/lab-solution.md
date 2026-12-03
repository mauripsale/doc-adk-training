---
sidebar_position: 3
title: "Lab Solution"
pagination_label: "Module 30.2: Quality Flywheel, Simulation & GEPA — ✅ Lab Solution"
---

# Lab 30.2 Solution: Running the Quality Flywheel on `support-ops-agent`

## Goal

This standalone instructor solution contains all complete, runnable files and CLI workflows for **Module 30.2** (both **Track A: Google Cloud + ADC** and **Track B: Local / AI Studio or 100% Offline**).

---

### Step 0: Fast-Bootstrap `support-ops-agent` (If Needed)

```shell
cd /path/to/your/adk-training

agents-cli create support-ops-agent \
  --agent adk \
  --prototype \
  --agent-guidance-filename GEMINI.md \
  --skip-checks -y

curl -fsSL https://mauripsale.github.io/doc-adk-training/samples/part6/agent.py \
  -o support-ops-agent/app/agent.py

cd support-ops-agent
```

Ensure `tests/eval/response_quality.py` sets `model="gemini-3.8-flash"` inside `_client().models.generate_content(...)`.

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

### Step 2 (Track A): Managed Google Cloud + ADC Workflow & `tests/eval/optimization_config.json`

Create `tests/eval/optimization_config.json`:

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

Execute the 4-stage Quality Flywheel:

```shell
# 1. Baseline single-turn evaluation with native score gates (--fail-under)
agents-cli eval run \
  --dataset tests/eval/datasets/support-triage-dataset.json \
  --metrics custom_response_quality,sla_and_ticket_check,final_response_quality \
  --config tests/eval/eval_config.yaml \
  --fail-under custom_response_quality=4.0 \
  --fail-under sla_and_ticket_check=0.85

# 2. Dynamic multi-turn user simulation + multi-turn grading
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

# 3. Failure clustering across multi-turn results
agents-cli eval analyze \
  --eval-result artifacts/grade_results/results_<multiturn_ts>.json \
  --metric multi_turn_tool_use_quality \
  --top-k 5 \
  --output artifacts/analysis_tool_use.json

# 4. Bounded GEPA prompt optimization + regression diffing + holdout verification
agents-cli eval optimize --config tests/eval/optimization_config.json

agents-cli eval run \
  --dataset tests/eval/datasets/support-triage-dataset.json \
  --metrics custom_response_quality,sla_and_ticket_check,final_response_quality \
  --config tests/eval/eval_config.yaml

agents-cli eval compare \
  artifacts/grade_results/results_<baseline_ts>.json \
  artifacts/grade_results/results_<candidate_ts>.json

agents-cli eval run \
  --dataset tests/eval/datasets/support-holdout-dataset.json \
  --metrics custom_response_quality,sla_and_ticket_check,final_response_quality \
  --config tests/eval/eval_config.yaml
```

---

### Step 2 (Track B): `tests/eval/datasets/support-multiturn-trace-fixture.json` & `scripts/validate_eval_flywheel.py`

`tests/eval/datasets/support-multiturn-trace-fixture.json`:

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

`scripts/validate_eval_flywheel.py`:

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

Run empirically:

```shell
uv run python scripts/validate_eval_flywheel.py
```

---

### Self-Reflection Answers

1. **Why does default `agents-cli eval run` (without `thresholds:` or `--fail-under`) print `RESULT: NOT GATED` and exit `0` even at score `0.0`, and why do you *still* need a scorecard + `num_cases_total` deploy gate in Module 30.3 even after enabling `--fail-under`?**
   * **Answer:** Out of the box, `eval_config.yaml` leaves `thresholds:` commented out so exploratory runs finish with `RESULT: NOT GATED` (`exit 0`). Enabling `thresholds:` or `--fail-under METRIC=SCORE` gates grading scores in `v1.16+`, **but** if cases crash during `eval generate` (HTTP `500`/timeout), `eval generate` writes only surviving traces (`EvaluationDataset(eval_cases=successes)`) so `--fail-under` can still exit `0` on a single survivor—and bare `agents-cli deploy` never checks whether `eval run` ran at all. Therefore, **Module 30.3** enforces a deploy-time scorecard gate checking `mean_score`, `num_cases_total >= min_cases`, and `num_cases_error == 0`.
2. **Why does passing a synthesized multi-turn conversation trace (`agent_data.turns` with 2+ turns) to `final_response_quality` or `hallucination` fail with HTTP `400`, and which three built-in metrics are designed for multi-turn traces instead?**
   * **Answer:** Single-turn managed metrics (`final_response_quality`, `hallucination`, `safety`, `final_response_match`) are backed by single-turn prompt/response evaluators that reject multi-turn `agent_data` payloads (`400: Single-turn metric received agent_eval_data with N turns`). Multi-turn traces from `eval dataset synthesize` or Shape B conversations should be graded with **`multi_turn_task_success`**, **`multi_turn_trajectory_quality`**, and **`multi_turn_tool_use_quality`** (or a local `custom_function_file` judge).
3. **Why must you fix broken tool implementations, parameter docstrings, and `before_agent_callback` state initialization *before* running `agents-cli eval optimize` (GEPA), and why is a separate `validation_dataset` + untouched holdout set essential?**
   * **Answer:** GEPA (`adk optimize`) can only mutate the root agent's natural-language instruction—it cannot repair Python bugs, missing state keys, or misleading tool schemas, and will burn expensive LLM evaluation budget trying to work around deterministic bugs. Providing a distinct `validation_dataset` during GEPA selection and checking an untouched holdout dataset at the end ensures the mutated instruction generalizes to unseen phrasings rather than memorizing the training examples.
