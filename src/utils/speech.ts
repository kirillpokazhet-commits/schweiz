import type { Article, SpeechEngine, SpeechLangPref, SpeechRate } from '../types/lesson';
import { hashSpeechText, normalizeSpeechText } from './speechHash';

export interface GermanVoiceOption {
  voiceURI: string;
  name: string;
  lang: string;
  localService: boolean;
}

interface SpeechConfig {
  speechEngine: SpeechEngine;
  speechLang: SpeechLangPref;
  speechVoiceURI: string | null;
  speechRate: SpeechRate;
}

let activeConfig: SpeechConfig = {
  speechEngine: 'swiss',
  speechLang: 'auto',
  speechVoiceURI: null,
  speechRate: 0.92,
};

const AUDIO_BASE_PATH = './audio/katja/';
let knownSwissHashes: Set<string> | null = null;
let manifestLoadStarted = false;

let activeAudio: HTMLAudioElement | null = null;
let audioCtx: AudioContext | null = null;
let activeSource: AudioBufferSourceNode | null = null;
let activeUtterance: SpeechSynthesisUtterance | null = null;
const decodedBufferCache = new Map<string, AudioBuffer>();
const MAX_BUFFER_CACHE = 40;
let playbackToken = 0;
let activeSpeakingKey: string | null = null;
const speakingListeners = new Set<() => void>();

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (audioCtx) return audioCtx;
  const Ctor =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctor) return null;
  try {
    audioCtx = new Ctor();
    return audioCtx;
  } catch {
    return null;
  }
}

function setActiveSpeakingKey(next: string | null): void {
  if (activeSpeakingKey === next) return;
  activeSpeakingKey = next;
  for (const cb of speakingListeners) {
    try {
      cb();
    } catch {
      // Ignore subscriber errors
    }
  }
}

export function getActiveSpeakingKey(): string | null {
  return activeSpeakingKey;
}

export function subscribeSpeakingChange(cb: () => void): () => void {
  speakingListeners.add(cb);
  return () => {
    speakingListeners.delete(cb);
  };
}

function ensureAudioManifestLoaded(): void {
  if (manifestLoadStarted || typeof window === 'undefined' || typeof fetch !== 'function') {
    return;
  }
  manifestLoadStarted = true;
  fetch(`${AUDIO_BASE_PATH}manifest.json`)
    .then((res) => (res.ok ? res.json() : null))
    .then((data: { hashes?: unknown } | null) => {
      if (data && Array.isArray(data.hashes)) {
        knownSwissHashes = new Set(
          data.hashes.filter((h): h is string => typeof h === 'string')
        );
      } else {
        manifestLoadStarted = false;
      }
    })
    .catch(() => {
      manifestLoadStarted = false;
      // Offline or missing manifest: speech engine still tries MP3 and falls back on error
    });
}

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

export function isSystemSpeechSupported(): boolean {
  return typeof window !== 'undefined' && 'speechSynthesis' in window;
}

export function isSpeechSupported(): boolean {
  return (
    typeof window !== 'undefined' &&
    (typeof Audio !== 'undefined' || 'speechSynthesis' in window)
  );
}

export function configureSpeech(patch: Partial<SpeechConfig>): void {
  activeConfig = { ...activeConfig, ...patch };
  if (activeConfig.speechEngine === 'swiss') {
    ensureAudioManifestLoaded();
  }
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
  if (!isSystemSpeechSupported()) return [];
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
  if (!isSystemSpeechSupported()) {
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
  engine?: SpeechEngine;
  rate?: SpeechRate;
  lang?: SpeechLangPref;
  voiceURI?: string | null;
}

function stopActiveAudio(): void {
  if (activeSource) {
    try {
      activeSource.onended = null;
      activeSource.stop();
      activeSource.disconnect();
    } catch {
      // Ignore Web Audio stop errors
    }
    activeSource = null;
  }
  if (activeAudio) {
    try {
      activeAudio.onended = null;
      activeAudio.onerror = null;
      activeAudio.onloadedmetadata = null;
      activeAudio.pause();
      activeAudio.removeAttribute('src');
      activeAudio.load();
    } catch {
      // Ignore audio stop errors
    }
  }
}

function speakViaSystem(
  cleanText: string,
  prefLang: SpeechLangPref,
  prefVoiceURI: string | null,
  rate: SpeechRate,
  token: number,
  onEnd?: () => void
): void {
  if (!isSystemSpeechSupported()) {
    if (token === playbackToken) onEnd?.();
    return;
  }

  try {
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(cleanText);
    activeUtterance = utterance;
    const { voice, lang } = resolveVoice(prefLang, prefVoiceURI);
    if (voice) {
      utterance.voice = voice;
    }
    utterance.lang = lang;
    utterance.rate = rate;
    const done = () => {
      if (activeUtterance === utterance) activeUtterance = null;
      if (token === playbackToken) onEnd?.();
    };
    utterance.onend = done;
    utterance.onerror = done;
    window.speechSynthesis.speak(utterance);
  } catch {
    activeUtterance = null;
    if (token === playbackToken) onEnd?.();
  }
}

/**
 * Pronounces German text using bundled neural audio (de-DE-KatjaNeural) by default,
 * with automatic fallback to Web Speech API when offline/uncached or when system voice is selected.
 */
export function speakGerman(
  rawText: string,
  optionsOrOnEnd?: SpeakOptions | (() => void)
): void {
  if (!isSpeechSupported()) return;

  const opts: SpeakOptions =
    typeof optionsOrOnEnd === 'function' ? { onEnd: optionsOrOnEnd } : (optionsOrOnEnd ?? {});

  const cleanText = normalizeSpeechText(rawText);
  if (!cleanText) return;

  const engine = opts.engine ?? activeConfig.speechEngine;
  const prefLang = opts.lang ?? activeConfig.speechLang;
  const prefVoiceURI =
    opts.voiceURI !== undefined ? opts.voiceURI : activeConfig.speechVoiceURI;
  const rate = opts.rate ?? activeConfig.speechRate;

  const token = ++playbackToken;
  stopActiveAudio();
  if (isSystemSpeechSupported()) {
    try {
      window.speechSynthesis.cancel();
    } catch {
      // Ignore
    }
  }

  const finish = () => {
    if (token === playbackToken) {
      setActiveSpeakingKey(null);
      opts.onEnd?.();
    }
  };

  setActiveSpeakingKey(cleanText);

  if (engine === 'swiss' && (typeof Audio !== 'undefined' || getAudioContext() !== null)) {
    ensureAudioManifestLoaded();
    const hash = hashSpeechText(cleanText);

    // If manifest is loaded and doesn't contain this text, fall back immediately without a 404
    if (knownSwissHashes && !knownSwissHashes.has(hash)) {
      speakViaSystem(cleanText, prefLang, prefVoiceURI, rate, token, finish);
      return;
    }

    let settled = false;
    const fallbackToSystem = () => {
      if (settled || token !== playbackToken) return;
      settled = true;
      speakViaSystem(cleanText, prefLang, prefVoiceURI, rate, token, finish);
    };

    const mp3Url = `${AUDIO_BASE_PATH}${hash}.mp3`;
    const ctx = getAudioContext();

    // Prefer Web Audio API so iOS Safari never spawns a persistent Lock Screen Now Playing widget
    if (ctx) {
      if (ctx.state === 'suspended') {
        void ctx.resume().catch(() => {});
      }

      const playBuffer = (buffer: AudioBuffer) => {
        if (settled || token !== playbackToken) return;
        if (ctx.state === 'suspended') {
          settled = true;
          finish();
          return;
        }
        try {
          const source = ctx.createBufferSource();
          source.buffer = buffer;
          source.playbackRate.value = rate;
          source.connect(ctx.destination);
          activeSource = source;
          source.onended = () => {
            if (activeSource === source) activeSource = null;
            if (settled || token !== playbackToken) return;
            settled = true;
            finish();
          };
          source.start(0);
        } catch {
          fallbackToSystem();
        }
      };

      const cached = decodedBufferCache.get(hash);
      if (cached) {
        playBuffer(cached);
        return;
      }

      fetch(mp3Url)
        .then((res) => {
          if (!res.ok) throw new Error(`HTTP ${res.status}`);
          return res.arrayBuffer();
        })
        .then((arr) => ctx.decodeAudioData(arr))
        .then((buffer) => {
          if (decodedBufferCache.size >= MAX_BUFFER_CACHE) {
            const oldestKey = decodedBufferCache.keys().next().value;
            if (oldestKey !== undefined) decodedBufferCache.delete(oldestKey);
          }
          decodedBufferCache.set(hash, buffer);
          playBuffer(buffer);
        })
        .catch(() => {
          fallbackToSystem();
        });
      return;
    }

    const audio = activeAudio ?? new Audio();
    activeAudio = audio;

    audio.onended = () => {
      if (settled || token !== playbackToken) return;
      settled = true;
      stopActiveAudio();
      finish();
    };
    audio.onerror = fallbackToSystem;
    audio.onloadedmetadata = () => {
      if (token === playbackToken) {
        audio.playbackRate = rate;
      }
    };

    audio.defaultPlaybackRate = rate;
    audio.src = mp3Url;
    audio.playbackRate = rate;
    if ('preservesPitch' in audio) {
      audio.preservesPitch = true;
    }

    const playPromise = audio.play();
    if (playPromise && typeof playPromise.catch === 'function') {
      playPromise.catch((err: unknown) => {
        if (settled || token !== playbackToken) return;
        const name = err && typeof err === 'object' && 'name' in err ? String(err.name) : '';
        // Autoplay blocked or aborted by rapid re-tap: do not fall back to robotic system TTS
        if (name === 'NotAllowedError' || name === 'AbortError') {
          settled = true;
          finish();
          return;
        }
        fallbackToSystem();
      });
    }
    return;
  }

  speakViaSystem(cleanText, prefLang, prefVoiceURI, rate, token, finish);
}

export function stopSpeaking(): void {
  playbackToken++;
  setActiveSpeakingKey(null);
  stopActiveAudio();
  activeUtterance = null;
  if (isSystemSpeechSupported()) {
    try {
      window.speechSynthesis.cancel();
    } catch {
      // Ignore
    }
  }
}
