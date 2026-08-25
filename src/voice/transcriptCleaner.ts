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
