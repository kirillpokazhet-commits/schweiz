import type { Flashcard, SrsRating, SrsState } from '../types/lesson';

const DAY_MS = 24 * 60 * 60 * 1000;
const DEFAULT_EASE = 2.5;

/**
 * Formats a local Date into YYYY-MM-DD using true local calendar boundaries (00:00).
 * Using true local midnight ensures late-night (00:05) and morning (09:29) of the same
 * calendar date count as ONE day instead of inflating streaks to 2 days.
 */
export function formatLocalDateKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getStudyDayKey(now = Date.now()): string {
  return formatLocalDateKey(new Date(now));
}

/**
 * Returns local midnight (00:00:00.000) timestamp `offsetDays` calendar days from `now`.
 * DST-safe because it uses Date(year, month, day + offsetDays) instead of adding 86400000ms.
 */
export function getStudyDayStartMs(offsetDays: number, now = Date.now()): number {
  const cur = new Date(now);
  return new Date(cur.getFullYear(), cur.getMonth(), cur.getDate() + offsetDays, 0, 0, 0, 0).getTime();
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
 * Computes the next spaced-repetition state for 4 ratings: again / hard / good / easy.
 */
export function reviewCard(
  prev: SrsState | undefined,
  rating: SrsRating,
  now = Date.now()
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
  let easeDelta = 0.05;
  if (rating === 'hard') easeDelta = -0.15;
  if (rating === 'easy') easeDelta = 0.15;

  const nextEase = Math.min(3.0, Math.max(1.3, Number((base.ease + easeDelta).toFixed(2))));
  const dueAt = Math.max(now + 60 * 1000, getStudyDayStartMs(nextInterval, now));

  return {
    reps: base.reps + 1,
    intervalDays: nextInterval,
    ease: nextEase,
    lapses: base.lapses,
    dueAt,
    lastReviewedAt: now,
  };
}

export function formatIntervalRu(days: number): string {
  if (days <= 0) return 'сейчас';
  const mod10 = days % 10;
  const mod100 = days % 100;
  if (mod10 === 1 && mod100 !== 11) return `${days} день`;
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) return `${days} дня`;
  return `${days} дней`;
}

export function formatIntervalShortRu(days: number): string {
  if (days <= 0) return 'сейчас';
  return `${days} дн.`;
}

export function isCardDue(state: SrsState | undefined, now = Date.now()): boolean {
  if (!state) return true;
  return state.dueAt <= now;
}

export function isCardLearned(state: SrsState | undefined): boolean {
  return Boolean(state && state.reps > 0);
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

export function computeDeckStats(
  cards: Pick<Flashcard, 'id'>[],
  srsCards: Record<string, SrsState>,
  options: {
    dailyNewLimit?: number;
    introducedTodayIds?: string[];
    extraNewBudget?: number;
    now?: number;
  } = {}
): DeckStats {
  const {
    dailyNewLimit = 10,
    introducedTodayIds = [],
    extraNewBudget = 0,
    now = Date.now(),
  } = options;

  const deckIds = new Set(cards.map((c) => c.id));
  const introducedInDeckToday = introducedTodayIds.filter((id) => deckIds.has(id)).length;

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

  const allowedNewToday = Math.max(0, dailyNewLimit + extraNewBudget - introducedInDeckToday);
  const newTodayRemaining = Math.min(unseenCount, allowedNewToday);

  const nextDueDays =
    earliestFutureDue !== null
      ? Math.max(1, Math.ceil((earliestFutureDue - now) / DAY_MS))
      : null;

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
 * Builds the spaced-repetition queue: due review cards first (oldest due first),
 * followed by up to `newCardLimit` unseen cards. When `shuffle` is enabled,
 * unseen cards are sampled across the deck and the round order is randomized.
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

  if (!shuffle) {
    return [...dueReviews.map((item) => item.card), ...unseenCards.slice(0, newCardLimit)];
  }

  const pickedNew = shuffleItems(unseenCards).slice(0, newCardLimit);
  return shuffleItems([...dueReviews.map((item) => item.card), ...pickedNew]);
}

export interface WordStrengthStats {
  total: number;
  strongCount: number;
  learningCount: number;
  weakCount: number;
  newCount: number;
}

export function computeStrengthStats(
  cards: Pick<Flashcard, 'id'>[],
  srsCards: Record<string, SrsState>
): WordStrengthStats {
  let strongCount = 0;
  let learningCount = 0;
  let weakCount = 0;
  let newCount = 0;

  for (const card of cards) {
    const st = srsCards[card.id];
    if (!st) {
      newCount++;
    } else if (st.reps === 0) {
      weakCount++;
    } else if (st.reps >= 2 || st.intervalDays >= 4) {
      strongCount++;
    } else {
      learningCount++;
    }
  }

  return { total: cards.length, strongCount, learningCount, weakCount, newCount };
}
