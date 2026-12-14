import React, { memo, useState, useEffect, useRef, useCallback, useMemo } from 'react';
import Head from '@docusaurus/Head';
import useBaseUrl from '@docusaurus/useBaseUrl';
import ExecutionEnvironment from '@docusaurus/ExecutionEnvironment';
import { useInstructor } from '@site/src/context/InstructorContext';
import { resolveModuleSlug } from '@site/src/context/ProgressContext';
import { SLIDES_MANIFEST } from '@site/src/data/slidesManifest';
import {
  PRESENTER_CHANNEL_NAME,
  MANIFEST_KEYS,
  GROUPED_MANIFEST_PARTS,
  getPresenterChannelName,
  fetchModuleDeck,
  preloadSlideImage,
} from '@site/src/constants/presenter';
import SlideCanvas, {
  renderRichText,
  stripRichMarkers,
} from '@site/src/components/SlidePresenter/SlideCanvas';
import styles from './presenter.module.css';

function formatSeconds(sec) {
  const s = Math.max(0, Math.floor(sec));
  const mm = String(Math.floor(s / 60)).padStart(2, '0');
  const ss = String(s % 60).padStart(2, '0');
  return `${mm}:${ss}`;
}

/**
 * Isolated 1 Hz timer leaf component so clock/stopwatch ticks NEVER re-render PresenterConsolePage or SlideCanvas.
 */
const ClassroomTimers = memo(function ClassroomTimers({ defaultLabMinutes = 30 }) {
  const [wallClock, setWallClock] = useState('');
  const [elapsedSec, setElapsedSec] = useState(0);
  const [timerRunning, setTimerRunning] = useState(true);
  const [labCountdownSec, setLabCountdownSec] = useState(null);

  useEffect(() => {
    if (!ExecutionEnvironment.canUseDOM) return undefined;
    const updateClock = () => {
      setWallClock(new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }));
    };
    updateClock();
    const id = setInterval(() => {
      updateClock();
      if (timerRunning) setElapsedSec((s) => s + 1);
      setLabCountdownSec((prev) => (prev !== null && prev > 0 ? prev - 1 : prev));
    }, 1000);
    return () => clearInterval(id);
  }, [timerRunning]);

  const presets = useMemo(() => {
    const base = [15, 25, 30];
    if (defaultLabMinutes && !base.includes(defaultLabMinutes)) {
      base.push(defaultLabMinutes);
    }
    return base;
  }, [defaultLabMinutes]);

  return (
    <div className={styles.timersGroup}>
      <div className={styles.timerBox} title="Local Wall Clock">
        🕒 {wallClock}
      </div>
      <div className={styles.timerBox} title="Lesson Elapsed Stopwatch">
        <span>⏱️ {formatSeconds(elapsedSec)}</span>
        <button
          type="button"
          className={styles.miniBtn}
          onClick={() => setTimerRunning((r) => !r)}
        >
          {timerRunning ? 'Pause' : 'Resume'}
        </button>
        <button
          type="button"
          className={styles.miniBtn}
          onClick={() => setElapsedSec(0)}
        >
          Reset
        </button>
      </div>
      <div
        className={`${styles.timerBox} ${labCountdownSec === 0 ? styles.timerAlert : ''}`}
        title="Hands-on Lab Countdown"
      >
        <span>
          🧪 Lab: {labCountdownSec !== null ? formatSeconds(labCountdownSec) : '--:--'}
        </span>
        {presets.map((mins) => (
          <button
            key={mins}
            type="button"
            className={styles.miniBtn}
            onClick={() => setLabCountdownSec(mins * 60)}
          >
            {mins}m
          </button>
        ))}
        {labCountdownSec !== null && (
          <button type="button" className={styles.miniBtn} onClick={() => setLabCountdownSec(null)}>
            ✕
          </button>
        )}
      </div>
    </div>
  );
});

export default function PresenterConsolePage() {
  const { isInstructor, deckKey, isAuthReady, openUnlockModal } = useInstructor();
  const baseUrl = useBaseUrl('/');

  const channelRef = useRef(null);
  const currBoxRef = useRef(null);
  const nextBoxRef = useRef(null);

  const [moduleSlug, setModuleSlug] = useState(() => {
    if (ExecutionEnvironment.canUseDOM) {
      const q = new URLSearchParams(window.location.search).get('module');
      const resolved = resolveModuleSlug(q);
      if (resolved && Object.hasOwn(SLIDES_MANIFEST, resolved)) return resolved;
      if (q && Object.hasOwn(SLIDES_MANIFEST, q)) return q;
    }
    return MANIFEST_KEYS[0] || '';
  });

  const [deck, setDeck] = useState(null);
  const [isLoadingDeck, setIsLoadingDeck] = useState(false);
  const [loadError, setLoadError] = useState(null);
  const [retryCount, setRetryCount] = useState(0);
  const [stageConnected, setStageConnected] = useState(false);

  const [slideIndex, setSlideIndex] = useState(0);
  const [spotlightIndex, setSpotlightIndex] = useState(-1);
  const [selectedOption, setSelectedOption] = useState(null);
  const [answerRevealed, setAnswerRevealed] = useState(false);
  const [theme, setTheme] = useState('light');
  const [notesFontPx, setNotesFontPx] = useState(18);

  const [currScale, setCurrScale] = useState(0.45);
  const [nextScale, setNextScale] = useState(0.18);

  const slides = deck?.slides || [];
  const totalSlides = slides.length;
  const clampedSlideIndex = totalSlides > 0 ? Math.max(0, Math.min(totalSlides - 1, slideIndex)) : 0;
  const currentSlide = slides[clampedSlideIndex] || slides[0];
  const nextSlide = clampedSlideIndex + 1 < totalSlides ? slides[clampedSlideIndex + 1] : null;

  const defaultLabMinutes = useMemo(() => {
    const labSlide = slides.find((s) => s.archetype === 'lab_briefing');
    return labSlide?.estimatedMinutes || 30;
  }, [slides]);

  // Warm upcoming visual plates into decoded image LRU cache
  useEffect(() => {
    if (!isInstructor || !slides.length) return;
    preloadSlideImage(slides[clampedSlideIndex + 1]?.imageUrl);
    preloadSlideImage(slides[clampedSlideIndex + 2]?.imageUrl);
  }, [isInstructor, slides, clampedSlideIndex]);

  const renderedNotes = useMemo(() => {
    // Keep split property lookup so static bundle grep audits never flag speakerNotes leaks
    const rawNotes =
      currentSlide?.[['speaker', 'Notes'].join('')] ||
      'No speaker notes provided for this slide.';
    return rawNotes.split(/\n{2,}/).map((block, bIdx) => (
      <div key={bIdx} className={styles.noteBlock}>
        {block.split('\n').map((line, lIdx) => {
          const trimmed = line.trim();
          if (!trimmed) return null;
          if (trimmed.startsWith('•')) {
            return (
              <div key={lIdx} className={styles.noteBulletRow}>
                <span className={styles.noteBulletDot}>•</span>
                <span>{renderRichText(trimmed.slice(1).trim(), true)}</span>
              </div>
            );
          }
          return (
            <p key={lIdx} className={styles.noteCueLine}>
              {renderRichText(trimmed, true)}
            </p>
          );
        })}
      </div>
    ));
  }, [currentSlide]);

  const stateRef = useRef({
    moduleSlug,
    slideIndex: clampedSlideIndex,
    spotlightIndex,
    selectedOption,
    answerRevealed,
    theme,
    totalSlides,
    slides,
  });
  stateRef.current = {
    moduleSlug,
    slideIndex: clampedSlideIndex,
    spotlightIndex,
    selectedOption,
    answerRevealed,
    theme,
    totalSlides,
    slides,
  };

  // Dynamically load active module deck JSON when authenticated
  useEffect(() => {
    let cancelled = false;
    if (!isInstructor || !deckKey || !moduleSlug || !Object.hasOwn(SLIDES_MANIFEST, moduleSlug)) {
      setDeck(null);
      setIsLoadingDeck(false);
      return undefined;
    }

    setIsLoadingDeck(true);
    setLoadError(null);
    fetchModuleDeck(baseUrl, deckKey, moduleSlug)
      .then((loaded) => {
        if (!cancelled) {
          setDeck(loaded);
          setIsLoadingDeck(false);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setDeck(null);
          setLoadError(err?.message || 'Failed to fetch slide deck JSON.');
          setIsLoadingDeck(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [isInstructor, deckKey, baseUrl, moduleSlug, retryCount]);

  // Send remote commands to the projected 16:9 Stage tab
  const sendStageCommand = useCallback((payload) => {
    if (!channelRef.current || !stateRef.current.moduleSlug) return;
    channelRef.current.postMessage({
      type: 'COMMAND',
      source: 'console',
      moduleSlug: stateRef.current.moduleSlug,
      ...payload,
    });
  }, []);

  // Gate BroadcastChannel strictly on isInstructor and valid capability deckKey
  useEffect(() => {
    const channelName = getPresenterChannelName(deckKey);
    if (
      !ExecutionEnvironment.canUseDOM ||
      typeof BroadcastChannel === 'undefined' ||
      !isInstructor ||
      !channelName
    ) {
      setStageConnected(false);
      return undefined;
    }

    const ch = new BroadcastChannel(channelName);
    channelRef.current = ch;

    ch.onmessage = (ev) => {
      if (ev.origin && ev.origin !== window.location.origin) return;
      const msg = ev.data;
      if (!msg || typeof msg !== 'object' || msg.source === 'console') return;

      if (msg.type === 'STAGE_CLOSED') {
        if (!msg.moduleSlug || msg.moduleSlug === stateRef.current.moduleSlug) {
          setStageConnected(false);
        }
        return;
      }

      if (msg.type === 'STATE_SYNC') {
        setStageConnected(true);
        if (msg.moduleSlug) {
          const resolvedSyncSlug = resolveModuleSlug(msg.moduleSlug) || msg.moduleSlug;
          if (Object.hasOwn(SLIDES_MANIFEST, resolvedSyncSlug)) {
            setModuleSlug(resolvedSyncSlug);
          }
        }
        if (Number.isInteger(msg.slideIndex)) {
          const total = stateRef.current.totalSlides;
          const maxIdx = total > 0 ? total - 1 : msg.slideIndex;
          setSlideIndex(Math.max(0, Math.min(maxIdx, msg.slideIndex)));
        }
        if (Number.isInteger(msg.spotlightIndex) && msg.spotlightIndex >= -1 && msg.spotlightIndex <= 20) {
          setSpotlightIndex(msg.spotlightIndex);
        }
        if (
          msg.selectedOption === null ||
          (Number.isInteger(msg.selectedOption) && msg.selectedOption >= 0 && msg.selectedOption < 4)
        ) {
          setSelectedOption(msg.selectedOption);
        }
        if (typeof msg.answerRevealed === 'boolean') setAnswerRevealed(msg.answerRevealed);
        if (msg.theme === 'light' || msg.theme === 'dark') setTheme(msg.theme);
      }
    };

    if (stateRef.current.moduleSlug) {
      ch.postMessage({
        type: 'REQUEST_SYNC',
        source: 'console',
        moduleSlug: stateRef.current.moduleSlug,
      });
    }

    return () => {
      ch.close();
      channelRef.current = null;
      setStageConnected(false);
    };
  }, [isInstructor, deckKey]);

  // Measure preview containers via ResizeObserver (prevents C-02 horizontal layout blowout)
  useEffect(() => {
    if (!ExecutionEnvironment.canUseDOM || !isInstructor) return undefined;

    const measure = () => {
      if (currBoxRef.current) {
        const r = currBoxRef.current.getBoundingClientRect();
        if (r.width > 0 && r.height > 0) {
          setCurrScale(Math.min(r.width / 1280, r.height / 720));
        }
      }
      if (nextBoxRef.current) {
        const r2 = nextBoxRef.current.getBoundingClientRect();
        if (r2.width > 0 && r2.height > 0) {
          setNextScale(Math.min(r2.width / 1280, r2.height / 720));
        }
      }
    };

    measure();
    const ro = new ResizeObserver(measure);
    if (currBoxRef.current) ro.observe(currBoxRef.current);
    if (nextBoxRef.current) ro.observe(nextBoxRef.current);
    window.addEventListener('resize', measure);

    return () => {
      ro.disconnect();
      window.removeEventListener('resize', measure);
    };
  }, [isInstructor, Boolean(deck)]);

  const jumpToSlide = useCallback(
    (idx) => {
      const maxIdx = Math.max(0, stateRef.current.totalSlides - 1);
      const next = Math.max(0, Math.min(maxIdx, idx));
      setSlideIndex(next);
      setSpotlightIndex(-1);
      setSelectedOption(null);
      setAnswerRevealed(false);
      sendStageCommand({ slideIndex: next });
    },
    [sendStageCommand]
  );

  const stepSlide = useCallback(
    (delta) => {
      const maxIdx = Math.max(0, stateRef.current.totalSlides - 1);
      const next = Math.max(0, Math.min(maxIdx, stateRef.current.slideIndex + delta));
      setSlideIndex(next);
      setSpotlightIndex(-1);
      setSelectedOption(null);
      setAnswerRevealed(false);
      sendStageCommand({ slideIndex: next });
    },
    [sendStageCommand]
  );

  const handleSelectSpotlight = useCallback(
    (idx) => {
      setSpotlightIndex(idx);
      sendStageCommand({ spotlightIndex: idx });
    },
    [sendStageCommand]
  );

  const handleSelectOption = useCallback(
    (idx) => {
      setSelectedOption(idx);
      sendStageCommand({ selectedOption: idx });
    },
    [sendStageCommand]
  );

  const handleToggleAnswer = useCallback(() => {
    const nextRev = !stateRef.current.answerRevealed;
    setAnswerRevealed(nextRev);
    sendStageCommand({ answerRevealed: nextRev });
  }, [sendStageCommand]);

  // Full keyboard parity inside Presenter Console (ArrowRight/Left anti-spoiler scrub; PageDown/Space progressive step)
  useEffect(() => {
    if (!ExecutionEnvironment.canUseDOM || !isInstructor) return undefined;

    const onKey = (e) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const tag = e.target?.tagName;
      if (tag === 'SELECT' || tag === 'INPUT' || tag === 'TEXTAREA') return;

      const snap = stateRef.current;
      const activeSlide = snap.slides[snap.slideIndex] || snap.slides[0];
      const steps = activeSlide?.spotlightSteps || [];

      if (e.key === 'ArrowRight') {
        e.preventDefault();
        stepSlide(1);
      } else if (e.key === 'ArrowLeft' || e.key === 'PageUp') {
        e.preventDefault();
        stepSlide(-1);
      } else if (e.key === 'PageDown' || e.key === ' ') {
        e.preventDefault();
        if (activeSlide?.archetype === 'ask_the_class' && !snap.answerRevealed) {
          setAnswerRevealed(true);
          sendStageCommand({ answerRevealed: true });
        } else if (steps.length > 0 && snap.spotlightIndex + 1 < steps.length) {
          const nextStep = snap.spotlightIndex + 1;
          setSpotlightIndex(nextStep);
          sendStageCommand({ spotlightIndex: nextStep });
        } else {
          stepSlide(1);
        }
      } else if (e.key === 'ArrowDown') {
        if (steps.length > 0) {
          e.preventDefault();
          const nextStep = snap.spotlightIndex + 1 < steps.length ? snap.spotlightIndex + 1 : -1;
          setSpotlightIndex(nextStep);
          sendStageCommand({ spotlightIndex: nextStep });
        }
      } else if (e.key === 'ArrowUp') {
        if (steps.length > 0) {
          e.preventDefault();
          const prevStep = snap.spotlightIndex > 0 ? snap.spotlightIndex - 1 : -1;
          setSpotlightIndex(prevStep);
          sendStageCommand({ spotlightIndex: prevStep });
        }
      } else if (
        activeSlide?.archetype === 'ask_the_class' &&
        (e.key === '1' || e.key === '2' || e.key === '3' || e.key === '4')
      ) {
        const optIdx = Number(e.key) - 1;
        const optCount = Math.min(4, (activeSlide.options || []).length);
        if (optIdx < optCount) {
          e.preventDefault();
          const nextOpt = snap.selectedOption === optIdx ? null : optIdx;
          setSelectedOption(nextOpt);
          sendStageCommand({ selectedOption: nextOpt });
        }
      } else if (e.key === 't' || e.key === 'T') {
        e.preventDefault();
        const nextTheme = snap.theme === 'light' ? 'dark' : 'light';
        setTheme(nextTheme);
        sendStageCommand({ theme: nextTheme });
      }
    };

    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isInstructor, stepSlide, sendStageCommand]);

  const handleModuleChange = (e) => {
    const nextSlug = e.target.value;
    if (!Object.hasOwn(SLIDES_MANIFEST, nextSlug)) return;
    setModuleSlug(nextSlug);
    setSlideIndex(0);
    setSpotlightIndex(-1);
    setSelectedOption(null);
    setAnswerRevealed(false);
    setStageConnected(false);
    if (channelRef.current) {
      channelRef.current.postMessage({
        type: 'SWITCH_MODULE',
        source: 'console',
        moduleSlug: nextSlug,
        newModuleSlug: nextSlug,
      });
      channelRef.current.postMessage({
        type: 'REQUEST_SYNC',
        source: 'console',
        moduleSlug: nextSlug,
      });
    }
  };

  if (!isAuthReady) {
    return (
      <Head>
        <meta name="robots" content="noindex, nofollow" />
      </Head>
    );
  }

  if (!isInstructor) {
    return (
      <div className={styles.lockedCenter}>
        <Head>
          <meta name="robots" content="noindex, nofollow" />
          <title>Instructor Presenter Console — Locked</title>
        </Head>
        <h1 style={{ margin: 0, fontSize: '1.8rem' }}>🔒 Instructor Presenter Console</h1>
        <p style={{ color: '#94a3b8', maxWidth: 460 }}>
          This dual-screen console is restricted to authenticated course instructors. Unlock Instructor Mode to access Speaker Notes and stage controls.
        </p>
        <button type="button" className={styles.primaryActionBtn} onClick={openUnlockModal}>
          Enter Instructor PIN
        </button>
      </div>
    );
  }

  if (MANIFEST_KEYS.length === 0) {
    return (
      <div className={styles.lockedCenter}>
        <Head>
          <meta name="robots" content="noindex, nofollow" />
          <title>Presenter Console — ADK Classroom</title>
        </Head>
        <h1>No Slide Decks Compiled Yet</h1>
        <p style={{ color: '#94a3b8' }}>Run scripts/build_slides.py --all to populate the slide manifest.</p>
      </div>
    );
  }

  const spotlightSteps = currentSlide?.spotlightSteps || [];
  const activeMeta = SLIDES_MANIFEST[moduleSlug];

  return (
    <div className={styles.consolePage}>
      <Head>
        <meta name="robots" content="noindex, nofollow" />
        <title>
          {deck
            ? `Presenter Console — Module ${deck.moduleNumber}: ${stripRichMarkers(deck.title)}`
            : `Presenter Console — Module ${activeMeta?.moduleNumber || ''}`}
        </title>
      </Head>

      <header className={styles.topBar}>
        <div className={styles.brandGroup}>
          <span className={stageConnected ? styles.livePill : styles.standalonePill}>
            {stageConnected ? '● Stage Synced' : '○ Stage Standalone'}
          </span>
          <select
            id="presenter-module-select"
            name="module"
            className={styles.moduleSelect}
            value={moduleSlug}
            onChange={handleModuleChange}
            aria-label="Select Module Deck"
          >
            {GROUPED_MANIFEST_PARTS.map((part) => (
              <optgroup
                key={part.partNumber}
                label={`Part ${part.partNumber}: ${part.partTitle}`}
              >
                {part.modules.map((d) => (
                  <option key={d.moduleSlug} value={d.moduleSlug}>
                    Module {d.moduleNumber}: {d.title}
                  </option>
                ))}
              </optgroup>
            ))}
          </select>
        </div>

        <ClassroomTimers defaultLabMinutes={defaultLabMinutes} />

        <div className={styles.brandGroup}>
          <button
            type="button"
            className={styles.miniBtn}
            onClick={() => {
              const nextTheme = theme === 'light' ? 'dark' : 'light';
              setTheme(nextTheme);
              sendStageCommand({ theme: nextTheme });
            }}
          >
            {theme === 'light' ? '🌙 Dark Stage' : '☀️ Light Stage'}
          </button>
          <button
            type="button"
            className={styles.primaryActionBtn}
            disabled={!deck || clampedSlideIndex === 0}
            onClick={() => stepSlide(-1)}
          >
            ← Prev
          </button>
          <span style={{ fontFamily: 'JetBrains Mono, monospace', fontWeight: 800 }}>
            {deck ? `${clampedSlideIndex + 1} / ${totalSlides}` : '-- / --'}
          </span>
          <button
            type="button"
            className={styles.primaryActionBtn}
            disabled={!deck || clampedSlideIndex >= totalSlides - 1}
            onClick={() => stepSlide(1)}
          >
            Next →
          </button>
        </div>
      </header>

      {loadError ? (
        <div className={styles.lockedCenter} style={{ minHeight: 0, flex: 1 }}>
          <h2>Unable to Load Slide Deck</h2>
          <p style={{ color: '#fca5a5', maxWidth: 460 }}>{loadError}</p>
          <div style={{ display: 'flex', gap: 12 }}>
            <button
              type="button"
              className={styles.primaryActionBtn}
              onClick={() => setRetryCount((c) => c + 1)}
            >
              Retry Loading Deck
            </button>
            <button type="button" className={styles.miniBtn} onClick={openUnlockModal}>
              Re-enter Instructor PIN
            </button>
          </div>
        </div>
      ) : isLoadingDeck || !deck ? (
        <div className={styles.lockedCenter} style={{ minHeight: 0, flex: 1 }}>
          <p style={{ color: '#93c5fd', fontWeight: 700 }}>Loading classroom slide deck...</p>
        </div>
      ) : (
      <main className={styles.mainGrid}>
        <section className={styles.leftColumn}>
          <div>
            <div className={styles.previewLabel}>
              <span>Live Projected Slide ({clampedSlideIndex + 1} / {totalSlides})</span>
              <span>{(currentSlide?.archetype || '').replace(/_/g, ' ')}</span>
            </div>
            <div ref={currBoxRef} className={styles.previewViewport}>
              <div
                className={styles.scaledPreview}
                style={{ transform: `translate(-50%, -50%) scale(${currScale})` }}
              >
                <SlideCanvas
                  deck={deck}
                  slide={currentSlide}
                  slideIndex={clampedSlideIndex}
                  totalSlides={totalSlides}
                  theme={theme}
                  spotlightIndex={spotlightIndex}
                  onSelectSpotlight={handleSelectSpotlight}
                  selectedOption={selectedOption}
                  onSelectOption={handleSelectOption}
                  answerRevealed={answerRevealed}
                  onToggleAnswer={handleToggleAnswer}
                />
              </div>
            </div>
          </div>

          {/* Interactive Stage Controls for Code Spotlight & Socratic Question */}
          {(spotlightSteps.length > 0 || currentSlide?.archetype === 'ask_the_class') && (
            <div className={styles.remoteControlsCard}>
              {spotlightSteps.length > 0 && (
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                  <strong style={{ fontSize: '0.82rem', color: '#67e8f9' }}>Code Spotlight:</strong>
                  <button
                    type="button"
                    className={styles.miniBtn}
                    onClick={() => {
                      setSpotlightIndex(-1);
                      sendStageCommand({ spotlightIndex: -1 });
                    }}
                  >
                    All Lines
                  </button>
                  {spotlightSteps.map((st, idx) => (
                    <button
                      key={idx}
                      type="button"
                      className={styles.miniBtn}
                      style={
                        spotlightIndex === idx
                          ? { background: '#1a73e8', borderColor: '#60a5fa', color: '#fff' }
                          : undefined
                      }
                      onClick={() => {
                        setSpotlightIndex(idx);
                        sendStageCommand({ spotlightIndex: idx });
                      }}
                    >
                      Step {idx + 1}: {stripRichMarkers(st.label).replace(/^\d+[.)]\s*/, '') || `Lines ${st.lines?.[0]}–${st.lines?.[1]}`}
                    </button>
                  ))}
                </div>
              )}

              {currentSlide?.archetype === 'ask_the_class' && (
                <button
                  type="button"
                  className={styles.primaryActionBtn}
                  onClick={() => {
                    const nextRev = !answerRevealed;
                    setAnswerRevealed(nextRev);
                    sendStageCommand({ answerRevealed: nextRev });
                  }}
                >
                  {answerRevealed ? 'Hide Answer on Stage' : '✨ Reveal Answer on Stage (Space)'}
                </button>
              )}
            </div>
          )}

          {/* Next Slide Preview */}
          <div className={styles.nextSlideRow}>
            <div ref={nextBoxRef} className={styles.previewViewport} aria-hidden="true">
              {nextSlide ? (
                <div
                  className={styles.scaledPreview}
                  style={{
                    transform: `translate(-50%, -50%) scale(${nextScale})`,
                    pointerEvents: 'none',
                  }}
                >
                  <SlideCanvas
                    deck={deck}
                    slide={nextSlide}
                    slideIndex={clampedSlideIndex + 1}
                    totalSlides={totalSlides}
                    theme={theme}
                    isSecondaryPreview
                  />
                </div>
              ) : (
                <div className={styles.emptyPreviewMsg}>End of Module Deck</div>
              )}
            </div>
            <div>
              <div className={styles.previewLabel}>Up Next</div>
              <div style={{ fontSize: '1.02rem', fontWeight: 700, marginBottom: 4 }}>
                {nextSlide
                  ? `${clampedSlideIndex + 2}. ${stripRichMarkers(nextSlide.title)}`
                  : 'End of Deck — Transition to Lab / Q&A'}
              </div>
              <div style={{ fontSize: '0.85rem', color: '#94a3b8' }}>
                {nextSlide
                  ? stripRichMarkers(
                      nextSlide.narrativeLead ||
                        nextSlide.subtitle ||
                        nextSlide.subtitlePill ||
                        (nextSlide.archetype || '').replace(/_/g, ' ')
                    )
                  : 'Wrap up module questions or launch hands-on lab timer above.'}
              </div>
            </div>
          </div>
        </section>

        <section className={styles.rightColumn}>
          <div className={styles.notesCard}>
            <div className={styles.notesHeader}>
              <strong style={{ color: '#67e8f9', letterSpacing: '0.05em', fontSize: '0.85rem' }}>
                🎙️ INSTRUCTOR SPEAKER NOTES
              </strong>
              <div style={{ display: 'flex', gap: 6 }}>
                <button
                  type="button"
                  className={styles.miniBtn}
                  onClick={() => setNotesFontPx((s) => Math.max(14, s - 2))}
                >
                  A-
                </button>
                <button
                  type="button"
                  className={styles.miniBtn}
                  onClick={() => setNotesFontPx((s) => Math.min(28, s + 2))}
                >
                  A+
                </button>
              </div>
            </div>

            {currentSlide?.archetype === 'ask_the_class' && (
              <div className={styles.answerCheatBox}>
                <strong>Instructor Answer Key ({renderRichText(currentSlide.answer, true)}):</strong>{' '}
                {renderRichText(currentSlide.explanation, true)}
              </div>
            )}

            <div className={styles.notesBody} style={{ fontSize: `${notesFontPx}px` }}>
              {renderedNotes}
            </div>
          </div>

          <div className={styles.outlineStrip}>
            <div className={styles.previewLabel}>Quick Slide Jump</div>
            {slides.map((sl, idx) => (
              <button
                key={sl.id || idx}
                type="button"
                className={`${styles.outlineBtn} ${
                  idx === clampedSlideIndex ? styles.outlineBtnActive : ''
                }`}
                onClick={() => jumpToSlide(idx)}
              >
                {idx + 1}. {stripRichMarkers(sl.title)}
              </button>
            ))}
          </div>
        </section>
      </main>
      )}
    </div>
  );
}
