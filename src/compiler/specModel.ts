import { removeFillers } from '../voice/transcriptCleaner';
import { FACET_KEYS, type Analysis, type Decision, type FacetKey, type Intent } from '../types';

export interface CompileInput {
  raw: string;
  analysis: Analysis;
  decisions: Decision[];
}

/** Format-agnostic spec every renderer draws from. */
export interface SpecModel {
  title: string;
  intent: Intent;
  context: string;
  goal: string;
  /** Per facet: statements from the dump plus resolved decisions, deduplicated. */
  facts: Record<FacetKey, string[]>;
  /** Questions the user skipped: surfaced so the agent asks or decides explicitly. */
  openQuestions: string[];
  verification: string[];
}

const INTENT_VERB: Record<Intent, string> = {
  feature: 'Build',
  bugfix: 'Fix',
  refactor: 'Refactor',
  architecture: 'Design',
  'ui-component': 'Build component',
};

const LEAD_IN_RE = /^(?:(?:so|okay|ok|alright|basically),?\s+)*(?:(?:i|we)(?: want| need| would like|'d like) to|(?:i|we) want|(?:i|we) need|please|let'?s)\s+/i;

/** Turn "So I want to add X." into "Add X." */
export function normalizeGoal(goal: string): string {
  const stripped = removeFillers(goal).replace(LEAD_IN_RE, '');
  return stripped ? stripped.charAt(0).toUpperCase() + stripped.slice(1) : '';
}

export function deriveTitle(goal: string, intent: Intent): string {
  const words = normalizeGoal(goal)
    .replace(/[.!?]+$/, '')
    .split(/\s+/)
    .filter(Boolean);
  const short = words.slice(0, 9).join(' ');
  if (!short) return INTENT_VERB[intent];
  return (short.charAt(0).toUpperCase() + short.slice(1)) + (words.length > 9 ? '…' : '');
}

function dedupe(items: string[]): string[] {
  const seen = new Set<string>();
  return items.filter((s) => {
    const key = s.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
    if (!key || seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

const VERIFY_BY_INTENT: Record<Intent, string> = {
  feature: 'Run the full test suite and type-check; exercise the happy path manually.',
  bugfix: 'Add a regression test that fails before the fix and passes after.',
  refactor: 'Existing tests pass unchanged; no public behavior differs.',
  architecture: 'Walk each failure scenario through the design and confirm it degrades as specified.',
  'ui-component': 'Render every state and drive the component with keyboard only.',
};

export function buildSpecModel({ raw, analysis, decisions }: CompileInput): SpecModel {
  const facts = Object.fromEntries(FACET_KEYS.map((k) => [k, [] as string[]])) as unknown as Record<FacetKey, string[]>;
  for (const k of FACET_KEYS) facts[k].push(...analysis.facets[k]);
  const openQuestions: string[] = [];
  for (const d of decisions) {
    if (d.source === 'skipped') openQuestions.push(d.question);
    else facts[d.facet].push(d.answer);
  }
  for (const k of FACET_KEYS) facts[k] = dedupe(facts[k]);
  const goal = normalizeGoal(facts.goal[0] ?? raw.trim().split(/(?<=[.!?])\s/)[0] ?? '');
  const verification = dedupe([
    ...facts.acceptance,
    ...facts.edgeCases.slice(0, 3).map((e) => `Cover edge case: ${e}`),
    VERIFY_BY_INTENT[analysis.intent],
  ]);
  return {
    title: deriveTitle(goal, analysis.intent),
    intent: analysis.intent,
    context: raw.trim(),
    goal,
    facts,
    openQuestions,
    verification,
  };
}
