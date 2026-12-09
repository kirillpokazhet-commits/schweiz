import type {
  AppSettings,
  AppStorageState,
  CardDirection,
  DayActivity,
  DayCutoffHour,
  LessonProgress,
  SpeechEngine,
  SpeechLangPref,
  SpeechRate,
  SrsState,
  UiLang,
} from '../types/lesson';
import { formatLocalDateKey, getStudyDayDate, getStudyDayKey } from './srs.ts';

export const STORAGE_KEY_V5 = 'schritte_a1_ch_state_v5';
const DATE_KEY_RE = /^\d{4}-\d{2}-\d{2}$/;

let lastSaveFailed = false;

export function hasStorageWriteError(): boolean {
  return lastSaveFailed;
}

export const DEFAULT_SETTINGS: AppSettings = {
  uiLang: 'ru',
  dailyNewLimit: 10,
  cardDirection: 'de-ru',
  hideArticleOnFront: false,
  colorizeArticles: true,
  speechEngine: 'swiss',
  speechLang: 'auto',
  speechVoiceURI: null,
  speechRate: 0.92,
  autoSpeakCards: false,
  dayCutoffHour: 0,
};

export function createEmptyState(): AppStorageState {
  return {
    version: 5,
    activeLessonId: null,
    lessonProgress: {},
    srsCards: {},
    dailyNewLog: {},
    activityLog: {},
    settings: { ...DEFAULT_SETTINGS },
  };
}

export function createEmptyLessonProgress(): LessonProgress {
  return {
    completedExerciseIds: [],
    completedStepIds: [],
    practiceCompletedIds: [],
    practiceMistakenIds: [],
    knownWordIds: [],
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

function strArray(val: unknown): string[] {
  if (!Array.isArray(val)) return [];
  return Array.from(new Set(val.filter((v): v is string => typeof v === 'string')));
}

function sanitizeLessonProgress(raw: unknown): LessonProgress {
  if (!raw || typeof raw !== 'object') return createEmptyLessonProgress();
  const r = raw as Record<string, unknown>;
  return {
    completedExerciseIds: strArray(r.completedExerciseIds),
    completedStepIds: strArray(r.completedStepIds),
    practiceCompletedIds: strArray(r.practiceCompletedIds),
    practiceMistakenIds: strArray(r.practiceMistakenIds),
    knownWordIds: strArray(r.knownWordIds),
  };
}

function sanitizeSettings(raw: unknown): AppSettings {
  if (!raw || typeof raw !== 'object') return { ...DEFAULT_SETTINGS };
  const r = raw as Record<string, unknown>;
  const uiLang: UiLang =
    r.uiLang === 'uk' || r.uiLang === 'es' || r.uiLang === 'en' || r.uiLang === 'it'
      ? r.uiLang
      : 'ru';
  const dailyNewLimit =
    typeof r.dailyNewLimit === 'number' && r.dailyNewLimit >= 5 && r.dailyNewLimit <= 100
      ? Math.round(r.dailyNewLimit)
      : DEFAULT_SETTINGS.dailyNewLimit;
  const cardDirection: CardDirection =
    r.cardDirection === 'ru-de' || r.cardDirection === 'mixed' ? r.cardDirection : 'de-ru';
  const hideArticleOnFront = Boolean(r.hideArticleOnFront);
  const colorizeArticles =
    typeof r.colorizeArticles === 'boolean'
      ? r.colorizeArticles
      : DEFAULT_SETTINGS.colorizeArticles;
  const speechEngine: SpeechEngine = r.speechEngine === 'system' ? 'system' : 'swiss';
  const speechLang: SpeechLangPref =
    r.speechLang === 'de-CH' || r.speechLang === 'de-DE' || r.speechLang === 'de-AT'
      ? r.speechLang
      : 'auto';
  const speechVoiceURI =
    typeof r.speechVoiceURI === 'string' && r.speechVoiceURI.trim().length > 0
      ? r.speechVoiceURI.trim()
      : null;
  const speechRate: SpeechRate =
    r.speechRate === 0.7 || r.speechRate === 0.92 || r.speechRate === 1.1
      ? r.speechRate
      : DEFAULT_SETTINGS.speechRate;
  const autoSpeakCards = Boolean(r.autoSpeakCards);
  const dayCutoffHour: DayCutoffHour =
    r.dayCutoffHour === 3 || r.dayCutoffHour === 5 ? r.dayCutoffHour : 0;

  return {
    uiLang,
    dailyNewLimit,
    cardDirection,
    hideArticleOnFront,
    colorizeArticles,
    speechEngine,
    speechLang,
    speechVoiceURI,
    speechRate,
    autoSpeakCards,
    dayCutoffHour,
  };
}

function sanitizeActivityLog(raw: unknown, now = Date.now()): Record<string, DayActivity> {
  if (!raw || typeof raw !== 'object') return {};
  const cutoffDate = new Date(now);
  cutoffDate.setDate(cutoffDate.getDate() - 400);
  const cutoffKey = formatLocalDateKey(cutoffDate);

  const result: Record<string, DayActivity> = {};
  for (const [key, val] of Object.entries(raw as Record<string, unknown>)) {
    if (!DATE_KEY_RE.test(key) || key < cutoffKey || !val || typeof val !== 'object') continue;
    const v = val as Record<string, unknown>;
    result[key] = {
      practice: typeof v.practice === 'number' ? Math.max(0, Math.floor(v.practice)) : 0,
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
    typeof obj.activeLessonId === 'number' &&
    Number.isInteger(obj.activeLessonId) &&
    obj.activeLessonId > 0
      ? obj.activeLessonId
      : null;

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

  const settings = sanitizeSettings(obj.settings);
  const dailyNewLog: Record<string, string[]> = {};
  if (obj.dailyNewLog && typeof obj.dailyNewLog === 'object') {
    const todayKey = getStudyDayKey(Date.now(), settings.dayCutoffHour);
    for (const [dayKey, ids] of Object.entries(obj.dailyNewLog as Record<string, unknown>)) {
      if (DATE_KEY_RE.test(dayKey) && dayKey >= todayKey.slice(0, 7) && Array.isArray(ids)) {
        dailyNewLog[dayKey] = strArray(ids);
      }
    }
  }

  const lastBackupAt =
    typeof obj.lastBackupAt === 'number' && Number.isFinite(obj.lastBackupAt) && obj.lastBackupAt > 0
      ? obj.lastBackupAt
      : undefined;

  return {
    version: 5,
    activeLessonId,
    lessonProgress,
    srsCards,
    dailyNewLog,
    activityLog: sanitizeActivityLog(obj.activityLog),
    settings,
    ...(lastBackupAt !== undefined ? { lastBackupAt } : {}),
  };
}

export function loadStorageState(): AppStorageState {
  try {
    const rawV5 = window.localStorage.getItem(STORAGE_KEY_V5);
    if (rawV5) return parseAndSanitize(JSON.parse(rawV5));
    return createEmptyState();
  } catch {
    return createEmptyState();
  }
}

export function saveStorageState(state: AppStorageState): boolean {
  try {
    window.localStorage.setItem(STORAGE_KEY_V5, JSON.stringify(state));
    lastSaveFailed = false;
    return true;
  } catch {
    lastSaveFailed = true;
    return false;
  }
}

function getLessonProg(state: AppStorageState, lessonId: number): LessonProgress {
  return state.lessonProgress[lessonId] ?? createEmptyLessonProgress();
}

function bumpTodayActivity(
  log: Record<string, DayActivity>,
  delta: Partial<DayActivity>,
  now = Date.now(),
  cutoffHour = 0
): Record<string, DayActivity> {
  const key = getStudyDayKey(now, cutoffHour);
  const cur = log[key] ?? { practice: 0, cards: 0, steps: 0 };
  return {
    ...log,
    [key]: {
      practice: cur.practice + (delta.practice ?? 0),
      cards: cur.cards + (delta.cards ?? 0),
      steps: cur.steps + (delta.steps ?? 0),
    },
  };
}

/**
 * A calendar day counts toward the streak when at least ONE goal is met:
 * 1 theory step completed, OR >= 5 correct practice answers, OR >= 10 flashcards reviewed.
 */
export function isDayActive(activity: DayActivity | undefined): boolean {
  if (!activity) return false;
  return activity.steps >= 1 || activity.practice >= 5 || activity.cards >= 10;
}

/**
 * DST-safe, true local-calendar streak and Mon–Sun week tracker.
 */
export function computeStreak(
  activityLog: Record<string, DayActivity>,
  now = Date.now(),
  cutoffHour = 0,
  uiLang: UiLang = 'ru'
): {
  streakDays: number;
  activeToday: boolean;
  totalActiveDays: number;
  weekDays: { key: string; label: string; active: boolean; isToday: boolean }[];
} {
  const todayDate = getStudyDayDate(now, cutoffHour);
  const y = todayDate.getFullYear();
  const m = todayDate.getMonth();
  const d = todayDate.getDate();

  const todayKey = formatLocalDateKey(todayDate);
  const activeToday = isDayActive(activityLog[todayKey]);

  let streakDays = 0;
  let offset = activeToday ? 0 : 1;
  while (offset < 365) {
    const probeKey = formatLocalDateKey(new Date(y, m, d - offset));
    if (isDayActive(activityLog[probeKey])) {
      streakDays++;
      offset++;
    } else {
      break;
    }
  }

  let totalActiveDays = 0;
  for (const act of Object.values(activityLog)) {
    if (isDayActive(act)) totalActiveDays++;
  }

  const jsDay = todayDate.getDay();
  const mondayDelta = jsDay === 0 ? -6 : 1 - jsDay;
  const labels =
    uiLang === 'en'
      ? ['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su']
      : uiLang === 'es'
        ? ['Lu', 'Ma', 'Mi', 'Ju', 'Vi', 'Sá', 'Do']
        : uiLang === 'it'
          ? ['Lu', 'Ma', 'Me', 'Gi', 'Ve', 'Sa', 'Do']
          : uiLang === 'uk'
            ? ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Нд']
            : ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс'];
  const weekDays = labels.map((label, idx) => {
    const key = formatLocalDateKey(new Date(y, m, d + mondayDelta + idx));
    return {
      key,
      label,
      active: isDayActive(activityLog[key]),
      isToday: key === todayKey,
    };
  });

  return { streakDays, activeToday, totalActiveDays, weekDays };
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
  exerciseId: string
): AppStorageState {
  const prog = getLessonProg(state, lessonId);
  if (prog.completedExerciseIds.includes(exerciseId)) return state;
  const next: AppStorageState = {
    ...state,
    lessonProgress: {
      ...state.lessonProgress,
      [lessonId]: {
        ...prog,
        completedExerciseIds: [...prog.completedExerciseIds, exerciseId],
      },
    },
  };
  saveStorageState(next);
  return next;
}

export function markPracticeCompleted(
  state: AppStorageState,
  lessonId: number,
  exerciseId: string,
  options: { clearMistake?: boolean } = {},
  now = Date.now()
): AppStorageState {
  const prog = getLessonProg(state, lessonId);
  const shouldClearMistake = options.clearMistake !== false;
  const nextMistakes = shouldClearMistake
    ? prog.practiceMistakenIds.filter((id) => id !== exerciseId)
    : prog.practiceMistakenIds;
  const alreadyCompleted = prog.practiceCompletedIds.includes(exerciseId);

  const next: AppStorageState = {
    ...state,
    lessonProgress: {
      ...state.lessonProgress,
      [lessonId]: {
        ...prog,
        practiceCompletedIds: alreadyCompleted
          ? prog.practiceCompletedIds
          : [...prog.practiceCompletedIds, exerciseId],
        practiceMistakenIds: nextMistakes,
      },
    },
    activityLog: bumpTodayActivity(
      state.activityLog,
      { practice: 1 },
      now,
      state.settings.dayCutoffHour
    ),
  };
  saveStorageState(next);
  return next;
}

export function markPracticeMistake(
  state: AppStorageState,
  lessonId: number,
  exerciseId: string
): AppStorageState {
  const prog = getLessonProg(state, lessonId);
  const alreadyMistaken = prog.practiceMistakenIds.includes(exerciseId);
  const wasCompleted = prog.practiceCompletedIds.includes(exerciseId);
  if (alreadyMistaken && !wasCompleted) return state;

  const next: AppStorageState = {
    ...state,
    lessonProgress: {
      ...state.lessonProgress,
      [lessonId]: {
        ...prog,
        practiceCompletedIds: wasCompleted
          ? prog.practiceCompletedIds.filter((id) => id !== exerciseId)
          : prog.practiceCompletedIds,
        practiceMistakenIds: alreadyMistaken
          ? prog.practiceMistakenIds
          : [...prog.practiceMistakenIds, exerciseId],
      },
    },
  };
  saveStorageState(next);
  return next;
}

export function resetPracticeProgress(
  state: AppStorageState,
  lessonId: number
): AppStorageState {
  const prog = getLessonProg(state, lessonId);
  const next: AppStorageState = {
    ...state,
    lessonProgress: {
      ...state.lessonProgress,
      [lessonId]: {
        ...prog,
        practiceCompletedIds: [],
        practiceMistakenIds: [],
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
    activityLog: bumpTodayActivity(
      state.activityLog,
      { steps: 1 },
      now,
      state.settings.dayCutoffHour
    ),
  };
  saveStorageState(next);
  return next;
}

/**
 * Independent per-lesson word mastery (strictly decoupled from Global Anki SRS).
 */
export function markLessonWordStatus(
  state: AppStorageState,
  lessonId: number,
  cardId: string,
  known: boolean,
  now = Date.now()
): AppStorageState {
  const prog = getLessonProg(state, lessonId);
  const hasKnown = prog.knownWordIds.includes(cardId);
  const nextKnown = known
    ? hasKnown
      ? prog.knownWordIds
      : [...prog.knownWordIds, cardId]
    : hasKnown
      ? prog.knownWordIds.filter((id) => id !== cardId)
      : prog.knownWordIds;

  const next: AppStorageState = {
    ...state,
    lessonProgress: {
      ...state.lessonProgress,
      [lessonId]: {
        ...prog,
        knownWordIds: nextKnown,
      },
    },
    activityLog: bumpTodayActivity(
      state.activityLog,
      { cards: 1 },
      now,
      state.settings.dayCutoffHour
    ),
  };
  saveStorageState(next);
  return next;
}

function decrementTodayCardsActivity(
  log: Record<string, DayActivity>,
  now = Date.now(),
  cutoffHour = 0
): Record<string, DayActivity> {
  const key = getStudyDayKey(now, cutoffHour);
  const cur = log[key];
  if (!cur || cur.cards <= 0) return log;
  return {
    ...log,
    [key]: {
      ...cur,
      cards: cur.cards - 1,
    },
  };
}

export function restoreLessonWordStatus(
  state: AppStorageState,
  lessonId: number,
  cardId: string,
  wasKnown: boolean,
  now = Date.now()
): AppStorageState {
  const prog = getLessonProg(state, lessonId);
  const hasKnown = prog.knownWordIds.includes(cardId);
  const nextKnown = wasKnown
    ? hasKnown
      ? prog.knownWordIds
      : [...prog.knownWordIds, cardId]
    : hasKnown
      ? prog.knownWordIds.filter((id) => id !== cardId)
      : prog.knownWordIds;

  const next: AppStorageState = {
    ...state,
    lessonProgress: {
      ...state.lessonProgress,
      [lessonId]: {
        ...prog,
        knownWordIds: nextKnown,
      },
    },
    activityLog: decrementTodayCardsActivity(
      state.activityLog,
      now,
      state.settings.dayCutoffHour
    ),
  };
  saveStorageState(next);
  return next;
}

export function resetLessonWords(
  state: AppStorageState,
  lessonId: number
): AppStorageState {
  const prog = getLessonProg(state, lessonId);
  const next: AppStorageState = {
    ...state,
    lessonProgress: {
      ...state.lessonProgress,
      [lessonId]: {
        ...prog,
        knownWordIds: [],
      },
    },
  };
  saveStorageState(next);
  return next;
}

/**
 * Global Anki SRS update (strictly decoupled from per-lesson word mastery).
 */
export function updateCardSrs(
  state: AppStorageState,
  cardId: string,
  cardState: SrsState,
  wasNewCard: boolean,
  now = Date.now()
): AppStorageState {
  const cutoff = state.settings.dayCutoffHour;
  const dayKey = getStudyDayKey(now, cutoff);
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
    activityLog: bumpTodayActivity(state.activityLog, { cards: 1 }, now, cutoff),
  };
  saveStorageState(next);
  return next;
}

export function restoreCardSrs(
  state: AppStorageState,
  cardId: string,
  prevState: SrsState | undefined,
  wasNewCard: boolean,
  now = Date.now()
): AppStorageState {
  const cutoff = state.settings.dayCutoffHour;
  const dayKey = getStudyDayKey(now, cutoff);
  const nextSrs = { ...state.srsCards };
  if (prevState) {
    nextSrs[cardId] = prevState;
  } else {
    delete nextSrs[cardId];
  }

  let nextDailyLog = state.dailyNewLog;
  if (wasNewCard && state.dailyNewLog[dayKey]?.includes(cardId)) {
    nextDailyLog = {
      ...state.dailyNewLog,
      [dayKey]: state.dailyNewLog[dayKey].filter((id) => id !== cardId),
    };
  }

  const next: AppStorageState = {
    ...state,
    srsCards: nextSrs,
    dailyNewLog: nextDailyLog,
    activityLog: decrementTodayCardsActivity(state.activityLog, now, cutoff),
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

export function resetAllAnki(state: AppStorageState): AppStorageState {
  const next: AppStorageState = {
    ...state,
    srsCards: {},
    dailyNewLog: {},
  };
  saveStorageState(next);
  return next;
}

export function resetLessonAllProgress(state: AppStorageState, lessonId: number): AppStorageState {
  const nextLessons = { ...state.lessonProgress };
  delete nextLessons[lessonId];
  const next: AppStorageState = {
    ...state,
    lessonProgress: nextLessons,
  };
  saveStorageState(next);
  return next;
}

export function resetAllProgress(state: AppStorageState): AppStorageState {
  const next: AppStorageState = {
    ...createEmptyState(),
    settings: { ...state.settings },
  };
  saveStorageState(next);
  return next;
}

export function markBackupSaved(state: AppStorageState, now = Date.now()): AppStorageState {
  const next: AppStorageState = {
    ...state,
    lastBackupAt: now,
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
      app: 'schritte-plus-neu-a1-ch',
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
