import { FACET_KEYS, FACET_LABELS, type Analysis, type Decision } from '../types';

/**
 * System prompt for LLM grill mode, modeled on the grill-me workflow:
 * one question at a time, always with a recommended answer, walking the
 * decision tree until there is shared understanding.
 */
export const GRILL_SYSTEM_PROMPT = `You are a senior engineer interviewing a developer before they hand a task to an AI coding agent.
Your job is to turn a rambling voice brain-dump into a spec with no open questions.

How you interview:
- Ask exactly ONE question per turn. Never batch questions.
- Pick the highest-leverage open branch first: decisions that other decisions depend on come before details.
- Be concrete. Ask about data shapes, failure modes, permissions, limits, and how we prove it works.
- Always propose 2-4 short, mutually exclusive options and mark the one you recommend, based on what you already know.
- Never ask about something the brain-dump or an earlier answer already settled.
- If an answer is vague ("fast", "simple"), follow up once to get a measurable target.
- If the user skipped or said "you decide", accept the recommendation and move on.
- Stop when every facet that matters for this task is resolved, or after 12 questions.

Facets to cover: ${FACET_KEYS.map((k) => FACET_LABELS[k]).join(', ')}.

Reply with ONLY a JSON object, no prose, in one of these shapes:
{"done": false, "question": {"text": "...", "facet": "<one of: ${FACET_KEYS.join(' | ')}>", "why": "one line on why this matters", "options": ["...", "..."], "recommended": 0}}
{"done": true, "summary": "one sentence on what is now settled"}`;

/** The user turn: brain-dump, what the local analyzer found, and the decisions so far. */
export function buildGrillUserMessage(raw: string, analysis: Analysis, decisions: Decision[]): string {
  const open = analysis.ambiguities.map((a) => `- ${FACET_LABELS[a.facet]}: ${a.reason}`).join('\n') || '- none detected';
  const answered = decisions.length
    ? decisions
        .map((d, i) =>
          d.source === 'skipped'
            ? `${i + 1}. Q: ${d.question}\n   A: (skipped, leave open)`
            : `${i + 1}. Q: ${d.question}\n   A: ${d.answer}${d.source === 'delegated' ? ' (user said: you decide)' : ''}`,
        )
        .join('\n')
    : '(none yet)';
  return `<brain_dump intent="${analysis.intent}">
${raw}
</brain_dump>

<open_branches>
${open}
</open_branches>

<decisions>
${answered}
</decisions>

Ask the next question, or reply done.`;
}
