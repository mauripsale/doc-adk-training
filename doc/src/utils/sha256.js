export const PIN_SALT = 'adk-zero-to-hero-instructor-v1:';
export const DECK_KEY_SALT = 'adk-zero-to-hero-deck-key-v1:';
export const PIN_ITERATIONS = 10000;
export const DECK_KEY_ITERATIONS = 5000;

// Precompute SHA-256 initial hash values and round constants once at module load
const MAX_WORD = Math.pow(2, 32);
const INITIAL_HASH = [];
const ROUND_CONSTANTS = [];
(() => {
  let primeCounter = 0;
  const isComposite = {};
  for (let candidate = 2; primeCounter < 64; candidate++) {
    if (!isComposite[candidate]) {
      for (let i = 0; i < 313; i += candidate) {
        isComposite[i] = candidate;
      }
      INITIAL_HASH[primeCounter] = (Math.pow(candidate, 0.5) * MAX_WORD) | 0;
      ROUND_CONSTANTS[primeCounter++] = (Math.pow(candidate, 1 / 3) * MAX_WORD) | 0;
    }
  }
})();

function rightRotate(value, amount) {
  return (value >>> amount) | (value << (32 - amount));
}

/**
 * Pure synchronous UTF-8 SHA-256 hex digest (works in all browsers, HTTP/HTTPS, and SSR).
 */
export function sha256Hex(input) {
  let ascii = '';
  if (typeof TextEncoder !== 'undefined') {
    const bytes = new TextEncoder().encode(String(input));
    for (let i = 0; i < bytes.length; i++) {
      ascii += String.fromCharCode(bytes[i]);
    }
  } else {
    ascii = unescape(encodeURIComponent(String(input)));
  }

  let i;
  let j;
  let result = '';
  const words = [];
  const asciiBitLength = ascii.length * 8;
  let hash = INITIAL_HASH.slice(0, 8);

  ascii += '\x80';
  while ((ascii.length % 64) - 56) ascii += '\x00';
  for (i = 0; i < ascii.length; i++) {
    j = ascii.charCodeAt(i);
    words[i >> 2] |= j << (((3 - i) % 4) * 8);
  }
  words[words.length] = (asciiBitLength / MAX_WORD) | 0;
  words[words.length] = asciiBitLength;

  for (j = 0; j < words.length; ) {
    const w = words.slice(j, (j += 16));
    const oldHash = hash;
    hash = hash.slice(0, 8);

    for (i = 0; i < 64; i++) {
      const w15 = w[i - 15];
      const w2 = w[i - 2];
      const a = hash[0];
      const e = hash[4];
      const temp1 =
        hash[7] +
        (rightRotate(e, 6) ^ rightRotate(e, 11) ^ rightRotate(e, 25)) +
        ((e & hash[5]) ^ (~e & hash[6])) +
        ROUND_CONSTANTS[i] +
        (w[i] =
          i < 16
            ? w[i]
            : (w[i - 16] +
                (rightRotate(w15, 7) ^ rightRotate(w15, 18) ^ (w15 >>> 3)) +
                w[i - 7] +
                (rightRotate(w2, 17) ^ rightRotate(w2, 19) ^ (w2 >>> 10))) |
              0);
      const temp2 =
        (rightRotate(a, 2) ^ rightRotate(a, 13) ^ rightRotate(a, 22)) +
        ((a & hash[1]) ^ (a & hash[2]) ^ (hash[1] & hash[2]));

      hash = [(temp1 + temp2) | 0].concat(hash);
      hash[4] = (hash[4] + temp1) | 0;
    }

    for (i = 0; i < 8; i++) {
      hash[i] = (hash[i] + oldHash[i]) | 0;
    }
  }

  for (i = 0; i < 8; i++) {
    for (j = 3; j >= 0; j--) {
      const b = (hash[i] >> (j * 8)) & 255;
      result += (b < 16 ? '0' : '') + b.toString(16);
    }
  }
  return result;
}

/**
 * Iterated SHA-256 key stretching (synchronous across HTTP/HTTPS/SSR).
 */
export function sha256Iterated(seed, rounds = 1) {
  const totalRounds = Math.max(1, Number(rounds) || 1);
  let digest = sha256Hex(seed);
  for (let r = 1; r < totalRounds; r++) {
    digest = sha256Hex(digest);
  }
  return digest;
}

/**
 * Derive 10,000-round stretched PIN verification digest.
 */
export function derivePinDigest(pin, salt = PIN_SALT, iterations = PIN_ITERATIONS) {
  const cleanPin = String(pin || '').trim();
  return sha256Iterated(`${salt || ''}${cleanPin}`, iterations);
}

/**
 * Derive 12-hex-char capability key for fetching static instructor slide JSON & PPTX assets.
 * Never persisted in public build manifests or instructorConfig.json.
 */
export function deriveDeckKey(pin) {
  const cleanPin = String(pin || '').trim();
  return sha256Iterated(`${DECK_KEY_SALT}${cleanPin}`, DECK_KEY_ITERATIONS).slice(0, 12);
}
