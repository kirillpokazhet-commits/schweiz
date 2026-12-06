/**
 * Shared text normalization and synchronous 64-bit hash for mapping German phrases
 * to pre-generated German neural (de-DE-KatjaNeural) MP3 files.
 *
 * Synchronous hashing ensures HTMLAudioElement.play() runs inside the original
 * user gesture stack on iOS Safari without an async crypto.subtle await.
 */

export function normalizeSpeechText(rawText: string): string {
  return rawText
    .replace(/\u200B/g, '')
    .replace(/\*\*|\*/g, '')
    .replace(/[«»]/g, '')
    .replace(/_{2,}/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Deterministic 64-bit hash (two independent 32-bit FNV-1a passes over UTF-8 bytes)
 * formatted as 16 lowercase hex characters.
 */
export function hashSpeechText(cleanText: string): string {
  const bytes = new TextEncoder().encode(cleanText);

  let h1 = 0x811c9dc5;
  let h2 = 0x01000193;

  for (let i = 0; i < bytes.length; i++) {
    const b = bytes[i];
    h1 ^= b;
    h1 = Math.imul(h1, 0x01000193);

    h2 ^= b ^ ((i * 31) & 0xff);
    h2 = Math.imul(h2, 0x85ebca6b);
  }

  // Final avalanche mix
  h1 ^= h1 >>> 16;
  h1 = Math.imul(h1, 0x85ebca6b);
  h1 ^= h1 >>> 13;

  h2 ^= h2 >>> 16;
  h2 = Math.imul(h2, 0xc2b2ae35);
  h2 ^= h2 >>> 13;

  return (h1 >>> 0).toString(16).padStart(8, '0') + (h2 >>> 0).toString(16).padStart(8, '0');
}
