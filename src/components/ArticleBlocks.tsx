import type {
  InsightCompareCard,
  InsightExample,
  InsightTable,
  LessonCheatsheet,
  StepInsight,
} from '../types/lesson';
import { isSpeechSupported, speakGerman } from '../utils/speech';
import { FormattedSubline, FormattedText, isLikelyGerman, parseInline } from './FormattedText';
import { IconLightbulb, IconSpeaker, IconSwiss } from './Icons';

export function ArticleTable({ table }: { table: InsightTable }) {
  const isTwoCol = table.headers.length === 2;

  return (
    <div className="article-table-wrap">
      {table.caption && <h3 className="article-subcaption">{table.caption}</h3>}
      <div className={`table-scroll-wrap ${isTwoCol ? 'table-wrap-2col' : 'table-wrap-multi'}`}>
        <table className={`guide-table ${isTwoCol ? 'guide-table-2col' : 'guide-table-multi'}`}>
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
    </div>
  );
}

export function ArticleCompareCards({
  caption,
  items,
}: {
  caption?: string;
  items: InsightCompareCard[];
}) {
  return (
    <div className="guide-cards-wrap">
      {caption && <h3 className="article-subcaption">{caption}</h3>}
      <div className="guide-cards-stack">
        {items.map((item, cIdx) => (
          <section key={cIdx} className="compare-card">
            <div className="compare-card-head">
              <div className="compare-card-title-row">
                <h4 className="compare-card-title">{item.title}</h4>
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
        <span className={`callout-icon-badge ${variant}`} aria-hidden="true">
          {variant === 'swiss' ? <IconSwiss size={16} /> : <IconLightbulb size={16} />}
        </span>
        <span className="callout-card-title">{title}</span>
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
  items: InsightExample[];
  heading?: string;
}) {
  const canSpeak = isSpeechSupported();

  return (
    <div className="article-examples-section">
      {heading && <h3 className="article-subcaption">{heading}</h3>}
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

export function ArticleCheatsheet({ cheatsheet }: { cheatsheet: LessonCheatsheet }) {
  const canSpeak = isSpeechSupported();

  return (
    <div className="cheatsheet-card">
      <h3 className="cheatsheet-title">{cheatsheet.title}</h3>
      {cheatsheet.intro && <p className="cheatsheet-intro">{cheatsheet.intro}</p>}
      <div className="cheatsheet-list">
        {cheatsheet.items.map((item, iIdx) => (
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

/**
 * Unified single-source-of-truth renderer for a StepInsight (used inside guided steps,
 * full lesson conspectus, and contextual "?" cheat-sheet).
 */
export function InsightArticle({
  insight,
  headingLevel = 'h1',
  showExamples = true,
}: {
  insight: StepInsight;
  headingLevel?: 'h1' | 'h3';
  showExamples?: boolean;
}) {
  const HeadingTag = headingLevel;

  return (
    <article className={`insight-screen variant-${insight.variant}`}>
      <header className="insight-header">
        <div className="insight-badge-row">
          <span className={`insight-badge variant-${insight.variant}`}>
            {insight.variant === 'swiss' ? <IconSwiss size={15} /> : <IconLightbulb size={15} />}
            <span>{insight.badge}</span>
          </span>
        </div>
        <HeadingTag className={headingLevel === 'h1' ? 'insight-title' : 'insight-subtitle'}>
          {insight.title}
        </HeadingTag>
      </header>

      <div className="insight-body">
        <FormattedText text={insight.body} />
      </div>

      {insight.table && <ArticleTable table={insight.table} />}

      {insight.cards && insight.cards.length > 0 && (
        <ArticleCompareCards items={insight.cards} />
      )}

      {insight.tip && (
        <ArticleCallout
          variant={insight.variant === 'swiss' ? 'tip' : insight.variant}
          title={insight.tip.title}
          text={insight.tip.text}
        />
      )}

      {insight.swissNote && (
        <ArticleCallout
          variant="swiss"
          title={insight.swissNote.title}
          text={insight.swissNote.text}
        />
      )}

      {showExamples && insight.examples && insight.examples.length > 0 && (
        <ArticleExamples items={insight.examples} heading="Примеры с озвучкой" />
      )}
    </article>
  );
}
