import { SLIDES_MANIFEST } from '@site/src/data/slidesManifest';

export const PRESENTER_CHANNEL_NAME = 'adk-slide-presenter-v1';

const deckCache = new Map();

function normalizeBaseUrl(baseUrl) {
  const raw = String(baseUrl || '/');
  return raw.endsWith('/') ? raw : `${raw}/`;
}

/**
 * Dynamically fetch and cache a module's slide deck JSON only when authenticated with a valid deckKey.
 */
export async function fetchModuleDeck(baseUrl, deckKey, moduleSlug) {
  if (!deckKey || !moduleSlug || !Object.hasOwn(SLIDES_MANIFEST, moduleSlug)) {
    return null;
  }
  if (!/^[a-f0-9]{12}$/.test(String(deckKey))) {
    return null;
  }

  const cacheKey = `${deckKey}:${moduleSlug}`;
  if (deckCache.has(cacheKey)) {
    return deckCache.get(cacheKey);
  }

  const url = `${normalizeBaseUrl(baseUrl)}decks/adk-${deckKey}-${moduleSlug}.json`;
  const request = fetch(url, { credentials: 'same-origin' })
    .then((res) => {
      if (!res.ok) {
        throw new Error(`Unable to load slide deck (${res.status})`);
      }
      return res.json();
    })
    .catch((err) => {
      deckCache.delete(cacheKey);
      throw err;
    });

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
