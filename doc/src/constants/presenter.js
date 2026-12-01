import ExecutionEnvironment from '@docusaurus/ExecutionEnvironment';
import { SLIDES_MANIFEST } from '@site/src/data/slidesManifest';

export const PRESENTER_CHANNEL_NAME = 'adk-slide-presenter-v1';

export function getPresenterChannelName(deckKey) {
  if (deckKey && /^[a-f0-9]{12}$/.test(String(deckKey))) {
    return `adk-slide-presenter-${deckKey}`;
  }
  return PRESENTER_CHANNEL_NAME;
}

const SAFE_ASSET_RE = /^[a-z0-9][a-z0-9._-]*\.(?:jpg|jpeg|png|webp)$/i;
const SAFE_HEX_RE = /^#[0-9a-fA-F]{6}$/;
const MAX_CACHED_DECKS = 8;
const MAX_PRELOADED_IMAGES = 24;

const deckCache = new Map();
const preloadedImages = new Set();

export function clearDeckCaches() {
  deckCache.clear();
  preloadedImages.clear();
}

export function preloadSlideImage(url) {
  if (!ExecutionEnvironment.canUseDOM || !url || preloadedImages.has(url)) return;
  if (preloadedImages.size >= MAX_PRELOADED_IMAGES) {
    const oldest = preloadedImages.values().next().value;
    if (oldest) preloadedImages.delete(oldest);
  }
  preloadedImages.add(url);
  const img = new Image();
  img.decoding = 'async';
  img.src = url;
  img.decode?.().catch(() => {});
}

function normalizeBaseUrl(baseUrl) {
  const raw = String(baseUrl || '/');
  return raw.endsWith('/') ? raw : `${raw}/`;
}

/**
 * Dynamically fetch and cache a module's slide deck JSON only when authenticated with a valid deckKey.
 * Hydrates capability-gated imageUrl paths onto any visual slides.
 */
export async function fetchModuleDeck(baseUrl, deckKey, moduleSlug) {
  if (!deckKey || !moduleSlug || !Object.hasOwn(SLIDES_MANIFEST, moduleSlug)) {
    return null;
  }
  if (!/^[a-f0-9]{12}$/.test(String(deckKey))) {
    return null;
  }

  const normBase = normalizeBaseUrl(baseUrl);
  const cacheKey = `${normBase}:${deckKey}:${moduleSlug}`;
  if (deckCache.has(cacheKey)) {
    return deckCache.get(cacheKey);
  }

  const url = `${normBase}decks/adk-${deckKey}-${moduleSlug}.json`;
  const request = fetch(url, { credentials: 'same-origin' })
    .then((res) => {
      if (!res.ok) {
        throw new Error(`Unable to load slide deck (${res.status})`);
      }
      return res.json();
    })
    .then((rawDeck) => {
      const hydratedSlides = (rawDeck.slides || []).map((sl) => {
        const cleanSlide = { ...sl };
        delete cleanSlide.imageUrl;
        if (!SAFE_HEX_RE.test(String(cleanSlide.imageBg || ''))) {
          delete cleanSlide.imageBg;
        }
        if (cleanSlide.imageAsset && SAFE_ASSET_RE.test(String(cleanSlide.imageAsset))) {
          cleanSlide.imageUrl = `${normBase}decks/img/adk-${deckKey}-${moduleSlug}-${cleanSlide.imageAsset}`;
        }
        return cleanSlide;
      });
      return {
        ...rawDeck,
        slides: hydratedSlides,
      };
    })
    .catch((err) => {
      deckCache.delete(cacheKey);
      throw err;
    });

  if (deckCache.size >= MAX_CACHED_DECKS) {
    const oldestKey = deckCache.keys().next().value;
    if (oldestKey) deckCache.delete(oldestKey);
  }
  deckCache.set(cacheKey, request);
  return request;
}

/**
 * Construct the capability-gated .pptx download URL for an authenticated instructor.
 */
export function buildPptxDeckUrl(baseUrl, deckKey, moduleSlug) {
  if (!deckKey || !moduleSlug || !Object.hasOwn(SLIDES_MANIFEST, moduleSlug)) {
    return '';
  }
  if (!/^[a-f0-9]{12}$/.test(String(deckKey))) {
    return '';
  }
  return `${normalizeBaseUrl(baseUrl)}decks/adk-${deckKey}-${moduleSlug}.pptx`;
}
