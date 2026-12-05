import type { AppStorageState, LessonData, LessonsIndex } from '../types/lesson';
import { BannerArtwork, ProgressRing } from './BannerArtwork';
import {
  IconArrowRight,
  IconCheck,
  IconLock,
  IconPractice,
  SwissFlagBadge,
} from './Icons';

interface CourseViewProps {
  index: LessonsIndex;
  availableLessons: Record<number, LessonData>;
  storage: AppStorageState;
  onSelectLesson: (lessonId: number) => void;
  onOpenPractice: (lessonId: number) => void;
}

export function CourseView({
  index,
  availableLessons,
  storage,
  onSelectLesson,
  onOpenPractice,
}: CourseViewProps) {
  return (
    <div className="page-stack">
      <section className="page-intro">
        <span className="page-eyebrow">
          <SwissFlagBadge size={14} />
          <span>Schritte PLUS NEU A1.2 · Schweiz</span>
        </span>
        <h1 className="page-heading">Программа курса</h1>
        <p className="page-sub">Лекции 8–14 · уровень A1.2</p>
      </section>

      <div className="course-list">
        {index.lessons.map((meta) => {
          const isAvailable = meta.status === 'available';
          const lesson = availableLessons[meta.id];
          const prog = storage.lessonProgress[meta.id];

          const totalItems =
            (lesson?.exercises.length ?? 0) + (lesson?.practiceExercises.length ?? 0);
          const doneStepEx = lesson
            ? lesson.exercises.filter((e) => prog?.completedExerciseIds.includes(e.id)).length
            : 0;
          const donePracticeEx = lesson
            ? lesson.practiceExercises.filter((e) => prog?.practiceCompletedIds.includes(e.id))
                .length
            : 0;
          const pct =
            totalItems > 0 ? Math.round(((doneStepEx + donePracticeEx) / totalItems) * 100) : 0;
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
                    className="btn-primary btn-nowrap"
                    onClick={() => onSelectLesson(meta.id)}
                  >
                    <span>Учиться</span>
                    <IconArrowRight />
                  </button>
                  <button
                    type="button"
                    className="btn-secondary btn-nowrap"
                    onClick={() => onOpenPractice(meta.id)}
                  >
                    <IconPractice />
                    <span>Практика</span>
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
