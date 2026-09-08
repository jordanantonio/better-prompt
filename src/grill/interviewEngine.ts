import { FACET_KEYS, type Analysis, type AnswerSource, type Decision, type FacetKey, type Intent, type Question } from '../types';
import { analyze, FACET_WEIGHTS } from './ambiguityDetector';
import { QUESTION_BANK } from './questionBank';
import { cleanTranscript } from '../voice/transcriptCleaner';
import { parseVoiceCommand } from '../voice/voiceCommands';

export type GrillMode = 'local' | 'llm';

export interface InterviewState {
  raw: string;
  mode: GrillMode;
  analysis: Analysis;
  /** Questions still to ask, in order. */
  queue: Question[];
  current: Question | null;
  decisions: Decision[];
  status: 'asking' | 'done';
}

const CONFIDENCE: Record<AnswerSource, number> = {
  typed: 1,
  voice: 1,
  option: 0.9,
  delegated: 0.6,
  skipped: 0,
};

/**
 * Order the tree so branches the brain-dump left open come first; follow-ups
 * stay directly behind their parent.
 */
export function orderQuestions(questions: Question[], analysis: Analysis): Question[] {
  const missing = new Set(analysis.ambiguities.map((a) => a.facet));
  const roots = questions.filter((q) => !q.dependsOn);
  const sorted = [...roots.filter((q) => missing.has(q.facet)), ...roots.filter((q) => !missing.has(q.facet))];
  return sorted.flatMap((q) => [q, ...questions.filter((c) => c.dependsOn === q.id)]);
}

function isEligible(q: Question, decisions: Decision[]): boolean {
  if (!q.dependsOn) return true;
  const parent = decisions.find((d) => d.questionId === q.dependsOn);
  if (!parent || parent.source === 'skipped') return false;
  return q.dependsOnAnswer ? q.dependsOnAnswer.test(parent.answer) : true;
}

/** Pop the next askable question off the queue, dropping follow-ups whose branch was not taken. */
function advance(state: InterviewState): InterviewState {
  const queue = [...state.queue];
  while (queue.length) {
    const next = queue.shift()!;
    if (isEligible(next, state.decisions)) return { ...state, queue, current: next };
  }
  return { ...state, queue, current: null, status: state.mode === 'local' ? 'done' : state.status };
}

export function startInterview(raw: string, opts: { intent?: Intent; mode?: GrillMode } = {}): InterviewState {
  const analysis = analyze(raw, opts.intent);
  const mode = opts.mode ?? 'local';
  const queue = mode === 'local' ? orderQuestions(QUESTION_BANK[analysis.intent], analysis) : [];
  return advance({ raw, mode, analysis, queue, current: null, decisions: [], status: 'asking' });
}

/** Record an answer to the current question and move on. */
export function answer(state: InterviewState, text: string, source: AnswerSource = 'typed'): InterviewState {
  const q = state.current;
  if (!q || state.status === 'done') return state;
  const decision: Decision = {
    questionId: q.id,
    facet: q.facet,
    question: q.text,
    answer: text.trim(),
    source,
    confidence: CONFIDENCE[source],
  };
  return advance({ ...state, decisions: [...state.decisions, decision], current: null });
}

export function chooseOption(state: InterviewState, index: number): InterviewState {
  const option = state.current?.options[index];
  return option === undefined ? state : answer(state, option, 'option');
}

/** "Skip": leave this branch open in the final prompt. */
export function skip(state: InterviewState): InterviewState {
  return answer(state, '', 'skipped');
}

/** "You decide": accept the recommended option (or the first one). */
export function delegate(state: InterviewState): InterviewState {
  const q = state.current;
  if (!q) return state;
  const option = q.options[q.recommended ?? 0];
  return option === undefined ? skip(state) : answer(state, option, 'delegated');
}

/** Take back the last decision and ask that question again. */
export function undo(state: InterviewState): InterviewState {
  const last = state.decisions.at(-1);
  if (!last) return state;
  const decisions = state.decisions.slice(0, -1);
  if (state.mode === 'llm') {
    const queue = state.current ? [state.current, ...state.queue] : state.queue;
    return { ...state, decisions, queue, current: questionFromDecision(last), status: 'asking' };
  }
  // Rebuild from the tree so follow-ups dropped by the old answer can come back.
  const decided = new Set(decisions.map((d) => d.questionId));
  const ordered = orderQuestions(QUESTION_BANK[state.analysis.intent], state.analysis);
  const current = ordered.find((q) => q.id === last.questionId) ?? questionFromDecision(last);
  const queue = ordered.filter((q) => !decided.has(q.id) && q.id !== current.id);
  return { ...state, decisions, queue, current, status: 'asking' };
}

function questionFromDecision(d: Decision): Question {
  return { id: d.questionId, facet: d.facet, text: d.question, options: [] };
}

export function finish(state: InterviewState): InterviewState {
  return { ...state, current: null, status: 'done' };
}

/** LLM mode: the model supplies the next question. */
export function pushQuestion(state: InterviewState, q: Question): InterviewState {
  if (state.status === 'done') return state;
  return state.current ? { ...state, queue: [...state.queue, q] } : { ...state, current: q };
}

/** Facets covered by the brain-dump or by a non-skipped decision. */
export function coveredFacets(state: InterviewState): Set<FacetKey> {
  const covered = new Set(FACET_KEYS.filter((k) => state.analysis.facets[k].length > 0));
  for (const d of state.decisions) if (d.source !== 'skipped') covered.add(d.facet);
  return covered;
}

/**
 * 0–100: how ready the spec is to compile. 70% weighted facet coverage,
 * 30% the confidence of the decisions made so far.
 */
export function readinessScore(state: InterviewState): number {
  const weights = FACET_WEIGHTS[state.analysis.intent];
  const covered = coveredFacets(state);
  const coverage = FACET_KEYS.reduce((n, k) => n + (covered.has(k) ? weights[k] : 0), 0);
  const asked = state.decisions.length;
  const confidence = asked ? state.decisions.reduce((n, d) => n + d.confidence, 0) / asked : 0;
  return Math.round(0.7 * coverage + 0.3 * confidence * 100);
}

/** Questions answered / total known so far, for the progress bar. */
export function progress(state: InterviewState): { asked: number; total: number } {
  const asked = state.decisions.length;
  const remaining = state.queue.filter((q) => !q.dependsOn).length + (state.current ? 1 : 0);
  return { asked, total: asked + remaining };
}

/**
 * Answer the current question by voice: a recognized command drives the
 * machine, anything else is recorded as the spoken answer.
 */
export function applyVoiceAnswer(state: InterviewState, utterance: string): InterviewState {
  const cmd = parseVoiceCommand(utterance);
  switch (cmd?.type) {
    case 'choose':
      return chooseOption(state, cmd.index);
    case 'skip':
    case 'next':
      return skip(state);
    case 'delegate':
      return delegate(state);
    case 'undo':
      return undo(state);
    case 'finish':
      return finish(state);
    case 'pause':
    case 'resume':
      return state;
    default:
      return utterance.trim() ? answer(state, cleanTranscript(utterance), 'voice') : state;
  }
}
