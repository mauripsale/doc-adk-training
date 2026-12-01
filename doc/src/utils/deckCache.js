import ExecutionEnvironment from '@docusaurus/ExecutionEnvironment';

const MAX_CACHED_DECKS = 8;
const MAX_PRELOADED_IMAGES = 24;

// True LRU caches (Map preserves insertion order; delete + set refreshes recency)
const deckCache = new Map();
const preloadedImages = new Map();

export function clearDeckCaches() {
  deckCache.clear();
  preloadedImages.clear();
}

export function getCachedDeck(cacheKey) {
  if (!deckCache.has(cacheKey)) return null;
  const val = deckCache.get(cacheKey);
  deckCache.delete(cacheKey);
  deckCache.set(cacheKey, val);
  return val;
}

export function setCachedDeck(cacheKey, requestPromise) {
  if (deckCache.has(cacheKey)) {
    deckCache.delete(cacheKey);
  } else if (deckCache.size >= MAX_CACHED_DECKS) {
    const oldestKey = deckCache.keys().next().value;
    if (oldestKey !== undefined) deckCache.delete(oldestKey);
  }
  deckCache.set(cacheKey, requestPromise);
}

export function deleteCachedDeck(cacheKey) {
  deckCache.delete(cacheKey);
}

export function preloadSlideImage(url) {
  if (!ExecutionEnvironment.canUseDOM || !url) return;
  if (preloadedImages.has(url)) {
    const existing = preloadedImages.get(url);
    preloadedImages.delete(url);
    preloadedImages.set(url, existing);
    return;
  }
  if (preloadedImages.size >= MAX_PRELOADED_IMAGES) {
    const oldest = preloadedImages.keys().next().value;
    if (oldest !== undefined) preloadedImages.delete(oldest);
  }
  const img = new Image();
  img.decoding = 'async';
  img.src = url;
  img.decode?.().catch(() => {});
  preloadedImages.set(url, img);
}
