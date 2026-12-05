import type { Article, SpeechLangPref, SpeechRate } from '../types/lesson';

export interface GermanVoiceOption {
  voiceURI: string;
  name: string;
  lang: string;
  localService: boolean;
}

interface SpeechConfig {
  speechLang: SpeechLangPref;
  speechVoiceURI: string | null;
  speechRate: SpeechRate;
}

let activeConfig: SpeechConfig = {
  speechLang: 'auto',
  speechVoiceURI: null,
  speechRate: 0.92,
};

const voiceListeners = new Set<() => void>();

function notifyVoiceListeners() {
  for (const cb of voiceListeners) {
    try {
      cb();
    } catch {
      // Ignore subscriber errors
    }
  }
}

if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
  window.speechSynthesis.addEventListener?.('voiceschanged', notifyVoiceListeners);
  if (!window.speechSynthesis.addEventListener) {
    window.speechSynthesis.onvoiceschanged = notifyVoiceListeners;
  }
}

export function isSpeechSupported(): boolean {
  return typeof window !== 'undefined' && 'speechSynthesis' in window;
}

export function configureSpeech(patch: Partial<SpeechConfig>): void {
  activeConfig = { ...activeConfig, ...patch };
}

export function subscribeVoicesChanged(cb: () => void): () => void {
  voiceListeners.add(cb);
  return () => {
    voiceListeners.delete(cb);
  };
}

function langSortRank(lang: string): number {
  const lower = lang.toLowerCase();
  if (lower === 'de-ch') return 0;
  if (lower === 'de-de') return 1;
  if (lower === 'de-at') return 2;
  if (lower.startsWith('de')) return 3;
  return 9;
}

/**
 * Returns all German system voices sorted by CH → DE → AT → other, then by name.
 */
export function getGermanVoices(): GermanVoiceOption[] {
  if (!isSpeechSupported()) return [];
  const voices = window.speechSynthesis.getVoices();
  if (!voices.length) return [];

  const seen = new Set<string>();
  const german: GermanVoiceOption[] = [];

  for (const v of voices) {
    if (!v.lang.toLowerCase().startsWith('de')) continue;
    const key = v.voiceURI || `${v.name}-${v.lang}`;
    if (seen.has(key)) continue;
    seen.add(key);
    german.push({
      voiceURI: v.voiceURI,
      name: v.name,
      lang: v.lang,
      localService: v.localService,
    });
  }

  german.sort((a, b) => {
    const rankDiff = langSortRank(a.lang) - langSortRank(b.lang);
    if (rankDiff !== 0) return rankDiff;
    return a.name.localeCompare(b.name);
  });

  return german;
}

function resolveVoice(
  prefLang: SpeechLangPref,
  prefVoiceURI: string | null
): { voice: SpeechSynthesisVoice | null; lang: string } {
  if (!isSpeechSupported()) {
    return { voice: null, lang: prefLang === 'auto' ? 'de-CH' : prefLang };
  }

  const voices = window.speechSynthesis.getVoices();
  if (!voices.length) {
    return { voice: null, lang: prefLang === 'auto' ? 'de-CH' : prefLang };
  }

  // 1. Explicit voice chosen by user
  if (prefVoiceURI) {
    const exact = voices.find((v) => v.voiceURI === prefVoiceURI);
    if (exact) {
      return { voice: exact, lang: exact.lang };
    }
  }

  const germanVoices = voices.filter((v) => v.lang.toLowerCase().startsWith('de'));
  const pickByLang = (target: string) =>
    germanVoices.find((v) => v.lang.toLowerCase() === target.toLowerCase()) ?? null;

  // 2. Explicit German region preference
  if (prefLang !== 'auto') {
    const regional = pickByLang(prefLang);
    if (regional) {
      return { voice: regional, lang: regional.lang };
    }
    // Fall back to another German voice while requesting preferred BCP-47 lang
    const fallback = pickByLang('de-DE') ?? germanVoices[0] ?? null;
    return { voice: fallback, lang: prefLang };
  }

  // 3. Auto preference: de-CH → de-DE → de-AT → any de
  const best =
    pickByLang('de-CH') ?? pickByLang('de-DE') ?? pickByLang('de-AT') ?? germanVoices[0] ?? null;

  return {
    voice: best,
    lang: best ? best.lang : 'de-CH',
  };
}

/**
 * Formats a flashcard headword + article naturally for TTS (including `die` for `die (Pl.)`).
 */
export function formatCardSpeechText(article: Article | null | undefined, word: string): string {
  if (!article) return word;
  const spokenArticle = article === 'die (Pl.)' ? 'die' : article;
  return `${spokenArticle} ${word}`;
}

export interface SpeakOptions {
  onEnd?: () => void;
  rate?: SpeechRate;
  lang?: SpeechLangPref;
  voiceURI?: string | null;
}

/**
 * Pronounces German text using Web Speech API, honoring active user voice/lang/rate settings.
 */
export function speakGerman(
  rawText: string,
  optionsOrOnEnd?: SpeakOptions | (() => void)
): void {
  if (!isSpeechSupported()) return;

  const opts: SpeakOptions =
    typeof optionsOrOnEnd === 'function' ? { onEnd: optionsOrOnEnd } : (optionsOrOnEnd ?? {});

  const cleanText = rawText
    .replace(/\u200B/g, '')
    .replace(/\*\*|\*/g, '')
    .replace(/[«»]/g, '')
    .replace(/_{2,}/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  if (!cleanText) return;

  const prefLang = opts.lang ?? activeConfig.speechLang;
  const prefVoiceURI =
    opts.voiceURI !== undefined ? opts.voiceURI : activeConfig.speechVoiceURI;
  const rate = opts.rate ?? activeConfig.speechRate;

  try {
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(cleanText);
    const { voice, lang } = resolveVoice(prefLang, prefVoiceURI);
    if (voice) {
      utterance.voice = voice;
    }
    utterance.lang = lang;
    utterance.rate = rate;
    if (opts.onEnd) {
      utterance.onend = opts.onEnd;
      utterance.onerror = opts.onEnd;
    }
    window.speechSynthesis.speak(utterance);
  } catch {
    opts.onEnd?.();
  }
}

export function stopSpeaking(): void {
  if (!isSpeechSupported()) return;
  try {
    window.speechSynthesis.cancel();
  } catch {
    // Ignore
  }
}
