import type { Article } from '../types/lesson';

let cachedVoice: SpeechSynthesisVoice | null = null;

function pickGermanVoice(): SpeechSynthesisVoice | null {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return null;
  const voices = window.speechSynthesis.getVoices();
  if (!voices.length) return null;

  const exactCh = voices.find((v) => v.lang.toLowerCase() === 'de-ch');
  if (exactCh) return exactCh;

  const deDe = voices.find((v) => v.lang.toLowerCase() === 'de-de');
  if (deDe) return deDe;

  const anyDe = voices.find((v) => v.lang.toLowerCase().startsWith('de'));
  return anyDe ?? null;
}

if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
  window.speechSynthesis.onvoiceschanged = () => {
    cachedVoice = pickGermanVoice();
  };
}

export function isSpeechSupported(): boolean {
  return typeof window !== 'undefined' && 'speechSynthesis' in window;
}

/**
 * Formats a flashcard headword + article naturally for TTS (including `die` for `die (Pl.)`).
 */
export function formatCardSpeechText(article: Article | null | undefined, word: string): string {
  if (!article) return word;
  const spokenArticle = article === 'die (Pl.)' ? 'die' : article;
  return `${spokenArticle} ${word}`;
}

/**
 * Pronounces German text using Web Speech API (prefers de-CH, falls back to de-DE).
 */
export function speakGerman(rawText: string, onEnd?: () => void): void {
  if (!isSpeechSupported()) return;

  const cleanText = rawText
    .replace(/\u200B/g, '')
    .replace(/\*\*|\*/g, '')
    .replace(/[«»]/g, '')
    .replace(/_{2,}/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  if (!cleanText) return;

  try {
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(cleanText);
    const voice = cachedVoice ?? pickGermanVoice();
    if (voice) {
      cachedVoice = voice;
      utterance.voice = voice;
      utterance.lang = voice.lang;
    } else {
      utterance.lang = 'de-CH';
    }
    utterance.rate = 0.92;
    if (onEnd) {
      utterance.onend = onEnd;
      utterance.onerror = onEnd;
    }
    window.speechSynthesis.speak(utterance);
  } catch {
    onEnd?.();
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
