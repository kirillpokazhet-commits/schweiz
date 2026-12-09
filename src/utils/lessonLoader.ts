import type {
  Flashcard,
  LessonData,
  LessonMeta,
  LessonPayload,
  LessonsIndex,
  UiLang,
} from '../types/lesson';

export interface GlobalFlashcard extends Flashcard {
  lessonId: number;
  lessonIds: number[];
  lessonLevel: 'A1.1' | 'A1.2';
  lessonLevels: ('A1.1' | 'A1.2')[];
  lessonTitleDe: string;
}

const lessonCache = new Map<string, LessonData>();
const indexCache = new Map<UiLang, LessonsIndex>();

export function clearLoaderCaches(): void {
  indexCache.clear();
  lessonCache.clear();
}

function langBasePath(lang: UiLang): string {
  if (lang === 'uk') return './data/lessons/uk';
  if (lang === 'es') return './data/lessons/es';
  if (lang === 'en') return './data/lessons/en';
  if (lang === 'it') return './data/lessons/it';
  return './data/lessons';
}

async function fetchWithUkFallback(primaryUrl: string, fallbackUrl: string, lang: UiLang): Promise<Response> {
  try {
    const res = await fetch(primaryUrl);
    if (res.ok || lang !== 'uk') return res;
  } catch (err) {
    if (lang !== 'uk') throw err;
  }
  return fetch(fallbackUrl);
}

function formatCatalogError(lang: UiLang, status: number): string {
  if (lang === 'en') return `Could not load the lesson catalogue (${status}).`;
  if (lang === 'es') return `No se pudo cargar el catálogo de lecciones (${status}).`;
  if (lang === 'it') return `Impossibile caricare il catalogo delle lezioni (${status}).`;
  if (lang === 'uk') return `Не вдалося завантажити каталог лекцій (${status}).`;
  return `Не удалось загрузить каталог лекций (${status})`;
}

function formatLessonError(lang: UiLang, lessonId: number, status: number): string {
  if (lang === 'en') return `Could not load Lesson ${lessonId} (${status}).`;
  if (lang === 'es') return `No se pudo cargar la lección ${lessonId} (${status}).`;
  if (lang === 'it') return `Impossibile caricare la Lezione ${lessonId} (${status}).`;
  if (lang === 'uk') return `Не вдалося завантажити лекцію ${lessonId} (${status}).`;
  return `Не удалось загрузить лекцию ${lessonId} (${status})`;
}

function normalizeLessonsIndex(raw: unknown): LessonsIndex {
  const obj = raw && typeof raw === 'object' ? (raw as Partial<LessonsIndex>) : {};
  return {
    courseTitle: typeof obj.courseTitle === 'string' ? obj.courseTitle : 'Schritte PLUS NEU A1',
    editionNote: typeof obj.editionNote === 'string' ? obj.editionNote : '',
    lessons: Array.isArray(obj.lessons) ? obj.lessons : [],
  };
}

function normalizeLessonPayload(raw: unknown, fallbackId: number): LessonPayload {
  const obj = raw && typeof raw === 'object' ? (raw as Partial<LessonPayload>) : {};
  const rawCheat = obj.cheatsheet && typeof obj.cheatsheet === 'object' ? obj.cheatsheet : undefined;
  return {
    id: typeof obj.id === 'number' ? obj.id : fallbackId,
    insights: Array.isArray(obj.insights) ? obj.insights : [],
    cheatsheet: {
      title: typeof rawCheat?.title === 'string' ? rawCheat.title : '',
      intro: typeof rawCheat?.intro === 'string' ? rawCheat.intro : undefined,
      items: Array.isArray(rawCheat?.items) ? rawCheat.items : [],
    },
    steps: Array.isArray(obj.steps) ? obj.steps : [],
    exercises: Array.isArray(obj.exercises) ? obj.exercises : [],
    practiceTopics: Array.isArray(obj.practiceTopics) ? obj.practiceTopics : [],
    practiceExercises: Array.isArray(obj.practiceExercises) ? obj.practiceExercises : [],
    cards: Array.isArray(obj.cards) ? obj.cards : [],
  };
}

export async function fetchLessonsIndex(lang: UiLang = 'ru'): Promise<LessonsIndex> {
  const cached = indexCache.get(lang);
  if (cached) return cached;

  const res = await fetchWithUkFallback(
    `${langBasePath(lang)}/index.json`,
    './data/lessons/index.json',
    lang
  );
  if (!res.ok) {
    throw new Error(formatCatalogError(lang, res.status));
  }
  const data = normalizeLessonsIndex(await res.json());
  indexCache.set(lang, data);
  return data;
}

export async function fetchLessonData(
  meta: LessonMeta,
  lang: UiLang = 'ru'
): Promise<LessonData> {
  const cacheKey = `${lang}:${meta.id}`;
  const cached = lessonCache.get(cacheKey);
  if (cached) return cached;

  const padded = String(meta.id).padStart(2, '0');
  const targetFile = meta.file ?? `lesson-${padded}.json`;
  const res = await fetchWithUkFallback(
    `${langBasePath(lang)}/${targetFile}`,
    `./data/lessons/${targetFile}`,
    lang
  );
  if (!res.ok) {
    throw new Error(formatLessonError(lang, meta.id, res.status));
  }
  const payload = normalizeLessonPayload(await res.json(), meta.id);
  const merged: LessonData = { ...meta, ...payload };
  lessonCache.set(cacheKey, merged);
  return merged;
}

/**
 * Loads all available lessons resiliently using Promise.allSettled so one broken or
 * uncached lesson file never takes down the whole app.
 */
export async function fetchAllAvailableLessons(
  index: LessonsIndex,
  lang: UiLang = 'ru'
): Promise<{ loaded: LessonData[]; failedIds: number[] }> {
  const available = index.lessons.filter((l) => l.status === 'available');
  const settled = await Promise.allSettled(available.map((meta) => fetchLessonData(meta, lang)));

  const loaded: LessonData[] = [];
  const failedIds: number[] = [];

  settled.forEach((result, i) => {
    if (result.status === 'fulfilled') {
      loaded.push(result.value);
    } else {
      failedIds.push(available[i].id);
    }
  });

  return { loaded, failedIds };
}

export function collectGlobalCards(lessons: LessonData[]): GlobalFlashcard[] {
  const result: GlobalFlashcard[] = [];
  const seenByWord = new Map<string, GlobalFlashcard>();
  const sorted = [...lessons].sort((a, b) => a.id - b.id);

  for (const lesson of sorted) {
    for (const card of lesson.cards) {
      const dedupeKey = `${card.article ?? ''}|${card.word.trim().toLowerCase()}`;
      const existing = seenByWord.get(dedupeKey);
      if (existing) {
        if (!existing.lessonIds.includes(lesson.id)) {
          existing.lessonIds.push(lesson.id);
        }
        if (!existing.lessonLevels.includes(lesson.level)) {
          existing.lessonLevels.push(lesson.level);
        }
        continue;
      }

      const globalCard: GlobalFlashcard = {
        ...card,
        lessonId: lesson.id,
        lessonIds: [lesson.id],
        lessonLevel: lesson.level,
        lessonLevels: [lesson.level],
        lessonTitleDe: lesson.titleDe,
      };
      seenByWord.set(dedupeKey, globalCard);
      result.push(globalCard);
    }
  }
  return result;
}
