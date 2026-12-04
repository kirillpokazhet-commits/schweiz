import React from 'react';

function renderCodeAndItalic(text: string): React.ReactNode[] {
  const codeParts = text.split(/(`[^`]+`)/g);
  return codeParts.map((seg, idx) => {
    if (seg.startsWith('`') && seg.endsWith('`') && seg.length > 2) {
      return (
        <code key={`c-${idx}`} className="inline-chip">
          {seg.slice(1, -1)}
        </code>
      );
    }
    const italicParts = seg.split(/(\*[^*]+\*)/g);
    return (
      <React.Fragment key={`t-${idx}`}>
        {italicParts.map((part, pIdx) => {
          if (part.startsWith('*') && part.endsWith('*') && part.length > 2) {
            return <em key={`i-${pIdx}`}>{part.slice(1, -1)}</em>;
          }
          return <React.Fragment key={`r-${pIdx}`}>{part}</React.Fragment>;
        })}
      </React.Fragment>
    );
  });
}

function renderInline(text: string): React.ReactNode[] {
  const boldParts = text.split(/(\*\*[^*]+\*\*)/g);
  return boldParts.map((part, idx) => {
    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
      return <strong key={`b-${idx}`}>{renderCodeAndItalic(part.slice(2, -2))}</strong>;
    }
    return <React.Fragment key={`n-${idx}`}>{renderCodeAndItalic(part)}</React.Fragment>;
  });
}

/**
 * Safely renders **bold**, *italic*, `inline code` pills, and real semantic bullet lists (lines starting with "• ").
 */
export function FormattedText({ text }: { text: string }) {
  const rawLines = text.split('\n');
  const hasBullets = rawLines.some((l) => l.trimStart().startsWith('• '));

  if (!hasBullets) {
    if (rawLines.length === 1) {
      return <>{renderInline(rawLines[0])}</>;
    }
    return (
      <>
        {rawLines.map((line, idx) => (
          <React.Fragment key={idx}>
            {idx > 0 && <br />}
            {renderInline(line)}
          </React.Fragment>
        ))}
      </>
    );
  }

  // Group consecutive "• " lines into proper <ul> lists with hanging indent
  const blocks: ({ kind: 'text'; line: string } | { kind: 'list'; items: string[] })[] = [];
  for (const raw of rawLines) {
    const trimmed = raw.trim();
    if (!trimmed) continue;
    if (trimmed.startsWith('• ')) {
      const content = trimmed.slice(2);
      const last = blocks[blocks.length - 1];
      if (last && last.kind === 'list') {
        last.items.push(content);
      } else {
        blocks.push({ kind: 'list', items: [content] });
      }
    } else {
      blocks.push({ kind: 'text', line: trimmed });
    }
  }

  return (
    <div className="fmt-blocks">
      {blocks.map((block, bIdx) => {
        if (block.kind === 'list') {
          return (
            <ul key={bIdx} className="fmt-list">
              {block.items.map((item, iIdx) => (
                <li key={iIdx}>{renderInline(item)}</li>
              ))}
            </ul>
          );
        }
        return (
          <p key={bIdx} className="fmt-para">
            {renderInline(block.line)}
          </p>
        );
      })}
    </div>
  );
}
