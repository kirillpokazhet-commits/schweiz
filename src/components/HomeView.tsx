import { useMemo, useState } from 'react';
import type { AppStorageState, LearningStep, LessonData, LessonsIndex } from '../types/lesson';
import { computeStreak } from '../utils/storage';
import { ProgressRing } from './BannerArtwork';
import { IconCheck, IconChevronRight, IconLock, IconPlay, IconPractice } from './Icons';

interface HomeViewProps {
  index: LessonsIndex;
  availableLessons: Record<number, LessonData>;
  activeLesson: LessonData;
  failedLessonIds: number[];
  storage: AppStorageState;
  dayTick: number;
  onOpenLesson: (lessonId: number) => void;
  onStartStep: (lessonId: number, stepId: string) => void;
  onOpenPractice: (lessonId: number) => void;
  onRetryLoad: () => void;
}

function getStepExerciseIds(step: LearningStep): string[] {
  return step.items
    .filter((i): i is { kind: 'exercise'; exerciseId: string } => i.kind === 'exercise')
    .map((i) => i.exerciseId);
}

function computeLessonMetrics(lesson: LessonData, storage: AppStorageState) {
  const prog = storage.lessonProgress[lesson.id];
  const completedEx = new Set(prog?.completedExerciseIds ?? []);
  const completedSteps = new Set(prog?.completedStepIds ?? []);
  const completedPractice = new Set(prog?.practiceCompletedIds ?? []);

  let doneSteps = 0;
  let nextStep: LearningStep | undefined;

  for (const step of lesson.steps) {
    const exIds = getStepExerciseIds(step);
    const doneInStep = exIds.filter((id) => completedEx.has(id)).length;
    const isDone = completedSteps.has(step.id) || (exIds.length > 0 && doneInStep === exIds.length);
    if (isDone) {
      doneSteps += 1;
    } else if (!nextStep) {
      nextStep = step;
    }
  }

  const practiceDone = lesson.practiceExercises.filter((e) => completedPractice.has(e.id)).length;
  const practicePct =
    lesson.practiceExercises.length > 0
      ? Math.round((practiceDone / lesson.practiceExercises.length) * 100)
      : 0;

  const totalItems = lesson.exercises.length + lesson.practiceExercises.length;
  const doneStepsEx = lesson.exercises.filter((e) => completedEx.has(e.id)).length;
  const combinedPct =
    totalItems > 0 ? Math.round(((doneStepsEx + practiceDone) / totalItems) * 100) : 0;

  return {
    doneSteps,
    totalSteps: lesson.steps.length,
    nextStep,
    practicePct,
    combinedPct,
  };
}

export function HomeView({
  index,
  availableLessons,
  activeLesson,
  failedLessonIds,
  storage,
  dayTick,
  onOpenLesson,
  onStartStep,
  onOpenPractice,
  onRetryLoad,
}: HomeViewProps) {
  const [selectedLevel, setSelectedLevel] = useState<'A1.1' | 'A1.2'>(activeLesson.level);

  const streakInfo = useMemo(
    () => computeStreak(storage.activityLog),
    [storage.activityLog, dayTick]
  );

  const resumeInfo = useMemo(
    () => computeLessonMetrics(activeLesson, storage),
    [activeLesson, storage]
  );

  const levelLessons = useMemo(
    () => index.lessons.filter((meta) => meta.level === selectedLevel),
    [index.lessons, selectedLevel]
  );

  const openInLevel = useMemo(
    () => levelLessons.filter((m) => m.status === 'available' && availableLessons[m.id]),
    [levelLessons, availableLessons]
  );
  const soonInLevel = useMemo(
    () => levelLessons.filter((m) => m.status !== 'available' || !availableLessons[m.id]),
    [levelLessons, availableLessons]
  );

  const handleResume = () => {
    if (resumeInfo.nextStep) {
      onStartStep(activeLesson.id, resumeInfo.nextStep.id);
    } else {
      onOpenPractice(activeLesson.id);
    }
  };

  return (
    <div className="page-stack">
      {failedLessonIds.length > 0 && (
        <div className="retry-banner">
          <span>Не загрузились лекции: {failedLessonIds.join(', ')}.</span>
          <button type="button" className="btn-ghost" onClick={onRetryLoad}>
            Повторить
          </button>
        </div>
      )}

      {/* 1. COMPACT TODAY CARD (Week rhythm + 1 smart Continue row) */}
      <section className="card-block day-compact-card" aria-label="Сегодня">
        <div className="card-block-head">
          <h2 className="card-block-title">Сегодня</h2>
          <span className={`card-block-meta ${streakInfo.activeToday ? 'meta-ok' : ''}`}>
            {streakInfo.activeToday
              ? `День засчитан · серия ${streakInfo.streakDays}`
              : '1 шаг, практика или 10 слов'}
          </span>
        </div>

        <div className="week-strip" aria-label="Активность за неделю">
          {streakInfo.weekDays.map((d) => (
            <div
              key={d.key}
              className={`week-day ${d.active ? 'active' : ''} ${d.isToday ? 'today' : ''}`}
            >
              <span className="week-dot">{d.active ? <IconCheck size={12} /> : ''}</span>
              <span className="week-label">{d.label}</span>
            </div>
          ))}
        </div>

        <button type="button" className="resume-row-btn" onClick={handleResume}>
          <span className="resume-play-badge" aria-hidden="true">
            {resumeInfo.nextStep ? <IconPlay size={13} /> : <IconPractice />}
          </span>
          <span className="resume-row-body">
            <span className="resume-row-kicker">
              {resumeInfo.doneSteps === 0 && resumeInfo.practicePct === 0
                ? 'Начать'
                : 'Продолжить'}
            </span>
            <span className="resume-row-title">
              {resumeInfo.nextStep
                ? `Lektion ${activeLesson.id} · ${resumeInfo.nextStep.badge}: ${resumeInfo.nextStep.title}`
                : `Lektion ${activeLesson.id} · Практика (${resumeInfo.practicePct}%)`}
            </span>
          </span>
          <IconChevronRight />
        </button>
      </section>

      {/* 2. EQUAL LESSONS LIST WITH A1.1 / A1.2 SEGMENT SWITCH */}
      <section className="lessons-section" aria-label="Лекции курса">
        <div className="segmented-control" role="tablist" aria-label="Уровень курса">
          <button
            type="button"
            role="tab"
            aria-selected={selectedLevel === 'A1.1'}
            className={`seg-btn ${selectedLevel === 'A1.1' ? 'active' : ''}`}
            onClick={() => setSelectedLevel('A1.1')}
          >
            A1.1 · 1–7
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={selectedLevel === 'A1.2'}
            className={`seg-btn ${selectedLevel === 'A1.2' ? 'active' : ''}`}
            onClick={() => setSelectedLevel('A1.2')}
          >
            A1.2 · 8–14
          </button>
        </div>

        {openInLevel.length > 0 && (
          <div className="equal-lesson-list">
            {openInLevel.map((meta) => {
              const lesson = availableLessons[meta.id]!;
              const m = computeLessonMetrics(lesson, storage);
              const numLabel = String(meta.id).padStart(2, '0');

              return (
                <button
                  key={meta.id}
                  type="button"
                  className="lesson-peer-card"
                  onClick={() => onOpenLesson(meta.id)}
                >
                  <span className={`lesson-num-badge accent-${meta.accent ?? 'slate'}`}>
                    {numLabel}
                  </span>

                  <span className="lesson-peer-body">
                    <span className="lesson-peer-de">{meta.titleDe}</span>
                    <span className="lesson-peer-ru">{meta.titleRu}</span>
                    <span className="lesson-peer-meta">
                      Теория {m.doneSteps}/{m.totalSteps} · Практика {m.practicePct}%
                    </span>
                  </span>

                  <span className="lesson-peer-right">
                    <ProgressRing percent={m.combinedPct} size={44} strokeWidth={4} />
                    <IconChevronRight />
                  </span>
                </button>
              );
            })}
          </div>
        )}

        {soonInLevel.length > 0 && (
          <div className="soon-grouped-card" aria-label="Скоро в курсе">
            {soonInLevel.map((meta) => (
              <div key={meta.id} className="soon-grouped-row">
                <span className="soon-num">{String(meta.id).padStart(2, '0')}</span>
                <span className="soon-texts">
                  <span className="soon-title">{meta.titleDe}</span>
                  <span className="soon-sub">{meta.titleRu}</span>
                </span>
                <span className="soon-pill">
                  <IconLock />
                  <span>Скоро</span>
                </span>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
