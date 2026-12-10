import { h, type ComponentChildren } from 'preact';
import { useMemo } from 'preact/hooks';
import type { Token, Tokens } from 'marked';
import { markdownText, restrictedMarkdown } from '../content/markdown';
import { httpsUrl } from '../content/paths';

export function Markdown({ body, headingBase = 3 }: { body: string; headingBase?: number }) {
  const content = useMemo(() => {
    try {
      const tokens = restrictedMarkdown(body);
      let previousAuthored: number | null = null, headingLevel = headingBase;
      const render = (items: Token[]): ComponentChildren => items.map((token, index) => {
        switch (token.type) {
          case 'space': return null;
          case 'paragraph': return <p key={index}>{render((token as Tokens.Paragraph).tokens)}</p>;
          case 'text': { const text = token as Tokens.Text; return text.tokens ? render(text.tokens) : markdownText(text.text); }
          case 'escape': return markdownText((token as Tokens.Escape).text);
          case 'strong': return <strong key={index}>{render((token as Tokens.Strong).tokens)}</strong>;
          case 'em': return <em key={index}>{render((token as Tokens.Em).tokens)}</em>;
          case 'codespan': return <code key={index}>{(token as Tokens.Codespan).text}</code>;
          case 'code': return <pre key={index}><code>{(token as Tokens.Code).text}</code></pre>;
          case 'br': return <br key={index} />;
          case 'link': { const link = token as Tokens.Link; return <a key={index} href={httpsUrl(link.href)!} target="_blank" rel="noopener noreferrer">{render(link.tokens)}<span class="sr-only"> (opens in a new tab)</span><span aria-hidden="true"> ↗</span></a>; }
          case 'heading': {
            const heading = token as Tokens.Heading;
            // Fragment headings nest beneath the surrounding study/section heading.
            headingLevel = previousAuthored === null ? headingBase + 1 : Math.max(headingBase + 1, Math.min(headingLevel + 1, headingLevel + heading.depth - previousAuthored));
            previousAuthored = heading.depth;
            return headingLevel <= 6 ? h(`h${headingLevel}`, { key: index }, render(heading.tokens)) : <div key={index} class="markdown-heading" role="heading" aria-level={headingLevel}>{render(heading.tokens)}</div>;
          }
          case 'list': { const list = token as Tokens.List; const children = list.items.map((item, itemIndex) => <li key={itemIndex}>{item.task && <><span class="sr-only">{item.checked ? 'Completed: ' : 'Not completed: '}</span><span aria-hidden="true">{item.checked ? '☑ ' : '☐ '}</span></>}{render(item.tokens)}</li>); return list.ordered ? <ol key={index} start={typeof list.start === 'number' ? list.start : 1}>{children}</ol> : <ul key={index}>{children}</ul>; }
          default: throw new Error('Unsupported Markdown token.');
        }
      });
      return { nodes: render(tokens) };
    } catch { return { error: true }; }
  }, [body, headingBase]);
  return content.error ? <p class="content-warning" role="alert">This passage uses unsupported formatting and could not be displayed. The other sections are still available.</p> : <div class="markdown">{content.nodes}</div>;
}
