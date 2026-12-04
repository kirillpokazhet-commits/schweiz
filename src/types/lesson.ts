export type LessonStatus = 'available' | 'soon';

export interface LessonMeta {
  id: number;
  level: 'A1.1' | 'A1.2';
  titleDe: string;
  titleRu: string;
  subtitleRu: string;
  status: LessonStatus;
  file?: string;
}

export interface LessonsIndex {
  courseTitle: string;
  editionNote: string;
  lessons: LessonMeta[];
}

export type TheoryBlock =
  | {
      type: 'paragraph';
      text: string;
    }
  | {
      type: 'callout';
      variant: 'tip' | 'swiss' | 'rule';
      title: string;
      text: string;
    }
  | {
      type: 'table';
      caption?: string;
      headers: string[];
      rows: string[][];
    }
  | {
      type: 'examples';
      items: {
        de: string;
        ru: string;
        note?: string;
      }[];
    };

export interface TheorySection {
  id: string;
  badge: string;
  title: string;
  blocks: TheoryBlock[];
}

export interface ChoiceExercise {
  id: string;
  topic: string;
  type: 'choice';
  promptRu: string;
  contextDe?: string;
  hintRu?: string;
  options: string[];
  correctIndex: number;
  explanationRu: string;
}

export interface ClozeExercise {
  id: string;
  topic: string;
  type: 'cloze';
  promptRu: string;
  /** Text segments surrounding each gap (length = answers.length + 1). */
  parts: string[];
  bank: string[];
  answers: string[];
  translationRu: string;
  explanationRu: string;
}

export interface BuilderExercise {
  id: string;
  topic: string;
  type: 'builder';
  promptRu: string;
  translationRu: string;
  correctTokens: string[];
  distractors?: string[];
  altAccepted?: string[][];
  explanationRu: string;
}

export interface MatchExercise {
  id: string;
  topic: string;
  type: 'match';
  promptRu: string;
  pairs: {
    left: string;
    right: string;
  }[];
  explanationRu: string;
}

export type Exercise =
  | ChoiceExercise
  | ClozeExercise
  | BuilderExercise
  | MatchExercise;

export type Article = 'der' | 'die' | 'das' | 'die (Pl.)';

export interface Flashcard {
  id: string;
  article?: Article | null;
  word: string;
  wordNote?: string;
  partOfSpeech: 'noun' | 'verb' | 'adj' | 'adv' | 'phrase';
  translationRu: string;
  exampleDe: string;
  exampleRu: string;
}

export interface LessonData {
  id: number;
  level: 'A1.1' | 'A1.2';
  titleDe: string;
  titleRu: string;
  subtitleRu: string;
  theory: TheorySection[];
  exercises: Exercise[];
  cards: Flashcard[];
}

export interface SrsState {
  reps: number;
  intervalDays: number;
  ease: number;
  lapses: number;
  dueAt: number;
  lastReviewedAt?: number;
}

export interface LessonProgress {
  completedExerciseIds: string[];
}

export interface AppStorageState {
  version: 1;
  lessonProgress: Record<number, LessonProgress>;
  srsCards: Record<string, SrsState>;
}
