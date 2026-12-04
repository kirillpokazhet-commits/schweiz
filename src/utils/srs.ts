import type { Flashcard, SrsState } from '../types/lesson';

const DAY_MS = 24 * 60 * 60 * 1000;
const DEFAULT_EASE = 2.5;

export function createInitialSrsState(now = Date.now()): SrsState {
  return {
    reps: 0,
    intervalDays: 0,
    ease: DEFAULT_EASE,
    lapses: 0,
    dueAt: now,
  };
}

/**
 * Computes the next SM-2 state when the user presses "Повторить" (again) or "Знаю" (know).
 */
export function reviewCard(prev: SrsState | undefined, outcome: 'again' | 'know', now = Date.now()): SrsState {
  const base = prev ?? createInitialSrsState(now);

  if (outcome === 'again') {
    return {
      reps: 0,
      intervalDays: 0,
      ease: Math.max(1.3, Number((base.ease - 0.2).toFixed(2))),
      lapses: base.lapses + 1,
      dueAt: now,
      lastReviewedAt: now,
    };
  }

  let nextInterval: number;
  if (base.reps === 0) {
    nextInterval = 1;
  } else if (base.reps === 1) {
    nextInterval = 3;
  } else {
    nextInterval = Math.max(4, Math.round(base.intervalDays * base.ease));
  }

  const nextEase = Math.min(2.8, Math.max(1.3, Number((base.ease + 0.05).toFixed(2))));

  return {
    reps: base.reps + 1,
    intervalDays: nextInterval,
    ease: nextEase,
    lapses: base.lapses,
    dueAt: now + nextInterval * DAY_MS,
    lastReviewedAt: now,
  };
}

export function previewKnowIntervalDays(prev: SrsState | undefined): number {
  if (!prev || prev.reps === 0) return 1;
  if (prev.reps === 1) return 3;
  return Math.max(4, Math.round(prev.intervalDays * prev.ease));
}

export function formatIntervalRu(days: number): string {
  if (days <= 0) return 'сейчас';
  const mod10 = days % 10;
  const mod100 = days % 100;
  if (mod10 === 1 && mod100 !== 11) return `${days} день`;
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) return `${days} дня`;
  return `${days} дней`;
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
  newCount: number;
  dueReviewCount: number;
  dueTotal: number;
  learnedCount: number;
}

export function computeDeckStats(
  cards: Pick<Flashcard, 'id'>[],
  srsCards: Record<string, SrsState>,
  now = Date.now()
): DeckStats {
  let newCount = 0;
  let dueReviewCount = 0;
  let learnedCount = 0;

  for (const card of cards) {
    const state = srsCards[card.id];
    if (!state) {
      newCount++;
    } else {
      if (state.reps > 0) learnedCount++;
      if (state.dueAt <= now) dueReviewCount++;
    }
  }

  return {
    total: cards.length,
    newCount,
    dueReviewCount,
    dueTotal: newCount + dueReviewCount,
    learnedCount,
  };
}

/**
 * Builds an Anki review queue: due review cards first (oldest due first), then new cards.
 */
export function buildDueQueue<T extends { id: string }>(
  cards: T[],
  srsCards: Record<string, SrsState>,
  now = Date.now()
): T[] {
  const dueReviews: { card: T; dueAt: number }[] = [];
  const newCards: T[] = [];

  for (const card of cards) {
    const state = srsCards[card.id];
    if (!state) {
      newCards.push(card);
    } else if (state.dueAt <= now) {
      dueReviews.push({ card, dueAt: state.dueAt });
    }
  }

  dueReviews.sort((a, b) => a.dueAt - b.dueAt);
  return [...dueReviews.map((item) => item.card), ...newCards];
}
