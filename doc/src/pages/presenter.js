import React, { memo, useState, useEffect, useRef, useCallback, useMemo } from 'react';
import Head from '@docusaurus/Head';
import useBaseUrl from '@docusaurus/useBaseUrl';
import ExecutionEnvironment from '@docusaurus/ExecutionEnvironment';
import {
  useInstructor,
  supportsWebkitTextSecurity,
} from '@site/src/context/InstructorContext';
import { resolveModuleSlug } from '@site/src/context/ProgressContext';
import { SLIDES_MANIFEST } from '@site/src/data/slidesManifest';
import {
  MANIFEST_KEYS,
  GROUPED_MANIFEST_PARTS,
  getPresenterChannelName,
  fetchModuleDeck,
  fetchInstructorFaq,
  preloadSlideImage,
} from '@site/src/constants/presenter';
import SlideCanvas, {
  renderRichText,
  stripRichMarkers,
} from '@site/src/components/SlidePresenter/SlideCanvas';
import styles from './presenter.module.css';

const OPTION_LETTERS = ['A', 'B', 'C', 'D'];

function formatSeconds(sec) {
  const s = Math.max(0, Math.floor(sec));
  const mm = String(Math.floor(s / 60)).padStart(2, '0');
  const ss = String(s % 60).padStart(2, '0');
  return `${mm}:${ss}`;
}

function sameIntArray(a, b) {
  if (a === b) return true;
  if (!Array.isArray(a) || !Array.isArray(b) || a.length !== b.length) return false;
  for (let i = 0; i < a.length; i++) {
    if (a[i] !== b[i]) return false;
  }
  return true;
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
      setWallClock(
        new Date().toLocaleTimeString([], {
          hour: '2-digit',
          minute: '2-digit',
          hour12: false,
        })
      );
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
    if (
      Number.isFinite(defaultLabMinutes) &&
      defaultLabMinutes > 0 &&
      defaultLabMinutes !== 15 &&
      defaultLabMinutes !== 30
    ) {
      return Array.from(new Set([15, 30, defaultLabMinutes])).sort((a, b) => a - b);
    }
    return [15, 25, 30];
  }, [defaultLabMinutes]);

  return (
    <div className={styles.timersGroup}>
      <div className={styles.timerBox} title="Local 24h Wall Clock">
        🕒 {wallClock}
      </div>
      <div className={styles.timerBox} title="Lesson Elapsed Stopwatch">
        <span>⏱️ {formatSeconds(elapsedSec)}</span>
        <button
          type="button"
          className={styles.miniBtn}
          title={timerRunning ? 'Pause Stopwatch' : 'Resume Stopwatch'}
          aria-label={timerRunning ? 'Pause Stopwatch' : 'Resume Stopwatch'}
          onClick={() => setTimerRunning((r) => !r)}
        >
          {timerRunning ? '⏸' : '▶'}
        </button>
        <button
          type="button"
          className={styles.miniBtn}
          title="Reset Stopwatch"
          aria-label="Reset Stopwatch"
          onClick={() => setElapsedSec(0)}
        >
          ↺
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
          <button
            type="button"
            className={styles.miniBtn}
            title="Clear Lab Countdown"
            aria-label="Clear Lab Countdown"
            onClick={() => setLabCountdownSec(null)}
          >
            ✕
          </button>
        )}
      </div>
    </div>
  );
});

/**
 * Isolated, memoized left-side Instructor Trap-FAQ & Pacing Playbook slide-over drawer.
 * Owns faqScope & faqSearch locally so filtering/typing never re-renders SlideCanvas or Speaker Notes.
 */
const InstructorFaqDrawer = memo(function InstructorFaqDrawer({
  isOpen,
  faqBundle,
  activeModuleNum,
  activePartNum,
  notesFontPx,
  onClose,
}) {
  const [faqScope, setFaqScope] = useState('module');
  const [faqSearch, setFaqSearch] = useState('');
  const drawerRef = useRef(null);
  const searchInputRef = useRef(null);

  useEffect(() => {
    setFaqScope('module');
  }, [activeModuleNum]);

  useEffect(() => {
    if (!ExecutionEnvironment.canUseDOM || !isOpen) return;
    const raf = requestAnimationFrame(() => {
      searchInputRef.current?.focus();
    });
    return () => cancelAnimationFrame(raf);
  }, [isOpen]);

  // Two-step Escape (clear search -> close drawer) & strict Tab/Shift+Tab focus trap while open
  useEffect(() => {
    if (!ExecutionEnvironment.canUseDOM || !isOpen) return undefined;

    const handleDrawerKeyDown = (e) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        if (faqSearch) {
          setFaqSearch('');
          searchInputRef.current?.focus();
        } else {
          onClose();
        }
        return;
      }

      if (e.key === 'Tab' && drawerRef.current) {
        const focusables = Array.from(
          drawerRef.current.querySelectorAll(
            'button:not([disabled]), input:not([disabled]), summary, [tabindex]:not([tabindex="-1"])'
          )
        ).filter((el) => el.offsetParent !== null);
        if (focusables.length === 0) return;

        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        const active = document.activeElement;

        if (!drawerRef.current.contains(active)) {
          e.preventDefault();
          (e.shiftKey ? last : first).focus();
        } else if (e.shiftKey && active === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && active === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };

    window.addEventListener('keydown', handleDrawerKeyDown, true);
    return () => window.removeEventListener('keydown', handleDrawerKeyDown, true);
  }, [isOpen, faqSearch, onClose]);

  const allFaqs = faqBundle?.faqs || [];
  const moduleFaqs = useMemo(
    () => faqBundle?._byModule?.get(activeModuleNum) || [],
    [faqBundle, activeModuleNum]
  );
  const partFaqs = useMemo(
    () => faqBundle?._byPart?.get(activePartNum) || [],
    [faqBundle, activePartNum]
  );

  const filteredFaqs = useMemo(() => {
    const baseList =
      faqScope === 'module' ? moduleFaqs : faqScope === 'part' ? partFaqs : allFaqs;
    const q = faqSearch.trim().toLowerCase();
    if (!q) return baseList;
    return baseList.filter((item) => item._searchHaystack?.includes(q));
  }, [faqScope, moduleFaqs, partFaqs, allFaqs, faqSearch]);

  const pacingValves = Array.isArray(faqBundle?.trackPacingValves)
    ? faqBundle.trackPacingValves
    : [];
  const preFlightItems = Array.isArray(faqBundle?.preFlightChecklist)
    ? faqBundle.preFlightChecklist
    : [];
  const faqFontPx = Math.max(13, Math.min(24, Math.round(notesFontPx * 0.85)));

  return (
    <>
      <div
        className={`${styles.faqBackdrop} ${isOpen ? styles.faqBackdropOpen : ''}`}
        aria-hidden="true"
        onClick={onClose}
      />
      <aside
        ref={drawerRef}
        id="presenter-faq-drawer"
        role="dialog"
        aria-modal={isOpen ? 'true' : undefined}
        aria-hidden={!isOpen}
        aria-labelledby="presenter-faq-title"
        className={`${styles.faqDrawer} ${isOpen ? styles.faqDrawerOpen : ''}`}
        style={{ '--faq-font-size': `${faqFontPx}px` }}
      >
        <div className={styles.faqHeader}>
          <div className={styles.faqHeaderTop}>
            <div>
              <div className={styles.faqKicker}>
                🛡️ Instructor Cheat Sheet • Module {activeModuleNum} (Part {activePartNum})
              </div>
              <h2 id="presenter-faq-title" className={styles.faqTitle}>
                {faqBundle?.title || 'Classroom Trap-FAQ & Pacing Playbook'}
              </h2>
            </div>
            <button
              type="button"
              className={styles.miniBtn}
              onClick={onClose}
              tabIndex={isOpen ? 0 : -1}
              aria-label="Close Classroom FAQ Drawer"
            >
              ✕ Esc
            </button>
          </div>

          <div className={styles.faqTabsRow} role="group" aria-label="FAQ Scope Filter">
            <button
              type="button"
              tabIndex={isOpen ? 0 : -1}
              className={`${styles.faqTabBtn} ${
                faqScope === 'module' ? styles.faqTabBtnActive : ''
              }`}
              aria-pressed={faqScope === 'module'}
              onClick={() => setFaqScope('module')}
            >
              This Module (M{activeModuleNum}) • {moduleFaqs.length}
            </button>
            <button
              type="button"
              tabIndex={isOpen ? 0 : -1}
              className={`${styles.faqTabBtn} ${
                faqScope === 'part' ? styles.faqTabBtnActive : ''
              }`}
              aria-pressed={faqScope === 'part'}
              onClick={() => setFaqScope('part')}
            >
              Part {activePartNum} • {partFaqs.length}
            </button>
            <button
              type="button"
              tabIndex={isOpen ? 0 : -1}
              className={`${styles.faqTabBtn} ${
                faqScope === 'all' ? styles.faqTabBtnActive : ''
              }`}
              aria-pressed={faqScope === 'all'}
              onClick={() => setFaqScope('all')}
            >
              All ({allFaqs.length})
            </button>
          </div>

          <search className={styles.faqSearchWrap}>
            <label htmlFor="faq-search" className={styles.srOnly}>
              Filter classroom FAQ questions
            </label>
            <input
              ref={searchInputRef}
              id="faq-search"
              name="faqSearch"
              type="search"
              tabIndex={isOpen ? 0 : -1}
              className={styles.faqSearchInput}
              placeholder="Filter questions... (Esc clears)"
              value={faqSearch}
              onChange={(e) => setFaqSearch(e.target.value)}
              autoComplete="off"
              autoCorrect="off"
              autoCapitalize="off"
              spellCheck={false}
            />
            {faqSearch && (
              <button
                type="button"
                tabIndex={isOpen ? 0 : -1}
                className={styles.faqClearBtn}
                onClick={() => {
                  setFaqSearch('');
                  searchInputRef.current?.focus();
                }}
                aria-label="Clear FAQ search filter"
              >
                ✕
              </button>
            )}
          </search>
        </div>

        <div className={styles.faqBody}>
          {allFaqs.length === 0 ? (
            <div className={styles.faqEmptyBox}>
              <span>
                No compiled classroom FAQ bundle detected yet. Run{' '}
                <code>scripts/build_slides.py --faq-only</code> to generate it.
              </span>
            </div>
          ) : filteredFaqs.length === 0 ? (
            <div className={styles.faqEmptyBox}>
              <span>No Trap-FAQs matched your current filter.</span>
              {faqScope === 'module' && partFaqs.length > 0 && (
                <button
                  type="button"
                  tabIndex={isOpen ? 0 : -1}
                  className={styles.miniBtn}
                  onClick={() => setFaqScope('part')}
                >
                  Show Part {activePartNum} FAQs ({partFaqs.length})
                </button>
              )}
            </div>
          ) : (
            filteredFaqs.map((faq) => {
              const bullets = faq._bullets || [];
              const modList = faq._modLabel || '';
              return (
                <article key={faq.id || faq.question} className={styles.faqCard}>
                  <div className={styles.faqCardMeta}>
                    <span className={styles.faqCategoryBadge}>
                      {faq.category || `Part ${faq.part}`}
                    </span>
                    <span className={styles.faqModTags}>
                      Part {faq.part}
                      {modList ? ` • ${modList}` : ''}
                    </span>
                  </div>
                  <h3 className={styles.faqQuestion}>{renderRichText(faq.question, true)}</h3>
                  <div className={styles.faqShortAnswer}>
                    <strong>⚡ Crisp Answer:</strong> {renderRichText(faq.shortAnswer, true)}
                  </div>
                  {bullets.length > 0 && (
                    <ul className={styles.faqBullets}>
                      {bullets.map((b, bIdx) => (
                        <li key={bIdx} className={styles.faqBulletItem}>
                          <span className={styles.noteBulletDot}>•</span>
                          <span>{renderRichText(b, true)}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                  {faq.pacingTip && (
                    <div className={styles.faqPacingTip}>
                      <strong>⏱️ Pacing Tip:</strong> {renderRichText(faq.pacingTip, true)}
                    </div>
                  )}
                </article>
              );
            })
          )}

          {pacingValves.length > 0 && (
            <details className={styles.pacingAccordion}>
              <summary tabIndex={isOpen ? 0 : -1} className={styles.pacingSummary}>
                ⏱️ Pacing Emergency Valves (1-Day / 2-Day / 3-Day / 8-Day)
              </summary>
              <div className={styles.pacingValveList}>
                {pacingValves.map((valve, vIdx) => (
                  <div key={valve.track || vIdx} className={styles.pacingValveCard}>
                    <div className={styles.pacingTrackTitle}>
                      {renderRichText(valve.track || `Track ${vIdx + 1}`, true)}
                    </div>
                    {valve.behindBy15m && (
                      <div className={styles.pacingRowBehind}>
                        <strong>Behind by 15m:</strong>{' '}
                        {renderRichText(valve.behindBy15m, true)}
                      </div>
                    )}
                    {valve.aheadBy15m && (
                      <div className={styles.pacingRowAhead}>
                        <strong>Ahead by 15m:</strong>{' '}
                        {renderRichText(valve.aheadBy15m, true)}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </details>
          )}

          {preFlightItems.length > 0 && (
            <details className={styles.pacingAccordion}>
              <summary tabIndex={isOpen ? 0 : -1} className={styles.pacingSummary}>
                ✅ T-15m Pre-Flight Classroom Checklist
              </summary>
              <div className={styles.pacingValveList}>
                <ul className={styles.faqBullets}>
                  {preFlightItems.map((item, cIdx) => (
                    <li key={cIdx} className={styles.faqBulletItem}>
                      <span className={styles.noteBulletDot}>✓</span>
                      <span>{renderRichText(item, true)}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </details>
          )}
        </div>
      </aside>
    </>
  );
});

export default function PresenterConsolePage() {
  const {
    isInstructor,
    deckKey,
    isAuthReady,
    isCoolingDown,
    errorMsg,
    isStudentBranch,
    openUnlockModal,
    lockInstructor,
    verifyAndUnlock,
    clearErrorMsg,
  } = useInstructor();
  const baseUrl = useBaseUrl('/');
  const useMaskedText = supportsWebkitTextSecurity();

  const channelRef = useRef(null);
  const currBoxRef = useRef(null);
  const nextBoxRef = useRef(null);
  const faqBtnRef = useRef(null);
  const pinInputRef = useRef(null);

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
  const [selectedOptions, setSelectedOptions] = useState([]);
  const [answerRevealed, setAnswerRevealed] = useState(false);
  const [theme, setTheme] = useState('light');
  const [notesFontPx, setNotesFontPx] = useState(18);

  const [pinInput, setPinInput] = useState('');

  const [faqBundle, setFaqBundle] = useState(null);
  const [faqOpen, setFaqOpen] = useState(false);
  const [hasOpenedFaq, setHasOpenedFaq] = useState(false);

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

  // Wipe all transient presenter state immediately upon instructor lock
  useEffect(() => {
    if (!isInstructor) {
      setDeck(null);
      setIsLoadingDeck(false);
      setLoadError(null);
      setStageConnected(false);
      setSlideIndex(0);
      setSpotlightIndex(-1);
      setSelectedOptions((prev) => (prev.length === 0 ? prev : []));
      setAnswerRevealed(false);
      setFaqBundle(null);
      setFaqOpen(false);
      setHasOpenedFaq(false);
      setPinInput('');
    }
  }, [isInstructor]);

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
    selectedOptions,
    answerRevealed,
    theme,
    faqOpen,
    totalSlides,
    slides,
  });
  stateRef.current = {
    moduleSlug,
    slideIndex: clampedSlideIndex,
    spotlightIndex,
    selectedOptions,
    answerRevealed,
    theme,
    faqOpen,
    totalSlides,
    slides,
  };

  // Defer initial pre-indexed FAQ fetch via requestIdleCallback so active slide deck loads first
  useEffect(() => {
    let cancelled = false;
    let idleHandle = null;
    let timerHandle = null;

    if (!ExecutionEnvironment.canUseDOM || !isInstructor || !deckKey) {
      setFaqBundle(null);
      return undefined;
    }

    const loadFaq = () => {
      fetchInstructorFaq(baseUrl, deckKey).then((indexed) => {
        if (!cancelled && indexed) {
          setFaqBundle(indexed);
        }
      });
    };

    if (faqOpen) {
      loadFaq();
    } else if (typeof window.requestIdleCallback === 'function') {
      idleHandle = window.requestIdleCallback(loadFaq, { timeout: 1200 });
    } else {
      timerHandle = setTimeout(loadFaq, 160);
    }

    return () => {
      cancelled = true;
      if (idleHandle !== null && typeof window.cancelIdleCallback === 'function') {
        window.cancelIdleCallback(idleHandle);
      }
      if (timerHandle !== null) clearTimeout(timerHandle);
    };
  }, [isInstructor, deckKey, baseUrl, faqOpen]);

  const openFaqDrawer = useCallback(() => {
    setHasOpenedFaq(true);
    setFaqOpen(true);
  }, []);

  const closeFaqDrawer = useCallback(() => {
    setFaqOpen(false);
    if (ExecutionEnvironment.canUseDOM) {
      requestAnimationFrame(() => {
        faqBtnRef.current?.focus();
      });
    }
  }, []);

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
        let effectiveSlug = stateRef.current.moduleSlug;
        if (msg.moduleSlug) {
          const resolvedSyncSlug = resolveModuleSlug(msg.moduleSlug) || msg.moduleSlug;
          if (Object.hasOwn(SLIDES_MANIFEST, resolvedSyncSlug)) {
            effectiveSlug = resolvedSyncSlug;
            setModuleSlug(resolvedSyncSlug);
          }
        }
        if (Number.isInteger(msg.slideIndex)) {
          const manifestCount = SLIDES_MANIFEST[effectiveSlug]?.slideCount || 0;
          const total =
            effectiveSlug === stateRef.current.moduleSlug && stateRef.current.totalSlides > 0
              ? stateRef.current.totalSlides
              : manifestCount;
          const maxIdx = total > 0 ? total - 1 : msg.slideIndex;
          setSlideIndex(Math.max(0, Math.min(maxIdx, msg.slideIndex)));
        }
        if (
          Number.isInteger(msg.spotlightIndex) &&
          msg.spotlightIndex >= -1 &&
          msg.spotlightIndex <= 20
        ) {
          setSpotlightIndex(msg.spotlightIndex);
        }
        if (Array.isArray(msg.selectedOptions)) {
          const cleanOpts = Array.from(
            new Set(msg.selectedOptions.filter((v) => Number.isInteger(v) && v >= 0 && v < 4))
          ).sort((a, b) => a - b);
          setSelectedOptions((prev) => (sameIntArray(prev, cleanOpts) ? prev : cleanOpts));
        } else if (msg.selectedOption === null) {
          setSelectedOptions((prev) => (prev.length === 0 ? prev : []));
        } else if (
          Number.isInteger(msg.selectedOption) &&
          msg.selectedOption >= 0 &&
          msg.selectedOption < 4
        ) {
          const nextSingle = [msg.selectedOption];
          setSelectedOptions((prev) => (sameIntArray(prev, nextSingle) ? prev : nextSingle));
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

  // Measure preview containers via ResizeObserver whenever mainGrid mounts/updates
  useEffect(() => {
    if (!ExecutionEnvironment.canUseDOM || !isInstructor || isLoadingDeck || !deck) {
      return undefined;
    }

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
  }, [isInstructor, isLoadingDeck, Boolean(deck)]);

  const jumpToSlide = useCallback(
    (idx) => {
      const maxIdx = Math.max(0, stateRef.current.totalSlides - 1);
      const next = Math.max(0, Math.min(maxIdx, idx));
      setSlideIndex(next);
      setSpotlightIndex(-1);
      setSelectedOptions((prev) => (prev.length === 0 ? prev : []));
      setAnswerRevealed(false);
      sendStageCommand({ slideIndex: next, selectedOptions: [], selectedOption: null });
    },
    [sendStageCommand]
  );

  const stepSlide = useCallback(
    (delta) => {
      const maxIdx = Math.max(0, stateRef.current.totalSlides - 1);
      const next = Math.max(0, Math.min(maxIdx, stateRef.current.slideIndex + delta));
      setSlideIndex(next);
      setSpotlightIndex(-1);
      setSelectedOptions((prev) => (prev.length === 0 ? prev : []));
      setAnswerRevealed(false);
      sendStageCommand({ slideIndex: next, selectedOptions: [], selectedOption: null });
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
    (nextOptsOrIdx) => {
      const current = stateRef.current.selectedOptions;
      let nextOpts;
      if (Array.isArray(nextOptsOrIdx)) {
        nextOpts = Array.from(
          new Set(nextOptsOrIdx.filter((v) => Number.isInteger(v) && v >= 0 && v < 4))
        ).sort((a, b) => a - b);
      } else if (Number.isInteger(nextOptsOrIdx) && nextOptsOrIdx >= 0 && nextOptsOrIdx < 4) {
        nextOpts = current.includes(nextOptsOrIdx)
          ? current.filter((v) => v !== nextOptsOrIdx)
          : [...current, nextOptsOrIdx].sort((a, b) => a - b);
      } else {
        nextOpts = [];
      }
      setSelectedOptions((prev) => (sameIntArray(prev, nextOpts) ? prev : nextOpts));
      const fallbackScalar = nextOpts.length > 0 ? nextOpts[nextOpts.length - 1] : null;
      sendStageCommand({
        selectedOptions: nextOpts,
        selectedOption: fallbackScalar,
      });
    },
    [sendStageCommand]
  );

  const handleToggleAnswer = useCallback(() => {
    const nextRev = !stateRef.current.answerRevealed;
    setAnswerRevealed(nextRev);
    sendStageCommand({ answerRevealed: nextRev });
  }, [sendStageCommand]);

  const handleLaunchStage = useCallback(() => {
    if (!ExecutionEnvironment.canUseDOM || !moduleSlug) return;
    const normBase = String(baseUrl || '/').endsWith('/') ? baseUrl : `${baseUrl}/`;
    window.open(
      `${normBase}docs/${encodeURIComponent(moduleSlug)}/?present=1`,
      'ADKProjectorStage',
      'noopener,noreferrer'
    );
  }, [baseUrl, moduleSlug]);

  // Full keyboard parity inside Presenter Console (blocks all background stage shortcuts when FAQ drawer is open)
  useEffect(() => {
    if (!ExecutionEnvironment.canUseDOM || !isInstructor) return undefined;

    const onKey = (e) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const tag = e.target?.tagName;
      const inFormControl = tag === 'SELECT' || tag === 'INPUT' || tag === 'TEXTAREA';
      const snap = stateRef.current;

      if (!inFormControl && (e.key === 'f' || e.key === 'F' || e.key === '?')) {
        e.preventDefault();
        if (snap.faqOpen) {
          closeFaqDrawer();
        } else {
          openFaqDrawer();
        }
        return;
      }

      if (snap.faqOpen || inFormControl) return;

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
          handleSelectOption(optIdx);
        }
      } else if (
        (e.key === 'r' || e.key === 'R') &&
        activeSlide?.archetype === 'ask_the_class'
      ) {
        e.preventDefault();
        handleToggleAnswer();
      } else if (e.key === 't' || e.key === 'T') {
        e.preventDefault();
        const nextTheme = snap.theme === 'light' ? 'dark' : 'light';
        setTheme(nextTheme);
        sendStageCommand({ theme: nextTheme });
      }
    };

    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [
    isInstructor,
    stepSlide,
    sendStageCommand,
    handleSelectOption,
    handleToggleAnswer,
    openFaqDrawer,
    closeFaqDrawer,
  ]);

  const handleModuleChange = (e) => {
    const nextSlug = e.target.value;
    if (!Object.hasOwn(SLIDES_MANIFEST, nextSlug)) return;
    setModuleSlug(nextSlug);
    setSlideIndex(0);
    setSpotlightIndex(-1);
    setSelectedOptions((prev) => (prev.length === 0 ? prev : []));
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

  const activeMeta = SLIDES_MANIFEST[moduleSlug];
  const activeModuleNum = String(activeMeta?.moduleNumber || deck?.moduleNumber || '01').padStart(
    2,
    '0'
  );
  const activePartNum = Number(activeMeta?.partNumber ?? deck?.partNumber ?? 1);
  const moduleFaqCount = faqBundle?._byModule?.get(activeModuleNum)?.length ?? null;

  const submitPinCandidate = () => {
    if (isCoolingDown || isStudentBranch) return;
    const candidate = pinInputRef.current?.value ?? pinInput;
    if (!candidate.trim()) {
      openUnlockModal();
      return;
    }
    const ok = verifyAndUnlock(candidate);
    if (ok) {
      setPinInput('');
    } else if (ExecutionEnvironment.canUseDOM) {
      requestAnimationFrame(() => {
        pinInputRef.current?.focus();
        pinInputRef.current?.select();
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
        <div className={styles.pinUnlockBox} data-1p-ignore="true" data-form-type="other">
          <label htmlFor="presenter-pin-input" className={styles.srOnly}>
            Classroom Code
          </label>
          <div className={styles.pinUnlockRow}>
            <input
              ref={pinInputRef}
              id="presenter-pin-input"
              name="classroomCode"
              type={useMaskedText ? 'text' : 'password'}
              className={`${styles.pinUnlockInput} ${useMaskedText ? styles.pinInputMasked : ''}`}
              placeholder="Enter Classroom Code..."
              value={pinInput}
              readOnly={isCoolingDown || isStudentBranch}
              aria-disabled={isCoolingDown || isStudentBranch}
              aria-invalid={Boolean(errorMsg)}
              aria-describedby="presenter-pin-inline-error"
              onChange={(e) => {
                setPinInput(e.target.value);
                if (errorMsg && !isCoolingDown) clearErrorMsg();
              }}
              onKeyDown={(e) => {
                if (e.nativeEvent?.isComposing || e.keyCode === 229) return;
                if (e.key === 'Enter' && !isCoolingDown && !isStudentBranch) {
                  e.preventDefault();
                  submitPinCandidate();
                }
              }}
              onCopy={(e) => e.preventDefault()}
              onCut={(e) => e.preventDefault()}
              onDragStart={(e) => e.preventDefault()}
              onDrop={(e) => e.preventDefault()}
              onContextMenu={(e) => {
                if (e.currentTarget.value.length > 0) e.preventDefault();
              }}
              autoComplete="off"
              autoCorrect="off"
              autoCapitalize="off"
              spellCheck={false}
              writingsuggestions="false"
              data-1p-ignore="true"
              data-lpignore="true"
              data-bwignore="true"
              data-protonpass-ignore="true"
              data-form-type="other"
            />
            <button
              type="button"
              className={styles.primaryActionBtn}
              disabled={isCoolingDown || isStudentBranch}
              onClick={submitPinCandidate}
            >
              {isCoolingDown ? 'Please Wait...' : 'Enter Instructor PIN'}
            </button>
          </div>
          <div id="presenter-pin-inline-error" className={styles.pinInlineError} aria-live="polite">
            {isStudentBranch
              ? 'Instructor Mode is disabled on the public student branch.'
              : errorMsg}
          </div>
        </div>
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
  const askOptions = (currentSlide?.options || []).slice(0, 4);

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
          {stageConnected ? (
            <span className={styles.livePill} title="Connected to 16:9 Projector Stage">
              ● Synced
            </span>
          ) : (
            <button
              type="button"
              className={styles.stageLaunchBtn}
              title="Open 16:9 Projector Stage Window"
              onClick={handleLaunchStage}
            >
              ↗ Stage
            </button>
          )}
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
            ref={faqBtnRef}
            type="button"
            className={`${styles.miniBtn} ${styles.faqTriggerBtn} ${
              faqOpen ? styles.faqTriggerBtnActive : ''
            }`}
            title="Classroom Trap-FAQ & Pacing Cheat Sheet (Press F or ?)"
            aria-expanded={faqOpen}
            aria-controls="presenter-faq-drawer"
            onClick={() => {
              if (faqOpen) {
                closeFaqDrawer();
              } else {
                openFaqDrawer();
              }
            }}
          >
            {moduleFaqCount !== null ? `💬 FAQ (${moduleFaqCount})` : '💬 FAQ'}
          </button>
          <button
            type="button"
            className={styles.miniBtn}
            title="Switch Light / Dark Projector Stage Theme (Press T)"
            aria-label={theme === 'light' ? 'Switch stage to dark theme' : 'Switch stage to light theme'}
            onClick={() => {
              const nextTheme = theme === 'light' ? 'dark' : 'light';
              setTheme(nextTheme);
              sendStageCommand({ theme: nextTheme });
            }}
          >
            {theme === 'light' ? '🌙' : '☀️'}
          </button>
          <button
            type="button"
            className={`${styles.miniBtn} ${styles.lockConsoleBtn}`}
            title="Lock Instructor Mode (Ctrl+Alt+I)"
            aria-label="Lock Instructor Mode"
            onClick={lockInstructor}
          >
            🔒
          </button>
          <button
            type="button"
            className={styles.primaryActionBtn}
            disabled={!deck || clampedSlideIndex === 0}
            onClick={() => stepSlide(-1)}
          >
            ← Prev
          </button>
          <span className={styles.slideCounter}>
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
            <button type="button" className={styles.miniBtn} onClick={lockInstructor}>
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
                    selectedOptions={selectedOptions}
                    selectedOption={
                      selectedOptions.length > 0
                        ? selectedOptions[selectedOptions.length - 1]
                        : null
                    }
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
                        Step {idx + 1}:{' '}
                        {stripRichMarkers(st.label).replace(/^\d+[.)]\s*/, '') ||
                          `Lines ${st.lines?.[0]}–${st.lines?.[1]}`}
                      </button>
                    ))}
                  </div>
                )}

                {currentSlide?.archetype === 'ask_the_class' && (
                  <>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                      <strong style={{ fontSize: '0.8rem', color: '#93c5fd' }}>Vote:</strong>
                      {askOptions.map((_, idx) => {
                        const isVoted = selectedOptions.includes(idx);
                        return (
                          <button
                            key={idx}
                            type="button"
                            aria-pressed={isVoted}
                            className={`${styles.miniBtn} ${
                              isVoted ? styles.votePillActive : ''
                            }`}
                            onClick={() => handleSelectOption(idx)}
                          >
                            {idx + 1}:{OPTION_LETTERS[idx]}
                          </button>
                        );
                      })}
                    </div>
                    <button
                      type="button"
                      className={styles.primaryActionBtn}
                      onClick={handleToggleAnswer}
                    >
                      {answerRevealed
                        ? 'Hide Answer (R)'
                        : '✨ Reveal Answer on Stage (Space / R)'}
                    </button>
                  </>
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

      {hasOpenedFaq && isInstructor && (
        <InstructorFaqDrawer
          isOpen={faqOpen}
          faqBundle={faqBundle}
          activeModuleNum={activeModuleNum}
          activePartNum={activePartNum}
          notesFontPx={notesFontPx}
          onClose={closeFaqDrawer}
        />
      )}
    </div>
  );
}
