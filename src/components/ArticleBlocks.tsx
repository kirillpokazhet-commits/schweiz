import type { StepInsight, TheoryBlock } from '../types/lesson';
import { isSpeechSupported, speakGerman } from '../utils/speech';
import { FormattedSubline, FormattedText, isLikelyGerman, parseInline } from './FormattedText';
import { IconLightbulb, IconSpeaker, SwissFlagBadge } from './Icons';

type TableData = NonNullable<StepInsight['table']>;
type CompareCardItem = NonNullable<StepInsight['cards']>[number];
type ExampleItem = NonNullable<StepInsight['examples']>[number];

export function ArticleTable({ table }: { table: TableData }) {
  return (
    <div className="article-table-wrap">
      {table.caption && <h2 className="article-subcaption">{table.caption}</h2>}
      <table className="guide-table">
        <thead>
          <tr>
            {table.headers.map((head, hIdx) => (
              <th key={hIdx}>{head}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {table.rows.map((row, rIdx) => (
            <tr key={rIdx}>
              {row.map((cell, cIdx) => {
                const lines = cell.split('\n');
                if (lines.length === 1) {
                  return (
                    <td key={cIdx} lang={isLikelyGerman(cell) ? 'de' : undefined}>
                      {parseInline(cell, `tc-${rIdx}-${cIdx}`)}
                    </td>
                  );
                }
                const [main, ...rest] = lines;
                return (
                  <td key={cIdx}>
                    <div
                      className="table-cell-main"
                      lang={isLikelyGerman(main) ? 'de' : undefined}
                    >
                      {parseInline(main, `tcm-${rIdx}-${cIdx}`)}
                    </div>
                    {rest.map((sub, sIdx) => (
                      <div key={sIdx} className="table-cell-sub">
                        <FormattedSubline text={sub} keyPrefix={`tcs-${rIdx}-${cIdx}-${sIdx}`} />
                      </div>
                    ))}
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function ArticleCompareCards({
  caption,
  items,
}: {
  caption?: string;
  items: CompareCardItem[];
}) {
  return (
    <div className="guide-cards-wrap">
      {caption && <h2 className="article-subcaption">{caption}</h2>}
      <div className="guide-cards-stack">
        {items.map((item, cIdx) => (
          <section key={cIdx} className="compare-card">
            <div className="compare-card-head">
              <div className="compare-card-title-row">
                <h3 className="compare-card-title">{item.title}</h3>
                {item.badge && <span className="compare-badge">{item.badge}</span>}
              </div>
              {item.subtitle && <div className="compare-card-sub">{item.subtitle}</div>}
            </div>
            <div className="compare-items">
              {item.lines.map((line, lIdx) => {
                const [mainLine, ...subLines] = line.split('\n');
                return (
                  <div key={lIdx} className="compare-item">
                    <div
                      className="compare-item-main"
                      lang={isLikelyGerman(mainLine) ? 'de' : undefined}
                    >
                      {parseInline(mainLine, `cm-${cIdx}-${lIdx}`)}
                    </div>
                    {subLines.map((sub, sIdx) => (
                      <div key={sIdx} className="compare-item-note">
                        <FormattedSubline text={sub} keyPrefix={`cn-${cIdx}-${lIdx}-${sIdx}`} />
                      </div>
                    ))}
                  </div>
                );
              })}
            </div>
          </section>
        ))}
      </div>
    </div>
  );
}

export function ArticleCallout({
  variant,
  title,
  text,
}: {
  variant: 'rule' | 'tip' | 'swiss';
  title: string;
  text: string;
}) {
  return (
    <aside className={`callout-card ${variant}`}>
      <div className="callout-card-head">
        {variant === 'swiss' ? <SwissFlagBadge size={15} /> : <IconLightbulb />}
        <span>{title}</span>
      </div>
      <div className="callout-card-body">
        <FormattedText text={text} />
      </div>
    </aside>
  );
}

export function ArticleExamples({
  items,
  heading,
}: {
  items: ExampleItem[];
  heading?: string;
}) {
  const canSpeak = isSpeechSupported();

  return (
    <div className="article-examples-section">
      {heading && (
        <div className="insight-section-divider">
          <span>{heading}</span>
        </div>
      )}
      <div className="example-stack">
        {items.map((item, iIdx) => (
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
                <IconSpeaker size={18} />
              </button>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

export function ArticleCheatsheet({
  block,
}: {
  block: Extract<TheoryBlock, { type: 'cheatsheet' }>;
}) {
  const canSpeak = isSpeechSupported();

  return (
    <div className="cheatsheet-card">
      <h2 className="cheatsheet-title">{block.title}</h2>
      {block.intro && <p className="cheatsheet-intro">{block.intro}</p>}
      <div className="cheatsheet-list">
        {block.items.map((item, iIdx) => (
          <div key={iIdx} className="cheatsheet-row">
            <div className="cheatsheet-texts">
              <div className="cheatsheet-de" lang="de">
                {item.de}
              </div>
              <div className="cheatsheet-ru">{item.ru}</div>
            </div>
            {canSpeak && (
              <button
                type="button"
                className="speak-icon-btn"
                onClick={() => speakGerman(item.de)}
                aria-label={`Озвучить: ${item.de}`}
              >
                <IconSpeaker size={18} />
              </button>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
