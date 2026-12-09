import type { Flashcard, SrsRating, SrsState, UiLang } from '../types/lesson';

const DAY_MS = 24 * 60 * 60 * 1000;
const DEFAULT_EASE = 2.5;

/**
 * Formats a local Date into YYYY-MM-DD using true local calendar boundaries (00:00).
 */
export function formatLocalDateKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/**
 * Returns the logical study calendar Date (DST-safe) applying the user's day cutoff hour
 * (e.g. cutoffHour = 5 means 00:30 still belongs to the previous study day).
 */
export function getStudyDayDate(now = Date.now(), cutoffHour = 0): Date {
  const cur = new Date(now);
  const shift = cutoffHour > 0 && cur.getHours() < cutoffHour ? -1 : 0;
  return new Date(cur.getFullYear(), cur.getMonth(), cur.getDate() + shift, 0, 0, 0, 0);
}

export function getStudyDayKey(now = Date.now(), cutoffHour = 0): string {
  return formatLocalDateKey(getStudyDayDate(now, cutoffHour));
}

/**
 * Returns local study-day start timestamp (cutoffHour:00:00.000) `offsetDays` days from `now`.
 * DST-safe via Date(year, month, day + offsetDays, cutoffHour).
 */
export function getStudyDayStartMs(
  offsetDays: number,
  now = Date.now(),
  cutoffHour = 0
): number {
  const base = getStudyDayDate(now, cutoffHour);
  return new Date(
    base.getFullYear(),
    base.getMonth(),
    base.getDate() + offsetDays,
    cutoffHour,
    0,
    0,
    0
  ).getTime();
}

export function createInitialSrsState(now = Date.now()): SrsState {
  return {
    reps: 0,
    intervalDays: 0,
    ease: DEFAULT_EASE,
    lapses: 0,
    dueAt: now,
  };
}

export function previewRatingIntervalDays(
  prev: SrsState | undefined,
  rating: SrsRating
): number {
  const base = prev ?? createInitialSrsState(0);

  if (rating === 'again') return 0;

  if (rating === 'hard') {
    if (base.reps === 0) return 1;
    if (base.reps === 1) return 2;
    return Math.max(2, Math.round(base.intervalDays * 1.2));
  }

  if (rating === 'good') {
    if (base.reps === 0) return 1;
    if (base.reps === 1) return 3;
    return Math.max(4, Math.round(base.intervalDays * base.ease));
  }

  // easy
  if (base.reps === 0) return 4;
  if (base.reps === 1) return 6;
  return Math.max(7, Math.round(base.intervalDays * base.ease * 1.3));
}

/**
 * Standard SM-2 4-rating update:
 * - again: reset reps, lapse++, ease -0.20, due immediately
 * - hard:  ease -0.15
 * - good:  ease unchanged (prevents runaway ease inflation)
 * - easy:  ease +0.15
 */
export function reviewCard(
  prev: SrsState | undefined,
  rating: SrsRating,
  now = Date.now(),
  cutoffHour = 0
): SrsState {
  const base = prev ?? createInitialSrsState(now);

  if (rating === 'again') {
    return {
      reps: 0,
      intervalDays: 0,
      ease: Math.max(1.3, Number((base.ease - 0.2).toFixed(2))),
      lapses: base.lapses + 1,
      dueAt: now,
      lastReviewedAt: now,
    };
  }

  const nextInterval = previewRatingIntervalDays(base, rating);
  let easeDelta = 0;
  if (rating === 'hard') easeDelta = -0.15;
  if (rating === 'easy') easeDelta = 0.15;

  const nextEase = Math.min(3.0, Math.max(1.3, Number((base.ease + easeDelta).toFixed(2))));
  const dueAt = Math.max(now + 60 * 1000, getStudyDayStartMs(nextInterval, now, cutoffHour));

  return {
    reps: base.reps + 1,
    intervalDays: nextInterval,
    ease: nextEase,
    lapses: base.lapses,
    dueAt,
    lastReviewedAt: now,
  };
}

export function formatIntervalRu(days: number, lang: UiLang = 'ru'): string {
  if (lang === 'en') {
    if (days <= 0) return 'now';
    return days === 1 ? '1 day' : `${days} days`;
  }
  if (lang === 'it') {
    if (days <= 0) return 'ora';
    return days === 1 ? '1 giorno' : `${days} giorni`;
  }
  if (days <= 0) {
    if (lang === 'es') return 'ahora';
    return lang === 'uk' ? 'зараз' : 'сейчас';
  }
  if (lang === 'es') {
    return days === 1 ? '1 día' : `${days} días`;
  }
  const mod10 = days % 10;
  const mod100 = days % 100;
  if (mod10 === 1 && mod100 !== 11) return `${days} день`;
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) {
    return lang === 'uk' ? `${days} дні` : `${days} дня`;
  }
  return lang === 'uk' ? `${days} днів` : `${days} дней`;
}

export function formatIntervalShortRu(days: number, lang: UiLang = 'ru'): string {
  if (lang === 'en') return days <= 0 ? 'now' : `${days} d`;
  if (lang === 'it') return days <= 0 ? 'ora' : `${days} g`;
  if (days <= 0) {
    if (lang === 'es') return 'ahora';
    return lang === 'uk' ? 'зараз' : 'сейчас';
  }
  if (lang === 'es') return `${days} d`;
  return `${days} дн.`;
}

export interface DeckStats {
  total: number;
  unseenCount: number;
  newTodayRemaining: number;
  dueReviewCount: number;
  dueTodayTotal: number;
  learnedCount: number;
  nextDueDays: number | null;
}

/**
 * Computes Global Anki deck stats.
 * The daily new-card budget is enforced GLOBALLY across the entire Anki deck
 * (using total `introducedTodayIds.length`), keeping badge and scoped filters consistent.
 */
export function computeDeckStats(
  cards: Pick<Flashcard, 'id'>[],
  srsCards: Record<string, SrsState>,
  options: {
    dailyNewLimit?: number;
    introducedTodayIds?: string[];
    extraNewBudget?: number;
    now?: number;
    cutoffHour?: number;
  } = {}
): DeckStats {
  const {
    dailyNewLimit = 10,
    introducedTodayIds = [],
    extraNewBudget = 0,
    now = Date.now(),
    cutoffHour = 0,
  } = options;

  const globalIntroducedToday = introducedTodayIds.length;

  let unseenCount = 0;
  let dueReviewCount = 0;
  let learnedCount = 0;
  let earliestFutureDue: number | null = null;

  for (const card of cards) {
    const state = srsCards[card.id];
    if (!state) {
      unseenCount++;
    } else {
      if (state.reps > 0) learnedCount++;
      if (state.dueAt <= now) {
        dueReviewCount++;
      } else if (earliestFutureDue === null || state.dueAt < earliestFutureDue) {
        earliestFutureDue = state.dueAt;
      }
    }
  }

  const allowedNewToday = Math.max(0, dailyNewLimit + extraNewBudget - globalIntroducedToday);
  const newTodayRemaining = Math.min(unseenCount, allowedNewToday);

  let nextDueDays: number | null = null;
  if (earliestFutureDue !== null) {
    const todayStart = getStudyDayStartMs(0, now, cutoffHour);
    const dueStart = getStudyDayStartMs(0, earliestFutureDue, cutoffHour);
    const diffDays = Math.round((dueStart - todayStart) / DAY_MS);
    nextDueDays = Math.max(1, diffDays);
  }

  return {
    total: cards.length,
    unseenCount,
    newTodayRemaining,
    dueReviewCount,
    dueTodayTotal: dueReviewCount + newTodayRemaining,
    learnedCount,
    nextDueDays,
  };
}

/**
 * Fisher-Yates shuffle returning a new array without mutating the input.
 */
export function shuffleItems<T>(items: readonly T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

/**
 * Builds the Global Anki queue:
 * Due review cards ALWAYS come first (oldest due first so overdue items are never buried
 * behind new cards), followed by up to `newCardLimit` unseen cards (sampled randomly when
 * `shuffle` is enabled).
 */
export function buildDueQueue<T extends { id: string }>(
  cards: T[],
  srsCards: Record<string, SrsState>,
  options: {
    newCardLimit?: number;
    now?: number;
    shuffle?: boolean;
  } = {}
): T[] {
  const { newCardLimit = 10, now = Date.now(), shuffle = false } = options;
  const dueReviews: { card: T; dueAt: number }[] = [];
  const unseenCards: T[] = [];

  for (const card of cards) {
    const state = srsCards[card.id];
    if (!state) {
      unseenCards.push(card);
    } else if (state.dueAt <= now) {
      dueReviews.push({ card, dueAt: state.dueAt });
    }
  }

  dueReviews.sort((a, b) => a.dueAt - b.dueAt);
  const orderedDue = dueReviews.map((item) => item.card);
  const pickedNew = shuffle
    ? shuffleItems(unseenCards).slice(0, newCardLimit)
    : unseenCards.slice(0, newCardLimit);

  return [...orderedDue, ...pickedNew];
}
