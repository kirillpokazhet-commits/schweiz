import type {
  AppSettings,
  AppStorageState,
  LessonProgress,
  LessonTab,
  SrsState,
} from '../types/lesson';
import { getStudyDayKey } from './srs';

const STORAGE_KEY_V2 = 'schritte_a12_ch_state_v2';
const LEGACY_STORAGE_KEY_V1 = 'schritte_a12_ch_state_v1';

export const DEFAULT_SETTINGS: AppSettings = {
  dailyNewLimit: 15,
  cardDirection: 'de-ru',
  hideArticleOnFront: false,
};

function createEmptyState(): AppStorageState {
  return {
    version: 2,
    lessonProgress: {},
    srsCards: {},
    dailyNewLog: {},
    settings: { ...DEFAULT_SETTINGS },
  };
}

function sanitizeSrsState(raw: unknown): SrsState | null {
  if (!raw || typeof raw !== 'object') return null;
  const r = raw as Record<string, unknown>;
  if (
    typeof r.reps !== 'number' ||
    typeof r.intervalDays !== 'number' ||
    typeof r.ease !== 'number' ||
    typeof r.lapses !== 'number' ||
    typeof r.dueAt !== 'number'
  ) {
    return null;
  }
  return {
    reps: Math.max(0, Math.floor(r.reps)),
    intervalDays: Math.max(0, Math.floor(r.intervalDays)),
    ease: Math.min(3.0, Math.max(1.3, r.ease)),
    lapses: Math.max(0, Math.floor(r.lapses)),
    dueAt: r.dueAt,
    lastReviewedAt: typeof r.lastReviewedAt === 'number' ? r.lastReviewedAt : undefined,
  };
}

function sanitizeLessonProgress(raw: unknown): LessonProgress {
  if (!raw || typeof raw !== 'object') {
    return { completedExerciseIds: [], mistakenExerciseIds: [] };
  }
  const r = raw as Record<string, unknown>;
  const completed = Array.isArray(r.completedExerciseIds)
    ? r.completedExerciseIds.filter((v): v is string => typeof v === 'string')
    : [];
  const mistaken = Array.isArray(r.mistakenExerciseIds)
    ? r.mistakenExerciseIds.filter((v): v is string => typeof v === 'string')
    : [];
  const lastTab =
    r.lastTab === 'theory' || r.lastTab === 'trainer' || r.lastTab === 'cards'
      ? r.lastTab
      : undefined;

  return {
    completedExerciseIds: Array.from(new Set(completed)),
    mistakenExerciseIds: Array.from(new Set(mistaken)),
    lastTab,
  };
}

function sanitizeSettings(raw: unknown): AppSettings {
  if (!raw || typeof raw !== 'object') return { ...DEFAULT_SETTINGS };
  const r = raw as Record<string, unknown>;
  const dailyNewLimit =
    typeof r.dailyNewLimit === 'number' && r.dailyNewLimit >= 5 && r.dailyNewLimit <= 100
      ? Math.round(r.dailyNewLimit)
      : DEFAULT_SETTINGS.dailyNewLimit;
  const cardDirection = r.cardDirection === 'ru-de' ? 'ru-de' : 'de-ru';
  const hideArticleOnFront = Boolean(r.hideArticleOnFront);
  return { dailyNewLimit, cardDirection, hideArticleOnFront };
}

function parseAndSanitize(parsed: unknown): AppStorageState {
  if (!parsed || typeof parsed !== 'object') return createEmptyState();
  const obj = parsed as Record<string, unknown>;

  const lessonProgress: Record<number, LessonProgress> = {};
  if (obj.lessonProgress && typeof obj.lessonProgress === 'object') {
    for (const [k, v] of Object.entries(obj.lessonProgress as Record<string, unknown>)) {
      const id = Number(k);
      if (Number.isInteger(id) && id > 0) {
        lessonProgress[id] = sanitizeLessonProgress(v);
      }
    }
  }

  const srsCards: Record<string, SrsState> = {};
  if (obj.srsCards && typeof obj.srsCards === 'object') {
    for (const [k, v] of Object.entries(obj.srsCards as Record<string, unknown>)) {
      const clean = sanitizeSrsState(v);
      if (clean) srsCards[k] = clean;
    }
  }

  const dailyNewLog: Record<string, string[]> = {};
  if (obj.dailyNewLog && typeof obj.dailyNewLog === 'object') {
    const todayKey = getStudyDayKey();
    for (const [dayKey, ids] of Object.entries(obj.dailyNewLog as Record<string, unknown>)) {
      // Keep recent days only so storage stays compact
      if (dayKey >= todayKey.slice(0, 7) && Array.isArray(ids)) {
        dailyNewLog[dayKey] = Array.from(
          new Set(ids.filter((v): v is string => typeof v === 'string'))
        );
      }
    }
  }

  return {
    version: 2,
    lessonProgress,
    srsCards,
    dailyNewLog,
    settings: sanitizeSettings(obj.settings),
  };
}

export function loadStorageState(): AppStorageState {
  try {
    const rawV2 = window.localStorage.getItem(STORAGE_KEY_V2);
    if (rawV2) {
      return parseAndSanitize(JSON.parse(rawV2));
    }
    const rawV1 = window.localStorage.getItem(LEGACY_STORAGE_KEY_V1);
    if (rawV1) {
      const migrated = parseAndSanitize(JSON.parse(rawV1));
      saveStorageState(migrated);
      return migrated;
    }
    return createEmptyState();
  } catch {
    return createEmptyState();
  }
}

export function saveStorageState(state: AppStorageState): void {
  try {
    window.localStorage.setItem(STORAGE_KEY_V2, JSON.stringify(state));
  } catch {
    // Ignore quota errors in restricted browsing contexts.
  }
}

function getLessonProg(state: AppStorageState, lessonId: number): LessonProgress {
  return (
    state.lessonProgress[lessonId] ?? {
      completedExerciseIds: [],
      mistakenExerciseIds: [],
    }
  );
}

export function markExerciseCompleted(
  state: AppStorageState,
  lessonId: number,
  exerciseId: string,
  options: { clearMistake?: boolean } = {}
): AppStorageState {
  const prog = getLessonProg(state, lessonId);
  const alreadyCompleted = prog.completedExerciseIds.includes(exerciseId);
  const shouldClearMistake =
    Boolean(options.clearMistake) && prog.mistakenExerciseIds.includes(exerciseId);

  if (alreadyCompleted && !shouldClearMistake) return state;

  const next: AppStorageState = {
    ...state,
    lessonProgress: {
      ...state.lessonProgress,
      [lessonId]: {
        ...prog,
        completedExerciseIds: alreadyCompleted
          ? prog.completedExerciseIds
          : [...prog.completedExerciseIds, exerciseId],
        mistakenExerciseIds: shouldClearMistake
          ? prog.mistakenExerciseIds.filter((id) => id !== exerciseId)
          : prog.mistakenExerciseIds,
      },
    },
  };
  saveStorageState(next);
  return next;
}

export function markExerciseMistake(
  state: AppStorageState,
  lessonId: number,
  exerciseId: string
): AppStorageState {
  const prog = getLessonProg(state, lessonId);
  if (prog.mistakenExerciseIds.includes(exerciseId)) return state;
  const next: AppStorageState = {
    ...state,
    lessonProgress: {
      ...state.lessonProgress,
      [lessonId]: {
        ...prog,
        mistakenExerciseIds: [...prog.mistakenExerciseIds, exerciseId],
      },
    },
  };
  saveStorageState(next);
  return next;
}

export function setLessonLastTab(
  state: AppStorageState,
  lessonId: number,
  tab: LessonTab
): AppStorageState {
  const prog = getLessonProg(state, lessonId);
  if (prog.lastTab === tab) return state;
  const next: AppStorageState = {
    ...state,
    lessonProgress: {
      ...state.lessonProgress,
      [lessonId]: {
        ...prog,
        lastTab: tab,
      },
    },
  };
  saveStorageState(next);
  return next;
}

export function resetLessonExercises(
  state: AppStorageState,
  lessonId: number,
  exerciseIdsSubset?: string[]
): AppStorageState {
  const prog = getLessonProg(state, lessonId);
  const subsetSet = exerciseIdsSubset ? new Set(exerciseIdsSubset) : null;

  const next: AppStorageState = {
    ...state,
    lessonProgress: {
      ...state.lessonProgress,
      [lessonId]: {
        ...prog,
        completedExerciseIds: subsetSet
          ? prog.completedExerciseIds.filter((id) => !subsetSet.has(id))
          : [],
        mistakenExerciseIds: subsetSet
          ? prog.mistakenExerciseIds.filter((id) => !subsetSet.has(id))
          : [],
      },
    },
  };
  saveStorageState(next);
  return next;
}

export function updateCardSrs(
  state: AppStorageState,
  cardId: string,
  cardState: SrsState,
  wasNewCard: boolean,
  now = Date.now()
): AppStorageState {
  const dayKey = getStudyDayKey(now);
  const prevToday = state.dailyNewLog[dayKey] ?? [];
  const nextDailyLog =
    wasNewCard && !prevToday.includes(cardId)
      ? {
          ...state.dailyNewLog,
          [dayKey]: [...prevToday, cardId],
        }
      : state.dailyNewLog;

  const next: AppStorageState = {
    ...state,
    srsCards: {
      ...state.srsCards,
      [cardId]: cardState,
    },
    dailyNewLog: nextDailyLog,
  };
  saveStorageState(next);
  return next;
}

export function resetCardsSrs(state: AppStorageState, cardIds: string[]): AppStorageState {
  const idSet = new Set(cardIds);
  const nextCards = { ...state.srsCards };
  for (const id of cardIds) {
    delete nextCards[id];
  }
  const nextDailyLog: Record<string, string[]> = {};
  for (const [dayKey, ids] of Object.entries(state.dailyNewLog)) {
    nextDailyLog[dayKey] = ids.filter((id) => !idSet.has(id));
  }

  const next: AppStorageState = {
    ...state,
    srsCards: nextCards,
    dailyNewLog: nextDailyLog,
  };
  saveStorageState(next);
  return next;
}

export function updateSettings(
  state: AppStorageState,
  patch: Partial<AppSettings>
): AppStorageState {
  const next: AppStorageState = {
    ...state,
    settings: sanitizeSettings({ ...state.settings, ...patch }),
  };
  saveStorageState(next);
  return next;
}

export function exportStorageJson(state: AppStorageState): string {
  return JSON.stringify(
    {
      app: 'schritte-plus-neu-a12-ch',
      exportedAt: new Date().toISOString(),
      state,
    },
    null,
    2
  );
}

export function importStorageJson(rawText: string): AppStorageState {
  const parsed = JSON.parse(rawText) as Record<string, unknown>;
  const candidate =
    parsed && typeof parsed === 'object' && 'state' in parsed ? parsed.state : parsed;
  if (!candidate || typeof candidate !== 'object') {
    throw new Error('Неверный формат файла резервной копии');
  }
  const clean = parseAndSanitize(candidate);
  saveStorageState(clean);
  return clean;
}
