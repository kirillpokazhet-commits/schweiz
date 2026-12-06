import { useEffect, useMemo, useState } from 'react';
import type { AppStorageState, LessonData } from '../types/lesson';
import { useUi } from '../utils/i18n';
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
  activeLesson: LessonData;
  selectedLesson?: LessonData;
  storage: AppStorageState;
  onSelectLesson: (lessonId?: number) => void;
  onStartAllPractice: (lessonId?: number, level?: 'A1.1' | 'A1.2') => void;
  onStartTopicPractice: (lessonId: number, topicId: string) => void;
  onStartMistakes: (lessonId?: number, level?: 'A1.1' | 'A1.2') => void;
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
  activeLesson,
  selectedLesson,
  storage,
  onSelectLesson,
  onStartAllPractice,
  onStartTopicPractice,
  onStartMistakes,
  onResetPractice,
}: PracticeHubViewProps) {
  const { t } = useUi();
  const [confirmReset, setConfirmReset] = useState(false);
  const [selectedLevel, setSelectedLevel] = useState<'A1.1' | 'A1.2'>(
    selectedLesson?.level ?? activeLesson.level
  );

  useEffect(() => {
    if (selectedLesson) {
      setSelectedLevel(selectedLesson.level);
    } else {
      setSelectedLevel(activeLesson.level);
    }
  }, [selectedLesson, activeLesson.level]);

  const hasBothLevels = useMemo(() => {
    const levels = new Set(lessons.map((l) => l.level));
    return levels.has('A1.1') && levels.has('A1.2');
  }, [lessons]);

  const levelLessons = useMemo(
    () => (hasBothLevels ? lessons.filter((l) => l.level === selectedLevel) : lessons),
    [lessons, selectedLevel, hasBothLevels]
  );

  const levelPct = useMemo(
    () => getAllLessonsPracticePct(levelLessons, storage),
    [levelLessons, storage]
  );

  const selectedPct = useMemo(
    () => (selectedLesson ? getLessonPracticePct(selectedLesson, storage) : levelPct),
    [selectedLesson, storage, levelPct]
  );

  const hasMistakes = useMemo(() => {
    const scope = selectedLesson ? [selectedLesson] : levelLessons;
    return scope.some((l) => {
      const validIds = new Set(l.practiceExercises.map((e) => e.id));
      const mistaken = storage.lessonProgress[l.id]?.practiceMistakenIds ?? [];
      return mistaken.some((id) => validIds.has(id));
    });
  }, [selectedLesson, levelLessons, storage.lessonProgress]);

  // Put the active lesson first when viewing all lessons in the current level
  const lessonsToList = useMemo(() => {
    if (selectedLesson) return [selectedLesson];
    const activeInLevel = levelLessons.find((l) => l.id === activeLesson.id);
    if (!activeInLevel) return levelLessons;
    return [activeInLevel, ...levelLessons.filter((l) => l.id !== activeLesson.id)];
  }, [selectedLesson, levelLessons, activeLesson.id]);

  return (
    <div className="page-stack">
      {/* Level Switcher: A1.1 | A1.2 */}
      {hasBothLevels && (
        <div className="segmented-control" role="tablist" aria-label={t.levelSwitchAria}>
          <button
            type="button"
            role="tab"
            aria-selected={selectedLevel === 'A1.1'}
            className={`seg-btn ${selectedLevel === 'A1.1' ? 'active' : ''}`}
            onClick={() => {
              setConfirmReset(false);
              setSelectedLevel('A1.1');
              onSelectLesson(undefined);
            }}
          >
            A1.1 · 1–7
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={selectedLevel === 'A1.2'}
            className={`seg-btn ${selectedLevel === 'A1.2' ? 'active' : ''}`}
            onClick={() => {
              setConfirmReset(false);
              setSelectedLevel('A1.2');
              onSelectLesson(undefined);
            }}
          >
            A1.2 · 8–14
          </button>
        </div>
      )}

      {/* Compact Lesson Scope Chips for the Selected Level */}
      {levelLessons.length > 1 && (
        <div className="chip-scroller" aria-label={t.practiceScopeAria}>
          <button
            type="button"
            className={`filter-chip ${!selectedLesson ? 'active' : ''}`}
            onClick={() => {
              setConfirmReset(false);
              onSelectLesson(undefined);
            }}
          >
            {hasBothLevels ? t.levelAllPctChip(selectedLevel, levelPct) : t.allPctChip(levelPct)}
          </button>
          {levelLessons.map((l) => {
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
        <section className="card-block card-photo-shell" aria-label={t.practiceLessonAria}>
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
                    {t.lessonN(selectedLesson.id)} · {selectedLesson.level}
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
                  {t.lessonN(selectedLesson.id)} · {selectedLesson.level}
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
                  ? t.startPractice
                  : selectedPct < 100
                    ? t.continuePracticePct(selectedPct)
                    : t.restartPractice}
              </span>
            </button>

            <p className="quiet-footnote">{t.practiceLessonFootnote}</p>
          </div>
        </section>
      ) : (
        <section className="card-block" aria-label={t.globalPracticeAria}>
          <div className="practice-head-row">
            <div className="practice-head-texts">
              <span className="quiet-kicker">
                {t.globalPracticeKicker}
                {levelLessons.length > 1
                  ? ` · ${t.lessonsRange(levelLessons[0].id, levelLessons[levelLessons.length - 1].id)}`
                  : levelLessons.length === 1
                    ? ` · ${t.lessonN(levelLessons[0].id)}`
                    : ''}
              </span>
              <h1 className="hub-card-title">
                {hasBothLevels ? t.practiceLevelTitle(selectedLevel) : t.globalPracticeTitle}
              </h1>
              <p className="hub-card-sub">
                {hasBothLevels ? t.practiceLevelSub(selectedLevel) : t.globalPracticeSub}
              </p>
            </div>
            <ProgressRing percent={levelPct} size={54} strokeWidth={4.5} />
          </div>

          <div className="hub-card-body hub-card-body-flush">
            <button
              type="button"
              className="btn-primary"
              onClick={() => onStartAllPractice(undefined, hasBothLevels ? selectedLevel : undefined)}
            >
              <IconPlay size={15} />
              <span>
                {levelPct === 0
                  ? t.startPractice
                  : levelPct < 100
                    ? t.continuePracticePct(levelPct)
                    : t.restartPractice}
              </span>
            </button>

            <p className="quiet-footnote">{t.globalPracticeFootnote}</p>
          </div>
        </section>
      )}

      {hasMistakes && (
        <button
          type="button"
          className="mistake-banner-btn"
          onClick={() =>
            onStartMistakes(selectedLesson?.id, !selectedLesson && hasBothLevels ? selectedLevel : undefined)
          }
        >
          <span className="task-check err">
            <IconWarning />
          </span>
          <span className="task-body">
            <span className="task-title">{t.mistakesTitle}</span>
            <span className="task-sub">{t.mistakesSub}</span>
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
            aria-label={t.practiceTopicsAria(lessonItem.id)}
          >
            {!selectedLesson && lessons.length > 1 && (
              <div className="practice-lesson-group-head">
                <span className="practice-lesson-group-kicker">{t.lessonN(lessonItem.id)}</span>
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

      {selectedLesson && (selectedPct > 0 || hasMistakes) && (
        <div className="practice-reset-row">
          {confirmReset ? (
            <div className="reset-confirm-bar">
              <span>{t.resetPracticeConfirm(selectedLesson.id)}</span>
              <div className="confirm-bar-actions">
                <button
                  type="button"
                  className="btn-ghost-sm"
                  onClick={() => setConfirmReset(false)}
                >
                  {t.cancel}
                </button>
                <button
                  type="button"
                  className="btn-danger-sm"
                  onClick={() => {
                    onResetPractice(selectedLesson.id);
                    setConfirmReset(false);
                  }}
                >
                  {t.reset}
                </button>
              </div>
            </div>
          ) : (
            <button type="button" className="btn-ghost" onClick={() => setConfirmReset(true)}>
              <IconReset />
              <span>{t.resetPracticeBtn(selectedLesson.id)}</span>
            </button>
          )}
        </div>
      )}
    </div>
  );
}
