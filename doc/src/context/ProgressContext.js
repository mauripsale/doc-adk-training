import React, { createContext, useContext, useState, useEffect, useMemo, useCallback } from 'react';
import ExecutionEnvironment from '@docusaurus/ExecutionEnvironment';

const STORAGE_KEY = 'adk_student_progress_v1';
const QUIZ_STORAGE_KEY = 'adk_quiz_mastery_v1';
const SCHEMA_MIGRATED_KEY = 'adk_curriculum_schema_v4';

const FORBIDDEN_PROTO_KEYS = new Set(['__proto__', 'constructor', 'prototype']);

/**
 * Safely parses JSON into a plain object while stripping prototype-pollution keys and rejecting null/arrays.
 */
export function safeParsePlainObject(raw) {
  if (!raw || typeof raw !== 'string') return null;
  try {
    const parsed = JSON.parse(raw, (key, value) => {
      if (FORBIDDEN_PROTO_KEYS.has(key)) return undefined;
      return value;
    });
    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
      return parsed;
    }
  } catch (_) {}
  return null;
}

export const CURRICULUM_MODULES = [
  // Part 1: Foundations (Modules 01–08)
  { id: 'module01-intro-to-ai-agents', oldKey: '01', title: '01: Introduction to AI Agents', part: 1, partTitle: 'Part 1: Foundations' },
  { id: 'module02-environment-setup', oldKey: '02', title: '02: Environment Setup', part: 1, partTitle: 'Part 1: Foundations' },
  { id: 'module03-first-agent-echo', oldKey: '03', title: '03: First Agent (Echo & LLM)', part: 1, partTitle: 'Part 1: Foundations' },
  { id: 'module04-agent-deep-dive', oldKey: '04', title: '04: Agent Deep Dive & Config', part: 1, partTitle: 'Part 1: Foundations' },
  { id: 'module05-multi-model-litellm', oldKey: '04_5', title: '05: Multi-Model & LiteLLM', part: 1, partTitle: 'Part 1: Foundations' },
  { id: 'module06-running-agents', oldKey: '05', title: '06: Running Agents & Dev UI', part: 1, partTitle: 'Part 1: Foundations' },
  { id: 'module07-programmatic-execution', oldKey: '06', title: '07: Programmatic Execution', part: 1, partTitle: 'Part 1: Foundations' },
  { id: 'module08-multimodal-and-images', oldKey: '07', title: '08: Multimodal & Vision Agents', part: 1, partTitle: 'Part 1: Foundations' },

  // Part 2: Tools & Capabilities (Modules 09–16)
  { id: 'module09-intro-to-tools', oldKey: '08', title: '09: Introduction to Tools', part: 2, partTitle: 'Part 2: Tools & Capabilities' },
  { id: 'module10-intro-custom-function-tools', oldKey: '09', title: '10: Custom Function Tools', part: 2, partTitle: 'Part 2: Tools & Capabilities' },
  { id: 'module11-advanced-function-tools', oldKey: '10', title: '11: Stateful Tools & ToolContext', part: 2, partTitle: 'Part 2: Tools & Capabilities' },
  { id: 'module12-openapi-tools', oldKey: '11', title: '12: OpenAPI & REST Tools', part: 2, partTitle: 'Part 2: Tools & Capabilities' },
  { id: 'module13-built-in-tools-grounding', oldKey: '12', title: '13: Built-in Grounding Tools', part: 2, partTitle: 'Part 2: Tools & Capabilities' },
  { id: 'module14-tool-context', oldKey: '13', title: '14: Actions & Human-in-the-Loop', part: 2, partTitle: 'Part 2: Tools & Capabilities' },
  { id: 'module15-firestore-persistence', oldKey: '13_5', title: '15: Firestore Persistence', part: 2, partTitle: 'Part 2: Tools & Capabilities' },
  { id: 'module16-third-party-tools', oldKey: '14', title: '16: Third-Party & LangChain Tools', part: 2, partTitle: 'Part 2: Tools & Capabilities' },

  // Part 3: Multi-Agent Systems (Modules 17–24)
  { id: 'module17-intro-to-multi-agent-systems', oldKey: '15', title: '17: Intro to Multi-Agent Systems', part: 3, partTitle: 'Part 3: Multi-Agent Systems' },
  { id: 'module18-collaborative-teams', oldKey: '16', title: '18: Collaborative Teams', part: 3, partTitle: 'Part 3: Multi-Agent Systems' },
  { id: 'module19-static-orchestration', oldKey: '17', title: '19: Static Workflows', part: 3, partTitle: 'Part 3: Multi-Agent Systems' },
  { id: 'module20-dynamic-orchestration', oldKey: '18', title: '20: Dynamic Workflows (@node)', part: 3, partTitle: 'Part 3: Multi-Agent Systems' },
  { id: 'module21-structured-routing', oldKey: '19', title: '21: Structured Dictionary Routing', part: 3, partTitle: 'Part 3: Multi-Agent Systems' },
  { id: 'module22-cyclic-workflows', oldKey: '20', title: '22: Cyclic Workflows & Loops', part: 3, partTitle: 'Part 3: Multi-Agent Systems' },
  { id: 'module23-distributed-graphs', oldKey: '21', title: '23: Distributed Multi-Agent Graphs', part: 3, partTitle: 'Part 3: Multi-Agent Systems' },
  { id: 'module24-mas-knowledge-milestone', oldKey: '21_5', title: '24: MAS Knowledge Milestone', part: 3, partTitle: 'Part 3: Multi-Agent Systems' },

  // Part 4: Production Readiness (Modules 25–30)
  { id: 'module25-state-and-memory', oldKey: '22', title: '25: State & Memory Management', part: 4, partTitle: 'Part 4: Production Readiness' },
  { id: 'module26-artifacts', oldKey: '23', title: '26: Artifacts & Output Handling', part: 4, partTitle: 'Part 4: Production Readiness' },
  { id: 'module27-evaluation', oldKey: '24', title: '27: Evaluation & LLM-as-a-Judge', part: 4, partTitle: 'Part 4: Production Readiness' },
  { id: 'module28-callbacks', oldKey: '25', title: '28: Callbacks & Guardrails', part: 4, partTitle: 'Part 4: Production Readiness' },
  { id: 'module29-rai-safety-plugins', oldKey: '25_5', title: '29: RAI Safety & Moderation', part: 4, partTitle: 'Part 4: Production Readiness' },
  { id: 'module30-observability', oldKey: '26', title: '30: Observability & Cloud Trace', part: 4, partTitle: 'Part 4: Production Readiness' },

  // Part 5: MCP & Streaming UI (Modules 31–34)
  { id: 'module31-intro-to-mcp', oldKey: '27', title: '31: Intro to Model Context Protocol', part: 5, partTitle: 'Part 5: MCP & Streaming UI' },
  { id: 'module32-building-mcp-tools', oldKey: '28', title: '32: Building MCP Servers', part: 5, partTitle: 'Part 5: MCP & Streaming UI' },
  { id: 'module33-ui-integration-intro', oldKey: '29', title: '33: UI Integration & A2UI Cards', part: 5, partTitle: 'Part 5: MCP & Streaming UI' },
  { id: 'module34-custom-streaming-client', oldKey: '30', title: '34: Custom Streaming Client (SSE)', part: 5, partTitle: 'Part 5: MCP & Streaming UI' },

  // Part 6: AgentOps & Google Agents CLI (Modules 35–38)
  { id: 'module35-agents-cli-spec-and-scaffolding', oldKey: '30_1', title: '35: Spec-Driven AgentOps & Scaffolding', part: 6, partTitle: 'Part 6: AgentOps & Google Agents CLI' },
  { id: 'module36-agents-cli-eval-and-gepa', oldKey: '30_2', title: '36: Quality Flywheel, Simulation & GEPA', part: 6, partTitle: 'Part 6: AgentOps & Google Agents CLI' },
  { id: 'module37-agents-cli-extensions-and-cicd', oldKey: '30_3', title: '37: CLI Extensions & GitOps CI/CD', part: 6, partTitle: 'Part 6: AgentOps & Google Agents CLI' },
  { id: 'module38-agents-cli-observability-and-cost', oldKey: '30_4', title: '38: Cloud Telemetry, BQ & Cost Control', part: 6, partTitle: 'Part 6: AgentOps & Google Agents CLI' },

  // Part 7: Cloud Runtimes & Enterprise (Modules 39–44)
  { id: 'module39-production-deployment-strategies', oldKey: '31', title: '39: Deployment Strategies & Identity', part: 7, partTitle: 'Part 7: Cloud Runtimes & Enterprise' },
  { id: 'module40-deployment-cloud-run', oldKey: '32', title: '40: Deploying to Cloud Run', part: 7, partTitle: 'Part 7: Cloud Runtimes & Enterprise' },
  { id: 'module41-deployment-gke', oldKey: '33', title: '41: Deploying to GKE Autopilot', part: 7, partTitle: 'Part 7: Cloud Runtimes & Enterprise' },
  { id: 'module42-deploying-mcp-server-cloud-run', oldKey: '34', title: '42: Deploying MCP on Cloud Run', part: 7, partTitle: 'Part 7: Cloud Runtimes & Enterprise' },
  { id: 'module43-deployment-agent-runtime', oldKey: '35', title: '43: Deploying to Agent Runtime', part: 7, partTitle: 'Part 7: Cloud Runtimes & Enterprise' },
  { id: 'module44-gemini-enterprise', oldKey: '36', title: '44: Gemini Enterprise Publishing', part: 7, partTitle: 'Part 7: Cloud Runtimes & Enterprise' },

  // Part 8: Capstone & Best Practices (Modules 45–50)
  { id: 'module45-best-practices', oldKey: '38', title: '45: Production Best Practices', part: 8, partTitle: 'Part 8: Capstone & Best Practices' },
  { id: 'module46-plugins', oldKey: '39', title: '46: Modular Agent Plugins & Hooks', part: 8, partTitle: 'Part 8: Capstone & Best Practices' },
  { id: 'module47-agent-skills', oldKey: '39_5', title: '47: Agent Skills Architecture', part: 8, partTitle: 'Part 8: Capstone & Best Practices' },
  { id: 'module48-spec-driven-development', oldKey: '39_6', title: '48: Spec-Driven Development & Gates', part: 8, partTitle: 'Part 8: Capstone & Best Practices' },
  { id: 'module49-advanced-personalized-shopping-agent', oldKey: '37', title: '49: E-Commerce Shopping Capstone', part: 8, partTitle: 'Part 8: Capstone & Best Practices' },
  { id: 'module50-advanced-capstone-aegis-incident-response', oldKey: '40', title: '50: Aegis SecOps Capstone', part: 8, partTitle: 'Part 8: Capstone & Best Practices' },
];

const VALID_MODULE_IDS = new Set(CURRICULUM_MODULES.map((m) => m.id));

// O(1) direct hash lookup from any historical/pre-renumbering module slug -> current module01..50 slug
const LEGACY_SLUG_MAP = (() => {
  const map = Object.create(null);
  map['module19-collaborative-teams'] = 'module18-collaborative-teams';
  map['module16-static-orchestration'] = 'module19-static-orchestration';
  map['module17-structured-routing'] = 'module21-structured-routing';
  map['module26-callbacks'] = 'module28-callbacks';
  map['module25-observability'] = 'module30-observability';
  for (const mod of CURRICULUM_MODULES) {
    const topic = mod.id.replace(/^module\d+-/, '');
    const oldSlug = `module${mod.oldKey}-${topic}`;
    if (oldSlug !== mod.id) {
      map[oldSlug] = mod.id;
    }
  }
  return map;
})();

/**
 * Resolves a current or legacy module slug in O(1) time (used by ProgressContext and /presenter?module=...).
 */
export function resolveModuleSlug(rawSlug) {
  if (!rawSlug || typeof rawSlug !== 'string') return '';
  const clean = rawSlug.trim().replace(/^\/+|\/+$/g, '');
  if (VALID_MODULE_IDS.has(clean)) return clean;
  return Object.hasOwn(LEGACY_SLUG_MAP, clean) ? LEGACY_SLUG_MAP[clean] : '';
}

export function getVaultStorageKey(moduleId) {
  return `adk_vault_v4_${moduleId}`;
}

const LEGACY_QUIZ_ID_MAP = (() => {
  const map = Object.create(null);
  const entries = [
    ['m04_5-retry-jitter', 'm05-retry-jitter'],
    ['m05-cli-execution-modes', 'm06-cli-execution-modes'],
    ['m06-async-runner-final-response', 'm07-async-runner-final-response'],
    ['m07-multimodal-part-payload', 'm08-multimodal-part-payload'],
    ['m08-function-calling-lifecycle', 'm09-function-calling-lifecycle'],
    ['m09-custom-tool-schema-generation', 'm10-custom-tool-schema-generation'],
    ['m10-hitl-dynamic-confirmation', 'm11-hitl-dynamic-confirmation'],
    ['m13-hitl-guarantee', 'm14-hitl-guarantee'],
    ['m13-sub-agents-discovery', 'm14-sub-agents-discovery'],
    ['m15-mas-orchestration-specialists', 'm17-mas-orchestration-specialists'],
    ['m16-collaboration-modes', 'm18-collaboration-modes'],
    ['m17-static-joinnode', 'm19-static-joinnode'],
    ['m18-dynamic-run-node', 'm20-dynamic-run-node'],
    ['m19-structured-routing', 'm21-structured-routing'],
    ['m20-cyclic-loop-guardrails', 'm22-cyclic-loop-guardrails'],
    ['m21-distributed-a2a', 'm23-distributed-a2a'],
    ['m21_5-mas-architecture-choice', 'm24-mas-architecture-choice'],
    ['m22-context-compaction', 'm25-context-compaction'],
    ['m22-database-session-lifecycle', 'm25-database-session-lifecycle'],
    ['m22-event-sourced-session-mutation', 'm25-event-sourced-session-mutation'],
    ['m22-state-scoping-prefixes', 'm25-state-scoping-prefixes'],
    ['m22-temp-state-scope', 'm25-temp-state-scope'],
    ['m23-artifact-versioning-and-scopes', 'm26-artifact-versioning-and-scopes'],
    ['m24-eval-trajectory-matching', 'm27-eval-trajectory-matching'],
    ['m25-5-fail-closed-safety', 'm29-fail-closed-safety'],
    ['m25-lifecycle-callback-overrides', 'm28-lifecycle-callback-overrides'],
    ['m26-lifecycle-callback-overrides', 'm28-lifecycle-callback-overrides'],
    ['m26-plugin-error-recovery', 'm30-plugin-error-recovery'],
    ['m25-plugin-error-recovery', 'm30-plugin-error-recovery'],
    ['m27-mcp-toolset-architecture', 'm31-mcp-toolset-architecture'],
    ['m28-stdio-jsonrpc-safety', 'm32-stdio-jsonrpc-safety'],
    ['m29-sse-streaming-deduplication', 'm33-sse-streaming-deduplication'],
    ['m30-live-api-audio-lifecycle', 'm34-live-api-audio-lifecycle'],
    ['m30_1-agents-cli-scaffolding', 'm35-agents-cli-scaffolding'],
    ['m30_2-quality-flywheel-gepa', 'm36-quality-flywheel-gepa'],
    ['m30_3-extensions-and-cicd', 'm37-extensions-and-cicd'],
    ['m30_4-observability-and-cost', 'm38-observability-and-cost'],
    ['m31-deployment-strategy-choice', 'm39-deployment-strategy-choice'],
    ['m32-cloud-run-region-and-ui', 'm40-cloud-run-region-and-ui'],
    ['m33-gke-api-server-routing', 'm41-gke-api-server-routing'],
    ['m34-stateless-mcp-cloud-run', 'm42-stateless-mcp-cloud-run'],
    ['m35-agent-runtime-sessions-and-gateway', 'm43-agent-runtime-sessions-and-gateway'],
    ['m35-agent-runtime-accelerated-deployment', 'm43-agent-runtime-sessions-and-gateway'],
    ['m36-gemini-enterprise-publish', 'm44-gemini-enterprise-publish'],
    ['m39_6-spec-driven-development', 'm48-spec-driven-development'],
  ];
  for (const [oldId, newId] of entries) {
    map[oldId] = newId;
  }
  return map;
})();

/**
 * Snapshot-migrates a parsed quiz mastery object without swap-order collisions or duplicate key inflation.
 */
export function migrateQuizMasteryObject(rawObj) {
  if (!rawObj || typeof rawObj !== 'object' || Array.isArray(rawObj)) {
    return { nextObj: {}, changed: false };
  }
  const nextObj = Object.create(null);
  let changed = false;

  // First copy all already-canonical keys
  for (const [k, v] of Object.entries(rawObj)) {
    if (FORBIDDEN_PROTO_KEYS.has(k) || !v || typeof v !== 'object' || Array.isArray(v)) {
      changed = true;
      continue;
    }
    if (!Object.hasOwn(LEGACY_QUIZ_ID_MAP, k)) {
      nextObj[k] = v;
    }
  }

  // Second map legacy keys into canonical targets if target is not already populated
  for (const [k, v] of Object.entries(rawObj)) {
    if (Object.hasOwn(LEGACY_QUIZ_ID_MAP, k)) {
      changed = true;
      const targetKey = LEGACY_QUIZ_ID_MAP[k];
      if (v && typeof v === 'object' && !Array.isArray(v) && !Object.hasOwn(nextObj, targetKey)) {
        nextObj[targetKey] = v;
      }
    }
  }

  return { nextObj, changed };
}

/**
 * Validates and O(1)-migrates completedDocs keys strictly to `<validModuleId>/(theory|lab)`.
 */
export function migrateCompletedDocsMap(rawDocs) {
  const migrated = Object.create(null);
  if (!rawDocs || typeof rawDocs !== 'object' || Array.isArray(rawDocs)) {
    return migrated;
  }
  for (const [k, v] of Object.entries(rawDocs)) {
    if (!v || FORBIDDEN_PROTO_KEYS.has(k)) continue;
    const clean = k.trim().replace(/^\/+|\/+$/g, '');
    const parts = clean.split('/');
    if (parts.length !== 2) continue;
    const modId = resolveModuleSlug(parts[0]);
    if (!modId) continue;
    const rawLeaf = parts[1] === 'README' ? 'theory' : parts[1];
    if (rawLeaf !== 'theory' && rawLeaf !== 'lab') continue;
    migrated[`${modId}/${rawLeaf}`] = true;
  }
  return migrated;
}

let migrationExecutedThisTab = false;

/**
 * Synchronous, O(1)-short-circuited localStorage boot migration executed before any child leaf effect reads keys.
 */
export function ensureCurriculumStorageMigrated() {
  if (!ExecutionEnvironment.canUseDOM || migrationExecutedThisTab) return;
  migrationExecutedThisTab = true;

  try {
    if (localStorage.getItem(SCHEMA_MIGRATED_KEY) === '1') {
      return;
    }

    // 1. Migrate KnowledgeCheck quiz mastery keys via immutable snapshot
    const parsedQuizzes = safeParsePlainObject(localStorage.getItem(QUIZ_STORAGE_KEY));
    if (parsedQuizzes) {
      const { nextObj, changed } = migrateQuizMasteryObject(parsedQuizzes);
      if (changed) {
        localStorage.setItem(QUIZ_STORAGE_KEY, JSON.stringify(nextObj));
      }
    }

    // 2. Migrate adk_vault_v3_mod_<oldKey> -> collision-free adk_vault_v4_<moduleId> in one snapshot
    const unlockedOldKeys = new Set();
    for (const mod of CURRICULUM_MODULES) {
      if (localStorage.getItem(`adk_vault_v3_mod_${mod.oldKey}`) === 'unlocked') {
        unlockedOldKeys.add(mod.oldKey);
      }
    }
    if (unlockedOldKeys.size > 0) {
      for (const mod of CURRICULUM_MODULES) {
        if (unlockedOldKeys.has(mod.oldKey)) {
          localStorage.setItem(getVaultStorageKey(mod.id), 'unlocked');
          localStorage.removeItem(`adk_vault_v3_mod_${mod.oldKey}`);
        }
      }
    }

    // 3. Migrate completedDocs to clean v2 payload without spreading untrusted root keys
    const parsedProg = safeParsePlainObject(localStorage.getItem(STORAGE_KEY));
    if (parsedProg && parsedProg.completedDocs && typeof parsedProg.completedDocs === 'object') {
      const migratedDocs = migrateCompletedDocsMap(parsedProg.completedDocs);
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          version: 2,
          completedDocs: migratedDocs,
          updatedAt: Date.now(),
        }),
      );
    }

    localStorage.setItem(SCHEMA_MIGRATED_KEY, '1');
  } catch (e) {
    console.warn('Unable to migrate legacy student progress:', e);
  }
}

const DISTINCT_PARTS = Array.from(new Set(CURRICULUM_MODULES.map((m) => m.part))).sort((a, b) => a - b);
const MODULES_BY_PART = new Map(
  DISTINCT_PARTS.map((partNum) => [partNum, CURRICULUM_MODULES.filter((m) => m.part === partNum)]),
);

const ProgressContext = createContext(null);

export function ProgressProvider({ children }) {
  const [completedDocs, setCompletedDocs] = useState(() => Object.create(null));
  const [isLoaded, setIsLoaded] = useState(false);

  useEffect(() => {
    if (!ExecutionEnvironment.canUseDOM) return undefined;

    ensureCurriculumStorageMigrated();

    try {
      const parsed = safeParsePlainObject(localStorage.getItem(STORAGE_KEY));
      if (parsed && parsed.completedDocs) {
        setCompletedDocs(migrateCompletedDocsMap(parsed.completedDocs));
      }
    } catch (e) {
      console.warn('Unable to read student progress from localStorage:', e);
    }
    setIsLoaded(true);

    const handleStorageChange = (e) => {
      if (e.key === STORAGE_KEY) {
        if (!e.newValue) {
          setCompletedDocs(Object.create(null));
          return;
        }
        const parsed = safeParsePlainObject(e.newValue);
        if (parsed && parsed.completedDocs) {
          setCompletedDocs(migrateCompletedDocsMap(parsed.completedDocs));
        }
      }
    };

    window.addEventListener('storage', handleStorageChange);
    return () => window.removeEventListener('storage', handleStorageChange);
  }, []);

  const saveProgress = useCallback((newDocs) => {
    const cleanDocs = migrateCompletedDocsMap(newDocs);
    setCompletedDocs(cleanDocs);
    if (!ExecutionEnvironment.canUseDOM) return;
    try {
      const payload = {
        version: 2,
        completedDocs: cleanDocs,
        updatedAt: Date.now(),
      };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
      window.dispatchEvent(new CustomEvent('adk-progress-updated', { detail: payload }));
    } catch (e) {
      console.warn('Unable to save student progress:', e);
    }
  }, []);

  const isDocCompleted = useCallback(
    (docKey) => Boolean(docKey && Object.hasOwn(completedDocs, docKey) && completedDocs[docKey]),
    [completedDocs],
  );

  const markDocComplete = useCallback(
    (docKey, completed = true) => {
      if (!docKey) return;
      const current = Boolean(Object.hasOwn(completedDocs, docKey) && completedDocs[docKey]);
      if (current === completed) return;

      const newDocs = { ...completedDocs };
      if (completed) {
        newDocs[docKey] = true;
      } else {
        delete newDocs[docKey];
      }
      saveProgress(newDocs);
    },
    [completedDocs, saveProgress],
  );

  const toggleDocComplete = useCallback(
    (docKey) => {
      if (!docKey) return false;
      const nextState = !Boolean(Object.hasOwn(completedDocs, docKey) && completedDocs[docKey]);
      const newDocs = { ...completedDocs };
      if (nextState) {
        newDocs[docKey] = true;
      } else {
        delete newDocs[docKey];
      }
      saveProgress(newDocs);
      return nextState;
    },
    [completedDocs, saveProgress],
  );

  const resetProgress = useCallback(() => {
    saveProgress(Object.create(null));

    if (ExecutionEnvironment.canUseDOM) {
      try {
        localStorage.removeItem(QUIZ_STORAGE_KEY);

        const keysToRemove = [];
        for (let i = 0; i < localStorage.length; i++) {
          const key = localStorage.key(i);
          if (key && (key.startsWith('adk_vault_') || key.startsWith('adk_quiz_'))) {
            keysToRemove.push(key);
          }
        }
        keysToRemove.forEach((k) => localStorage.removeItem(k));
        localStorage.setItem(SCHEMA_MIGRATED_KEY, '1');

        window.dispatchEvent(new CustomEvent('adk-progress-reset'));
        window.dispatchEvent(new CustomEvent('adk-quiz-updated', { detail: { isReset: true } }));
        window.dispatchEvent(new CustomEvent('adk-vault-updated', { detail: { isReset: true } }));
      } catch (e) {
        console.warn('Error during full reset:', e);
      }
    }
  }, [saveProgress]);

  const exportProgress = useCallback(() => {
    return JSON.stringify(
      {
        version: 2,
        completedDocs,
        exportedAt: new Date().toISOString(),
      },
      null,
      2,
    );
  }, [completedDocs]);

  const importProgress = useCallback(
    (jsonString) => {
      const data = safeParsePlainObject(jsonString);
      if (
        data &&
        data.completedDocs &&
        typeof data.completedDocs === 'object' &&
        !Array.isArray(data.completedDocs)
      ) {
        saveProgress(migrateCompletedDocsMap(data.completedDocs));
        return { success: true };
      }
      return { success: false, error: 'Invalid progress JSON structure.' };
    },
    [saveProgress],
  );

  const stats = useMemo(() => {
    const totalTrackableDocs = CURRICULUM_MODULES.length * 2;
    const completedDocsCount = Object.keys(completedDocs).filter(
      (k) => Object.hasOwn(completedDocs, k) && completedDocs[k],
    ).length;
    const overallPercentage = Math.min(
      100,
      Math.max(0, Math.round((completedDocsCount / totalTrackableDocs) * 100)),
    );

    const completedModulesCount = CURRICULUM_MODULES.filter(
      (m) =>
        Boolean(Object.hasOwn(completedDocs, `${m.id}/theory`) && completedDocs[`${m.id}/theory`]) &&
        Boolean(Object.hasOwn(completedDocs, `${m.id}/lab`) && completedDocs[`${m.id}/lab`]),
    ).length;

    const partStats = DISTINCT_PARTS.map((partNum) => {
      const partModules = MODULES_BY_PART.get(partNum) || [];
      const partTotalDocs = partModules.length * 2;
      const partCompletedDocs = partModules.reduce((acc, m) => {
        let count = 0;
        if (Object.hasOwn(completedDocs, `${m.id}/theory`) && completedDocs[`${m.id}/theory`]) count++;
        if (Object.hasOwn(completedDocs, `${m.id}/lab`) && completedDocs[`${m.id}/lab`]) count++;
        return acc + count;
      }, 0);
      return {
        part: partNum,
        title: partModules[0]?.partTitle || `Part ${partNum}`,
        totalDocs: partTotalDocs,
        completedDocs: partCompletedDocs,
        percentage: Math.min(100, Math.round((partCompletedDocs / partTotalDocs) * 100)),
        isPartCompleted: partCompletedDocs === partTotalDocs,
      };
    });

    const nextIncompleteModule =
      CURRICULUM_MODULES.find(
        (m) =>
          !Boolean(Object.hasOwn(completedDocs, `${m.id}/theory`) && completedDocs[`${m.id}/theory`]) ||
          !Boolean(Object.hasOwn(completedDocs, `${m.id}/lab`) && completedDocs[`${m.id}/lab`]),
      ) || CURRICULUM_MODULES[0];

    return {
      totalDocs: totalTrackableDocs,
      completedDocsCount,
      overallPercentage,
      totalModules: CURRICULUM_MODULES.length,
      completedModulesCount,
      partStats,
      nextIncompleteModule,
    };
  }, [completedDocs]);

  const value = useMemo(
    () => ({
      isLoaded,
      completedDocs,
      isDocCompleted,
      markDocComplete,
      toggleDocComplete,
      resetProgress,
      exportProgress,
      importProgress,
      stats,
    }),
    [
      isLoaded,
      completedDocs,
      isDocCompleted,
      markDocComplete,
      toggleDocComplete,
      resetProgress,
      exportProgress,
      importProgress,
      stats,
    ],
  );

  return <ProgressContext.Provider value={value}>{children}</ProgressContext.Provider>;
}

export function useStudentProgress() {
  const context = useContext(ProgressContext);
  if (!context) {
    return {
      isLoaded: false,
      completedDocs: {},
      isDocCompleted: () => false,
      markDocComplete: () => {},
      toggleDocComplete: () => {},
      resetProgress: () => {},
      exportProgress: () => '',
      importProgress: () => ({ success: false }),
      stats: {
        totalDocs: CURRICULUM_MODULES.length * 2,
        completedDocsCount: 0,
        overallPercentage: 0,
        totalModules: CURRICULUM_MODULES.length,
        completedModulesCount: 0,
        partStats: [],
        nextIncompleteModule: CURRICULUM_MODULES[0],
      },
    };
  }
  return context;
}
