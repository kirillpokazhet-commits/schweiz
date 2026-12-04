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
      type: 'cards';
      caption?: string;
      items: {
        title: string;
        badge?: string;
        subtitle?: string;
        lines: string[];
      }[];
    }
  | {
      type: 'examples';
      items: {
        de: string;
        ru: string;
        note?: string;
      }[];
    }
  | {
      type: 'cheatsheet';
      title: string;
      intro?: string;
      items: {
        de: string;
        ru: string;
      }[];
    };

export interface TheorySection {
  id: string;
  badge: string;
  title: string;
  blocks: TheoryBlock[];
}

export interface ExerciseSet {
  id: string;
  badge: string;
  title: string;
  subtitle?: string;
}

interface ExerciseBase {
  id: string;
  setId: string;
  topic: string;
  explanationRu: string;
}

export interface ChoiceExercise extends ExerciseBase {
  type: 'choice';
  promptRu: string;
  contextDe?: string;
  hintRu?: string;
  options: string[];
  correctIndex: number;
}

export interface ClozeExercise extends ExerciseBase {
  type: 'cloze';
  promptRu: string;
  /** Text segments surrounding each gap (length = answers.length + 1). */
  parts: string[];
  bank: string[];
  answers: string[];
  translationRu: string;
}

export interface BuilderExercise extends ExerciseBase {
  type: 'builder';
  promptRu: string;
  translationRu: string;
  correctTokens: string[];
  distractors?: string[];
  altAccepted?: string[][];
}

export interface MatchExercise extends ExerciseBase {
  type: 'match';
  promptRu: string;
  pairs: {
    left: string;
    right: string;
  }[];
}

export type Exercise =
  | ChoiceExercise
  | ClozeExercise
  | BuilderExercise
  | MatchExercise;

export type Article = 'der' | 'die' | 'das' | 'die (Pl.)';

export interface Flashcard {
  id: string;
  section?: string;
  article?: Article | null;
  word: string;
  wordNote?: string;
  partOfSpeech: 'noun' | 'verb' | 'adj' | 'adv' | 'phrase';
  isSwiss?: boolean;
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
  exerciseSets: ExerciseSet[];
  exercises: Exercise[];
  cards: Flashcard[];
}

export type SrsRating = 'again' | 'hard' | 'good' | 'easy';

export interface SrsState {
  reps: number;
  intervalDays: number;
  ease: number;
  lapses: number;
  dueAt: number;
  lastReviewedAt?: number;
}

export type LessonTab = 'theory' | 'trainer' | 'cards';

export interface LessonProgress {
  completedExerciseIds: string[];
  mistakenExerciseIds: string[];
  lastTab?: LessonTab;
}

export interface AppSettings {
  dailyNewLimit: number;
  cardDirection: 'de-ru' | 'ru-de';
  hideArticleOnFront: boolean;
}

export interface AppStorageState {
  version: 2;
  lessonProgress: Record<number, LessonProgress>;
  srsCards: Record<string, SrsState>;
  /** Study day key (YYYY-MM-DD, 04:00 boundary) -> newly introduced card IDs */
  dailyNewLog: Record<string, string[]>;
  settings: AppSettings;
}
