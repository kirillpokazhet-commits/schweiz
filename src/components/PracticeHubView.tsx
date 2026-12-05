import { useMemo, useState } from 'react';
import type { LessonData } from '../types/lesson';
import { BannerArtwork, ProgressRing } from './BannerArtwork';
import {
  IconCheck,
  IconChevronRight,
  IconPlay,
  IconPractice,
  IconReset,
  IconWarning,
} from './Icons';

interface PracticeHubViewProps {
  lesson: LessonData;
  completedIds: string[];
  mistakenIds: string[];
  onStartAllPractice: () => void;
  onStartTopicPractice: (topicId: string) => void;
  onStartMistakes: () => void;
  onResetPractice: () => void;
}

/**
 * Dedicated full Practice tab for the active lesson (>= 50 unique exercises).
 * Tracks progress strictly in percentages without exposing raw exercise counts.
 */
export function PracticeHubView({
  lesson,
  completedIds,
  mistakenIds,
  onStartAllPractice,
  onStartTopicPractice,
  onStartMistakes,
  onResetPractice,
}: PracticeHubViewProps) {
  const [confirmReset, setConfirmReset] = useState(false);

  const completedSet = useMemo(() => new Set(completedIds), [completedIds]);
  const validExerciseIds = useMemo(
    () => new Set(lesson.practiceExercises.map((e) => e.id)),
    [lesson.practiceExercises]
  );

  const doneCount = useMemo(
    () => lesson.practiceExercises.filter((e) => completedSet.has(e.id)).length,
    [lesson.practiceExercises, completedSet]
  );
  const totalPct =
    lesson.practiceExercises.length > 0
      ? Math.round((doneCount / lesson.practiceExercises.length) * 100)
      : 0;

  const hasMistakes = useMemo(
    () => mistakenIds.some((id) => validExerciseIds.has(id)),
    [mistakenIds, validExerciseIds]
  );

  const handleReset = () => {
    if (!confirmReset) {
      setConfirmReset(true);
      return;
    }
    onResetPractice();
    setConfirmReset(false);
  };

  return (
    <div className="page-stack">
      <section className={`hero-banner accent-${lesson.accent ?? 'slate'}`}>
        <BannerArtwork />
        <div className="hero-banner-top">
          <div className="hero-banner-meta">
            <span className="hero-pill">
              <IconPractice />
              <span>Практика · Lektion {lesson.id}</span>
            </span>
          </div>

          <div className="hero-banner-row">
            <div className="hero-banner-titles">
              <h1 className="hero-title">{lesson.titleDe}</h1>
              <p className="hero-subtitle">
                Полная отработка всей лекции без клавиатуры. Во время практики доступна шпаргалка «?».
              </p>
            </div>
            <ProgressRing percent={totalPct} size={62} strokeWidth={5.5} darkBg />
          </div>
        </div>

        <button type="button" className="hero-cta-btn" onClick={onStartAllPractice}>
          <span className="hero-cta-main">
            <IconPlay size={16} />
            <span>
              {totalPct === 0
                ? 'Начать практику'
                : totalPct < 100
                  ? 'Продолжить практику'
                  : 'Пройти практику заново'}
            </span>
          </span>
          <span className="hero-cta-time">{totalPct}%</span>
        </button>
      </section>

      {hasMistakes && (
        <button type="button" className="mistake-banner-btn" onClick={onStartMistakes}>
          <span className="task-check err">
            <IconWarning />
          </span>
          <span className="task-body">
            <span className="task-title">Работа над ошибками</span>
            <span className="task-sub">Отработать задания, в которых были промахи</span>
          </span>
          <IconChevronRight />
        </button>
      )}

      <section className="path-section" aria-label="Темы практики">
        <div className="section-header-row">
          <h2 className="section-title">Темы лекции {lesson.id}</h2>
        </div>

        <div className="practice-topic-list">
          {lesson.practiceTopics.map((topic) => {
            const items = lesson.practiceExercises.filter(
              (ex) => ex.practiceTopicId === topic.id
            );
            const done = items.filter((ex) => completedSet.has(ex.id)).length;
            const pct = items.length > 0 ? Math.round((done / items.length) * 100) : 0;
            const isComplete = pct === 100;

            return (
              <button
                key={topic.id}
                type="button"
                className={`practice-topic-card ${isComplete ? 'complete' : ''}`}
                onClick={() => onStartTopicPractice(topic.id)}
              >
                <div className="practice-topic-body">
                  <div className="practice-topic-top">
                    <span className={`path-badge ${isComplete ? 'done' : ''}`}>
                      {isComplete && <IconCheck size={12} />}
                      <span>{topic.badge}</span>
                    </span>
                    <span className={`practice-pct-label ${isComplete ? 'done' : ''}`}>
                      {pct}%
                    </span>
                  </div>
                  <div className="path-card-title">{topic.title}</div>
                  <div className="path-card-sub">{topic.subtitle}</div>
                  <div className="progress-track practice-topic-track">
                    <div className="progress-fill" style={{ width: `${pct}%` }} />
                  </div>
                </div>
                <IconChevronRight />
              </button>
            );
          })}
        </div>
      </section>

      {totalPct > 0 && (
        <div className="practice-reset-row">
          <button
            type="button"
            className="btn-ghost"
            onClick={handleReset}
            onBlur={() => setConfirmReset(false)}
          >
            <IconReset />
            <span>
              {confirmReset
                ? 'Нажми ещё раз, чтобы сбросить на 0%'
                : 'Сбросить прогресс практики'}
            </span>
          </button>
        </div>
      )}
    </div>
  );
}
