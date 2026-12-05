import { useMemo, useState } from 'react';
import type { AppStorageState, LearningStep, LessonData, LessonsIndex } from '../types/lesson';
import { computeStreak } from '../utils/storage';
import { ProgressRing } from './BannerArtwork';
import {
  IconArrowUpRight,
  IconCheck,
  IconChevronRight,
  IconFlame,
  IconLock,
  IconPlay,
  IconPractice,
  LessonTopicIcon,
} from './Icons';

function getSwissGreeting(): string {
  const hour = new Date().getHours();
  if (hour >= 5 && hour < 12) return 'Guten Morgen!';
  if (hour >= 18 && hour < 23) return 'Guten Abend!';
  return 'Grüezi!';
}

function formatDaysRu(n: number): string {
  const mod10 = n % 10;
  const mod100 = n % 100;
  if (mod10 === 1 && mod100 !== 11) return `${n} день`;
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) return `${n} дня`;
  return `${n} дней`;
}

interface HomeViewProps {
  index: LessonsIndex;
  availableLessons: Record<number, LessonData>;
  activeLesson: LessonData;
  failedLessonIds: number[];
  storage: AppStorageState;
  dayTick: number;
  streakOpen: boolean;
  onToggleStreak: () => void;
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
  streakOpen,
  onToggleStreak,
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

      {/* 1. SWISS GREETING + COLLAPSIBLE STREAK + PRIMARY CONTINUE CARD */}
      <section className="home-hero-group" aria-label="Приветствие и продолжение обучения">
        <div className="home-greeting-block">
          <h1 className="home-greeting-title" lang="de">
            {getSwissGreeting()}
          </h1>
          <button
            type="button"
            className={`home-streak-trigger ${streakInfo.activeToday ? 'active' : ''}`}
            onClick={onToggleStreak}
            aria-expanded={streakOpen}
          >
            <IconFlame active={streakInfo.activeToday} />
            <span>
              {streakInfo.streakDays > 0
                ? streakInfo.activeToday
                  ? `${formatDaysRu(streakInfo.streakDays)} подряд · сегодня засчитан`
                  : `${formatDaysRu(streakInfo.streakDays)} подряд · закрой сегодня`
                : 'Начни серию сегодня · 1 шаг или 10 слов'}
            </span>
            <span className={`home-streak-caret ${streakOpen ? 'open' : ''}`} aria-hidden="true">
              <IconChevronRight />
            </span>
          </button>
        </div>

        {streakOpen && (
          <div className="week-drawer" aria-label="Активность за неделю">
            <div className="week-strip">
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
            <p className="week-drawer-note">
              1 шаг теории, раунд практики или 10 слов сохраняют серию дней.
            </p>
          </div>
        )}

        <button type="button" className="continue-hero-card" onClick={handleResume}>
          <span className="resume-play-badge" aria-hidden="true">
            {resumeInfo.nextStep ? <IconPlay size={13} /> : <IconPractice />}
          </span>
          <span className="resume-row-body">
            <span className="resume-row-kicker">
              {resumeInfo.doneSteps === 0 && resumeInfo.practicePct === 0
                ? 'Начать'
                : 'Продолжить'}
              {' · '}Lektion {activeLesson.id}
              {resumeInfo.nextStep ? ` · ${resumeInfo.nextStep.badge}` : ''}
            </span>
            <span className="resume-row-title">
              {resumeInfo.nextStep
                ? resumeInfo.nextStep.title
                : `Практика (${resumeInfo.practicePct}%)`}
            </span>
          </span>
          <span className="resume-row-arrow" aria-hidden="true">
            <IconArrowUpRight size={17} />
          </span>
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
              const coverSrc = meta.coverImage ?? lesson.coverImage;
              const coverPos = meta.coverPosition ?? lesson.coverPosition ?? 'center';

              if (coverSrc) {
                return (
                  <button
                    key={meta.id}
                    type="button"
                    className={`lesson-photo-card accent-${meta.accent ?? 'blue'}`}
                    onClick={() => onOpenLesson(meta.id)}
                  >
                    <img
                      src={coverSrc}
                      alt=""
                      className="lesson-photo-img"
                      style={{ objectPosition: coverPos }}
                      loading="eager"
                      decoding="async"
                    />
                    <div className="lesson-photo-scrim" aria-hidden="true" />

                    <div className="lesson-photo-top">
                      <span className="lesson-photo-kicker">Lektion {numLabel}</span>
                      <span className="lesson-pct-chip">{m.combinedPct}%</span>
                    </div>

                    <div className="lesson-photo-bottom">
                      <div className="lesson-photo-texts">
                        <span className="lesson-photo-de" lang="de">{meta.titleDe}</span>
                        <span className="lesson-photo-ru">{meta.titleRu}</span>
                      </div>
                    </div>

                    <div className="lesson-photo-bar" aria-hidden="true">
                      <div
                        className="lesson-photo-bar-fill"
                        style={{ width: `${m.combinedPct}%` }}
                      />
                    </div>
                  </button>
                );
              }

              return (
                <button
                  key={meta.id}
                  type="button"
                  className="lesson-peer-card"
                  onClick={() => onOpenLesson(meta.id)}
                >
                  <span className={`lesson-num-badge accent-${meta.accent ?? 'teal'}`}>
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
                <span className={`soon-topic-icon tone-${meta.accent ?? 'slate'}`} aria-hidden="true">
                  <LessonTopicIcon lessonId={meta.id} size={19} />
                </span>
                <span className="soon-texts">
                  <span className="soon-title">
                    <span className="soon-num-inline">{String(meta.id).padStart(2, '0')}</span>
                    <span lang="de">{meta.titleDe}</span>
                  </span>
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
