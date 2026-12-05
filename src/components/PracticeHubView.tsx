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
  selectedLesson?: LessonData;
  storage: AppStorageState;
  onSelectLesson: (lessonId?: number) => void;
  onStartAllPractice: (lessonId?: number) => void;
  onStartTopicPractice: (lessonId: number, topicId: string) => void;
  onStartMistakes: (lessonId?: number) => void;
  onResetPractice: (lessonId: number) => void;
}

function getLessonPracticePct(lesson: LessonData, storage: AppStorageState): number {
  if (lesson.practiceExercises.length === 0) return 0;
  const doneSet = new Set(storage.lessonProgress[lesson.id]?.practiceCompletedIds ?? []);
  const done = lesson.practiceExercises.filter((e) => doneSet.has(e.id)).length;
  return Math.round((done / lesson.practiceExercises.length) * 100);
}

function getAllLessonsPracticePct(lessons: LessonData[], storage: AppStorageState): number {
  let total = 0;
  let done = 0;
  for (const l of lessons) {
    total += l.practiceExercises.length;
    const doneSet = new Set(storage.lessonProgress[l.id]?.practiceCompletedIds ?? []);
    done += l.practiceExercises.filter((e) => doneSet.has(e.id)).length;
  }
  return total > 0 ? Math.round((done / total) * 100) : 0;
}

/**
 * Practice tab supporting both "Все" (global interleaved practice across all open lessons)
 * and per-lesson tabs (`L8 · %`, `L9 · %`...).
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

  const allPct = useMemo(
    () => getAllLessonsPracticePct(lessons, storage),
    [lessons, storage]
  );

  const selectedPct = useMemo(
    () => (selectedLesson ? getLessonPracticePct(selectedLesson, storage) : allPct),
    [selectedLesson, storage, allPct]
  );

  const hasMistakes = useMemo(() => {
    const scope = selectedLesson ? [selectedLesson] : lessons;
    return scope.some((l) => {
      const validIds = new Set(l.practiceExercises.map((e) => e.id));
      const mistaken = storage.lessonProgress[l.id]?.practiceMistakenIds ?? [];
      return mistaken.some((id) => validIds.has(id));
    });
  }, [selectedLesson, lessons, storage.lessonProgress]);

  const lessonsToList = selectedLesson ? [selectedLesson] : lessons;

  return (
    <div className="page-stack">
      {/* Lesson Scope Tabs: Все + per-lesson tabs */}
      {lessons.length > 1 && (
        <div className="chip-scroller" aria-label="Выбор раздела практики">
          <button
            type="button"
            className={`filter-chip ${!selectedLesson ? 'active' : ''}`}
            onClick={() => {
              setConfirmReset(false);
              onSelectLesson(undefined);
            }}
          >
            Все · {allPct}%
          </button>
          {lessons.map((l) => {
            const pct = getLessonPracticePct(l, storage);
            const isSelected = selectedLesson?.id === l.id;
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

      {/* Practice Launch Card */}
      {selectedLesson ? (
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
                  <h1 className="hub-photo-title" lang="de">
                    {selectedLesson.titleDe}
                  </h1>
                  <p className="hub-photo-sub">{selectedLesson.titleRu}</p>
                </div>
                <ProgressRing percent={selectedPct} size={50} strokeWidth={4.5} glass />
              </div>
            </div>
          ) : (
            <div className="practice-head-row hub-fallback-pad">
              <div className="practice-head-texts">
                <span className="quiet-kicker">
                  Lektion {selectedLesson.id} · {selectedLesson.level}
                </span>
                <h1 className="hub-card-title" lang="de">
                  {selectedLesson.titleDe}
                </h1>
                <p className="hub-card-sub">{selectedLesson.titleRu}</p>
              </div>
              <ProgressRing percent={selectedPct} size={54} strokeWidth={4.5} />
            </div>
          )}

          <div className="hub-card-body">
            <button
              type="button"
              className="btn-primary"
              onClick={() => onStartAllPractice(selectedLesson.id)}
            >
              <IconPlay size={15} />
              <span>
                {selectedPct === 0
                  ? 'Начать практику'
                  : selectedPct < 100
                    ? `Продолжить практику (${selectedPct}%)`
                    : 'Пройти практику заново'}
              </span>
            </button>

            <p className="quiet-footnote">
              Прогресс сохраняется после каждого ответа · шпаргалка «?» внутри заданий
            </p>
          </div>
        </section>
      ) : (
        <section className="card-block" aria-label="Общая практика">
          <div className="practice-head-row">
            <div className="practice-head-texts">
              <span className="quiet-kicker">
                Глобальная практика · {lessons.map((l) => `L${l.id}`).join(', ')}
              </span>
              <h1 className="hub-card-title">Практика по всем темам</h1>
              <p className="hub-card-sub">Задания из всех открытых лекций вперемешку</p>
            </div>
            <ProgressRing percent={allPct} size={54} strokeWidth={4.5} />
          </div>

          <div className="hub-card-body hub-card-body-flush">
            <button
              type="button"
              className="btn-primary"
              onClick={() => onStartAllPractice(undefined)}
            >
              <IconPlay size={15} />
              <span>
                {allPct === 0
                  ? 'Начать практику'
                  : allPct < 100
                    ? `Продолжить практику (${allPct}%)`
                    : 'Пройти практику заново'}
              </span>
            </button>

            <p className="quiet-footnote">
              Без клавиатуры · шпаргалка «?» открывается внутри заданий
            </p>
          </div>
        </section>
      )}

      {hasMistakes && (
        <button
          type="button"
          className="mistake-banner-btn"
          onClick={() => onStartMistakes(selectedLesson?.id)}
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

      {/* Grouped Minimalist Topic List (strictly %) */}
      {lessonsToList.map((lessonItem) => {
        const completedSet = new Set(
          storage.lessonProgress[lessonItem.id]?.practiceCompletedIds ?? []
        );

        return (
          <section
            key={lessonItem.id}
            className="grouped-list-card"
            aria-label={`Темы практики Lektion ${lessonItem.id}`}
          >
            {!selectedLesson && lessons.length > 1 && (
              <div className="practice-lesson-group-head">
                <span className="practice-lesson-group-kicker">Lektion {lessonItem.id}</span>
                <span className="practice-lesson-group-title" lang="de">
                  {lessonItem.titleDe}
                </span>
              </div>
            )}

            {lessonItem.practiceTopics.map((topic) => {
              const items = lessonItem.practiceExercises.filter(
                (ex) => ex.practiceTopicId === topic.id
              );
              const done = items.filter((ex) => completedSet.has(ex.id)).length;
              const pct = items.length > 0 ? Math.round((done / items.length) * 100) : 0;
              const isComplete = pct === 100;

              return (
                <button
                  key={`${lessonItem.id}-${topic.id}`}
                  type="button"
                  className="grouped-topic-row"
                  onClick={() => onStartTopicPractice(lessonItem.id, topic.id)}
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
        );
      })}

      {selectedLesson && selectedPct > 0 && (
        <div className="practice-reset-row">
          {confirmReset ? (
            <div className="reset-confirm-bar">
              <span>Сбросить практику Lektion {selectedLesson.id} на 0%?</span>
              <div className="confirm-bar-actions">
                <button
                  type="button"
                  className="btn-ghost-sm"
                  onClick={() => setConfirmReset(false)}
                >
                  Отмена
                </button>
                <button
                  type="button"
                  className="btn-danger-sm"
                  onClick={() => {
                    onResetPractice(selectedLesson.id);
                    setConfirmReset(false);
                  }}
                >
                  Сбросить
                </button>
              </div>
            </div>
          ) : (
            <button type="button" className="btn-ghost" onClick={() => setConfirmReset(true)}>
              <IconReset />
              <span>Сбросить практику Lektion {selectedLesson.id}</span>
            </button>
          )}
        </div>
      )}
    </div>
  );
}
