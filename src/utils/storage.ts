import type { AppStorageState, SrsState } from '../types/lesson';

const STORAGE_KEY = 'schritte_a12_ch_state_v1';

const EMPTY_STATE: AppStorageState = {
  version: 1,
  lessonProgress: {},
  srsCards: {},
};

export function loadStorageState(): AppStorageState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return { ...EMPTY_STATE, lessonProgress: {}, srsCards: {} };
    const parsed = JSON.parse(raw) as Partial<AppStorageState>;
    return {
      version: 1,
      lessonProgress: parsed.lessonProgress ?? {},
      srsCards: parsed.srsCards ?? {},
    };
  } catch {
    return { ...EMPTY_STATE, lessonProgress: {}, srsCards: {} };
  }
}

export function saveStorageState(state: AppStorageState): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore quota errors in restricted browsing contexts.
  }
}

export function markExerciseCompleted(
  state: AppStorageState,
  lessonId: number,
  exerciseId: string
): AppStorageState {
  const current = state.lessonProgress[lessonId]?.completedExerciseIds ?? [];
  if (current.includes(exerciseId)) return state;
  const next: AppStorageState = {
    ...state,
    lessonProgress: {
      ...state.lessonProgress,
      [lessonId]: {
        completedExerciseIds: [...current, exerciseId],
      },
    },
  };
  saveStorageState(next);
  return next;
}

export function resetLessonExercises(state: AppStorageState, lessonId: number): AppStorageState {
  const next: AppStorageState = {
    ...state,
    lessonProgress: {
      ...state.lessonProgress,
      [lessonId]: { completedExerciseIds: [] },
    },
  };
  saveStorageState(next);
  return next;
}

export function updateCardSrs(
  state: AppStorageState,
  cardId: string,
  cardState: SrsState
): AppStorageState {
  const next: AppStorageState = {
    ...state,
    srsCards: {
      ...state.srsCards,
      [cardId]: cardState,
    },
  };
  saveStorageState(next);
  return next;
}

export function resetCardsSrs(state: AppStorageState, cardIds: string[]): AppStorageState {
  const nextCards = { ...state.srsCards };
  for (const id of cardIds) {
    delete nextCards[id];
  }
  const next: AppStorageState = {
    ...state,
    srsCards: nextCards,
  };
  saveStorageState(next);
  return next;
}
