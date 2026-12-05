import React from 'react';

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
function parseInline(text: string, keyPrefix = 'in'): React.ReactNode[] {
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
        nodes.push(<em key={k}>{parseInline(text.slice(i + 1, end), k)}</em>);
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

interface BulletItem {
  main: string;
  subLines: string[];
}

type TextBlock =
  | { kind: 'para'; lines: string[] }
  | { kind: 'list'; items: BulletItem[] };

/**
 * Safely renders **bold**, *italic*, ***bold italic***, `inline code` chips,
 * paragraphs separated by blank lines, and semantic bullet lists ("• ")
 * with optional indented sub-lines ("  ...").
 */
export function FormattedText({ text }: { text: string }) {
  const rawLines = text.split('\n');
  const hasBullets = rawLines.some((l) => l.trimStart().startsWith('• '));
  const hasBlankLines = rawLines.some((l) => l.trim() === '');

  // Compact single-block text (e.g. table cells or short 1-2 line labels)
  if (!hasBullets && !hasBlankLines) {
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

  // Group into paragraphs and bullet lists (supporting "  subline" continuations under a bullet)
  const blocks: TextBlock[] = [];

  for (const raw of rawLines) {
    const trimmed = raw.trim();
    if (!trimmed) {
      // Blank line terminates current paragraph; list stays closed on next non-bullet
      const last = blocks[blocks.length - 1];
      if (last && last.kind === 'para') {
        blocks.push({ kind: 'para', lines: [] });
      }
      continue;
    }

    if (trimmed.startsWith('• ')) {
      const content = trimmed.slice(2).trim();
      const last = blocks[blocks.length - 1];
      if (last && last.kind === 'list') {
        last.items.push({ main: content, subLines: [] });
      } else {
        blocks.push({ kind: 'list', items: [{ main: content, subLines: [] }] });
      }
      continue;
    }

    // Two-space indented subline right after a bullet belongs to that bullet item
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

  const cleanBlocks = blocks.filter((b) => (b.kind === 'para' ? b.lines.length > 0 : b.items.length > 0));

  return (
    <div className="fmt-blocks">
      {cleanBlocks.map((block, bIdx) => {
        if (block.kind === 'list') {
          const hasSubLines = block.items.some((it) => it.subLines.length > 0);
          return (
            <ul key={bIdx} className={hasSubLines ? 'fmt-list fmt-list-points' : 'fmt-list'}>
              {block.items.map((item, iIdx) => (
                <li key={iIdx} className={hasSubLines ? 'fmt-point-item' : undefined}>
                  <div className="fmt-item-main">{parseInline(item.main, `li-${bIdx}-${iIdx}`)}</div>
                  {item.subLines.map((sub, sIdx) => {
                    const hasMiddleDotPairs = sub.includes(' · ') && sub.includes('→');
                    if (hasMiddleDotPairs) {
                      const cleanSub = sub.replace(/^\*|\*$/g, '');
                      const parts = cleanSub.split(' · ');
                      return (
                        <div key={sIdx} className="fmt-item-sub fmt-item-sub-pairs">
                          {parts.map((part, pIdx) => (
                            <span key={pIdx} className="fmt-ex-pair">
                              {parseInline(part.trim(), `sub-${bIdx}-${iIdx}-${sIdx}-${pIdx}`)}
                            </span>
                          ))}
                        </div>
                      );
                    }
                    return (
                      <div key={sIdx} className="fmt-item-sub">
                        {parseInline(sub, `sub-${bIdx}-${iIdx}-${sIdx}`)}
                      </div>
                    );
                  })}
                </li>
              ))}
            </ul>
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
