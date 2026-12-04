import { useEffect, useState } from 'react';
import type { LessonData, TheorySection } from '../types/lesson';
import { isSpeechSupported, speakGerman } from '../utils/speech';
import { FormattedText } from './FormattedText';
import { IconLightbulb, IconSpeaker, SwissFlagBadge } from './Icons';

interface GuideViewProps {
  lesson: LessonData;
  initialSectionId?: string;
}

export function TheoryBlocksRenderer({ section }: { section: TheorySection }) {
  const canSpeak = isSpeechSupported();

  return (
    <div className="guide-section-content">
      {section.blocks.map((block, bIdx) => {
        if (block.type === 'paragraph') {
          return (
            <p key={bIdx} className="guide-p">
              <FormattedText text={block.text} />
            </p>
          );
        }

        if (block.type === 'callout') {
          return (
            <div key={bIdx} className={`callout-card ${block.variant}`}>
              <div className="callout-card-head">
                {block.variant === 'swiss' ? (
                  <SwissFlagBadge size={16} />
                ) : (
                  <IconLightbulb />
                )}
                <span>{block.title}</span>
              </div>
              <div className="callout-card-body">
                <FormattedText text={block.text} />
              </div>
            </div>
          );
        }

        if (block.type === 'table') {
          return (
            <div key={bIdx} className="guide-table-card">
              {block.caption && <div className="guide-subcaption">{block.caption}</div>}
              <table className="guide-table">
                <thead>
                  <tr>
                    {block.headers.map((head, hIdx) => (
                      <th key={hIdx}>{head}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {block.rows.map((row, rIdx) => (
                    <tr key={rIdx}>
                      {row.map((cell, cIdx) => (
                        <td key={cIdx}>
                          <FormattedText text={cell} />
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          );
        }

        if (block.type === 'cards') {
          return (
            <div key={bIdx} className="guide-cards-wrap">
              {block.caption && <div className="guide-subcaption">{block.caption}</div>}
              <div className="guide-cards-stack">
                {block.items.map((item, iIdx) => (
                  <div key={iIdx} className="compare-card">
                    <div className="compare-card-head">
                      <span className="compare-card-title">{item.title}</span>
                      {item.badge && <span className="compare-badge">{item.badge}</span>}
                    </div>
                    {item.subtitle && (
                      <div className="compare-card-sub">{item.subtitle}</div>
                    )}
                    <ul className="fmt-list compare-lines">
                      {item.lines.map((line, lIdx) => (
                        <li key={lIdx}>
                          <FormattedText text={line} />
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            </div>
          );
        }

        if (block.type === 'examples') {
          return (
            <div key={bIdx} className="example-stack">
              {block.items.map((item, iIdx) => (
                <div key={iIdx} className="example-card">
                  <div className="example-main">
                    <div className="example-de">
                      <FormattedText text={item.de} />
                    </div>
                    <div className="example-ru">
                      <FormattedText text={item.ru} />
                    </div>
                    {item.note && <div className="example-note">{item.note}</div>}
                  </div>
                  {canSpeak && (
                    <button
                      type="button"
                      className="speak-icon-btn"
                      onClick={() => speakGerman(item.de)}
                      aria-label={`Озвучить: ${item.de}`}
                    >
                      <IconSpeaker size={19} />
                    </button>
                  )}
                </div>
              ))}
            </div>
          );
        }

        if (block.type === 'cheatsheet') {
          return (
            <div key={bIdx} className="cheatsheet-card">
              <p className="cheatsheet-title">{block.title}</p>
              {block.intro && <p className="cheatsheet-intro">{block.intro}</p>}
              <div className="cheatsheet-list">
                {block.items.map((item, iIdx) => (
                  <div key={iIdx} className="cheatsheet-row">
                    <div className="cheatsheet-texts">
                      <div className="cheatsheet-de">{item.de}</div>
                      <div className="cheatsheet-ru">{item.ru}</div>
                    </div>
                    {canSpeak && (
                      <button
                        type="button"
                        className="speak-icon-btn"
                        onClick={() => speakGerman(item.de)}
                        aria-label={`Озвучить: ${item.de}`}
                      >
                        <IconSpeaker size={19} />
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </div>
          );
        }

        return null;
      })}
    </div>
  );
}

export function GuideView({ lesson, initialSectionId }: GuideViewProps) {
  const [selectedId, setSelectedId] = useState<string>(
    () =>
      initialSectionId && lesson.theory.some((s) => s.id === initialSectionId)
        ? initialSectionId
        : lesson.theory[0]?.id ?? ''
  );

  useEffect(() => {
    if (initialSectionId && lesson.theory.some((s) => s.id === initialSectionId)) {
      setSelectedId(initialSectionId);
    }
  }, [initialSectionId, lesson.theory]);

  const activeSection =
    lesson.theory.find((s) => s.id === selectedId) ?? lesson.theory[0];

  return (
    <div className="page-stack">
      <section className="page-intro">
        <span className="page-eyebrow">
          <span>Справочник · Лекция {lesson.id}</span>
        </span>
        <h1 className="page-heading">{lesson.titleDe}</h1>
        <p className="page-sub">
          Выбери тему — откроется короткая карточка правил без длинных простыней.
        </p>
      </section>

      <div className="chip-scroller" role="tablist" aria-label="Темы шпаргалки">
        {lesson.theory.map((sec) => (
          <button
            key={sec.id}
            type="button"
            role="tab"
            aria-selected={sec.id === activeSection?.id}
            className={`filter-chip ${sec.id === activeSection?.id ? 'active' : ''}`}
            onClick={() => setSelectedId(sec.id)}
          >
            {sec.badge}
          </button>
        ))}
      </div>

      {activeSection && (
        <article className="card-block guide-article-card">
          <h2 className="guide-section-title">{activeSection.title}</h2>
          <TheoryBlocksRenderer section={activeSection} />
        </article>
      )}
    </div>
  );
}
