import { SLIDES_MANIFEST } from '@site/src/data/slidesManifest';
import {
  clearDeckCaches,
  getCachedDeck,
  setCachedDeck,
  deleteCachedDeck,
  preloadSlideImage,
  fetchInstructorFaq,
} from '@site/src/utils/deckCache';

export { clearDeckCaches, preloadSlideImage, fetchInstructorFaq };

export const PRESENTER_CHANNEL_NAME = 'adk-slide-presenter-v1';

export function getPresenterChannelName(deckKey) {
  if (deckKey && /^[a-f0-9]{12}$/.test(String(deckKey))) {
    return `adk-slide-presenter-${deckKey}`;
  }
  return null;
}

export const MANIFEST_KEYS = Object.keys(SLIDES_MANIFEST);

export const GROUPED_MANIFEST_PARTS = (() => {
  const byPart = new Map();
  for (const slug of MANIFEST_KEYS) {
    const item = SLIDES_MANIFEST[slug];
    const pNum = item.partNumber || 0;
    if (!byPart.has(pNum)) {
      byPart.set(pNum, {
        partNumber: pNum,
        partTitle: item.partTitle || `Part ${pNum}`,
        modules: [],
      });
    }
    byPart.get(pNum).modules.push(item);
  }
  return Array.from(byPart.values()).sort((a, b) => a.partNumber - b.partNumber);
})();

const SAFE_ASSET_RE = /^[a-z0-9][a-z0-9._-]*\.(?:jpg|jpeg|png|webp)$/i;
const SAFE_HEX_RE = /^#[0-9a-fA-F]{6}$/;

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
  const cached = getCachedDeck(cacheKey);
  if (cached) {
    return cached;
  }

  const url = `${normBase}decks/adk-${deckKey}-${moduleSlug}.json`;
  const request = fetch(url, { credentials: 'same-origin', cache: 'no-store' })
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
      deleteCachedDeck(cacheKey);
      throw err;
    });

  setCachedDeck(cacheKey, request);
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
