import { FACET_KEYS, type Ambiguity, type Analysis, type FacetKey, type Facets, type Intent } from '../types';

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

/** How much each facet matters for a given intent (weights sum to 100). */
export const FACET_WEIGHTS: Record<Intent, Record<FacetKey, number>> = {
  feature: { goal: 20, users: 10, stack: 10, dataModel: 10, edgeCases: 15, constraints: 10, nonGoals: 10, acceptance: 15 },
  bugfix: { goal: 25, users: 5, stack: 10, dataModel: 5, edgeCases: 20, constraints: 10, nonGoals: 5, acceptance: 20 },
  refactor: { goal: 20, users: 0, stack: 10, dataModel: 10, edgeCases: 10, constraints: 20, nonGoals: 15, acceptance: 15 },
  architecture: { goal: 15, users: 10, stack: 15, dataModel: 15, edgeCases: 15, constraints: 15, nonGoals: 5, acceptance: 10 },
  'ui-component': { goal: 20, users: 10, stack: 10, dataModel: 5, edgeCases: 15, constraints: 15, nonGoals: 10, acceptance: 15 },
};

const VAGUE_RE = /\b(?:fast|quick(?:ly)?|simple|nice|clean|better|good|some|stuff|things?|etc|maybe|probably|somehow|whatever|kinda|a bit|scalable|modern|robust)\b/gi;

const MISSING_REASON: Record<FacetKey, string> = {
  goal: 'No clear outcome stated.',
  users: 'Who uses this is not mentioned.',
  stack: 'No language, framework or storage named.',
  dataModel: 'Data shapes and storage are unspecified.',
  edgeCases: 'No failure modes or edge cases considered.',
  constraints: 'No performance, compatibility or scope constraints.',
  nonGoals: 'Nothing is explicitly out of scope.',
  acceptance: 'No definition of done or verification.',
};

/** 0–100 weighted coverage of the facets relevant to the intent. */
export function scoreCompleteness(facets: Facets, intent: Intent): number {
  const weights = FACET_WEIGHTS[intent];
  let score = 0;
  for (const key of FACET_KEYS) if (facets[key].length) score += weights[key];
  return Math.round(score);
}

export function findAmbiguities(raw: string, facets: Facets, intent: Intent): Ambiguity[] {
  const weights = FACET_WEIGHTS[intent];
  const missing: Ambiguity[] = FACET_KEYS.filter((k) => weights[k] > 0 && facets[k].length === 0)
    .sort((a, b) => weights[b] - weights[a])
    .map((facet) => ({ facet, reason: MISSING_REASON[facet] }));
  const vague = [...new Set((raw.match(VAGUE_RE) ?? []).map((w) => w.toLowerCase()))];
  if (vague.length) {
    missing.push({ facet: 'constraints', reason: `Vague wording needs a measurable target: ${vague.map((w) => `"${w}"`).join(', ')}.` });
  }
  return missing;
}

/** Analyze a raw (cleaned) brain-dump into intent, facets, completeness and open branches. */
export function analyze(raw: string, intent: Intent = detectIntent(raw)): Analysis {
  const facets = extractFacets(raw);
  return {
    intent,
    facets,
    completeness: scoreCompleteness(facets, intent),
    ambiguities: findAmbiguities(raw, facets, intent),
  };
}
