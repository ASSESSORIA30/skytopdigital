import { Fragment, type ReactNode } from 'react';

/**
 * Minimal, safe Markdown renderer for articles (no HTML passthrough): paragraphs, ## / ### headings,
 * "- " lists and **bold**. Content from the CMS is rendered as text nodes only.
 */
function inline(text: string): ReactNode[] {
  return text.split(/(\*\*[^*]+\*\*)/g).map((part, i) =>
    part.startsWith('**') && part.endsWith('**') ? <strong key={i} className="font-semibold text-ice">{part.slice(2, -2)}</strong> : <Fragment key={i}>{part}</Fragment>,
  );
}

export function Markdown({ source }: { source: string }) {
  const blocks = source.trim().split(/\n{2,}/);
  return (
    <div className="space-y-6 text-lg leading-relaxed text-mist">
      {blocks.map((block, i) => {
        if (block.startsWith('### ')) return <h3 key={i} className="wdth-semi pt-4 text-2xl font-semibold text-ice">{inline(block.slice(4))}</h3>;
        if (block.startsWith('## ')) return <h2 key={i} className="wdth-semi pt-6 text-3xl font-semibold tracking-tight text-ice">{inline(block.slice(3))}</h2>;
        const lines = block.split('\n');
        if (lines.every((l) => l.startsWith('- '))) {
          return (
            <ul key={i} className="space-y-2 pl-5 [list-style:square] marker:text-cyan">
              {lines.map((l, j) => <li key={j}>{inline(l.slice(2))}</li>)}
            </ul>
          );
        }
        return <p key={i}>{inline(block.replace(/\n/g, ' '))}</p>;
      })}
    </div>
  );
}
