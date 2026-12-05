import { useMemo, useState } from 'react';
import type { AppStorageState, LessonData } from '../types/lesson';
import { ProgressRing } from './BannerArtwork';
import {
  IconCheck,
  IconChevronRight,
  IconPlay,
  IconReset,
  IconWarning,
} from './Icons';

interface PracticeHubViewProps {
  lessons: LessonData[];
  selectedLesson: LessonData;
  storage: AppStorageState;
  onSelectLesson: (lessonId: number) => void;
  onStartAllPractice: (lessonId: number) => void;
  onStartTopicPractice: (lessonId: number, topicId: string) => void;
  onStartMistakes: (lessonId: number) => void;
  onResetPractice: (lessonId: number) => void;
}

function getLessonPracticePct(lesson: LessonData, storage: AppStorageState): number {
  if (lesson.practiceExercises.length === 0) return 0;
  const doneSet = new Set(storage.lessonProgress[lesson.id]?.practiceCompletedIds ?? []);
  const done = lesson.practiceExercises.filter((e) => doneSet.has(e.id)).length;
  return Math.round((done / lesson.practiceExercises.length) * 100);
}

/**
 * Minimalist Practice tab across all open lessons (equal peers, scales 1..14).
 * Progress is strictly displayed in percentages (never raw exercise counts).
 */
export function PracticeHubView({
  lessons,
  selectedLesson,
  storage,
  onSelectLesson,
  onStartAllPractice,
  onStartTopicPractice,
  onStartMistakes,
  onResetPractice,
}: PracticeHubViewProps) {
  const [confirmReset, setConfirmReset] = useState(false);

  const prog = storage.lessonProgress[selectedLesson.id];
  const completedSet = useMemo(
    () => new Set(prog?.practiceCompletedIds ?? []),
    [prog?.practiceCompletedIds]
  );
  const validExerciseIds = useMemo(
    () => new Set(selectedLesson.practiceExercises.map((e) => e.id)),
    [selectedLesson.practiceExercises]
  );

  const totalPct = useMemo(
    () => getLessonPracticePct(selectedLesson, storage),
    [selectedLesson, storage]
  );

  const hasMistakes = useMemo(
    () => (prog?.practiceMistakenIds ?? []).some((id) => validExerciseIds.has(id)),
    [prog?.practiceMistakenIds, validExerciseIds]
  );

  const handleReset = () => {
    if (!confirmReset) {
      setConfirmReset(true);
      return;
    }
    onResetPractice(selectedLesson.id);
    setConfirmReset(false);
  };

  return (
    <div className="page-stack">
      {/* Equal Lesson Pills (compact L8 · 18% format scales cleanly up to 14 lessons) */}
      {lessons.length > 1 && (
        <div className="chip-scroller" aria-label="Выбор лекции для практики">
          {lessons.map((l) => {
            const pct = getLessonPracticePct(l, storage);
            const isSelected = l.id === selectedLesson.id;
            return (
              <button
                key={l.id}
                type="button"
                className={`filter-chip ${isSelected ? 'active' : ''}`}
                onClick={() => {
                  setConfirmReset(false);
                  onSelectLesson(l.id);
                }}
              >
                L{l.id} · {pct}%
              </button>
            );
          })}
        </div>
      )}

      {/* Photographic Practice Summary Card */}
      <section className="card-block card-photo-shell" aria-label="Практика лекции">
        {selectedLesson.coverImage ? (
          <div className="hub-photo-head">
            <img
              src={selectedLesson.coverImage}
              alt=""
              className="hub-photo-img"
              style={{ objectPosition: selectedLesson.coverPosition ?? 'center' }}
              loading="eager"
              decoding="async"
            />
            <div className="hub-photo-scrim" aria-hidden="true" />
            <div className="hub-photo-row">
              <div className="hub-photo-texts">
                <span className="lesson-glass-pill">
                  Lektion {selectedLesson.id} · {selectedLesson.level}
                </span>
                <h1 className="hub-photo-title">{selectedLesson.titleDe}</h1>
                <p className="hub-photo-sub">{selectedLesson.titleRu}</p>
              </div>
              <ProgressRing percent={totalPct} size={50} strokeWidth={4.5} glass />
            </div>
          </div>
        ) : (
          <div className="practice-head-row hub-fallback-pad">
            <div className="practice-head-texts">
              <span className="quiet-kicker">
                Lektion {selectedLesson.id} · {selectedLesson.level}
              </span>
              <h1 className="hub-card-title">{selectedLesson.titleDe}</h1>
              <p className="hub-card-sub">{selectedLesson.titleRu}</p>
            </div>
            <ProgressRing percent={totalPct} size={56} strokeWidth={5} />
          </div>
        )}

        <div className="hub-card-body">
          <button
            type="button"
            className="btn-primary btn-brand"
            onClick={() => onStartAllPractice(selectedLesson.id)}
          >
            <IconPlay size={16} />
            <span>
              {totalPct === 0
                ? 'Начать практику'
                : totalPct < 100
                  ? `Продолжить практику (${totalPct}%)`
                  : 'Пройти практику заново'}
            </span>
          </button>

          <p className="quiet-footnote">
            Без клавиатуры · шпаргалка «?» открывается внутри заданий
          </p>
        </div>
      </section>

      {hasMistakes && (
        <button
          type="button"
          className="mistake-banner-btn"
          onClick={() => onStartMistakes(selectedLesson.id)}
        >
          <span className="task-check err">
            <IconWarning />
          </span>
          <span className="task-body">
            <span className="task-title">Работа над ошибками</span>
            <span className="task-sub">Отработать задания с промахами</span>
          </span>
          <IconChevronRight />
        </button>
      )}

      {/* Grouped Minimalist Topic List with Thin Hairline Dividers (strictly %) */}
      <section className="grouped-list-card" aria-label="Темы практики">
        {selectedLesson.practiceTopics.map((topic) => {
          const items = selectedLesson.practiceExercises.filter(
            (ex) => ex.practiceTopicId === topic.id
          );
          const done = items.filter((ex) => completedSet.has(ex.id)).length;
          const pct = items.length > 0 ? Math.round((done / items.length) * 100) : 0;
          const isComplete = pct === 100;

          return (
            <button
              key={topic.id}
              type="button"
              className="grouped-topic-row"
              onClick={() => onStartTopicPractice(selectedLesson.id, topic.id)}
            >
              <div className="grouped-topic-body">
                <div className="practice-topic-top">
                  <span className={`path-badge ${isComplete ? 'done' : ''}`}>
                    {isComplete && <IconCheck size={12} />}
                    <span>{topic.badge}</span>
                  </span>
                  <span className={`practice-pct-label ${isComplete ? 'done' : ''}`}>
                    {pct}%
                  </span>
                </div>
                <div className="grouped-topic-title">{topic.title}</div>
                <div className="progress-track grouped-topic-track">
                  <div className="progress-fill" style={{ width: `${pct}%` }} />
                </div>
              </div>
              <IconChevronRight />
            </button>
          );
        })}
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
                : `Сбросить практику Lektion ${selectedLesson.id}`}
            </span>
          </button>
        </div>
      )}
    </div>
  );
}
