import { useMemo } from 'react';
import type { AppStorageState, LearningStep, LessonData } from '../types/lesson';
import type { GlobalFlashcard } from '../utils/lessonLoader';
import { computeDeckStats, getStudyDayKey } from '../utils/srs';
import { computeStreak } from '../utils/storage';
import { BannerArtwork, ProgressRing } from './BannerArtwork';
import {
  IconArrowRight,
  IconCards,
  IconCheck,
  IconChevronRight,
  IconExam,
  IconPlay,
  IconPractice,
  SwissFlagBadge,
} from './Icons';

interface HomeViewProps {
  lesson: LessonData;
  failedLessonIds: number[];
  globalCards: GlobalFlashcard[];
  storage: AppStorageState;
  introducedTodayIds: string[];
  dayTick: number;
  onStartStep: (lessonId: number, stepId: string) => void;
  onOpenPractice: () => void;
  onStartWordsRound: () => void;
  onOpenCourse: () => void;
  onRetryLoad: () => void;
}

function getStepExerciseIds(step: LearningStep): string[] {
  return step.items
    .filter((i): i is { kind: 'exercise'; exerciseId: string } => i.kind === 'exercise')
    .map((i) => i.exerciseId);
}

export function HomeView({
  lesson,
  failedLessonIds,
  globalCards,
  storage,
  introducedTodayIds,
  dayTick,
  onStartStep,
  onOpenPractice,
  onStartWordsRound,
  onOpenCourse,
  onRetryLoad,
}: HomeViewProps) {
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

  const nextStepState = stepStates.find((s) => !s.isDone) ?? stepStates[0];

  const deckStats = useMemo(
    () =>
      computeDeckStats(globalCards, storage.srsCards, {
        dailyNewLimit: storage.settings.dailyNewLimit,
        introducedTodayIds,
      }),
    [globalCards, storage.srsCards, storage.settings.dailyNewLimit, introducedTodayIds, dayTick]
  );

  const streakInfo = useMemo(
    () => computeStreak(storage.activityLog),
    [storage.activityLog, dayTick]
  );

  const todayActivity = storage.activityLog[getStudyDayKey()] ?? {
    exercises: 0,
    practice: 0,
    cards: 0,
    steps: 0,
  };
  const stepGoalDone = todayActivity.steps >= 1;
  const practiceGoalDone = todayActivity.practice >= 5 || practicePct === 100;
  const wordsGoalDone = deckStats.dueTodayTotal === 0 || todayActivity.cards >= 10;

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

      {/* 1. HERO BANNER */}
      <section className={`hero-banner accent-${lesson.accent ?? 'slate'}`}>
        <BannerArtwork />
        <div className="hero-banner-top">
          <div className="hero-banner-meta">
            <span className="hero-pill">
              <SwissFlagBadge size={13} />
              <span>
                Lektion {lesson.id} · {lesson.level}
              </span>
            </span>
            <button type="button" className="hero-switch-link" onClick={onOpenCourse}>
              Все лекции
            </button>
          </div>

          <div className="hero-banner-row">
            <div className="hero-banner-titles">
              <h1 className="hero-title">{lesson.titleDe}</h1>
              <p className="hero-subtitle">{lesson.titleRu}</p>
              <p className="hero-steps-meta">
                Теория: {doneStepsCount} из {lesson.steps.length} · Практика: {practicePct}%
              </p>
            </div>
            <ProgressRing percent={combinedPct} size={62} strokeWidth={5.5} darkBg />
          </div>
        </div>

        {nextStepState && (
          <button
            type="button"
            className="hero-cta-btn"
            onClick={() =>
              doneStepsCount >= lesson.steps.length
                ? onOpenPractice()
                : onStartStep(lesson.id, nextStepState.step.id)
            }
          >
            <span className="hero-cta-main">
              <IconPlay size={16} />
              <span>
                {doneStepsCount === 0
                  ? `Начать: ${nextStepState.step.badge}`
                  : doneStepsCount >= lesson.steps.length
                    ? 'Перейти к практике'
                    : `Продолжить: ${nextStepState.step.badge}`}
              </span>
            </span>
            <span className="hero-cta-time">
              {doneStepsCount >= lesson.steps.length
                ? `${practicePct}%`
                : `~${nextStepState.step.minutes} мин`}
            </span>
          </button>
        )}
      </section>

      {/* 2. TODAY'S PLAN (calendar-accurate Streak & synced daily goals) */}
      <section className="card-block" aria-label="План на сегодня">
        <div className="card-block-head">
          <h2 className="card-block-title">План на сегодня</h2>
          <span className={`card-block-meta ${streakInfo.activeToday ? 'meta-ok' : ''}`}>
            {streakInfo.activeToday
              ? `День засчитан · серия ${streakInfo.streakDays}`
              : 'Выполни любую цель'}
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

        <div className="today-tasks">
          {nextStepState && (
            <button
              type="button"
              className={`today-task-row ${stepGoalDone ? 'done' : ''}`}
              onClick={() => onStartStep(lesson.id, nextStepState.step.id)}
            >
              <span className={`task-check ${stepGoalDone ? 'done' : ''}`}>
                {stepGoalDone ? <IconCheck size={14} /> : <IconPlay size={12} />}
              </span>
              <span className="task-body">
                <span className="task-title">
                  {nextStepState.step.badge}: {nextStepState.step.title}
                </span>
                <span className="task-sub">
                  Подробная теория + короткое закрепление · ~{nextStepState.step.minutes} мин
                </span>
              </span>
              <IconChevronRight />
            </button>
          )}

          <button
            type="button"
            className={`today-task-row ${practiceGoalDone ? 'done' : ''}`}
            onClick={onOpenPractice}
          >
            <span className={`task-check ${practiceGoalDone ? 'done' : ''}`}>
              {practiceGoalDone ? <IconCheck size={14} /> : <IconPractice />}
            </span>
            <span className="task-body">
              <span className="task-title">Практика лекции ({practicePct}%)</span>
              <span className="task-sub">
                {practiceGoalDone
                  ? 'Дневная норма выполнена'
                  : 'Отработка всех правил этой лекции'}
              </span>
            </span>
            <IconChevronRight />
          </button>

          <button
            type="button"
            className={`today-task-row ${wordsGoalDone ? 'done' : ''}`}
            onClick={onStartWordsRound}
          >
            <span className={`task-check ${wordsGoalDone ? 'done' : ''}`}>
              {wordsGoalDone ? <IconCheck size={14} /> : <IconCards />}
            </span>
            <span className="task-body">
              <span className="task-title">
                Повторение слов{' '}
                {deckStats.dueTodayTotal > 0 ? `(${deckStats.dueTodayTotal})` : '· готово'}
              </span>
              <span className="task-sub">
                Изучено {deckStats.learnedCount} из {deckStats.total} слов
              </span>
            </span>
            <IconChevronRight />
          </button>
        </div>
      </section>

      {/* 3. GUIDED THEORY PATH (6 detailed steps) */}
      <section className="path-section" aria-label="Теория и шаги лекции">
        <div className="section-header-row">
          <h2 className="section-title">Теория лекции {lesson.id}</h2>
          <button type="button" className="text-link-btn" onClick={onOpenPractice}>
            <IconPractice />
            <span>Практика</span>
          </button>
        </div>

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
                  onClick={() => onStartStep(lesson.id, step.id)}
                >
                  <div className="path-card-head">
                    <span
                      className={`path-badge ${isDone ? 'done' : ''} ${isCurrent ? 'current' : ''}`}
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
    </div>
  );
}
