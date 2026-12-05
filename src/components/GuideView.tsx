import type { TheorySection } from '../types/lesson';
import { isSpeechSupported, speakGerman } from '../utils/speech';
import { FormattedText } from './FormattedText';
import { IconLightbulb, IconSpeaker, SwissFlagBadge } from './Icons';

/**
 * Renders a reference section inside the contextual "?" cheat-sheet bottom sheet
 * during guided steps and practice sessions.
 */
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
                      {item.badge && <span className="compare-badge">{item.badge}</span>}
                      <span className="compare-card-title">{item.title}</span>
                      {item.subtitle && (
                        <div className="compare-card-sub">{item.subtitle}</div>
                      )}
                    </div>
                    <div className="compare-items">
                      {item.lines.map((line, lIdx) => {
                        const [mainLine, ...subLines] = line.split('\n');
                        return (
                          <div key={lIdx} className="compare-item">
                            <div className="compare-item-main">
                              <FormattedText text={mainLine} />
                            </div>
                            {subLines.map((sub, sIdx) => (
                              <div key={sIdx} className="compare-item-note">
                                <FormattedText text={sub} />
                              </div>
                            ))}
                          </div>
                        );
                      })}
                    </div>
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
                    <div className="example-de" lang="de">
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
                      <div className="cheatsheet-de" lang="de">{item.de}</div>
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
