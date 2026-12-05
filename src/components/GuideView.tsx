import type { TheorySection } from '../types/lesson';
import {
  ArticleCallout,
  ArticleCheatsheet,
  ArticleCompareCards,
  ArticleExamples,
  ArticleTable,
} from './ArticleBlocks';
import { FormattedText } from './FormattedText';

/**
 * Renders a reference section inside the contextual "?" cheat-sheet bottom sheet
 * and the full-lesson theory reader.
 */
export function TheoryBlocksRenderer({ section }: { section: TheorySection }) {
  return (
    <div className="guide-section-content">
      {section.blocks.map((block, bIdx) => {
        if (block.type === 'paragraph') {
          return (
            <div key={bIdx} className="guide-p">
              <FormattedText text={block.text} />
            </div>
          );
        }

        if (block.type === 'callout') {
          return (
            <ArticleCallout
              key={bIdx}
              variant={block.variant}
              title={block.title}
              text={block.text}
            />
          );
        }

        if (block.type === 'table') {
          return <ArticleTable key={bIdx} table={block} />;
        }

        if (block.type === 'cards') {
          return (
            <ArticleCompareCards
              key={bIdx}
              caption={block.caption}
              items={block.items}
            />
          );
        }

        if (block.type === 'examples') {
          return <ArticleExamples key={bIdx} items={block.items} />;
        }

        if (block.type === 'cheatsheet') {
          return <ArticleCheatsheet key={bIdx} block={block} />;
        }

        return null;
      })}
    </div>
  );
}
