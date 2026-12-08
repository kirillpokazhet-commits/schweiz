import type {
  AppStorageState,
  LearningStep,
  LessonData,
  StepInsight,
} from '../types/lesson';

export function getStepExerciseIds(step: LearningStep): string[] {
  return step.items
    .filter((i): i is { kind: 'exercise'; exerciseId: string } => i.kind === 'exercise')
    .map((i) => i.exerciseId);
}

export function getStepInsights(lesson: LessonData, step: LearningStep): StepInsight[] {
  const map = new Map(lesson.insights.map((ins) => [ins.id, ins]));
  const result: StepInsight[] = [];
  for (const item of step.items) {
    if (item.kind === 'insight') {
      const ins = map.get(item.insightId);
      if (ins) result.push(ins);
    }
  }
  return result;
}

export interface StepProgressInfo {
  step: LearningStep;
  totalEx: number;
  doneEx: number;
  isDone: boolean;
}

export interface LessonMetrics {
  stepStates: StepProgressInfo[];
  doneSteps: number;
  totalSteps: number;
  nextStep?: LearningStep;
  practicePct: number;
  combinedPct: number;
  knownWordsCount: number;
  totalWordsCount: number;
}

export function computeLessonMetrics(
  lesson: LessonData,
  storage: AppStorageState
): LessonMetrics {
  const prog = storage.lessonProgress[lesson.id];
  const completedEx = new Set(prog?.completedExerciseIds ?? []);
  const completedSteps = new Set(prog?.completedStepIds ?? []);
  const completedPractice = new Set(prog?.practiceCompletedIds ?? []);
  const knownWords = new Set(prog?.knownWordIds ?? []);

  let doneSteps = 0;
  let nextStep: LearningStep | undefined;

  const stepStates: StepProgressInfo[] = lesson.steps.map((step) => {
    const exIds = getStepExerciseIds(step);
    const doneEx = exIds.filter((id) => completedEx.has(id)).length;
    const isDone =
      completedSteps.has(step.id) || (exIds.length > 0 && doneEx === exIds.length);
    if (isDone) {
      doneSteps += 1;
    } else if (!nextStep) {
      nextStep = step;
    }
    return { step, totalEx: exIds.length, doneEx, isDone };
  });

  const practiceDone = lesson.practiceExercises.filter((e) => completedPractice.has(e.id)).length;
  const practicePct =
    lesson.practiceExercises.length > 0
      ? Math.round((practiceDone / lesson.practiceExercises.length) * 100)
      : 0;

  // Transparent 50/50 weighting: theory steps (50%) + full practice mastery (50%)
  const hasSteps = lesson.steps.length > 0;
  const hasPractice = lesson.practiceExercises.length > 0;
  const theoryRatio = hasSteps ? doneSteps / lesson.steps.length : 0;
  const practiceRatio = hasPractice ? practiceDone / lesson.practiceExercises.length : 0;
  const combinedPct =
    hasSteps && hasPractice
      ? Math.round(((theoryRatio + practiceRatio) / 2) * 100)
      : hasSteps
        ? Math.round(theoryRatio * 100)
        : hasPractice
          ? Math.round(practiceRatio * 100)
          : 0;

  const knownWordsCount = lesson.cards.filter((c) => knownWords.has(c.id)).length;

  return {
    stepStates,
    doneSteps,
    totalSteps: lesson.steps.length,
    nextStep,
    practicePct,
    combinedPct,
    knownWordsCount,
    totalWordsCount: lesson.cards.length,
  };
}
