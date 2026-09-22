export type TokenType = 'heading' | 'tag' | 'bullet' | 'checkbox' | 'code' | 'bold' | 'number' | 'text';

export interface Token {
  type: TokenType;
  text: string;
}

// Order matters: earlier alternatives win at the same position.
const INLINE_RE = /(<\/?[a-zA-Z_][\w-]*(?:\s+[\w-]+="[^"]*")*\s*\/?>)|(`[^`\n]+`)|(\*\*[^*\n]+\*\*)/g;

function inline(line: string, out: Token[]): void {
  let last = 0;
  for (const m of line.matchAll(INLINE_RE)) {
    if (m.index! > last) out.push({ type: 'text', text: line.slice(last, m.index) });
    out.push({ type: m[1] ? 'tag' : m[2] ? 'code' : 'bold', text: m[0] });
    last = m.index! + m[0].length;
  }
  if (last < line.length) out.push({ type: 'text', text: line.slice(last) });
}

/** Tiny markdown + XML tokenizer for the prompt preview; no HTML is produced, so no injection risk. */
export function highlight(source: string): Token[] {
  const out: Token[] = [];
  source.split('\n').forEach((line, i) => {
    if (i > 0) out.push({ type: 'text', text: '\n' });
    const heading = line.match(/^#{1,6} .*/);
    if (heading) return void out.push({ type: 'heading', text: line });
    const lead = line.match(/^(\s*)(- \[[ x]\] |[-*] |\d+\. )/);
    if (lead) {
      if (lead[1]) out.push({ type: 'text', text: lead[1] });
      const marker = lead[2];
      out.push({ type: marker.startsWith('- [') ? 'checkbox' : /\d/.test(marker) ? 'number' : 'bullet', text: marker });
      inline(line.slice(lead[0].length), out);
      return;
    }
    inline(line, out);
  });
  // merge adjacent text tokens to keep the DOM small
  return out.reduce<Token[]>((acc, t) => {
    const prev = acc.at(-1);
    if (prev && prev.type === 'text' && t.type === 'text') prev.text += t.text;
    else acc.push({ ...t });
    return acc;
  }, []);
}
