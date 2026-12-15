import React, { useState, useEffect, useMemo, useCallback, Suspense } from 'react';
import { useLocation } from '@docusaurus/router';
import { useDoc } from '@docusaurus/plugin-content-docs/client';
import useBaseUrl from '@docusaurus/useBaseUrl';
import ExecutionEnvironment from '@docusaurus/ExecutionEnvironment';
import { CURRICULUM_MODULES } from '@site/src/context/ProgressContext';
import { useInstructor } from '@site/src/context/InstructorContext';
import { SLIDES_MANIFEST } from '@site/src/data/slidesManifest';
import {
  fetchModuleDeck,
  buildPptxDeckUrl,
  preloadSlideImage,
} from '@site/src/constants/presenter';
import styles from './styles.module.css';

const SlidePresenter = React.lazy(() => import('@site/src/components/SlidePresenter'));

export default function InstructorSlideBar() {
  const { isInstructor, deckKey, lockInstructor } = useInstructor();
  const location = useLocation();
  const baseUrl = useBaseUrl('/');

  const [isDeckOpen, setIsDeckOpen] = useState(false);
  const [overrideSlug, setOverrideSlug] = useState(null);
  const [loadedDeck, setLoadedDeck] = useState(null);
  const [isLoadingDeck, setIsLoadingDeck] = useState(false);

  let docId = '';
  try {
    const docCtx = useDoc();
    docId = docCtx?.metadata?.id || docCtx?.metadata?.unversionedId || '';
  } catch (_) {}

  const pathname = location?.pathname || '';

  const matchedModule = useMemo(() => {
    return CURRICULUM_MODULES.find(
      (m) =>
        (docId && docId.includes(m.id)) ||
        pathname.includes(`/${m.id}/`) ||
        pathname.endsWith(`/${m.id}`)
    );
  }, [docId, pathname]);

  // Reset cross-module stage override when navigating to a different curriculum doc
  useEffect(() => {
    setOverrideSlug(null);
    setIsDeckOpen(false);
  }, [matchedModule?.id]);

  const activeSlug = overrideSlug || matchedModule?.id || '';
  const manifestMeta =
    activeSlug && Object.hasOwn(SLIDES_MANIFEST, activeSlug) ? SLIDES_MANIFEST[activeSlug] : null;
  const pageManifestMeta =
    matchedModule && Object.hasOwn(SLIDES_MANIFEST, matchedModule.id)
      ? SLIDES_MANIFEST[matchedModule.id]
      : null;

  // Dynamically prefetch active deck JSON only when authenticated as instructor with deckKey
  useEffect(() => {
    let cancelled = false;
    if (!isInstructor || !deckKey || !manifestMeta) {
      setLoadedDeck(null);
      setIsLoadingDeck(false);
      return undefined;
    }

    setIsLoadingDeck(true);
    fetchModuleDeck(baseUrl, deckKey, activeSlug)
      .then((data) => {
        if (!cancelled) {
          setLoadedDeck(data);
          setIsLoadingDeck(false);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setLoadedDeck(null);
          setIsLoadingDeck(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [isInstructor, deckKey, baseUrl, activeSlug, manifestMeta]);

  // Auto-open 16:9 Stage when launched with ?present=1 from /presenter, and close immediately on lock
  useEffect(() => {
    if (!ExecutionEnvironment.canUseDOM) return;
    if (!isInstructor) {
      setIsDeckOpen(false);
      return;
    }
    const rawSearch = location?.search || window.location.search;
    if (!rawSearch) return;
    const params = new URLSearchParams(rawSearch);
    if (
      params.get('present') === '1' &&
      matchedModule?.id &&
      loadedDeck &&
      loadedDeck.moduleSlug === matchedModule.id
    ) {
      setIsDeckOpen(true);
      params.delete('present');
      const nextQs = params.toString();
      const cleanUrl = `${window.location.pathname}${nextQs ? `?${nextQs}` : ''}${
        window.location.hash || ''
      }`;
      window.history.replaceState(window.history.state, '', cleanUrl);
    }
  }, [isInstructor, loadedDeck, location.search, matchedModule?.id]);

  const handleSwitchModule = useCallback((nextSlug) => {
    if (nextSlug && Object.hasOwn(SLIDES_MANIFEST, nextSlug)) {
      setOverrideSlug(nextSlug);
    }
  }, []);

  const presenterUrl = useBaseUrl(
    matchedModule ? `/presenter?module=${encodeURIComponent(matchedModule.id)}` : '/presenter'
  );

  const warmCoverImage = useCallback(() => {
    const coverUrl = loadedDeck?.slides?.[0]?.imageUrl;
    if (coverUrl) preloadSlideImage(coverUrl);
  }, [loadedDeck]);

  if (!isInstructor || !matchedModule) {
    return null;
  }

  const pptxUrl = pageManifestMeta ? buildPptxDeckUrl(baseUrl, deckKey, matchedModule.id) : '';

  const handleOpenSlides = async () => {
    setOverrideSlug(null);
    if (loadedDeck && loadedDeck.moduleSlug === matchedModule.id) {
      setIsDeckOpen(true);
      return;
    }
    if (!deckKey || !pageManifestMeta) return;
    setIsLoadingDeck(true);
    try {
      const fresh = await fetchModuleDeck(baseUrl, deckKey, matchedModule.id);
      if (fresh) {
        setLoadedDeck(fresh);
        setIsDeckOpen(true);
      }
    } catch (_) {
    } finally {
      setIsLoadingDeck(false);
    }
  };

  const handleLaunchDualScreen = () => {
    if (ExecutionEnvironment.canUseDOM) {
      window.open(
        presenterUrl,
        'ADKPresenterConsole',
        'width=1440,height=900,menubar=no,toolbar=no,location=no,status=no,noopener,noreferrer'
      );
    }
    handleOpenSlides();
  };

  const cleanDownloadName = pageManifestMeta
    ? `ADK-Module-${String(pageManifestMeta.moduleNumber).replace('.', '_')}-${matchedModule.id.replace(/^module[0-9_]+-/, '')}.pptx`
    : 'ADK-Module-Slides.pptx';

  return (
    <>
      <div className={styles.barContainer} data-instructor-slide-bar="active">
        <div className={styles.leftCluster}>
          <span className={styles.instructorBadge}>👨‍🏫 Instructor Mode</span>
          <span className={styles.deckTitle}>{matchedModule.title}</span>
          {pageManifestMeta && (
            <span className={styles.slideCountPill}>
              {pageManifestMeta.slideCount} Slides • 16:9
            </span>
          )}
        </div>

        <div className={styles.actionsCluster}>
          {pageManifestMeta ? (
            <>
              <button
                type="button"
                className={styles.primaryBtn}
                disabled={isLoadingDeck && !loadedDeck}
                onPointerEnter={warmCoverImage}
                onFocus={warmCoverImage}
                onClick={handleOpenSlides}
              >
                {isLoadingDeck && !loadedDeck ? 'Loading Deck...' : '▶ Present Slides (16:9)'}
              </button>
              <button
                type="button"
                className={styles.secondaryBtn}
                onPointerEnter={warmCoverImage}
                onFocus={warmCoverImage}
                onClick={handleLaunchDualScreen}
                title="Opens Speaker Notes & Timer in a second window synced with the 16:9 presentation"
              >
                🖥️ Dual-Screen Console
              </button>
              {pptxUrl && (
                <a
                  href={pptxUrl}
                  download={cleanDownloadName}
                  className={styles.secondaryBtn}
                  title="Download native editable PowerPoint / Google Slides (.pptx)"
                >
                  ⬇ Download .pptx
                </a>
              )}
            </>
          ) : (
            <span className={styles.pendingNote}>
              Deck queued for upcoming production wave
            </span>
          )}
          <button
            type="button"
            className={styles.lockBtn}
            onClick={lockInstructor}
            title="Switch back to Student View (Ctrl+Alt+I)"
          >
            🔒 Student View
          </button>
        </div>
      </div>

      {isDeckOpen && loadedDeck && (
        <Suspense fallback={null}>
          <SlidePresenter
            deck={loadedDeck}
            isOpen={isDeckOpen}
            onClose={() => setIsDeckOpen(false)}
            onSwitchModule={handleSwitchModule}
          />
        </Suspense>
      )}
    </>
  );
}
