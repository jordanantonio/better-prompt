import { FACET_KEYS, type FacetKey, type Question } from '../types';
import { GRILL_SYSTEM_PROMPT, buildGrillUserMessage } from './grillPrompt';
import { finish, pushQuestion, type InterviewState } from './interviewEngine';
import { complete, type LlmConfig } from './llmClient';

export type GrillReply = { done: true; summary: string } | { done: false; question: Question };

/** Pull the first balanced JSON object out of a reply that may include fences or prose. */
export function extractJson(text: string): unknown {
  const start = text.indexOf('{');
  if (start < 0) throw new Error('No JSON object in model reply.');
  let depth = 0;
  let inString = false;
  for (let i = start; i < text.length; i++) {
    const ch = text[i];
    if (inString) {
      if (ch === '\\') i++;
      else if (ch === '"') inString = false;
    } else if (ch === '"') inString = true;
    else if (ch === '{') depth++;
    else if (ch === '}' && --depth === 0) return JSON.parse(text.slice(start, i + 1));
  }
  throw new Error('Unterminated JSON object in model reply.');
}

/** Validate a model reply into a question we can render; never trust its shape. */
export function parseGrillReply(text: string, id: string): GrillReply {
  const data = extractJson(text) as Record<string, unknown>;
  if (data.done === true) return { done: true, summary: typeof data.summary === 'string' ? data.summary : '' };
  const q = data.question as Record<string, unknown> | undefined;
  if (!q || typeof q.text !== 'string' || !q.text.trim()) throw new Error('Model reply has no question text.');
  const facet: FacetKey = FACET_KEYS.includes(q.facet as FacetKey) ? (q.facet as FacetKey) : 'goal';
  const options = Array.isArray(q.options)
    ? q.options.filter((o): o is string => typeof o === 'string' && o.trim() !== '').slice(0, 5)
    : [];
  const rec = typeof q.recommended === 'number' && q.recommended >= 0 && q.recommended < options.length ? q.recommended : undefined;
  return {
    done: false,
    question: {
      id,
      facet,
      text: q.text.trim(),
      why: typeof q.why === 'string' ? q.why : undefined,
      options,
      recommended: options.length ? (rec ?? 0) : undefined,
    },
  };
}

/** Ask the model for the next grill question and feed it into the state machine. */
export async function nextLlmQuestion(
  state: InterviewState,
  cfg: LlmConfig,
  fetchImpl?: typeof fetch,
): Promise<InterviewState> {
  if (state.status === 'done' || state.current) return state;
  const reply = await complete(
    cfg,
    { system: GRILL_SYSTEM_PROMPT, user: buildGrillUserMessage(state.raw, state.analysis, state.decisions) },
    fetchImpl,
  );
  const parsed = parseGrillReply(reply, `llm.${state.decisions.length + 1}`);
  return parsed.done ? finish(state) : pushQuestion(state, parsed.question);
}
