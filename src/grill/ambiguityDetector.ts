import { FACET_KEYS, type FacetKey, type Facets, type Intent } from '../types';

const INTENT_CUES: Record<Intent, RegExp[]> = {
  bugfix: [
    /\bbugs?\b/, /\bbroken\b/, /\bcrash(?:es|ing)?\b/, /\bfix(?:es|ing)?\b/, /\bfail(?:s|ing|ure)?\b/,
    /\berrors?\b/, /\bregression\b/, /\bexception\b/, /\bdoesn'?t work\b/, /\bnot working\b/, /\b[45]\d\d\b/,
  ],
  refactor: [
    /\brefactor/, /\bclean ?up\b/, /\brestructur/, /\bextract\b/, /\brename\b/, /\bmigrat/,
    /\btech(?:nical)? debt\b/, /\bsimplif/, /\bdecouple\b/, /\bsplit (?:up|out)\b/,
  ],
  architecture: [
    /\barchitect/, /\bsystem design\b/, /\bscal(?:e|able|ing)\b/, /\bmicroservices?\b/, /\bqueues?\b/,
    /\binfrastructure\b/, /\bevent[- ]driven\b/, /\bdistributed\b/, /\bservices? (?:layer|boundary|boundaries)\b/, /\bdesign the\b/,
  ],
  'ui-component': [
    /\bcomponents?\b/, /\bbutton\b/, /\bmodal\b/, /\bdropdown\b/, /\bdialog\b/, /\bsidebar\b/, /\blayout\b/,
    /\bresponsive\b/, /\baccessib/, /\bdark mode\b/, /\banimation\b/, /\btooltip\b/,
  ],
  feature: [/\badd\b/, /\bbuild\b/, /\bimplement\b/, /\bfeature\b/, /\bsupport\b/, /\ballow users?\b/, /\bnew\b/],
};

/** Classify a brain-dump into the intent whose cues fire most; ties go to the more specific intent. */
export function detectIntent(raw: string): Intent {
  const text = raw.toLowerCase();
  let best: Intent = 'feature';
  let bestScore = 0;
  for (const intent of ['bugfix', 'refactor', 'architecture', 'ui-component', 'feature'] as Intent[]) {
    const score = INTENT_CUES[intent].filter((re) => re.test(text)).length;
    if (score > bestScore) {
      best = intent;
      bestScore = score;
    }
  }
  return best;
}

const FACET_CUES: Record<Exclude<FacetKey, 'goal' | 'stack'>, RegExp> = {
  users: /\b(?:users?|customers?|admins?|visitors?|developers?|teams?|members?|clients?|students?|people|personas?)\b/i,
  dataModel: /\b(?:tables?|schemas?|fields?|columns?|models?|entit(?:y|ies)|records?|rows?|json|payloads?|ids?|database|db|store[sd]?)\b/i,
  edgeCases: /\b(?:edge cases?|what if|what happens|empty|offline|time ?outs?|concurren\w*|duplicates?|invalid|race|retr(?:y|ies)|null|missing|fails?|rate.?limit\w*)\b/i,
  constraints: /\b(?:must|has to|have to|needs? to|can'?t|cannot|within|under \d+|performance|latency|budget|deadline|limit(?:ed)?|compatib\w*|no (?:new )?dependenc\w*)\b/i,
  nonGoals: /\b(?:not going to|don'?t need|do not need|out of scope|no need|won'?t|not (?:worry|bother)|later|non-?goals?|skip(?:ping)?)\b/i,
  acceptance: /\b(?:done when|acceptance|success(?:ful)?|tests?|verify|verified|should pass|expect(?:ed)?|works when|demo)\b/i,
};

const GOAL_CUE = /\b(?:i want|we want|we need|i need|build|create|add|make|implement|goal|so that|be able to|fix|refactor|design)\b/i;

const STACK_TERMS = [
  'React', 'Vue', 'Svelte', 'Angular', 'Next.js', 'Remix', 'Astro', 'Vite', 'TypeScript', 'JavaScript', 'Node.js',
  'Deno', 'Bun', 'Python', 'Django', 'FastAPI', 'Flask', 'Go', 'Rust', 'Ruby', 'Rails', 'Java', 'Kotlin', 'Swift',
  'Postgres', 'MySQL', 'SQLite', 'MongoDB', 'Redis', 'Supabase', 'Firebase', 'Prisma', 'Drizzle', 'GraphQL', 'REST',
  'tRPC', 'Tailwind', 'Docker', 'Kubernetes', 'AWS', 'Vercel', 'Cloudflare', 'Stripe', 'OAuth', 'WebSocket',
  'Vitest', 'Jest', 'Playwright', 'Express', 'Hono', 'Electron', 'Tauri',
];

export function splitSentences(text: string): string[] {
  return text
    .split(/(?<=[.!?])\s+|\n+/)
    .map((s) => s.trim())
    .filter((s) => s.length > 2);
}

export function emptyFacets(): Facets {
  return Object.fromEntries(FACET_KEYS.map((k) => [k, []])) as unknown as Facets;
}

/** Bucket each sentence of the brain-dump into every facet it speaks to. */
export function extractFacets(raw: string): Facets {
  const facets = emptyFacets();
  const sentences = splitSentences(raw);
  for (const s of sentences) {
    for (const [key, re] of Object.entries(FACET_CUES) as [FacetKey, RegExp][]) {
      if (re.test(s)) facets[key].push(s);
    }
  }
  const goal = sentences.find((s) => GOAL_CUE.test(s)) ?? sentences[0];
  if (goal) facets.goal.push(goal);
  facets.stack = STACK_TERMS.filter((t) =>
    new RegExp(`(?:^|[^\\w.])${t.replace(/\./g, '\\.')}(?![\\w])`, t === 'Go' ? '' : 'i').test(raw),
  );
  return facets;
}
