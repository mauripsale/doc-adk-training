export const PIN_SALT = 'adk-zero-to-hero-instructor-v1:';
export const DECK_KEY_SALT = 'adk-zero-to-hero-deck-key-v1:';
export const DECK_VERIFIER_SALT = 'adk-zero-to-hero-deck-verifier-v1:';
export const PIN_ITERATIONS = 10000;
export const DECK_KEY_ITERATIONS = 5000;

const SHARED_ENCODER = typeof TextEncoder !== 'undefined' ? new TextEncoder() : null;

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
  if (SHARED_ENCODER) {
    const bytes = SHARED_ENCODER.encode(String(input));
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
  let h0 = INITIAL_HASH[0];
  let h1 = INITIAL_HASH[1];
  let h2 = INITIAL_HASH[2];
  let h3 = INITIAL_HASH[3];
  let h4 = INITIAL_HASH[4];
  let h5 = INITIAL_HASH[5];
  let h6 = INITIAL_HASH[6];
  let h7 = INITIAL_HASH[7];

  ascii += '\x80';
  while ((ascii.length % 64) - 56) ascii += '\x00';
  for (i = 0; i < ascii.length; i++) {
    j = ascii.charCodeAt(i);
    words[i >> 2] |= j << (((3 - i) % 4) * 8);
  }
  words[words.length] = (asciiBitLength / MAX_WORD) | 0;
  words[words.length] = asciiBitLength;

  const w = new Int32Array(64);
  for (j = 0; j < words.length; j += 16) {
    for (i = 0; i < 16; i++) {
      w[i] = words[j + i] | 0;
    }
    for (i = 16; i < 64; i++) {
      const w15 = w[i - 15];
      const w2 = w[i - 2];
      w[i] =
        (w[i - 16] +
          (rightRotate(w15, 7) ^ rightRotate(w15, 18) ^ (w15 >>> 3)) +
          w[i - 7] +
          (rightRotate(w2, 17) ^ rightRotate(w2, 19) ^ (w2 >>> 10))) |
        0;
    }

    let a = h0;
    let b = h1;
    let c = h2;
    let d = h3;
    let e = h4;
    let f = h5;
    let g = h6;
    let h = h7;

    for (i = 0; i < 64; i++) {
      const temp1 =
        (h +
          (rightRotate(e, 6) ^ rightRotate(e, 11) ^ rightRotate(e, 25)) +
          ((e & f) ^ (~e & g)) +
          ROUND_CONSTANTS[i] +
          w[i]) |
        0;
      const temp2 =
        ((rightRotate(a, 2) ^ rightRotate(a, 13) ^ rightRotate(a, 22)) +
          ((a & b) ^ (a & c) ^ (b & c))) |
        0;

      h = g;
      g = f;
      f = e;
      e = (d + temp1) | 0;
      d = c;
      c = b;
      b = a;
      a = (temp1 + temp2) | 0;
    }

    h0 = (h0 + a) | 0;
    h1 = (h1 + b) | 0;
    h2 = (h2 + c) | 0;
    h3 = (h3 + d) | 0;
    h4 = (h4 + e) | 0;
    h5 = (h5 + f) | 0;
    h6 = (h6 + g) | 0;
    h7 = (h7 + h) | 0;
  }

  const finalWords = [h0, h1, h2, h3, h4, h5, h6, h7];
  for (i = 0; i < 8; i++) {
    for (j = 3; j >= 0; j--) {
      const byteVal = (finalWords[i] >> (j * 8)) & 255;
      result += (byteVal < 16 ? '0' : '') + byteVal.toString(16);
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
 * Derive (iterations - 1)-round preimage proof of PIN possession.
 * Hashing this proof once (`sha256Hex(authProof)`) equals `pinSha256`, while
 * `authProof` itself cannot be forged from public `pinSha256` or `deckKey`.
 */
export function derivePinAuthProof(pin, salt = PIN_SALT, iterations = PIN_ITERATIONS) {
  const cleanPin = String(pin || '').trim();
  const proofRounds = Math.max(1, (Number(iterations) || PIN_ITERATIONS) - 1);
  return sha256Iterated(`${salt || ''}${cleanPin}`, proofRounds);
}

/**
 * Derive 10,000-round stretched PIN verification digest.
 */
export function derivePinDigest(pin, salt = PIN_SALT, iterations = PIN_ITERATIONS) {
  return sha256Hex(derivePinAuthProof(pin, salt, iterations));
}

/**
 * Derive 12-hex-char capability key for fetching static instructor slide JSON & PPTX assets.
 * Never persisted in public build manifests or instructorConfig.json.
 */
export function deriveDeckKey(pin) {
  const cleanPin = String(pin || '').trim();
  return sha256Iterated(`${DECK_KEY_SALT}${cleanPin}`, DECK_KEY_ITERATIONS).slice(0, 12);
}

export function deriveDeckVerifier(deckKey) {
  return sha256Hex(`${DECK_VERIFIER_SALT}${String(deckKey || '')}`).slice(0, 24);
}
