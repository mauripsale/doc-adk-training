# Google ADK 2.0 Classroom Trap-FAQ & Pacing Playbook

> **INSTRUCTOR-ONLY HANDBOOK (`solution` branch only)**  
> Everything inside `slides/` and `doc/static/decks/` is automatically stripped by `.github/workflows/sync-main.yml` (`rm -rf slides doc/static/decks`) before syncing to student `main`. In live delivery, open `/presenter` (or click **`🖥️ Dual-Screen Console`** from `/docs/moduleXX`), unlock with **your Classroom PIN**, click **`↗ Stage`** onto the projector, and press **`F` or `?`** at any time to open the left-side **Trap-FAQ Drawer** directly beside Speaker Notes without switching browser tabs.

---

## 1. Pre-Flight Classroom Checklist (T-Minus 30 Minutes)

- [ ] **Parent Directory Discipline:** Launch `uv run adk web` (and `adk run` / `adk api_server`) from the **PARENT** workspace folder (`adk-training/`), **never** from inside an individual agent package folder.
- [ ] **Environment & Model Check:** Verify `.env` is listed in `.gitignore`, sets **one** clean auth path—either `GOOGLE_API_KEY` (`GOOGLE_GENAI_USE_VERTEXAI=0`) for AI Studio or `GOOGLE_GENAI_USE_ENTERPRISE=1` / `GOOGLE_GENAI_USE_VERTEXAI=1` + `GOOGLE_CLOUD_PROJECT` after `gcloud auth application-default login`—and targets **`gemini-3.8-flash`** (`gemini-3.8-live` for Module 34).
- [ ] **Dual-Screen `/presenter` Console:** Open `/presenter` on your laptop screen (or click **`🖥️ Dual-Screen Console`** from `/docs/moduleXX`), unlock with **your Classroom PIN**, click **`↗ Stage`** onto the classroom projector, and verify keyboard controls:
  - `ArrowDown` / `Space` — Step `code_spotlight` lines (`ArrowRight` / `ArrowLeft` navigates slides)
  - `1`–`4` — Toggle multiple classroom show-of-hands vote pills on `ask_the_class` slides (`Space` or `R` to reveal the answer)
  - `F` or `?` — Open the left-side **Module Trap-FAQ & Pacing Drawer** beside Speaker Notes
- [ ] **Offline & Quota Safety Net:** Keep one pre-recorded `adk web` **Trace View** tab and one saved `artifacts/grade_results/` scorecard open in background browser tabs as a zero-network backup.
- [ ] **Port Hygiene for Multi-Process Labs:** Confirm ports `8000` through `8003` and `8081` (`http://localhost:8081`) are free (`lsof -i :8000-8003 -i :8081`) before running multi-tab A2A or custom UI labs (**Modules 23, 33, 34, 49, and 50**).

---

## 2. Track Pacing Emergency Valves (`-15 min` Behind vs `+15 min` Ahead)

| Delivery Track | Running 15 Minutes Behind Schedule (Cut Safely) | Running 15 Minutes Ahead of Schedule (Stretch Exercise) |
| :--- | :--- | :--- |
| **1-Day Crash Course (Variant A)** | Convert **Module 13** (Google Search Grounding) into a 7-minute live instructor demo and preserve full hands-on lab time for **Module 10** (Custom Tools) and **Module 31** (MCP). | Run the **Module 48** Spec-Driven Development live exercise by drafting a 10-line Capability Map and `SPEC.md` together with the class. |
| **2-Day Practitioner ILT (Variant B)** | Demo **Module 18**'s three collaboration modes (`chat`, `single_turn`, `task`) live in Trace View instead of full student typing, saving 20 minutes for **Module 20** (`@node`) and **Module 36** (Quality Flywheel). | Have students add a second multi-part PII redaction rule to their **Module 29** `BasePlugin` shield and verify it in Dev UI. |
| **3-Day Enterprise Masterclass (Variant C)** | Demo **Module 44** (`publish gemini`) in 10 minutes on Day 3 Afternoon to preserve the full **95-minute Module 50 (`Aegis`) Capstone block** (`25m Setup + 50m Lab Timer + 20m Verification`). | Run live synthetic user simulation (`agents-cli eval dataset synthesize`) on a student's custom prompt in **Module 36**. |
| **8-Day Comprehensive Academy (Master Track)** | Run **Module 16** (`LangchainTool` / `CrewaiTool`) and **Module 44** (`publish gemini`) as guided architectural walkthroughs so students keep full hands-on time for `@node`, `FastMCP`, and **Capstones 49–50**. | Pair tables up for a 15-minute red-team swap in **Module 29**, testing peer `BasePlugin` ingress and egress shields with multimodal `[image, text]` prompts. |

---

## 3. Live Demo Offline, Wi-Fi & API Quota Recovery Plan

1. **Shared Venue NAT / `HTTP 429 RESOURCE_EXHAUSTED` Spike (25+ Laptops Hitting One IP):**
   - Have students attach `HttpRetryOptions(initial_delay=1.0, attempts=3)` onto `Gemini(...)` (Module 05 pattern) to smooth simultaneous burst clicks.
   - During **Module 27** (`adk eval`) and **Module 36** (`agents-cli eval`), instruct students to run **decoupled** `agents-cli eval generate` *once* on 2–3 smoke cases, then iterate locally with `eval grade` and `eval compare` (zero repeat agent calls!).
   - Pair adjacent seats for high-turn multi-agent labs (**Modules 22, 36, 49, 50**) to cut classroom RPM in half instantly while boosting peer code review.
2. **Corporate Proxy Blocking `npx` / `uvx` Downloads (Modules 31–32):**
   - Switch straight to the pure-Python `FastMCP` / `lowlevel.Server` pattern invoked via `StdioServerParameters(command=sys.executable, args=[...])` inside the pre-synced `.venv`—zero external package registry calls needed!
3. **Zero GCP Billing / Locked Enterprise IAM (Parts 6–8):**
   - Every lab in **Parts 6, 7, and 8** has a first-class local verification path: use `agents-cli setup --skip-auth` (M35), local `response_quality.py` + `eval compare` (M36), `AGENTS_CLI_DISABLE_OVERRIDES="1"` local extension gates (M37), `ConsoleSpanExporter` with `DefaultCredentialsError` fallback (M30/M38), `agents-cli deploy --dry-run` (M39–43), and 100% local `to_a2a()` + `sys.executable` MCP seams in **Capstones 49 & 50**.
4. **Total Venue Wi-Fi Outage:**
   - Switch to your pre-loaded `adk web` **Trace View** tab and walk through saved `.evalset.json` / `results_*.json` artifacts while students complete Python `@node` graphs, `BasePlugin` unit tests (`uv run pytest`), and **Module 48** `SPEC.md` + `tasks/todo.md` blueprints offline.

---

## 4. Quick Module-to-FAQ Lookup Matrix (`M01`–`M50`)

| Part | Modules & Matching FAQ IDs |
| :--- | :--- |
| **Part 1: Foundations** | **M01:** Q1, Q2 · **M02:** Q1, Q2, Q3 · **M03:** Q1, Q2, Q3 · **M04:** Q1, Q4 · **M05:** Q1, Q2, Q4 · **M06:** Q1, Q3 · **M07:** Q1, Q3, Q4 · **M08:** Q1, Q4 |
| **Part 2: Tools & Capabilities** | **M09:** Q5, Q6 · **M10:** Q5, Q8 · **M11:** Q5, Q7 · **M12:** Q5, Q6, Q17 · **M13:** Q6, Q8 · **M14:** Q7, Q8 · **M15:** Q7, Q8 · **M16:** Q6, Q8 |
| **Part 3: Multi-Agent Systems** | **M17:** Q9, Q12 · **M18:** Q9, Q10 · **M19:** Q9, Q11 · **M20:** Q9, Q10, Q11 · **M21:** Q10, Q11 · **M22:** Q10, Q11 · **M23:** Q9, Q12 · **M24:** Q9, Q12 |
| **Part 4: Production Readiness** | **M25:** Q13, Q16 · **M26:** Q13, Q14 · **M27:** Q14, Q15 · **M28:** Q15, Q16 · **M29:** Q15, Q16 · **M30:** Q15, Q16 |
| **Part 5: MCP & Streaming UI** | **M31:** Q17, Q18 · **M32:** Q17, Q18 · **M33:** Q19, Q20 · **M34:** Q19, Q20 |
| **Part 6: AgentOps & Google Agents CLI** | **M35:** Q21, Q22, Q30 · **M36:** Q22, Q23 · **M37:** Q21, Q23, Q24 · **M38:** Q23, Q24 |
| **Part 7: Cloud Runtimes & Enterprise** | **M39:** Q25, Q26 · **M40:** Q25, Q26, Q27 · **M41:** Q25, Q26 · **M42:** Q27, Q28 · **M43:** Q25, Q26, Q28 · **M44:** Q27, Q28 |
| **Part 8: Capstone & Best Practices** | **M45:** Q29, Q30 · **M46:** Q29, Q32 · **M47:** Q30, Q31 · **M48:** Q31, Q32 · **M49:** Q31, Q32 · **M50:** Q31, Q32 |

---

## 5. Senior-Architect Classroom Trap FAQs (32 Questions Across Parts 1–8)

### Part 1: Foundations (`Modules 01–08`)

#### Q1. Why use ADK 2.0 instead of calling the `google-genai` SDK in a Python `while` loop?
- **ID:** `faq-p1-adk-vs-raw-sdk` · **Category:** Architecture · **Modules:** `01, 02, 03, 04, 05, 06, 07, 08`
- **20-Second Answer:** A `while` loop works on Day 1, then forces you to reinvent state deltas, tracing, evals, A2A, and safety plugins.
- **Spoken Breakdown:**
  - Day-1 `while` loops look tiny until you need multi-turn session persistence, `require_confirmation` human pauses, and OpenTelemetry spans.
  - ADK 2.0 wraps `google-genai` directly—so you still pass native `GenerateContentConfig` and Pydantic `output_schema`, with zero lock-in.
  - The payoff arrives in Parts 3–7: the exact same `Agent` plugs into `@node` graphs, `adk eval`, `BasePlugin` guardrails, and Cloud Run / Agent Runtime.
- **Pacing Tip:** If setup takes extra time in Module 02, pair students without API keys temporarily and keep Module 03 Echo Agent under 20 minutes.

#### Q2. Why did `adk create` show a legacy option 1 in its interactive model prompt, and when do I set `GOOGLE_GENAI_USE_ENTERPRISE=1` vs `GOOGLE_API_KEY`?
- **ID:** `faq-p1-create-model-and-auth` · **Category:** Setup & Auth · **Modules:** `01, 02, 03, 05`
- **20-Second Answer:** Always pass `--model gemini-3.8-flash` (or edit `agent.py`) explicitly, and pick ONE auth path in `.env`—AI Studio key for personal laptops or ADC for Google Cloud.
- **Spoken Breakdown:**
  - Interactive CLI scaffolding menus can lag behind newly released models—always pass `uv run adk create my_agent --model gemini-3.8-flash` or set `model="gemini-3.8-flash"` directly in Python.
  - For personal laptops (Path A), set `GOOGLE_GENAI_USE_VERTEXAI=0` and `GOOGLE_API_KEY` in `.env`—and immediately add `.env` to `.gitignore`.
  - For enterprise Google Cloud / Agent Platform (Path B), run `gcloud auth application-default login` once and set `GOOGLE_GENAI_USE_ENTERPRISE=1` (or `GOOGLE_GENAI_USE_VERTEXAI=1`) plus `GOOGLE_CLOUD_PROJECT`—never mix both paths active at once.
- **Pacing Tip:** Have everyone run `verify_setup.py` in Module 02 before moving on so zero auth or environment errors surface in Module 03.

#### Q3. Why does `uv run adk web` show an empty agent list inside my agent folder, and why did `InMemoryRunner` ignore my `.env` file?
- **ID:** `faq-p1-parent-dir-and-dotenv` · **Category:** CLI & Runner · **Modules:** `02, 03, 06, 07`
- **20-Second Answer:** `adk web` discovers child packages from the parent workspace directory, while programmatic `InMemoryRunner` scripts require explicit `load_dotenv()` and `create_session()`.
- **Spoken Breakdown:**
  - `adk web`, `adk run <pkg>`, and `adk api_server` treat each subfolder containing `__init__.py` and `root_agent` as an app—so you must launch them from the parent `adk-training/` folder.
  - While `adk web` auto-loads `.env` for convenience, standalone Python backends using `InMemoryRunner` follow standard twelve-factor rules: call `load_dotenv(override=True)` at process startup.
  - In Module 07, remember to `await runner.session_service.create_session(...)` before calling `runner.run_async(...)` (or use `run_debug` for quick one-line REPL smoke tests).
- **Pacing Tip:** Write `ALWAYS RUN FROM adk-training/` on the whiteboard corner on Day 1—it prevents 80% of classroom path errors through Module 50.

#### Q4. Does `output_schema` block tool calls, why does it store a `dict` in state instead of a Pydantic object, and when do `LiteLlm` or inline image bytes make sense?
- **ID:** `faq-p1-schema-litellm-multimodal` · **Category:** Models & Multimodal · **Modules:** `04, 05, 07, 08`
- **20-Second Answer:** Tools still run freely before `output_schema` locks the final JSON into a serializable `dict`; keep `gemini-3.8-flash` on native `Gemini` and use `Part.from_bytes` only for small files.
- **Spoken Breakdown:**
  - In ADK 2.0, `output_schema=MyModel` lets `gemini-3.8-flash` call helper tools normally during the turn, then validates the final answer and stores a plain JSON `dict` under `output_key` so databases can serialize `session.state` cleanly.
  - In Module 05, wrap non-Google models (`ollama_chat/<model>`, Claude, GPT) in `LiteLlm`, but keep `gemini-3.8-flash` on native `Gemini` with `HttpRetryOptions` so grounding, caching, and Live audio stay unlocked.
  - In Module 08, `types.Part.from_bytes(data=..., mime_type=...)` (with an exact matching MIME type!) is great for single-turn images under a few megabytes; switch to `Part.from_uri` or `ArtifactService` (Module 26) for 20 MB+ media or multi-turn reuse.
- **Pacing Tip:** During Lab 04, show the `State` tab in `adk web` live so students see `output_key` populate clean JSON fields with zero regex parsing.

---

### Part 2: Tools & Capabilities (`Modules 09–16`)

#### Q5. Why should tools return `{"status": "error", ...}` dicts instead of raising Python exceptions, and why do `*args` or 50-field Pydantic args fail?
- **ID:** `faq-p2-tool-schemas-and-errors` · **Category:** Tool Design · **Modules:** `09, 10, 11, 12`
- **20-Second Answer:** Structured error dicts let the model self-correct calmly inside the turn, whereas raw exceptions crash execution and vague or bloated signatures break JSON Schema generation.
- **Spoken Breakdown:**
  - When a lookup misses or validation fails (`weight_kg <= 0`), returning `{"status": "error", "message": "..."}` gives `gemini-3.8-flash` actionable context to fix its arguments or ask the user politely instead of throwing an HTTP 500.
  - ADK introspects exact Python type hints and docstrings to build Gemini's `FunctionDeclaration` JSON Schema—so `*args`, `**kwargs`, or untyped args leave the model guessing blindly.
  - Keep tool inputs flat and primitive (`str`, `int`, `float`, `Literal`), and remember `tool_context: ToolContext` is injected invisibly by ADK and automatically stripped from the LLM schema.
- **Pacing Tip:** In Lab 10, have students deliberately omit a docstring once and inspect the weakened declaration in Trace View—seeing the schema makes the rule stick forever.

#### Q6. Why can't I mix `google_search` with custom Python or OpenAPI tools in one `tools=[...]` list, and should I isolate it with `AgentTool` or `sub_agents`?
- **ID:** `faq-p2-search-grounding-agenttool` · **Category:** Grounding & OpenAPI · **Modules:** `09, 12, 13, 16`
- **20-Second Answer:** Server-side grounding and client-side tool declarations cannot share one model request—wrap a dedicated search `Agent` inside `AgentTool` so your orchestrator keeps control.
- **Spoken Breakdown:**
  - `google_search` executes inside Google's model infrastructure rather than returning a client-side `function_call` pause, so mixing it in one `Agent`'s `tools=[...]` list with Python functions, `OpenAPIToolset`, or `LangchainTool` is rejected.
  - Wrap a focused `search_scout = Agent(model="gemini-3.8-flash", tools=[google_search], ...)` inside `AgentTool(agent=search_scout)` when your main agent needs search facts mid-turn before calling a custom or OpenAPI tool.
  - Use `sub_agents=[...]` instead only when you want to hand the entire user conversation over to a specialist rather than receiving a tool return value.
- **Pacing Tip:** In Module 12, remind students to filter massive Swagger specs with `tool_filter=[...]` and inject API tokens via `token_to_scheme_credential`—never inside prompt text.

#### Q7. How does `FunctionTool(..., require_confirmation=True)` pause and resume across stateless HTTP servers without hanging a Python thread?
- **ID:** `faq-p2-hitl-confirmation-resume` · **Category:** Human-in-the-Loop · **Modules:** `11, 14, 15`
- **20-Second Answer:** ADK checkpoints an `adk_request_confirmation` event into `SessionService` and yields the HTTP turn cleanly, resuming deterministically from the event log once approved.
- **Spoken Breakdown:**
  - Prompt rules like 'Ask before rebooting prod' are soft wishes; `FunctionTool(reboot_cluster, require_confirmation=True)` enforces a hard runtime gate outside the LLM.
  - When triggered, ADK does not block a socket or sleep a thread—it appends a pending tool-confirmation event into `Session.events` (in memory, SQL, or Firestore) and ends the turn cleanly.
  - When the human clicks Approve or Deny minutes or hours later, `Runner` replays the persisted events, verifies the confirmation payload in Python, and executes or aborts `reboot_cluster` with full `ToolContext` intact.
- **Pacing Tip:** Demo the Approve AND Reject buttons live in `adk web` during Module 14 so the class watches the two-turn event pause and resume in Trace View.

#### Q8. What are the top production traps when implementing custom `Firestore` session persistence or wrapping third-party LangChain / CrewAI tools?
- **ID:** `faq-p2-firestore-and-third-party-tools` · **Category:** Persistence & Ecosystem · **Modules:** `10, 13, 14, 15, 16`
- **20-Second Answer:** In custom `BaseSessionService` stores, never reload `state` with empty `events=[]` or persist `temp:` keys; in third-party wrappers, lock versions, bound outputs, and ban shell REPLs.
- **Spoken Breakdown:**
  - In Module 15, ADK sessions are event-sourced: if `get_session()` loads the top-level `state` dict but leaves `events=[]`, the agent gets instant amnesia and `require_confirmation` HITL gates break—always stream ordered `events` and `await super().append_event(...)` while stripping `temp:` keys.
  - Also remember to inject your custom `FirestoreSessionService` into the base `Runner(app=..., session_service=...)` rather than `InMemoryRunner`, which hardwires volatile RAM.
  - In Module 16 (`LangchainTool`, `CrewaiTool`), set explicit `User-Agent` headers, cap scraped return sizes so 100 KB HTML pages don't blow up context, pin `uv.lock`, and never wrap arbitrary Python/Bash REPL tools.
- **Pacing Tip:** If corporate firewall rules block external Firestore in Module 15, run against the local Firestore emulator or sibling async dictionary store so nobody loses lab momentum.

---

### Part 3: Multi-Agent Systems (`Modules 17–24`)

#### Q9. How does ADK 2.0's `Workflow` + `@node` compare to LangGraph or CrewAI, and when do conversational `sub_agents` still win?
- **ID:** `faq-p3-adk-workflow-vs-langgraph` · **Category:** Orchestration · **Modules:** `17, 18, 19, 20, 23, 24`
- **20-Second Answer:** ADK 2.0 unifies conversational `sub_agents` and deterministic async Python `@node` graphs under one Node contract—without CrewAI's chatty token tax or LangGraph's state-reducer boilerplate.
- **Spoken Breakdown:**
  - CrewAI routes steps through extra LLM chatter, while LangGraph requires custom `TypedDict` state-reducer plumbing for every graph edge; in ADK 2.0, `@node` is just an ordinary `async def` Python function calling `await ctx.run_node(...)`.
  - Every `Agent`, `Workflow`, `@node` function, and `RemoteA2aAgent` shares ADK 2.0's unified Node contract—meaning you can wire a `Workflow` inside `edges=[...]` OR attach it straight into `Agent(tools=[...])`.
  - Use `sub_agents` (`mode="chat" | "single_turn" | "task"` in Modules 17–18) when open-ended user intent steers delegation, and use `Workflow` (`Modules 19–22`) when business stages, parallel `JoinNode` fan-out, or compliance gates must follow deterministic rails.
- **Pacing Tip:** Use Module 24's 20-minute architecture milestone as a whiteboard lightning round: read 3 real enterprise scenarios and ask tables to vote `sub_agents`, Static `Workflow`, `@node`, or `A2A`.

#### Q10. Why did my `@node` orchestrator fail with a `ValueError` around `rerun_on_resume`, and why did `verdict.risk` throw an `AttributeError`?
- **ID:** `faq-p3-rerun-on-resume-and-dict-access` · **Category:** `@node` Contracts · **Modules:** `18, 20, 21, 22`
- **20-Second Answer:** In ADK 2.0, BOTH `@node` (`FunctionNode`) and `Agent` default to `rerun_on_resume=False` (only `Workflow` defaults to `True`)—so set `rerun_on_resume=True` on both, and index `ctx.run_node` results as a plain `dict` (`verdict["risk"]`).
- **Spoken Breakdown:**
  - In ADK 2.0 (`_base_node.py`), only `Workflow` defaults to `rerun_on_resume=True`; both `@node` (`FunctionNode`) and `Agent` default to `rerun_on_resume=False` so side-effecting nodes never re-fire accidentally.
  - Therefore, BOTH the `@node(rerun_on_resume=True)` orchestrator AND every child `Agent(..., rerun_on_resume=True)` invoked via `await ctx.run_node(...)` (or inside `mode="task"` chains) MUST explicitly set `rerun_on_resume=True`.
  - Even though your classifier uses a Pydantic `BaseModel` on `output_schema`, `await ctx.run_node(scanner, text)` returns a validated plain Python `dict`—always index `verdict["risk"]` or `verdict.get("risk")`, never dot-attribute `verdict.risk`.
- **Pacing Tip:** Highlight all three places before Lab 20 starts: `@node(rerun_on_resume=True)`, `Agent(..., rerun_on_resume=True)`, and `verdict["key"]`—catching them upfront saves 15 minutes of debugging across the room.

#### Q11. When should I choose tuple `edges` + `JoinNode` vs Dictionary `edges` (`ctx.route`) vs a `@node` loop—and how do we prevent runaway token loops?
- **ID:** `faq-p3-static-vs-node-vs-dict-edges` · **Category:** Routing & Loops · **Modules:** `19, 20, 21, 22`
- **20-Second Answer:** Use tuple `edges` + `JoinNode` for unconditional parallel pipelines, Dict `edges` when visual branch maps matter, and bounded `for` loops (`MAX_PASSES = 3`) inside `@node` for self-correction.
- **Spoken Breakdown:**
  - In Module 19, use static tuple `edges` when every stage always runs, giving each parallel branch a unique `output_key` and converging at an explicit `JoinNode` (never write `"END"` as an edge target!).
  - In Module 21, use Dictionary `edges` when you want every route drawn visibly in Dev UI: enter via a `@node(rerun_on_resume=True)` switchboard, assign `ctx.route = verdict["queue"]` (an attribute, not a function call!), and `return node_input` so the downstream specialist receives the user's request.
  - In Module 22, avoid unconditional backward `Workflow.edges` that can spin forever—write a bounded `for _ in range(MAX_PASSES):` loop inside `@node(rerun_on_resume=True)`, pass draft + critique text positionally into `ctx.run_node`, and explicitly label unapproved output if `MAX_PASSES` expires.
- **Pacing Tip:** Show Module 21's visual graph tab in `adk web` right beside Module 20's Trace View so architects immediately see the trade-off between graph visibility (`ctx.route`) and flexible mid-flight chaining (`ctx.run_node`).

#### Q12. Should every specialist agent be deployed as a separate A2A microservice with `to_a2a()` and `RemoteA2aAgent`?
- **ID:** `faq-p3-subagents-vs-remote-a2a` · **Category:** Distributed A2A · **Modules:** `17, 23, 24`
- **20-Second Answer:** No—start with in-process `sub_agents` or `Workflow` nodes, and promote to `to_a2a()` / `RemoteA2aAgent` only when crossing team repos, language runtimes, or IAM security boundaries.
- **Spoken Breakdown:**
  - Microservice sprawl hurts AI apps just like web apps: in-process `sub_agents` and `Workflow` nodes share memory at microsecond speed with zero serialization or network auth hops.
  - Step up to `to_a2a()` and `RemoteA2aAgent(..., agent_card=f"{URL}{AGENT_CARD_WELL_KNOWN_PATH}", timeout=30.0, use_legacy=False)` when an agent lives in another team's repo, runs in Go/Java, or holds sensitive DB credentials your hub must never touch.
  - Crucial ADK 2.0 rule for Modules 23, 49, and 50: when one hub coordinates multiple `RemoteA2aAgent` specialists in a single turn, wrap each peer inside `AgentTool(agent=peer)` rather than placing multiple remote peers in `sub_agents`.
- **Pacing Tip:** In Lab 23, have students `curl http://127.0.0.1:8001/.well-known/agent-card.json` in Terminal 2 before starting the coordinator—seeing the live JSON card demystifies A2A instantly.

---

### Part 4: Production Readiness (`Modules 25–30`)

#### Q13. How do we choose between bare `state`, `user:`, `app:`, `temp:`, `MemoryService`, and `ArtifactService`—and why didn't mutating `get_session().state` persist?
- **ID:** `faq-p4-state-scopes-memory-artifacts` · **Category:** State & Storage · **Modules:** `25, 26`
- **20-Second Answer:** Use scoped `state` prefixes for small JSON facts by lifetime, `MemoryService` for searchable past chats, and `ArtifactService` for binary files—always mutating state via `EventActions` paths.
- **Spoken Breakdown:**
  - Four prefixes route structured JSON `key: value` state cleanly: bare keys stay in one thread, `user:` follows `user_id` across future threads, `app:` shares global flags across all users, and `temp:` acts as a single-turn scratchpad stripped by `append_event` before storage.
  - Use `MemoryService` (`add_session_to_memory` + built-in `load_memory` tool) for open-ended recall across past sessions, and use `ArtifactService` (`await tool_context.save_artifact` / `load_artifact` with explicit MIME types on `GcsArtifactService`) for heavy PDFs, CSVs, and images so session events stay lightweight.
  - Calling `await session_service.get_session(...)` returns a detached read-only snapshot—edits only persist when written through `tool_context.state`, `callback_context.state`, `output_key`, or `append_event` with `EventActions(state_delta=...)` (and use `{user:unit?}` with `?` in instructions to avoid `KeyError` when unset!).
- **Pacing Tip:** Draw a 3-column table on the board (`Scoped State = JSON KV`, `MemoryService = Past Episodes`, `ArtifactService = Binary Blobs`) before starting Lab 25.

#### Q14. Model wording shifts slightly on every run—how do we keep `adk eval` and `AgentEvaluator` tests from flaking in pull requests?
- **ID:** `faq-p4-deterministic-eval-vs-llm-phrasing` · **Category:** Evaluation · **Modules:** `26, 27`
- **20-Second Answer:** Grade tool trajectories strictly (`1.0`) to prove deterministic actions and file artifacts, while grading natural-language prose with semantic rubric thresholds (`0.75–0.80`).
- **Spoken Breakdown:**
  - Setting `response_match_score` to `1.0` on free-form chat creates brittle tests that fail whenever `gemini-3.8-flash` swaps 'rebooked' for 'rescheduled'.
  - Instead, lock `tool_trajectory_avg_score` at `1.0` (verifying exact tool sequence, arguments, and sanitized `ArtifactService` filenames from Module 26) and set final response similarity/rubric thresholds around `0.8`.
  - Always install `uv add "google-adk[eval]"`, run from the parent workspace folder, and break one tool intentionally once to prove your `.evalset.json` suite actually catches regressions.
- **Pacing Tip:** If local LLM-judge calls slow down classroom Wi-Fi during Lab 27, keep `.evalset.json` smoke suites to 2–3 crisp cases and save 20-case sweeps for Module 36.

#### Q15. Why does ADK 2.0 use `LlmRequest.contents` and direct `LlmResponse.content`, and why is `llm_response.content.parts[0].text` (or skipping `p.thought` during PII redaction) a dangerous bug?
- **ID:** `faq-p4-adk2-content-and-thought-parts` · **Category:** ADK 2.0 Internals · **Modules:** `27, 28, 29, 30`
- **20-Second Answer:** ADK 2.0 flattened response wrappers to direct `.content`; because `thought=True` parts store plaintext reasoning in `Session.events` and `/run_sse`, scrub `p.text` across ALL `.parts` (including `p.thought`) and skip `p.thought` only for customer UI display.
- **Spoken Breakdown:**
  - ADK 2.0 retired deeply nested legacy response wrapper lists in favor of direct `llm_request.contents` (prompt history) and `llm_response.content` (`google.genai.types.Content`).
  - When `gemini-3.8-flash` reasons or calls tools, `llm_response.content.parts` often starts with a `thought` part (`p.thought == True`, whose `p.text` is saved in `Session.events` and streamed over `/run_sse`!) or a `function_call` part where `p.text` is `None`—while multimodal user turns arrive as `[image_part, text_part]`.
  - Scrub `p.text` across ALL `.parts` (including `p.thought`!), skip `p.thought` *only* when rendering customer-facing UI text, re-wrap via `LlmResponse(content=llm_response.content.model_copy(update={"parts": new_parts}))`, and scrub raw tool outputs inside `after_tool_callback`.
- **Pacing Tip:** Show a real `[thought, text]` response live in Dev UI during Module 28—once engineers see plaintext customer reasoning sitting inside `parts[0]` (`thought=True`), nobody ever skips `p.thought` during PII redaction.

#### Q16. When do we use Agent callbacks vs `BasePlugin` on `App(plugins=[...])`, and why does `self.start_time` inside a plugin break under concurrent traffic?
- **ID:** `faq-p4-callbacks-vs-plugins-and-concurrency` · **Category:** Guardrails & Telemetry · **Modules:** `25, 28, 29, 30`
- **20-Second Answer:** Use Agent callbacks for local single-node tweaks and `App(plugins=[...])` for fleet-wide safety and tracing—storing per-turn timers in `temp:` state instead of `self`.
- **Spoken Breakdown:**
  - Attaching safety hooks to twelve sub-agents by hand fails the moment sub-agent thirteen ships on Friday without one; registering a `BasePlugin` on `App(plugins=[...])` wraps every agent, sub-agent, and tool automatically (`App` plugins run *before* agent callbacks and short-circuit cleanly when returning an `LlmResponse` or dict).
  - Layer fast Python `BasePlugin` regex/bounds gates alongside native Gemini `SafetySetting` thresholds and **Google Cloud Model Armor** for Fail-Closed defense against subtle multi-language prompt injections.
  - Because one `BasePlugin` instance on `App` serves hundreds of concurrent `asyncio` requests, writing `self.t0 = time.perf_counter()` causes race conditions across users—always store timers in `callback_context.state["temp:t0"]` and check `event.is_final_response()`.
- **Pacing Tip:** In Module 30, remind students without active GCP credentials to guard `get_gcp_exporters()` behind `DefaultCredentialsError` and fall back cleanly to `ConsoleSpanExporter`.

---

### Part 5: MCP & Streaming UI (`Modules 31–34`)

#### Q17. We now have Python `FunctionTool`, `OpenAPIToolset`, and `McpToolset`—what is the crisp rule for choosing between them?
- **ID:** `faq-p5-mcp-vs-openapi-vs-functiontool` · **Category:** Integration Strategy · **Modules:** `12, 31, 32`
- **20-Second Answer:** Use Python `FunctionTool` for fast in-process logic and `tool_context.state`, `OpenAPIToolset` for existing stateless REST specs, and `McpToolset` for stateful or cross-team external servers.
- **Spoken Breakdown:**
  - Never spin up an external MCP process just to format a date or update `tool_context.state`—plain Python `FunctionTool` runs in microseconds inside the same memory space.
  - Reach for `OpenAPIToolset` (Module 12) when an internal platform already publishes an OpenAPI 3.0 YAML/JSON spec over stateless REST and nobody wants to maintain a new server.
  - Choose `McpToolset` (`uv add "google-adk[mcp]"` in Modules 31–32) when tools hold warm DB pools or workspace handles, ship as official Node.js/Go/Rust MCP servers, or are shared across ADK agents, CLIs, and IDEs—always pairing directory sandboxes anchored to `__file__` with `tool_filter=[...]`.
- **Pacing Tip:** In Lab 31, verify students pass a minimal `env={"PATH": ...}` to `StdioServerParameters` so third-party subprocesses never inherit `GOOGLE_API_KEY`.

#### Q18. When do we need `mcp.server.lowlevel.Server` instead of `FastMCP`, and why did adding one `print()` debug line freeze my `stdio` MCP server?
- **ID:** `faq-p5-fastmcp-vs-lowlevel-and-stdout` · **Category:** MCP Servers · **Modules:** `31, 32`
- **20-Second Answer:** Use `@mcp.tool()` on `FastMCP` unless schemas are generated dynamically at runtime—and NEVER `print()` to `stdout` in a `stdio` server because `stdout` IS the JSON-RPC wire.
- **Spoken Breakdown:**
  - `FastMCP` covers 90% of custom MCP servers with clean Python type hints and `@mcp.tool()`; drop down to `mcp.server.lowlevel.Server` (`@app.list_tools()` / `@app.call_tool()`) only when tool schemas must be synthesized dynamically from live metadata or catalogs.
  - Over `StdioConnectionParams`, ADK reads raw JSON-RPC 2.0 frames directly from the child process's `stdout`—so a single `print("Server ready")` injects plain text into the JSON stream and deadlocks `McpToolset`!
  - Route all server diagnostics to `print(..., file=sys.stderr)` (or Python's `logging` module targeting `stderr`), and launch local Python MCP scripts with `command=sys.executable` (never bare `'python3'` or `sh -c`) so `.venv` packages always match.
- **Pacing Tip:** If a student's Lab 32 agent hangs on Turn 1, check two things first: stray `print()` calls in their server file, and `sys.executable` in `StdioServerParameters`.

#### Q19. Why did my custom web UI hit CORS errors, `404 Session Not Found`, or print every sentence twice against `adk api_server`?
- **ID:** `faq-p5-api-server-cors-xss-sse` · **Category:** Web UI & SSE · **Modules:** `33, 34`
- **20-Second Answer:** Host UI files in a sibling folder with explicit `--allow_origins`, `POST` the session before `/run_sse`, buffer TCP lines safely, and skip re-appending final `partial: false` rollup events.
- **Spoken Breakdown:**
  - Never drop `index.html` inside your agent package (ADK scans child folders as Python agents!): place UI files in a sibling `frontend/` folder on port `8081`, pass explicit `--allow_origins http://localhost:8081`, and `POST /apps/{app}/users/{user}/sessions` once before streaming `/run_sse`.
  - With `"streaming": true`, `/run_sse` sends incremental `partial: true` token chunks followed by one consolidated `partial: false` snapshot—append text during `partial: true` and avoid appending that final full-turn summary a second time.
  - Always split raw `ReadableStream` chunks on `\n` while keeping incomplete trailing bytes via `lines.pop()`, and insert model output via `element.textContent` (never `innerHTML`) so untrusted prompt echoes cannot trigger DOM XSS.
- **Pacing Tip:** Open Chrome DevTools -> Network -> EventStream during Module 33 so the class can watch `partial: true` chunks and the final `partial: false` event arrive in real time.

#### Q20. Should we use WebSockets (`runner.run_live`) for every chat app, and why does `gemini-3.8-live` voice audio sound distorted or crash `atob()`?
- **ID:** `faq-p5-run-sse-vs-run-live-audio` · **Category:** Live Voice & WebSockets · **Modules:** `33, 34`
- **20-Second Answer:** Stick to HTTP `/run_sse` for text/UI apps and reserve `run_live` (`gemini-3.8-live`) for real-time voice/video—respecting `16 kHz` input PCM, `24 kHz` output PCM, and URL-safe Base64.
- **Spoken Breakdown:**
  - Standard HTTP `/run_sse` (Module 33) wins for 95% of text, Markdown, and dashboard apps because stateless HTTP load balancers, auth headers, and automatic reconnects work effortlessly; use `LiveRequestQueue` + `runner.run_live` (`gemini-3.8-live` in Module 34) specifically for low-latency bidirectional voice, live camera frames, and human barge-in.
  - Audio sample rates are asymmetric by design: stream microphone input as `audio/pcm;rate=16000` (`16 kHz` 16-bit mono), but schedule Web Audio playback buffers at **`24000` Hz (`24 kHz`)** tracking `nextPlayTime`—playing 24 kHz PCM at 16 kHz or 48 kHz causes slow-motion or chipmunk pitch!
  - Unlock `AudioContext` inside a user gesture (`mousedown` / `click`), enforce `wss://` in production, and replace `-` with `+` and `_` with `/` on URL-safe Base64 audio payloads before calling browser `atob()`.
- **Pacing Tip:** Keep headphones handy if running Module 34 in person—20 laptops testing open-mic barge-in simultaneously creates hilarious classroom echo loops!

---

### Part 6: AgentOps & Google Agents CLI (`Modules 35–38`)

#### Q21. When do we use `adk create` vs `agents-cli scaffold create --prototype`, and why did running `mkdir` first or renaming `App(name="app")` break my build?
- **ID:** `faq-p6-adk-create-vs-agents-cli-scaffold` · **Category:** Scaffolding · **Modules:** `35, 37`
- **20-Second Answer:** `adk create` is for quick 3-file sandboxes; `agents-cli scaffold create` builds enterprise-grade repos (`<= 26`-char slug, no pre-existing folder, and `App(name="app")` locked to the manifest).
- **Spoken Breakdown:**
  - `adk create` is great for learning core ADK primitives in Parts 1–5, whereas `agents-cli scaffold create <slug> --agent adk_python --prototype` (Module 35) generates a production repository complete with `eval/`, linting, A2A readiness, and `scaffold enhance` upgrades for Cloud Run, GKE, Agent Runtime, and CI/CD (Module 37).
  - Always run `agents-cli setup --skip-auth` to sync the 7 AgentOps coding skills, then run `scaffold create` from the parent directory WITHOUT running `mkdir` first, using a lowercase `[a-z0-9-]` slug of `<= 26` characters so GCP IAM service-account names never hit character limits.
  - Inside `app/agent.py`, keep `App(name="app")` intact and avoid hand-editing generated `fast_api_app.py` plumbing so future `agents-cli scaffold upgrade` runs merge cleanly.
- **Pacing Tip:** Have students check `len(project_slug) <= 26` before pressing Enter in Lab 35—it prevents every downstream Terraform and IAM naming error in Parts 6 and 7.

#### Q22. Why did `agents-cli eval run` exit `0` when half my cases failed, and how does GEPA (`eval optimize`) avoid overfitting system instructions?
- **ID:** `faq-p6-eval-gates-and-gepa-overfitting` · **Category:** Quality Flywheel & GEPA · **Modules:** `35, 36`
- **20-Second Answer:** Ungated `eval run` exits `0` (`NOT GATED`) and `eval generate` drops HTTP 500 crashes—so gate both `--fail-under` and `num_cases_total`, and verify bounded GEPA on a separate holdout set.
- **Spoken Breakdown:**
  - Two silent traps catch teams in Module 36: default `eval run` exits `0` unless you pass `--fail-under` (or `thresholds:` in `eval_config.yaml`), and crashed turns disappear from traces—so CI must check BOTH metric scores and `num_cases_total`!
  - Keep Shape A single-turn datasets (`prompt` as bare `Content` + `reference` wrapped in `{"response": {"role": "model", ...}}`) in separate files from Shape B multi-turn (`agent_data.turns`) datasets so single-turn managed metrics never reject multi-turn traces with HTTP `400`.
  - Never ask Genetic-Pareto (`eval optimize`) to paper over broken Python tool logic: fix tool bugs found by `eval analyze` first, cap `max_metric_calls`, split `train_dataset` from `validation_dataset`, and run `eval compare` against an untouched **holdout** dataset before merging.
- **Pacing Tip:** Emphasize decoupling `agents-cli eval generate` from `eval grade` in class—students can tweak rubrics five times in 30 seconds without burning extra agent runs!

#### Q23. How does an `agents-cli-extension/v1alpha1` `deploy` gate invoke the real `agents-cli deploy` without infinite recursion, and how do we lock WIF in CI?
- **ID:** `faq-p6-loop-free-deploy-override-and-wif` · **Category:** Extensions & CI/CD · **Modules:** `36, 37, 38`
- **20-Second Answer:** Pass `AGENTS_CLI_DISABLE_OVERRIDES="1"` in the subprocess `env` when forwarding `argv` to `agents-cli deploy`, and pin `assertion.repository == '<ORG>/<REPO>'` alongside `refs/heads/main` in your WIF Provider `attribute_condition`.
- **Spoken Breakdown:**
  - In `agents-cli-extension.yaml`, declare `schema: agents-cli-extension/v1alpha1` (never Kubernetes-style `apiVersion:`), target leaf or dotted commands (never whole command groups), and execute Python gates via `argv` lists rather than shell strings.
  - Once your gate script verifies `slo_summary.json` thresholds and case counts, pass `env={**os.environ, "AGENTS_CLI_DISABLE_OVERRIDES": "1"}` into `subprocess.run(["agents-cli", "deploy", *argv])` so the inner CLI call skips extension hooks cleanly.
  - In GitHub Actions / Cloud Build (`agents-cli infra cicd`), run pull-request evals under a least-privilege `pr_ci_sa`, pass untrusted branch names via `env:` blocks (never inline `${{ github.head_ref }}` script interpolation), and pin `assertion.repository == '<ORG>/<REPO>'` (or `repository_id`) alongside `refs/heads/main` in the WIF Provider `attribute_condition` so no sibling repo in the pool can deploy.
- **Pacing Tip:** Trace the 6-line `AGENTS_CLI_DISABLE_OVERRIDES="1"` pattern on slide `m37-08` slowly—platform engineers love copying this exact pattern into their company internal CLIs.

#### Q24. How do we monitor Cloud Trace and BigQuery without leaking customer PII, and why did `ContextCacheConfig` miss 100% of cache hits?
- **ID:** `faq-p6-no-content-telemetry-and-finops` · **Category:** Telemetry & FinOps · **Modules:** `37, 38`
- **20-Second Answer:** Set `OTEL_INSTRUMENTATION_GENAI_CAPTURE_MESSAGE_CONTENT=NO_CONTENT` (never `"false"`), keep `static_instruction` 100% deterministic without timestamps, and leave `max_output_tokens=2048` headroom.
- **Spoken Breakdown:**
  - ADK 2.0's 2-tier privacy telemetry uses explicit enum strings: set `OTEL_INSTRUMENTATION_GENAI_CAPTURE_MESSAGE_CONTENT=NO_CONTENT` so Cloud Trace records latency, token counts, and tool names with zero prompt/response text, while any deep analytics sink (`${AGENT_NAME//-/_}_telemetry` in BigQuery—note hyphens become underscores!) runs after `agents-cli infra single-project --apply` and Cloud DLP redaction.
  - Prefix context caching (`ContextCacheConfig`) hashes the exact prefix bytes—putting `datetime.now()` or per-user IDs inside `static_instruction` invalidates the cache on every single turn! Keep `static_instruction` 100% static and put dynamic state in `instruction`.
  - Pair `EventsCompactionConfig` to trim long multi-turn histories with `max_output_tokens=2048` (setting `max_output_tokens=128` starves `gemini-3.8-flash` reasoning tokens mid-thought and truncates JSON outputs).
- **Pacing Tip:** Ask the class to spot the bug in `static_instruction=f"Today is {datetime.now()}..."`—it sparks an instant 'aha!' moment on LLM prefix caching.

---

### Part 7: Cloud Runtimes & Enterprise (`Modules 39–44`)

#### Q25. Cloud Run vs GKE Autopilot vs managed Agent Runtime—what is the 30-second rule for choosing the right production target?
- **ID:** `faq-p7-cloud-run-vs-gke-vs-agent-runtime` · **Category:** Cloud Architecture · **Modules:** `39, 40, 41, 43`
- **20-Second Answer:** Default to Agent Runtime for zero-ops managed sessions and identity, Cloud Run for custom HTTP/WebSockets or scale-to-zero APIs, and GKE Autopilot for Kubernetes sidecars, GPUs, or strict VPC mesh controls.
- **Spoken Breakdown:**
  - Choose **Agent Runtime** (Module 43) when you want managed agent hosting where `shared://session` auto-upgrades to `VertexAiSessionService` (never pass `--session-type` on `agent_runtime`!) with built-in `--agent-identity` and `--agent-gateway`.
  - Choose **Cloud Run** (Modules 40 & 42) for stateless HTTP/SSE services, remote `FastMCP` hubs, or `/run_live` WebSocket voice gateways (remembering to raise Cloud Run's default 300-second timeout for long voice sessions).
  - Choose **GKE Autopilot** (Module 41) when platform governance requires Kubernetes `NetworkPolicy`, local Cloud SQL / mesh sidecar proxies (`127.0.0.1`), or dedicated GPU pools—always running headless `adk api_server` (never `adk web`) inside hardened non-root pods with `/app/<pkg>/` layout.
- **Pacing Tip:** In classrooms without live GCP billing, `agents-cli deploy --dry-run` in Module 39 lets every student inspect the exact production `gcloud` and container flags locally.

#### Q26. Why are service-account JSON key files banned in our containers, and how do dedicated `app_sa` identities and `--agent-identity` replace them?
- **ID:** `faq-p7-workload-identity-and-dry-run` · **Category:** Security & Identity · **Modules:** `39, 40, 41, 43`
- **20-Second Answer:** Exported JSON keys never rotate automatically; Workload Identity and `--agent-identity` mint short-lived credentials per workload while separating CI deployers from runtime permissions.
- **Spoken Breakdown:**
  - Baking a `"type": "service_account"` JSON file into a Docker image or `.env` turns any container read vulnerability into an unexpiring credential leak—and sharing the CI deployer's broad IAM role with the live agent violates least privilege.
  - Instead, attach a dedicated least-privilege runtime `app_sa` on Cloud Run / GKE Workload Identity (forbidding `roles/owner` and `roles/editor`) or pass `--agent-identity` on Agent Runtime (Module 43), calling `google.auth.default()` once at startup.
  - Before binding `--agent-gateway-egress`, always run `agents-cli scaffold enhance . --agent-gateway` first, set CMEK `--key` at initial creation time (it cannot be bolted on in place later), and pass `--no-wait` when kicking off asynchronous rollouts in CI.
- **Pacing Tip:** Point out Module 39's 8-line `verify_identity_posture()` Python check—teams can drop it straight into pre-commit hooks on Monday morning.

#### Q27. My `FastMCP` server works locally—why did Cloud Run fail startup probes or return `HTTP 421 Misdirected Request` and `403` on `/mcp`?
- **ID:** `faq-p7-cloud-run-fastmcp-421-and-oidc` · **Category:** Remote MCP · **Modules:** `40, 42, 44`
- **20-Second Answer:** Bind `0.0.0.0:$PORT`, normalize `MCP_HOST` to a bare hostname in `TransportSecuritySettings(allowed_hosts=[mcp_host], allowed_origins=[f"https://{mcp_host}"])` to prevent `HTTP 421`, and mint OIDC tokens against the base URL while calling `/mcp`.
- **Spoken Breakdown:**
  - First, Cloud Run startup checks fail if Uvicorn binds `127.0.0.1`—always bind `--host 0.0.0.0 --port ${PORT:-8080}`, set `stateless_http=True`, and move module-level Python lists (`CART = []`) into async Redis or Firestore so concurrent tenants never collide across replicas.
  - Second, `FastMCP` DNS-rebinding protection rejects non-localhost `Host` headers with `HTTP 421 Misdirected Request`—normalize `mcp_host` to a bare hostname (stripping `https://`), pass `TransportSecuritySettings(enable_dns_rebinding_protection=True, allowed_hosts=[mcp_host], allowed_origins=[f"https://{mcp_host}"])` in production Cloud Run, and include `"localhost:*"` / `"127.0.0.1:*"` only in local dev.
  - Third, with `--no-allow-unauthenticated` and `roles/run.invoker`, mint your OIDC ID token audience against the **base** `https://...run.app` service URL inside a dynamic `header_provider` callback on `McpToolset` (so hourly tokens renew automatically), while pointing `StreamableHTTPConnectionParams` at `f"{BASE_URL}/mcp"`.
- **Pacing Tip:** Write `HTTP 421 = bare mcp_host in allowed_hosts + https:// in allowed_origins` on the board before Lab 42—it is the single highest-value Cloud Run MCP tip in the course.

#### Q28. How do `--registration-type adk` and `a2a` differ in `agents-cli publish gemini`, and how does workforce OAuth (`--authorization-id`) work?
- **ID:** `faq-p7-gemini-enterprise-adk-vs-a2a-oauth` · **Category:** Gemini Enterprise · **Modules:** `42, 43, 44`
- **20-Second Answer:** Mode `adk` auto-wires Agent Runtime deployments via `deployment_metadata.json`, Mode `a2a` registers any polyglot Cloud Run/GKE A2A card, and `--authorization-id` enforces per-user OAuth consent.
- **Spoken Breakdown:**
  - Use `--registration-type adk` when publishing an ADK agent hosted on Agent Runtime (Module 43, auto-detected from `deployment_metadata.json`), and `--registration-type a2a` when publishing polyglot (`adk_go`, Java, Python) A2A services running on Cloud Run or GKE.
  - Attaching `--authorization-id` delegates user-level OAuth in Gemini Enterprise so when Alice asks about a budget sheet, your agent acts with Alice's own OAuth token rather than an over-privileged service-wide admin token.
  - Remember two platform guardrails in Module 44: Gemini Enterprise workplace chat targets turn-based HTTP/A2A agents (not raw `/run_live` WebSocket audio streams), and `gcloud agent-registry services` commands require concrete regions like `us-central1` rather than multi-regions like `us`.
- **Pacing Tip:** Module 44 is a brisk 25-minute governance wrap-up for Part 7—walk through `publish gemini --interactive` and `gcloud agent-registry services describe` live.

---

### Part 8: Capstone & Best Practices (`Modules 45–50`)

#### Q29. Why must idempotency keys never come from an LLM argument, and why does plugin order in `App(plugins=[...])` matter for `ReflectAndRetryToolPlugin` and PII?
- **ID:** `faq-p8-idempotency-and-plugin-ordering` · **Category:** Resiliency & Plugins · **Modules:** `45, 46`
- **20-Second Answer:** LLMs invent new keys on retries (causing double payouts), so derive deterministic Python keys in Redis `NX`; on `App`, scrub PII *before* logging plugins and keep `max_retries >= 1`.
- **Spoken Breakdown:**
  - In Module 45, if a network hiccup triggers a retry and the LLM generates a fresh random idempotency UUID, your payment API charges or pays the customer twice—derive deterministic keys in Python (`f"payout:{claim_id.strip().upper()}"`) and lock atomically in shared Redis (`SET ... NX EX`), while placing `RetryConfig` on flaky `@node` functions rather than `Workflow`.
  - In Module 46, `App(plugins=[...])` executes plugins in exact list order and requires unique `name` identifiers on every `BasePlugin` instance.
  - Always register PII-redaction plugins *before* `LoggingPlugin` or telemetry exporters so raw secrets never leak into logs, and configure `ReflectAndRetryToolPlugin` with `max_retries >= 1` (recovering inside `on_tool_error_callback` / `after_tool_callback` via `extract_error_from_result`, never `max_retries=0`) so malformed dates or SKUs self-heal cleanly.
- **Pacing Tip:** Ask the class what happens if `LoggingPlugin` sits at index `0` and `PiiRedactionPlugin` sits at index `1`—every engineer immediately spots the compliance leak!

#### Q30. How does ADK 2.0's `SkillToolset` (`SKILL.md`) in Module 47 differ from the `.gemini/skills/` coding skills we installed in Module 35?
- **ID:** `faq-p8-runtime-skilltoolset-vs-ide-skills` · **Category:** Agent Skills · **Modules:** `35, 45, 47`
- **20-Second Answer:** Module 35 skills coach your developer IDE while writing code; Module 47 `SkillToolset` ships inside your live ADK agent to load SOP playbooks on demand via 3-Level Progressive Disclosure.
- **Spoken Breakdown:**
  - `agents-cli setup` (Module 35) installs developer-time guides for *your coding assistant*, whereas `google.adk.skills` + `from google.adk.tools.skill_toolset import SkillToolset` (Module 47) runs *inside your deployed `gemini-3.8-flash` agent* so it doesn't pay thousands of idle prompt tokens on every 'Hello!'.
  - 3-Level Progressive Disclosure keeps context razor-thin: Level 1 exposes ~40-token YAML `Frontmatter` (`lowercase-kebab-case` `name` matching the directory name—no underscores!), Level 2 loads `SKILL.md` steps via `load_skill` (unlocking `adk_additional_tools`), and Level 3 reads heavy `references/` or `assets/` only when `load_skill_resource` runs.
  - Leave `code_executor=None` on `SkillToolset` to hide `run_skill_script` whenever deterministic scripts aren't needed, and attach `GCPSkillRegistry` (`search_skills`) when scaling across hundreds of enterprise playbooks.
- **Pacing Tip:** Compare token counts on the board: 12 full SOPs pasted into `instruction` (~18,000 tokens every turn) vs 12 Level-1 YAML skill cards (~480 tokens until triggered).

#### Q31. Doesn't Spec-Driven Development (`SPEC.md` -> Human Approval -> `plan.md` -> `todo.md`) slow agile teams down like 1990s waterfall?
- **ID:** `faq-p8-sdd-not-waterfall` · **Category:** Spec-Driven Development · **Modules:** `47, 48, 49, 50`
- **20-Second Answer:** Waterfall spent six months writing 200-page binders; SDD spends 15 minutes writing an 18-line `SPEC.md` to save 15 hours of untangling AI 'vibe coding' guesses.
- **Spoken Breakdown:**
  - When you give an AI coding agent a vague two-line prompt for a multi-agent system, it silently invents twenty architectural guesses—wrong state scopes, circular agent dependencies, and missing safety bounds—that take two days to rip out.
  - Right-size SDD ruthlessly: skip it completely for typos and 5-minute bug fixes; for any feature or agent taking over 30 minutes, draft a 10-to-25-line `SPEC.md` stating Assumptions, `Always / Ask first / Never` boundaries, and measurable numbers—then **STOP at the human approval gate**.
  - For multi-agent capstones like Module 49 and Module 50 (`Aegis`), start with a 5-line Step 0 Capability Map enforcing one-way arrows (specialists depend on nothing; orchestrator comes last), slice `tasks/todo.md` into `<= 5`-file checkable bricks, and turn `Success Criteria` straight into `adk eval` checks.
- **Pacing Tip:** Point at Slide `m48-07` (`SPEC.md` in 18 plain lines): once skeptical senior engineers see the entire spec fits on half a screen, resistance evaporates.

#### Q32. How do we run the distributed Capstones (Module 49 Shopping & Module 50 Aegis) smoothly in class without cloud-billing blockers or port tangles?
- **ID:** `faq-p8-capstone-local-zero-billing` · **Category:** Capstones · **Modules:** `46, 48, 49, 50`
- **20-Second Answer:** Both Capstones run 100% locally on a single `GOOGLE_API_KEY` using clean local-first seams—start remote `to_a2a` peers first, verify their agent cards, and launch `adk web` from the parent folder.
- **Spoken Breakdown:**
  - Every cloud dependency in Modules 49 and 50 (BigQuery audit logs, RAG playbooks, Model Armor PII scrubbing, GCS briefs, OTel spans) is engineered with a 1:1 local seam (`sys.executable` stdio MCP, agent-level `before_model_callback` / `after_model_callback` multi-part `.content` redaction and timing in Lab 50—with fleet-wide `BasePlugin` and `require_confirmation` taught alongside it as the production governance layer—plus `InMemory` / local stores) so zero students get blocked on GCP billing.
  - Follow a strict 3-tab launch order: start Specialist A (`:8001`) and Specialist B (`:8002` or `:8003`), verify `curl http://localhost:8001/.well-known/agent-card.json` returns `200 OK`, and only then launch `uv run adk web` from the parent workspace directory.
  - If an orchestrator hangs or misses a peer tool, verify both `RemoteA2aAgent` instances are wrapped inside `AgentTool(agent=...)` (not `sub_agents`) with `timeout=30.0` and `use_legacy=False`, and check `tool_context.state` (never `.session.state` inside a `ToolContext` helper).
- **Pacing Tip:** Reserve the final 15 minutes of Module 50 for table demos: watching `aegis_orchestrator` hunt MCP logs on `:8001`, mask `192.168.1.***` via `after_model_callback`, and fetch remediation playbooks and briefs on `:8003` is an unforgettable finale.
