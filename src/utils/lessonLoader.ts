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
  lessonLevel: 'A1.1' | 'A1.2';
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
  return './data/lessons';
}

export async function fetchLessonsIndex(lang: UiLang = 'ru'): Promise<LessonsIndex> {
  const cached = indexCache.get(lang);
  if (cached) return cached;

  let res = await fetch(`${langBasePath(lang)}/index.json`);
  if (!res.ok && lang === 'uk') {
    res = await fetch('./data/lessons/index.json');
  }
  if (!res.ok) {
    if (lang === 'es') throw new Error(`No se pudo cargar el catálogo de lecciones (${res.status}).`);
    throw new Error(`Не удалось загрузить каталог лекций (${res.status})`);
  }
  const data = (await res.json()) as LessonsIndex;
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
  let res = await fetch(`${langBasePath(lang)}/${targetFile}`);
  if (!res.ok && lang === 'uk') {
    res = await fetch(`./data/lessons/${targetFile}`);
  }
  if (!res.ok) {
    if (lang === 'es') throw new Error(`No se pudo cargar la lección ${meta.id} (${res.status}).`);
    throw new Error(`Не удалось загрузить лекцию ${meta.id} (${res.status})`);
  }
  const payload = (await res.json()) as LessonPayload;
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
  const available = index.lessons.filter((l) => l.status === 'available' && l.file);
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
  const sorted = [...lessons].sort((a, b) => a.id - b.id);
  for (const lesson of sorted) {
    for (const card of lesson.cards) {
      result.push({
        ...card,
        lessonId: lesson.id,
        lessonLevel: lesson.level,
        lessonTitleDe: lesson.titleDe,
      });
    }
  }
  return result;
}
