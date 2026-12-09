import React, { useState, useEffect, useMemo, useRef } from 'react';
import styles from './styles.module.css';
import {
  useStudentProgress,
  CURRICULUM_MODULES,
  getVaultStorageKey,
  ensureCurriculumStorageMigrated,
} from '@site/src/context/ProgressContext';
import { useInstructor } from '@site/src/context/InstructorContext';
import { sha256Hex } from '@site/src/utils/sha256';

// Fisher-Yates array shuffle
function shuffle(array) {
  const arr = [...array];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

const MINDFULNESS_TIPS_POOL = [
  '🧠 Take a deep breath. Clear reasoning beats brute-force trial and error every single time.',
  '⚡ "Any fool can write code that a computer can understand. Good programmers write code that humans can understand." — Martin Fowler',
  '🤖 In multi-agent architectures, clear role boundaries prevent endless cyclic delegation loops.',
  '🔍 Did you inspect the intermediate event stream or runner session state before reaching for the solution?',
  '☕ Good code is like a good espresso: carefully extracted, properly filtered, and never rushed.',
  '🛠️ Verify tool schemas carefully: 80% of LLM function calling bugs stem from ambiguous parameter docstrings.',
  '🎯 "Debugging is twice as hard as writing the code in the first place." — Brian Kernighan',
  '🛡️ Always design fallback guardrails in agent callbacks for unexpected API rate limits or token spikes.',
  '🌊 Breathe in clarity, exhale syntax errors. The solution is almost ready to unlock.',
  '✨ Struggling with a problem for 5 minutes cements neural pathways far better than passively reading answers.',
  '🧩 Stateless agents forget their history; always verify whether your workflow requires session persistence.',
  '📊 Check your token budget and temperature — small configuration knobs yield massive behavioral shifts.',
  '💡 "Simplicity is prerequisite for reliability." — Edsger W. Dijkstra',
  '🔬 Inspect the prompt payload sent to Gemini: are your instructions unambiguous and grounded?',
  '🚀 Preparing the reference solution walkthrough inside the vault...',
  '🧱 Modular agents with single responsibilities are 10x easier to test, trace, and evaluate.',
  '⏱️ Great software engineering is a marathon of deliberate practice, not a sprint of copy-pasting.',
  '🔭 Observe the agent trajectory step-by-step: where did its reasoning first diverge from your intent?',
  '🌱 Every bug you diagnose yourself makes you a significantly sharper AI architect.',
  '🔐 Security first: never hardcode API keys or service account credentials in agent prompt templates.',
  '💬 "First, solve the problem. Then, write the code." — John Johnson',
  '🎲 If your agent produces non-deterministic tool calls, consider lowering temperature or tightening schema constraints.',
  '🔄 Cyclic workflows require explicit exit conditions to avoid infinite token consumption.',
  '📡 In distributed agent graphs, asynchronous non-blocking event streams keep latency low.',
  '🧪 Have you tested running your agent locally with `adk web` or CLI before inspecting the reference code?',
  '🏗️ Artifacts allow agents to persist structured files across turns without polluting conversation history.',
  '⚖️ When evaluating agents, combine programmatic trajectory checks with LLM-as-a-judge rubrics for high fidelity.',
  '📦 "Make it work, make it right, make it fast." — Kent Beck',
  '🎩 A well-crafted system instruction is 90% of the magic in autonomous task delegation.',
  '🧘 Relax your shoulders, unclench your jaw. The reference architecture is unlocking right now.',
];

const EMPTY_QUESTIONS = [];

export default function SolutionVault({
  moduleNumber = '1',
  questions = EMPTY_QUESTIONS,
  cooldownSeconds = 5,
  children,
}) {
  const normKey = String(moduleNumber).padStart(2, '0');
  const displayModule = normKey.replace('_', '.');
  const { markDocComplete, isDocCompleted, isLoaded } = useStudentProgress();
  const { isInstructor } = useInstructor();
  const [registryEntry, setRegistryEntry] = useState(null);
  const vaultRef = useRef(null);
  const didMountVaultEventRef = useRef(false);

  const docKey = useMemo(() => {
    const mod = CURRICULUM_MODULES.find(
      (m) => m.id.startsWith(`module${normKey}-`) || (!normKey.includes('_') && m.id.startsWith(`module${parseInt(normKey, 10)}-`))
    );
    return mod ? `${mod.id}/lab` : `module${normKey}/lab`;
  }, [normKey]);

  const isLabCompleted = Boolean(docKey && isLoaded && isDocCompleted(docKey));
  const modId = docKey.split('/')[0];
  const storageKey = getVaultStorageKey(modId);

  // State
  const [currentQuizIndex, setCurrentQuizIndex] = useState(0);
  const [currentDisplayOptions, setCurrentDisplayOptions] = useState([]);
  const [selectedOptionId, setSelectedOptionId] = useState(null);
  const [quizAnswered, setQuizAnswered] = useState(false);
  const [isQuizCorrect, setIsQuizCorrect] = useState(false);
  const [quizPassed, setQuizPassed] = useState(false);
  const [failedAttempts, setFailedAttempts] = useState(0);
  const [cooldownRemaining, setCooldownRemaining] = useState(0);

  const [inputToken, setInputToken] = useState('');
  const [status, setStatus] = useState('quiz'); // 'quiz' | 'python_gate' | 'cooldown' | 'unlocked'
  const [secondsLeft, setSecondsLeft] = useState(cooldownSeconds);
  const [tipIndex, setTipIndex] = useState(0);
  const [tokenError, setTokenError] = useState('');
  const [copied, setCopied] = useState(false);

  const hasPropQuestions = Boolean(questions && questions.length > 0);

  // Lazy-load vaultRegistry only when needed and when the learner scrolls near the vault
  useEffect(() => {
    if (isInstructor || status === 'unlocked' || hasPropQuestions || registryEntry) {
      return undefined;
    }
    let active = true;
    const loadRegistry = () => {
      import('@site/src/data/vaultRegistry')
        .then((mod) => {
          if (active && mod?.VAULT_REGISTRY?.[normKey]) {
            setRegistryEntry(mod.VAULT_REGISTRY[normKey]);
          }
        })
        .catch(() => {});
    };

    if (typeof window === 'undefined' || typeof IntersectionObserver === 'undefined' || !vaultRef.current) {
      loadRegistry();
      return () => {
        active = false;
      };
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          observer.disconnect();
          loadRegistry();
        }
      },
      { rootMargin: '300px' }
    );
    observer.observe(vaultRef.current);

    return () => {
      active = false;
      observer.disconnect();
    };
  }, [normKey, isInstructor, status, hasPropQuestions, registryEntry]);

  // Normalize questions from props or lazy-loaded registry
  const resolvedQuestions = useMemo(() => {
    let rawList = questions && questions.length > 0 ? questions : null;
    if (!rawList && registryEntry?.questions) {
      rawList = registryEntry.questions;
    }
    if (!rawList || rawList.length === 0) {
      rawList = [
        {
          question: `Did you implement and test your ADK solution locally for Module ${displayModule}?`,
          options: [
            'Yes, I implemented the challenge and tested it in terminal',
            'No, not yet',
          ],
          correctIndex: 0,
          hint: 'Try implementing the TODO steps in your lab skeleton before accessing the solution.',
        },
      ];
    }

    return rawList.map((q, qIdx) => {
      const opts = q.options.map((opt, optIdx) => {
        if (typeof opt === 'string') {
          return {
            id: `q${qIdx}-opt-${optIdx}`,
            originalIndex: optIdx,
            text: opt,
            isCorrect: optIdx === (q.correctIndex || 0),
          };
        }
        return {
          id: `q${qIdx}-opt-${optIdx}`,
          originalIndex: optIdx,
          text: opt.text || '',
          isCorrect: opt.isCorrect !== undefined ? opt.isCorrect : optIdx === (q.correctIndex || 0),
        };
      });

      return {
        ...q,
        normalizedOptions: opts,
      };
    });
  }, [questions, registryEntry, displayModule]);

  // Sync display options when current question changes
  useEffect(() => {
    if (resolvedQuestions[currentQuizIndex]) {
      setCurrentDisplayOptions(resolvedQuestions[currentQuizIndex].normalizedOptions);
    }
  }, [currentQuizIndex, resolvedQuestions]);

  // Synchronize vault unlock state with InstructorContext (single source of truth) & student localStorage
  useEffect(() => {
    if (typeof window === 'undefined') return undefined;
    ensureCurriculumStorageMigrated();
    const syncFromStorage = () => {
      try {
        if (isInstructor) {
          setStatus('unlocked');
          setQuizPassed(true);
        } else if (localStorage.getItem(storageKey) === 'unlocked') {
          setStatus('unlocked');
          setQuizPassed(true);
        } else {
          setStatus('quiz');
          setQuizPassed(false);
        }
      } catch (_) {}
    };

    syncFromStorage();

    const handleStorage = (e) => {
      if (e.key === storageKey || e.key === null) {
        syncFromStorage();
      }
    };
    window.addEventListener('storage', handleStorage);
    return () => window.removeEventListener('storage', handleStorage);
  }, [isInstructor, storageKey]);

  // Dispatch vault status updates on state transitions after initial mount
  useEffect(() => {
    if (!didMountVaultEventRef.current) {
      didMountVaultEventRef.current = true;
      return;
    }
    if (typeof window !== 'undefined') {
      window.dispatchEvent(
        new CustomEvent('adk-vault-updated', {
          detail: {
            moduleNumber: normKey,
            status,
            isUnlocked: status === 'unlocked',
          },
        })
      );
    }
  }, [status, normKey]);

  // Listen for student progress reset events
  useEffect(() => {
    const handleProgressReset = () => {
      if (isInstructor) return;
      setStatus('quiz');
      setQuizPassed(false);
      setQuizAnswered(false);
      setSelectedOptionId(null);
      setCurrentQuizIndex(0);
      setInputToken('');
      setTokenError('');
      setFailedAttempts(0);
      setCooldownRemaining(0);
      setSecondsLeft(cooldownSeconds);
    };

    window.addEventListener('adk-progress-reset', handleProgressReset);
    return () => {
      window.removeEventListener('adk-progress-reset', handleProgressReset);
    };
  }, [isInstructor, cooldownSeconds]);

  // Cooldown timer for quiz retry
  useEffect(() => {
    let timer;
    if (cooldownRemaining > 0) {
      timer = setTimeout(() => {
        setCooldownRemaining((c) => c - 1);
      }, 1000);
    }
    return () => clearTimeout(timer);
  }, [cooldownRemaining]);

  // Select 5 varied tips for this module/cooldown session
  const activeTips = useMemo(() => {
    const pool = [...MINDFULNESS_TIPS_POOL];
    let seed = 0;
    for (let i = 0; i < normKey.length; i++) {
      seed = (seed * 31 + normKey.charCodeAt(i)) % pool.length;
    }
    const reordered = [...pool.slice(seed), ...pool.slice(0, seed)];
    return reordered.slice(0, 5);
  }, [normKey]);

  // Cooldown countdown with 3-second tip rotation for Python gate unlock
  useEffect(() => {
    let timer;
    if (status === 'cooldown') {
      if (secondsLeft > 0) {
        timer = setTimeout(() => {
          setSecondsLeft((s) => {
            const nextSec = s - 1;
            const elapsed = cooldownSeconds - nextSec;
            setTipIndex(Math.floor(elapsed / 3) % activeTips.length);
            return nextSec;
          });
        }, 1000);
      } else {
        setStatus('unlocked');
        try {
          localStorage.setItem(storageKey, 'unlocked');
        } catch (_) {}
      }
    }
    return () => clearTimeout(timer);
  }, [status, secondsLeft, cooldownSeconds, activeTips.length, storageKey]);

  // Challenge command and expected token
  const challenge = useMemo(() => {
    const defaultCmd = `python3 -c "import hashlib; print(hashlib.sha256(b'adk-module-${normKey}').hexdigest()[:8])"`;
    const defaultToken = sha256Hex(`adk-module-${normKey}`).slice(0, 8).toLowerCase();

    if (registryEntry?.challenge) {
      return {
        command: registryEntry.challenge.command || defaultCmd,
        expectedToken: (registryEntry.challenge.expectedToken || defaultToken).toLowerCase(),
      };
    }

    return {
      command: defaultCmd,
      expectedToken: defaultToken,
    };
  }, [normKey, registryEntry]);

  // Handlers
  const handleOptionSelect = (optId) => {
    if (quizAnswered) return;
    setSelectedOptionId(optId);
    setQuizAnswered(true);

    const chosen = currentDisplayOptions.find((o) => o.id === optId);
    const correct = Boolean(chosen && chosen.isCorrect);
    setIsQuizCorrect(correct);

    if (correct) {
      setTimeout(() => {
        if (currentQuizIndex + 1 < resolvedQuestions.length) {
          setCurrentQuizIndex((prev) => prev + 1);
          setQuizAnswered(false);
          setSelectedOptionId(null);
          setIsQuizCorrect(false);
          setFailedAttempts(0);
        } else {
          setQuizPassed(true);
          setStatus('python_gate');
        }
      }, 700);
    } else {
      const nextFailures = failedAttempts + 1;
      setFailedAttempts(nextFailures);
      const cooldownSecs = nextFailures === 1 ? 0 : nextFailures === 2 ? 3 : 5;
      if (cooldownSecs > 0) {
        setCooldownRemaining(cooldownSecs);
      }
    }
  };

  const handleRetryQuestion = () => {
    if (cooldownRemaining > 0) return;
    setQuizAnswered(false);
    setSelectedOptionId(null);
    setIsQuizCorrect(false);
    // Shuffle options to prevent rote memory guessing
    setCurrentDisplayOptions(shuffle(resolvedQuestions[currentQuizIndex].normalizedOptions));
  };

  const handleTokenSubmit = (e) => {
    e.preventDefault();
    setTokenError('');
    const clean = inputToken.trim().toLowerCase();

    if (clean === challenge.expectedToken) {
      setStatus('cooldown');
      setSecondsLeft(cooldownSeconds);
    } else {
      setTokenError('Invalid verification key. Make sure to run the exact Python command in your terminal.');
    }
  };

  const handleCopy = () => {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(challenge.command);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const handleRelock = () => {
    try {
      localStorage.removeItem(storageKey);
    } catch (_) {}
    setStatus('quiz');
    setQuizPassed(false);
    setQuizAnswered(false);
    setSelectedOptionId(null);
    setCurrentQuizIndex(0);
    setInputToken('');
    setTokenError('');
    setFailedAttempts(0);
    setCooldownRemaining(0);
    setSecondsLeft(cooldownSeconds);
  };

  const alphabet = ['A', 'B', 'C', 'D', 'E', 'F'];
  const currentQ = resolvedQuestions[currentQuizIndex] || resolvedQuestions[0];
  const progressPercent = Math.min(100, Math.max(0, ((cooldownSeconds - secondsLeft) / cooldownSeconds) * 100));

  return (
    <div
      ref={vaultRef}
      className={styles.vaultContainer}
      data-solution-vault-id={normKey}
      data-solution-vault-status={status}
      aria-expanded={status === 'unlocked'}
    >
      {/* Vault Header Bar */}
      <div className={styles.header}>
        <div className={styles.headerTitle}>
          <span className={styles.lockIcon} aria-hidden="true">
            {status === 'unlocked' ? '🔓' : '🔐'}
          </span>
          <div>
            <h3>Official Solution Vault — Module {displayModule}</h3>
            <p className={styles.subtitle}>
              {status === 'unlocked'
                ? 'Reference Architecture & Full Implementation'
                : 'Locked Challenge — Active Pedagogical Socratic Gate'}
            </p>
          </div>
        </div>
        {status === 'unlocked' && !isInstructor && (
          <button
            onClick={handleRelock}
            className={styles.relockBtn}
            title="Relock solution to test knowledge again"
            aria-label="Relock solution vault"
          >
            🔒 Relock Vault
          </button>
        )}
      </div>

      {/* Main Vault Content */}
      <div className={styles.body} id="solution-vault-content">
        {/* Step 1: Sequential Comprehension Questions */}
        {status === 'quiz' && (
          <div className={styles.quizBox}>
            <div className={styles.quizProgress}>
              <span>
                Step 1/3: Question {currentQuizIndex + 1} of {resolvedQuestions.length}
              </span>
              <div className={styles.progressBar} role="progressbar" aria-valuenow={currentQuizIndex + 1} aria-valuemin={1} aria-valuemax={resolvedQuestions.length}>
                <div
                  className={styles.progressFill}
                  style={{
                    width: `${((currentQuizIndex + 1) / resolvedQuestions.length) * 100}%`,
                  }}
                />
              </div>
            </div>

            <h4 className={styles.questionText}>{currentQ.question}</h4>

            <div className={styles.optionsList} role="radiogroup" aria-label={currentQ.question}>
              {currentDisplayOptions.map((opt, idx) => {
                const isSelected = selectedOptionId === opt.id;
                let btnClass = styles.optionBtn;

                if (isSelected) {
                  btnClass += isQuizCorrect
                    ? ` ${styles.correct}`
                    : ` ${styles.incorrect}`;
                }

                return (
                  <button
                    key={opt.id}
                    className={btnClass}
                    onClick={() => handleOptionSelect(opt.id)}
                    disabled={(quizAnswered && isQuizCorrect) || (quizAnswered && !isQuizCorrect)}
                    role="radio"
                    aria-checked={isSelected}
                    aria-label={`Option ${alphabet[idx]}: ${opt.text}`}
                  >
                    <span className={styles.optionLetter}>
                      {alphabet[idx]}
                    </span>
                    <span className={styles.optionContent}>{opt.text}</span>
                  </button>
                );
              })}
            </div>

            {/* Socratic Feedback on Wrong Answer (Zero Spoiler) */}
            {quizAnswered && !isQuizCorrect && (
              <div
                className={styles.socraticBox}
                role="status"
                aria-live="polite"
              >
                <p className={styles.socraticTitle}>
                  <span>🤔</span> Socratic Feedback
                </p>
                <div className={styles.socraticText}>
                  <p>
                    That option is not quite right. Review the architectural rationale:
                  </p>
                  {currentQ.hint && (
                    <div className={styles.socraticHintLine}>
                      <strong>Architectural Hint:</strong> {currentQ.hint}
                    </div>
                  )}
                </div>
                <div style={{ marginTop: '0.85rem' }}>
                  <button
                    type="button"
                    onClick={handleRetryQuestion}
                    disabled={cooldownRemaining > 0}
                    className={styles.retryBtn}
                  >
                    {cooldownRemaining > 0
                      ? `⏳ Reflect (${cooldownRemaining}s)...`
                      : '↺ Try Another Answer (Shuffled)'}
                  </button>
                </div>
              </div>
            )}

            {quizAnswered && isQuizCorrect && (
              <div
                className={styles.correctBanner}
                role="status"
                aria-live="polite"
              >
                ✅ Excellent comprehension! Advancing to the next step...
              </div>
            )}
          </div>
        )}

        {/* Step 2: Python Terminal Challenge Gate */}
        {status === 'python_gate' && (
          <div className={styles.pythonGateBox}>
            <div className={styles.gateBadge}>
              ✅ All {resolvedQuestions.length} comprehension checks passed!
            </div>
            <h4>Step 2/3: Verify Local Environment via Python Terminal</h4>
            <p className={styles.gateDesc}>
              Execute this deterministic session command in your project terminal to generate your Module {displayModule} verification key:
            </p>

            <div className={styles.codeBox}>
              <code>{challenge.command}</code>
              <button onClick={handleCopy} className={styles.copyBtn} aria-label="Copy verification command">
                {copied ? '✓ Copied' : '📋 Copy Command'}
              </button>
            </div>

            <form onSubmit={handleTokenSubmit} className={styles.tokenForm}>
              <label htmlFor="token-input" className={styles.inputLabel}>
                Enter Generated 8-Character Key:
              </label>
              <div className={styles.inputRow}>
                <input
                  id="token-input"
                  type="text"
                  maxLength={8}
                  placeholder="e.g. 39d16e4c"
                  value={inputToken}
                  onChange={(e) => setInputToken(e.target.value)}
                  className={styles.keyInput}
                  aria-describedby={tokenError ? "token-error-msg" : undefined}
                />
                <button type="submit" className={styles.unlockBtn}>
                  🔓 Submit Token
                </button>
              </div>
              {tokenError && (
                <div
                  id="token-error-msg"
                  className={styles.errorMsg}
                  role="alert"
                  aria-live="assertive"
                >
                  {tokenError}
                </div>
              )}
            </form>
          </div>
        )}

        {/* Step 3: Intentional Cooldown Timer */}
        {status === 'cooldown' && (
          <div className={styles.cooldownBox} role="status" aria-live="polite">
            <div className={styles.timerRing}>{secondsLeft}s</div>
            <div className={styles.cooldownHeading}>
              ⏳ Intentional Mindfulness Cooldown Active
            </div>
            <div className={styles.progressBarTrack} role="progressbar" aria-valuenow={Math.round(progressPercent)} aria-valuemin={0} aria-valuemax={100}>
              <div
                className={styles.progressBarFill}
                style={{ width: `${progressPercent}%` }}
              />
            </div>
            <div className={styles.mindfulTip}>
              {activeTips[tipIndex] || MINDFULNESS_TIPS_POOL[0]}
            </div>
          </div>
        )}

        {/* Step 4: Unlocked Inline Solution (excluded from search-index via ignoreCssSelectors while keeping MDX TOC anchors valid) */}
        <div
          className={styles.unlockedBox}
          hidden={status !== 'unlocked'}
          aria-hidden={status !== 'unlocked'}
          style={{
            display: status === 'unlocked' ? 'block' : 'none',
            contentVisibility: status === 'unlocked' ? 'visible' : 'hidden',
          }}
        >
          <div className={styles.unlockedHeader}>
            <div className={styles.unlockedTitle}>
              <span>✨ [ACCESS GRANTED] Solution Vault Unlocked</span>
            </div>
          </div>
          <p className={styles.unlockedSubtext}>
            Congratulations on completing all checks and the terminal challenge! Here is the official reference walkthrough and architecture review:
          </p>

          {docKey && (
            <div className={styles.completionBanner}>
              <div className={styles.completionBannerLeft}>
                <span className={styles.completionIcon} aria-hidden="true">
                  {isLabCompleted ? '🏆' : '🎉'}
                </span>
                <div>
                  <div className={styles.completionTitle}>
                    {isLabCompleted
                      ? 'Challenge Lab Completed!'
                      : 'Challenge Lab Unlocked!'}
                  </div>
                  <div className={styles.completionSubtext}>
                    {isLabCompleted
                      ? 'This lab is recorded as completed in your Learning Portfolio.'
                      : 'Record this lab as completed in your study plan?'}
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() =>
                  isLabCompleted
                    ? markDocComplete(docKey, false)
                    : markDocComplete(docKey, true)
                }
                className={
                  isLabCompleted ? styles.completedBtn : styles.markCompleteBtn
                }
                aria-label="Record lab completion progress"
              >
                {isLabCompleted ? '✓ Completed (Undo)' : '✓ Mark as Complete'}
              </button>
            </div>
          )}

          <div className={styles.inlineSolution}>
            {children}
          </div>
        </div>
      </div>
    </div>
  );
}
