# Spec: Parte Dedicata "Enterprise AgentOps with Google Agents CLI (`v1.10`)" & Refactoring Moduli Deprecati

> [!IMPORTANT]
> **Allineamento Doc Ufficiali (`google-agents-cli ~= 1.10.0`):** Specifica basata sulla documentazione canonica https://google.github.io/agents-cli/ (`lifecycle`, `cli`, `evaluation`, `eval-dataset-migration`, `extensions`, `observability`, `cost`, `debugging`, `cicd`, `security`) e sulle linee guida repository in [GEMINI.md](file:///Users/maurizio.ipsale/Code/adk-docs/GEMINI.md) (`gemini-3.8-flash`, Python 3.10+, ADK 2.0 `>= 2.1.0`, validazione empirica `adk-student-evaluator`, e contenuti didattici 100% in inglese).

---

## 0. Capability Map & Ordine di Esecuzione (Phase 0 Decomposition)

Poiché l'iniziativa tocca 4 capacità testabili in modo indipendente, il lavoro è scomposto nella seguente **Capability Map** aciclica:

| Module ID (Kebab-Case) | Responsabilità | File / Moduli Coinvolti | Dipende da |
| :--- | :--- | :--- | :--- |
| `core-curriculum-cleanup` | Rimozione pattern deprecati e riallineamento confini didattici nelle Parti 1–4 e 8 | `module05`, `module21`, `module24`, `module26`, `module38`, `module39_5` | — |
| `agents-cli-part6-modules` | Creazione della nuova **Part 6: Enterprise AgentOps with `agents-cli`** (4 moduli completi con `README.md`, `lab.md` skeleton `TODO`, `lab-solution.md` e test empirico) | `module30_1` .. `module30_4` | `core-curriculum-cleanup` |
| `cloud-runtimes-part7-dedup` | Snellimento dell'attuale Parte Deployment (promossa a **Part 7**, `Moduli 31–36`) eliminando duplicazioni di scaffolding e il deploy legacy pickle in Mod 35 | `module31` .. `module36` | `agents-cli-part6-modules` |
| `portal-and-slides-sync` | Aggiornamento navigazione Docusaurus, tracker progressi, timetable aula e compilazione/aggiornamento deck slide Dual-Engine v3 (*Metodo Piero Angela* + tavole *Ligne Claire*) | `doc/sidebars.js`, `ProgressContext.js`, `timetable-*.md`, `slides/specs/*`, `slides/assets/*` | `agents-cli-part6-modules`, `cloud-runtimes-part7-dedup` |

**Build Order:** `core-curriculum-cleanup` → `agents-cli-part6-modules` → `cloud-runtimes-part7-dedup` → `portal-and-slides-sync`

---

## 1. Objective (Obiettivo Architetturale e Didattico)

Separare in modo netto nel corso **due competenze distinte** oggi parzialmente sovrapposte:
1. **Costruire il cervello e i grafi dell'agente (`google-adk` puro — Parti 1–5):** dove lo studente impara `Agent`, `Tools`, `ToolContext`, `Workflow`, `@node`, `Callbacks`, `BasePlugin`, `MCP` e `Streaming` con carico cognitivo minimo (`uv run adk web` / `adk run`), senza annegare in 60 file di Terraform, FastAPI e Docker fin dal Giorno 1.
2. **Ingegnerizzare, valutare, governare e portare in produzione l'agente (`google-agents-cli v1.10` — Nuova Parte 6 dedicata + Parte 7 Cloud Runtimes):** dove lo studente padroneggia l'intero ciclo a 8 fasi di `agents-cli`, le 7 skill per coding agent, il nuovo motore `EvaluationDataset` + sintesi utenti + ottimizzazione prompt **GEPA**, le **Estensioni aziendali (`agents-cli-extension.yaml`)**, il controllo costi e il rilascio multi-runtime con `Agent Identity`.

```mermaid
flowchart LR
    subgraph P1_5["Parti 1–5: Core ADK 2.0 SDK"]
        A["uv + google-adk<br/>adk web / adk run<br/>Zero infra noise"]
    end
    subgraph P6["🆕 Parte 6: AgentOps & agents-cli v1.10 (Mod 30.1–30.4)"]
        B["30.1 Spec, Skills,<br/>Recipes & Scaffold"] --> C["30.2 GenAI Eval,<br/>Synthesize & GEPA"]
        C --> D["30.3 Extensions YAML,<br/>Polyglot & CI/CD"]
        D --> E["30.4 Cloud Trace,<br/>BQ Analytics & Cost"]
    end
    subgraph P7["Parte 7: Cloud Runtimes & Enterprise (Mod 31–36)"]
        F["31 Matrix & Agent Identity<br/>32 Cloud Run • 33 GKE<br/>34 Remote MCP • 35 Agent Runtime<br/>36 Gemini Enterprise & Registry"]
    end
    subgraph P8["Parte 8: Capstones & Extensibility (Mod 37–40)"]
        G["37 Shopping • 38 Resiliency<br/>39 Plugins • 39.5 Runtime Skills<br/>40 Aegis SecOps"]
    end
    P1_5 --> P6 --> P7 --> P8
```

### Architettura dei 4 Nuovi Moduli della Parte 6 (`Enterprise AgentOps with Google Agents CLI`)

| Slug Modulo | Titolo (EN) | Durata | Contenuti Chiave (`agents-cli v1.10`) & Challenge Lab |
| :--- | :--- | :---: | :--- |
| `module30_1-agents-cli-spec-and-scaffolding` | **Module 30.1: Spec-Driven AgentOps, Coding Skills & Scaffolding** | 50 min | `uv tool install google-agents-cli` e `agents-cli setup` (`--dry-run`, `--workspace`, symlink delle 7 skill `google-agents-cli-*` in Antigravity/Claude/Gemini CLI); Phase 0 `.agents-cli-spec.md` e Phase 1 *Clone-and-Study Recipes* (ritiro dei vecchi flag `--datastore` e `agentic_rag`); `agents-cli create` (`--prototype`), le 4 regole auree (`<= 26` char, mai `mkdir` prima, `App(name="app")`, `root_agent_name`), superficie A2A integrata (`/a2a/app/.well-known/agent-card.json`), `run -v --start-server --session-id`, `playground`, `lint`, `scaffold enhance` e `scaffold upgrade --dry-run`. |
| `module30_2-agents-cli-eval-and-gepa` | **Module 30.2: The Quality Flywheel — GenAI Eval, User Simulation & GEPA** | 60 min | Migrazione da `*.evalset.json` al nuovo **`EvaluationDataset`** (`tests/eval/datasets/*-dataset.json`: Shape A `prompt` + `reference` + `rubric_groups` e Shape B `N+1` `agent_data.turns`); metriche built-in (`multi_turn_task_success`, `multi_turn_trajectory_quality`, `multi_turn_tool_use_quality`, `final_response_quality`, `hallucination`, `safety`) e custom `LLMMetric`/`CodeExecutionMetric`; regola critica exit code `0` di `eval run`; loop di debug in 5 passi (`run -v` → caso eval → `eval run` / `--mode adk_live` → `eval dataset synthesize` → `eval analyze` → **`eval optimize` GEPA** → `eval compare` con holdout set). |
| `module30_3-agents-cli-extensions-and-cicd` | **Module 30.3: CLI Extensions, Polyglot Templates & GitOps CI/CD** | 55 min | Schema `agents-cli-extension/v1alpha1` (`agents-cli-extension.yaml` auto-loaded alla root): intercettazione `commands.override` (`deploy`, `eval.generate`) con `AGENTS_CLI_DISABLE_OVERRIDES=1`, `commands.add` per compliance gate, comandi protetti non sovrascrivibili (`info`, `login`, `setup`, `update`, `install`, `extension`), `agents-cli extension add <org>/<repo>` pinnato a SHA e skill di team in `.agents/skills/`; template `--agent adk_go`, estensioni first-party (`LangChain`, `Claude Agent SDK`) e base `empty_py` + `uv.lock`; pipeline GitOps con `agents-cli infra single-project` vs `agents-cli infra cicd` (GitHub Actions + WIF `wif.tf` vs Cloud Build + Locust `tests/load_test/`). |
| `module30_4-agents-cli-observability-and-cost` | **Module 30.4: Cloud Telemetry, BigQuery Analytics & Cost Control** | 45 min | Cloud Trace zero-boilerplate (`get_fast_api_app(otel_to_cloud=True)` e `playground --otel-to-cloud`), gerarchia span (`invoke_workflow → invoke_agent → call_llm → generate_content / execute_tool`); logging a 2 tier indipendenti (`OTEL_INSTRUMENTATION_GENAI_CAPTURE_MESSAGE_CONTENT=NO_CONTENT` negli span vs upload JSONL completo su GCS/BigQuery) e plugin `--bq-analytics` (vista SQL `v_llm_response`); governo dei **4 driver di costo** (`ContextCacheConfig(min_tokens=4096)`, `EventsCompactionConfig`, `max_output_tokens` con margine per i thinking token, model tiering guidato da `eval compare`, e `--min-instances 0` vs `service.tf`). |

### Matrice di Deprecazione & Refactoring Chirurgico sui Moduli Esistenti

| Modulo Esistente | Intervento Specifico | Motivazione Tecnica (`agents-cli v1.10`) |
| :--- | :--- | :--- |
| **[Modulo 05](file:///Users/maurizio.ipsale/Code/adk-docs/training/module05-running-agents/README.md)** | Correggere il box preview (righe 57–78) con sintassi programmatica valida (`agents-cli create demo-agent --agent adk --prototype`) e puntare alla nuova Parte 6. | `scaffold enhance .` senza flag fallisce con `UsageError` in strict programmatic mode. |
| **[Modulo 21](file:///Users/maurizio.ipsale/Code/adk-docs/training/module21-distributed-graphs/README.md)** | Mantenere `RemoteA2aAgent` + `AgentTool` al 100%; incorniciare `to_a2a()` esplicitamente come meccanismo didattico locale "sotto il cofano", rinviando al cablaggio automatico `/a2a/app` di `agents-cli` per la produzione. | I doc ufficiali `agents-cli` vietano di scrivere server A2A custom a mano nei progetti di produzione. |
| **[Modulo 24](file:///Users/maurizio.ipsale/Code/adk-docs/training/module24-evaluation/README.md)** | Focalizzare il Modulo 24 su **Fondamenti di Valutazione ADK, Piramide dei Test & Dev UI Visual Eval**; **rimuovere** la sezione righe 131–201 che espone uno schema JSON legacy (`intermediate_tool_calls` + exit code errato) ormai sostituito dal Modulo `30.2`. | Elimina informazioni obsolete su `agents-cli eval` e separa l'ispezione locale in `adk web` dal motore enterprise `EvaluationDataset` + GEPA (`30.2`). |
| **[Modulo 26](file:///Users/maurizio.ipsale/Code/adk-docs/training/module26-observability/README.md)** | Focalizzare il Modulo 26 su **In-Process Telemetry Plugins (`BasePlugin`, `on_tool_error_callback`) & Anatomia OpenTelemetry**; snellire il cablaggio manuale `get_gcp_exporters()` rinviando allo stack gestito di `30.4`. | Evita che gli studenti copino boilerplate OTel manuale dentro progetti già strumentati da `fast_api_app.py`. |
| **[Modulo 31](file:///Users/maurizio.ipsale/Code/adk-docs/training/module31-production-deployment-strategies/README.md)** | Rimuovere la spiegazione base di `scaffold create` (ora in `30.1`) e trasformarlo in **Cloud Runtime Decision Matrix & Workload Identity (`Agent Identity` default vs `app_sa`)**. | Elimina il 100% delle ripetizioni con `30.1` e introduce il nuovo flag `v1.10` `--cloud-run-identity-default agent_identity`. |
| **[Modulo 35](file:///Users/maurizio.ipsale/Code/adk-docs/training/module35-deployment-agent-runtime/README.md)** | **Deprecare e rimuovere il "Path 2" (`vertexai.agent_engines.create` SDK pickle)** sia in `README.md` che in `lab.md`/`lab-solution.md`, concentrando l'intero modulo su container-based `agents-cli deploy`, `VertexAiSessionService`, `Agent Identity`, `Agent Gateway` (`--agent-gateway`) e CMEK (`--key`). | `agents-cli` usa esclusivamente container deploy unificato (`Dockerfile`); il deploy pickle SDK crea confusione e debito tecnico. |
| **[Modulo 38](file:///Users/maurizio.ipsale/Code/adk-docs/training/module38-best-practices/README.md) & [39.5](file:///Users/maurizio.ipsale/Code/adk-docs/training/module39_5-agent-skills/README.md)** | In Mod 38 collegare caching/costi a `30.4`; in Mod 39.5 aggiungere un riquadro comparativo netto tra **Runtime Agent Skills (`SkillToolset` per l'agente ADK)** e **Coding-Agent Dev Skills (`agents-cli setup` per l'IDE dello sviluppatore)**. | Risolve una potenziale ambiguità terminologica molto frequente in aula ("Skills" di sviluppo vs "Skills" a runtime). |

---

## 2. Tech Stack

- **Runtime & Package Manager:** Python `3.10+`, `uv`, `google-adk >= 2.1.0`
- **AgentOps Toolchain:** `google-agents-cli ~= 1.10.0` (`agents-cli`), GenAI Eval SDK (`EvaluationDataset`), OpenTelemetry, Terraform
- **Modello Agente Standard del Corso:** **`gemini-3.8-flash`** (con validazione che accetta `gemini-3.8-flash`, `gemini-3.7-flash`, `gemini-3.6-flash`; vietato ogni riferimento a `gemini-3.5-flash` o precedenti)
- **Portale & Slide Engine:** Docusaurus 3 (`doc/`), Python OpenXML Slide Compiler (`scripts/build_slides.py` + `scripts/validate_slides.py`, `python-pptx`, `Pillow`)

---

## 3. Commands (Comandi Eseguibili di Verifica)

```bash
# 1. Verifica versione e comandi reali di agents-cli installato localmente
agents-cli --version
agents-cli create --help
agents-cli eval --help
agents-cli extension --help

# 2. Validazione empirica obbligatoria (Zero-Trust) su ogni modulo creato o modificato
.venv/bin/python -m google.adk.cli run .agent/skills/adk-student-evaluator \
  --input_path training/module30_1-agents-cli-spec-and-scaffolding/lab.md

# 3. Compilazione e validazione Dual-Engine di tutti i 49 deck slide (45 + 4 nuovi)
ADK_INSTRUCTOR_PIN="adk-trainer-2026" .venv/bin/python scripts/build_slides.py --all
ADK_INSTRUCTOR_PIN="adk-trainer-2026" .venv/bin/python scripts/validate_slides.py

# 4. Build statica di produzione del portale Docusaurus (zero broken links)
npm --prefix doc run build
```

---

## 4. Project Structure

Tutti gli slug esistenti (`module01`..`module40`) restano **invariati** per preservare URL, bookmark e `localStorage` degli studenti; i 4 nuovi moduli si innestano con prefisso `module30_1`..`module30_4`:

```text
training/
├── module05-running-agents/                        # Fix preview CLI flags
├── module21-distributed-graphs/                    # Clarify to_a2a() vs built-in A2A
├── module24-evaluation/                            # Focus on ADK Core & Dev UI Eval
├── module26-observability/                         # Focus on BasePlugin & OTel spans
├── module30_1-agents-cli-spec-and-scaffolding/     # 🆕 NEW: README.md, lab.md, lab-solution.md, img/
├── module30_2-agents-cli-eval-and-gepa/            # 🆕 NEW: README.md, lab.md, lab-solution.md, img/
├── module30_3-agents-cli-extensions-and-cicd/      # 🆕 NEW: README.md, lab.md, lab-solution.md, img/
├── module30_4-agents-cli-observability-and-cost/   # 🆕 NEW: README.md, lab.md, lab-solution.md, img/
├── module31-production-deployment-strategies/      # Refocused on Runtime Matrix & Agent Identity
├── module35-deployment-agent-runtime/              # Legacy Path 2 pickle SDK removed
├── module38-best-practices/                        # Cross-linked to 30.4 Cost Control
├── module39_5-agent-skills/                        # Runtime Skills vs Coding-Agent Skills box
└── timetable-ilt.md / timetable-self-service.md    # Updated to 8 Parts / 49 Modules

doc/
├── sidebars.js                                     # 8 Parts (Part 6 = AgentOps & agents-cli; Part 7 = Cloud; Part 8 = Capstones)
└── src/context/ProgressContext.js                  # 49 CURRICULUM_MODULES entries

slides/
├── specs/module30_1-*.json .. module30_4-*.json    # 🆕 4 new 12-slide Piero Angela specs (+ updated 24, 26, 31, 35)
└── assets/module30_1-*/ .. module30_4-*/           # 🆕 20 wordless 16:9 Ligne Claire quantized PNGs
```

---

## 5. Code Style & Standard Didattici

Tutti i `lab.md` devono essere **sfide attive con scheletri `TODO`** (mai soluzioni complete in `lab.md`, più la sezione finale `Hidden Solution` con hint Base64 e link a opacità `0.01`), mentre `lab-solution.md` contiene il codice/configurazione completo e testato. Esempio dello stile canonico `agents-cli v1.10` + ADK 2.0:

```python
# support-ops-agent/app/agent.py
from google.adk.agents import Agent
from google.adk.agents.context_cache_config import ContextCacheConfig
from google.adk.apps.app import App, EventsCompactionConfig

root_agent = Agent(
    name="support_ops_agent",  # Must match root_agent_name in agents-cli-manifest.yaml
    model="gemini-3.8-flash",
    instruction="Triage incoming tickets strictly from verified tool outputs.",
    tools=[lookup_ticket, check_sla_budget],
)

# CRITICAL: name="app" MUST match agent_directory: "app"
app = App(
    name="app",
    root_agent=root_agent,
    context_cache_config=ContextCacheConfig(min_tokens=4096, ttl_seconds=1800),
    events_compaction_config=EventsCompactionConfig(
        token_threshold=32000,
        event_retention_size=5,
    ),
)
```

```yaml
# support-ops-agent/agents-cli-extension.yaml (Module 30.3)
schema: agents-cli-extension/v1alpha1
name: enterprise-release-gate
description: Verify evaluation scorecard exists before permitting cloud deploy.
requires:
  agents_cli: ">=1.10,<2"
  on_incompatible: warn
commands:
  override:
    deploy:
      run: ["uv", "run", "python", "scripts/verify_eval_gate.py"]
      description: Enforces minimum quality rubric score before calling built-in deploy.
```

---

## 6. Testing & Verification Strategy

1. **Simulazione Empirica Lab (`ZERO TRUST` — `GEMINI.md`):** creazione di directory temporanee `simulation_module30_1..4` (e per i moduli rifattorizzati `24`, `26`, `31`, `35`), esecuzione reale di `agents-cli create --prototype`, validazione `EvaluationDataset` JSON, test di un override reale `agents-cli-extension.yaml` (`AGENTS_CLI_DISABLE_OVERRIDES=1`), e verifica con `adk-student-evaluator`.
2. **Validazione Slide Dual-Engine (`validate_slides.py`):** verifica automatica di tutti i `49` deck (`588` slide Web, `637` slide OpenXML `.pptx`, `245` tavole `.webp`, `ast.parse()` su tutti gli snippet Python, zero collisioni callout 2D, zero spoiler `# TODO` dai `lab.md`).
3. **Audit Multi-Agente & Browser Live (Regole Globali):**
   - **Adversarial Debate v2.0** a 3 Round (`@ux-critic`, `@qa-hunter`, `@perf-spec`, `@sec-auditor` → Cross-Fire → Conflict Ledger `0 OPEN`).
   - **Live Browser User Journey** (`User Journey Tester`) su Docusaurus compilato (`npm --prefix doc run build`) verificando navigazione a 8 Parti, `<KnowledgeCheck />`, tracker progressi `49/49` e Presenter Console.

---

## 7. Boundaries (Confini Operativi)

- **Always do (Sempre):**
  - Lavorare su un branch dedicato `feat/agents-cli-part` creato da `solution` (dopo il merge di Wave 3).
  - Scrivere il 100% di documentazione, codice, quiz, slide e speaker notes in **inglese** (`Strict English Language Mandate`).
  - Usare `gemini-3.8-flash` e gli accessor ADK 2.0 (`event.content`, `event.is_final_response()`).
  - Testare ogni flag CLI contro il binario locale `agents-cli` (`v1.10.0`) prima di documentarlo.
- **Ask first (Chiedi prima):**
  - Rinominare cartelle di moduli già esistenti (`module01`..`module40`) che cambierebbero gli URL pubblici di Docusaurus.
  - Eseguire comandi che creano risorse fatturabili su progetti Google Cloud reali (`agents-cli deploy` / `terraform apply` live).
- **Never do (Mai):**
  - Fare push diretto su `main`.
  - Inserire soluzioni complete dei lab dentro `lab.md` o spoilerarle 1-a-1 nelle slide `code_spotlight`.
  - Usare flag rimossi in `agents-cli v1.10` (`--datastore`, template `agentic_rag`, `agents-cli data-ingestion`) o il vecchio schema `tests/eval/evalsets/*.evalset.json` per i progetti `agents-cli`.

---

## 8. Success Criteria (Criteri Oggettivi di Completamento)

- [ ] **4 nuovi moduli completi (`30.1–30.4`)** presenti in `training/` ciascuno con `README.md` (con diagrammi/illustrazioni e `<KnowledgeCheck />`), `lab.md` (con scheletri `TODO` e `Hidden Solution` Base64 + opacity `0.01`) e `lab-solution.md` funzionante.
- [ ] **Zero debito legacy nei moduli esistenti:** `module24` privo dello schema JSON obsoleto per `agents-cli`, `module35` privo del Path 2 `vertexai.agent_engines.create` pickle, `module05` con flag CLI validi, `module21`/`26`/`31`/`38`/`39.5` allineati senza duplicazioni.
- [ ] **Portale sincronizzato a 8 Parti / 49 Moduli:** `doc/sidebars.js`, `ProgressContext.js` (`CURRICULUM_MODULES.length === 49`), `timetable-ilt.md` e `timetable-self-service.md` compilano con `npm --prefix doc run build` con **0 errori e 0 broken links**.
- [ ] **Copertura Slide Aula 100% (`49 / 49` deck):** i 4 nuovi moduli hanno il proprio deck v3 a 12 slide + 5 tavole *Ligne Claire* e i deck di `module24`, `module26`, `module31` e `module35` sono rigenerati in parità col nuovo contenuto; `validate_slides.py` restituisce **0 errori**.
- [ ] **Empirica + Debate + User Journey superati:** simulazioni lab verificate su disco, Conflict Ledger a `0 OPEN` e User Journey browser approvata prima del merge su `solution`.

---

## 9. Decisioni Architetturali Bloccate (Approvate dall'Utente)

1. **Numerazione dei 4 nuovi moduli (`30.1–30.4` — APPROVATA):** confermati gli slug `module30_1-agents-cli-spec-and-scaffolding`, `module30_2-agents-cli-eval-and-gepa`, `module30_3-agents-cli-extensions-and-cicd` e `module30_4-agents-cli-observability-and-cost`, preservando intatti tutti gli URL, i riferimenti incrociati e i deck dei Moduli `31–40`.
2. **Filone narrativo unificato (`support-ops-agent` dal Modulo `30.1` al Modulo `36` — APPROVATO):** lo studente costruisce lo stesso agente enterprise **`support-ops-agent`** in `30.1`, lo valuta e ottimizza col GEPA in `30.2`, lo blinda con `agents-cli-extension.yaml` e CI/CD in `30.3`, ne governa telemetria e costi in `30.4` e lo distribuisce sui runtime cloud nella Parte 7 (`31–36`).
3. **Laboratorio Modulo `30.2` Dual-Track (`GCP + Fallback Offline` — APPROVATO):** percorso primario completo su progetto Google Cloud (`eval grade`, `eval dataset synthesize`, `eval analyze`, `eval optimize` GEPA) affiancato da un percorso offline 100% eseguibile senza billing GCP (`eval generate` locale + validazione strutturale `EvaluationDataset` Shape A/B e gate script).
