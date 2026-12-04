import type { TheorySection } from '../types/lesson';
import { FormattedText } from './FormattedText';
import { IconArrowRight } from './Icons';

interface TheoryTabProps {
  sections: TheorySection[];
  onStartTrainer: () => void;
}

export function TheoryTab({ sections, onStartTrainer }: TheoryTabProps) {
  const scrollToSection = (id: string) => {
    const el = document.getElementById(`theory-${id}`);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  return (
    <div>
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

      {sections.map((sec) => (
        <section key={sec.id} id={`theory-${sec.id}`} className="theory-section">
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
                  <div className="callout-title">{block.title}</div>
                  <div className="callout-text">
                    <FormattedText text={block.text} />
                  </div>
                </div>
              );
            }

            if (block.type === 'table') {
              return (
                <div key={bIdx} className="table-wrap">
                  <table className="theory-table">
                    {block.caption && <caption>{block.caption}</caption>}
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

            if (block.type === 'examples') {
              return (
                <div key={bIdx} className="example-list">
                  {block.items.map((item, iIdx) => (
                    <div key={iIdx} className="example-item">
                      <div className="example-de">{item.de}</div>
                      <div className="example-ru">{item.ru}</div>
                    </div>
                  ))}
                </div>
              );
            }

            return null;
          })}
        </section>
      ))}

      <button type="button" className="btn-primary" onClick={onStartTrainer}>
        <span>Перейти к тренажеру</span>
        <IconArrowRight />
      </button>
    </div>
  );
}
