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

export function removeFillers(text: string): string {
  return text
    .replace(FILLER_RE, '$1')
    .replace(LIKE_FILLER_RE, '$1')
    .replace(LEADING_LIKE_RE, '$1')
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
    .trim();
  out = out.replace(/(^|[.!?]\s+|\n)([a-z])/g, (_, pre: string, ch: string) => pre + ch.toUpperCase());
  out = out.replace(/\bi\b/g, 'I');
  if (out && !/[.!?:]$/.test(out)) out += '.';
  return out;
}
