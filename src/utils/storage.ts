import type {
  AppSettings,
  AppStorageState,
  DayActivity,
  LessonProgress,
  SrsState,
} from '../types/lesson';
import { getStudyDayKey } from './srs';

const STORAGE_KEY_V3 = 'schritte_a12_ch_state_v3';
const LEGACY_STORAGE_KEY_V2 = 'schritte_a12_ch_state_v2';
const LEGACY_STORAGE_KEY_V1 = 'schritte_a12_ch_state_v1';

export const DEFAULT_SETTINGS: AppSettings = {
  dailyNewLimit: 10,
  cardDirection: 'de-ru',
  hideArticleOnFront: false,
};

function createEmptyState(): AppStorageState {
  return {
    version: 3,
    activeLessonId: 8,
    lessonProgress: {},
    srsCards: {},
    dailyNewLog: {},
    activityLog: {},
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
    return { completedExerciseIds: [], mistakenExerciseIds: [], completedStepIds: [] };
  }
  const r = raw as Record<string, unknown>;
  const completed = Array.isArray(r.completedExerciseIds)
    ? r.completedExerciseIds.filter((v): v is string => typeof v === 'string')
    : [];
  const mistaken = Array.isArray(r.mistakenExerciseIds)
    ? r.mistakenExerciseIds.filter((v): v is string => typeof v === 'string')
    : [];
  const steps = Array.isArray(r.completedStepIds)
    ? r.completedStepIds.filter((v): v is string => typeof v === 'string')
    : [];

  return {
    completedExerciseIds: Array.from(new Set(completed)),
    mistakenExerciseIds: Array.from(new Set(mistaken)),
    completedStepIds: Array.from(new Set(steps)),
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

function sanitizeActivityLog(raw: unknown): Record<string, DayActivity> {
  if (!raw || typeof raw !== 'object') return {};
  const result: Record<string, DayActivity> = {};
  for (const [key, val] of Object.entries(raw as Record<string, unknown>)) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(key) || !val || typeof val !== 'object') continue;
    const v = val as Record<string, unknown>;
    result[key] = {
      exercises: typeof v.exercises === 'number' ? Math.max(0, Math.floor(v.exercises)) : 0,
      cards: typeof v.cards === 'number' ? Math.max(0, Math.floor(v.cards)) : 0,
      steps: typeof v.steps === 'number' ? Math.max(0, Math.floor(v.steps)) : 0,
    };
  }
  return result;
}

function parseAndSanitize(parsed: unknown): AppStorageState {
  if (!parsed || typeof parsed !== 'object') return createEmptyState();
  const obj = parsed as Record<string, unknown>;

  const activeLessonId =
    typeof obj.activeLessonId === 'number' && Number.isInteger(obj.activeLessonId) && obj.activeLessonId > 0
      ? obj.activeLessonId
      : 8;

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
      if (dayKey >= todayKey.slice(0, 7) && Array.isArray(ids)) {
        dailyNewLog[dayKey] = Array.from(
          new Set(ids.filter((v): v is string => typeof v === 'string'))
        );
      }
    }
  }

  return {
    version: 3,
    activeLessonId,
    lessonProgress,
    srsCards,
    dailyNewLog,
    activityLog: sanitizeActivityLog(obj.activityLog),
    settings: sanitizeSettings(obj.settings),
  };
}

export function loadStorageState(): AppStorageState {
  try {
    const rawV3 = window.localStorage.getItem(STORAGE_KEY_V3);
    if (rawV3) return parseAndSanitize(JSON.parse(rawV3));

    const rawLegacy =
      window.localStorage.getItem(LEGACY_STORAGE_KEY_V2) ??
      window.localStorage.getItem(LEGACY_STORAGE_KEY_V1);
    if (rawLegacy) {
      const migrated = parseAndSanitize(JSON.parse(rawLegacy));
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
    window.localStorage.setItem(STORAGE_KEY_V3, JSON.stringify(state));
  } catch {
    // Ignore quota errors in restricted browsing contexts.
  }
}

function getLessonProg(state: AppStorageState, lessonId: number): LessonProgress {
  return (
    state.lessonProgress[lessonId] ?? {
      completedExerciseIds: [],
      mistakenExerciseIds: [],
      completedStepIds: [],
    }
  );
}

function bumpTodayActivity(
  log: Record<string, DayActivity>,
  delta: Partial<DayActivity>,
  now = Date.now()
): Record<string, DayActivity> {
  const key = getStudyDayKey(now);
  const cur = log[key] ?? { exercises: 0, cards: 0, steps: 0 };
  return {
    ...log,
    [key]: {
      exercises: cur.exercises + (delta.exercises ?? 0),
      cards: cur.cards + (delta.cards ?? 0),
      steps: cur.steps + (delta.steps ?? 0),
    },
  };
}

export function isDayActive(activity: DayActivity | undefined): boolean {
  if (!activity) return false;
  return activity.steps > 0 || activity.exercises >= 3 || activity.cards >= 5;
}

/**
 * Computes consecutive active study days (ending today or yesterday so streak stays alive during the day).
 */
export function computeStreak(
  activityLog: Record<string, DayActivity>,
  now = Date.now()
): { streakDays: number; activeToday: boolean; weekDays: { key: string; label: string; active: boolean; isToday: boolean }[] } {
  const DAY_MS = 24 * 60 * 60 * 1000;
  const todayKey = getStudyDayKey(now);
  const activeToday = isDayActive(activityLog[todayKey]);

  let streakDays = 0;
  let offset = activeToday ? 0 : 1;
  while (offset < 365) {
    const k = getStudyDayKey(now - offset * DAY_MS);
    if (isDayActive(activityLog[k])) {
      streakDays++;
      offset++;
    } else {
      break;
    }
  }

  // Current week Mon -> Sun based on study day
  const shifted = new Date(now - 4 * 60 * 60 * 1000);
  const jsDay = shifted.getDay(); // 0=Sun..6=Sat
  const mondayOffset = jsDay === 0 ? -6 : 1 - jsDay;
  const labels = ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс'];
  const weekDays = labels.map((label, idx) => {
    const d = new Date(
      shifted.getFullYear(),
      shifted.getMonth(),
      shifted.getDate() + mondayOffset + idx,
      12,
      0,
      0
    );
    const key = getStudyDayKey(d.getTime());
    return {
      key,
      label,
      active: isDayActive(activityLog[key]),
      isToday: key === todayKey,
    };
  });

  return { streakDays, activeToday, weekDays };
}

export function setActiveLesson(state: AppStorageState, lessonId: number): AppStorageState {
  if (state.activeLessonId === lessonId) return state;
  const next = { ...state, activeLessonId: lessonId };
  saveStorageState(next);
  return next;
}

export function markExerciseCompleted(
  state: AppStorageState,
  lessonId: number,
  exerciseId: string,
  options: { clearMistake?: boolean } = {},
  now = Date.now()
): AppStorageState {
  const prog = getLessonProg(state, lessonId);
  const alreadyCompleted = prog.completedExerciseIds.includes(exerciseId);
  const shouldClearMistake =
    Boolean(options.clearMistake) && prog.mistakenExerciseIds.includes(exerciseId);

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
    activityLog: bumpTodayActivity(state.activityLog, { exercises: 1 }, now),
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

export function markStepCompleted(
  state: AppStorageState,
  lessonId: number,
  stepId: string,
  now = Date.now()
): AppStorageState {
  const prog = getLessonProg(state, lessonId);
  const next: AppStorageState = {
    ...state,
    lessonProgress: {
      ...state.lessonProgress,
      [lessonId]: {
        ...prog,
        completedStepIds: prog.completedStepIds.includes(stepId)
          ? prog.completedStepIds
          : [...prog.completedStepIds, stepId],
      },
    },
    activityLog: bumpTodayActivity(state.activityLog, { steps: 1 }, now),
  };
  saveStorageState(next);
  return next;
}

export function resetLessonProgress(state: AppStorageState, lessonId: number): AppStorageState {
  const next: AppStorageState = {
    ...state,
    lessonProgress: {
      ...state.lessonProgress,
      [lessonId]: {
        completedExerciseIds: [],
        mistakenExerciseIds: [],
        completedStepIds: [],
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
    activityLog: bumpTodayActivity(state.activityLog, { cards: 1 }, now),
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
