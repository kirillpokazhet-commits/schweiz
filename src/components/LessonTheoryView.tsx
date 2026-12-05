import { useState } from 'react';
import type { LessonData } from '../types/lesson';
import { TheoryBlocksRenderer } from './GuideView';
import { IconArrowLeft } from './Icons';

interface LessonTheoryViewProps {
  lesson: LessonData;
  onBack: () => void;
}

/**
 * Calm, book-like reader view for all theory sections of a lesson (`#/lesson/N/theory`).
 * Allows reading grammar rules, tables, and Swiss notes continuously without entering exercises.
 */
export function LessonTheoryView({ lesson, onBack }: LessonTheoryViewProps) {
  const [activeSectionId, setActiveSectionId] = useState<string>('ALL');

  const visibleSections =
    activeSectionId === 'ALL'
      ? lesson.theory
      : lesson.theory.filter((s) => s.id === activeSectionId);

  return (
    <div className="focus-shell theory-reader-shell">
      <header className="lesson-topbar">
        <button
          type="button"
          className="icon-circle-btn"
          onClick={onBack}
          aria-label="Назад к лекции"
        >
          <IconArrowLeft />
        </button>

        <div className="lesson-topbar-title lesson-topbar-centered">
          <span className="lesson-topbar-kicker">
            Lektion {lesson.id} · Конспект
          </span>
        </div>

        <span className="theory-reader-spacer" aria-hidden="true" />
      </header>

      <div className="theory-reader-nav">
        <div className="chip-scroller" aria-label="Разделы конспекта">
          <button
            type="button"
            className={`filter-chip filter-chip-sm ${activeSectionId === 'ALL' ? 'active' : ''}`}
            onClick={() => setActiveSectionId('ALL')}
          >
            Все темы
          </button>
          {lesson.theory.map((sec) => (
            <button
              key={sec.id}
              type="button"
              className={`filter-chip filter-chip-sm ${activeSectionId === sec.id ? 'active' : ''}`}
              onClick={() => setActiveSectionId(sec.id)}
            >
              {sec.badge}
            </button>
          ))}
        </div>
      </div>

      <main className="focus-main theory-reader-main">
        <article className="theory-reader-article">
          <header className="theory-reader-hero">
            <h1 className="insight-title" lang="de">
              {lesson.titleDe}
            </h1>
            <p className="theory-reader-sub">{lesson.titleRu}</p>
            {lesson.goalsRu && lesson.goalsRu.length > 0 && activeSectionId === 'ALL' && (
              <ul className="theory-goals-list" aria-label="Темы лекции">
                {lesson.goalsRu.map((goal, idx) => (
                  <li key={idx}>{goal}</li>
                ))}
              </ul>
            )}
          </header>

          {visibleSections.map((section) => (
            <section key={section.id} className="theory-chapter">
              <div className="theory-chapter-head">
                <span className="theory-chapter-badge">{section.badge}</span>
                <h2 className="theory-chapter-title">{section.title}</h2>
              </div>
              <TheoryBlocksRenderer section={section} />
            </section>
          ))}
        </article>
      </main>
    </div>
  );
}
