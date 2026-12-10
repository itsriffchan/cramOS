import { Marked, type Token, type TokensList } from 'marked';
import { httpsUrl } from './paths';

const parser = new Marked({ gfm: true, breaks: false });
const allowed = new Set(['space', 'paragraph', 'text', 'escape', 'strong', 'em', 'codespan', 'code', 'br', 'heading', 'list', 'list_item', 'link']);

/** Validate tokens; never call Marked's HTML parser or accept raw HTML output. */
export function restrictedMarkdown(body: string): TokensList {
  const tokens = parser.lexer(body);
  parser.walkTokens(tokens, (token: Token) => {
    if (!allowed.has(token.type)) throw new Error(`Unsupported Markdown: ${token.type}`);
    if (token.type === 'heading' && 'depth' in token && (Number(token.depth) < 2 || Number(token.depth) > 4)) throw new Error('Use authored h2–h4 headings.');
    if (token.type === 'link' && 'href' in token && !httpsUrl(String(token.href))) throw new Error('Only absolute HTTPS links are supported.');
  });
  return tokens;
}

/** Decode text entities once, then let Preact escape the resulting text node. */
export function markdownText(value: string): string {
  const named: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: '\u00a0' };
  return value.replace(/&(#x[\da-f]+|#\d+|amp|lt|gt|quot|apos|nbsp);/gi, (entity, code: string) => {
    if (!code.startsWith('#')) return named[code.toLowerCase()] ?? entity;
    const point = code[1]?.toLowerCase() === 'x' ? Number.parseInt(code.slice(2), 16) : Number.parseInt(code.slice(1), 10);
    return point > 0 && point <= 0x10ffff && !(point >= 0xd800 && point <= 0xdfff) ? String.fromCodePoint(point) : '\ufffd';
  });
}
