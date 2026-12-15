import React, { useState, useEffect, useRef, useCallback } from 'react';
import ExecutionEnvironment from '@docusaurus/ExecutionEnvironment';
import useBaseUrl from '@docusaurus/useBaseUrl';
import { useInstructor } from '@site/src/context/InstructorContext';
import { SLIDES_MANIFEST } from '@site/src/data/slidesManifest';
import {
  PRESENTER_CHANNEL_NAME,
  GROUPED_MANIFEST_PARTS,
  getPresenterChannelName,
  preloadSlideImage,
} from '@site/src/constants/presenter';
import SlideCanvas, { stripRichMarkers } from './SlideCanvas';
import styles from './styles.module.css';

export { PRESENTER_CHANNEL_NAME };

function sameIntArray(a, b) {
  if (a === b) return true;
  if (!Array.isArray(a) || !Array.isArray(b) || a.length !== b.length) return false;
  for (let i = 0; i < a.length; i++) {
    if (a[i] !== b[i]) return false;
  }
  return true;
}

export default function SlidePresenter({ deck, isOpen, onClose, onSwitchModule }) {
  const { deckKey } = useInstructor();
  const dialogRef = useRef(null);
  const stageRef = useRef(null);
  const frameRef = useRef(null);
  const frameRectRef = useRef(null);
  const laserRafRef = useRef(null);
  const lastHudMoveRef = useRef(0);
  const channelRef = useRef(null);
  const idleTimerRef = useRef(null);
  const laserDotRef = useRef(null);
  const showGridRef = useRef(false);
  const remoteSyncRef = useRef(false);
  const onSwitchModuleRef = useRef(onSwitchModule);

  const [slideIndex, setSlideIndex] = useState(0);
  const [spotlightIndex, setSpotlightIndex] = useState(-1);
  const [selectedOptions, setSelectedOptions] = useState([]);
  const [answerRevealed, setAnswerRevealed] = useState(false);
  const [theme, setTheme] = useState('light');
  const [laserActive, setLaserActive] = useState(false);
  const [showGrid, setShowGrid] = useState(false);
  const [hudIdle, setHudIdle] = useState(false);
  const [scale, setScale] = useState(1);

  showGridRef.current = showGrid;
  onSwitchModuleRef.current = onSwitchModule;

  const presenterRoute = useBaseUrl(`/presenter?module=${encodeURIComponent(deck?.moduleSlug || '')}`);
  const slides = deck?.slides || [];
  const totalSlides = slides.length;
  const clampedSlideIndex = totalSlides > 0 ? Math.max(0, Math.min(totalSlides - 1, slideIndex)) : 0;
  const currentSlide = slides[clampedSlideIndex] || slides[0];

  const stateRef = useRef({
    moduleSlug: deck?.moduleSlug || '',
    slideIndex: clampedSlideIndex,
    spotlightIndex,
    selectedOptions,
    answerRevealed,
    theme,
    totalSlides,
    slides,
  });
  stateRef.current = {
    moduleSlug: deck?.moduleSlug || '',
    slideIndex: clampedSlideIndex,
    spotlightIndex,
    selectedOptions,
    answerRevealed,
    theme,
    totalSlides,
    slides,
  };

  const resetLaserTransform = useCallback(() => {
    if (laserRafRef.current) {
      cancelAnimationFrame(laserRafRef.current);
      laserRafRef.current = null;
    }
    if (laserDotRef.current) {
      laserDotRef.current.style.transform = 'translate3d(-9999px, -9999px, 0)';
    }
  }, []);

  const broadcastState = useCallback(
    (overrides = {}) => {
      if (!channelRef.current || !deck) return;
      const snap = stateRef.current;
      channelRef.current.postMessage({
        type: 'STATE_SYNC',
        source: 'stage',
        moduleSlug: deck.moduleSlug,
        slideIndex: snap.slideIndex,
        spotlightIndex: snap.spotlightIndex,
        selectedOptions: snap.selectedOptions,
        selectedOption: snap.selectedOptions.length > 0 ? snap.selectedOptions[snap.selectedOptions.length - 1] : null,
        answerRevealed: snap.answerRevealed,
        theme: snap.theme,
        ...overrides,
      });
    },
    [deck]
  );

  // Open / close native <dialog> via showModal() and reset transient stage state
  useEffect(() => {
    if (!ExecutionEnvironment.canUseDOM || !dialogRef.current) return undefined;
    const dlg = dialogRef.current;

    if (isOpen) {
      setSlideIndex(0);
      setSpotlightIndex(-1);
      setSelectedOptions([]);
      setAnswerRevealed(false);
      setShowGrid(false);
      setLaserActive(false);
      setHudIdle(false);
      resetLaserTransform();
      if (idleTimerRef.current) clearTimeout(idleTimerRef.current);
      idleTimerRef.current = setTimeout(() => setHudIdle(true), 2400);
      if (!dlg.open) {
        dlg.showModal();
        dlg.focus?.();
      }
    } else {
      setLaserActive(false);
      setHudIdle(false);
      setShowGrid(false);
      resetLaserTransform();
      if (idleTimerRef.current) clearTimeout(idleTimerRef.current);
      if (dlg.open) {
        dlg.close();
      }
    }

    return () => {
      if (idleTimerRef.current) clearTimeout(idleTimerRef.current);
    };
  }, [isOpen, deck?.moduleSlug, resetLaserTransform]);

  // Native dialog cancel & close listeners (Esc closes Grid first before dismissing presentation)
  useEffect(() => {
    const dlg = dialogRef.current;
    if (!dlg) return undefined;

    const handleCancel = (e) => {
      if (showGridRef.current) {
        e.preventDefault();
        setShowGrid(false);
      }
    };

    const handleClose = () => {
      dlg.returnValue = '';
      setLaserActive(false);
      setHudIdle(false);
      setShowGrid(false);
      resetLaserTransform();
      if (idleTimerRef.current) clearTimeout(idleTimerRef.current);
      if (document.fullscreenElement) {
        document.exitFullscreen?.().catch(() => {});
      }
      onClose?.();
    };

    dlg.addEventListener('cancel', handleCancel);
    dlg.addEventListener('close', handleClose);
    return () => {
      dlg.removeEventListener('cancel', handleCancel);
      dlg.removeEventListener('close', handleClose);
    };
  }, [onClose, resetLaserTransform]);

  // Preload adjacent storyboard plates on slide change
  useEffect(() => {
    if (!isOpen || !slides.length) return;
    [clampedSlideIndex + 1, clampedSlideIndex + 2, clampedSlideIndex - 1].forEach((idx) => {
      const url = slides[idx]?.imageUrl;
      if (url) preloadSlideImage(url);
    });
  }, [isOpen, slides, clampedSlideIndex]);

  // One-shot idle deck warm-up per opened module
  useEffect(() => {
    if (!isOpen || !slides.length) return undefined;
    const timer = setTimeout(() => {
      slides.forEach((s) => {
        if (s.imageUrl) preloadSlideImage(s.imageUrl);
      });
    }, 350);
    return () => clearTimeout(timer);
  }, [isOpen, deck?.moduleSlug, slides]);

  // Responsive 16:9 ResizeObserver scaling (1280x720 -> exact viewport fit)
  useEffect(() => {
    if (!ExecutionEnvironment.canUseDOM || !isOpen || !stageRef.current) return undefined;
    const computeScale = () => {
      if (!stageRef.current) return;
      const rect = stageRef.current.getBoundingClientRect();
      const padW = Math.max(320, rect.width - 16);
      const padH = Math.max(180, rect.height - 16);
      setScale(Math.min(padW / 1280, padH / 720));
      requestAnimationFrame(() => {
        if (frameRef.current) {
          frameRectRef.current = frameRef.current.getBoundingClientRect();
        }
      });
    };
    computeScale();
    const ro = new ResizeObserver(computeScale);
    ro.observe(stageRef.current);
    window.addEventListener('resize', computeScale);
    return () => {
      ro.disconnect();
      window.removeEventListener('resize', computeScale);
    };
  }, [isOpen]);

  // Single capability-scoped BroadcastChannel lifecycle per [isOpen, deckKey]
  useEffect(() => {
    const channelName = getPresenterChannelName(deckKey);
    if (
      !ExecutionEnvironment.canUseDOM ||
      typeof BroadcastChannel === 'undefined' ||
      !isOpen ||
      !channelName
    ) {
      return undefined;
    }

    const ch = new BroadcastChannel(channelName);
    channelRef.current = ch;

    ch.onmessage = (ev) => {
      if (ev.origin && ev.origin !== window.location.origin) return;
      const msg = ev.data;
      if (!msg || typeof msg !== 'object' || msg.source === 'stage') return;
      const currentSlug = stateRef.current.moduleSlug;

      if (msg.type === 'SWITCH_MODULE') {
        const nextSlug = msg.newModuleSlug || msg.moduleSlug;
        if (
          typeof nextSlug === 'string' &&
          nextSlug &&
          nextSlug !== currentSlug &&
          Object.hasOwn(SLIDES_MANIFEST, nextSlug)
        ) {
          onSwitchModuleRef.current?.(nextSlug);
        }
        return;
      }

      if (msg.moduleSlug && msg.moduleSlug !== currentSlug) return;

      if (msg.type === 'REQUEST_SYNC') {
        const snap = stateRef.current;
        ch.postMessage({
          type: 'STATE_SYNC',
          source: 'stage',
          moduleSlug: snap.moduleSlug,
          slideIndex: snap.slideIndex,
          spotlightIndex: snap.spotlightIndex,
          selectedOptions: snap.selectedOptions,
          selectedOption: snap.selectedOptions.length > 0 ? snap.selectedOptions[snap.selectedOptions.length - 1] : null,
          answerRevealed: snap.answerRevealed,
          theme: snap.theme,
        });
      } else if (msg.type === 'COMMAND') {
        const snap = stateRef.current;
        const maxIdx = Math.max(0, snap.totalSlides - 1);
        let changed = false;
        if (Number.isInteger(msg.slideIndex)) {
          const nextIdx = Math.max(0, Math.min(maxIdx, msg.slideIndex));
          if (
            nextIdx !== snap.slideIndex ||
            snap.spotlightIndex !== -1 ||
            snap.selectedOptions.length > 0 ||
            snap.answerRevealed !== false
          ) {
            changed = true;
          }
          setSlideIndex(nextIdx);
          setSpotlightIndex(-1);
          setSelectedOptions((prev) => (prev.length === 0 ? prev : []));
          setAnswerRevealed(false);
        }
        if (Number.isInteger(msg.spotlightIndex) && msg.spotlightIndex >= -1 && msg.spotlightIndex <= 20) {
          if (msg.spotlightIndex !== snap.spotlightIndex) changed = true;
          setSpotlightIndex(msg.spotlightIndex);
        }
        if (typeof msg.answerRevealed === 'boolean') {
          if (msg.answerRevealed !== snap.answerRevealed) changed = true;
          setAnswerRevealed(msg.answerRevealed);
        }
        if (Array.isArray(msg.selectedOptions)) {
          const cleanOpts = Array.from(
            new Set(msg.selectedOptions.filter((v) => Number.isInteger(v) && v >= 0 && v < 4))
          ).sort((a, b) => a - b);
          if (!sameIntArray(cleanOpts, snap.selectedOptions)) {
            changed = true;
            setSelectedOptions((prev) => (sameIntArray(prev, cleanOpts) ? prev : cleanOpts));
          }
        } else if (
          msg.selectedOption === null ||
          (Number.isInteger(msg.selectedOption) && msg.selectedOption >= 0 && msg.selectedOption < 4)
        ) {
          const nextArr = msg.selectedOption === null ? [] : [msg.selectedOption];
          if (!sameIntArray(nextArr, snap.selectedOptions)) {
            changed = true;
            setSelectedOptions((prev) => (sameIntArray(prev, nextArr) ? prev : nextArr));
          }
        }
        if (msg.theme === 'light' || msg.theme === 'dark') {
          if (msg.theme !== snap.theme) changed = true;
          setTheme(msg.theme);
        }
        if (changed) {
          remoteSyncRef.current = true;
        }
      }
    };

    return () => {
      try {
        ch.postMessage({
          type: 'STAGE_CLOSED',
          source: 'stage',
          moduleSlug: stateRef.current.moduleSlug,
        });
      } catch (_) {}
      ch.close();
      channelRef.current = null;
    };
  }, [isOpen, deckKey]);

  // Broadcast whenever stage state updates locally (skip redundant echo back to console COMMAND)
  useEffect(() => {
    if (remoteSyncRef.current) {
      remoteSyncRef.current = false;
      return;
    }
    if (isOpen && deck) {
      broadcastState();
    }
  }, [isOpen, deck, clampedSlideIndex, spotlightIndex, selectedOptions, answerRevealed, theme, broadcastState]);

  const goToSlide = useCallback((idx) => {
    const maxIdx = Math.max(0, stateRef.current.totalSlides - 1);
    setSlideIndex(Math.max(0, Math.min(maxIdx, idx)));
    setSpotlightIndex(-1);
    setSelectedOptions([]);
    setAnswerRevealed(false);
    setShowGrid(false);
  }, []);

  const stepSlide = useCallback((delta) => {
    setSlideIndex((prev) => {
      const maxIdx = Math.max(0, stateRef.current.totalSlides - 1);
      return Math.max(0, Math.min(maxIdx, prev + delta));
    });
    setSpotlightIndex(-1);
    setSelectedOptions([]);
    setAnswerRevealed(false);
    setShowGrid(false);
  }, []);

  const handleToggleOption = useCallback((optIdx) => {
    if (optIdx === null || optIdx === undefined) {
      setSelectedOptions((prev) => (prev.length === 0 ? prev : []));
      return;
    }
    if (Array.isArray(optIdx)) {
      const clean = Array.from(
        new Set(optIdx.filter((v) => Number.isInteger(v) && v >= 0 && v < 4))
      ).sort((a, b) => a - b);
      setSelectedOptions((prev) => (sameIntArray(prev, clean) ? prev : clean));
      return;
    }
    if (Number.isInteger(optIdx) && optIdx >= 0 && optIdx < 4) {
      setSelectedOptions((prev) =>
        prev.includes(optIdx)
          ? prev.filter((i) => i !== optIdx)
          : [...prev, optIdx].sort((a, b) => a - b)
      );
    }
  }, []);

  const handleToggleAnswer = useCallback(() => {
    setAnswerRevealed((v) => !v);
  }, []);

  // Classroom keyboard navigation:
  // - ArrowRight / ArrowLeft: strict whole-slide scrub (anti-spoiler on ask_the_class)
  // - PageDown / Space: progressive classroom clicker step (code_spotlight steps & ask_the_class reveal -> next)
  useEffect(() => {
    if (!ExecutionEnvironment.canUseDOM || !isOpen) return undefined;

    const onKeyDown = (e) => {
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
        } else if (steps.length > 0 && snap.spotlightIndex + 1 < steps.length) {
          setSpotlightIndex(snap.spotlightIndex + 1);
        } else {
          stepSlide(1);
        }
      } else if (e.key === 'ArrowDown') {
        if (steps.length > 0) {
          e.preventDefault();
          setSpotlightIndex((prev) => (prev + 1 < steps.length ? prev + 1 : -1));
        }
      } else if (e.key === 'ArrowUp') {
        if (steps.length > 0) {
          e.preventDefault();
          setSpotlightIndex((prev) => (prev > 0 ? prev - 1 : -1));
        }
      } else if (
        activeSlide?.archetype === 'ask_the_class' &&
        (e.key === '1' || e.key === '2' || e.key === '3' || e.key === '4')
      ) {
        const optIdx = Number(e.key) - 1;
        const optCount = Math.min(4, (activeSlide.options || []).length);
        if (optIdx < optCount) {
          e.preventDefault();
          handleToggleOption(optIdx);
        }
      } else if ((e.key === 'r' || e.key === 'R') && activeSlide?.archetype === 'ask_the_class') {
        e.preventDefault();
        handleToggleAnswer();
      } else if (e.key === 'l' || e.key === 'L') {
        e.preventDefault();
        setLaserActive((v) => {
          if (v) resetLaserTransform();
          return !v;
        });
      } else if (e.key === 'g' || e.key === 'G') {
        e.preventDefault();
        setShowGrid((v) => !v);
      } else if (e.key === 't' || e.key === 'T') {
        e.preventDefault();
        setTheme((prev) => (prev === 'light' ? 'dark' : 'light'));
      } else if (e.key === 'f' || e.key === 'F') {
        e.preventDefault();
        if (!document.fullscreenElement) {
          dialogRef.current?.requestFullscreen?.().catch(() => {});
        } else {
          document.exitFullscreen?.().catch(() => {});
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, stepSlide, resetLaserTransform, handleToggleOption, handleToggleAnswer]);

  const handleStageMouseMove = useCallback(() => {
    const now = performance.now();
    if (now - lastHudMoveRef.current < 200) return;
    lastHudMoveRef.current = now;
    setHudIdle(false);
    if (idleTimerRef.current) clearTimeout(idleTimerRef.current);
    idleTimerRef.current = setTimeout(() => setHudIdle(true), 2400);
  }, []);

  const handleCanvasMouseMove = useCallback(
    (e) => {
      if (!laserActive || !laserDotRef.current) return;
      const clientX = e.clientX;
      const clientY = e.clientY;
      if (laserRafRef.current) return;
      laserRafRef.current = requestAnimationFrame(() => {
        laserRafRef.current = null;
        if (!laserDotRef.current) return;
        const rect = frameRectRef.current || frameRef.current?.getBoundingClientRect();
        if (!rect || !rect.width || !rect.height) return;
        const nx = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
        const ny = Math.max(0, Math.min(1, (clientY - rect.top) / rect.height));
        laserDotRef.current.style.transform = `translate3d(${(nx * 1280).toFixed(1)}px, ${(
          ny * 720
        ).toFixed(1)}px, 0)`;
      });
    },
    [laserActive]
  );

  const openPresenterConsole = (e) => {
    e.currentTarget.blur();
    if (!ExecutionEnvironment.canUseDOM) return;
    window.open(
      presenterRoute,
      'ADKPresenterConsole',
      'width=1440,height=900,menubar=no,toolbar=no,location=no,status=no,noopener,noreferrer'
    );
  };

  if (!deck) return null;

  return (
    <dialog
      ref={dialogRef}
      tabIndex={-1}
      className={styles.presenterDialog}
      aria-label={`${stripRichMarkers(deck.title)} — Classroom Slide Presentation`}
      onMouseMove={handleStageMouseMove}
    >
      <div ref={stageRef} className={styles.stageViewport}>
        <div
          ref={frameRef}
          className={styles.scaledFrame}
          style={{ transform: `scale(${scale})` }}
        >
          <SlideCanvas
            deck={deck}
            slide={currentSlide}
            slideIndex={clampedSlideIndex}
            totalSlides={totalSlides}
            theme={theme}
            spotlightIndex={spotlightIndex}
            onSelectSpotlight={setSpotlightIndex}
            selectedOptions={selectedOptions}
            onSelectOption={handleToggleOption}
            answerRevealed={answerRevealed}
            onToggleAnswer={handleToggleAnswer}
            laserActive={laserActive}
            laserDotRef={laserDotRef}
            onCanvasMouseMove={laserActive ? handleCanvasMouseMove : undefined}
          />
        </div>
      </div>

      {/* Centered Classroom HUD */}
      <div className={`${styles.hudBar} ${hudIdle ? styles.hudIdle : ''}`}>
        <button
          type="button"
          className={styles.hudBtn}
          onClick={(e) => {
            e.currentTarget.blur();
            stepSlide(-1);
          }}
          disabled={clampedSlideIndex === 0}
          aria-label="Previous slide"
        >
          ←
        </button>
        <span className={styles.hudCounter}>
          {clampedSlideIndex + 1} / {totalSlides}
        </span>
        <button
          type="button"
          className={styles.hudBtn}
          onClick={(e) => {
            e.currentTarget.blur();
            stepSlide(1);
          }}
          disabled={clampedSlideIndex >= totalSlides - 1}
          aria-label="Next slide"
        >
          →
        </button>
        <span className={styles.hudDivider} />
        <button
          type="button"
          className={`${styles.hudBtn} ${laserActive ? styles.hudBtnActive : ''}`}
          onClick={(e) => {
            e.currentTarget.blur();
            setLaserActive((v) => {
              if (v) resetLaserTransform();
              return !v;
            });
          }}
          title="Toggle Laser Pointer (L)"
        >
          🔴 Laser
        </button>
        <button
          type="button"
          className={styles.hudBtn}
          onClick={(e) => {
            e.currentTarget.blur();
            setShowGrid((v) => !v);
          }}
          title="Slide Overview Grid (G)"
        >
          ⊞ Grid
        </button>
        <button
          type="button"
          className={styles.hudBtn}
          onClick={(e) => {
            e.currentTarget.blur();
            setTheme((t) => (t === 'light' ? 'dark' : 'light'));
          }}
          title="Switch Light / Dark Projector Theme (T)"
        >
          {theme === 'light' ? '🌙 Dark' : '☀️ Light'}
        </button>
        <button
          type="button"
          className={styles.hudBtn}
          onClick={openPresenterConsole}
          title="Open Dual-Screen Presenter Console with Speaker Notes"
        >
          🖥️ Console
        </button>
        <button
          type="button"
          className={styles.hudBtn}
          onClick={(e) => {
            e.currentTarget.blur();
            if (!document.fullscreenElement) {
              dialogRef.current?.requestFullscreen?.().catch(() => {});
            } else {
              document.exitFullscreen?.().catch(() => {});
            }
          }}
          title="Toggle Native Fullscreen (F)"
        >
          ⛶
        </button>
        <span className={styles.hudDivider} />
        <button
          type="button"
          className={styles.hudBtn}
          onClick={(e) => {
            e.currentTarget.blur();
            dialogRef.current?.close();
          }}
          title="Exit Presentation (Esc)"
        >
          ✕ Exit
        </button>
      </div>

      {showGrid && (
        <div className={styles.gridOverlay}>
          <div className={styles.gridHeader}>
            <h2 className={styles.gridTitle}>
              Slide Navigator — Module {deck.moduleNumber}: {stripRichMarkers(deck.title)}
            </h2>
            <div className={styles.gridHeaderActions}>
              {onSwitchModule && GROUPED_MANIFEST_PARTS.length > 0 && (
                <select
                  id="stage-grid-module-select"
                  name="stageModule"
                  className={styles.gridModuleSelect}
                  value={deck.moduleSlug}
                  onChange={(e) => {
                    const nextSlug = e.target.value;
                    setShowGrid(false);
                    onSwitchModule(nextSlug);
                  }}
                  aria-label="Jump to Another Module Deck"
                >
                  {GROUPED_MANIFEST_PARTS.map((part) => (
                    <optgroup
                      key={part.partNumber}
                      label={`Part ${part.partNumber}: ${part.partTitle}`}
                    >
                      {part.modules.map((m) => (
                        <option key={m.moduleSlug} value={m.moduleSlug}>
                          Module {m.moduleNumber}: {m.title}
                        </option>
                      ))}
                    </optgroup>
                  ))}
                </select>
              )}
              <button
                type="button"
                className={styles.hudBtn}
                onClick={(e) => {
                  e.currentTarget.blur();
                  setShowGrid(false);
                }}
              >
                ✕ Close Grid (Esc / G)
              </button>
            </div>
          </div>
          <div className={styles.gridCards}>
            {slides.map((sl, idx) => (
              <button
                key={sl.id || idx}
                type="button"
                className={`${styles.gridItem} ${idx === clampedSlideIndex ? styles.gridItemActive : ''}`}
                onClick={() => goToSlide(idx)}
              >
                <span className={styles.gridItemMeta}>
                  Slide {idx + 1} • {(sl.archetype || '').replace(/_/g, ' ')}
                </span>
                <span className={styles.gridItemHeading}>{stripRichMarkers(sl.title)}</span>
              </button>
            ))}
          </div>
        </div>
      )}
    </dialog>
  );
}
