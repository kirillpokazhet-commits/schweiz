import type { Flashcard, SrsRating, SrsState } from '../types/lesson';

const DAY_MS = 24 * 60 * 60 * 1000;
const STUDY_DAY_ROLLOVER_HOUR = 4; // New study day starts at 04:00 local time (like Anki)
const DEFAULT_EASE = 2.5;

/**
 * Returns local study day key (YYYY-MM-DD) where the day flips at 04:00 local time.
 */
export function getStudyDayKey(now = Date.now()): string {
  const shifted = new Date(now - STUDY_DAY_ROLLOVER_HOUR * 60 * 60 * 1000);
  const y = shifted.getFullYear();
  const m = String(shifted.getMonth() + 1).padStart(2, '0');
  const d = String(shifted.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/**
 * Returns the timestamp (ms) of 04:00 local time `offsetDays` days from the current study day.
 * This ensures cards scheduled for "1 day" are ready the next morning instead of drifting to late night.
 */
export function getStudyDayStartMs(offsetDays: number, now = Date.now()): number {
  const shifted = new Date(now - STUDY_DAY_ROLLOVER_HOUR * 60 * 60 * 1000);
  const start = new Date(
    shifted.getFullYear(),
    shifted.getMonth(),
    shifted.getDate() + offsetDays,
    STUDY_DAY_ROLLOVER_HOUR,
    0,
    0,
    0
  );
  return start.getTime();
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
 * Computes the next SM-2 state for 4 ratings: again / hard / good / easy.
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
    dailyNewLimit = 15,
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
 * Builds an Anki review queue: due review cards first (oldest due first),
 * followed by up to `newCardLimit` unseen cards.
 */
export function buildDueQueue<T extends { id: string }>(
  cards: T[],
  srsCards: Record<string, SrsState>,
  options: {
    newCardLimit?: number;
    now?: number;
  } = {}
): T[] {
  const { newCardLimit = 15, now = Date.now() } = options;
  const dueReviews: { card: T; dueAt: number }[] = [];
  const newCards: T[] = [];

  for (const card of cards) {
    const state = srsCards[card.id];
    if (!state) {
      if (newCards.length < newCardLimit) {
        newCards.push(card);
      }
    } else if (state.dueAt <= now) {
      dueReviews.push({ card, dueAt: state.dueAt });
    }
  }

  dueReviews.sort((a, b) => a.dueAt - b.dueAt);
  return [...dueReviews.map((item) => item.card), ...newCards];
}

export interface WordStrengthStats {
  total: number;
  strongCount: number;
  learningCount: number;
  weakCount: number;
  newCount: number;
}

/**
 * Busuu-inspired memory strength distribution for the Words Hub.
 */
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

