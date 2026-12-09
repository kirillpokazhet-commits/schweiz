export type LessonStatus = 'available' | 'soon';

export type LessonIconKey =
  | 'hand-waving'
  | 'users'
  | 'shopping-bag'
  | 'armchair'
  | 'clock'
  | 'mountains'
  | 'backpack'
  | 'briefcase'
  | 'buildings'
  | 'first-aid'
  | 'train'
  | 'bank'
  | 'tshirt'
  | 'confetti'
  | 'book';

export interface LessonMeta {
  id: number;
  level: 'A1.1' | 'A1.2';
  icon?: LessonIconKey;
  titleDe: string;
  titleRu: string;
  subtitleRu: string;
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

export interface InsightTable {
  caption?: string;
  headers: string[];
  rows: string[][];
}

export interface InsightCompareCard {
  title: string;
  badge?: string;
  subtitle?: string;
  lines: string[];
}

export interface InsightExample {
  de: string;
  ru: string;
  note?: string;
}

/**
 * Single source of truth for theory screens (used in guided Steps, full Lesson Theory reader,
 * and contextual "?" cheat-sheet).
 */
export interface StepInsight {
  id: string;
  variant: 'rule' | 'swiss' | 'tip';
  badge: string;
  title: string;
  body: string;
  table?: InsightTable;
  cards?: InsightCompareCard[];
  tip?: {
    title: string;
    text: string;
  };
  swissNote?: {
    title: string;
    text: string;
  };
  examples?: InsightExample[];
}

export interface LessonCheatsheet {
  title: string;
  intro?: string;
  items: {
    de: string;
    ru: string;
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
  isTest?: boolean;
  items: StepItemRef[];
}

export interface PracticeTopic {
  id: string;
  badge: string;
  title: string;
  subtitle: string;
  /** Maps directly to a LearningStep so "?" cheat-sheet opens its full insights */
  stepId: string;
}

interface ExerciseBase {
  id: string;
  stepId: string;
  practiceTopicId?: string;
  topic: string;
  explanationRu: string;
  allowEszettInDistractors?: boolean;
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
export type CardSection = 'Foto' | 'A' | 'B' | 'C' | 'D' | 'E';
export type PartOfSpeech = 'noun' | 'verb' | 'adj' | 'adv' | 'prep' | 'pron' | 'phrase';

export interface Flashcard {
  id: string;
  section: CardSection;
  article: Article | null;
  word: string;
  wordNote?: string;
  partOfSpeech: PartOfSpeech;
  isSwiss?: boolean;
  translationRu: string;
  exampleDe: string;
  exampleRu: string;
}

/** Raw JSON stored in data/lessons/lesson-XX.json (no duplicated catalog metadata). */
export interface LessonPayload {
  id: number;
  insights: StepInsight[];
  cheatsheet: LessonCheatsheet;
  steps: LearningStep[];
  /** Quick reinforcement exercises embedded inside guided theory steps */
  exercises: Exercise[];
  /** Dedicated full lesson practice bank (>= 50 unique exercises, percent-based) */
  practiceTopics: PracticeTopic[];
  practiceExercises: Exercise[];
  cards: Flashcard[];
}

/** Merged runtime LessonData (index.json metadata + lesson-XX.json payload). */
export type LessonData = LessonMeta & LessonPayload;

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
  practice: number;
  cards: number;
  steps: number;
}

export interface LessonProgress {
  completedExerciseIds: string[];
  completedStepIds: string[];
  practiceCompletedIds: string[];
  practiceMistakenIds: string[];
  /** Independent per-lesson word mastery (completely decoupled from Global Anki SRS) */
  knownWordIds: string[];
}

export type UiLang = 'ru' | 'uk' | 'es' | 'en' | 'it';
export type CardDirection = 'de-ru' | 'ru-de' | 'mixed';
export type SpeechEngine = 'swiss' | 'system';
export type SpeechLangPref = 'auto' | 'de-CH' | 'de-DE' | 'de-AT';
export type SpeechRate = 0.7 | 0.92 | 1.1;
export type DayCutoffHour = 0 | 3 | 5;

export interface AppSettings {
  uiLang: UiLang;
  dailyNewLimit: number;
  cardDirection: CardDirection;
  hideArticleOnFront: boolean;
  colorizeArticles: boolean;
  speechEngine: SpeechEngine;
  speechLang: SpeechLangPref;
  speechVoiceURI: string | null;
  speechRate: SpeechRate;
  autoSpeakCards: boolean;
  dayCutoffHour: DayCutoffHour;
}

export interface AppStorageState {
  version: 5;
  activeLessonId: number | null;
  lessonProgress: Record<number, LessonProgress>;
  /** Global Anki spaced-repetition state (strictly independent from lesson word study) */
  srsCards: Record<string, SrsState>;
  /** Calendar day key (YYYY-MM-DD, respecting dayCutoffHour) -> newly introduced Global Anki card IDs */
  dailyNewLog: Record<string, string[]>;
  /** Calendar day key (YYYY-MM-DD, respecting dayCutoffHour) -> daily study activity */
  activityLog: Record<string, DayActivity>;
  settings: AppSettings;
  /** Timestamp (ms) of the last exported JSON backup */
  lastBackupAt?: number;
}
