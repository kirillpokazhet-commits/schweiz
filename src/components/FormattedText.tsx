import React from 'react';

const CYRILLIC_RE = /[а-яА-ЯёЁіїєґІЇЄҐ]/;
const SPANISH_RE = /[ñÑ¡¿áéíóúÁÉÍÓÚ]/;
const LATIN_RE = /[a-zA-ZäöüÄÖÜß]/;

export function isLikelyGerman(text: string): boolean {
  return !CYRILLIC_RE.test(text) && !SPANISH_RE.test(text) && LATIN_RE.test(text);
}

/**
 * Finds the matching closing delimiter (`***`, `**`, or `*`) starting at `from`,
 * safely skipping over backtick code spans (`...`) and nested `**...**` pairs when
 * searching for a single `*`.
 */
function findClosingDelimiter(text: string, from: number, delim: '***' | '**' | '*'): number {
  let i = from;
  while (i < text.length) {
    if (text[i] === '`') {
      const closeCode = text.indexOf('`', i + 1);
      if (closeCode !== -1) {
        i = closeCode + 1;
        continue;
      }
    }

    if (delim === '*') {
      // Skip nested **...** inside *...*
      if (text.startsWith('**', i) && !text.startsWith('***', i)) {
        const closeBold = findClosingDelimiter(text, i + 2, '**');
        if (closeBold !== -1) {
          i = closeBold + 2;
          continue;
        }
      }
      if (text[i] === '*' && !text.startsWith('**', i) && i > from && text[i - 1] !== ' ') {
        return i;
      }
      i += 1;
      continue;
    }

    if (text.startsWith(delim, i) && i > from && text[i - 1] !== ' ') {
      return i;
    }
    i += 1;
  }
  return -1;
}

/**
 * Single-pass recursive inline parser for `code`, ***bold italic***, **bold**, and *italic*.
 * Handles nested formatting (e.g. *(`als` = «...»)* or *Monat**en***) without leaking raw markers.
 */
export function parseInline(text: string, keyPrefix = 'in'): React.ReactNode[] {
  const nodes: React.ReactNode[] = [];
  let i = 0;
  let buf = '';
  let seq = 0;

  const flush = () => {
    if (buf) {
      nodes.push(<React.Fragment key={`${keyPrefix}-t-${seq++}`}>{buf}</React.Fragment>);
      buf = '';
    }
  };

  while (i < text.length) {
    // 1. Inline code span (`...`)
    if (text[i] === '`') {
      const end = text.indexOf('`', i + 1);
      if (end > i + 1) {
        flush();
        const codeText = text.slice(i + 1, end);
        nodes.push(
          <code
            key={`${keyPrefix}-c-${seq++}`}
            lang={isLikelyGerman(codeText) ? 'de' : undefined}
            className={codeText.length <= 24 ? 'inline-chip inline-chip-nowrap' : 'inline-chip'}
          >
            {codeText}
          </code>
        );
        i = end + 1;
        continue;
      }
    }

    // 2. Bold + italic (***...***)
    if (text.startsWith('***', i) && i + 3 < text.length && text[i + 3] !== ' ') {
      const end = findClosingDelimiter(text, i + 3, '***');
      if (end !== -1) {
        flush();
        const k = `${keyPrefix}-bi-${seq++}`;
        nodes.push(
          <strong key={k}>
            <em>{parseInline(text.slice(i + 3, end), k)}</em>
          </strong>
        );
        i = end + 3;
        continue;
      }
    }

    // 3. Bold (**...**)
    if (text.startsWith('**', i) && i + 2 < text.length && text[i + 2] !== ' ') {
      const end = findClosingDelimiter(text, i + 2, '**');
      if (end !== -1) {
        flush();
        const k = `${keyPrefix}-b-${seq++}`;
        nodes.push(<strong key={k}>{parseInline(text.slice(i + 2, end), k)}</strong>);
        i = end + 2;
        continue;
      }
    }

    // 4. Italic (*...*)
    if (
      text[i] === '*' &&
      !text.startsWith('**', i) &&
      i + 1 < text.length &&
      text[i + 1] !== ' '
    ) {
      const end = findClosingDelimiter(text, i + 1, '*');
      if (end !== -1) {
        flush();
        const k = `${keyPrefix}-i-${seq++}`;
        const inner = text.slice(i + 1, end);
        nodes.push(
          <em key={k} lang={isLikelyGerman(inner) ? 'de' : undefined}>
            {parseInline(inner, k)}
          </em>
        );
        i = end + 1;
        continue;
      }
    }

    buf += text[i];
    i += 1;
  }

  flush();
  return nodes;
}

function stripBalancedOuterItalic(sub: string): string {
  const trimmed = sub.trim();
  if (
    trimmed.startsWith('*') &&
    !trimmed.startsWith('**') &&
    trimmed.endsWith('*') &&
    trimmed.length > 2 &&
    findClosingDelimiter(trimmed, 1, '*') === trimmed.length - 1
  ) {
    return trimmed.slice(1, -1);
  }
  return trimmed;
}

function splitExamplePairs(sub: string): string[] | null {
  if (!sub.includes(' · ')) return null;
  const cleanSub = stripBalancedOuterItalic(sub);
  const parts = cleanSub
    .split(' · ')
    .map((p) => p.trim())
    .filter(Boolean);
  if (parts.length < 2) return null;

  const hasArrows = cleanSub.includes('→');
  const hasMultiWordPhrases = parts.some((p) => p.split(/\s+/).length >= 3);
  if (!hasArrows && !hasMultiWordPhrases) return null;

  return parts;
}

/**
 * Renders an example/explanation sub-line uniformly across bullet lists and compare cards,
 * splitting multi-example strings (`a · b · c`) into crisp separate lines.
 */
export function FormattedSubline({
  text,
  keyPrefix = 'sub',
}: {
  text: string;
  keyPrefix?: string;
}) {
  const pairs = splitExamplePairs(text);
  if (pairs) {
    return (
      <div className="fmt-item-sub-pairs">
        {pairs.map((part, pIdx) => (
          <span
            key={pIdx}
            className="fmt-ex-pair"
            lang={isLikelyGerman(part) ? 'de' : undefined}
          >
            {parseInline(part, `${keyPrefix}-${pIdx}`)}
          </span>
        ))}
      </div>
    );
  }

  const clean = stripBalancedOuterItalic(text);
  const wasWrappedItalic = clean !== text.trim();
  if (wasWrappedItalic) {
    return (
      <span className="fmt-sub-upright" lang={isLikelyGerman(clean) ? 'de' : undefined}>
        {parseInline(clean, keyPrefix)}
      </span>
    );
  }

  return <>{parseInline(text, keyPrefix)}</>;
}

interface BulletItem {
  main: string;
  subLines: string[];
}

type TextBlock =
  | { kind: 'heading'; text: string }
  | { kind: 'para'; lines: string[] }
  | { kind: 'list'; ordered: boolean; items: BulletItem[] };

const ORDERED_ITEM_RE = /^\d+\.\s+(.+)$/;

/**
 * Safely renders **bold**, *italic*, ***bold italic***, `inline code` chips,
 * `## ` subheadings, paragraphs separated by blank lines, and semantic bullet/numbered lists
 * with optional indented sub-lines ("  ...").
 */
export function FormattedText({ text }: { text: string }) {
  const rawLines = text.split('\n');
  const hasStructuredSyntax = rawLines.some((l) => {
    const t = l.trimStart();
    return (
      t === '' ||
      t.startsWith('• ') ||
      t.startsWith('## ') ||
      ORDERED_ITEM_RE.test(t)
    );
  });

  // Compact single-block text (e.g. table cells or short 1-2 line labels)
  if (!hasStructuredSyntax) {
    if (rawLines.length === 1) {
      return <>{parseInline(rawLines[0])}</>;
    }
    return (
      <>
        {rawLines.map((line, idx) => (
          <React.Fragment key={idx}>
            {idx > 0 && <br />}
            {parseInline(line, `ln-${idx}`)}
          </React.Fragment>
        ))}
      </>
    );
  }

  const blocks: TextBlock[] = [];

  for (const raw of rawLines) {
    const trimmed = raw.trim();
    if (!trimmed) {
      const last = blocks[blocks.length - 1];
      if (last && last.kind === 'para') {
        blocks.push({ kind: 'para', lines: [] });
      }
      continue;
    }

    if (trimmed.startsWith('## ')) {
      blocks.push({ kind: 'heading', text: trimmed.slice(3).trim() });
      continue;
    }

    if (trimmed.startsWith('• ')) {
      const content = trimmed.slice(2).trim();
      const last = blocks[blocks.length - 1];
      if (last && last.kind === 'list' && !last.ordered) {
        last.items.push({ main: content, subLines: [] });
      } else {
        blocks.push({ kind: 'list', ordered: false, items: [{ main: content, subLines: [] }] });
      }
      continue;
    }

    const orderedMatch = ORDERED_ITEM_RE.exec(trimmed);
    if (orderedMatch) {
      const content = orderedMatch[1].trim();
      const last = blocks[blocks.length - 1];
      if (last && last.kind === 'list' && last.ordered) {
        last.items.push({ main: content, subLines: [] });
      } else {
        blocks.push({ kind: 'list', ordered: true, items: [{ main: content, subLines: [] }] });
      }
      continue;
    }

    // Two-space indented subline right after a list item belongs to that item
    if (raw.startsWith('  ')) {
      const last = blocks[blocks.length - 1];
      if (last && last.kind === 'list' && last.items.length > 0) {
        last.items[last.items.length - 1].subLines.push(trimmed);
        continue;
      }
    }

    const last = blocks[blocks.length - 1];
    if (last && last.kind === 'para') {
      last.lines.push(trimmed);
    } else {
      blocks.push({ kind: 'para', lines: [trimmed] });
    }
  }

  const cleanBlocks = blocks.filter((b) =>
    b.kind === 'para' ? b.lines.length > 0 : b.kind === 'list' ? b.items.length > 0 : Boolean(b.text)
  );

  return (
    <div className="fmt-blocks">
      {cleanBlocks.map((block, bIdx) => {
        if (block.kind === 'heading') {
          return (
            <h3 key={bIdx} className="fmt-subheading">
              {parseInline(block.text, `h-${bIdx}`)}
            </h3>
          );
        }

        if (block.kind === 'list') {
          const hasSubLines = block.items.some((it) => it.subLines.length > 0);
          const ListTag = block.ordered ? 'ol' : 'ul';
          const listClass = block.ordered
            ? 'fmt-list fmt-list-ordered'
            : hasSubLines
              ? 'fmt-list fmt-list-points'
              : 'fmt-list';

          return (
            <ListTag key={bIdx} className={listClass}>
              {block.items.map((item, iIdx) => (
                <li key={iIdx} className={hasSubLines ? 'fmt-point-item' : undefined}>
                  <div className="fmt-item-main">{parseInline(item.main, `li-${bIdx}-${iIdx}`)}</div>
                  {item.subLines.map((sub, sIdx) => (
                    <div key={sIdx} className="fmt-item-sub">
                      <FormattedSubline text={sub} keyPrefix={`sub-${bIdx}-${iIdx}-${sIdx}`} />
                    </div>
                  ))}
                </li>
              ))}
            </ListTag>
          );
        }

        return (
          <p key={bIdx} className="fmt-para">
            {block.lines.map((line, lIdx) => (
              <React.Fragment key={lIdx}>
                {lIdx > 0 && <br />}
                {parseInline(line, `p-${bIdx}-${lIdx}`)}
              </React.Fragment>
            ))}
          </p>
        );
      })}
    </div>
  );
}
