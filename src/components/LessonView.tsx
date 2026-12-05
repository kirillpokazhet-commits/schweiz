import { useMemo } from 'react';
import type { AppStorageState, LearningStep, LessonData } from '../types/lesson';
import {
  IconArrowLeft,
  IconCards,
  IconCheck,
  IconChevronRight,
  IconExam,
  IconGuide,
  IconPlay,
  IconPractice,
} from './Icons';

interface LessonViewProps {
  lesson: LessonData;
  storage: AppStorageState;
  onBack: () => void;
  onStartStep: (stepId: string) => void;
  onOpenTheory: () => void;
  onOpenPractice: () => void;
  onOpenLessonWords: () => void;
}

function getStepExerciseIds(step: LearningStep): string[] {
  return step.items
    .filter((i): i is { kind: 'exercise'; exerciseId: string } => i.kind === 'exercise')
    .map((i) => i.exerciseId);
}

/**
 * Level 2 screen — airy soft-bento view inside a single lesson (no bottom tabbar).
 * Houses the unobstructed photo hero + segmented step dots, clean grouped step rows
 * with internal circular badges, and 2-column bento cards for Practice & Words.
 */
export function LessonView({
  lesson,
  storage,
  onBack,
  onStartStep,
  onOpenTheory,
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
    <div className="lesson-shell lesson-theme-blue">
      <header className="lesson-topbar">
        <button
          type="button"
          className="icon-circle-btn"
          onClick={onBack}
          aria-label="Назад ко всем лекциям"
        >
          <IconArrowLeft />
        </button>

        <div className="lesson-topbar-title lesson-topbar-centered">
          <span className="lesson-topbar-kicker">
            Lektion {lesson.id} · {lesson.level}
          </span>
        </div>

        <span className="lesson-topbar-pct">{combinedPct}%</span>
      </header>

      <main className="main-scroll">
        <div className="page-stack">
          {/* 1. AIRY BENTO HERO CARD (Clean photo + segmented step dots + cobalt CTA) */}
          <section className="bento-hero-card" aria-label={lesson.titleDe}>
            {lesson.coverImage && (
              <div className="bento-hero-media">
                <img
                  src={lesson.coverImage}
                  alt=""
                  className="bento-hero-img"
                  style={{ objectPosition: lesson.coverPosition ?? 'center' }}
                  loading="eager"
                  decoding="async"
                />
                <div className="bento-hero-scrim" aria-hidden="true" />
                <div className="bento-hero-overlay">
                  <h1 className="bento-hero-title" lang="de">
                    {lesson.titleDe}
                  </h1>
                  <p className="bento-hero-sub">{lesson.titleRu}</p>
                </div>
              </div>
            )}

            <div className="bento-hero-footer">
              <div className="bento-hero-progress">
                <div className="bento-step-dots" aria-label={`Пройдено шагов: ${doneStepsCount} из ${lesson.steps.length}`}>
                  {stepStates.map(({ step, isDone }) => {
                    const isCur = nextStepState?.step.id === step.id && !isDone;
                    return (
                      <span
                        key={step.id}
                        className={`bento-step-dot ${isDone ? 'done' : isCur ? 'current' : ''}`}
                      />
                    );
                  })}
                </div>
                <span className="bento-hero-caption">
                  Теория {doneStepsCount}/{lesson.steps.length} · Практика {practicePct}%
                </span>
              </div>

              <button
                type="button"
                className="bento-hero-cta"
                onClick={() =>
                  nextStepState ? onStartStep(nextStepState.step.id) : onOpenPractice()
                }
              >
                <IconPlay size={14} />
                <span>
                  {doneStepsCount === 0 && nextStepState
                    ? 'Начать'
                    : nextStepState
                      ? nextStepState.step.badge
                      : 'Практика'}
                </span>
              </button>
            </div>
          </section>

          {/* 2. SOFT-WHITE BENTO STEPS CONTAINER (Internal circular badges, no external wire) */}
          <section className="bento-group-card" aria-label="Шаги лекции">
            <div className="bento-group-head">
              <h2 className="bento-group-title">Программа лекции</h2>
              <span className="bento-group-meta">
                {doneStepsCount} из {lesson.steps.length}
              </span>
            </div>

            <div className="bento-step-list">
              {stepStates.map(({ step, totalEx, doneEx, isDone }) => {
                const isCurrent = nextStepState?.step.id === step.id && !isDone;
                const pct = totalEx > 0 ? Math.round((doneEx / totalEx) * 100) : 0;

                return (
                  <button
                    key={step.id}
                    type="button"
                    className={`bento-step-row ${isCurrent ? 'current' : ''} ${isDone ? 'done' : ''}`}
                    onClick={() => onStartStep(step.id)}
                  >
                    <span
                      className={`bento-step-circle ${isDone ? 'done' : ''} ${
                        isCurrent ? 'current' : ''
                      }`}
                      aria-hidden="true"
                    >
                      {isDone ? (
                        <IconCheck size={16} />
                      ) : step.isTest ? (
                        <IconExam />
                      ) : (
                        <span>{step.order}</span>
                      )}
                    </span>

                    <span className="bento-step-texts">
                      <span className="bento-step-title">{step.title}</span>
                      <span className="bento-step-sub">{step.subtitle}</span>
                    </span>

                    <span
                      className={`bento-step-right ${isDone ? 'done' : ''} ${
                        isCurrent && pct > 0 ? 'active' : ''
                      }`}
                    >
                      {isDone ? '100%' : pct > 0 ? `${pct}%` : `~${step.minutes} м`}
                    </span>
                  </button>
                );
              })}
            </div>
          </section>

          {/* 3. 2-COLUMN BENTO BRIDGE CARDS (Practice & Words) */}
          <section className="bento-bridge-grid" aria-label="Закрепление лекции">
            <button type="button" className="bento-mini-card" onClick={onOpenPractice}>
              <div className="bento-mini-top">
                <span className="bento-mini-icon blue" aria-hidden="true">
                  <IconPractice />
                </span>
                <span className={`bento-mini-pill ${practicePct > 0 ? 'ok' : ''}`}>
                  {practicePct}%
                </span>
              </div>
              <div className="bento-mini-title">Практика</div>
              <div className="bento-mini-sub">Все темы лекции</div>
            </button>

            <button type="button" className="bento-mini-card" onClick={onOpenLessonWords}>
              <div className="bento-mini-top">
                <span className="bento-mini-icon slate" aria-hidden="true">
                  <IconCards />
                </span>
                <span className="bento-mini-pill">{lesson.cards.length}</span>
              </div>
              <div className="bento-mini-title">Слова</div>
              <div className="bento-mini-sub">Карточки с озвучкой</div>
            </button>
          </section>

          <button type="button" className="bento-theory-link" onClick={onOpenTheory}>
            <span className="bento-mini-icon slate" aria-hidden="true">
              <IconGuide />
            </span>
            <span className="bento-theory-link-body">
              <span className="bento-mini-title">Конспект и правила</span>
              <span className="bento-mini-sub">Вся теория, таблицы и заметки</span>
            </span>
            <IconChevronRight />
          </button>
        </div>
      </main>
    </div>
  );
}
