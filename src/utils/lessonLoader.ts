import type { Flashcard, LessonData, LessonsIndex } from '../types/lesson';

export interface GlobalFlashcard extends Flashcard {
  lessonId: number;
  lessonTitleDe: string;
}

const lessonCache = new Map<number, LessonData>();
let indexCache: LessonsIndex | null = null;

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

export async function fetchAllAvailableLessons(index: LessonsIndex): Promise<LessonData[]> {
  const available = index.lessons.filter((l) => l.status === 'available' && l.file);
  return Promise.all(available.map((l) => fetchLessonData(l.id, l.file)));
}

export function collectGlobalCards(lessons: LessonData[]): GlobalFlashcard[] {
  const result: GlobalFlashcard[] = [];
  for (const lesson of lessons) {
    for (const card of lesson.cards) {
      result.push({
        ...card,
        lessonId: lesson.id,
        lessonTitleDe: lesson.titleDe,
      });
    }
  }
  return result;
}
