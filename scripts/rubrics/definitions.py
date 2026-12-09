"""
Module Rubrics Definitions for Google ADK Training (From Zero to Hero)
"""

from typing import Dict, Optional
from scripts.rubrics import ModuleRubric

RUBRICS: Dict[str, ModuleRubric] = {
    "01": ModuleRubric(
        module_id="01",
        title="Introduction to AI Agents & ADK Architecture",
        theory_ref="Module 01 Theory -> 'AI Agents vs Workflows'",
        has_code=False,
    ),
    "02": ModuleRubric(
        module_id="02",
        title="Setting Up Your Development Environment",
        theory_ref="Module 02 Theory -> 'Modern uv Development'",
        has_code=False,
    ),
    "03": ModuleRubric(
        module_id="03",
        title="Your First Agent: Echo and Simple Instructions",
        required_imports=["google.adk", "Agent"],
        required_symbols=["agent"],
        expected_models=["gemini-3.8-flash", "gemini-3.7-flash", "gemini-3.6-flash"],
        theory_ref="Module 03 Theory -> 'Creating Your First Agent'",
        hints={"missing_agent": "Ensure you define an Agent object with `name` and `instruction`.", "wrong_model": "Use the standard course model 'gemini-3.8-flash'."},
    ),
    "04": ModuleRubric(
        module_id="04",
        title="Agent Configuration & Personas Deep Dive",
        required_imports=["google.adk", "Agent"],
        required_symbols=["agent"],
        expected_models=["gemini-3.8-flash", "gemini-3.7-flash", "gemini-3.6-flash"],
        theory_ref="Module 04 Theory -> 'Designing Robust System Instructions'",
    ),
    "05": ModuleRubric(
        module_id="05",
        title="Multi-Model Agents with LiteLLM Integration",
        required_imports=["google.adk", "Agent"],
        expected_models=["gemini-3.8-flash", "gemini-3.7-flash", "gemini-3.6-flash"],
        theory_ref="Module 05 Theory -> 'Multi-Model Fallbacks with LiteLLM'",
    ),
    "06": ModuleRubric(
        module_id="06",
        title="Running Agents: CLI & Interactive Playground",
        theory_ref="Module 06 Theory -> 'Interactive adk run and adk web'",
        has_code=False,
    ),
    "07": ModuleRubric(
        module_id="07",
        title="Programmatic Execution: App, Runners, and Events",
        required_imports=["google.adk", "App", "InMemoryRunner"],
        required_symbols=["app", "runner"],
        expected_models=["gemini-3.8-flash", "gemini-3.7-flash", "gemini-3.6-flash"],
        theory_ref="Module 07 Theory -> 'ADK 2.0 Execution Lifecycle: App & Runner'",
        hints={"deprecated_candidates": "Do not use `.candidates`. ADK 2.0 uses direct `.content` on responses."},
    ),
    "08": ModuleRubric(
        module_id="08",
        title="Multimodal Understanding: Text, Images, and Documents",
        required_imports=["google.adk", "Agent", "App"],
        expected_models=["gemini-3.8-flash", "gemini-3.7-flash", "gemini-3.6-flash"],
        theory_ref="Module 08 Theory -> 'Multimodal Inputs in ADK 2.0'",
    ),
    "09": ModuleRubric(
        module_id="09",
        title="Introduction to Tools: Deterministic Capability",
        required_imports=["google.adk", "Agent"],
        expected_models=["gemini-3.8-flash", "gemini-3.7-flash", "gemini-3.6-flash"],
        theory_ref="Module 09 Theory -> 'Function Tools and Schema Generation'",
    ),
    "10": ModuleRubric(
        module_id="10",
        title="Custom Python Function Tools",
        required_imports=["google.adk", "Agent"],
        expected_models=["gemini-3.8-flash", "gemini-3.7-flash", "gemini-3.6-flash"],
        theory_ref="Module 10 Theory -> 'Type Annotations and Docstrings in Tools'",
    ),
    "11": ModuleRubric(
        module_id="11",
        title="Advanced Function Tools: Pydantic Validation & Context",
        required_imports=["google.adk", "Agent"],
        expected_models=["gemini-3.8-flash", "gemini-3.7-flash", "gemini-3.6-flash"],
        theory_ref="Module 11 Theory -> 'Structured Outputs & Pydantic Tools'",
    ),
    "12": ModuleRubric(
        module_id="12",
        title="OpenAPI Tools: Connecting REST Endpoints",
        required_imports=["google.adk"],
        expected_models=["gemini-3.8-flash", "gemini-3.7-flash", "gemini-3.6-flash"],
        theory_ref="Module 12 Theory -> 'OpenAPI Tool Specifications'",
    ),
    "13": ModuleRubric(
        module_id="13",
        title="Built-in Grounding Tools: Google Search & Vertex AI",
        required_imports=["google.adk"],
        expected_models=["gemini-3.8-flash", "gemini-3.7-flash", "gemini-3.6-flash"],
        theory_ref="Module 13 Theory -> 'Grounded Agents with Search'",
    ),
    "14": ModuleRubric(
        module_id="14",
        title="Tool Context & Dynamic Invocation Metadata",
        required_imports=["google.adk"],
        expected_models=["gemini-3.8-flash", "gemini-3.7-flash", "gemini-3.6-flash"],
        theory_ref="Module 14 Theory -> 'Accessing Context in Tool Invocations'",
    ),
    "15": ModuleRubric(
        module_id="15",
        title="State Persistence with Google Cloud Firestore",
        required_imports=["google.adk"],
        expected_models=["gemini-3.8-flash", "gemini-3.7-flash", "gemini-3.6-flash"],
        theory_ref="Module 15 Theory -> 'Persistent Session Services'",
    ),
    "16": ModuleRubric(
        module_id="16",
        title="Third-Party Ecosystem Tools (LangChain & Community)",
        required_imports=["google.adk"],
        expected_models=["gemini-3.8-flash", "gemini-3.7-flash", "gemini-3.6-flash"],
        theory_ref="Module 16 Theory -> 'Integrating Ecosystem Tools'",
    ),
    "17": ModuleRubric(
        module_id="17",
        title="Introduction to Multi-Agent Systems (MAS)",
        required_imports=["google.adk", "Agent"],
        expected_models=["gemini-3.8-flash", "gemini-3.7-flash", "gemini-3.6-flash"],
        theory_ref="Module 17 Theory -> 'Your First Multi-Agent Pattern: sub_agents Delegation'",
    ),
    "18": ModuleRubric(
        module_id="18",
        title="Collaborative Teams: Modes & Hand-offs",
        required_imports=["google.adk", "Agent"],
        expected_models=["gemini-3.8-flash", "gemini-3.7-flash", "gemini-3.6-flash"],
        theory_ref="Module 18 Theory -> 'Collaboration Modes (chat, single_turn, task)'",
    ),
    "19": ModuleRubric(
        module_id="19",
        title="Static Workflows: Linear & Parallel Edges",
        required_imports=["google.adk", "Agent", "Workflow"],
        expected_models=["gemini-3.8-flash", "gemini-3.7-flash", "gemini-3.6-flash"],
        theory_ref="Module 19 Theory -> 'Synchronization (Fan-In with JoinNode)'",
    ),
    "20": ModuleRubric(
        module_id="20",
        title="Dynamic Workflows: Programmable Graphs with @node",
        required_imports=["google.adk", "Agent", "Workflow"],
        expected_models=["gemini-3.8-flash", "gemini-3.7-flash", "gemini-3.6-flash"],
        theory_ref="Module 20 Theory -> 'Building Your First @node Orchestrator'",
    ),
    "21": ModuleRubric(
        module_id="21",
        title="Structured Routing: Dictionary Edges & ctx.route",
        required_imports=["google.adk", "Agent", "Workflow"],
        expected_models=["gemini-3.8-flash", "gemini-3.7-flash", "gemini-3.6-flash"],
        theory_ref="Module 21 Theory -> 'Router Edges (Conditional Dictionary Routing)'",
    ),
    "22": ModuleRubric(
        module_id="22",
        title="Cyclic Workflows: Evaluator-Optimizer & Reflection Loops",
        required_imports=["google.adk", "Agent"],
        expected_models=["gemini-3.8-flash", "gemini-3.7-flash", "gemini-3.6-flash"],
        theory_ref="Module 22 Theory -> 'Iterative Reflection & Optimization'",
    ),
    "23": ModuleRubric(
        module_id="23",
        title="Distributed Agent Graphs with Agent-to-Agent (A2A)",
        required_imports=["google.adk"],
        expected_models=["gemini-3.8-flash", "gemini-3.7-flash", "gemini-3.6-flash"],
        theory_ref="Module 23 Theory -> 'A2A Protocol & Distributed Agents'",
    ),
    "24": ModuleRubric(
        module_id="24",
        title="Multi-Agent Systems Knowledge Milestone",
        theory_ref="Module 24 Milestone Review",
        has_code=False,
    ),
    "25": ModuleRubric(
        module_id="25",
        title="State Management, Memory, and Session Context",
        required_imports=["google.adk"],
        expected_models=["gemini-3.8-flash", "gemini-3.7-flash", "gemini-3.6-flash"],
        theory_ref="Module 25 Theory -> 'State Scopes: Session, User, and App'",
    ),
    "26": ModuleRubric(
        module_id="26",
        title="Artifacts Management & Rich Document Outputs",
        required_imports=["google.adk"],
        expected_models=["gemini-3.8-flash", "gemini-3.7-flash", "gemini-3.6-flash"],
        theory_ref="Module 26 Theory -> 'Generating and Managing Artifacts'",
    ),
    "27": ModuleRubric(
        module_id="27",
        title="Evaluation: LLM-as-Judge & Trajectory Scoring",
        required_imports=[],
        expected_models=["gemini-3.8-flash", "gemini-3.7-flash", "gemini-3.6-flash"],
        theory_ref="Module 27 Theory -> 'Automated Evaluation Flywheel'",
    ),
    "28": ModuleRubric(
        module_id="28",
        title="Agent Callbacks & Interceptors",
        required_imports=["google.adk"],
        expected_models=["gemini-3.8-flash", "gemini-3.7-flash", "gemini-3.6-flash"],
        theory_ref="Module 28 Theory -> 'Lifecycle Interceptors & Hook Points'",
    ),
    "29": ModuleRubric(
        module_id="29",
        title="Responsible AI & Safety Guardrail Plugins",
        required_imports=["google.adk"],
        expected_models=["gemini-3.8-flash", "gemini-3.7-flash", "gemini-3.6-flash"],
        theory_ref="Module 29 Theory -> 'Input/Output Content Moderation'",
    ),
    "30": ModuleRubric(
        module_id="30",
        title="Observability: Tracing, Logging, and AgentOps",
        required_imports=["google.adk"],
        expected_models=["gemini-3.8-flash", "gemini-3.7-flash", "gemini-3.6-flash"],
        theory_ref="Module 30 Theory -> 'Distributed Tracing & Telemetry'",
    ),
    "31": ModuleRubric(
        module_id="31",
        title="Introduction to Model Context Protocol (MCP)",
        required_imports=["google.adk"],
        expected_models=["gemini-3.8-flash", "gemini-3.7-flash", "gemini-3.6-flash"],
        theory_ref="Module 31 Theory -> 'MCP Client Integration'",
    ),
    "32": ModuleRubric(
        module_id="32",
        title="Building Custom MCP Tool Servers",
        required_imports=["google.adk"],
        expected_models=["gemini-3.8-flash", "gemini-3.7-flash", "gemini-3.6-flash"],
        theory_ref="Module 32 Theory -> 'Authoring MCP Tools & Resource Endpoints'",
    ),
    "33": ModuleRubric(
        module_id="33",
        title="UI Integration: Webhooks & Client Interfaces",
        theory_ref="Module 33 Theory -> 'Connecting Frontends to Agent Endpoints'",
        has_code=False,
    ),
    "34": ModuleRubric(
        module_id="34",
        title="Custom Real-Time Streaming Clients",
        required_imports=["google.adk"],
        expected_models=["gemini-3.8-flash", "gemini-3.7-flash", "gemini-3.6-flash"],
        theory_ref="Module 34 Theory -> 'SSE & Bidirectional Token Streaming'",
    ),
    "35": ModuleRubric(
        module_id="35",
        title="Spec-Driven AgentOps, Coding Skills & Scaffolding",
        required_imports=["google.adk"],
        expected_models=["gemini-3.8-flash", "gemini-3.7-flash", "gemini-3.6-flash"],
        theory_ref="Module 35 Theory -> 'The 8-Phase Prototype-First Agent Lifecycle'",
    ),
    "36": ModuleRubric(
        module_id="36",
        title="The Quality Flywheel — GenAI Eval, User Simulation & GEPA",
        required_imports=["yaml", "pathlib"],
        expected_models=["gemini-3.8-flash", "gemini-3.7-flash", "gemini-3.6-flash"],
        theory_ref="Module 36 Theory -> 'Architectural Walkthrough: The 4-Stage Quality Flywheel'",
    ),
    "37": ModuleRubric(
        module_id="37",
        title="CLI Extensions, Polyglot Templates & GitOps CI/CD",
        required_imports=["subprocess", "pathlib"],
        expected_models=["gemini-3.8-flash", "gemini-3.7-flash", "gemini-3.6-flash"],
        theory_ref="Module 37 Theory -> 'Deep Dive: The agents-cli-extension/v1alpha1 Extension System'",
    ),
    "38": ModuleRubric(
        module_id="38",
        title="Cloud Telemetry, BigQuery Analytics & Cost Control",
        required_imports=["google.adk"],
        expected_models=["gemini-3.8-flash", "gemini-3.7-flash", "gemini-3.6-flash"],
        theory_ref="Module 38 Theory -> 'The 4 Enterprise Cost Optimization Levers (FinOps for Agents)'",
    ),
    "39": ModuleRubric(
        module_id="39",
        title="Production Deployment Strategies & Workload Identity",
        required_imports=["yaml", "pathlib"],
        expected_models=["gemini-3.8-flash", "gemini-3.7-flash", "gemini-3.6-flash"],
        theory_ref="Module 39 Theory -> 'The Cloud Runtime Decision Matrix'",
    ),
    "40": ModuleRubric(
        module_id="40",
        title="Deploying Agents to Google Cloud Run with agents-cli",
        required_imports=["google.adk"],
        expected_models=["gemini-3.8-flash", "gemini-3.7-flash", "gemini-3.6-flash"],
        theory_ref="Module 40 Theory -> 'Containerizing ADK Services for Cloud Run'",
    ),
    "41": ModuleRubric(
        module_id="41",
        title="Enterprise Deployment on GKE Autopilot with agents-cli",
        required_imports=["google.adk"],
        expected_models=["gemini-3.8-flash", "gemini-3.7-flash", "gemini-3.6-flash"],
        theory_ref="Module 41 Theory -> 'Kubernetes Deployment Topology'",
    ),
    "42": ModuleRubric(
        module_id="42",
        title="Deploying MCP Servers to Cloud Run",
        required_imports=["google.adk"],
        expected_models=["gemini-3.8-flash", "gemini-3.7-flash", "gemini-3.6-flash"],
        theory_ref="Module 42 Theory -> 'Production MCP Architecture'",
    ),
    "43": ModuleRubric(
        module_id="43",
        title="Deploying to Agent Runtime & Agent Gateway",
        required_imports=["yaml", "pathlib"],
        expected_models=["gemini-3.8-flash", "gemini-3.7-flash", "gemini-3.6-flash"],
        theory_ref="Module 43 Theory -> 'Container-Based Agent Runtime Architecture'",
    ),
    "44": ModuleRubric(
        module_id="44",
        title="Gemini Enterprise Agent Gateway & Workflows",
        theory_ref="Module 44 Theory -> 'Enterprise Tool Federation & Discovery'",
        has_code=False,
    ),
    "45": ModuleRubric(
        module_id="45",
        title="Production Best Practices & Reliability Matrix",
        required_imports=["google.adk"],
        expected_models=["gemini-3.8-flash", "gemini-3.7-flash", "gemini-3.6-flash"],
        theory_ref="Module 45 Theory -> 'Enterprise Reliability Defense Matrix'",
    ),
    "46": ModuleRubric(
        module_id="46",
        title="Modular Agent Plugins & Interceptors",
        required_imports=["google.adk"],
        expected_models=["gemini-3.8-flash", "gemini-3.7-flash", "gemini-3.6-flash"],
        theory_ref="Module 46 Theory -> 'Plugin Architecture & LifeCycle Hooks'",
    ),
    "47": ModuleRubric(
        module_id="47",
        title="Autonomous Agent Skills & Dynamic Capabilities",
        required_imports=["google.adk"],
        expected_models=["gemini-3.8-flash", "gemini-3.7-flash", "gemini-3.6-flash"],
        theory_ref="Module 47 Theory -> 'On-Demand SKILL.md Resolution'",
    ),
    "48": ModuleRubric(
        module_id="48",
        title="Spec-Driven Development & Gated Architect Agents",
        required_imports=["google.adk", "SkillToolset"],
        required_symbols=["validate_capability_map", "save_spec_and_request_approval", "compile_plan_and_eval_contract", "root_agent"],
        expected_models=["gemini-3.8-flash", "gemini-3.7-flash", "gemini-3.6-flash"],
        theory_ref="Module 48 Theory -> 'Enforcing SDD Inside an ADK 2.0 Architect Agent'",
    ),
    "49": ModuleRubric(
        module_id="49",
        title="Capstone Project: Autonomous Shopping Agent",
        required_imports=["google.adk"],
        expected_models=["gemini-3.8-flash", "gemini-3.7-flash", "gemini-3.6-flash"],
        theory_ref="Module 49 Theory -> 'End-to-End Multimodal E-Commerce Agent'",
    ),
    "50": ModuleRubric(
        module_id="50",
        title="Final Capstone: Aegis Autonomous Incident Response System",
        required_imports=["google.adk"],
        expected_models=["gemini-3.8-flash", "gemini-3.7-flash", "gemini-3.6-flash"],
        theory_ref="Module 50 Theory -> 'Autonomous SecOps Threat Remediation'",
    ),
}


def get_rubric_for_module(identifier: str) -> Optional[ModuleRubric]:
    """
    Finds rubric by module number or directory name.
    """
    clean_id = identifier.strip().lower()

    # 1. Direct key match (e.g. "03", "48")
    if clean_id in RUBRICS:
        return RUBRICS[clean_id]

    # 2. Number normalization (e.g. "3" -> "03")
    if clean_id.isdigit():
        padded = f"{int(clean_id):02d}"
        if padded in RUBRICS:
            return RUBRICS[padded]

    # 3. Exact directory prefix match
    for key, rubric in RUBRICS.items():
        token = f"module{key}"
        if clean_id == token or clean_id.startswith(f"{token}-"):
            return rubric
        if clean_id == rubric.title.lower():
            return rubric

    return None
