import { useMemo } from 'react';
import type { AppStorageState, LearningStep, LessonData } from '../types/lesson';
import { BannerArtwork, ProgressRing } from './BannerArtwork';
import {
  IconArrowLeft,
  IconArrowRight,
  IconCards,
  IconCheck,
  IconChevronRight,
  IconExam,
  IconPlay,
  IconPractice,
} from './Icons';

interface LessonViewProps {
  lesson: LessonData;
  storage: AppStorageState;
  onBack: () => void;
  onStartStep: (stepId: string) => void;
  onOpenPractice: () => void;
  onOpenLessonWords: () => void;
}

function getStepExerciseIds(step: LearningStep): string[] {
  return step.items
    .filter((i): i is { kind: 'exercise'; exerciseId: string } => i.kind === 'exercise')
    .map((i) => i.exerciseId);
}

/**
 * Level 2 screen — dedicated view inside a single lesson (no bottom tabbar).
 * Houses the compact lesson header, 6 guided theory steps, and a bridge into
 * that lesson's Practice and Words.
 */
export function LessonView({
  lesson,
  storage,
  onBack,
  onStartStep,
  onOpenPractice,
  onOpenLessonWords,
}: LessonViewProps) {
  const prog = storage.lessonProgress[lesson.id];
  const completedExSet = useMemo(
    () => new Set(prog?.completedExerciseIds ?? []),
    [prog?.completedExerciseIds]
  );
  const completedStepSet = useMemo(
    () => new Set(prog?.completedStepIds ?? []),
    [prog?.completedStepIds]
  );
  const practiceCompletedSet = useMemo(
    () => new Set(prog?.practiceCompletedIds ?? []),
    [prog?.practiceCompletedIds]
  );

  const stepStates = useMemo(() => {
    return lesson.steps.map((step) => {
      const exIds = getStepExerciseIds(step);
      const doneEx = exIds.filter((id) => completedExSet.has(id)).length;
      const isDone =
        completedStepSet.has(step.id) || (exIds.length > 0 && doneEx === exIds.length);
      return {
        step,
        totalEx: exIds.length,
        doneEx,
        isDone,
      };
    });
  }, [lesson.steps, completedExSet, completedStepSet]);

  const doneStepsCount = stepStates.filter((s) => s.isDone).length;
  const nextStepState = stepStates.find((s) => !s.isDone);

  const practicePct = useMemo(() => {
    if (lesson.practiceExercises.length === 0) return 0;
    const done = lesson.practiceExercises.filter((e) => practiceCompletedSet.has(e.id)).length;
    return Math.round((done / lesson.practiceExercises.length) * 100);
  }, [lesson.practiceExercises, practiceCompletedSet]);

  const combinedPct = useMemo(() => {
    const total = lesson.exercises.length + lesson.practiceExercises.length;
    if (total === 0) return 0;
    const doneSteps = lesson.exercises.filter((e) => completedExSet.has(e.id)).length;
    const donePractice = lesson.practiceExercises.filter((e) =>
      practiceCompletedSet.has(e.id)
    ).length;
    return Math.round(((doneSteps + donePractice) / total) * 100);
  }, [lesson.exercises, lesson.practiceExercises, completedExSet, practiceCompletedSet]);

  return (
    <div className="lesson-shell">
      <header className="lesson-topbar">
        <button
          type="button"
          className="icon-circle-btn"
          onClick={onBack}
          aria-label="Назад ко всем лекциям"
        >
          <IconArrowLeft />
        </button>

        <div className="lesson-topbar-title">
          <span className="lesson-topbar-kicker">
            Lektion {lesson.id} · {lesson.level}
          </span>
          <span className="lesson-topbar-name">{lesson.titleDe}</span>
        </div>

        <span className="lesson-topbar-pct">{combinedPct}%</span>
      </header>

      <main className="main-scroll">
        <div className="page-stack">
          {/* Compact Lesson Header Banner */}
          <section className={`hero-banner hero-compact accent-${lesson.accent ?? 'slate'}`}>
            <BannerArtwork />
            <div className="hero-banner-top">
              <div className="hero-banner-row">
                <div className="hero-banner-titles">
                  <h1 className="hero-title">{lesson.titleDe}</h1>
                  <p className="hero-subtitle">{lesson.titleRu}</p>
                  <p className="hero-steps-meta">
                    Теория: {doneStepsCount} из {lesson.steps.length} · Практика: {practicePct}%
                  </p>
                </div>
                <ProgressRing percent={combinedPct} size={58} strokeWidth={5} darkBg />
              </div>
            </div>

            <button
              type="button"
              className="hero-cta-btn"
              onClick={() =>
                nextStepState ? onStartStep(nextStepState.step.id) : onOpenPractice()
              }
            >
              <span className="hero-cta-main">
                <IconPlay size={16} />
                <span>
                  {doneStepsCount === 0 && nextStepState
                    ? `Начать: ${nextStepState.step.badge}`
                    : nextStepState
                      ? `Продолжить: ${nextStepState.step.badge}`
                      : 'Перейти к практике'}
                </span>
              </span>
              <span className="hero-cta-time">
                {nextStepState ? `~${nextStepState.step.minutes} мин` : `${practicePct}%`}
              </span>
            </button>
          </section>

          {/* Guided Theory Steps */}
          <section className="path-section" aria-label="Шаги теории">
            <div className="path-timeline">
              {stepStates.map(({ step, totalEx, doneEx, isDone }, idx) => {
                const isCurrent = nextStepState?.step.id === step.id && !isDone;
                const pct = totalEx > 0 ? Math.round((doneEx / totalEx) * 100) : 0;

                return (
                  <div key={step.id} className="path-row">
                    <div className="path-rail" aria-hidden="true">
                      <div
                        className={`path-node ${isDone ? 'done' : ''} ${isCurrent ? 'current' : ''} ${
                          step.isTest ? 'exam' : ''
                        }`}
                      >
                        {isDone ? (
                          <IconCheck size={16} />
                        ) : step.isTest ? (
                          <IconExam />
                        ) : (
                          <span>{step.order}</span>
                        )}
                      </div>
                      {idx < stepStates.length - 1 && (
                        <div className={`path-line ${isDone ? 'done' : ''}`} />
                      )}
                    </div>

                    <button
                      type="button"
                      className={`path-card ${isCurrent ? 'current' : ''} ${isDone ? 'done' : ''}`}
                      onClick={() => onStartStep(step.id)}
                    >
                      <div className="path-card-head">
                        <span
                          className={`path-badge ${isDone ? 'done' : ''} ${
                            isCurrent ? 'current' : ''
                          }`}
                        >
                          {step.badge}
                        </span>
                        <span className="path-time">~{step.minutes} мин</span>
                      </div>

                      <div className="path-card-title">{step.title}</div>
                      <div className="path-card-sub">{step.subtitle}</div>

                      <div className="path-card-footer">
                        <div className="progress-track path-track">
                          <div className="progress-fill" style={{ width: `${pct}%` }} />
                        </div>
                        <span className="path-count">{pct}%</span>
                      </div>

                      {isCurrent && (
                        <div className="path-start-cta">
                          <span>Открыть шаг</span>
                          <IconArrowRight />
                        </div>
                      )}
                    </button>
                  </div>
                );
              })}
            </div>
          </section>

          {/* Clean Bridge to This Lesson's Practice & Words */}
          <section className="lesson-bridge-card" aria-label="Закрепление лекции">
            <button type="button" className="bridge-row" onClick={onOpenPractice}>
              <span className="bridge-icon">
                <IconPractice />
              </span>
              <span className="bridge-body">
                <span className="bridge-title">Практика Lektion {lesson.id}</span>
                <span className="bridge-sub">
                  Полная отработка всех тем · {practicePct}%
                </span>
              </span>
              <IconChevronRight />
            </button>

            <button type="button" className="bridge-row" onClick={onOpenLessonWords}>
              <span className="bridge-icon">
                <IconCards />
              </span>
              <span className="bridge-body">
                <span className="bridge-title">Слова Lektion {lesson.id}</span>
                <span className="bridge-sub">{lesson.cards.length} карточек с озвучкой</span>
              </span>
              <IconChevronRight />
            </button>
          </section>
        </div>
      </main>
    </div>
  );
}
