import type { AppStorageState, LessonData, LessonsIndex } from '../types/lesson';
import { BannerArtwork, ProgressRing } from './BannerArtwork';
import {
  IconArrowRight,
  IconCheck,
  IconGuide,
  IconLock,
  SwissFlagBadge,
} from './Icons';

interface CourseViewProps {
  index: LessonsIndex;
  availableLessons: Record<number, LessonData>;
  storage: AppStorageState;
  onSelectLesson: (lessonId: number) => void;
  onOpenGuide: (lessonId: number) => void;
}

export function CourseView({
  index,
  availableLessons,
  storage,
  onSelectLesson,
  onOpenGuide,
}: CourseViewProps) {
  const openCount = index.lessons.filter((l) => l.status === 'available').length;

  return (
    <div className="page-stack">
      <section className="page-intro">
        <span className="page-eyebrow">
          <SwissFlagBadge size={14} />
          <span>Schritte PLUS NEU A1.2 · Schweiz</span>
        </span>
        <h1 className="page-heading">Программа курса</h1>
        <p className="page-sub">
          7 лекций уровня A1.2 (8–14). Открыто сейчас: {openCount} из {index.lessons.length}.
        </p>
      </section>

      <div className="course-list">
        {index.lessons.map((meta) => {
          const isAvailable = meta.status === 'available';
          const lesson = availableLessons[meta.id];
          const prog = storage.lessonProgress[meta.id];
          const totalEx = lesson?.exercises.length ?? 0;
          const doneEx = lesson
            ? lesson.exercises.filter((e) => prog?.completedExerciseIds.includes(e.id)).length
            : 0;
          const pct = totalEx > 0 ? Math.round((doneEx / totalEx) * 100) : 0;
          const isSelected = storage.activeLessonId === meta.id;

          if (!isAvailable) {
            return (
              <div key={meta.id} className="course-soon-card">
                <div className={`course-num-chip accent-${meta.accent ?? 'slate'}`}>
                  {meta.id}
                </div>
                <div className="course-soon-body">
                  <div className="course-soon-title">{meta.titleDe}</div>
                  <div className="course-soon-sub">{meta.titleRu}</div>
                </div>
                <span className="soon-badge">
                  <IconLock />
                  <span>Скоро</span>
                </span>
              </div>
            );
          }

          return (
            <article key={meta.id} className="course-card">
              <div className={`course-card-banner accent-${meta.accent ?? 'slate'}`}>
                <BannerArtwork />
                <div className="course-card-banner-inner">
                  <div>
                    <span className="hero-pill">
                      Lektion {meta.id} · {isSelected ? 'Текущая' : meta.level}
                    </span>
                    <h2 className="course-card-title">{meta.titleDe}</h2>
                    <p className="course-card-ru">{meta.titleRu}</p>
                  </div>
                  <ProgressRing percent={pct} size={56} strokeWidth={5} darkBg />
                </div>
              </div>

              <div className="course-card-body">
                {meta.goalsRu && meta.goalsRu.length > 0 && (
                  <>
                    <div className="course-goals-label">Чему ты научишься:</div>
                    <ul className="course-goals-list">
                      {meta.goalsRu.map((g, i) => (
                        <li key={i}>
                          <IconCheck size={14} />
                          <span>{g}</span>
                        </li>
                      ))}
                    </ul>
                  </>
                )}

                <div className="course-card-actions">
                  <button
                    type="button"
                    className="btn-primary"
                    onClick={() => onSelectLesson(meta.id)}
                  >
                    <span>Открыть путь</span>
                    <IconArrowRight />
                  </button>
                  <button
                    type="button"
                    className="btn-secondary"
                    onClick={() => onOpenGuide(meta.id)}
                  >
                    <IconGuide />
                    <span>Шпаргалка</span>
                  </button>
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}
