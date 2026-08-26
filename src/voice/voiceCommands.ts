export type VoiceCommand =
  | { type: 'next' }
  | { type: 'skip' }
  | { type: 'delegate' }
  | { type: 'choose'; index: number }
  | { type: 'finish' }
  | { type: 'undo' }
  | { type: 'pause' }
  | { type: 'resume' };

const ORDINALS: Record<string, number> = {
  one: 0, first: 0, '1': 0,
  two: 1, second: 1, '2': 1, to: 1, too: 1,
  three: 2, third: 2, '3': 2,
  four: 3, fourth: 3, '4': 3, for: 3,
  five: 4, fifth: 4, '5': 4,
};

const PATTERNS: [RegExp, (m: RegExpMatchArray) => VoiceCommand | null][] = [
  [/^(?:next|next question|continue|go on)$/, () => ({ type: 'next' })],
  [/^(?:skip|skip (?:it|this|question|that)|pass)$/, () => ({ type: 'skip' })],
  [/^(?:you decide|your call|whatever you think|use (?:the )?recommend(?:ed|ation))$/, () => ({ type: 'delegate' })],
  [
    /^(?:option|choice|number|pick|choose|go with)(?: option| number)? (\w+)$/,
    (m) => (m[1] in ORDINALS ? { type: 'choose', index: ORDINALS[m[1]] } : null),
  ],
  [/^(?:the )?(first|second|third|fourth|fifth) (?:one|option)$/, (m) => ({ type: 'choose', index: ORDINALS[m[1]] })],
  [/^(?:finish|finish (?:the )?spec|done|i'?m done|compile(?: (?:it|the prompt))?|that'?s it)$/, () => ({ type: 'finish' })],
  [/^(?:undo|go back|scratch that)$/, () => ({ type: 'undo' })],
  [/^(?:pause|stop listening|hold on)$/, () => ({ type: 'pause' })],
  [/^(?:resume|start listening|keep going)$/, () => ({ type: 'resume' })],
];

/**
 * Recognize a whole utterance as a command. Only exact (normalized) matches count,
 * so "skip the cache for anonymous users" stays dictation.
 */
export function parseVoiceCommand(utterance: string): VoiceCommand | null {
  const norm = utterance
    .toLowerCase()
    .replace(/[.,!?]/g, '')
    .replace(/^(?:um|uh|okay|ok|so|please)\s+/, '')
    .replace(/\s+please$/, '')
    .replace(/\s+/g, ' ')
    .trim();
  for (const [re, build] of PATTERNS) {
    const m = norm.match(re);
    if (m) return build(m);
  }
  return null;
}
