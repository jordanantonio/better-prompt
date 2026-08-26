// Multi-word fillers first so "you know" wins over a bare "you".
const FILLERS = [
  'you know what i mean',
  'you know',
  'i mean',
  'sort of',
  'kind of',
  'basically',
  'literally',
  'um+',
  'uh+',
  'uhm',
  'erm',
  'er',
  'ah',
  'hmm+',
  'mhm',
];

const FILLER_RE = new RegExp(`(^|[\\s,])(?:${FILLERS.join('|')})(?=[\\s,.!?]|$)`, 'gi');

// "like" is only a filler when it is surrounded by pauses/commas or starts a clause,
// never in "I'd like" or "looks like".
const LIKE_FILLER_RE = /(^|[,.!?]\s*|\s)like,\s*/gi;
const LEADING_LIKE_RE = /(^|[.!?]\s+)like\s+/gi;
const CONNECTOR_LIKE_RE = /\b(so|and|but|just) like\b/gi;

export function removeFillers(text: string): string {
  return text
    .replace(FILLER_RE, '$1')
    .replace(LIKE_FILLER_RE, '$1')
    .replace(LEADING_LIKE_RE, '$1')
    .replace(CONNECTOR_LIKE_RE, '$1')
    .replace(/\b(\w+)(\s+\1\b)+/gi, '$1') // stutters: "the the"
    .replace(/\s*,\s*(,\s*)+/g, ', ')
    .replace(/\s{2,}/g, ' ')
    .trim();
}

const SPOKEN_PUNCTUATION: [RegExp, string][] = [
  [/\s*\b(?:new paragraph)\b\s*/gi, '\n\n'],
  [/\s*\b(?:new line|newline)\b\s*/gi, '\n'],
  [/\s*\b(?:question mark)\b/gi, '?'],
  [/\s*\b(?:exclamation (?:point|mark))\b/gi, '!'],
  [/\s*\b(?:full stop)\b/gi, '.'],
  [/\s*\bcomma\b/gi, ','],
  [/\s*\bcolon\b/gi, ':'],
];

export function applySpokenPunctuation(text: string): string {
  let out = text;
  for (const [re, rep] of SPOKEN_PUNCTUATION) out = out.replace(re, rep);
  return out;
}

/** Capitalize sentence starts, tidy spacing around punctuation, end with a period. */
export function fixPunctuation(text: string): string {
  let out = text
    .replace(/[ \t]+([,.!?:;])/g, '$1')
    .replace(/([,.!?:;])(?=[A-Za-z])/g, '$1 ')
    .replace(/([.!?]){2,}/g, '$1')
    .replace(/[ \t]{2,}/g, ' ')
    .replace(/^[,\s]+/, '')
    .trim()
    .replace(/[,;:]+$/, '');
  out = out.replace(/(^|[.!?]\s+|\n)([a-z])/g, (_, pre: string, ch: string) => pre + ch.toUpperCase());
  out = out.replace(/\bi\b/g, 'I');
  if (out && !/[.!?]$/.test(out)) out += '.';
  return out;
}

/** Spoken forms speech engines commonly produce for technical terms. */
const TECH_TERMS: [RegExp, string][] = [
  [/\btype ?script\b/gi, 'TypeScript'],
  [/\bjava ?script\b/gi, 'JavaScript'],
  [/\bnext ?js\b|\bnext dot js\b/gi, 'Next.js'],
  [/\bnode ?js\b|\bnode dot js\b/gi, 'Node.js'],
  [/\breact\b/gi, 'React'],
  [/\bvite\b/gi, 'Vite'],
  [/\btailwind\b/gi, 'Tailwind'],
  [/\bpost ?gres(?:ql| q l)?\b/gi, 'Postgres'],
  [/\bsequel ?lite\b|\bsqlite\b/gi, 'SQLite'],
  [/\bjason\b|\bjson\b/gi, 'JSON'],
  [/\bgraph ?q ?l\b/gi, 'GraphQL'],
  [/\bapi\b|\ba p i\b/gi, 'API'],
  [/\bapis\b|\ba p is\b/gi, 'APIs'],
  [/\bu ?i\b/g, 'UI'],
  [/\bc ?s ?s\b/gi, 'CSS'],
  [/\bh ?t ?m ?l\b/gi, 'HTML'],
  [/\burl\b/gi, 'URL'],
  [/\bsql\b/gi, 'SQL'],
  [/\boauth\b|\bo auth\b/gi, 'OAuth'],
  [/\bgit ?hub\b/gi, 'GitHub'],
  [/\bweb ?sockets?\b/gi, 'WebSocket'],
  [/\bvitest\b|\bvi test\b/gi, 'Vitest'],
];

export function normalizeTechTerms(text: string): string {
  let out = text;
  for (const [re, rep] of TECH_TERMS) out = out.replace(re, rep);
  return out;
}

// camelCase, PascalCase with inner caps, snake_case, kebab-case-ids, dotted paths, file names, `code`.
const IDENTIFIER_RE =
  /`[^`]+`|\b[\w-]+(?:\/[\w.-]+)+\b|\b\w+\.(?:tsx?|jsx?|json|md|css|html|py|go|rs|ya?ml)\b|\b[a-z]+[A-Z]\w*\b|\b[A-Z][a-z]+[A-Z]\w*\b|\b\w+_\w+\b|\b[a-z]+(?:-[a-z0-9]+){2,}\b/g;

/** Swap code identifiers for placeholders so cleanup passes cannot mangle them. */
export function protectIdentifiers(text: string): { text: string; restore: (s: string) => string } {
  const saved: string[] = [];
  const masked = text.replace(IDENTIFIER_RE, (m) => {
    saved.push(m);
    return `\u2063${saved.length - 1}\u2063`;
  });
  return {
    text: masked,
    restore: (s) => s.replace(/\u2063(\d+)\u2063/g, (_, i: string) => saved[Number(i)]),
  };
}

/** Full cleanup pipeline for a raw dictation transcript. */
export function cleanTranscript(raw: string): string {
  const { text, restore } = protectIdentifiers(raw);
  const cleaned = fixPunctuation(normalizeTechTerms(applySpokenPunctuation(removeFillers(text))));
  return restore(cleaned);
}
