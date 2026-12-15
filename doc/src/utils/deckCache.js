import ExecutionEnvironment from '@docusaurus/ExecutionEnvironment';

const MAX_CACHED_DECKS = 8;
const MAX_PRELOADED_IMAGES = 8;

// True LRU caches (Map preserves insertion order; delete + set refreshes recency)
const deckCache = new Map();
const preloadedImages = new Map();
const faqCache = new Map();

export function clearDeckCaches() {
  deckCache.clear();
  preloadedImages.clear();
  faqCache.clear();
}

function normalizeCacheBaseUrl(baseUrl) {
  const raw = String(baseUrl || '/');
  return raw.endsWith('/') ? raw : `${raw}/`;
}

function indexInstructorFaqPayload(raw) {
  if (!raw || typeof raw !== 'object' || !Array.isArray(raw.faqs)) {
    return null;
  }
  const bulletsField = ['spoken', 'Bullets'].join('');
  const byModule = new Map();
  const byPart = new Map();
  const indexedFaqs = raw.faqs.map((item) => {
    const bullets = Array.isArray(item[bulletsField]) ? item[bulletsField] : [];
    const mods = Array.isArray(item.modules) ? item.modules : [];
    const searchHaystack = `${item.category || ''} ${item.question || ''} ${
      item.shortAnswer || ''
    } ${bullets.join(' ')} ${item.pacingTip || ''} ${mods.join(' ')}`.toLowerCase();
    const enriched = {
      ...item,
      _bullets: bullets,
      _modLabel: mods.map((m) => `M${m}`).join(', '),
      _searchHaystack: searchHaystack,
    };
    for (const m of mods) {
      const key = String(m).padStart(2, '0');
      if (!byModule.has(key)) byModule.set(key, []);
      byModule.get(key).push(enriched);
    }
    const pNum = Number(item.part);
    if (Number.isFinite(pNum)) {
      if (!byPart.has(pNum)) byPart.set(pNum, []);
      byPart.get(pNum).push(enriched);
    }
    return enriched;
  });

  return {
    ...raw,
    faqs: indexedFaqs,
    _byModule: byModule,
    _byPart: byPart,
  };
}

export function fetchInstructorFaq(baseUrl, deckKey) {
  if (!ExecutionEnvironment.canUseDOM || !deckKey || !/^[a-f0-9]{12}$/.test(String(deckKey))) {
    return Promise.resolve(null);
  }
  const normBase = normalizeCacheBaseUrl(baseUrl);
  const cacheKey = `${normBase}:${deckKey}:instructor-faq`;
  if (faqCache.has(cacheKey)) {
    return faqCache.get(cacheKey);
  }

  const url = `${normBase}decks/adk-${deckKey}-instructor-faq.json`;
  const req = fetch(url, { credentials: 'same-origin', cache: 'no-store' })
    .then((res) => {
      if (!res.ok) {
        faqCache.delete(cacheKey);
        return null;
      }
      return res.json();
    })
    .then((raw) => {
      const indexed = indexInstructorFaqPayload(raw);
      if (!indexed) faqCache.delete(cacheKey);
      return indexed;
    })
    .catch(() => {
      faqCache.delete(cacheKey);
      return null;
    });

  faqCache.set(cacheKey, req);
  return req;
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
