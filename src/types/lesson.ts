export type LessonStatus = 'available' | 'soon';

export interface LessonMeta {
  id: number;
  level: 'A1.1' | 'A1.2';
  titleDe: string;
  titleRu: string;
  subtitleRu: string;
  accent?: string;
  coverImage?: string;
  coverPosition?: string;
  goalsRu?: string[];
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

/**
 * Rich, clear, human-friendly theory screen inside a guided step.
 */
export interface StepInsight {
  id: string;
  variant: 'rule' | 'swiss' | 'tip';
  badge: string;
  title: string;
  body: string;
  table?: {
    caption?: string;
    headers: string[];
    rows: string[][];
  };
  cards?: {
    title: string;
    badge?: string;
    subtitle?: string;
    lines: string[];
  }[];
  tip?: {
    title: string;
    text: string;
  };
  examples?: {
    de: string;
    ru: string;
    note?: string;
  }[];
}

export type StepItemRef =
  | { kind: 'insight'; insightId: string }
  | { kind: 'exercise'; exerciseId: string };

export interface LearningStep {
  id: string;
  order: number;
  badge: string;
  title: string;
  subtitle: string;
  minutes: number;
  theorySectionId: string;
  isTest?: boolean;
  items: StepItemRef[];
}

export interface PracticeTopic {
  id: string;
  badge: string;
  title: string;
  subtitle: string;
  theorySectionId: string;
}

interface ExerciseBase {
  id: string;
  stepId: string;
  practiceTopicId?: string;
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

export interface DialogueExercise extends ExerciseBase {
  type: 'dialogue';
  situationRu: string;
  speakerName: string;
  speakerLineDe: string;
  speakerLineRu?: string;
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
  | DialogueExercise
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
  accent?: string;
  coverImage?: string;
  coverPosition?: string;
  goalsRu?: string[];
  theory: TheorySection[];
  insights: StepInsight[];
  steps: LearningStep[];
  /** Exercises used for quick reinforcement inside guided theory steps */
  exercises: Exercise[];
  /** Dedicated full lesson practice bank (>= 50 unique exercises, percent-based) */
  practiceTopics: PracticeTopic[];
  practiceExercises: Exercise[];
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

export interface DayActivity {
  exercises: number;
  practice: number;
  cards: number;
  steps: number;
}

export interface LessonProgress {
  completedExerciseIds: string[];
  mistakenExerciseIds: string[];
  completedStepIds: string[];
  practiceCompletedIds: string[];
  practiceMistakenIds: string[];
}

export interface AppSettings {
  dailyNewLimit: number;
  cardDirection: 'de-ru' | 'ru-de';
  hideArticleOnFront: boolean;
}

export interface AppStorageState {
  version: 4;
  activeLessonId: number;
  lessonProgress: Record<number, LessonProgress>;
  srsCards: Record<string, SrsState>;
  /** Calendar day key (YYYY-MM-DD, local midnight) -> newly introduced card IDs */
  dailyNewLog: Record<string, string[]>;
  /** Calendar day key (YYYY-MM-DD, local midnight) -> daily study activity */
  activityLog: Record<string, DayActivity>;
  settings: AppSettings;
}
