import type { TheorySection } from '../types/lesson';
import { isSpeechSupported, speakGerman } from '../utils/speech';
import { FormattedText } from './FormattedText';
import { IconArrowRight, IconSpeaker, SwissFlagBadge } from './Icons';

interface TheoryTabProps {
  sections: TheorySection[];
  onStartTrainer: () => void;
}

export function TheoryTab({ sections, onStartTrainer }: TheoryTabProps) {
  const canSpeak = isSpeechSupported();

  const scrollToSection = (id: string) => {
    const el = document.getElementById(`theory-${id}`);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  return (
    <div className="theory-canvas">
      <div className="chip-scroller" aria-label="Быстрый переход по разделам">
        {sections.map((sec) => (
          <button
            key={sec.id}
            type="button"
            className="jump-chip"
            onClick={() => scrollToSection(sec.id)}
          >
            {sec.badge}
          </button>
        ))}
      </div>

      {sections.map((sec, sIdx) => (
        <section
          key={sec.id}
          id={`theory-${sec.id}`}
          className={`theory-section ${sIdx === 0 ? 'first' : ''}`}
        >
          <span className="theory-badge">{sec.badge}</span>
          <h2 className="theory-title">{sec.title}</h2>

          {sec.blocks.map((block, bIdx) => {
            if (block.type === 'paragraph') {
              return (
                <p key={bIdx} className="theory-p">
                  <FormattedText text={block.text} />
                </p>
              );
            }

            if (block.type === 'callout') {
              return (
                <div key={bIdx} className={`callout ${block.variant}`}>
                  <div className="callout-title">
                    {block.variant === 'swiss' && <SwissFlagBadge size={16} />}
                    <span>{block.title}</span>
                  </div>
                  <div className="callout-text">
                    <FormattedText text={block.text} />
                  </div>
                </div>
              );
            }

            if (block.type === 'table') {
              return (
                <div key={bIdx} className="theory-table-block">
                  {block.caption && <div className="theory-table-caption">{block.caption}</div>}
                  <table className="theory-table">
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
                <div key={bIdx} className="theory-cards-block">
                  {block.caption && <div className="theory-table-caption">{block.caption}</div>}
                  <div className="theory-cards-list">
                    {block.items.map((item, iIdx) => (
                      <div key={iIdx} className="theory-mini-card">
                        <div className="theory-mini-card-head">
                          <span className="theory-mini-card-title">{item.title}</span>
                          {item.badge && <span className="theory-mini-badge">{item.badge}</span>}
                        </div>
                        {item.subtitle && (
                          <div className="theory-mini-card-sub">{item.subtitle}</div>
                        )}
                        <ul className="theory-mini-lines">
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
                <div key={bIdx} className="example-list">
                  {block.items.map((item, iIdx) => (
                    <div key={iIdx} className="example-item">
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
                <div key={bIdx} className="cheatsheet-block">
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
        </section>
      ))}

      <div className="theory-footer-cta">
        <button type="button" className="btn-primary" onClick={onStartTrainer}>
          <span>Перейти к тренажёру</span>
          <IconArrowRight />
        </button>
      </div>
    </div>
  );
}
