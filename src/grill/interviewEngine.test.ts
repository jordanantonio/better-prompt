import {
  applyVoiceAnswer,
  chooseOption,
  delegate,
  finish,
  orderQuestions,
  progress,
  pushQuestion,
  readinessScore,
  skip,
  startInterview,
  undo,
  type InterviewState,
} from './interviewEngine';
import { analyze } from './ambiguityDetector';
import { QUESTION_BANK } from './questionBank';

const DUMP = 'Add a feature to export invoices as CSV in React.';

function answerAll(s: InterviewState): InterviewState {
  let state = s;
  for (let i = 0; i < 50 && state.status === 'asking'; i++) state = delegate(state);
  return state;
}

describe('startInterview', () => {
  it('detects intent and asks the first question', () => {
    const s = startInterview(DUMP);
    expect(s.analysis.intent).toBe('feature');
    expect(s.status).toBe('asking');
    expect(s.current).not.toBeNull();
    expect(s.decisions).toEqual([]);
  });

  it('honors an explicit intent', () => {
    expect(startInterview(DUMP, { intent: 'bugfix' }).current?.id).toMatch(/^bug\./);
  });

  it('asks about open branches before ones the dump already covered', () => {
    const s = startInterview('Build it in React. Done when tests pass.');
    const order = [s.current!, ...s.queue].map((q) => q.facet);
    expect(order.indexOf('edgeCases')).toBeLessThan(order.indexOf('acceptance'));
  });

  it('starts empty in llm mode', () => {
    const s = startInterview(DUMP, { mode: 'llm' });
    expect(s.current).toBeNull();
    expect(s.status).toBe('asking');
  });
});

describe('transitions', () => {
  it('records option answers with confidence', () => {
    const s = chooseOption(startInterview(DUMP), 0);
    expect(s.decisions[0]).toMatchObject({ source: 'option', confidence: 0.9 });
  });

  it('ignores out-of-range options', () => {
    const s = startInterview(DUMP);
    expect(chooseOption(s, 99)).toBe(s);
  });

  it('delegates to the recommended option', () => {
    const s = startInterview(DUMP);
    const q = s.current!;
    expect(delegate(s).decisions[0]).toMatchObject({ answer: q.options[q.recommended ?? 0], source: 'delegated' });
  });

  it('skip leaves the facet uncovered', () => {
    const s = skip(startInterview(DUMP));
    expect(s.decisions[0]).toMatchObject({ source: 'skipped', answer: '', confidence: 0 });
  });

  it('finishes when the local tree is exhausted', () => {
    const s = answerAll(startInterview(DUMP));
    expect(s.status).toBe('done');
    expect(s.current).toBeNull();
    // the role follow-up is only asked when roles differ
    expect(s.decisions.some((d) => d.questionId === 'feature.roles')).toBe(false);
  });

  it('asks the follow-up when the parent answer takes that branch', () => {
    let s = startInterview(DUMP);
    while (s.current && s.current.id !== 'feature.users') s = delegate(s);
    s = chooseOption(s, 3); // Different behavior per role
    expect(s.current?.id).toBe('feature.roles');
  });

  it('undo restores the previous question and a dropped follow-up', () => {
    let s = startInterview(DUMP);
    while (s.current && s.current.id !== 'feature.users') s = delegate(s);
    s = chooseOption(s, 0);
    expect(s.current?.id).not.toBe('feature.roles');
    s = undo(s);
    expect(s.current?.id).toBe('feature.users');
    s = chooseOption(s, 3);
    expect(s.current?.id).toBe('feature.roles');
  });

  it('undo with no decisions is a no-op; finish ends early', () => {
    const s = startInterview(DUMP);
    expect(undo(s)).toBe(s);
    expect(finish(s).status).toBe('done');
  });

  it('pushQuestion queues llm questions behind the current one', () => {
    let s = startInterview(DUMP, { mode: 'llm' });
    const q = { id: 'q1', facet: 'goal' as const, text: 'Why?', options: [] };
    s = pushQuestion(s, q);
    expect(s.current).toBe(q);
    s = pushQuestion(s, { ...q, id: 'q2' });
    expect(s.queue.map((x) => x.id)).toEqual(['q2']);
  });
});

describe('voice answers', () => {
  it('routes commands', () => {
    const s = startInterview(DUMP);
    expect(applyVoiceAnswer(s, 'option two').decisions[0]).toMatchObject({ answer: s.current!.options[1] });
    expect(applyVoiceAnswer(s, 'skip').decisions[0].source).toBe('skipped');
    expect(applyVoiceAnswer(s, 'you decide').decisions[0].source).toBe('delegated');
    expect(applyVoiceAnswer(s, 'finish spec').status).toBe('done');
    expect(applyVoiceAnswer(s, 'pause')).toBe(s);
  });

  it('cleans free-form spoken answers', () => {
    const s = applyVoiceAnswer(startInterview(DUMP), 'um an admin can uh export everything');
    expect(s.decisions[0]).toMatchObject({ answer: 'An admin can export everything.', source: 'voice', confidence: 1 });
  });
});

describe('readiness', () => {
  it('rises as branches are resolved and hits high scores when complete', () => {
    const s = startInterview(DUMP);
    const start = readinessScore(s);
    const done = answerAll(s);
    expect(readinessScore(done)).toBeGreaterThan(start);
    // all facets covered, delegated confidence 0.6 => 70 + 18
    expect(readinessScore(done)).toBe(88);
  });

  it('skipping everything leaves only what the dump covered', () => {
    let s = startInterview(DUMP);
    while (s.status === 'asking') s = skip(s);
    expect(readinessScore(s)).toBe(Math.round(0.7 * s.analysis.completeness));
  });

  it('tracks progress', () => {
    const s = startInterview(DUMP);
    const p0 = progress(s);
    expect(p0.asked).toBe(0);
    const p1 = progress(delegate(s));
    expect(p1.asked).toBe(1);
    expect(p1.total).toBe(p0.total);
  });
});

describe('orderQuestions', () => {
  it('keeps follow-ups directly behind their parent', () => {
    const ordered = orderQuestions(QUESTION_BANK.feature, analyze(DUMP));
    const i = ordered.findIndex((q) => q.id === 'feature.users');
    expect(ordered[i + 1].id).toBe('feature.roles');
  });
});
