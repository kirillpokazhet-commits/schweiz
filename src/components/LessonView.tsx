import { useMemo } from 'react';
import type { AppStorageState, LessonData } from '../types/lesson';
import { computeLessonMetrics } from '../utils/lessonMetrics';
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

export function LessonView({
  lesson,
  storage,
  onBack,
  onStartStep,
  onOpenTheory,
  onOpenPractice,
  onOpenLessonWords,
}: LessonViewProps) {
  const metrics = useMemo(() => computeLessonMetrics(lesson, storage), [lesson, storage]);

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

        <div className="lesson-topbar-title lesson-topbar-centered">
          <span className="lesson-topbar-kicker">
            Lektion {lesson.id} · {lesson.level}
          </span>
        </div>

        <span className="lesson-topbar-pct">{metrics.combinedPct}%</span>
      </header>

      <main className="main-scroll">
        <div className="page-stack">
          {/* 1. PHOTO HERO CARD + STEP DOTS + BLACK CTA */}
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
                <div
                  className="bento-step-dots"
                  aria-label={`Пройдено шагов: ${metrics.doneSteps} из ${metrics.totalSteps}`}
                >
                  {metrics.stepStates.map(({ step, isDone }) => {
                    const isCur = metrics.nextStep?.id === step.id && !isDone;
                    return (
                      <span
                        key={step.id}
                        className={`bento-step-dot ${isDone ? 'done' : isCur ? 'current' : ''}`}
                      />
                    );
                  })}
                </div>
                <span className="bento-hero-caption">
                  Теория {metrics.doneSteps}/{metrics.totalSteps} · Практика {metrics.practicePct}%
                </span>
              </div>

              <button
                type="button"
                className="bento-hero-cta"
                onClick={() =>
                  metrics.nextStep ? onStartStep(metrics.nextStep.id) : onOpenPractice()
                }
              >
                <IconPlay size={13} />
                <span>
                  {metrics.doneSteps === 0 && metrics.nextStep
                    ? 'Начать'
                    : metrics.nextStep
                      ? metrics.nextStep.badge
                      : 'Практика'}
                </span>
              </button>
            </div>
          </section>

          {/* 2. LESSON STEPS */}
          <section className="bento-group-card" aria-label="Шаги лекции">
            <div className="bento-group-head">
              <h2 className="bento-group-title">Программа лекции</h2>
              <span className="bento-group-meta">
                {metrics.doneSteps} из {metrics.totalSteps}
              </span>
            </div>

            <div className="bento-step-list">
              {metrics.stepStates.map(({ step, totalEx, doneEx, isDone }) => {
                const isCurrent = metrics.nextStep?.id === step.id && !isDone;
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
                        <IconCheck size={15} />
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

          {/* 3. PRACTICE & INDEPENDENT LESSON WORDS */}
          <section className="bento-bridge-grid" aria-label="Закрепление лекции">
            <button type="button" className="bento-mini-card" onClick={onOpenPractice}>
              <div className="bento-mini-top">
                <span className="bento-mini-icon" aria-hidden="true">
                  <IconPractice />
                </span>
                <span className={`bento-mini-pill ${metrics.practicePct > 0 ? 'ok' : ''}`}>
                  {metrics.practicePct}%
                </span>
              </div>
              <div className="bento-mini-title">Практика</div>
              <div className="bento-mini-sub">Отработка всех тем</div>
            </button>

            <button type="button" className="bento-mini-card" onClick={onOpenLessonWords}>
              <div className="bento-mini-top">
                <span className="bento-mini-icon" aria-hidden="true">
                  <IconCards />
                </span>
                <span className={`bento-mini-pill ${metrics.knownWordsCount > 0 ? 'ok' : ''}`}>
                  {metrics.knownWordsCount}/{metrics.totalWordsCount}
                </span>
              </div>
              <div className="bento-mini-title">Слова лекции</div>
              <div className="bento-mini-sub">Список и карточки</div>
            </button>
          </section>

          <button type="button" className="bento-theory-link" onClick={onOpenTheory}>
            <span className="bento-mini-icon" aria-hidden="true">
              <IconGuide />
            </span>
            <span className="bento-theory-link-body">
              <span className="bento-mini-title">Конспект и правила</span>
              <span className="bento-mini-sub">Вся теория, термины, таблицы и 10 фраз</span>
            </span>
            <IconChevronRight />
          </button>
        </div>
      </main>
    </div>
  );
}
