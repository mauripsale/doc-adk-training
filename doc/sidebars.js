/** @type {import('@docusaurus/plugin-content-docs').SidebarsConfig} */

function moduleCategory(dir, label) {
  return {
    type: 'category',
    label,
    collapsed: true,
    items: [
      {
        type: 'doc',
        id: `${dir}/README`,
        label: '📖 Theory & Overview',
      },
      {
        type: 'doc',
        id: `${dir}/lab`,
        label: '🧪 Challenge Lab',
      },
    ],
  };
}

const sidebars = {
  tutorialSidebar: [
    {
      type: 'category',
      label: '⏱️ Course Guides & Timetables',
      collapsed: true,
      items: [
        { type: 'doc', id: 'variant-a-1-day-workshop', label: '1-Day Fast-Track Workshop' },
        { type: 'doc', id: 'variant-b-2-day-ilt', label: '2-Day Practitioner ILT' },
        { type: 'doc', id: 'variant-c-3-day-masterclass', label: '3-Day Enterprise Masterclass' },
        { type: 'doc', id: 'timetable-ilt', label: '8-Day Comprehensive Academy' },
        { type: 'doc', id: 'timetable-self-service', label: 'Self-Paced Study Plan' },
        { type: 'doc', id: 'CONTRIBUTING', label: 'Contributing Guide' },
      ],
    },
    {
      type: 'category',
      label: '🌱 Part 1: Foundations (01–08)',
      collapsed: false,
      items: [
        moduleCategory('module01-intro-to-ai-agents', 'Module 01: Introduction to AI Agents'),
        moduleCategory('module02-environment-setup', 'Module 02: Setting Up Your Environment (ADK 2.0)'),
        moduleCategory('module03-first-agent-echo', 'Module 03: Your First Agent: Echo Agent'),
        moduleCategory('module04-agent-deep-dive', 'Module 04: Core Agent Concepts & Deep Dive'),
        moduleCategory('module05-multi-model-litellm', 'Module 05: Model Configuration & LiteLLM'),
        moduleCategory('module06-running-agents', 'Module 06: Running & Interacting with Agents'),
        moduleCategory('module07-programmatic-execution', 'Module 07: Programmatic Execution: Apps & Runners'),
        moduleCategory('module08-multimodal-and-images', 'Module 08: Multimodal & Image Processing'),
      ],
    },
    {
      type: 'category',
      label: '🛠️ Part 2: Tools & Capabilities (09–16)',
      collapsed: true,
      items: [
        moduleCategory('module09-intro-to-tools', 'Module 09: Introduction to Tools'),
        moduleCategory('module10-intro-custom-function-tools', 'Module 10: Custom Function Tools'),
        moduleCategory('module11-advanced-function-tools', 'Module 11: Stateful Tools & ToolContext'),
        moduleCategory('module12-openapi-tools', 'Module 12: Enterprise Integration with OpenAPI'),
        moduleCategory('module13-built-in-tools-grounding', 'Module 13: Built-in Tools & Grounding'),
        moduleCategory('module14-tool-context', 'Module 14: Actions & Human-in-the-Loop (HITL)'),
        moduleCategory('module15-firestore-persistence', 'Module 15: Custom Persistence with Firestore'),
        moduleCategory('module16-third-party-tools', 'Module 16: Integrating Third-Party Tools'),
      ],
    },
    {
      type: 'category',
      label: '🤝 Part 3: Multi-Agent Systems (17–24)',
      collapsed: true,
      items: [
        moduleCategory('module17-intro-to-multi-agent-systems', 'Module 17: Introduction to MAS'),
        moduleCategory('module18-collaborative-teams', 'Module 18: Collaborative Teams (Modes & Handoffs)'),
        moduleCategory('module19-static-orchestration', 'Module 19: Static Workflows (Linear & Parallel)'),
        moduleCategory('module20-dynamic-orchestration', 'Module 20: Dynamic Workflows (@node)'),
        moduleCategory('module21-structured-routing', 'Module 21: Structured Routing (Dict Edges)'),
        moduleCategory('module22-cyclic-workflows', 'Module 22: Cyclic Workflows (Iteration & Self-Correction)'),
        moduleCategory('module23-distributed-graphs', 'Module 23: Distributed Graphs (A2A & External Nodes)'),
        moduleCategory('module24-mas-knowledge-milestone', 'Module 24: MAS Architecture Milestone'),
      ],
    },
    {
      type: 'category',
      label: '🏭 Part 4: Production Readiness (25–30)',
      collapsed: true,
      items: [
        moduleCategory('module25-state-and-memory', 'Module 25: State & Memory Management'),
        moduleCategory('module26-artifacts', 'Module 26: Handling Files with Artifacts'),
        moduleCategory('module27-evaluation', 'Module 27: Evaluating Agent Performance'),
        moduleCategory('module28-callbacks', 'Module 28: Callbacks & Node-Level Guardrails'),
        moduleCategory('module29-rai-safety-plugins', 'Module 29: Responsible AI (RAI) & Safety Plugins'),
        moduleCategory('module30-observability', 'Module 30: Observability & Tracing Plugins'),
      ],
    },
    {
      type: 'category',
      label: '🔌 Part 5: MCP & Streaming UI (31–34)',
      collapsed: true,
      items: [
        moduleCategory('module31-intro-to-mcp', 'Module 31: Introduction to MCP & Stateful Tools'),
        moduleCategory('module32-building-mcp-tools', 'Module 32: Building Custom MCP Tools'),
        moduleCategory('module33-ui-integration-intro', 'Module 33: Introduction to UI Integration'),
        moduleCategory('module34-custom-streaming-client', 'Module 34: Building Custom Streaming Clients'),
      ],
    },
    {
      type: 'category',
      label: '🚀 Part 6: AgentOps & Google Agents CLI (35–38)',
      collapsed: true,
      items: [
        moduleCategory('module35-agents-cli-spec-and-scaffolding', 'Module 35: Spec-Driven AgentOps, Coding Skills & Scaffolding'),
        moduleCategory('module36-agents-cli-eval-and-gepa', 'Module 36: The Quality Flywheel — GenAI Eval, Simulation & GEPA'),
        moduleCategory('module37-agents-cli-extensions-and-cicd', 'Module 37: CLI Extensions, Polyglot Templates & GitOps CI/CD'),
        moduleCategory('module38-agents-cli-observability-and-cost', 'Module 38: Cloud Telemetry, BigQuery Analytics & Cost Control'),
      ],
    },
    {
      type: 'category',
      label: '☁️ Part 7: Cloud Runtimes & Enterprise (39–44)',
      collapsed: true,
      items: [
        moduleCategory('module39-production-deployment-strategies', 'Module 39: Production Deployment Strategies & Identity'),
        moduleCategory('module40-deployment-cloud-run', 'Module 40: Deployment to Cloud Run'),
        moduleCategory('module41-deployment-gke', 'Module 41: Deployment to GKE'),
        moduleCategory('module42-deploying-mcp-server-cloud-run', 'Module 42: Deploying MCP Server to Cloud Run'),
        moduleCategory('module43-deployment-agent-runtime', 'Module 43: Deploying to Agent Runtime'),
        moduleCategory('module44-gemini-enterprise', 'Module 44: Gemini Enterprise Publishing'),
      ],
    },
    {
      type: 'category',
      label: '🏆 Part 8: Capstone & Best Practices (45–50)',
      collapsed: true,
      items: [
        moduleCategory('module45-best-practices', 'Module 45: Production Best Practices & Patterns'),
        moduleCategory('module46-plugins', 'Module 46: ADK Plugins Deep Dive'),
        moduleCategory('module47-agent-skills', 'Module 47: Agent Skills'),
        moduleCategory('module48-spec-driven-development', 'Module 48: Spec-Driven Development'),
        moduleCategory('module49-advanced-personalized-shopping-agent', 'Module 49: Advanced Shopping Agent Capstone'),
        moduleCategory('module50-advanced-capstone-aegis-incident-response', 'Module 50: Aegis Incident Response Capstone'),
      ],
    },
  ],
};

module.exports = sidebars;
