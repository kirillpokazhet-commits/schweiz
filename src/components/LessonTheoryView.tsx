import { useState } from 'react';
import type { LessonData } from '../types/lesson';
import { getStepInsights } from '../utils/lessonMetrics';
import { ArticleCheatsheet, InsightArticle } from './ArticleBlocks';
import { IconArrowLeft } from './Icons';

interface LessonTheoryViewProps {
  lesson: LessonData;
  onBack: () => void;
}

/**
 * Full-lesson theory reader (`#/lesson/N/theory`) rendered directly from the single
 * source of truth (`lesson.steps` -> `lesson.insights` + `lesson.cheatsheet`).
 */
export function LessonTheoryView({ lesson, onBack }: LessonTheoryViewProps) {
  const [activeTab, setActiveTab] = useState<string>('ALL');

  const visibleSteps =
    activeTab === 'ALL'
      ? lesson.steps
      : activeTab === 'CHEAT'
        ? []
        : lesson.steps.filter((s) => s.id === activeTab);

  const showCheatsheet = activeTab === 'ALL' || activeTab === 'CHEAT';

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
          <span className="lesson-topbar-kicker">Lektion {lesson.id} · Конспект</span>
        </div>

        <span className="theory-reader-spacer" aria-hidden="true" />
      </header>

      <div className="theory-reader-nav">
        <div className="chip-scroller" aria-label="Разделы конспекта">
          <button
            type="button"
            className={`filter-chip filter-chip-sm ${activeTab === 'ALL' ? 'active' : ''}`}
            onClick={() => setActiveTab('ALL')}
          >
            Все темы
          </button>
          {lesson.steps.map((step) => (
            <button
              key={step.id}
              type="button"
              className={`filter-chip filter-chip-sm ${activeTab === step.id ? 'active' : ''}`}
              onClick={() => setActiveTab(step.id)}
            >
              {step.badge}
            </button>
          ))}
          <button
            type="button"
            className={`filter-chip filter-chip-sm ${activeTab === 'CHEAT' ? 'active' : ''}`}
            onClick={() => setActiveTab('CHEAT')}
          >
            10 фраз
          </button>
        </div>
      </div>

      <main className="focus-main theory-reader-main">
        <article className="theory-reader-article">
          <header className="theory-reader-hero">
            <h1 className="insight-title" lang="de">
              {lesson.titleDe}
            </h1>
            <p className="theory-reader-sub">{lesson.titleRu}</p>
            {lesson.goalsRu && lesson.goalsRu.length > 0 && activeTab === 'ALL' && (
              <ul className="theory-goals-list" aria-label="Цели лекции">
                {lesson.goalsRu.map((goal, idx) => (
                  <li key={idx}>{goal}</li>
                ))}
              </ul>
            )}
          </header>

          {visibleSteps.map((step) => {
            const insights = getStepInsights(lesson, step);
            if (insights.length === 0) return null;
            return (
              <section key={step.id} className="theory-chapter">
                <div className="theory-chapter-head">
                  <span className="theory-chapter-badge">{step.badge}</span>
                  <h2 className="theory-chapter-title">{step.title}</h2>
                </div>
                <div className="theory-chapter-insights">
                  {insights.map((ins) => (
                    <InsightArticle
                      key={ins.id}
                      insight={ins}
                      headingLevel="h3"
                      showExamples={true}
                    />
                  ))}
                </div>
              </section>
            );
          })}

          {showCheatsheet && (
            <section className="theory-chapter">
              <div className="theory-chapter-head">
                <span className="theory-chapter-badge">Шпаргалка</span>
                <h2 className="theory-chapter-title">Главные конструкции Lektion {lesson.id}</h2>
              </div>
              <ArticleCheatsheet cheatsheet={lesson.cheatsheet} />
            </section>
          )}
        </article>
      </main>
    </div>
  );
}
