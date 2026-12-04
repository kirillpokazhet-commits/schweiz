import type { AppStorageState, LessonData, LessonsIndex } from '../types/lesson';
import { computeDeckStats } from '../utils/srs';
import type { GlobalFlashcard } from '../utils/lessonLoader';
import { IconChevronRight } from './Icons';

interface HomeViewProps {
  index: LessonsIndex;
  availableLessons: Record<number, LessonData>;
  globalCards: GlobalFlashcard[];
  storage: AppStorageState;
  onOpenLesson: (lessonId: number) => void;
  onOpenGlobalAnki: () => void;
}

export function HomeView({
  index,
  availableLessons,
  globalCards,
  storage,
  onOpenLesson,
  onOpenGlobalAnki,
}: HomeViewProps) {
  const deckStats = computeDeckStats(globalCards, storage.srsCards);

  return (
    <main className="main-scroll">
      <section className="home-hero">
        <div className="brand-row">
          <span className="brand-badge">
            <span className="swiss-cross" />
            Schweiz · A1.2
          </span>
        </div>
        <h1 className="home-title">{index.courseTitle}</h1>
        <p className="home-subtitle">
          Теория на русском, практика без клавиатуры в процентах и карточки Anki.
        </p>
      </section>

      <section className="anki-card" aria-label="Интервальное повторение слов">
        <div className="anki-card-head">
          <div>
            <h2 className="anki-card-title">Повторение слов · Anki</h2>
            <p className="anki-card-desc">
              Общая колода из всех открытых лекций по алгоритму интервального повторения.
            </p>
          </div>
        </div>

        <div className="anki-stats-grid">
          <div className="anki-stat">
            <span className="anki-stat-num">{deckStats.dueReviewCount}</span>
            <span className="anki-stat-label">На повторение</span>
          </div>
          <div className="anki-stat">
            <span className="anki-stat-num">{deckStats.newCount}</span>
            <span className="anki-stat-label">Новых слов</span>
          </div>
          <div className="anki-stat">
            <span className="anki-stat-num">
              {deckStats.learnedCount}/{deckStats.total}
            </span>
            <span className="anki-stat-label">В изучении</span>
          </div>
        </div>

        <button
          type="button"
          className="btn-primary"
          onClick={onOpenGlobalAnki}
          disabled={deckStats.total === 0}
        >
          {deckStats.dueTotal > 0
            ? `Повторять слова (${deckStats.dueTotal})`
            : 'Все слова повторены · Открыть колоду'}
        </button>
      </section>

      <div className="section-heading-row">
        <h2 className="section-heading">Лекции 1–14</h2>
      </div>

      <div className="lesson-list">
        {index.lessons.map((meta) => {
          const isAvailable = meta.status === 'available';
          const lesson = availableLessons[meta.id];
          const totalEx = lesson?.exercises.length ?? 0;
          const completedCount = (storage.lessonProgress[meta.id]?.completedExerciseIds ?? []).filter((id) =>
            lesson ? lesson.exercises.some((ex) => ex.id === id) : true
          ).length;
          const pct = totalEx > 0 ? Math.round((completedCount / totalEx) * 100) : 0;

          const cardStats = lesson ? computeDeckStats(lesson.cards, storage.srsCards) : null;

          if (!isAvailable) {
            return (
              <div key={meta.id} className="lesson-card soon" aria-disabled="true">
                <div className="lesson-num">{meta.id}</div>
                <div className="lesson-body">
                  <div className="lesson-meta-top">
                    <span className="level-tag">{meta.level}</span>
                  </div>
                  <p className="lesson-title-de">{meta.titleDe}</p>
                  <p className="lesson-title-ru">{meta.titleRu}</p>
                </div>
                <span className="soon-badge">Скоро</span>
              </div>
            );
          }

          return (
            <button
              key={meta.id}
              type="button"
              className="lesson-card available"
              onClick={() => onOpenLesson(meta.id)}
            >
              <div className="lesson-num">{meta.id}</div>
              <div className="lesson-body">
                <div className="lesson-meta-top">
                  <span className="level-tag">{meta.level}</span>
                </div>
                <p className="lesson-title-de">{meta.titleDe}</p>
                <p className="lesson-title-ru">{meta.titleRu}</p>
                {lesson && (
                  <div className="lesson-progress-row">
                    <div className="progress-track">
                      <div
                        className={`progress-fill ${pct === 100 ? 'ok' : ''}`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                    <div className="lesson-progress-caption">
                      <span>Практика: {pct}%</span>
                      {cardStats && (
                        <span>
                          Слова: {cardStats.learnedCount}/{cardStats.total}
                        </span>
                      )}
                    </div>
                  </div>
                )}
              </div>
              <span className="chevron-icon">
                <IconChevronRight />
              </span>
            </button>
          );
        })}
      </div>
    </main>
  );
}
