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
  IconGuide,
  IconPlay,
  IconWarning,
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
  onStartMistakes: (lessonId: number) => void;
  onStartAnkiRound: () => void;
  onOpenGuide: (lessonId: number) => void;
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
  onStartMistakes,
  onStartAnkiRound,
  onOpenGuide,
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
  const validMistakenCount = useMemo(() => {
    const valid = new Set(lesson.exercises.map((e) => e.id));
    return (prog?.mistakenExerciseIds ?? []).filter((id) => valid.has(id)).length;
  }, [lesson.exercises, prog?.mistakenExerciseIds]);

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
  const lessonPct =
    lesson.exercises.length > 0
      ? Math.round(
          (lesson.exercises.filter((e) => completedExSet.has(e.id)).length /
            lesson.exercises.length) *
            100
        )
      : 0;

  // Recommend first unfinished step (or step 1 if all done)
  const nextStepState =
    stepStates.find((s) => !s.isDone) ?? stepStates[0];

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
    cards: 0,
    steps: 0,
  };
  const stepGoalDone = todayActivity.steps > 0;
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

      {/* 1. HERO BANNER — Preply / EF / Duolingo style primary focus */}
      <section className={`hero-banner accent-${lesson.accent ?? 'slate'}`}>
        <BannerArtwork />
        <div className="hero-banner-top">
          <div className="hero-banner-meta">
            <span className="hero-pill">
              <SwissFlagBadge size={13} />
              <span>Lektion {lesson.id} · {lesson.level}</span>
            </span>
            <button
              type="button"
              className="hero-switch-link"
              onClick={onOpenCourse}
            >
              Все лекции
            </button>
          </div>

          <div className="hero-banner-row">
            <div className="hero-banner-titles">
              <h1 className="hero-title">{lesson.titleDe}</h1>
              <p className="hero-subtitle">{lesson.titleRu}</p>
              <p className="hero-steps-meta">
                Пройдено {doneStepsCount} из {lesson.steps.length} шагов
              </p>
            </div>
            <ProgressRing percent={lessonPct} size={62} strokeWidth={5.5} darkBg />
          </div>
        </div>

        {nextStepState && (
          <button
            type="button"
            className="hero-cta-btn"
            onClick={() => onStartStep(lesson.id, nextStepState.step.id)}
          >
            <span className="hero-cta-main">
              <IconPlay size={16} />
              <span>
                {doneStepsCount === 0
                  ? `Начать: ${nextStepState.step.badge}`
                  : doneStepsCount >= lesson.steps.length
                    ? 'Повторить итоговый тест'
                    : `Продолжить: ${nextStepState.step.badge}`}
              </span>
            </span>
            <span className="hero-cta-time">~{nextStepState.step.minutes} мин</span>
          </button>
        )}
      </section>

      {/* 2. TODAY'S PLAN CARD — Busuu / italki rhythm & daily goals */}
      <section className="card-block" aria-label="План на сегодня">
        <div className="card-block-head">
          <h2 className="card-block-title">План на сегодня</h2>
          <span className="card-block-meta">
            {streakInfo.activeToday ? 'День засчитан' : '5 минут до серии'}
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
                <span className="task-sub">~{nextStepState.step.minutes} мин · теория + практика</span>
              </span>
              <IconChevronRight />
            </button>
          )}

          <button
            type="button"
            className={`today-task-row ${wordsGoalDone ? 'done' : ''}`}
            onClick={onStartAnkiRound}
          >
            <span className={`task-check ${wordsGoalDone ? 'done' : ''}`}>
              {wordsGoalDone ? <IconCheck size={14} /> : <IconCards />}
            </span>
            <span className="task-body">
              <span className="task-title">
                Слова Anki {deckStats.dueTodayTotal > 0 ? `(${deckStats.dueTodayTotal} на сегодня)` : '· готово'}
              </span>
              <span className="task-sub">
                Короткий раунд на 10 слов · изучено {deckStats.learnedCount}/{deckStats.total}
              </span>
            </span>
            <IconChevronRight />
          </button>

          {validMistakenCount > 0 && (
            <button
              type="button"
              className="today-task-row mistake"
              onClick={() => onStartMistakes(lesson.id)}
            >
              <span className="task-check err">
                <IconWarning />
              </span>
              <span className="task-body">
                <span className="task-title">Разобрать ошибки ({validMistakenCount})</span>
                <span className="task-sub">Закрыть слабые места этой лекции</span>
              </span>
              <IconChevronRight />
            </button>
          )}
        </div>
      </section>

      {/* 3. GUIDED LEARNING PATH — Duolingo / Babbel step-by-step route */}
      <section className="path-section" aria-label="Путь лекции">
        <div className="section-header-row">
          <h2 className="section-title">Путь лекции {lesson.id}</h2>
          <button
            type="button"
            className="text-link-btn"
            onClick={() => onOpenGuide(lesson.id)}
          >
            <IconGuide />
            <span>Шпаргалка</span>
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
                    <span className={`path-badge ${isDone ? 'done' : ''} ${isCurrent ? 'current' : ''}`}>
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
                    <span className="path-count">
                      {doneEx}/{totalEx}
                    </span>
                  </div>

                  {isCurrent && (
                    <div className="path-start-cta">
                      <span>Начать шаг</span>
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
