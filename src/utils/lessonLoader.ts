import type { Flashcard, LessonData, LessonsIndex } from '../types/lesson';

export interface GlobalFlashcard extends Flashcard {
  lessonId: number;
  lessonLevel: 'A1.1' | 'A1.2';
  lessonTitleDe: string;
}

const lessonCache = new Map<number, LessonData>();
let indexCache: LessonsIndex | null = null;

export function clearLoaderCaches(): void {
  indexCache = null;
  lessonCache.clear();
}

export async function fetchLessonsIndex(): Promise<LessonsIndex> {
  if (indexCache) return indexCache;
  const res = await fetch('./data/lessons/index.json');
  if (!res.ok) {
    throw new Error(`Не удалось загрузить каталог лекций (${res.status})`);
  }
  const data = (await res.json()) as LessonsIndex;
  indexCache = data;
  return data;
}

export async function fetchLessonData(lessonId: number, fileName?: string): Promise<LessonData> {
  const cached = lessonCache.get(lessonId);
  if (cached) return cached;

  const targetFile = fileName ?? `lesson-${lessonId}.json`;
  const res = await fetch(`./data/lessons/${targetFile}`);
  if (!res.ok) {
    throw new Error(`Не удалось загрузить лекцию ${lessonId} (${res.status})`);
  }
  const data = (await res.json()) as LessonData;
  lessonCache.set(lessonId, data);
  return data;
}

/**
 * Loads all available lessons resiliently using Promise.allSettled so one broken or
 * uncached lesson file never takes down the whole app.
 */
export async function fetchAllAvailableLessons(
  index: LessonsIndex
): Promise<{ loaded: LessonData[]; failedIds: number[] }> {
  const available = index.lessons.filter((l) => l.status === 'available' && l.file);
  const settled = await Promise.allSettled(
    available.map((l) => fetchLessonData(l.id, l.file))
  );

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
