import React from 'react';

/**
 * Safely renders inline **bold**, *italic*, and newlines without HTML injection.
 */
export function FormattedText({ text }: { text: string }) {
  const lines = text.split('\n');

  return (
    <>
      {lines.map((line, lIdx) => {
        const parts = line.split(/(\*\*[^*]+\*\*|\*[^*]+\*)/g);
        return (
          <React.Fragment key={lIdx}>
            {lIdx > 0 && <br />}
            {parts.map((part, pIdx) => {
              if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
                return <strong key={pIdx}>{part.slice(2, -2)}</strong>;
              }
              if (part.startsWith('*') && part.endsWith('*') && part.length > 2) {
                return <em key={pIdx}>{part.slice(1, -1)}</em>;
              }
              return <React.Fragment key={pIdx}>{part}</React.Fragment>;
            })}
          </React.Fragment>
        );
      })}
    </>
  );
}
